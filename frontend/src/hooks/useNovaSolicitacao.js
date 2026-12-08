import { useEffect, useMemo, useRef, useState } from 'react'
import { gerarCodigoAcesso } from '../../../shared/codigo-acesso.js'
import { consultarFilaTriagem, criarSolicitacao, listarServicos } from '../servicos/api'
import { listarPedidos, registrarConsulta, registrarPedido } from '../servicos/consultas'
import { enfileirar, listarFila, ultimoEnvio } from '../servicos/fila'
import { carregarRascunho, limparRascunho, salvarRascunho } from '../servicos/rascunho'
import {
  FORMULARIO_VAZIO,
  LIMITES,
  descricaoParaEnvio,
  enderecoParaEnvio,
  erroDoLocal,
  formatarCep,
  normalizar,
  novoClientId,
  temConteudo,
  validarFormulario,
} from '../utils/solicitacao'
import { useCidadao } from '../contexto/useCidadao'
import { comporEndereco, formatarTelefone } from '../utils/cidadao'
import { useCep } from './useCep'
import { useFotoSolicitacao } from './useFotoSolicitacao'
import { useLocalizacaoSolicitacao } from './useLocalizacaoSolicitacao'
import { useOnlineStatus } from './useOnlineStatus'
import { useRecurso } from './useRecurso'
import { useSolicitacaoSemelhante } from './useSolicitacaoSemelhante'

function camposDoPerfil(cidadao) {
  if (!cidadao) return {}
  return {
    cep: formatarCep(cidadao.cep),
    endereco: comporEndereco(cidadao),
    contato: formatarTelefone(cidadao.telefone),
  }
}

function avisoDaFila(fila) {
  if (!fila?.ativo) return ''
  if (fila.aceito === false && fila.motivo === 'fila_cheia') {
    return 'Muitos pedidos agora. O seu vale do mesmo jeito e a equipe vai olhar. Não precisa enviar de novo.'
  }
  if (fila.aviso) {
    return 'Muitos pedidos agora. O seu vale do mesmo jeito, mas a análise pode demorar um pouco mais.'
  }
  return ''
}

export function useNovaSolicitacao({ tipoInicial = '' } = {}) {
  const online = useOnlineStatus()
  const { cidadao } = useCidadao()
  const rascunhoInicial = useMemo(() => carregarRascunho(), [])
  const { dados: servicos, carregando, erro: erroServicos, recarregar } = useRecurso(listarServicos, [])

  const [formulario, setFormulario] = useState(() => {
    const salvo = rascunhoInicial?.formulario ?? {}
    return {
      ...FORMULARIO_VAZIO,
      ...salvo,
      tipo: tipoInicial || salvo.tipo || '',
    }
  })
  const [buscaServico, setBuscaServico] = useState('')
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [protocolo, setProtocolo] = useState(null)
  const [pendente, setPendente] = useState(null)
  const [pendenteEm, setPendenteEm] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const [codigoCopiado, setCodigoCopiado] = useState(false)
  const [rascunhoStatus, setRascunhoStatus] = useState(
    rascunhoInicial?.formulario && temConteudo(rascunhoInicial.formulario)
      ? 'Você já tinha começado este pedido.'
      : '',
  )
  const [filaTriagem, setFilaTriagem] = useState(null)
  const [avisoFila, setAvisoFila] = useState('')

  const resumoErroRef = useRef(null)
  const formularioInicialRef = useRef(formulario)
  const perfilAplicadoRef = useRef(false)

  useEffect(() => {
    let ativo = true
    consultarFilaTriagem()
      .then((dados) => {
        if (ativo) setFilaTriagem(dados)
      })
      .catch(() => {
        // Aviso é opcional: sem ele o formulário continua funcionando.
      })
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!cidadao || perfilAplicadoRef.current) return
    perfilAplicadoRef.current = true
    const campos = camposDoPerfil(cidadao)
    setFormulario((atual) => {
      const proximo = { ...atual }
      for (const [campo, valor] of Object.entries(campos)) {
        if (valor && !String(proximo[campo] ?? '').trim()) proximo[campo] = valor
      }
      return proximo
    })
  }, [cidadao])

  const cep = useCep({
    cep: formulario.cep,
    endereco: formulario.endereco,
    online,
    limiteEndereco: LIMITES.enderecoMax,
    aoAlterarEndereco: (valor) => alterar('endereco', valor),
  })
  const foto = useFotoSolicitacao({
    aoAlterarFoto: (valor) => alterar('foto', valor),
  })
  const localizacao = useLocalizacaoSolicitacao({
    aoAlterarLocalizacao: (valor) => {
      alterar('localizacao', valor)
      if (valor) setErros((atuais) => ({ ...atuais, endereco: undefined }))
    },
  })
  const semelhanca = useSolicitacaoSemelhante({
    tipo: formulario.tipo,
    endereco: enderecoParaEnvio(formulario),
    localizacao: formulario.localizacao,
  })

  const servicosFiltrados = useMemo(() => {
    const termo = normalizar(buscaServico).trim()
    if (!termo) return servicos ?? []
    return (servicos ?? []).filter((servico) =>
      normalizar(`${servico.titulo} ${servico.descricao} ${servico.categoria}`).includes(termo),
    )
  }, [buscaServico, servicos])

  const servicoSelecionado = useMemo(
    () => (servicos ?? []).find((servico) => servico.id === formulario.tipo),
    [formulario.tipo, servicos],
  )

  useEffect(() => {
    // Um rascunho recém-restaurado já está salvo; preserve o aviso até haver edição.
    if (formulario === formularioInicialRef.current) return undefined
    if (protocolo || pendente || !temConteudo(formulario)) return undefined

    const timer = window.setTimeout(() => {
      const salvo = salvarRascunho(formulario)
      setRascunhoStatus(salvo ? '' : 'Não deu para guardar o que você escreveu. Envie sem fechar o app.')
    }, 700)

    return () => window.clearTimeout(timer)
  }, [formulario, protocolo, pendente])

  useEffect(() => {
    if (!pendente || !pendenteEm) return undefined

    const verificarEnvio = () => {
      const aindaNaFila = listarFila().some((item) => item.clientId === pendente.clientId)
      if (aindaNaFila) return

      const envio = ultimoEnvio()
      if (!envio?.protocolo || !envio.em || envio.em < pendenteEm) return
      const pedido = listarPedidos().find((item) => item.protocolo === envio.protocolo)
      if (!pedido) return

      setPendente(null)
      setPendenteEm(null)
      setProtocolo(pedido)
    }

    window.addEventListener('prefeitura:fila', verificarEnvio)
    return () => window.removeEventListener('prefeitura:fila', verificarEnvio)
  }, [pendente, pendenteEm])

  function alterar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
    setErros((atuais) => {
      if (!(campo in atuais)) return atuais
      const { [campo]: _removido, ...resto } = atuais
      return resto
    })
    setErroGeral(null)
  }

  function alterarCep(valor) {
    alterar('cep', formatarCep(valor))
    cep.limpar()
  }

  /** Confere o local antes de avançar e mostra o que falta. */
  function conferirLocal() {
    const erro = erroDoLocal(formulario)
    setErros((atuais) => ({ ...atuais, endereco: erro || undefined }))
    return !erro
  }

  function selecionarServico(id) {
    alterar('tipo', id)
    setBuscaServico('')
  }

  function salvarNaFila(payload) {
    enfileirar(payload)
    const persistiu = listarFila().some((item) => item.clientId === payload.clientId)
    if (!persistiu) {
      setErroGeral(
        new Error(
          'O celular está sem espaço para guardar o pedido. Tire a foto do pedido ou apague arquivos do celular.',
        ),
      )
      return false
    }

    limparRascunho()
    setRascunhoStatus('')
    setPendente(payload)
    setPendenteEm(new Date().toISOString())
    return true
  }

  function concluir(criada, codigoAcesso, fila) {
    registrarConsulta(criada.protocolo)
    registrarPedido(criada, codigoAcesso)
    limparRascunho()
    setRascunhoStatus('')
    setAvisoFila(avisoDaFila(fila))
    setProtocolo({ ...criada, codigoAcesso })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function enviar(evento) {
    evento.preventDefault()
    setErroGeral(null)
    foto.limparErro()

    const proximos = validarFormulario(formulario)
    if (Object.keys(proximos).length > 0) {
      setErros(proximos)
      requestAnimationFrame(() => resumoErroRef.current?.focus())
      return { ok: false, campos: proximos }
    }
    setErros({})

    const payload = {
      tipo: formulario.tipo,
      descricao: descricaoParaEnvio(formulario, servicoSelecionado?.titulo),
      endereco: enderecoParaEnvio(formulario),
      contato: formulario.contato,
      foto: formulario.foto,
      localizacao: formulario.localizacao,
      clientId: novoClientId(),
      // Gerado uma única vez por tentativa e preservado na fila offline.
      codigoAcesso: gerarCodigoAcesso(),
    }

    setEnviando(true)
    if (!online) {
      const salvo = salvarNaFila(payload)
      setEnviando(false)
      return { ok: salvo }
    }

    try {
      const resposta = await criarSolicitacao(payload)
      concluir(resposta.dados, payload.codigoAcesso, resposta.fila)
      return { ok: true }
    } catch (erro) {
      if (erro.offline) {
        const salvo = salvarNaFila(payload)
        return { ok: salvo }
      }
      setErroGeral(erro)
      if (erro.campos) {
        setErros(erro.campos)
        if (erro.campos.foto) foto.definirErro(erro.campos.foto)
      }
      requestAnimationFrame(() => resumoErroRef.current?.focus())
      return { ok: false, campos: erro.campos ?? {} }
    } finally {
      setEnviando(false)
    }
  }

  async function copiarProtocolo() {
    try {
      await navigator.clipboard.writeText(protocolo.protocolo)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2500)
    } catch {
      setCopiado(false)
    }
  }

  async function copiarCodigo() {
    if (!protocolo?.codigoAcesso) return
    try {
      await navigator.clipboard.writeText(protocolo.codigoAcesso)
      setCodigoCopiado(true)
      window.setTimeout(() => setCodigoCopiado(false), 2500)
    } catch {
      setCodigoCopiado(false)
    }
  }

  function novaSolicitacao() {
    limparRascunho()
    setFormulario({ ...FORMULARIO_VAZIO, ...camposDoPerfil(cidadao) })
    setAvisoFila('')
    setProtocolo(null)
    setPendente(null)
    setPendenteEm(null)
    setErros({})
    setErroGeral(null)
    cep.limpar()
    foto.limpar()
    localizacao.limpar()
    semelhanca.limpar()
    setCopiado(false)
    setCodigoCopiado(false)
    setRascunhoStatus('')
    setBuscaServico('')
  }

  return {
    online,
    servicos,
    carregando,
    erroServicos,
    recarregar,
    formulario,
    buscaServico,
    servicosFiltrados,
    servicoSelecionado,
    erros,
    erroGeral,
    cidadao,
    avisoFila: avisoFila || avisoDaFila(filaTriagem),
    cep,
    foto,
    localizacao,
    semelhantes: semelhanca.semelhantes,
    consultandoSemelhantes: semelhanca.consultando,
    enviando,
    protocolo,
    pendente,
    copiado,
    codigoCopiado,
    rascunhoStatus,
    resumoErroRef,
    alterar,
    alterarCep,
    conferirLocal,
    selecionarServico,
    enviar,
    copiarProtocolo,
    copiarCodigo,
    novaSolicitacao,
    definirBuscaServico: setBuscaServico,
  }
}
