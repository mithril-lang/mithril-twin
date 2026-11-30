import { OrthographicView } from '@deck.gl/core'
import { SolidPolygonLayer } from '@deck.gl/layers'
import { DeckGL } from '@deck.gl/react'
import { useMemo } from 'react'
import type { FloorTile } from './ScaleTileSurface'

const view = new OrthographicView({ id: 'twin-tile-floor', flipY: true })

export default function DeckTiles({ tiles, width, height, onDraw, onError }: {
  tiles: FloorTile[]
  width: number
  height: number
  onDraw: () => void
  onError: () => void
}) {
  const layer = useMemo(() => new SolidPolygonLayer<FloorTile>({
    id: 'twin-tiles',
    data: tiles,
    getPolygon: tile => tile.polygon,
    getFillColor: tile => tile.color,
    pickable: false,
    parameters: { depthCompare: 'always', depthWriteEnabled: false },
  }), [tiles])
  return <DeckGL width={width} height={height} views={view}
    viewState={{ target: [width / 2, height / 2, 0], zoom: 0 }}
    useDevicePixels={Math.min(devicePixelRatio, 2, 4096 / Math.max(width, height))}
    layers={[layer]} onAfterRender={onDraw} onError={onError} />
}
