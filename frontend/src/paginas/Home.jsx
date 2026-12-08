import { ArrowRight, ClipboardList, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../componentes/ErrorState'
import { EstadoVazioBusca, SkeletonCartoes } from '../componentes/Loading'
import { Badge } from '../componentes/StatusBadge'
import { useRecurso } from '../hooks/useRecurso'
import { listarAvisos, listarServicos } from '../servicos/api'
import { formatarData, infoPrioridade } from '../utils/format'
import { visualAviso, visualServico } from '../utils/visual'

const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export default function Home() {
  const [busca, setBusca] = useState('')
  const { dados, carregando, erro, recarregar } = useRecurso(
    () => Promise.all([listarAvisos(), listarServicos()]),
    [],
  )

  const [avisos, servicos] = useMemo(() => {
    const [listaAvisos, listaServicos] = dados ?? [[], []]
    return [listaAvisos, listaServicos]
  }, [dados])

  const servicosFiltrados = useMemo(() => {
    const termo = normalizar(busca).trim()
    if (!termo) {
      return servicos.filter((servico) => servico.destaque !== false).slice(0, 6)
    }
    return servicos.filter((servico) =>
      normalizar(`${servico.titulo} ${servico.descricao} ${servico.categoria}`).includes(termo),
    )
  }, [busca, servicos])

  return (
    <div className="pagina">
      <section className="secao" aria-labelledby="titulo-principal">
        <h1 id="titulo-principal">O que você precisa?</h1>
        <p className="texto-suave">Toque no problema para avisar a prefeitura.</p>

        <div className="campo-busca">
          <Search className="campo-busca__icone" aria-hidden="true" />
          <label className="sr-only" htmlFor="busca-servico">
            Procurar o problema
          </label>
          <input
            id="busca-servico"
            type="search"
            placeholder="Procurar (ex.: lâmpada)"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        {erro ? (
          <ErrorState erro={erro} aoTentarNovamente={recarregar} />
        ) : carregando ? (
          <SkeletonCartoes quantidade={6} />
        ) : servicosFiltrados.length === 0 ? (
          <EstadoVazioBusca termo={busca} />
        ) : (
          <ul className="grade-opcoes">
            {servicosFiltrados.map((servico) => {
              const { Icone, tom } = visualServico(servico)
              return (
                <li key={servico.id}>
                  <Link className={`opcao tom-${tom}`} to={`/nova-solicitacao?tipo=${servico.id}`}>
                    <span className="opcao__icone">
                      <Icone aria-hidden="true" />
                    </span>
                    <span className="opcao__titulo">{servico.titulo}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        <div className="acoes acoes--empilhadas">
          <Link className="botao botao--secundario botao--grande" to="/servicos">
            Ver todos os serviços
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link className="botao botao--secundario botao--grande" to="/acompanhar">
            <ClipboardList aria-hidden="true" />
            Ver meus pedidos
          </Link>
        </div>
      </section>

      {!erro && (
        <>
          <section className="secao" aria-labelledby="titulo-avisos">
            <div className="secao__cabecalho">
              <h2 id="titulo-avisos">Avisos</h2>
              {!carregando && <span className="secao__contagem">{avisos.length}</span>}
            </div>

            {carregando ? (
              <SkeletonCartoes quantidade={2} />
            ) : (
              <ul className="lista-avisos">
                {avisos.map((aviso) => {
                  const { Icone, tom } = visualAviso(aviso)
                  const prioridade = infoPrioridade(aviso.prioridade)
                  return (
                    <li key={aviso.id}>
                      <Link
                        className={`aviso aviso--link tom-${tom}`}
                        to={`/avisos/${aviso.id}`}
                        aria-label={`${aviso.titulo} — ler aviso completo`}
                      >
                        <span className="aviso__icone">
                          <Icone aria-hidden="true" />
                        </span>
                        <div className="aviso__corpo">
                          <div className="aviso__topo">
                            <Badge tom={prioridade.tom}>{prioridade.rotulo}</Badge>
                            <span>{aviso.categoria}</span>
                            <span aria-hidden="true">·</span>
                            <time dateTime={aviso.publicadoEm}>{formatarData(aviso.publicadoEm)}</time>
                          </div>
                          <h3>{aviso.titulo}</h3>
                          <p className="aviso__resumo">{aviso.resumo}</p>
                        </div>
                        <span className="aviso__seta" aria-hidden="true">
                          <ArrowRight />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
