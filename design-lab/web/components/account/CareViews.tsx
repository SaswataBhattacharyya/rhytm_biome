'use client';

/**
 * Relay 31 · Kits & samples status and released reports on the website, from
 * the same shared care data as the app. Each test has an anchor
 * (`#test-<id>`) for update links; registration and return link to the
 * matching video guide. Reports list only released reports for this account;
 * `?report=<id>` opens one for its participant (sim3 fixture or the connected
 * pilot's owner-only `/v1/me/reports/{id}`).
 */
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SIM3_REPORT, fetchReleasedReports, guideHref, type CareTest, type ReleasedReportSummary } from '@rb-lab/shared';
import { useDailySession } from '../DailySession';
import { useCare } from './useCare';

const STATUS: Record<CareTest['status'], string> = {
  dispatched: 'Kit on its way', delivered: 'Kit delivered · register it', activated: 'Registered · send your sample',
  sample_sent: 'Sample on its way to the lab', lab_received: 'Sample received', processing: 'Report being prepared',
  delayed: 'Results delayed', report_ready: 'Report released',
};
const forWhom = (t: CareTest) => (t.participant.key === 'self' ? 'For you' : `For your ${t.participant.label.toLowerCase()}`);

export function CareTestList() {
  const { snapshot } = useCare();
  const tests = snapshot?.tests ?? [];
  if (!tests.length) return null;
  return (
    <section aria-labelledby="care-status-title">
      <h2 id="care-status-title">Kit and sample status</h2>
      <ul className="care-list">
        {tests.map((t) => (
          <li key={t.id} id={`test-${t.id}`}>
            <p className="eyebrow">Order {t.order_number} · {forWhom(t)}</p>
            <h3>{t.title}</h3>
            <p>{STATUS[t.status]}{t.status === 'delayed' && t.expected_by ? ` · new estimate ${t.expected_by}` : ''}</p>
            {t.status === 'dispatched' || t.status === 'delivered' ? <Link href={guideHref('register')}>Video guide: register your kit</Link> : null}
            {t.status === 'activated' ? <Link href={guideHref('return')}>Video guide: send your sample back</Link> : null}
            {t.report ? <Link className="btn btn-primary btn-small" href={`/account/reports?report=${t.report.id}`}>Read report</Link> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Opened = { title: string; participant: string; released: string; summary: string; limitations: readonly string[]; source: string };

export function ReleasedReports() {
  const { snapshot, scenario } = useCare();
  const daily = useDailySession();
  const params = useSearchParams();
  const id = params?.get('report') ?? null;
  const [opened, setOpened] = useState<Opened | 'missing' | null>(null);
  const [connected, setConnected] = useState<ReleasedReportSummary[]>([]);
  const signedIn = daily?.state.status === 'signedIn';
  useEffect(() => {
    const api = process.env.NEXT_PUBLIC_RB_API_BASE;
    if (!api || daily?.backend.mode !== 'connected' || !signedIn) { setConnected([]); return; }
    daily.manager.authorized((token) => fetchReleasedReports(api, token)).then(setConnected).catch(() => {});
  }, [daily, signedIn]);
  // Connected list (`/v1/me/reports`, kept after viewing) plus sim3 fixtures.
  const released = [
    ...connected.filter((r) => r.status === 'released').map((r) => ({ id: r.id, title: r.title, participant: r.participant, released_at: r.released_at })),
    ...(snapshot?.tests ?? []).filter((t) => t.report && !connected.some((r) => r.id === t.report!.id))
      .map((t) => ({ id: t.report!.id, title: t.title, participant: t.participant.label, released_at: t.report!.released_at })),
  ];

  useEffect(() => {
    setOpened(null);
    if (!id) return;
    if (id === SIM3_REPORT.id && scenario) {
      setOpened({ title: SIM3_REPORT.title, participant: SIM3_REPORT.participant, released: SIM3_REPORT.releasedLabel,
        summary: SIM3_REPORT.summary, limitations: SIM3_REPORT.limitations, source: 'Reviewer fixture · sim3' });
      return;
    }
    const api = process.env.NEXT_PUBLIC_RB_API_BASE?.replace(/\/$/, '');
    if (!api || daily?.backend.mode !== 'connected') { setOpened('missing'); return; }
    daily.manager.authorized(async (token) => {
      const res = await fetch(`${api}/v1/me/reports/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()).data;
    }).then((d) => setOpened({ title: d.title, participant: d.participant, released: `Released ${new Date(d.summary.released_at).toLocaleDateString('en-IN')} · version ${d.summary.version}`,
      summary: d.sections.map((x: { body?: string }) => x.body).filter(Boolean).join('\n\n'), limitations: d.limitations, source: 'Connected pilot · synthetic record' }))
      .catch(() => setOpened('missing'));
  }, [id, scenario, daily]);

  if (id && opened === 'missing') return <p className="daily-banner" data-tone="danger" role="alert">This report isn’t available. It may belong to another account or not be released yet.</p>;
  if (id && opened && opened !== 'missing') {
    return (
      <article className="dashboard-group account-section" aria-labelledby="report-title" data-testid="released-report">
        <p className="eyebrow">{opened.released}</p>
        <h2 id="report-title">{opened.title} report</h2>
        <p><strong>{opened.participant === 'You' ? 'For you' : `For your ${opened.participant.toLowerCase()}`}</strong></p>
        <p className="cart-hint">{opened.source}. Synthetic record — no real data, values or interpretation.</p>
        <h3>Summary</h3>
        <p>{opened.summary}</p>
        <h3>Limitations</h3>
        <ul>{opened.limitations.map((l) => <li key={l}>{l}</li>)}</ul>
        <Link href="/account/reports">All reports</Link>
      </article>
    );
  }
  if (!released.length) return null;
  return (
    <ul className="care-list" aria-label="Released reports">
      {released.map((t) => (
        <li key={t.id}>
          <p className="eyebrow">Released {new Date(t.released_at).toLocaleDateString('en-IN')}</p>
          <h3>{t.title} · {t.participant === 'You' ? 'for you' : `for your ${t.participant.toLowerCase()}`}</h3>
          <Link className="btn btn-primary btn-small" href={`/account/reports?report=${t.id}`}>Read report</Link>
        </li>
      ))}
    </ul>
  );
}
