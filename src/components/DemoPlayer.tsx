import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import './DemoPlayer.css';

export interface DemoDefinition {
  id: string;
  figure: string;
  title: string;
  legend: string;
  steps: readonly { part: string; title: string; text: string }[];
  phases?: readonly [start: string, active: string, end: string];
  transitionMs?: (step: number) => number;
  createDrawing: (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    measure(): void;
    draw(position: number, forward: boolean): void;
  };
}
const defaultPhases = ['起点', '演示中', '完成'] as const;
let pauseActiveDemo: (() => void) | undefined;
interface View { step: number; running: boolean; docked: boolean }
interface Controls {
  move: (delta: number) => void;
  toggle: () => void;
  jump: (step: number) => void;
  refresh: () => void;
  syncMotion: () => void;
}

export default function DemoPlayer({ demo, children }: { demo: DemoDefinition; children: ReactNode }) {
  const { steps, phases = defaultPhases } = demo;
  const last = steps.length - 1;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionOverride = useRef<HTMLInputElement>(null);
  const controls = useRef<Controls | null>(null);
  const [view, setView] = useState<View | null>(null);
  const id = useId();
  const available = view !== null;

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    let ctx: CanvasRenderingContext2D | null;
    try { ctx = canvas.getContext('2d'); } catch { return; }
    if (!ctx) return;
    const drawing = demo.createDrawing(canvas, ctx);
    const fragment = `#${demo.id}`;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let skipTravel = reduced.matches;
    let inView = false, previewConsumed = false;
    let position = 0, step = 0, previousTime = 0, speed = 0;
    let frame = 0, timer = 0, running = false, automatic = false, forward = true;
    const publish = () => setView({ step, running, docked: position === step });

    function refresh() {
      drawing.measure();
      drawing.draw(position, forward);
    }
    function stop() {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      running = automatic = false;
      if (pauseActiveDemo === pause) pauseActiveDemo = undefined;
    }
    function pause() {
      stop();
      publish();
    }
    function dock() {
      position = step;
      drawing.draw(position, forward);
      running = automatic && step < last;
      if (running) timer = window.setTimeout(() => travel(step + 1, true), 1400);
      else stop();
      publish();
    }
    function tick(now: number) {
      const distance = Math.max(0, now - previousTime) * speed;
      previousTime = now;
      position = forward ? Math.min(step, position + distance) : Math.max(step, position - distance);
      if (position === step) dock();
      else {
        drawing.draw(position, forward);
        frame = requestAnimationFrame(tick);
      }
    }
    function travel(destination: number, playAll: boolean) {
      stop();
      // A second figure takes over without resetting the first figure's position.
      pauseActiveDemo?.();
      pauseActiveDemo = pause;
      step = destination;
      automatic = playAll;
      forward = step >= position;
      if (skipTravel || position === step) { dock(); return; }
      // Rapid successive commands still pass through the intervening geometry.
      const duration = demo.transitionMs?.(forward ? step : Math.ceil(position)) ?? 820;
      speed = Math.max(1, Math.abs(step - position)) / duration;
      previousTime = performance.now();
      running = true;
      frame = requestAnimationFrame(tick);
      publish();
    }
    controls.current = {
      refresh,
      syncMotion: preferenceChanged,
      move(delta) {
        previewConsumed = true;
        const next = Math.max(0, Math.min(last, step + delta));
        if (next !== step) travel(next, false);
      },
      toggle() {
        previewConsumed = true;
        if (running) pause();
        else if (position !== step) travel(step, true);
        else if (step < last) travel(step + 1, true);
        else { position = 0; travel(1, true); }
      },
      jump(destination) {
        previewConsumed = true;
        stop();
        step = destination;
        dock();
      },
    };
    function preferenceChanged() {
      skipTravel = reduced.matches && !motionOverride.current?.checked;
      if (skipTravel && position !== step) travel(step, automatic);
    }
    // Following the chapter's “播放” link requests one run, not autoplay while reading.
    function playFromLink() {
      if (!previewConsumed && inView && !document.hidden && !skipTravel && location.hash === fragment) {
        previewConsumed = true;
        travel(1, true);
      }
    }
    const arrival = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .5;
      playFromLink();
    }, { threshold: .5 });
    arrival.observe(canvas);
    window.addEventListener('hashchange', playFromLink);
    const article = canvas.closest('article');
    function followPlayLink(event: MouseEvent) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element) || event.target.closest('a')?.getAttribute('href') !== fragment) return;
      controls.current?.jump(0);
      previewConsumed = false;
      playFromLink(); // Clicking the link again need not trigger hashchange.
    }
    article?.addEventListener('click', followPlayLink);
    function visibilityChanged() {
      if (document.hidden && running) pause();
      else if (!document.hidden) playFromLink();
    }
    function contextLost(event: Event) {
      event.preventDefault();
      stop();
      setView(null);
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refresh);
    if (observer) observer.observe(canvas);
    else window.addEventListener('resize', refresh);
    const theme = new MutationObserver(refresh);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let density: MediaQueryList;
    function watchDensity() {
      density?.removeEventListener('change', watchDensity);
      density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      density.addEventListener('change', watchDensity);
      refresh();
    }
    watchDensity();
    reduced.addEventListener('change', preferenceChanged);
    document.addEventListener('visibilitychange', visibilityChanged);
    canvas.addEventListener('contextlost', contextLost);
    canvas.addEventListener('contextrestored', publish);
    publish();
    return () => {
      stop();
      observer?.disconnect();
      arrival.disconnect();
      window.removeEventListener('hashchange', playFromLink);
      article?.removeEventListener('click', followPlayLink);
      window.removeEventListener('resize', refresh);
      density.removeEventListener('change', watchDensity);
      reduced.removeEventListener('change', preferenceChanged);
      document.removeEventListener('visibilitychange', visibilityChanged);
      canvas.removeEventListener('contextlost', contextLost);
      canvas.removeEventListener('contextrestored', publish);
      theme.disconnect();
      controls.current = null;
    };
  }, [demo, last]);

  // Measure after the hidden canvas has actually been shown, including restore.
  useLayoutEffect(() => { if (available) controls.current?.refresh(); }, [available]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case 'ArrowLeft': controls.current?.move(-1); break;
      case 'ArrowRight': controls.current?.move(1); break;
      case 'Home': controls.current?.jump(0); break;
      case 'End': controls.current?.jump(last); break;
      case ' ':
        if (event.target !== canvasRef.current) return; // Native buttons keep Space/Enter.
        if (!event.repeat) controls.current?.toggle();
        break;
      default: return;
    }
    event.preventDefault();
  }

  const active = steps[view?.step ?? 0];
  const finished = view?.step === last && view.docked;
  return (
    <div className="clrs-demo" data-demo-id={demo.id} data-step={view && view.step + 1} data-running={view?.running} data-docked={view?.docked}>
      <figure className="clrs-demo__figure" hidden={!available} onKeyDown={onKeyDown} aria-labelledby={`${id}-title`}>
        <figcaption className="clrs-demo__heading" id={`${id}-title`}>
          <span className="clrs-demo__number">{demo.figure}</span>
          <strong>{demo.title}</strong>
          <span className="clrs-demo__legend">{demo.legend}</span>
        </figcaption>
        <canvas ref={canvasRef} className="clrs-demo__canvas" role="img" tabIndex={0}
          aria-label={`${demo.title}：${active.title}`} aria-describedby={`${id}-explanation`}
          aria-keyshortcuts="ArrowLeft ArrowRight Space Home End" title="← 上一步，→ 下一步，空格播放或暂停，Home 回到起点，End 查看结果" />
        {view && <>
          <div className="clrs-demo__bar" role="group" aria-label={`${demo.title}：演示控制`}>
            <button type="button" disabled={view.step === 0} onClick={() => controls.current?.move(-1)}>上一步</button>
            <button type="button" className="clrs-demo__play" onClick={() => controls.current?.toggle()}>
              {view.running ? <Pause aria-hidden size={14} /> : <Play aria-hidden size={14} />}
              {view.running ? '暂停' : finished ? '重播动画' : '播放动画'}
            </button>
            <button type="button" disabled={view.step === last} onClick={() => controls.current?.move(1)}>下一步</button>
            <button type="button" className="clrs-demo__reset" disabled={view.step === 0 && view.docked} onClick={() => controls.current?.jump(0)}>重置</button>
          </div>
          <label className="clrs-demo__motion">
            <input type="checkbox" ref={motionOverride} onChange={() => controls.current?.syncMotion()} />
            系统已减少动态效果；仅此图显示移动过程
          </label>
          <div className="clrs-demo__caption" aria-live="polite" aria-atomic="true">
            <div className="clrs-demo__caption-line">
              <strong><span className="clrs-demo__part">{active.part}</span>{active.title}</strong>
              <span className="clrs-demo__step">{view.step + 1} / {steps.length} · {finished ? phases[2] : view.step === 0 && view.docked ? phases[0] : phases[1]}</span>
            </div>
            <div id={`${id}-explanation`}>{active.text}</div>
          </div>
        </>}
      </figure>
      {available ? <details className="clrs-demo__fallback"><summary>查看静态图与步骤</summary>{children}</details> : children}
    </div>
  );
}
