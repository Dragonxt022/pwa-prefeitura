import { Search } from 'lucide-react'
import { visualServico } from '../../utils/visual'

export default function SelecaoServico({
  servicosFiltrados,
  buscaServico,
  aoBuscarServico,
  tipoSelecionado,
  aoSelecionarServico,
}) {
  return (
    <>
      <div className="campo-busca">
        <Search className="campo-busca__icone" aria-hidden="true" />
        <label className="sr-only" htmlFor="busca-servico-form">
          Procurar o problema
        </label>
        <input
          id="busca-servico-form"
          type="search"
          placeholder="Procurar (ex.: lâmpada)"
          value={buscaServico}
          onChange={(evento) => aoBuscarServico(evento.target.value)}
          aria-controls="lista-servicos"
        />
      </div>

      <ul className="grade-opcoes" id="lista-servicos">
        {servicosFiltrados.map((servico) => {
          const { Icone, tom } = visualServico(servico)
          const selecionado = tipoSelecionado === servico.id
          return (
            <li key={servico.id}>
              <button
                type="button"
                className={`opcao escolha-servico tom-${tom}${selecionado ? ' is-selecionado' : ''}`}
                aria-pressed={selecionado}
                onClick={() => aoSelecionarServico(servico.id)}
              >
                <span className="opcao__icone">
                  <Icone aria-hidden="true" />
                </span>
                <span className="opcao__titulo">{servico.titulo}</span>
              </button>
            </li>
          )
        })}
      </ul>

      <p className="campo__ajuda" role="status">
        {servicosFiltrados.length === 0 ? 'Não achamos. Tente outra palavra.' : ''}
      </p>
    </>
  )
}
