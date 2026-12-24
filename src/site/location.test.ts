import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ASSOCIATION_MAP_PIN, mapLink } from './location.ts'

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
