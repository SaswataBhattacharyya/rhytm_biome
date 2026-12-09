/**
 * Relay 31 · account updates shared by the website Account Overview, the app's
 * Account tab and the top of Our Solutions. One set of rules decides what is
 * shown and in what order, from the same data:
 *
 * - connected: `GET /v1/me/bootstrap` (`active_tests`, `active_orders`), the
 *   pilot API's projection of paid orders, shipments, kits and released reports;
 * - reviewer fixtures: sim2 (Scalp “Where is my kit?”), sim3 (report ready)
 *   and the competing-updates scenario, mapped into the same shape.
 *
 * Priority: an action needed now → a newly released report → a meaningful
 * delivery, sample or lab update. Our Solutions shows at most two; Account
 * lists them all. Each update names its participant and has one destination.
 */
import { SCALP_REVIEW_ORDER_ID } from '../orders/scalp-review';

export type CareTestStatus = 'dispatched' | 'delivered' | 'activated' | 'sample_sent' | 'lab_received' | 'processing' | 'delayed' | 'report_ready';

/** Mirrors the API's TestBooking projection (bootstrap `active_tests`). */
export interface CareTest {
  id: string;
  domain: 'gut' | 'skin' | 'vaginal' | 'scalp';
  status: CareTestStatus;
  title: string;
  participant: { key: 'self' | 'partner'; label: string };
  order_id: string;
  order_number: string;
  expected_by: string | null;
  updated_at: string;
  report: { id: string; released_at: string; viewed: boolean } | null;
}

/** Bootstrap `active_orders`: the order with payment and shipment state applied. */
export interface CareOrder {
  id: string;
  order_number: string;
  created_at: string;
  payment_state: string;
  fulfillment_state: string;
  items: { kind?: string; title: string; quantity: number }[];
}

export interface CareSnapshot {
  tests: CareTest[];
  orders: CareOrder[];
  /** Where it came from, for honest labelling in review builds. */
  source: 'connected' | 'fixture';
}

export type UpdatePriority = 'action' | 'report' | 'status';

export type TestSection = 'register' | 'return' | 'tracking';
export type UpdateTarget =
  | { kind: 'test'; testId: string; orderId: string; section: TestSection }
  | { kind: 'order'; orderId: string; section?: 'tracking' }
  | { kind: 'report'; reportId: string; participant: string }
  | { kind: 'checkout' };

export interface AccountUpdate {
  id: string;
  priority: UpdatePriority;
  title: string;
  /** Item and participant, e.g. “Skin Wellness · for you”. */
  detail: string;
  label: string;
  participant: string | null;
  target: UpdateTarget;
  at: string;
}

const RANK: Record<UpdatePriority, number> = { action: 0, report: 1, status: 2 };

const forWhom = (t: CareTest) => (t.participant.key === 'self' ? 'for you' : `for your ${t.participant.label.toLowerCase()}`);

function testUpdate(t: CareTest): AccountUpdate | null {
  const base = { id: `test-${t.id}`, participant: t.participant.label, at: t.updated_at, detail: `${t.title} · ${forWhom(t)}` };
  const order = (section: TestSection): UpdateTarget => ({ kind: 'test', testId: t.id, orderId: t.order_id, section });
  switch (t.status) {
    case 'delivered':
      return { ...base, priority: 'action', title: 'Register your kit', label: 'Register kit', target: order('register') };
    case 'activated':
      return { ...base, priority: 'action', title: 'Send your sample', label: 'Return steps', target: order('return') };
    case 'report_ready':
      return t.report && !t.report.viewed
        ? { ...base, priority: 'report', title: 'Your report is ready', label: 'Read report', at: t.report.released_at,
          target: { kind: 'report', reportId: t.report.id, participant: t.participant.label } }
        : null;
    case 'dispatched':
      return { ...base, priority: 'status', title: 'Your kit is on its way', label: 'Track order', target: order('tracking') };
    case 'sample_sent':
      return { ...base, priority: 'status', title: 'Sample on its way to the lab', label: 'Track sample', target: order('tracking') };
    case 'lab_received':
    case 'processing':
      return { ...base, priority: 'status', title: t.status === 'lab_received' ? 'Sample received' : 'Your report is being prepared',
        label: 'Track sample', target: order('tracking') };
    case 'delayed':
      return { ...base, priority: 'status', title: 'Results delayed', label: 'Track sample', target: order('tracking') };
    default:
      return null;
  }
}

function orderUpdate(o: CareOrder, tests: CareTest[]): AccountUpdate | null {
  // Kits speak for their own order once dispatched.
  if (tests.some((t) => t.order_id === o.id)) return null;
  const base = { id: `order-${o.id}`, participant: null, at: o.created_at, detail: `Order ${o.order_number}` };
  if (o.payment_state === 'pending') {
    return { ...base, priority: 'action', title: 'Complete your payment', label: 'View order', target: { kind: 'order', orderId: o.id } };
  }
  if (o.fulfillment_state === 'dispatched') {
    return { ...base, priority: 'status', title: 'Your order is on its way', label: 'Track order', target: { kind: 'order', orderId: o.id, section: 'tracking' } };
  }
  if (o.payment_state === 'paid' && o.fulfillment_state === 'preparing') {
    return { ...base, priority: 'status', title: 'Preparing your order', label: 'View order', target: { kind: 'order', orderId: o.id } };
  }
  return null;
}

/** Every current update, highest priority first, newest first within a priority. */
export function careUpdates(input: { attempt: boolean; care: CareSnapshot | null }): AccountUpdate[] {
  const list: AccountUpdate[] = [];
  if (input.attempt) {
    list.push({
      id: 'attempt', priority: 'action', title: 'Check your last order', detail: 'An order you started wasn’t confirmed yet.',
      label: 'Check order', participant: null, target: { kind: 'checkout' }, at: new Date(8.64e15).toISOString(),
    });
  }
  if (input.care) {
    for (const t of input.care.tests) {
      const u = testUpdate(t);
      if (u) list.push(u);
    }
    for (const o of input.care.orders) {
      const u = orderUpdate(o, input.care.tests);
      if (u) list.push(u);
    }
  }
  return list.sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.at.localeCompare(a.at));
}

/** Our Solutions shows up to two; the rest live in Account (“View all updates”). */
export const LAUNCH_UPDATE_LIMIT = 2;

// ------------------------------------------------------------------ reviewer scenarios

export type CareScenario = 'sim2' | 'sim3' | 'competing';

export const CARE_SCENARIOS: { id: Exclude<CareScenario, 'sim2'>; label: string; detail: string }[] = [
  { id: 'sim3', label: 'sim3 · Report ready', detail: 'A released Skin Wellness report for you, and a gut kit on its way.' },
  { id: 'competing', label: 'Competing updates', detail: 'Adds your partner’s Couples kit waiting to be registered.' },
];

export const SIM3_REPORT_ID = '00000000-0000-4000-8000-0000000053a1';
export const SIM3_SKIN_ORDER = '00000000-0000-4000-8000-0000000053b1';
const SIM3_GUT_ORDER = '00000000-0000-4000-8000-0000000053c1';
const SIM3_COUPLES_ORDER = '00000000-0000-4000-8000-0000000053d1';

/** Synthetic released report for sim3. Layout text only; no values or interpretation. */
export const SIM3_REPORT = {
  id: SIM3_REPORT_ID,
  title: 'Skin Wellness',
  domain: 'skin' as const,
  participant: 'You',
  releasedLabel: 'Released 6 Dec 2026 · version 1',
  summary: 'Synthetic reviewer report for simulation 3. A clinician-reviewed summary appears here after release; this record has no real result.',
  limitations: ['Synthetic reviewer record. It is not a measurement of any person.'],
};

const at = (day: number, hour = 9) => new Date(Date.UTC(2026, 11, day, hour)).toISOString();

export function scenarioSnapshot(scenario: Exclude<CareScenario, 'sim2'>): CareSnapshot {
  const tests: CareTest[] = [
    {
      id: '00000000-0000-4000-8000-0000000053a2', domain: 'skin', status: 'report_ready', title: 'Skin Wellness',
      participant: { key: 'self', label: 'You' }, order_id: SIM3_SKIN_ORDER, order_number: 'SB-SKIN-0301',
      expected_by: null, updated_at: at(6), report: { id: SIM3_REPORT_ID, released_at: at(6), viewed: false },
    },
    {
      id: '00000000-0000-4000-8000-0000000053c2', domain: 'gut', status: 'dispatched', title: 'Gut Wellness',
      participant: { key: 'self', label: 'You' }, order_id: SIM3_GUT_ORDER, order_number: 'SB-GUT-0302',
      expected_by: '2026-12-10', updated_at: at(7), report: null,
    },
  ];
  if (scenario === 'competing') {
    tests.push({
      id: '00000000-0000-4000-8000-0000000053d2', domain: 'vaginal', status: 'delivered', title: 'Intimate Health · Couples',
      participant: { key: 'partner', label: 'Partner' }, order_id: SIM3_COUPLES_ORDER, order_number: 'SB-COUPLE-0303',
      expected_by: null, updated_at: at(5), report: null,
    });
  }
  return { tests, orders: [], source: 'fixture' };
}

/** sim2 (Scalp “Where is my kit?”) steps 0–5, expressed in the shared shape. */
const SCALP_STATUS: CareTestStatus[] = ['dispatched', 'delivered', 'activated', 'sample_sent', 'lab_received', 'delayed'];
export function scalpSnapshot(step: number): CareSnapshot {
  return {
    source: 'fixture',
    orders: [],
    tests: [{
      id: '00000000-0000-4000-8000-000000005c04', domain: 'scalp', status: SCALP_STATUS[step] ?? 'dispatched', title: 'Scalp Health',
      participant: { key: 'self', label: 'You' }, order_id: SCALP_REVIEW_ORDER_ID, order_number: 'SB-SCALP-0201',
      expected_by: null, updated_at: at(2 + step), report: null,
    }],
  };
}

export function mergeSnapshots(parts: (CareSnapshot | null)[]): CareSnapshot | null {
  const present = parts.filter((p): p is CareSnapshot => !!p);
  if (!present.length) return null;
  return {
    tests: present.flatMap((p) => p.tests),
    orders: present.flatMap((p) => p.orders),
    source: present.every((p) => p.source === 'connected') ? 'connected' : 'fixture',
  };
}

// ------------------------------------------------------------------ connected read

/** Read the shared projection from the pilot API. Throws on any failure (callers show cached/none). */
export async function fetchCareSnapshot(apiBase: string, accessToken: string, fetcher: typeof fetch = fetch): Promise<CareSnapshot> {
  const res = await fetcher(`${apiBase.replace(/\/$/, '')}/v1/me/bootstrap`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`bootstrap ${res.status}`);
  const body = (await res.json()) as { data: { active_tests: CareTest[]; active_orders: CareOrder[] } };
  return { tests: body.data.active_tests, orders: body.data.active_orders, source: 'connected' };
}

// ------------------------------------------------------------------ guides

/**
 * The five How it works video guides (web /how-it-works “Video guides”, app
 * Help & information → How it works). Footage, captions and transcripts are
 * still to be supplied; each slot keeps its title and a placeholder. `anchors`
 * are the contextual links used during registration and sample return.
 */
export const WALKTHROUGHS = [
  { id: 'persona', title: 'Choose your persona', icon: 'person', anchors: [] },
  { id: 'order', title: 'Order a kit', icon: 'restore', anchors: [] },
  { id: 'register', title: 'Register and use your kit', icon: 'test', anchors: ['register', 'return'] },
  { id: 'check-in', title: 'Log a check-in', icon: 'engage', anchors: [] },
  { id: 'next-test', title: 'Find your next test', icon: 'retest', anchors: [] },
] as const;
export type GuideAnchor = 'register' | 'return';
/** Web URL of the guide for a contextual anchor. */
export const guideHref = (anchor?: GuideAnchor) => `/how-it-works${anchor ? `#guide-${anchor}` : '#video-guides'}`;

/** A released report in the account's list (`GET /v1/me/reports`). */
export interface ReleasedReportSummary {
  id: string;
  test_id: string;
  domain: string;
  version: number;
  released_at: string;
  status: 'released' | 'superseded';
  title: string;
  participant: string;
}

/** Connected list of released reports. Viewed reports stay here after they leave the update list. */
export async function fetchReleasedReports(apiBase: string, accessToken: string, fetcher: typeof fetch = fetch): Promise<ReleasedReportSummary[]> {
  const res = await fetcher(`${apiBase.replace(/\/$/, '')}/v1/me/reports`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`reports ${res.status}`);
  return ((await res.json()) as { data: ReleasedReportSummary[] }).data;
}
