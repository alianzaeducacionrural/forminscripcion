import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aCSV, porcentaje } from './calculos.js'

test('porcentaje excluye "sin evidencia"', () => {
  assert.equal(porcentaje(['SI', 'PARCIAL', 'NO', 'SE']), 50)
  assert.equal(porcentaje(['SI', 'SE', 'SE']), 100)
  assert.equal(porcentaje(['SE']), null)
})

test('CSV neutraliza fórmulas y escapa comillas', () => {
  assert.equal(aCSV([['=1+1', 'a"b']]), '﻿"\'=1+1";"a""b"')
})
