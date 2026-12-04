import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import { TRIP_KIND_LABEL, tripDayCount, tripDayDate, tripTotals, type TripItemRow, type TripRow } from '../data/trips'
import { costLabel, formatMoney, formatUsd, type TripRate } from './money'
import { bookingLines } from './shared'

const PAGE = { width: 612, height: 792 } // US Letter, points
const MARGIN = 54
const CONTENT_WIDTH = PAGE.width - MARGIN * 2
const INK = rgb(0.11, 0.13, 0.17)
const MUTED = rgb(0.42, 0.45, 0.5)
const ACCENT = rgb(0.18, 0.43, 0.42)
const RULE = rgb(0.85, 0.85, 0.82)
const DANGER = rgb(0.66, 0.28, 0.23)
const FIELD_BG = rgb(0.98, 0.97, 0.94)
/** Blank fill-in lines under each day and under Ideas. */
const BLANK_ROWS = 3

/** Characters the built-in PDF fonts lack, swapped for close equivalents. */
const FALLBACKS: Record<string, string> = { '→': '->', '←': '<-', '✓': 'v', '✔': 'v', '★': '*', '☆': '*', '≈': '~', '\t': ' ' }

function dayLabel(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function fileSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'trip'
  )
}

export function tripPdfFilename(trip: Pick<TripRow, 'name'>): string {
  return `${fileSlug(trip.name)}-itinerary.pdf`
}

class Writer {
  private pages: PDFPage[] = []
  private page!: PDFPage
  private y = 0
  private encodable = new Map<string, boolean>()

  constructor(
    private doc: PDFDocument,
    private regular: PDFFont,
    private bold: PDFFont,
  ) {
    this.newPage()
  }

  private newPage() {
    this.page = this.doc.addPage([PAGE.width, PAGE.height])
    this.pages.push(this.page)
    this.y = PAGE.height - MARGIN
  }

  /** Keeps text the standard fonts can draw; anything else becomes a close equivalent or "?". */
  clean(text: string): string {
    let out = ''
    for (const ch of text.normalize('NFC').replace(/\r\n?/g, '\n')) {
      if (ch === '\n') {
        out += ch
        continue
      }
      const sub = FALLBACKS[ch]
      if (sub) {
        out += sub
        continue
      }
      let ok = this.encodable.get(ch)
      if (ok === undefined) {
        try {
          this.regular.widthOfTextAtSize(ch, 10)
          ok = true
        } catch {
          ok = false
        }
        this.encodable.set(ch, ok)
      }
      // Emoji and other symbols are dropped; letters from other scripts show as "?".
      out += ok ? ch : /\p{L}|\p{N}/u.test(ch) ? '?' : ''
    }
    return out
  }

  wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const lines: string[] = []
    for (const para of this.clean(text).split('\n')) {
      let line = ''
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word
        if (font.widthOfTextAtSize(next, size) <= width) {
          line = next
          continue
        }
        if (line) lines.push(line)
        // Break words longer than a whole line (long links, for example).
        let rest = word
        while (font.widthOfTextAtSize(rest, size) > width) {
          let cut = rest.length - 1
          while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--
          lines.push(rest.slice(0, cut))
          rest = rest.slice(cut)
        }
        line = rest
      }
      lines.push(line)
    }
    return lines
  }

  /** Starts a new page unless `height` more points fit on this one. */
  ensure(height: number) {
    if (this.y - height < MARGIN + 20) this.newPage()
  }

  gap(h: number) {
    this.y -= h
  }

  text(text: string, opts: { size?: number; font?: 'regular' | 'bold'; color?: ReturnType<typeof rgb>; x?: number; width?: number; leading?: number } = {}) {
    const size = opts.size ?? 10
    const font = opts.font === 'bold' ? this.bold : this.regular
    const x = opts.x ?? MARGIN
    const leading = opts.leading ?? size * 1.35
    for (const line of this.wrap(text, font, size, opts.width ?? CONTENT_WIDTH - (x - MARGIN))) {
      this.ensure(leading)
      this.y -= leading
      this.page.drawText(line, { x, y: this.y + (leading - size) / 2, size, font, color: opts.color ?? INK })
    }
  }

  rule() {
    this.ensure(8)
    this.y -= 4
    this.page.drawLine({ start: { x: MARGIN, y: this.y }, end: { x: PAGE.width - MARGIN, y: this.y }, thickness: 0.6, color: RULE })
    this.y -= 4
  }

  checkbox(done: boolean, topY: number) {
    const size = 9
    const x = MARGIN
    const y = topY - size - 3
    this.page.drawRectangle({ x, y, width: size, height: size, borderColor: MUTED, borderWidth: 0.8 })
    if (done) {
      this.page.drawLine({ start: { x: x + 1.8, y: y + 4.6 }, end: { x: x + 3.8, y: y + 2.2 }, thickness: 1.2, color: ACCENT })
      this.page.drawLine({ start: { x: x + 3.8, y: y + 2.2 }, end: { x: x + 7.4, y: y + 7.4 }, thickness: 1.2, color: ACCENT })
    }
  }

  get cursor() {
    return this.y
  }

  /** A "+" and an empty line to type on: a fill-in field in Adobe Acrobat Reader and most PDF apps. */
  blankRow(name: string) {
    const height = 18
    this.ensure(height + 6)
    const top = this.y
    this.page.drawText('+', { x: MARGIN + 1.5, y: top - 13, size: 11, font: this.regular, color: MUTED })
    const x = MARGIN + 18
    this.field(name, { x, y: top - height, width: PAGE.width - MARGIN - x, height })
    this.y -= height + 6
  }

  /** A larger fill-in box that takes several lines of text. */
  blankBox(name: string, height: number) {
    this.ensure(height + 6)
    this.field(name, { x: MARGIN, y: this.y - height, width: CONTENT_WIDTH, height }, true)
    this.y -= height + 6
  }

  private field(name: string, at: { x: number; y: number; width: number; height: number }, multiline = false) {
    const field = this.doc.getForm().createTextField(name)
    if (multiline) field.enableMultiline()
    field.addToPage(this.page, { ...at, font: this.regular, textColor: INK, borderColor: MUTED, borderWidth: 0.6, backgroundColor: FIELD_BG })
    field.setFontSize(10)
  }

  footer(label: string) {
    const total = this.pages.length
    this.pages.forEach((p, i) => {
      const text = this.clean(`${label} · Page ${i + 1} of ${total}`)
      p.drawText(text, { x: MARGIN, y: MARGIN - 24, size: 8, font: this.regular, color: MUTED })
    })
  }
}

function itemBlock(w: Writer, item: TripItemRow, rates: Record<string, TripRate>, date: string | null, hideConfirmation: boolean) {
  const meta = [
    TRIP_KIND_LABEL[item.kind],
    item.place,
    item.points ? `${item.points.toLocaleString('en-US')} points` : null,
    item.costAmount ? costLabel(item.costAmount, item.costCurrency, rates, { code: item.costCurrency !== 'USD' }) : null,
  ]
    .filter(Boolean)
    .join(' · ')
  // Keep the title and its first details together on one page.
  w.ensure(item.urgent ? 44 : 32)
  const x = MARGIN + 18
  if (item.urgent) w.text('URGENT · STAYING ON THE TRIP', { font: 'bold', size: 8, color: DANGER, x, leading: 11 })
  const top = w.cursor
  w.checkbox(item.done, top)
  w.text(item.time ? `${item.time}   ${item.title}` : item.title, { font: 'bold', size: 11, x })
  if (meta) w.text(meta, { size: 9.5, color: MUTED, x })
  if (item.url) w.text(item.url, { size: 8.5, color: ACCENT, x })
  const booking = bookingLines({ kind: item.kind, time: item.time, booking: item.booking ?? null }, date, { hideConfirmation })
  if (booking.length) w.text(booking.map((l) => `${l.label}: ${l.value}`).join('  ·  '), { size: 9, x })
  if (item.notes) w.text(item.notes, { size: 9.5, x })
  w.gap(6)
}

/** A few blank lines to add plans on, named like "day-2-add-1" so filled-in copies stay readable. */
function blankRows(w: Writer, prefix: string) {
  w.gap(4)
  w.text('Add more:', { size: 8.5, color: MUTED, x: MARGIN + 18, leading: 12 })
  for (let n = 1; n <= BLANK_ROWS; n++) w.blankRow(`${prefix}-add-${n}`)
}

/** A printable itinerary: trip details, each day with its plans (tick boxes, urgent marks, then blank fill-in lines), unscheduled ideas, and a notes box. */
export async function buildTripPdf(trip: TripRow, items: TripItemRow[], now = new Date(), opts: { hideConfirmation?: boolean } = {}): Promise<Uint8Array> {
  const hide = opts.hideConfirmation ?? false
  const doc = await PDFDocument.create()
  doc.setTitle(`${trip.name} itinerary`)
  doc.setCreator('Points & Paradise')
  doc.setProducer('Points & Paradise')
  doc.setCreationDate(now)
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const w = new Writer(doc, regular, await doc.embedFont(StandardFonts.HelveticaBold))
  const days = tripDayCount(trip)
  const totals = tripTotals(items, trip.rates)
  const urgent = items.filter((i) => i.urgent).length

  w.text(trip.name, { font: 'bold', size: 20, leading: 26 })
  const when = trip.startDate && trip.endDate ? `${dayLabel(trip.startDate)} to ${dayLabel(trip.endDate)}` : `${days} day${days === 1 ? '' : 's'}, dates not set`
  w.text([trip.destination, when].filter(Boolean).join(' · '), { size: 11, color: MUTED })
  const sums = [
    `${totals.items} thing${totals.items === 1 ? '' : 's'} planned`,
    totals.done ? `${totals.done} done` : null,
    urgent ? `${urgent} urgent` : null,
    totals.points ? `${totals.points.toLocaleString('en-US')} points used` : null,
    totals.cashUsd ? `${formatUsd(totals.cashUsd)} cash` : null,
    ...Object.entries(totals.unconverted).map(([c, a]) => `plus ${formatMoney(a, c, { code: true })} (no rate yet)`),
  ].filter(Boolean)
  w.text(sums.join(' · '), { size: 10, color: MUTED })
  const rateNotes = Object.entries(trip.rates).map(([c, r]) => `1 USD = ${r.perUsd.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${c} (${r.source === 'manual' ? 'own rate' : 'rate'} from ${r.asOf})`)
  if (rateNotes.length) w.text(`Dollar amounts use: ${rateNotes.join('; ')}`, { size: 8.5, color: MUTED })
  if (trip.notes) {
    w.gap(6)
    w.text(trip.notes, { size: 10 })
  }
  w.gap(6)
  if (urgent) w.text('Plans marked URGENT are set: they are staying on the trip.', { font: 'bold', size: 9.5, color: DANGER })
  w.text('The empty boxes are for adding your own plans. Open this PDF in Adobe Acrobat Reader (free) to type in them, then save it and send it back.', { size: 9, color: MUTED })
  w.gap(10)

  for (let day = 1; day <= days; day++) {
    const date = tripDayDate(trip, day)
    w.ensure(48)
    w.text(date ? `Day ${day} · ${dayLabel(date)}` : `Day ${day}`, { font: 'bold', size: 13, leading: 20 })
    w.rule()
    const list = items.filter((i) => i.day === day)
    if (!list.length) w.text('Nothing planned yet.', { size: 9.5, color: MUTED })
    for (const item of list) itemBlock(w, item, trip.rates, date, hide)
    blankRows(w, `day-${day}`)
    w.gap(8)
  }

  w.ensure(48)
  w.text('Ideas (not on a day yet)', { font: 'bold', size: 13, leading: 20 })
  w.rule()
  for (const item of items.filter((i) => i.day == null)) itemBlock(w, item, trip.rates, null, hide)
  blankRows(w, 'ideas')
  w.gap(8)

  w.ensure(130)
  w.text('Notes', { font: 'bold', size: 13, leading: 20 })
  w.rule()
  w.gap(4)
  w.blankBox('notes', 96)

  // Draw every fill-in box with the font already in the file, rather than embedding another copy.
  doc.getForm().updateFieldAppearances(regular)
  w.footer(`${trip.name} · made with Points & Paradise on ${now.toISOString().slice(0, 10)}`)
  return doc.save()
}
