import { deflateSync } from 'node:zlib'

/**
 * Adds drawings, texts (as pictures) and photos on top of the first page of an existing one-page PDF and
 * returns the new PDF, without any extra package. The original bytes stay untouched: the additions are
 * appended as a standard PDF "incremental update". Made for our own blank form (classic cross-reference
 * table, as Chrome writes it); any other kind of PDF is refused with an error.
 * Coordinates are PDF points from the bottom-left corner.
 */
export type Mark =
  | { kind: 'ink'; x: number; y: number; w: number; h: number; alpha: Buffer; pw: number; ph: number; color: readonly [number, number, number] }
  | { kind: 'photo'; x: number; y: number; w: number; h: number; jpeg: Buffer; pw: number; ph: number; clip?: string }
  | { kind: 'draw'; ops: string }

const n = (v: number) => String(Math.round(v * 1000) / 1000)

/** An empty one-page PDF of the given size, in the structure overlayPdf() expects. */
export function newPdf(width: number, height: number, title: string): Buffer {
  const utf16 = Buffer.from(`\ufeff${title}`, 'utf16le').swap16().toString('hex').toUpperCase()
  const objects = ['<</Type /Catalog\n/Pages 2 0 R>>', '<</Type /Pages\n/Count 1\n/Kids [3 0 R]>>',
    `<</Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 ${n(width)} ${n(height)}]\n/Resources <</ProcSet [/PDF /ImageB /ImageC]\n/XObject <<>>>>\n/Contents 4 0 R>>`,
    '<</Length 2>>\nstream\nq \nendstream', `<</Title <${utf16}>\n/Creator (AJF CASA)>>`]
  let out = '%PDF-1.4\n'
  const at = objects.map((o, i) => { const pos = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return pos })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objects.length + 1}\n/Root 1 0 R\n/Info 5 0 R>>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

export function overlayPdf(base: Buffer, marks: Mark[]): Buffer {
  const text = base.toString('latin1')
  const prev = text.match(/startxref\s+(\d+)\s+%%EOF\s*$/)?.[1]
  const trailer = text.slice(text.lastIndexOf('trailer'))
  const size = Number(trailer.match(/\/Size (\d+)/)?.[1])
  const root = trailer.match(/\/Root (\d+ \d+ R)/)?.[1]
  const info = trailer.match(/\/Info (\d+ \d+ R)/)?.[1]
  const page = text.match(/(?:^|\n)(\d+) 0 obj\s*(<<\/Type \/Page\n[\s\S]*?)\nendobj/)
  const contents = page?.[2]?.match(/\/Contents (\d+ 0 R)/)?.[1]
  if (!prev || !size || !root || !page || !contents || !/\/XObject <</.test(page[2]!)) throw new Error('pdfOverlay: unexpected PDF structure')

  const chunks: Buffer[] = [base, Buffer.from('\n')]
  let length = base.length + 1
  const offsets: [number, number][] = []
  let next = size
  const put = (b: Buffer | string) => { const x = typeof b === 'string' ? Buffer.from(b, 'latin1') : b; chunks.push(x); length += x.length }
  const object = (id: number, dict: string, stream?: Buffer) => {
    offsets.push([id, length])
    put(`${id} 0 obj\n${dict}`)
    if (stream) { put('\nstream\n'); put(stream); put('\nendstream') }
    put('\nendobj\n')
    return id
  }
  const add = (dict: string, stream?: Buffer) => object(next++, dict, stream)

  const names: string[] = []
  const ops: string[] = ['Q q'] // closes the original page's own drawing state, then starts ours
  const show = (id: number, m: { x: number; y: number; w: number; h: number; clip?: string }) => {
    names.push(`/AJF${id} ${id} 0 R`)
    ops.push(`q ${m.clip ? `${m.clip} W n ` : ''}${n(m.w)} 0 0 ${n(m.h)} ${n(m.x)} ${n(m.y)} cm /AJF${id} Do Q`)
  }
  for (const m of marks) {
    if (m.kind === 'draw') ops.push(`q ${m.ops} Q`)
    else if (m.kind === 'photo') show(add(`<</Type /XObject /Subtype /Image /Width ${m.pw} /Height ${m.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${m.jpeg.length}>>`, m.jpeg), m)
    else {
      // One flat colour seen through the shape of the letters.
      const a = deflateSync(m.alpha, { level: 9 })
      const mask = add(`<</Type /XObject /Subtype /Image /Width ${m.pw} /Height ${m.ph} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${a.length}>>`, a)
      show(add(`<</Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${mask} 0 R /Length 3>>`, Buffer.from(m.color)), m)
    }
  }
  ops.push('Q')
  const open = add('<</Length 2>>', Buffer.from('q '))
  const body = deflateSync(Buffer.from(ops.join('\n'), 'latin1'))
  const mine = add(`<</Filter /FlateDecode /Length ${body.length}>>`, body)
  object(Number(page[1]), page[2]!.replace(/\/Contents \d+ 0 R/, `/Contents [${open} 0 R ${contents} ${mine} 0 R]`).replace('/XObject <<', `/XObject <<${names.join(' ')} `))

  const start = length
  offsets.sort((a, b) => a[0] - b[0])
  put('xref\n')
  for (const [id, at] of offsets) put(`${id} 1\n${String(at).padStart(10, '0')} 00000 n \n`)
  put(`trailer\n<</Size ${next} /Root ${root}${info ? ` /Info ${info}` : ''} /Prev ${prev}>>\nstartxref\n${start}\n%%EOF\n`)
  return Buffer.concat(chunks)
}
