import { useMemo } from 'react'
import { Chart } from 'react-chartjs-2'
import type { ChartData, ChartOptions } from 'chart.js'
import type { MonthlyClimatology } from '@shared/types'
import '@renderer/lib/chartSetup'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec']

const COLORS = { rain: '#87CEFA', maxTemp: 'red', minTemp: 'orange' }

interface Props {
  climatology: MonthlyClimatology
}

/** Monthly rainfall bars (left axis) with max/min temperature lines (right axis). */
export function ClimateChart({ climatology }: Props) {
  const data = useMemo<ChartData<'bar' | 'line', number[], string>>(
    () => ({
      labels: MONTHS,
      datasets: [
        {
          type: 'bar',
          label: 'Rainfall (mm)',
          data: climatology.rainMm,
          yAxisID: 'yRain',
          backgroundColor: COLORS.rain,
          categoryPercentage: 1,
          barPercentage: 0.8,
          order: 2, // drawn first, so the lines sit on top
        },
        {
          type: 'line',
          label: 'Mean max temperature (°C)',
          data: climatology.maxTempC,
          yAxisID: 'yTemp',
          borderColor: COLORS.maxTemp,
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 0,
          order: 1,
        },
        {
          type: 'line',
          label: 'Mean min temperature (°C)',
          data: climatology.minTempC,
          yAxisID: 'yTemp',
          borderColor: COLORS.minTemp,
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 0,
          order: 1,
        },
      ],
    }),
    [climatology],
  )

  const options = useMemo<ChartOptions<'bar' | 'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: `Long term average data for years : ${climatology.firstYear}- ${climatology.lastYear}`,
          font: { size: 22, weight: 'normal' },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: '#000' },
          title: { display: true, text: 'Month' },
        },
        yRain: {
          type: 'linear',
          position: 'left',
          min: 0,
          max: 80, // fixed to match the reference graph; use suggestedMax for general data
          grid: { display: false },
          border: { display: false },
          ticks: { stepSize: 20, callback: (v) => (Number(v) < 80 ? v : '') },
          title: { display: true, text: 'Rainfall' },
        },
        yTemp: {
          type: 'linear',
          position: 'right',
          min: 4,
          max: 35,
          grid: { display: false },
          border: { display: false },
          afterBuildTicks: (axis) => {
            axis.ticks = [10, 20, 30].map((value) => ({ value }))
          },
          title: { display: true, text: 'Temperature' },
        },
      },
    }),
    [climatology.firstYear, climatology.lastYear],
  )

  return (
    <Chart<'bar' | 'line', number[], string>
      type="bar"
      data={data}
      options={options}
      role="img"
      aria-label={`Monthly average rainfall and temperature, ${climatology.firstYear} to ${climatology.lastYear}`}
    />
  )
}
