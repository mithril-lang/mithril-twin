import { OrthographicView } from '@deck.gl/core';
import { PathLayer } from '@deck.gl/layers';
import { DeckGL } from '@deck.gl/react';
import { useMemo } from 'react';
import type { DrawPath, Geometry } from './deck-path-overlay';

const view = new OrthographicView({ id: 'diagram', flipY: true });

export default function DeckPaths({ model, onDraw, onError }: {
  model: Geometry; onDraw: (model: Geometry) => void; onError: () => void;
}) {
  const { paths, width, height } = model;
  const layer = useMemo(() => new PathLayer<DrawPath>({
    id: 'diagram-paths',
    data: paths,
    getPath: feature => feature.points,
    getWidth: feature => feature.width,
    getColor: feature => feature.color,
    widthUnits: 'pixels',
    capRounded: true,
    jointRounded: true,
    pickable: false,
    parameters: { depthCompare: 'always', depthWriteEnabled: false },
  }), [paths]);
  return <DeckGL
    width={width}
    height={height}
    views={view}
    viewState={{ target: [width / 2, height / 2, 0], zoom: 0 }}
    layers={[layer]}
    useDevicePixels={Math.min(2, devicePixelRatio)}
    onAfterRender={() => onDraw(model)}
    onError={onError}
  />;
}
