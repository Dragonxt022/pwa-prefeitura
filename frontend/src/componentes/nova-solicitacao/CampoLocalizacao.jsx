import { LoaderCircle, LocateFixed, X } from 'lucide-react'

export default function CampoLocalizacao({
  localizacao,
  localizando,
  mensagem,
  aoCapturar,
  aoRemover,
}) {
  return (
    <div className="campo">
      {localizacao ? (
        <div className="localizacao-anexada">
          <span className="localizacao-anexada__icone">
            <LocateFixed aria-hidden="true" />
          </span>
          <div>
            <strong>Local marcado</strong>
            <a
              href={`https://www.openstreetmap.org/?mlat=${localizacao.latitude}&mlon=${localizacao.longitude}#map=18/${localizacao.latitude}/${localizacao.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              Ver no mapa
            </a>
          </div>
          <button
            type="button"
            className="botao botao--secundario botao--icone"
            onClick={aoRemover}
            aria-label="Desmarcar o local"
            title="Desmarcar o local"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="botao botao--primario botao--grande"
          onClick={aoCapturar}
          disabled={localizando}
        >
          {localizando ? (
            <LoaderCircle className="girando" aria-hidden="true" />
          ) : (
            <LocateFixed aria-hidden="true" />
          )}
          {localizando ? 'Procurando' : 'Estou no local'}
        </button>
      )}
      <p className="campo__ajuda campo__ajuda--status" role="status" aria-live="polite">
        {mensagem}
      </p>
    </div>
  )
}
