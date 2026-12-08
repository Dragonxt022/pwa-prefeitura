import { AlertCircle } from 'lucide-react'

export default function ResumoValidacao({ erroGeral, erros, fotoErro, resumoErroRef }) {
  // O erro do local aparece ao lado do próprio campo.
  const mensagens = Object.entries(erros)
    .filter(([campo, valor]) => campo !== 'endereco' && valor)
    .map(([, valor]) => valor)
  if (fotoErro && !mensagens.includes(fotoErro)) mensagens.push(fotoErro)

  return (
    <div ref={resumoErroRef} tabIndex={-1} className="resumo-validacao" aria-live="assertive">
      {(erroGeral || mensagens.length > 0) && (
        <div className="alerta alerta--erro" role="alert">
          <AlertCircle aria-hidden="true" />
          <div>
            <strong>{erroGeral ? 'Não deu para enviar.' : 'Falta ajustar uma coisa.'}</strong>
            {erroGeral?.message && <p>{erroGeral.message}</p>}
            {erroGeral?.codigo === 'limite_excedido' && (
              <p>Espere um minuto e toque em enviar de novo.</p>
            )}
            {mensagens.map((mensagem) => (
              <p key={mensagem}>{mensagem}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
