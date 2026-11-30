import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import type { Rect } from '../scale/treemap'

const DeckTiles = lazy(() => import('./DeckTiles'))
type Coordinate = [number, number]
export type FloorTile = { polygon: Coordinate[]; color: [number, number, number, number] }

const rgba = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/
type Tile = { id: string; label: string; kind: string; rect: Rect; fill: string }

function floorTile(tile: Tile, query: string): FloorTile | null {
  const match = rgba.exec(tile.fill)
  if (!match) return null
  const { x, y, w, h } = tile.rect
  const raised = tile.kind === 'department' || tile.kind === 'team' || tile.kind === 'role'
  const r = Math.min(raised ? 9 : 5, w / 2, h / 2)
  const polygon: Coordinate[] = []
  for (const [cx, cy, firstAngle] of [
    [x + w - r, y + r, -90], [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90], [x + r, y + r, 180],
  ] as const) {
    for (let step = 0; step < 4; step++) {
      const angle = (firstAngle + step * 30) * Math.PI / 180
      polygon.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)])
    }
  }
  const opacity = query && !tile.label.toLowerCase().includes(query) ? .25 : tile.kind === 'more' ? .8 : 1
  return { polygon, color: [+match[1]!, +match[2]!, +match[3]!, Math.round(255 * Number(match[4] ?? 1) * opacity)] }
}

class TileFallback extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override componentDidCatch() { this.props.fail() }
  override render() { return this.state.failed ? null : this.props.children }
}

/** GPU tile faces on the existing isometric floor; the DOM retains every hit target. */
export function ScaleTileSurface({ tiles, width, height, query, children }: {
  tiles: Tile[]
  width: number
  height: number
  query: string
  children: ReactNode
}) {
  const [drawn, setDrawn] = useState<FloorTile[] | null>(null)
  const [failed, setFailed] = useState(false)
  const geometry = useMemo(() => {
    const values = tiles.map(tile => floorTile(tile, query))
    if (values.some(value => value === null)) return null
    return values as FloorTile[]
  }, [tiles, query])
  const usable = typeof WebGL2RenderingContext !== 'undefined' && width > 0 && height > 0 && Math.max(width, height) <= 8192 && !!geometry?.length && !failed
  const active = usable && drawn === geometry
  return <>
    {usable && <div aria-hidden="true" className="scale-deck-tile-faces" data-renderer-ready={active}>
      <TileFallback fail={() => setFailed(true)}><Suspense fallback={null}>
        <DeckTiles tiles={geometry!} width={width} height={height}
          onDraw={() => setDrawn(geometry)} onError={() => setFailed(true)} />
      </Suspense></TileFallback>
    </div>}
    {children}
  </>
}
