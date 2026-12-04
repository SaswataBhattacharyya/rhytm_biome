'use client';

/**
 * How it works wheel (Relay 23; plan 39 "Interactive cycle and video walkthrough").
 *
 * Five stops on a ring with one fixed focus point beside (wide) or below
 * (narrow) the ring, and a stable reading area that always shows the step in
 * focus. On entry Test is in focus and nothing moves. Previous, Next or a
 * direct stop selection turns the ring the shortest way round; the outgoing
 * icon drops back along the arc while the next one arrives at the focus point.
 * Icons counter-rotate with the ring, so labels stay upright throughout.
 *
 * Motion is CSS transforms only. Under the site's Pause setting or system
 * reduced motion the transition is removed and the step changes at once.
 * "View all steps" swaps the wheel for an ordered text view in place.
 * #decide-outcomes still works as a direct link: it opens on Decide.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { EditorialIcon, type EditorialIconName } from '../EditorialIcon';

export type CycleStep = { icon: EditorialIconName; title: string; detail: string };
export type CycleOutcome = { title: string; detail: string };

const OUTCOMES_ID = 'decide-outcomes';
const mod = (n: number, m: number) => ((n % m) + m) % m;

function Outcomes({ outcomes, id }: { outcomes: readonly CycleOutcome[]; id?: string }) {
  return (
    <div className="wheel-outcomes" id={id}>
      <h3>After your results are reviewed</h3>
      <dl>
        {outcomes.map(({ title, detail }) => (
          <div key={title} data-outcome={title.toLowerCase()}>
            <dt>{title}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function ProcessCycle({ steps, outcomes }: { steps: readonly CycleStep[]; outcomes: readonly CycleOutcome[] }) {
  const n = steps.length;
  /** Unbounded turn count: wraparound keeps turning forward (Retest → Test) instead of spinning back. */
  const [turn, setTurn] = useState(0);
  const [direction, setDirection] = useState(0);
  const [instant, setInstant] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [announce, setAnnounce] = useState('');
  const decideIndex = steps.findIndex((s) => s.icon === 'decide');
  const active = mod(turn, n);
  const turnRef = useRef(turn);
  const outcomesRef = useRef<HTMLDivElement>(null);

  const goTo = useCallback(
    (target: number, opts: { instant?: boolean; silent?: boolean } = {}) => {
      const from = mod(turnRef.current, n);
      let delta = mod(target - from, n);
      if (delta > n / 2) delta -= n; // shortest way round
      if (!delta) return;
      setInstant(!!opts.instant);
      const skipMotion = opts.instant || document.documentElement.dataset.motion === 'paused'
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setDirection(skipMotion ? 0 : Math.sign(delta));
      turnRef.current += delta;
      setTurn(turnRef.current);
      if (!opts.silent) setAnnounce(`${steps[target].title}, step ${target + 1} of ${n}`);
    },
    [n, steps],
  );

  // Direct link to the outcomes: open on Decide without animating.
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === `#${OUTCOMES_ID}` && decideIndex >= 0) goTo(decideIndex, { instant: true, silent: true });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [decideIndex, goTo]);

  useEffect(() => {
    if (!instant) return;
    let reset = 0;
    const frame = requestAnimationFrame(() => {
      reset = requestAnimationFrame(() => setInstant(false));
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(reset);
    };
  }, [instant]);

  useEffect(() => {
    if (!showAll && active === decideIndex && window.location.hash === `#${OUTCOMES_ID}` && instant) {
      outcomesRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [active, decideIndex, instant, showAll]);

  const prev = mod(active - 1, n);
  const next = mod(active + 1, n);

  return (
    <div className="wheel" data-view={showAll ? 'all' : 'wheel'}>
      <div className="wheel-bar">
        <button type="button" className="btn btn-quiet wheel-toggle" aria-expanded={showAll} aria-controls="wheel-body" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Back to the wheel' : 'View all steps'}
        </button>
      </div>

      <div id="wheel-body">
        {showAll ? (
          <ol className="wheel-all" aria-label="The testing cycle. After Retest it returns to Test.">
            {steps.map(({ icon, title, detail }, i) => (
              <li key={icon} id={`${icon}-step`}>
                <EditorialIcon name={icon} />
                <div>
                  <h2>{title}</h2>
                  <p>{detail}</p>
                  {i === decideIndex ? <Outcomes outcomes={outcomes} id={OUTCOMES_ID} /> : null}
                  {i === n - 1 ? <p className="wheel-loop">Then back to {steps[0].title}.</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="wheel-layout">
            <div
              className="wheel-dial"
              data-instant={instant || undefined}
              style={{ '--turn': turn, '--count': n, '--direction': direction } as CSSProperties}
              role="group"
              aria-label="Choose a step"
            >
              <svg className="wheel-track" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
                <defs>
                  <marker id="wheel-arrowhead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 .8L10 5 0 9.2z" />
                  </marker>
                </defs>
                <circle className="wheel-ring" r="76" />
                <g className="wheel-fixed">
                  <circle className="wheel-focus" cx="76" cy="0" r="27" />
                  <g
                    key={turn}
                    className="wheel-arrow-sweep"
                    data-moving={direction !== 0 || undefined}
                    onAnimationEnd={() => setDirection(0)}
                  >
                    <path className="wheel-arrow" d="M51 -13 A53 53 0 0 0 34 -40.7" markerEnd="url(#wheel-arrowhead)" />
                  </g>
                </g>
              </svg>
              <ol className="wheel-rotor" aria-label="The testing cycle. After Retest it returns to Test.">
                {steps.map(({ icon, title }, i) => (
                  <li key={icon} className="wheel-stop" style={{ '--i': i } as CSSProperties}>
                    <button
                      type="button"
                      className="wheel-stop-btn"
                      aria-current={i === active ? 'step' : undefined}
                      onClick={() => goTo(i)}
                    >
                      <EditorialIcon name={icon} />
                      <span className="wheel-stop-label">{title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="wheel-read">
              <div className="wheel-panels">
                {steps.map(({ icon, title, detail }, i) => {
                  const on = i === active;
                  return (
                    <section
                      key={icon}
                      id={`${icon}-step`}
                      className="wheel-panel"
                      data-active={on || undefined}
                      aria-hidden={!on}
                      inert={!on}
                      aria-labelledby={`${icon}-step-title`}
                    >
                      <p className="wheel-count">Step {i + 1} of {n}</p>
                      <h2 id={`${icon}-step-title`}>{title}</h2>
                      <p>{detail}</p>
                    </section>
                  );
                })}
              </div>
              <div className="wheel-nav">
                <button type="button" className="btn btn-secondary" onClick={() => goTo(prev)}>
                  <span aria-hidden="true">←</span>
                  <span>Previous<span className="wheel-dest"><span className="wheel-dest-separator">: </span>{steps[prev].title}</span></span>
                </button>
                <button type="button" className="btn btn-primary" onClick={() => goTo(next)}>
                  <span>Next<span className="wheel-dest"><span className="wheel-dest-separator">: </span>{steps[next].title}</span></span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
            {active === decideIndex ? (
              <div className="wheel-outcome-row" id={OUTCOMES_ID} ref={outcomesRef}>
                <Outcomes outcomes={outcomes} />
              </div>
            ) : null}
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announce}</p>
    </div>
  );
}
