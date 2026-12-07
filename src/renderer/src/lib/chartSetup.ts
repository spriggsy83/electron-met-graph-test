import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'

// Register only the pieces we use so unused Chart.js code is tree-shaken out.
ChartJS.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
)

ChartJS.defaults.font.family = '"Segoe UI", system-ui, sans-serif'
ChartJS.defaults.font.size = 16
ChartJS.defaults.color = '#111111'
