/**
 * Runs first in "npm run build:deploy". A component missing from importMap.js still builds, but gave a white
 * dashboard on the live site. If one is missing the deployment stops here and the current site stays online.
 * Plain Node, no packages: it only reads the source files.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const mapFile = join(src, 'app', '(payload)', 'admin', 'importMap.js')

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const path = join(dir, e.name)
  if (e.isDirectory()) return e.name === 'migrations' ? [] : files(path)
  return /\.tsx?$/.test(e.name) && !e.name.endsWith('.test.ts') ? [path] : []
})

/** Every admin component named anywhere in the code, including those registered only when S3 storage is on. */
export function checkImportMap(map = readFileSync(mapFile, 'utf8')) {
  const used = new Set(files(src).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/['"]((?:\/components\/|@payloadcms\/)[\w/-]+#\w+)['"]/g)].map((m) => m[1])))
  const targets = [...map.matchAll(/from '(\.\.\/[^']+)'/g)].map((m) => m[1])
  return {
    used: [...used],
    missing: [...used].filter((k) => !map.includes(`"${k}":`)),
    dead: targets.filter((t) => !['.tsx', '.ts'].some((ext) => existsSync(join(mapFile, '..', t) + ext))),
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { used, missing, dead } = checkImportMap()
  if (missing.length || dead.length) {
    console.error('Admin importMap.js is incomplete; the dashboard would open white. Run: npm run generate:importmap')
    for (const k of missing) console.error(`  missing: ${k}`)
    for (const k of dead) console.error(`  file not found: ${k}`)
    process.exit(1)
  }
  console.log(`Admin importMap.js OK (${used.length} components)`)
}
