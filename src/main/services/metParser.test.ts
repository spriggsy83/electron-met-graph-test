import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MetParseError, parseMet } from './metParser'

const HEADER = `!Title = test

[weather.met.weather]
site year day radn maxt mint rain evap
  () () () (MJ/m^2) (oC) (oC) (mm) (mm)
`

/** One row per day of the given year; every day has the same values. */
function syntheticYear(year: number, days: number, maxT: number, minT: number, rain: number) {
  return Array.from(
    { length: days },
    (_, i) => `TEST ${year} ${i + 1} 20.0 ${maxT} ${minT} ${rain} 5.0`,
  ).join('\n')
}

describe('parseMet', () => {
  it('averages rain per year and temperature per day', () => {
    const text =
      HEADER + syntheticYear(2001, 365, 30, 10, 1) + '\n' + syntheticYear(2002, 365, 20, 0, 3)
    const result = parseMet(text)

    expect(result.firstYear).toBe(2001)
    expect(result.lastYear).toBe(2002)
    // January: 31 days x (1mm + 3mm) / 2 years
    expect(result.rainMm[0]).toBeCloseTo(62)
    expect(result.maxTempC[0]).toBeCloseTo(25)
    expect(result.minTempC[0]).toBeCloseTo(5)
  })

  it('places day 60 of a leap year in February, and of a normal year in March', () => {
    const leap = parseMet(HEADER + syntheticYear(2000, 366, 25, 5, 1))
    const normal = parseMet(HEADER + syntheticYear(2001, 365, 25, 5, 1))
    expect(leap.rainMm[1]).toBeCloseTo(29) // Feb 29 days
    expect(normal.rainMm[1]).toBeCloseTo(28)
  })

  it('rejects text with no data table', () => {
    expect(() => parseMet('just some text')).toThrow(MetParseError)
  })

  it('rejects a table missing a required column', () => {
    expect(() => parseMet('site year day maxt mint\n() () () () ()\n')).toThrow(/rain/)
  })

  it('rejects a table with too little data', () => {
    expect(() => parseMet(HEADER + syntheticYear(2001, 10, 30, 10, 1))).toThrow(MetParseError)
  })

  it('matches the long-term averages of the Goondiwindi sample file', () => {
    const text = readFileSync(resolve('sample-data/AU_Goondiwindi.met'), 'utf8')
    const result = parseMet(text)

    expect([result.firstYear, result.lastYear]).toEqual([1940, 1989])
    expect(result.rainMm[0]).toBeCloseTo(79.7, 1) // January
    expect(result.maxTempC[0]).toBeCloseTo(33.6, 1)
    expect(result.minTempC[6]).toBeCloseTo(5.0, 1) // July
  })
})

/** Header + units lines from real-world files that differ in their extra columns. */
const VARIANTS = [
  {
    name: 'no site column, with vp and code',
    sep: '  ',
    header: 'year  day radn  maxt   mint  rain  evap    vp   code',
    units: '()   () (MJ/m^2) (oC)  (oC)  (mm)  (mm) (hPa)     ()',
  },
  {
    name: 'tab separated, xDate first column',
    sep: '\t',
    header: 'xDate\tyear\tday\train\tmaxt\tmint\tmean\tradn\twind\tvp',
    units: '()\t()\t()\t(mm)\t(oC)\t(oC)\t(oC)\t(MJ/m2)\t(m/s)\t(mbar)',
  },
  {
    name: 'two radn columns, diffuse fraction',
    sep: '   ',
    header:
      'year   day   radnSILO   radn   DiffuseFraction   maxt   mint   rain   evap   vp   code',
    units: '()   ()   (MJ/m^2)   (MJ/m^2)   ()   (oC)   (oC)   (mm)   (mm)   (hPa)   ()',
  },
  {
    name: 'minimal, site first, mislabelled units',
    sep: '    ',
    header: 'site        year    day     radn    maxt    mint    rain',
    units: '()           ()      ()      ()     (MJ)    (oC)    (oC)',
  },
  {
    name: 'tab separated, #Date first column',
    sep: '\t',
    header: '#Date\tyear\tday\train\tmaxt\tmint\tmean\tradn\twind\tvp',
    units: '()\t()\t()\t(mm)\t(oC)\t(oC)\t(oC)\t(MJ/m2/d)\t(m/s)\t(mbar)',
  },
]

/** Builds one data row matching `header`; maxt/mint/rain get known values, other columns junk. */
function variantRow(header: string, sep: string, year: number, day: number): string {
  const known: Record<string, string> = { maxt: '30', mint: '10', rain: '1' }
  const fixed: Record<string, string> = {
    site: 'TEST',
    xdate: '1/01/2001',
    '#date': '1/01/2001',
    code: '200000',
  }
  return header
    .trim()
    .split(/\s+/)
    .map((name) => {
      const key = name.toLowerCase()
      if (key === 'year') return String(year)
      if (key === 'day') return String(day)
      return known[key] ?? fixed[key] ?? '7.7' // junk that must never leak into results
    })
    .join(sep)
}

function variantFile(v: (typeof VARIANTS)[number], year = 2001, days = 365): string {
  const rows = Array.from({ length: days }, (_, i) => variantRow(v.header, v.sep, year, i + 1))
  return [v.header, v.units, ...rows].join('\n')
}

describe('parseMet column variations', () => {
  it.each(VARIANTS)('reads the right columns: $name', (variant) => {
    const result = parseMet(variantFile(variant))

    expect(result.firstYear).toBe(2001)
    expect(result.lastYear).toBe(2001)
    expect(result.rainMm[0]).toBeCloseTo(31) // 31 January days x 1 mm
    expect(result.maxTempC.every((t) => t === 30)).toBe(true)
    expect(result.minTempC.every((t) => t === 10)).toBe(true)
  })

  it('ignores column order and header capitalisation', () => {
    const header = 'Rain MinT MaxT Day Year'
    const rows = Array.from({ length: 365 }, (_, i) => `2 4 6 ${i + 1} 2001`)
    const result = parseMet([header, ...rows].join('\n'))
    expect(result.maxTempC[0]).toBeCloseTo(6)
    expect(result.minTempC[0]).toBeCloseTo(4)
    expect(result.rainMm[0]).toBeCloseTo(62)
  })

  it('copes with a units line that is missing, or extra lines between header and data', () => {
    const v = VARIANTS[0]
    const rows = Array.from({ length: 365 }, (_, i) => variantRow(v.header, v.sep, 2001, i + 1))
    expect(() => parseMet([v.header, ...rows].join('\n'))).not.toThrow()
    expect(() => parseMet([v.header, v.units, '', '! note', ...rows].join('\n'))).not.toThrow()
  })

  it('ignores ! comment lines that mention column names', () => {
    const v = VARIANTS[0]
    const comment = '! the year and day columns are followed by maxt mint rain'
    expect(() => parseMet(comment + '\n' + variantFile(v))).not.toThrow()
  })

  it('handles a byte-order mark and Windows line endings', () => {
    const text = '\uFEFF' + variantFile(VARIANTS[1]).replace(/\n/g, '\r\n')
    expect(parseMet(text).rainMm[0]).toBeCloseTo(31)
  })
})
