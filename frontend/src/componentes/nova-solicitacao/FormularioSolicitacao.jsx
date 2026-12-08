import { ArrowLeft, Check, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { localInformado } from '../../utils/solicitacao'
import PassoEnvio from './PassoEnvio'
import PassoLocal from './PassoLocal'
import ResumoValidacao from './ResumoValidacao'
import SelecaoServico from './SelecaoServico'

const TITULOS = ['Qual é o problema?', 'Onde é?', 'Conte e envie']

function etapaInicial({ formulario, servicos, tipoInicial }) {
  if (!servicos.some((item) => item.id === formulario.tipo)) return 1
  // Quem escolheu um serviço agora ainda precisa conferir o local.
  if (tipoInicial) return 2
  return localInformado(formulario) ? 3 : 2
}

export default function FormularioSolicitacao({ solicitacao, tipoInicial }) {
  const {
    formulario,
    servicos,
    servicoSelecionado,
    erros,
    erroGeral,
    foto,
    rascunhoStatus,
    resumoErroRef,
  } = solicitacao
  const [etapa, setEtapa] = useState(() =>
    etapaInicial({ formulario, servicos, tipoInicial }),
  )
  const tituloRef = useRef(null)
  const etapaAnteriorRef = useRef(etapa)

  // Ao trocar de passo, o foco vai para o título: o leitor de tela anuncia onde está.
  useEffect(() => {
    if (etapaAnteriorRef.current === etapa) return
    etapaAnteriorRef.current = etapa
    window.scrollTo({ top: 0, behavior: 'instant' })
    tituloRef.current?.focus({ preventScroll: true })
  }, [etapa])

  function escolherServico(id) {
    solicitacao.selecionarServico(id)
    setEtapa(2)
  }

  async function aoSubmeter(evento) {
    evento.preventDefault()
    if (etapa === 2) {
      if (solicitacao.conferirLocal()) setEtapa(3)
      return
    }

    const resultado = await solicitacao.enviar(evento)
    if (resultado?.ok) return
    const campos = resultado?.campos ?? {}
    if (campos.tipo) setEtapa(1)
    else if (campos.endereco || campos.localizacao) setEtapa(2)
  }

  function recomecar() {
    solicitacao.novaSolicitacao()
    setEtapa(1)
  }

  return (
    <>
      <header className="passo-topo">
        <div className="passo-topo__linha">
          {etapa > 1 && (
            <button type="button" className="voltar-link" onClick={() => setEtapa(etapa - 1)}>
              <ArrowLeft aria-hidden="true" />
              Voltar
            </button>
          )}
          <p className="passo-topo__contador">Passo {etapa} de 3</p>
        </div>
        <div className="passo-barra" aria-hidden="true">
          {TITULOS.map((titulo, indice) => (
            <span key={titulo} className={indice < etapa ? 'is-feito' : undefined} />
          ))}
        </div>
        <h1 ref={tituloRef} tabIndex={-1}>
          {TITULOS[etapa - 1]}
        </h1>
      </header>

      {rascunhoStatus && (
        <p className="rascunho-status" role="status">
          <Check aria-hidden="true" />
          {rascunhoStatus}
          <button type="button" className="link-botao" onClick={recomecar}>
            <RotateCcw aria-hidden="true" />
            Começar de novo
          </button>
        </p>
      )}

      <ResumoValidacao
        erroGeral={erroGeral}
        erros={erros}
        fotoErro={foto.erro}
        resumoErroRef={resumoErroRef}
      />

      {etapa === 1 ? (
        <SelecaoServico
          servicosFiltrados={solicitacao.servicosFiltrados}
          buscaServico={solicitacao.buscaServico}
          aoBuscarServico={solicitacao.definirBuscaServico}
          tipoSelecionado={formulario.tipo}
          aoSelecionarServico={escolherServico}
        />
      ) : (
        <form className="cartao formulario" onSubmit={aoSubmeter} noValidate>
          {etapa === 2 ? (
            <PassoLocal solicitacao={solicitacao} />
          ) : (
            <PassoEnvio
              solicitacao={solicitacao}
              servico={servicoSelecionado}
              aoTrocar={setEtapa}
            />
          )}
        </form>
      )}
    </>
  )
}
