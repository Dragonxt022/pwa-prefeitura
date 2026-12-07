/**
 * Regras de negócio das solicitações.
 *
 * Mantém a criação, consulta, mudança de status, transferência, avaliação e
 * estatísticas em um único ponto, independente da camada HTTP.
 */
import * as repositorioSolicitacoes from '../repositorios/solicitacoes.js'
import {
  STATUS,
  STATUS_ABERTOS,
  buscarServico,
  buscarSetor,
  listarSetores,
} from '../dominio/catalogo.js'
import { interpretarEndereco, mesmoLocal } from '../dominio/enderecos.js'
import { normalizarSolicitacao } from '../dominio/normalizacao.js'
import { classificarSolicitacao, MODELO_TRIAGEM } from '../dominio/triagem.js'
import {
  codigoAcessoValido,
  normalizarCodigoAcesso,
} from '../../../shared/codigo-acesso.js'
import { adicionarDias } from '../utils/data.js'
import { hashToken, verificarHashToken } from '../utils/seguranca.js'
import { normalizarTexto } from '../utils/texto.js'
import { iaTriagemAtiva, triagemAutomaticaAtiva } from './configuracoes.js'

export function buscarSolicitacao(protocolo) {
  return repositorioSolicitacoes.buscar(protocolo)
}

export function buscarSolicitacaoPorClientId(clientId) {
  if (!clientId) return null
  return repositorioSolicitacoes.buscarPorClientId(clientId)
}

/** Confere o código informado contra o hash interno, sem expor o hash. */
export function codigoAcessoConfere(solicitacao, codigoAcesso) {
  if (!solicitacao?.codigoAcessoHash) return false
  const normalizado = normalizarCodigoAcesso(codigoAcesso)
  if (!codigoAcessoValido(normalizado)) return false
  return verificarHashToken(normalizado, solicitacao.codigoAcessoHash)
}

export function listarSolicitacoes({ status, tipo, busca, setorId, ids, limite = 100 } = {}) {
  let dados = repositorioSolicitacoes.listarTodas().sort(
    (a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime(),
  )

  if (status) dados = dados.filter((item) => item.status === status)
  if (tipo) dados = dados.filter((item) => item.tipo === tipo)
  if (setorId) dados = dados.filter((item) => item.setorId === setorId)
  if (Array.isArray(ids) && ids.length > 0) {
    const alvos = new Set(ids.map((id) => String(id).toUpperCase()))
    dados = dados.filter((item) => alvos.has(item.protocolo))
  }

  const termo = normalizarTexto(busca)
  if (termo) {
    dados = dados.filter((item) =>
      normalizarTexto(
        `${item.protocolo} ${item.tipoTitulo} ${item.endereco} ${item.descricao} ${buscarSetor(item.setorId)?.nome ?? ''}`,
      ).includes(termo),
    )
  }

  const total = dados.length
  const limiteSeguro = Math.max(1, Math.min(Number(limite) || 100, 500))
  return { dados: dados.slice(0, limiteSeguro), total }
}

export async function criarSolicitacao({
  tipo,
  descricao,
  endereco,
  contato,
  foto = null,
  localizacao = null,
  clientId = null,
  cidadaoId = null,
  codigoAcesso,
  sugestao: sugestaoExterna = null,
}) {
  if (!codigoAcessoValido(codigoAcesso)) {
    throw new Error('Solicitação sem código de acesso válido.')
  }

  const existente = buscarSolicitacaoPorClientId(clientId)
  if (existente) {
    return {
      solicitacao: existente,
      criada: false,
      acessoNegado: !codigoAcessoConfere(existente, codigoAcesso),
    }
  }

  const agora = new Date().toISOString()
  const servico = buscarServico(tipo)
  const setores = listarSetores()
  const sugestao = sugestaoExterna ?? classificarSolicitacao({ tipo, descricao, endereco, setores })
  // Com o modelo ativo, a aplicação automática é decidida depois, na fila,
  // para não encaminhar o pedido com a sugestão mais fraca das regras.
  const automatica = triagemAutomaticaAtiva() && !iaTriagemAtiva()
  const setorSugerido = setores.find(
    (setor) => setor.id === sugestao.setorId && !setor.central,
  )
  const setorInicialId = automatica && sugestao.confianca >= 0.5 && setorSugerido
    ? setorSugerido.id
    : 'triagem'
  const sequencia = await repositorioSolicitacoes.proximaSequencia()

  const solicitacao = normalizarSolicitacao({
    protocolo: `PREF-${new Date().getFullYear()}-${String(sequencia).padStart(6, '0')}`,
    tipo,
    tipoTitulo: servico.titulo,
    descricao: descricao.trim(),
    endereco: endereco.trim(),
    contato: contato?.trim() || null,
    status: 'recebida',
    criadoEm: agora,
    atualizadoEm: agora,
    prazoDias: servico.prazoDias,
    prioridade: 'normal',
    foto,
    localizacao,
    clientId,
    cidadaoId,
    codigoAcessoHash: hashToken(normalizarCodigoAcesso(codigoAcesso)),
    setorId: setorInicialId,
    transferencias: [],
    triagem: {
      ...sugestao,
      automatica,
      aplicada: automatica,
      setorSugeridoId: sugestao.setorId,
      setorInicialId,
      modelo: sugestao.modelo || MODELO_TRIAGEM,
    },
    historico: [
      { status: 'recebida', em: agora, observacao: 'Solicitação registrada pelo aplicativo.' },
    ],
  })

  const salva = await repositorioSolicitacoes.adicionar(solicitacao)
  return { solicitacao: salva, criada: true }
}

export async function atualizarStatus(protocolo, { status, observacao, prioridade, porUsuario }) {
  const solicitacao = buscarSolicitacao(protocolo)
  if (!solicitacao) return null

  const agora = new Date().toISOString()
  solicitacao.status = status
  solicitacao.atualizadoEm = agora
  if (prioridade) solicitacao.prioridade = prioridade
  solicitacao.historico.push({
    status,
    em: agora,
    observacao: observacao?.trim() || `Status atualizado para ${STATUS[status]}.`,
    ...(porUsuario ? { por: { id: porUsuario.id, nome: porUsuario.nome } } : {}),
  })
  if (status === 'concluida') solicitacao.concluidoEm = agora
  return repositorioSolicitacoes.salvar(solicitacao)
}

/**
 * Moderação de imagem enviada pelo cidadão.
 *
 * A imagem original permanece no registro para auditoria, mas deixa de ser
 * devolvida pelas APIs pública e administrativa quando sinalizada. Isso evita
 * exposição acidental de conteúdo sensível enquanto a equipe avalia o caso.
 */
export async function moderarFoto(protocolo, { sensivel, porUsuario }) {
  const solicitacao = buscarSolicitacao(protocolo)
  if (!solicitacao) return null

  const agora = new Date().toISOString()
  solicitacao.fotoSensivel = Boolean(sensivel)
  solicitacao.atualizadoEm = agora

  if (solicitacao.fotoSensivel) {
    solicitacao.historico.push({
      status: solicitacao.status,
      em: agora,
      tipo: 'moderacao',
      observacao: 'Imagem sinalizada como imprópria e ocultada.',
      ...(porUsuario ? { por: { id: porUsuario.id, nome: porUsuario.nome } } : {}),
    })
  } else if (solicitacao.historico.some((evento) => evento.tipo === 'moderacao')) {
    solicitacao.historico.push({
      status: solicitacao.status,
      em: agora,
      tipo: 'moderacao',
      observacao: 'Sinalização de imagem removida.',
      ...(porUsuario ? { por: { id: porUsuario.id, nome: porUsuario.nome } } : {}),
    })
  }

  return repositorioSolicitacoes.salvar(solicitacao)
}

/**
 * A transferência é um evento auditável: o status principal (em análise, em
 * execução etc.) é preservado. O SLA original também é preservado, a menos que
 * o operador marque explicitamente recalcularSla.
 */
export async function transferirSolicitacao(protocolo, {
  setorDestinoId,
  motivo,
  tipoDestino,
  recalcularSla = false,
  porUsuario,
}) {
  const solicitacao = buscarSolicitacao(protocolo)
  if (!solicitacao) return { erro: 'nao_encontrada' }

  const destino = buscarSetor(setorDestinoId)
  if (!destino || !destino.ativo) return { erro: 'setor_invalido' }

  const tipoFinal = tipoDestino || solicitacao.tipo
  const servicoFinal = buscarServico(tipoFinal)
  if (!servicoFinal) return { erro: 'servico_invalido' }

  const deSetorId = solicitacao.setorId
  const deTipo = solicitacao.tipo
  const agora = new Date().toISOString()
  const transferencia = {
    deSetorId,
    paraSetorId: destino.id,
    deTipo,
    paraTipo: tipoFinal,
    motivo: String(motivo ?? '').trim(),
    recalculouSla: Boolean(recalcularSla && tipoFinal !== deTipo),
    por: porUsuario ? { id: porUsuario.id, nome: porUsuario.nome } : null,
    em: agora,
  }

  solicitacao.setorId = destino.id
  solicitacao.atualizadoEm = agora
  solicitacao.transferencias.push(transferencia)

  if (tipoFinal !== deTipo) {
    solicitacao.tipo = tipoFinal
    solicitacao.tipoTitulo = servicoFinal.titulo
    if (recalcularSla) {
      solicitacao.prazoDias = servicoFinal.prazoDias
      solicitacao.slaEm = adicionarDias(solicitacao.criadoEm, servicoFinal.prazoDias)
      transferencia.slaRecalculadoEm = solicitacao.slaEm
    }
  }

  solicitacao.historico.push({
    status: solicitacao.status,
    em: agora,
    tipo: 'transferencia',
    observacao: `Transferida de ${buscarSetor(deSetorId)?.nome ?? 'Triagem'} para ${destino.nome}.${motivo ? ` Motivo: ${String(motivo).trim()}` : ''}`,
    ...(porUsuario ? { por: { id: porUsuario.id, nome: porUsuario.nome } } : {}),
  })

  const salva = await repositorioSolicitacoes.salvar(solicitacao)
  return { solicitacao: salva, transferencia }
}

export async function avaliarSolicitacao(protocolo, { nota, comentario }) {
  const solicitacao = buscarSolicitacao(protocolo)
  if (!solicitacao) return null

  solicitacao.avaliacao = {
    nota,
    comentario: comentario?.trim() || null,
    em: new Date().toISOString(),
  }
  return repositorioSolicitacoes.salvar(solicitacao)
}

/** Raio em que o GPS, sozinho, indica o mesmo ponto. */
const RAIO_SEMELHANTE_METROS = 50

function distanciaEmMetros(origem, destino) {
  const dLat = (origem.latitude - Number(destino.latitude)) * 111_320
  const dLng =
    (origem.longitude - Number(destino.longitude)) *
    111_320 *
    Math.cos((origem.latitude * Math.PI) / 180)
  return Math.round(Math.sqrt(dLat ** 2 + dLng ** 2))
}

/** Faixa de tempo, e não a data, para não identificar o pedido de outra pessoa. */
function faixaAberto(criadoEm) {
  const dias = (Date.now() - new Date(criadoEm).getTime()) / 86_400_000
  if (dias <= 7) return 'ate_7_dias'
  if (dias <= 30) return 'ate_30_dias'
  return 'mais_de_30_dias'
}

export function listarSemelhantes({ tipo, endereco, latitude, longitude }) {
  if (!tipo) return []

  const informado = interpretarEndereco(endereco)
  const origem = { latitude: Number(latitude), longitude: Number(longitude) }
  const temCoordenadas =
    Number.isFinite(origem.latitude) && Number.isFinite(origem.longitude)

  return repositorioSolicitacoes
    .listarParaComparacao({ tipo, status: STATUS_ABERTOS })
    .map((item) => {
      const distancia = temCoordenadas && item.localizacao
        ? distanciaEmMetros(origem, item.localizacao)
        : null
      const perto = distancia !== null && distancia <= RAIO_SEMELHANTE_METROS
      return {
        item,
        distanciaMetros: perto ? distancia : null,
        corresponde: perto || mesmoLocal(informado, interpretarEndereco(item.endereco)),
      }
    })
    .filter(({ corresponde }) => corresponde)
    .slice(0, 3)
    .map(({ item, distanciaMetros }) => ({
      // A rota é pública: não devolve protocolo, endereço nem qualquer dado
      // que permita abrir o pedido de outra pessoa.
      tipo: item.tipo,
      tipoTitulo: item.tipoTitulo,
      status: item.status,
      distanciaMetros,
      abertoHa: faixaAberto(item.criadoEm),
    }))
}

/** Pedidos vinculados à conta do cidadão autenticado. */
export function listarSolicitacoesDoCidadao(cidadaoId) {
  if (!cidadaoId) return []
  return repositorioSolicitacoes
    .listarTodas()
    .filter((item) => item.cidadaoId === cidadaoId)
    .sort((a, b) => new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime())
}

export function buscarSolicitacaoDoCidadao(cidadaoId, protocolo) {
  if (!cidadaoId) return null
  const alvo = String(protocolo ?? '').toUpperCase().trim()
  return repositorioSolicitacoes
    .listarTodas()
    .find((item) => item.protocolo === alvo && item.cidadaoId === cidadaoId) ?? null
}

/**
 * Vincula um pedido antigo à conta usando protocolo + código de acesso.
 * Pedidos já vinculados a outra conta respondem como inexistentes.
 */
export async function vincularSolicitacao(cidadaoId, protocolo, codigoAcesso) {
  const solicitacao = buscarSolicitacao(protocolo)
  if (!solicitacao || !codigoAcessoConfere(solicitacao, codigoAcesso)) {
    return { erro: 'invalido' }
  }
  if (solicitacao.cidadaoId && solicitacao.cidadaoId !== cidadaoId) {
    return { erro: 'invalido' }
  }
  if (solicitacao.cidadaoId === cidadaoId) {
    return { solicitacao }
  }

  solicitacao.cidadaoId = cidadaoId
  solicitacao.atualizadoEm = new Date().toISOString()
  const salva = await repositorioSolicitacoes.salvar(solicitacao)
  return { solicitacao: salva }
}

export function estatisticasGestao({ setorId } = {}) {
  const todas = repositorioSolicitacoes.listarTodas()
  const base = setorId
    ? todas.filter((item) => item.setorId === setorId)
    : todas
  const agora = Date.now()
  const abertas = base.filter((item) => STATUS_ABERTOS.includes(item.status))
  const atrasadas = abertas.filter((item) => new Date(item.slaEm).getTime() < agora)
  const avaliacoes = base.filter((item) => item.avaliacao?.nota)
  const mediaAvaliacao = avaliacoes.length
    ? avaliacoes.reduce((soma, item) => soma + item.avaliacao.nota, 0) / avaliacoes.length
    : null

  return {
    total: base.length,
    abertas: abertas.length,
    atrasadas: atrasadas.length,
    concluidas: base.filter((item) => item.status === 'concluida').length,
    avaliacoes: avaliacoes.length,
    mediaAvaliacao: mediaAvaliacao ? Number(mediaAvaliacao.toFixed(1)) : null,
  }
}
