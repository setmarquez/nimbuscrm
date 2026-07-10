import { useId } from 'react'

interface LineAreaProps {
  variant: 'line' | 'area'
  data: number[]
  color: string
  height?: number
}

interface BarsProps {
  variant: 'bars'
  data: number[]
  color: string
  height?: number
  highlightLast?: boolean
}

interface SegmentsProps {
  variant: 'segments'
  segments: { value: number; color: string }[]
  height?: number
}

type SparklineProps = LineAreaProps | BarsProps | SegmentsProps

// Builds a smooth Catmull-Rom-to-Bezier curve through the data points (matches the
// type="monotone" curve used by the bigger recharts charts elsewhere in the app),
// instead of a jagged point-to-point polyline.
function toSmoothPath(data: number[], height: number): string {
  if (data.length === 0) return ''
  const max = Math.max(...data, 0)
  const min = Math.min(...data, 0)
  const range = max - min || 1
  const stepX = data.length > 1 ? 100 / (data.length - 1) : 0
  const points = data.map((v, i) => ({
    x: i * stepX,
    y: height - ((v - min) / range) * height,
  }))

  if (points.length < 3) {
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')
  }

  let path = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    path += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2.x.toFixed(2)},${p2.y.toFixed(2)}`
  }
  return path
}

export function Sparkline(props: SparklineProps) {
  const gradientId = useId()
  const height = props.height ?? 30

  if (props.variant === 'bars') {
    const { data, color, highlightLast = true } = props
    const max = Math.max(...data, 1)
    return (
      <div className="flex items-end gap-1" style={{ height }}>
        {data.map((v, i) => (
          <div
            key={i}
            className={`flex-1 rounded-sm ${highlightLast && i === data.length - 1 ? '' : 'bg-nimbus-border dark:bg-nimbus-border-dark'}`}
            style={{
              height: `${Math.max((v / max) * 100, 4)}%`,
              backgroundColor: highlightLast && i === data.length - 1 ? color : undefined,
            }}
          />
        ))}
      </div>
    )
  }

  if (props.variant === 'segments') {
    const { segments } = props
    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1
    return (
      <div className="flex items-center gap-[3px]" style={{ height: 8 }}>
        {segments.map((seg, i) => (
          <div
            key={i}
            className={`h-2 rounded-full ${seg.color === 'track' ? 'bg-nimbus-border dark:bg-nimbus-border-dark' : ''}`}
            style={{ flex: Math.max(seg.value / total, 0.02), backgroundColor: seg.color === 'track' ? undefined : seg.color }}
          />
        ))}
      </div>
    )
  }

  const { data, color, variant } = props
  const linePath = toSmoothPath(data, height)

  return (
    <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
      {variant === 'area' && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {variant === 'area' && (
        <path d={`${linePath} L 100,${height} L 0,${height} Z`} fill={`url(#${gradientId})`} stroke="none" />
      )}
      <path d={linePath} fill="none" stroke={color} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
