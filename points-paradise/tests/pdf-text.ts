import { inflateSync } from 'node:zlib'

/**
 * The text drawn on a PDF's pages, for tests. Page contents are compressed and pdf-lib
 * writes text as hex strings, so this unpacks every stream; look for `pdfHex(text)` in it.
 */
export function pdfStreams(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes)
  let out = ''
  for (let at = raw.indexOf('stream'); at !== -1; at = raw.indexOf('stream', at + 6)) {
    const start = raw[at + 6] === 0x0d ? at + 8 : at + 7
    const end = raw.indexOf('endstream', start)
    if (end === -1) break
    try {
      out += inflateSync(raw.subarray(start, end)).toString('latin1')
    } catch {
      // Not a compressed stream.
    }
    at = end
  }
  return out.toUpperCase()
}

/** How pdf-lib writes `text` (in the standard fonts' encoding) inside a page stream. */
export function pdfHex(text: string): string {
  return Buffer.from(text, 'latin1').toString('hex').toUpperCase()
}
