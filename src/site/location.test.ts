import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ASSOCIATION_MAP_EMBED, ASSOCIATION_MAP_PIN, mapLink } from './location.ts'

describe('mapLink', () => {
  it('uses the association pin first', () => {
    assert.equal(mapLink('any address'), ASSOCIATION_MAP_PIN)
    assert.equal(mapLink(null), ASSOCIATION_MAP_PIN)
    assert.match(ASSOCIATION_MAP_PIN, /^https:\/\/maps\.app\.goo\.gl\/[\w-]+$/)
  })
  it('falls back to a maps search on the headquarters address', () => {
    assert.equal(mapLink('سيدي عثمان\nالدار البيضاء', ''), `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('سيدي عثمان الدار البيضاء')}`)
  })
  it('returns null when nothing is known', () => {
    assert.equal(mapLink('', ''), null)
    assert.equal(mapLink('   ', ''), null)
    assert.equal(mapLink(undefined, ''), null)
  })
  it('never uses a pin that is not an https Google Maps link', () => {
    for (const bad of ['javascript:alert(1)', 'http://maps.app.goo.gl/x', 'https://evil.example/maps', 'https://maps.app.goo.gl.evil.example/x', 'https://user@maps.app.goo.gl/x']) {
      assert.equal(mapLink('Casablanca', bad), `https://www.google.com/maps/search/?api=1&query=Casablanca`, bad)
    }
  })
  it('the address cannot break out of the query string', () => {
    const url = new URL(mapLink('a&b=c#x?y', '')!)
    assert.equal(url.hostname, 'www.google.com')
    assert.equal(url.searchParams.get('query'), 'a&b=c#x?y')
  })
})

describe('map on the contact page', () => {
  it('is exactly the embed address supplied by the association', () => {
    assert.equal(ASSOCIATION_MAP_EMBED, 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3194.749315668277!2d-7.576200300000001!3d33.56331900000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda632d3200430db%3A0x282063eb649e4b70!2sAssociation%20Jeunesse%20De%20Future!5e1!3m2!1sar!2sae')
  })
})
