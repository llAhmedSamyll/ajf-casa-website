import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

// Plain script that also runs before every deployment.
import { checkImportMap } from '../../scripts/check-importmap.mjs'
import { fillMissingProviders } from './safeImportMap.ts'

const MEDIA = '/components/admin/MediaUploadHandler#MediaUploadHandler'

describe('admin importMap.js', () => {
  it('contains every admin component, including those used only with S3 storage', () => {
    const { used, missing, dead } = checkImportMap()
    assert.ok(used.includes(MEDIA))
    assert.deepEqual(missing, [])
    assert.deepEqual(dead, [])
  })
  it('catches the fault that made the live dashboard white', () => {
    const map = readFileSync(new URL('../app/(payload)/admin/importMap.js', import.meta.url), 'utf8')
    assert.deepEqual(checkImportMap(map.replaceAll(`"${MEDIA}":`, '"x":')).missing, [MEDIA])
  })
})

describe('fillMissingProviders', () => {
  it('completes the same map object, replacing only a missing provider by one that shows the page', (t) => {
    const log = t.mock.method(console, 'error', () => {})
    const Good = () => null
    const map: Record<string, unknown> = { '/a#A': Good }
    fillMissingProviders(map, ['/a#A'])
    assert.deepEqual(Object.keys(map), ['/a#A'])
    fillMissingProviders(map, ['/a#A', { path: '/b#B' }, { path: '/c', exportName: 'C' }])
    fillMissingProviders(map, [{ path: '/b#B' }]) // next request: already completed, logged once
    assert.equal(map['/a#A'], Good)
    assert.equal(log.mock.callCount(), 2)
    for (const key of ['/b#B', '/c#C']) assert.equal((map[key] as (p: { children: string }) => unknown)({ children: 'page' }), 'page')
  })
})
