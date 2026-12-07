/** Long-term monthly summary of a daily weather record. Arrays are Jan..Dec. */
export interface MonthlyClimatology {
  firstYear: number
  lastYear: number
  /** Mean monthly rainfall total, mm */
  rainMm: number[]
  /** Mean daily maximum temperature, °C */
  maxTempC: number[]
  /** Mean daily minimum temperature, °C */
  minTempC: number[]
}
