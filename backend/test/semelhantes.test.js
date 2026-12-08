import assert from 'node:assert/strict'
import test from 'node:test'
import { interpretarEndereco, mesmoLocal } from '../src/dominio/enderecos.js'

const iguais = (a, b) => mesmoLocal(interpretarEndereco(a), interpretarEndereco(b))

test('reconhece o mesmo local escrito de formas diferentes', () => {
  for (const [a, b] of [
    ['Avenida Presidente Kennedy, 10', 'Av. Kennedy 10'],
    ['Rua das Flores, 120 - Centro', 'R. das Flores nº 120'],
    ['Rua das Flores, 120', 'rua das flores 150 centro'],
    ['Rua 7 de Setembro, 45', 'Rua 7 de Setembro 45'],
    ['Linha 106, km 5', 'Linha 106 km 5'],
    ['Travessa Ipê, s/n', 'Travessa Ipe'],
  ]) {
    assert.ok(iguais(a, b), `${a} = ${b}`)
  }
})

test('não confunde endereços diferentes', () => {
  for (const [a, b] of [
    ['Rua das Flores, 120, Centro', 'Rua Brasil, 980, Centro'],
    ['Avenida Cujubim, 50, Setor 1', 'Avenida Condor, 2000, Setor 8, Cujubim'],
    ['Rua das Flores, 120', 'Rua das Flores, 900'],
    ['Rua Brasil, 100', 'Avenida Brasil, 100'],
    ['Linha 106', 'Linha 114'],
    ['Linha 106, km 5', 'Linha 106, km 40'],
    ['Rua das Flores', 'Rua das Flores, 120'],
    ['', ''],
  ]) {
    assert.ok(!iguais(a, b), `${a} != ${b}`)
  }
})

test('local marcado só pelo GPS não conta como mesmo endereço', () => {
  const gps = interpretarEndereco('Local marcado pelo GPS')
  assert.equal(mesmoLocal(gps, interpretarEndereco('Local marcado pelo GPS')), false)
  assert.equal(
    mesmoLocal(gps, interpretarEndereco('Local marcado pelo GPS (perto)')),
    false,
  )
})
