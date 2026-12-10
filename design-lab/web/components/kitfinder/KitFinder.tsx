'use client';

/**
 * Home · "Not sure where to start?" (website kit finder). A wide card in Find
 * where to start that drops in and settles with a bounce when it scrolls into
 * view; it opens the same questionnaire as the app (shared definition and
 * scoring): intro → one question per slide with an illustrated scene that
 * changes with each answer → (safety note) → suggestion. Next slides to the
 * next question; Back slides back. Answers stay in this page and are never
 * sent or stored. Reduced motion / Pause motion: no drop, no slide, no burst.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KIT_FINDER_V0, findJourney, kitFinderExit, possibleKitFinderQuestionCount, scoreKitFinder, visibleKitFinderQuestions,
  type KitFinderQuestion, type KitFinderResult, type KitFinderTarget,
} from '@rb-lab/shared';
import { journeyPhoto } from '../catalog/JourneyImage';
import { Doodle } from './doodles';

type Stage = { kind: 'intro' } | { kind: 'question'; index: number } | { kind: 'safety' } | { kind: 'result' };

export function KitFinderCard() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div ref={ref} className="kf-card" data-shown={shown || undefined}>
        <div className="kf-card-art" aria-hidden="true"><Doodle question={null} option={null} size={132} /></div>
        <div className="kf-card-text">
          <h3 className="kf-card-title">Not sure where to start?</h3>
          <p>Answer a few quick questions and we’ll suggest the right kit. It takes about two minutes.</p>
        </div>
        <button type="button" className="btn btn-primary btn-large kf-card-cta" onClick={() => setOpen(true)} aria-haspopup="dialog">
          Find my kit
        </button>
      </div>
      {open ? <KitFinderDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}

const targetView = (t: KitFinderTarget) => {
  if (t.type === 'journey') {
    const title = findJourney(t.id)?.journey.title ?? t.id;
    const q = new URLSearchParams({ from: 'kit-finder', ...(t.option ? { option: t.option } : {}) });
    return { title, image: journeyPhoto(t.id), href: `/journeys/${t.id}?${q}`, cta: 'View journey', kind: t.soon ? 'Coming soon preview' : 'Journey' };
  }
  if (t.type === 'soon') return { title: t.id === 'pets' ? 'Pet microbiome' : 'Baby microbiome', image: null, href: `/journeys/${t.id}`, cta: 'See what’s coming', kind: 'Coming soon' };
  const title = t.id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  return { title, image: null, href: `/products/${t.id}`, cta: t.type === 'combo' ? 'View combo' : 'View product', kind: t.type === 'combo' ? 'Combo' : 'Product' };
};

function KitFinderDialog({ onClose }: { onClose: () => void }) {
  const def = KIT_FINDER_V0;
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [stage, setStage] = useState<Stage>({ kind: 'intro' });
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const [lastPick, setLastPick] = useState<string | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    document.documentElement.dataset.kfOpen = '';
    return () => { delete document.documentElement.dataset.kfOpen; };
  }, []);
  useEffect(() => { heading.current?.focus(); }, [stage]);

  const questions = useMemo(() => visibleKitFinderQuestions(def, answers), [def, answers]);
  const result = useMemo<KitFinderResult | null>(() => (stage.kind === 'safety' || stage.kind === 'result' ? scoreKitFinder(def, answers) : null), [def, answers, stage.kind]);
  const q = stage.kind === 'question' ? questions[stage.index] : undefined;
  const total = Math.max(questions.length, possibleKitFinderQuestionCount(def, answers));
  const step = stage.kind === 'question' ? stage.index + 1 : total;

  const go = (next: Stage, d: 'fwd' | 'back') => { setDir(d); setLastPick(null); setStage(next); };
  const advance = () => {
    if (stage.kind === 'intro') return go({ kind: 'question', index: 0 }, 'fwd');
    if (stage.kind !== 'question') return;
    if (kitFinderExit(def, answers)) return go({ kind: 'result' }, 'fwd');
    if (stage.index + 1 < questions.length) return go({ kind: 'question', index: stage.index + 1 }, 'fwd');
    go({ kind: scoreKitFinder(def, answers).safetyFlag ? 'safety' : 'result' }, 'fwd');
  };
  const back = () => {
    if (stage.kind === 'intro') return onClose();
    if (stage.kind === 'question') return go(stage.index === 0 ? { kind: 'intro' } : { kind: 'question', index: stage.index - 1 }, 'back');
    go({ kind: 'question', index: kitFinderExit(def, answers) ? 0 : Math.max(0, questions.length - 1) }, 'back');
  };
  const retake = () => { setAnswers({}); go({ kind: 'question', index: 0 }, 'fwd'); };

  const choose = (question: KitFinderQuestion, id: string) => {
    const option = question.options.find((o) => o.id === id)!;
    const prev = answers[question.id] ?? [];
    let picked: string[];
    if (question.type === 'single') picked = [id];
    else if (prev.includes(id)) picked = prev.filter((x) => x !== id);
    else if (option.exclusive) picked = [id];
    else {
      const rest = prev.filter((x) => !question.options.find((o) => o.id === x)?.exclusive);
      picked = question.max && rest.length >= question.max ? [...rest.slice(1), id] : [...rest, id];
    }
    setAnswers({ ...answers, [question.id]: picked });
    setLastPick(picked.includes(id) ? id : picked[picked.length - 1] ?? null);
  };

  const picked = q ? answers[q.id] ?? [] : [];
  const sceneOption = q ? lastPick ?? picked[picked.length - 1] ?? null : null;
  const slideKey = stage.kind === 'question' ? `q${stage.index}` : stage.kind;

  return (
    <dialog ref={dialog} className="kf-dialog" aria-labelledby="kf-title" onClose={onClose}
      onCancel={(e) => { if (stage.kind !== 'intro') { e.preventDefault(); back(); } }}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
      <div className="kf-shell">
        <header className="kf-head">
          <button type="button" className="kf-icon-btn" aria-label={stage.kind === 'intro' ? 'Close kit finder' : 'Back'} onClick={back}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <span className="kf-head-title">{stage.kind === 'result' ? 'Your suggestion' : 'Kit finder'}</span>
          <button type="button" className="kf-icon-btn" aria-label="Close kit finder" onClick={() => dialog.current?.close()}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4 4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </header>
        {stage.kind === 'question' ? (
          <div className="kf-progress" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}>
            <span style={{ width: `${Math.round((step / total) * 100)}%` }} />
          </div>
        ) : null}

        <div className="kf-body">
          <div className="kf-stage" aria-hidden="true">
            <Doodle question={q?.id ?? (stage.kind === 'safety' ? 'safety' : null)} option={stage.kind === 'safety' ? 'pain' : sceneOption} />
          </div>
          <div key={slideKey} className="kf-slide" data-dir={dir}>
            {stage.kind === 'intro' ? (
              <>
                <h2 id="kf-title" ref={heading} tabIndex={-1} className="kf-title">{def.intro.title}</h2>
                <p className="kf-lede">{def.intro.body}</p>
                <p className="kf-note">{def.intro.note.replace('on this phone', 'on this device')}</p>
              </>
            ) : null}
            {q ? (
              <fieldset className="kf-q">
                <legend>
                  <span className="kf-step">Question {step} of {total}</span>
                  <h2 id="kf-title" ref={heading} tabIndex={-1} className="kf-title">{q.prompt}</h2>
                  {q.help ? <span className="kf-help">{q.help}</span> : null}
                  {q.type === 'multi' ? <span className="kf-help">Choose all that apply.</span> : null}
                </legend>
                <div className="kf-options">
                  {q.options.map((o) => {
                    const on = picked.includes(o.id);
                    return (
                      <label key={o.id} className="kf-option" data-on={on || undefined}>
                        <input type={q.type === 'single' ? 'radio' : 'checkbox'} name={q.id} checked={on} onChange={() => choose(q, o.id)} />
                        <span className="kf-mark" aria-hidden="true" />
                        <span className="kf-option-label">{o.label}</span>
                        {o.soon ? <span className="kf-soon">Coming soon</span> : null}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}
            {stage.kind === 'safety' && def.safety ? (
              <>
                <h2 id="kf-title" ref={heading} tabIndex={-1} className="kf-title">{def.safety.title}</h2>
                <p className="kf-lede">{def.safety.body}</p>
                <div className="kf-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => go({ kind: 'result' }, 'fwd')}>See my suggestion anyway</button>
                  <Link href="/journeys" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Keep browsing</Link>
                </div>
              </>
            ) : null}
            {stage.kind === 'result' && result ? <ResultView result={result} heading={heading} onRetake={retake} onLeave={() => dialog.current?.close()} /> : null}
          </div>
        </div>

        {stage.kind === 'intro' || q ? (
          <footer className="kf-foot">
            {q ? <button type="button" className="btn btn-secondary" onClick={back}>Back</button> : <span />}
            <button type="button" className="btn btn-primary" onClick={advance} disabled={!!q && !picked.length}>
              {stage.kind === 'intro' ? 'Start' : 'Next'}
            </button>
          </footer>
        ) : null}
      </div>
    </dialog>
  );
}

function ResultView({ result, heading, onRetake, onLeave }: {
  result: KitFinderResult; heading: React.RefObject<HTMLHeadingElement | null>; onRetake: () => void; onLeave: () => void;
}) {
  const best = targetView(result.best);
  const alt = result.alternative ? targetView(result.alternative) : null;
  return (
    <div className="kf-result">
      {best.image ? <img className="kf-result-img" src={best.image} alt="" width={720} height={405} /> : null}
      <p className="kf-step">{result.exited ? 'Coming soon' : 'Best match'}</p>
      <h2 id="kf-title" ref={heading} tabIndex={-1} className="kf-title">{best.title}</h2>
      {result.exited ? <p className="kf-lede">We don’t have a kit for this yet. Have a look at what’s coming.</p> : result.reasons.length ? (
        <div className="kf-why">
          <strong>Why we suggest it</strong>
          <ul>{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      ) : <p className="kf-lede">A good place to start. You can always retake the kit finder.</p>}
      {result.note ? <p className="kf-note-box">{result.note}</p> : null}
      {result.plan ? <p className="kf-plan"><span className="kf-step">Suggested option</span><strong>{result.plan.title}</strong><span>{result.plan.detail}</span></p> : null}
      <div className="kf-actions">
        <Link href={best.href} className="btn btn-primary" onClick={onLeave}>{best.cta}</Link>
        <button type="button" className="btn btn-quiet" onClick={onRetake}>Retake</button>
      </div>
      {alt && result.alternative ? (
        <Link href={alt.href} className="kf-alt" onClick={onLeave}>
          {alt.image ? <img src={alt.image} alt="" width={96} height={54} /> : null}
          <span><span className="kf-step">{result.alternative.label ?? 'Also worth a look'}</span><strong>{alt.title}</strong></span>
        </Link>
      ) : null}
      <p className="kf-note">This is a suggestion, not a diagnosis.</p>
    </div>
  );
}
