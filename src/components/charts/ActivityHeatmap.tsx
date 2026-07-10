const WEEKS = 18
const DAYS = 7
const OPACITY_LEVELS = [0, 0.28, 0.5, 0.74, 1]

export interface HeatmapGrid {
  label: string
  color: string
  counts: number[] // length WEEKS * DAYS, oldest -> newest, column-major (week0day0..week0day6, week1day0..)
}

function levelFor(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0
  const ratio = count / max
  if (ratio < 0.15) return 1
  if (ratio < 0.4) return 2
  if (ratio < 0.7) return 3
  return 4
}

function Grid({ grid }: { grid: HeatmapGrid }) {
  const max = Math.max(...grid.counts, 1)
  const total = grid.counts.reduce((s, c) => s + c, 0)

  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-xs font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark">{grid.label}</p>
        <p className="text-[11px] font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{total} total</p>
      </div>
      <div
        className="grid gap-[3px] w-full"
        style={{
          color: grid.color,
          gridTemplateRows: `repeat(${DAYS}, 1fr)`,
          gridAutoFlow: 'column',
          gridAutoColumns: 'minmax(0, 1fr)',
          aspectRatio: `${WEEKS} / ${DAYS}`,
        }}
      >
        {Array.from({ length: WEEKS * DAYS }, (_, i) => {
          const count = grid.counts[i] ?? 0
          const level = levelFor(count, max)
          const opacity = OPACITY_LEVELS[level]
          return (
            <div
              key={i}
              className="rounded-sm bg-nimbus-track dark:bg-nimbus-track-dark"
              style={level > 0 ? { backgroundColor: 'currentColor', opacity } : undefined}
              title={`${count}`}
            />
          )
        })}
      </div>
    </div>
  )
}

export function ActivityHeatmap({ grids }: { grids: HeatmapGrid[] }) {
  return (
    <div>
      <div className="flex gap-6">
        {grids.map(g => <Grid key={g.label} grid={g} />)}
      </div>
      <div className="flex items-center gap-1.5 mt-4 text-[11px] text-nimbus-muted dark:text-nimbus-muted-dark">
        <span>Less</span>
        {OPACITY_LEVELS.map((op, i) => (
          <div
            key={i}
            className="h-3 w-3 rounded-sm bg-nimbus-secondary dark:bg-nimbus-secondary-dark"
            style={{ opacity: op === 0 ? 0.15 : op }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
