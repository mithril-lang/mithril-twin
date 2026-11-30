import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import './deck-path-overlay.css';

const DeckPaths = lazy(() => import('./deck-paths-renderer'));

class DeckFallback extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

type Coordinate = [number, number];
export type DrawPath = { points: Coordinate[]; color: [number, number, number, number]; width: number };
export type Geometry = { paths: DrawPath[]; width: number; height: number };

function geometry(svg: SVGSVGElement, host: HTMLDivElement): Geometry | null {
  const bounds = host.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const paths: DrawPath[] = [];
  for (const element of svg.querySelectorAll<SVGGeometryElement>('[data-deck-path]')) {
    if (typeof element.getTotalLength !== 'function') return null;
    const transform = element.getScreenCTM();
    if (!transform) return null;
    const style = getComputedStyle(element);
    const rgb = style.stroke.match(/^rgba?\((.+)\)$/)?.[1]?.split(/[, /]+/).map(Number);
    if (!rgb || rgb.length < 3) return null;
    const width = parseFloat(style.strokeWidth) * Math.hypot(transform.a, transform.b);
    const color: DrawPath['color'] = [rgb[0]!, rgb[1]!, rgb[2]!, Math.round(255 * (rgb[3] ?? 1) * Number(style.opacity))];
    const end = element.getTotalLength();
    if (end <= 0) continue;
    const dash = style.strokeDasharray.split(/[, ]+/).map(parseFloat).filter(value => value > 0);
    if (dash.length % 2) dash.push(...dash);
    let from = 0;
    let index = 0;
    while (from < end) {
      if (index >= 2048) return null;
      const to = dash.length ? Math.min(end, from + dash[index % dash.length]!) : end;
      if (index % 2 === 0) {
        const points: Coordinate[] = [];
        const steps = Math.min(512, Math.max(1, Math.ceil((to - from) / 2)));
        for (let i = 0; i <= steps; i++) {
          const point = element.getPointAtLength(from + (to - from) * i / steps).matrixTransform(transform);
          points.push([point.x - bounds.x, point.y - bounds.y]);
        }
        paths.push({ points, color, width });
      }
      from = to;
      index++;
    }
  }
  return paths.length ? { paths, width: bounds.width, height: bounds.height } : null;
}

/** Draw opted-in SVG strokes on the GPU. SVG still owns accessible interactions, labels and fallback. */
export function DeckPathOverlay({ source, revision, className }: {
  source: RefObject<SVGSVGElement | null>; revision: unknown; className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [model, setModel] = useState<Geometry | null>(null);
  const [ready, setReady] = useState<Geometry | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const svg = source.current;
    const surface = host.current;
    if (!svg || !surface || typeof WebGL2RenderingContext === 'undefined' || typeof ResizeObserver === 'undefined' || failed) return;
    const update = () => {
      try { setModel(geometry(svg, surface)); }
      catch { setModel(null); }
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(surface);
    const theme = new MutationObserver(update);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    return () => { resize.disconnect(); theme.disconnect(); };
  }, [source, revision, failed]);

  useEffect(() => {
    const svg = source.current;
    if (!svg || failed || !model || ready !== model) return;
    svg.setAttribute('data-deck-strokes', '');
    return () => svg.removeAttribute('data-deck-strokes');
  }, [source, model, ready, failed]);

  return <div ref={host} aria-hidden="true" className={className ? 'deck-path-overlay ' + className : 'deck-path-overlay'}>
    {model && !failed && <DeckFallback onError={() => setFailed(true)}>
      <Suspense fallback={null}>
        <DeckPaths model={model} onDraw={setReady} onError={() => setFailed(true)} />
      </Suspense>
    </DeckFallback>}
  </div>;
}
