/**
 * Comparação de endereços digitados livremente, usada no aviso de pedidos
 * parecidos. Exige o mesmo logradouro e numeração próxima: palavras genéricas
 * como "Rua" ou "Centro" não bastam para considerar dois pedidos iguais.
 */
import { LOCAL_GPS } from '../../../shared/local-gps.js'
import { normalizarTexto } from '../utils/texto.js'

/** Diferença máxima de numeração para considerar o mesmo ponto da rua. */
const DIFERENCA_MAXIMA_NUMERO = 50

const TIPOS_LOGRADOURO = new Map(Object.entries({
  rua: 'rua', r: 'rua',
  avenida: 'avenida', av: 'avenida', avn: 'avenida',
  travessa: 'travessa', trav: 'travessa', tv: 'travessa',
  alameda: 'alameda', al: 'alameda',
  praca: 'praca', pc: 'praca',
  rodovia: 'rodovia', rod: 'rodovia',
  estrada: 'estrada', estr: 'estrada',
  linha: 'linha', lh: 'linha',
}))

const PALAVRAS_IGNORADAS = new Set([
  'de', 'da', 'das', 'do', 'dos', 'e', 'centro',
  'presidente', 'pres', 'doutor', 'dr', 'professor', 'prof', 'governador', 'gov',
  'senador', 'sen', 'vereador', 'deputado', 'dep',
])

// Um número depois destas palavras identifica outra coisa, não o imóvel.
const PREFIXOS_SEM_NUMERO = new Set(['setor', 'quadra', 'lote', 'bloco', 'apto'])

const NUMERO = /^(\d{1,6})[a-z]?$/

function palavras(trecho) {
  return trecho.split(/[^a-z0-9]+/).filter(Boolean)
}

/** Separa um endereço em tipo de logradouro, nome e numeração. */
export function interpretarEndereco(endereco) {
  // Só o GPS diz onde fica: dois pedidos assim não são o mesmo endereço.
  if (normalizarTexto(endereco).startsWith(normalizarTexto(LOCAL_GPS))) {
    return { tipo: null, nome: '', numero: null }
  }

  const limpo = normalizarTexto(endereco)
    .replace(/\bs\s*\/\s*n\b[º°]?/g, ' ')
    .replace(/\b(?:numero|num|no|n)\b[\s.:º°]*(?=\d)/g, '')
  const [principal = '', complemento = ''] = limpo.split(/[,;]|\s-\s/)

  // O quilômetro é a posição na via, não parte do nome.
  let termos = palavras(principal.replace(/\bkm\s*\d+/g, ' '))
  const tipo = TIPOS_LOGRADOURO.get(termos[0]) ?? null
  if (tipo) termos = termos.slice(1)

  // O primeiro número precedido por um nome é o do imóvel. Assim "Rua 7 de
  // Setembro" e "Linha 106" continuam com o número fazendo parte do nome.
  const posicao = termos.findIndex(
    (termo, indice) =>
      indice > 0 && NUMERO.test(termo) && !PREFIXOS_SEM_NUMERO.has(termos[indice - 1]),
  )
  let numero = null
  if (posicao >= 0) {
    numero = Number(termos[posicao].match(NUMERO)[1])
    termos = termos.slice(0, posicao)
  } else {
    const noComplemento = complemento.trim().match(NUMERO)
    const quilometro = limpo.match(/\bkm\s*(\d{1,4})\b/)
    if (noComplemento) numero = Number(noComplemento[1])
    else if (quilometro) numero = Number(quilometro[1]) * 1000
  }

  const nome = termos
    .filter((termo) => !PALAVRAS_IGNORADAS.has(termo))
    .join(' ')

  return { tipo, nome, numero }
}

/** Recebe dois resultados de `interpretarEndereco`. */
export function mesmoLocal(a, b) {
  if (!a.nome || a.nome !== b.nome) return false
  if (a.tipo && b.tipo && a.tipo !== b.tipo) return false
  if (a.numero === null || b.numero === null) return a.numero === b.numero
  return Math.abs(a.numero - b.numero) <= DIFERENCA_MAXIMA_NUMERO
}
