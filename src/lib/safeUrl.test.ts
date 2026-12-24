import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { isExternalHref, safeLinkHref } from './safeUrl.ts'

describe('safeLinkHref — kept', () => {
  const kept: Array<[string, string]> = [
    ['https://www.example.org/page?a=1#x', 'https://www.example.org/page?a=1#x'],
    ['http://example.org', 'http://example.org/'],
    ['mailto:contact@example.org', 'mailto:contact@example.org'],
    ['tel:+212600000000', 'tel:+212600000000'],
    ['/ar/projects/caravane', '/ar/projects/caravane'],
    ['#section', '#section'],
    ['  https://example.org  ', 'https://example.org/'],
    ['//example.org/x', 'https://example.org/x'],
    ['www.example.org', 'https://www.example.org'],
  ]
  for (const [input, want] of kept) it(`keeps ${input.trim()}`, () => assert.equal(safeLinkHref(input), want))
})

describe('safeLinkHref — dropped', () => {
  const dropped = [
    'javascript:alert(1)', 'JAVASCRIPT:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'java\nscript:alert(1)',
    'javas\u200Bcript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=', 'vbscript:msgbox(1)', 'file:///etc/passwd',
    'https://user:pass@example.org', '/\\evil.example', '', '   ', null, undefined, 42, 'x'.repeat(3000),
  ]
  for (const input of dropped) it(`drops ${JSON.stringify(input)?.slice(0, 40)}`, () => assert.equal(safeLinkHref(input), null))
})

describe('isExternalHref', () => {
  it('detects absolute web links only', () => {
    assert.equal(isExternalHref('https://example.org'), true)
    assert.equal(isExternalHref('/ar'), false)
    assert.equal(isExternalHref('mailto:a@b.c'), false)
  })
})
