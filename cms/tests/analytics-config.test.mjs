import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyticsConfig } from '../../analytics-config.mjs'

test('desligado ou sem IDs: o site não mede', () => {
  assert.equal(analyticsConfig({ updatedAt: 'x', enabled: false, ga4Id: 'G-ABC1234' }).enabled, false)
  assert.equal(analyticsConfig({ updatedAt: 'x', enabled: true }).enabled, false)
  assert.equal(analyticsConfig().enabled, false)
})

test('GA4 + Tag Manager, domínios limpos, versão, eventos (ligados por omissão)', () => {
  const c = analyticsConfig({ updatedAt: 'x', enabled: true, ga4Id: 'G-ABC1234', gtmId: 'GTM-XYZ9876', domains: 'https://certoma.pt/, www.certoma.pt;teste.pt', consentVersion: 3, events: { search: false } })
  assert.equal(c.enabled, true)
  assert.deepEqual(c.domains, ['certoma.pt', 'www.certoma.pt', 'teste.pt'])
  assert.equal(c.version, 3)
  assert.equal(c.events.search, false)
  assert.equal(c.events.leads, true)
})

test('IDs inválidos ficam de fora; textos por língua com reserva', () => {
  const c = analyticsConfig({ updatedAt: 'x', enabled: true, ga4Id: 'UA-1', gtmId: 'GTM-OK1234', bannerText: { pt: 'Olá' } })
  assert.equal(c.ga4Id, '')
  assert.equal(c.gtmId, 'GTM-OK1234')
  assert.equal(c.text.pt.text, 'Olá')
  assert.match(c.text.en.text, /cookies/)
})

test('ID antigo das Definições do site continua a funcionar enquanto "Análise e cookies" não for gravado', () => {
  const c = analyticsConfig({}, { ga4Id: 'G-OLD12345' })
  assert.equal(c.enabled, true)
  assert.deepEqual(c.domains, ['*'])
  // depois de gravado, manda o novo (mesmo vazio)
  assert.equal(analyticsConfig({ updatedAt: 'x' }, { ga4Id: 'G-OLD12345' }).enabled, false)
})
