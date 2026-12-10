/**
 * Kit finder (relay/APP_STRUCTURE_PLAN.md).
 *
 * The questions, scoring rules and result targets are data: a versioned
 * definition the backend serves at `GET /v1/kit-finder`, so approved content
 * can replace this placeholder without an app release. `KIT_FINDER_V0` is the
 * bundled copy for offline use and the backend's first published version.
 *
 * Deterministic: the same answers always give the same result. No AI, no
 * network call, nothing stored. A result never says what someone “has”.
 */
import v0 from './kit-finder-v0.json';

export type KitFinderCondition = { q: string; any: readonly string[] };

export type KitFinderQuestion = {
  id: string;
  prompt: string;
  help?: string;
  type: 'single' | 'multi';
  max?: number;
  showIf?: readonly KitFinderCondition[];
  options: readonly { id: string; label: string; soon?: boolean; exclusive?: boolean }[];
};

/** A result can be a journey, a product, a combo, or a Coming soon page. */
export type KitFinderTarget = {
  key: string;
  type: 'journey' | 'product' | 'combo' | 'soon';
  id: string;
  option?: string;
  soon?: boolean;
};

export type KitFinderDefinition = {
  schema: 1;
  version: string;
  status?: string;
  intro: { title: string; body: string; note: string };
  questions: readonly KitFinderQuestion[];
  targets: readonly KitFinderTarget[];
  fallback: string;
  exits?: readonly { when: readonly KitFinderCondition[]; target: string }[];
  rules: readonly {
    when: readonly KitFinderCondition[];
    add: Readonly<Record<string, number>>;
    /** Count one point-set per matching answer of this question. */
    per?: string;
    /** Other targets this reason also supports (shown, no points). */
    explains?: readonly string[];
    reason?: string;
  }[];
  alternatives?: readonly { when: readonly KitFinderCondition[]; best: readonly string[]; alternative: string; label?: string }[];
  notes?: readonly { when: readonly KitFinderCondition[]; best: readonly string[]; text: string }[];
  plans?: { question: string; labels: Readonly<Record<string, { title: string; detail: string }>> };
  safety?: { question: string; none: string; title: string; body: string };
};

export type KitFinderAnswers = Readonly<Record<string, readonly string[]>>;

export type KitFinderResult = {
  version: string;
  best: KitFinderTarget;
  alternative: (KitFinderTarget & { label?: string }) | null;
  reasons: string[];
  plan: { title: string; detail: string } | null;
  note: string | null;
  /** The safety question had an answer other than “none”. */
  safetyFlag: boolean;
  /** Ended early (Baby / Pet → Coming soon). */
  exited: boolean;
};

// The JSON is checked by parseKitFinderDefinition in the API test and kit-finder check script.
export const KIT_FINDER_V0 = v0 as unknown as KitFinderDefinition;

const holds = (c: KitFinderCondition, a: KitFinderAnswers) => (a[c.q] ?? []).some((x) => c.any.includes(x));
const allHold = (cs: readonly KitFinderCondition[] | undefined, a: KitFinderAnswers) => (cs ?? []).every((c) => holds(c, a));

/**
 * The questions to ask, in order, for these answers. Answers to questions
 * that are no longer shown are ignored, so changing an early answer can't
 * leave a stale later one in the result.
 */
export function visibleKitFinderQuestions(def: KitFinderDefinition, answers: KitFinderAnswers): KitFinderQuestion[] {
  const effective: Record<string, readonly string[]> = {};
  const shown: KitFinderQuestion[] = [];
  for (const q of def.questions) {
    if (!allHold(q.showIf, effective)) continue;
    shown.push(q);
    if (answers[q.id]?.length) effective[q.id] = answers[q.id];
  }
  return shown;
}

/**
 * How many questions could still be asked, for the progress bar: questions
 * whose conditions depend on an unanswered question still count, so the
 * total only shrinks as answers rule branches out.
 */
export function possibleKitFinderQuestionCount(def: KitFinderDefinition, answers: KitFinderAnswers): number {
  const effective = effectiveKitFinderAnswers(def, answers);
  const possible = new Set<string>();
  for (const q of def.questions) {
    const ok = (q.showIf ?? []).every((c) => (effective[c.q]?.length ? holds(c, effective) : possible.has(c.q)));
    if (ok) possible.add(q.id);
  }
  return possible.size;
}

export function effectiveKitFinderAnswers(def: KitFinderDefinition, answers: KitFinderAnswers): Record<string, readonly string[]> {
  const out: Record<string, readonly string[]> = {};
  for (const q of visibleKitFinderQuestions(def, answers)) if (answers[q.id]?.length) out[q.id] = answers[q.id];
  return out;
}

/** The exit target (e.g. Baby → Coming soon) these answers trigger, if any. */
export function kitFinderExit(def: KitFinderDefinition, answers: KitFinderAnswers): string | null {
  const a = effectiveKitFinderAnswers(def, answers);
  return def.exits?.find((e) => allHold(e.when, a))?.target ?? null;
}

export function scoreKitFinder(def: KitFinderDefinition, answers: KitFinderAnswers): KitFinderResult {
  const a = effectiveKitFinderAnswers(def, answers);
  const target = (key: string) => def.targets.find((t) => t.key === key)!;
  const label = (qid: string, id: string) =>
    def.questions.find((q) => q.id === qid)?.options.find((o) => o.id === id)?.label ?? id;
  const safetyFlag = !!def.safety && (a[def.safety.question] ?? []).some((x) => x !== def.safety!.none);

  const exit = kitFinderExit(def, a);
  if (exit) {
    return { version: def.version, best: target(exit), alternative: null, reasons: [], plan: null, note: null, safetyFlag: false, exited: true };
  }

  const points = new Map<string, number>();
  const reasons = new Map<string, string[]>();
  for (const r of def.rules) {
    if (!allHold(r.when, a)) continue;
    const matching = r.per ? (a[r.per] ?? []).filter((x) => r.when.some((c) => c.q === r.per && c.any.includes(x))) : [];
    const times = r.per ? matching.length : 1;
    const text = r.reason?.replace('{answers}', matching.map((x) => label(r.per!, x).toLowerCase()).join(', '));
    for (const [key, n] of Object.entries(r.add)) {
      points.set(key, (points.get(key) ?? 0) + n * times);
      if (text) reasons.set(key, [...(reasons.get(key) ?? []), text]);
    }
    for (const key of r.explains ?? []) if (text) reasons.set(key, [...(reasons.get(key) ?? []), text]);
  }

  // Highest total wins; ties go to the target listed first.
  const ranked = def.targets
    .map((t, i) => ({ t, i, p: points.get(t.key) ?? 0 }))
    .filter((x) => x.p > 0)
    .sort((x, y) => y.p - x.p || x.i - y.i);
  const best = ranked[0]?.t ?? target(def.fallback);

  const override = def.alternatives?.find((alt) => alt.best.includes(best.key) && allHold(alt.when, a));
  const alternative = override
    ? { ...target(override.alternative), label: override.label }
    : ranked.find((x) => x.t.key !== best.key)?.t ?? null;

  const note = def.notes?.find((n) => n.best.includes(best.key) && allHold(n.when, a))?.text ?? null;
  const goal = def.plans ? a[def.plans.question]?.[0] : undefined;
  const plan = best.type === 'journey' && !best.soon && goal ? def.plans?.labels[goal] ?? null : null;

  return {
    version: def.version,
    best,
    alternative,
    reasons: [...new Set(reasons.get(best.key) ?? [])],
    plan,
    note,
    safetyFlag,
    exited: false,
  };
}

/**
 * Accept a definition fetched from the backend only when it is complete and
 * self-consistent; otherwise the app keeps its bundled copy.
 */
export function parseKitFinderDefinition(raw: unknown): KitFinderDefinition | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Partial<KitFinderDefinition>;
  if (d.schema !== 1 || typeof d.version !== 'string' || !d.intro || !Array.isArray(d.questions) || !d.questions.length) return null;
  if (!Array.isArray(d.targets) || !Array.isArray(d.rules) || typeof d.fallback !== 'string') return null;
  const keys = new Set(d.targets.map((t) => t?.key));
  const qids = new Set(d.questions.map((q) => q?.id));
  if (!keys.has(d.fallback)) return null;
  for (const q of d.questions) {
    if (!q || typeof q.id !== 'string' || typeof q.prompt !== 'string' || (q.type !== 'single' && q.type !== 'multi')) return null;
    if (!Array.isArray(q.options) || !q.options.length || q.options.some((o: { id?: unknown; label?: unknown }) => typeof o?.id !== 'string' || typeof o?.label !== 'string')) return null;
  }
  for (const t of d.targets) {
    if (!t || typeof t.key !== 'string' || typeof t.id !== 'string' || !['journey', 'product', 'combo', 'soon'].includes(t.type)) return null;
  }
  const conds = [...d.rules.flatMap((r) => r.when ?? []), ...(d.exits ?? []).flatMap((e) => e.when),
    ...(d.alternatives ?? []).flatMap((x) => x.when), ...(d.notes ?? []).flatMap((x) => x.when)];
  if (conds.some((c) => !qids.has(c?.q) || !Array.isArray(c?.any))) return null;
  const refs = [...d.rules.flatMap((r) => [...Object.keys(r.add ?? {}), ...(r.explains ?? [])]), ...(d.exits ?? []).map((e) => e.target),
    ...(d.alternatives ?? []).flatMap((x) => [x.alternative, ...x.best]), ...(d.notes ?? []).flatMap((x) => x.best)];
  if (refs.some((k) => !keys.has(k))) return null;
  return d as KitFinderDefinition;
}
