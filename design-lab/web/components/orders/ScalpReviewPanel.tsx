'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { guideHref, SCALP_REVIEW_CODE, SCALP_REVIEW_NAME, SCALP_REVIEW_STEPS, type ScalpReview } from '@rb-lab/shared';

export function ScalpReviewPanel({ review }: { review: ScalpReview }) {
  const { step, advance, reset } = review;
  const current = SCALP_REVIEW_STEPS[step];
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusStatus = useRef(false);
  useEffect(() => {
    if (focusStatus.current) {
      heading.current?.focus();
      focusStatus.current = false;
    }
  }, [step]);

  return (
    <section className="dashboard-group account-status scalp-review" aria-labelledby="scalp-review-status">
      <p className="daily-muted">Simulation 2 · {SCALP_REVIEW_NAME}</p>
      <h2 id="scalp-review-status" ref={heading} tabIndex={-1}>{current.title}</h2>
      <p>{current.body}</p>
      <ol aria-label="Scalp kit timeline">
        {SCALP_REVIEW_STEPS.slice(0, step + 1).map((item, index) => (
          <li key={item.title} aria-current={index === step ? 'step' : undefined}>{item.date} · {item.title}</li>
        ))}
      </ol>

      {step === 1 ? (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (code.trim().toUpperCase() !== SCALP_REVIEW_CODE) {
            setInvalid(true);
            return;
          }
          focusStatus.current = true;
          advance(step);
          setCode('');
        }}>
          <label htmlFor="scalp-review-code">Kit code</label>
          <input id="scalp-review-code" value={code} autoComplete="off" spellCheck={false}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? 'scalp-review-code-hint scalp-review-code-error' : 'scalp-review-code-hint'}
            onChange={(event) => { setCode(event.target.value); setInvalid(false); }} />
          <small id="scalp-review-code-hint">Review code {SCALP_REVIEW_CODE}</small>
          <Link href={guideHref('register')}>Video guide: register your kit</Link>
          {invalid && <p id="scalp-review-code-error" role="alert">That code doesn’t match this kit. Use the review code above.</p>}
          <button className="btn btn-primary" type="submit">{current.action}</button>
        </form>
      ) : current.action ? (
        <>
        {step === 2 ? <Link href={guideHref('return')}>Video guide: send your sample back</Link> : null}
        <button className={`btn btn-${current.reviewer ? 'secondary' : 'primary'}`} type="button" onClick={() => {
          focusStatus.current = true;
          advance(step);
        }}>{current.action}</button>
        </>
      ) : <Link className="btn btn-secondary" href="/help">FAQs &amp; Support</Link>}
      {step > 0 && <button className="btn btn-quiet" type="button" onClick={() => {
        focusStatus.current = true;
        setCode('');
        setInvalid(false);
        reset();
      }}>Restart simulation</button>}
    </section>
  );
}
