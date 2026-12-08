import { Camera, Check, Trash2 } from 'lucide-react'

export default function CampoFoto({
  foto,
  processando,
  mensagem,
  inputRef,
  aoEscolher,
  aoRemover,
}) {
  return (
    <fieldset className="campo">
      <legend>
        Foto <span className="campo__opcional">(se quiser)</span>
      </legend>
      {foto ? (
        <div className="foto-anexada">
          <img src={foto} alt="Foto que vai junto com o pedido" />
          <div className="foto-anexada__acoes">
            <button type="button" className="botao botao--secundario" onClick={aoRemover}>
              <Trash2 aria-hidden="true" />
              Tirar a foto do pedido
            </button>
          </div>
        </div>
      ) : (
        <label className="foto-input" htmlFor="foto">
          <Camera aria-hidden="true" />
          <span>{processando ? 'Preparando foto…' : 'Tirar ou escolher foto'}</span>
          <input
            ref={inputRef}
            id="foto"
            type="file"
            accept="image/*"
            onChange={aoEscolher}
            disabled={processando}
            aria-describedby="ajuda-foto"
          />
        </label>
      )}
      <p className="campo__ajuda" id="ajuda-foto">
        Mostre só o problema. Não envie fotos de pessoas, nudez ou violência.
      </p>
      {mensagem && (
        <p className="campo__ajuda campo__ajuda--status" role="status" aria-live="polite">
          <Check aria-hidden="true" />
          {mensagem}
        </p>
      )}
    </fieldset>
  )
}
