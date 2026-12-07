import type { MonthlyClimatology } from '@shared/types'

export class MetParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MetParseError'
  }
}

/**
 * Columns every supported file must have. Anything else (site, dates, radn, evap, vp, code, ...)
 * varies between files and is ignored.
 */
const REQUIRED_COLUMNS = ['year', 'day', 'maxt', 'mint', 'rain'] as const

const splitFields = (line: string): string[] => line.trim().split(/\s+/)

/**
 * The header is the first non-comment line that names both a `year` and a `day` column.
 * The first column can be anything (`site`, `xDate`, `#Date`, or nothing special), so we don't
 * anchor on it. Comment lines start with `!`; a leading `#` is NOT a comment because some files
 * use `#Date` as a column name.
 */
function findHeaderIndex(lines: string[]): number {
  return lines.findIndex((line) => {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('!')) return false
    const names = new Set(splitFields(trimmed).map((name) => name.toLowerCase()))
    return names.has('year') && names.has('day')
  })
}

/**
 * Parses a .met weather file and reduces its daily rows to long-term monthly averages.
 * Pure function: no Electron or filesystem access, so it is trivial to unit test.
 */
export function parseMet(text: string): MonthlyClimatology {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)

  const headerIndex = findHeaderIndex(lines)
  if (headerIndex === -1) {
    throw new MetParseError('No data table found. Is this a .met weather file?')
  }

  const columns = splitFields(lines[headerIndex]).map((name) => name.toLowerCase())
  const columnIndex = Object.fromEntries(
    REQUIRED_COLUMNS.map((name) => [name, columns.indexOf(name)]),
  )
  const missing = REQUIRED_COLUMNS.filter((name) => columnIndex[name] === -1)
  if (missing.length > 0) {
    throw new MetParseError(`Missing expected column(s): ${missing.join(', ')}`)
  }

  const rainSum = new Array<number>(12).fill(0)
  const maxSum = new Array<number>(12).fill(0)
  const minSum = new Array<number>(12).fill(0)
  const dayCount = new Array<number>(12).fill(0)
  const years = new Set<number>()

  // Rows that aren't numeric data (the units line, blanks, stray comments) fail the checks below
  // and are skipped, so we don't need to know how many lines sit between header and data.
  for (const line of lines.slice(headerIndex + 1)) {
    const fields = splitFields(line)
    if (fields.length < columns.length) continue

    const year = Number(fields[columnIndex.year])
    const dayOfYear = Number(fields[columnIndex.day])
    const rain = Number(fields[columnIndex.rain])
    const maxTempC = Number(fields[columnIndex.maxt])
    const minTempC = Number(fields[columnIndex.mint])
    if (![year, dayOfYear, rain, maxTempC, minTempC].every(Number.isFinite)) continue
    if (dayOfYear < 1 || dayOfYear > 366) continue

    // Date.UTC treats dayOfYear as a day offset from January 1 and avoids local-time shifts.
    const month = new Date(Date.UTC(year, 0, dayOfYear)).getUTCMonth()
    years.add(year)
    rainSum[month] += rain
    maxSum[month] += maxTempC
    minSum[month] += minTempC
    dayCount[month] += 1
  }

  if (years.size === 0 || dayCount.some((n) => n === 0)) {
    throw new MetParseError('The file does not contain a full year of daily data.')
  }

  const sortedYears = [...years].sort((a, b) => a - b)
  return {
    firstYear: sortedYears[0],
    lastYear: sortedYears[sortedYears.length - 1],
    // Rain is a monthly total averaged over years; temperatures are means over valid days.
    rainMm: rainSum.map((total) => total / sortedYears.length),
    maxTempC: maxSum.map((sum, month) => sum / dayCount[month]),
    minTempC: minSum.map((sum, month) => sum / dayCount[month]),
  }
}
