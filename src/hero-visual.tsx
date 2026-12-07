import { useEffect, useId, useRef, useState } from 'react';
import { FractionDiagram, Icon, JourneyDiagram } from './illustrations';
import type { HeroTopic } from './hero-scene';

export function HeroVisual({ topic, title }: { topic: HeroTopic; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const instructions = useId();
  const fraction = topic === 'fractions';

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import('./hero-scene').then(({ mountHeroScene }) => {
      if (!cancelled && host.current && frame.current) {
        dispose = mountHeroScene(host.current, frame.current, topic, setReady);
      }
    }).catch(() => { if (!cancelled) setReady(false); });
    return () => { cancelled = true; dispose?.(); };
  }, [topic]);

  return <div ref={frame} className={'hero-visual ' + (fraction ? 'fraction-scene' : 'speed-scene')}
    data-webgl={ready ? 'ready' : 'fallback'} tabIndex={ready ? 0 : undefined}
    role="group" aria-label={title + ' model'} aria-describedby={ready ? instructions : undefined}>
    <div className="hero-art hero-fallback" aria-hidden={ready}>
      {fraction ? <FractionDiagram parts={2} selected={1} hero/> : <JourneyDiagram distance={120} hours={2} hero/>}
    </div>
    <div ref={host} className="hero-webgl" aria-hidden="true"/>
    {ready && <>
      <span className="hero-model-tag" aria-hidden="true">{fraction ? '½' : '60 km/h'}</span>
      <span className="hero-orbit-hint" aria-hidden="true"><Icon name="reset" size={15}/>
        <span className="orbit-mouse">Move to turn</span><span className="orbit-touch">Drag to turn</span>
      </span>
      <span className="sr-only" id={instructions}>
        {fraction ? 'One of two equal parts is shaded.' : 'A car travels 120 kilometers in two hours at 60 kilometers per hour.'}
        {' '}Use the arrow keys to turn the model. Press Home to reset the view.
      </span>
    </>}
    <div className="visual-caption">
      <span className="visual-caption-icon"><Icon name={fraction ? 'pie' : 'speed'} size={21}/></span>
      <span><strong>{title}</strong><span>{fraction ? 'One whole. Two equal parts.' : '120 kilometers in 2 hours.'}</span></span>
    </div>
  </div>;
}

