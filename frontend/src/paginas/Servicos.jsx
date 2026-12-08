import { ArrowLeft, ChevronRight, Clock3, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../componentes/ErrorState'
import { SkeletonCartoes } from '../componentes/Loading'
import { useRecurso } from '../hooks/useRecurso'
import { listarServicos } from '../servicos/api'
import { visualServico } from '../utils/visual'

const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export default function Servicos() {
  const { dados: servicos, carregando, erro, recarregar } = useRecurso(listarServicos, [])
  const [busca, setBusca] = useState('')

  const filtrados = useMemo(() => {
    const termo = normalizar(busca).trim()
    return (servicos ?? []).filter(
      (servico) =>
        !termo ||
        normalizar(`${servico.titulo} ${servico.descricao} ${servico.categoria}`).includes(termo),
    )
  }, [busca, servicos])

  return (
    <div className="pagina pagina--estreita">
      <header className="cabecalho-pagina">
        <Link className="voltar-link" to="/">
          <ArrowLeft aria-hidden="true" />
          Início
        </Link>
        <h1>Todos os serviços</h1>
        <p className="texto-suave">Toque no que você precisa.</p>
      </header>

      {erro ? (
        <ErrorState erro={erro} aoTentarNovamente={recarregar} />
      ) : (
        <>
          <div className="campo-busca">
            <Search className="campo-busca__icone" aria-hidden="true" />
            <label className="sr-only" htmlFor="busca-catalogo">
              Procurar serviço
            </label>
            <input
              id="busca-catalogo"
              type="search"
              placeholder="Procurar (ex.: lâmpada)"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
            />
          </div>

          <p className="sr-only" role="status">
            {carregando
              ? 'Carregando serviços…'
              : `${filtrados.length} ${filtrados.length === 1 ? 'serviço' : 'serviços'}`}
          </p>

          {carregando ? (
            <SkeletonCartoes quantidade={6} />
          ) : filtrados.length === 0 ? (
            <div className="cartao estado-vazio estado-vazio--compacto">
              <h2>Não achamos</h2>
              <p>Tente outra palavra.</p>
              <button type="button" className="botao botao--secundario" onClick={() => setBusca('')}>
                Mostrar tudo
              </button>
            </div>
          ) : (
            <ul className="lista-opcoes">
              {filtrados.map((servico) => {
                const { Icone, tom } = visualServico(servico)
                return (
                  <li key={servico.id}>
                    <Link
                      className={`opcao opcao--linha tom-${tom}`}
                      to={`/nova-solicitacao?tipo=${servico.id}`}
                    >
                      <span className="opcao__icone">
                        <Icone aria-hidden="true" />
                      </span>
                      <span className="opcao__texto">
                        <span className="opcao__titulo">{servico.titulo}</span>
                        <span className="opcao__detalhe">{servico.descricao}</span>
                        <span className="opcao__prazo">
                          <Clock3 aria-hidden="true" />
                          Resolve em até {servico.prazoDias} dias
                        </span>
                      </span>
                      <ChevronRight className="opcao__seta" aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
