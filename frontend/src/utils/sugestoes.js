/**
 * Frases prontas para o cidadão tocar em vez de escrever. Um serviço criado
 * pela administração que não esteja aqui mostra apenas o campo de texto.
 */
const SUGESTOES = {
  iluminacao: ['Lâmpada apagada.', 'Luz acesa de dia.', 'Fio solto.'],
  pavimentacao: ['Buraco na rua.', 'Calçada quebrada.', 'Asfalto afundando.'],
  limpeza: ['Lixo não foi recolhido.', 'Entulho na rua.', 'Mato alto.'],
  poda: ['Galho nos fios.', 'Árvore pode cair.', 'Árvore precisa de poda.'],
  fiscalizacao: ['Terreno com mato alto.', 'Lixo jogado no terreno.', 'Obra irregular.'],
  sinalizacao: ['Placa quebrada.', 'Faixa apagada.', 'Semáforo com defeito.'],
  zeladoria: ['Bueiro entupido.', 'Praça estragada.', 'Esgoto na rua.'],
  meio_ambiente: ['Queimada.', 'Poluição.', 'Maus-tratos a animal.'],
}

export function sugestoesDoServico(id) {
  return SUGESTOES[id] ?? []
}

/** Acrescenta a frase ao texto, ou a retira se ela já estiver lá. */
export function alternarSugestao(texto, frase) {
  if (texto.includes(frase)) return texto.replace(frase, '').replace(/\s{2,}/g, ' ').trim()
  return [texto.trim(), frase].filter(Boolean).join(' ')
}
