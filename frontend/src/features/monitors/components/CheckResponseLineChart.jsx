import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMs } from '../../../lib/formatters.js'

/**
 * Recharts drawing only (lazy default export, like ResponseTimeLineChart).
 * Failed checks have no response time: `null` + `connectNulls={false}` leaves a gap.
 * The dashed line is the monitor's degraded threshold.
 */
export default function CheckResponseLineChart({ data, thresholdMs }) {
  return (
    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 260 }}>
      <LineChart
        accessibilityLayer={false}
        data={data}
        margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dde3ec" />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={24} />
        <YAxis
          domain={[0, (dataMax) => Math.max(dataMax, thresholdMs)]}
          tick={{ fontSize: 12 }}
          width={72}
          tickFormatter={(value) => formatMs(value)}
        />
        <Tooltip
          formatter={(value) => formatMs(value)}
          labelFormatter={(label, payload) => payload?.[0]?.payload.tooltipLabel ?? label}
        />
        <ReferenceLine y={thresholdMs} stroke="#a35a00" strokeDasharray="4 4" />
        <Line
          type="monotone"
          dataKey="responseTimeMs"
          name="Response time"
          stroke="#2f5bea"
          strokeWidth={2}
          dot={false}
          connectNulls={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
