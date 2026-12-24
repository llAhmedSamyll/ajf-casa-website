// Run with: npm test   (Node's built-in test runner; no extra packages)
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { optionalInternalPath, safeInternalPath } from './safeRedirect.ts'

const FALLBACK = '/ar/account'

describe('safeInternalPath — accepted internal paths', () => {
  const accepted: Array<[string, string]> = [
    ['/ar/account', '/ar/account'],
    ['/fr/benevolat/atelier-ete', '/fr/benevolat/atelier-ete'],
    ['/ar/volunteer/%D9%88%D8%B1%D8%B4%D8%A9', '/ar/volunteer/%D9%88%D8%B1%D8%B4%D8%A9'],
    ['/ar/volunteer/ورشة', '/ar/volunteer/%D9%88%D8%B1%D8%B4%D8%A9'],
    ['/ar/account?notice=saved&ref=AJF-26-ABC123', '/ar/account?notice=saved&ref=AJF-26-ABC123'],
    ['/ar/account?notice=applied#applications', '/ar/account?notice=applied#applications'],
    ['/fr/actualites?q=a%20b', '/fr/actualites?q=a%20b'],
    ['/ar/account/profile?next=%2Far%2Fvolunteer%2Fx', '/ar/account/profile?next=%2Far%2Fvolunteer%2Fx'],
    ['/ar/projects/../volunteer', '/ar/volunteer'],
    ['/', '/'],
  ]
  for (const [input, expected] of accepted) {
    it(`keeps ${JSON.stringify(input)}`, () => assert.equal(safeInternalPath(input, FALLBACK), expected))
  }
})

describe('safeInternalPath — rejected destinations fall back', () => {
  const rejected = [
    // absolute and scheme URLs
    'https://evil.example', 'http://evil.example/ar/account', 'HTTPS://evil.example', 'ftp://evil.example',
    'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,<script>alert(1)</script>', 'mailto:x@evil.example',
    // protocol-relative and slash tricks
    '//evil.example', '///evil.example', '////evil.example/ar',
    // backslash tricks
    '/\\evil.example', '\\\\evil.example', '\\/evil.example', '/ar\\..\\..\\evil.example',
    // characters browsers strip or that hide a second slash
    '/\t/evil.example', '/\n/evil.example', '/\r/evil.example', ' //evil.example', '/ /evil.example', '/\u0000/evil.example',
    '/\u3000/evil.example', '/\uFEFF/evil.example',
    // encoded variants (single, double, triple)
    '%2F%2Fevil.example', '/%2Fevil.example', '/%2F/evil.example', '/%5Cevil.example', '/%5C%5Cevil.example',
    '/%09/evil.example', '/%0A/evil.example', '/%252Fevil.example', '/%25252Fevil.example', '%5C%5Cevil.example',
    'https%3A%2F%2Fevil.example', '/%E0%A4%A', // malformed encoding
    // relative or credential forms
    'evil.example', 'ar/account', '?next=/ar', '#top', '//@evil.example', '//user:pass@evil.example',
    // empty / wrong types / oversized
    '', null, undefined, 42, {}, ['/ar/account'], '/' + 'a'.repeat(3000),
  ]
  for (const input of rejected) {
    it(`refuses ${JSON.stringify(input)?.slice(0, 60)}`, () => assert.equal(safeInternalPath(input, FALLBACK), FALLBACK))
  }
})

describe('safeInternalPath — prefix (same-language return addresses)', () => {
  it('accepts a path under the prefix', () => {
    assert.equal(safeInternalPath('/ar/volunteer/x?ready=1', FALLBACK, { prefix: '/ar/' }), '/ar/volunteer/x?ready=1')
  })
  it('refuses the other language', () => {
    assert.equal(safeInternalPath('/fr/benevolat/x', FALLBACK, { prefix: '/ar/' }), FALLBACK)
  })
  it('refuses a path that climbs out of the prefix', () => {
    assert.equal(safeInternalPath('/ar/../admin', FALLBACK, { prefix: '/ar/' }), FALLBACK)
    assert.equal(safeInternalPath('/ar/%2E%2E/admin', FALLBACK, { prefix: '/ar/' }), FALLBACK)
  })
  it('refuses a look-alike prefix', () => {
    assert.equal(safeInternalPath('/arx/account', FALLBACK, { prefix: '/ar/' }), FALLBACK)
    assert.equal(safeInternalPath('/ar', FALLBACK, { prefix: '/ar/' }), FALLBACK)
  })
})

describe('optionalInternalPath', () => {
  it('returns the safe path', () => assert.equal(optionalInternalPath('/fr/benevolat', { prefix: '/fr/' }), '/fr/benevolat'))
  it('returns empty for unsafe input', () => {
    assert.equal(optionalInternalPath('//evil.example'), '')
    assert.equal(optionalInternalPath('/\\evil.example', { prefix: '/ar/' }), '')
    assert.equal(optionalInternalPath(undefined), '')
  })
})

describe('the fallback itself is always an internal path built by our code', () => {
  it('result never resolves to another origin', () => {
    const samples = ['/ar/account', '/ar/../fr/x', '/ar/./account', '/ar/account?x=//evil.example', '/ar/account#//evil.example']
    for (const s of samples) {
      const out = safeInternalPath(s, FALLBACK)
      assert.equal(new URL(out, 'https://ajfcasa.example').origin, 'https://ajfcasa.example', s)
    }
  })
})
