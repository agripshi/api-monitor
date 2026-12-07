import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMs } from '../../../lib/formatters.js'

// Hex values mirror --chart-avg / --chart-p95 in tokens.css (SVG attributes need concrete colors).
const SERIES = [
  { dataKey: 'avgResponseTimeMs', name: 'Average', color: '#2f5bea' },
  { dataKey: 'p95ResponseTimeMs', name: 'P95', color: '#a35a00' },
]

/**
 * Recharts drawing only. Loaded lazily (default export required by React.lazy),
 * so the charting library is a separate bundle chunk.
 * `connectNulls={false}` draws a gap for buckets without successful checks instead of a fake 0.
 */
export default function ResponseTimeLineChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 260 }}>
      <LineChart
        accessibilityLayer={false}
        data={data}
        margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dde3ec" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
        <YAxis tick={{ fontSize: 12 }} width={72} tickFormatter={(value) => formatMs(value)} />
        <Tooltip
          formatter={(value) => formatMs(value)}
          labelFormatter={(label, payload) => payload?.[0]?.payload.tooltipLabel ?? label}
        />
        <Legend />
        {SERIES.map((series) => (
          <Line
            key={series.dataKey}
            type="monotone"
            dataKey={series.dataKey}
            name={series.name}
            stroke={series.color}
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
