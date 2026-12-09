/**
 * Report — S18 synthetic layout. Editorial, data-led structure with explicit
 * placeholders. No values, no charts with invented data, no interpretation,
 * no PDF. Measured vs self-reported sections are labelled with text + icon.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { REPORT_LAYOUT, REPORT_LAYOUT_SECTIONS, SIM3_REPORT, includesTestIntro, reportPalettes } from '@rb-lab/shared';
import { useCare } from '../../src/data/CareProvider';
import { useDaily } from '../../src/data/DailyProvider';
import { MicrobeLoading } from '../../src/components/MicrobeLoading';
import { TestMotion } from '../../src/components/TestMotion';
import { Icon } from '../../src/components/art';
import { Banner, Button, Card, Txt } from '../../src/components/ui';
import { backOrReplace } from '../../src/navigation/back';
import { useCatalog } from '../../src/data/CatalogProvider';
import { useAppTheme } from '../../src/theme/ThemeProvider';

const SOURCE_LABEL = { measured: 'Lab-measured', selfReported: 'Self-reported', method: 'Method' } as const;
const SOURCE_ICON = { measured: 'lab', selfReported: 'self', method: 'method' } as const;

/**
 * Relay 31: a released report opened from an update. sim3 shows its synthetic
 * reviewed report for the named participant; the connected pilot reads
 * `/v1/me/reports/{id}` (owner-only, released only). Anything else falls
 * through to the S18 layout example or “not available”.
 */
export default function ReportRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { scenario } = useCare();
  const { backend } = useDaily();
  if (id === SIM3_REPORT.id && scenario) return <ReleasedReport title={SIM3_REPORT.title} participant={SIM3_REPORT.participant}
    released={SIM3_REPORT.releasedLabel} summary={SIM3_REPORT.summary} limitations={SIM3_REPORT.limitations} source="Reviewer fixture · sim3" />;
  // Connected: the API decides (owner-only, released only). Viewed reports leave the update list, so don't gate on it.
  if (backend.mode === 'connected' && /^[0-9a-f-]{36}$/i.test(String(id))) return <ConnectedReport id={String(id)} />;
  return <ReportDetail />;
}

function ConnectedReport({ id }: { id: string }) {
  const { manager } = useDaily();
  const { refresh } = useCare();
  const [state, setState] = useState<{ s: 'loading' } | { s: 'error' } | { s: 'ok'; data: { title: string; participant: string; summary: { released_at: string; version: number }; sections: { body?: string }[]; limitations: string[] } }>({ s: 'loading' });
  useEffect(() => {
    const base = process.env.EXPO_PUBLIC_RB_API_BASE?.replace(/\/$/, '');
    if (!base || !manager) { setState({ s: 'error' }); return; }
    manager.authorized(async (token) => {
      const res = await fetch(`${base}/v1/me/reports/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()).data;
    }).then((data) => { setState({ s: 'ok', data }); refresh(); }).catch(() => setState({ s: 'error' }));
  }, [id, manager, refresh]);
  if (state.s === 'loading') return <View style={{ flex: 1, padding: 20 }}><MicrobeLoading>Opening your report…</MicrobeLoading></View>;
  if (state.s === 'error') return <NotAvailable />;
  const d = state.data;
  return <ReleasedReport title={d.title} participant={d.participant} released={`Released ${new Date(d.summary.released_at).toLocaleDateString('en-IN')} · version ${d.summary.version}`}
    summary={d.sections.map((x) => x.body).filter(Boolean).join('\n\n')} limitations={d.limitations} source="Connected pilot · synthetic record" />;
}

function NotAvailable() {
  const { colors } = useAppTheme();
  return (
    <View style={{ flex: 1, padding: 20, gap: 16, backgroundColor: colors.canvas }}>
      <Banner tone="danger" title="Report not available" body="Return to Reports to see what’s available." />
      <Button label="Back to Reports" onPress={() => backOrReplace('/reports')} />
    </View>
  );
}

function ReleasedReport({ title, participant, released, summary, limitations, source }: {
  title: string; participant: string; released: string; summary: string; limitations: readonly string[]; source: string;
}) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const pal = reportPalettes.skin;
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} testID="released-report">
      <View style={{ backgroundColor: pal.background, paddingHorizontal: 20, paddingVertical: 24, gap: 6 }}>
        <View style={{ height: 3, width: 48, backgroundColor: pal.foreground, borderRadius: 2 }} />
        <Txt variant="caption" style={{ color: '#1E242B' }}>{released}</Txt>
        <Txt variant="display" style={{ color: '#1E242B' }} accessibilityRole="header">{title} report</Txt>
        <Txt variant="bodyStrong" style={{ color: '#1E242B' }}>For {participant === 'You' ? 'you' : `your ${participant.toLowerCase()}`}</Txt>
      </View>
      <View style={{ padding: 20, gap: 16 }}>
        <Banner title={source} body="Synthetic record. No real data, values or interpretation." />
        <Card>
          <Txt variant="title" accessibilityRole="header">Summary</Txt>
          <Txt>{summary}</Txt>
        </Card>
        <Card>
          <Txt variant="title" accessibilityRole="header">Limitations</Txt>
          {limitations.map((l) => <Txt key={l}>{l}</Txt>)}
        </Card>
        <Button label="All reports" kind="secondary" onPress={() => backOrReplace('/reports')} />
      </View>
    </ScrollView>
  );
}

function ReportDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, reviewer } = useAppTheme();
  const { publishedMode } = useCatalog();
  const insets = useSafeAreaInsets();
  const [pdfNote, setPdfNote] = useState(false);

  if (!reviewer || publishedMode !== 'fixture' || id !== REPORT_LAYOUT.id) {
    return (
      <View style={{ flex: 1, padding: 20, gap: 16, backgroundColor: colors.canvas }}>
        <Banner tone="danger" title="Report not available" body="Return to Reports to see what’s available." />
        <Button label="Back to Reports" onPress={() => backOrReplace('/reports')} />
      </View>
    );
  }

  const pal = reportPalettes.gut;
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      {/* Approved report art pairing: gut yellow band; charcoal text for small-text contrast (10.7:1). */}
      <View style={{ backgroundColor: pal.background, paddingHorizontal: 20, paddingVertical: 24, gap: 6 }}>
        <View style={{ height: 3, width: 48, backgroundColor: pal.foreground, borderRadius: 2 }} />
        <Txt variant="caption" style={{ color: '#1E242B' }}>
          Gut · {REPORT_LAYOUT.dateLabel}
        </Txt>
        {includesTestIntro('report') && <TestMotion family="gut" entry="report" />}
        <Txt variant="display" style={{ color: '#1E242B' }} accessibilityRole="header">
          Report layout example
        </Txt>
        <Txt style={{ color: '#1E242B' }}>Synthetic placeholder — no real data, values or interpretation.</Txt>
      </View>

      <View style={{ padding: 20, gap: 16 }}>
        <Banner title="How to read this layout" body="Lab-measured sections and your own self-reported check-ins are always kept apart." />
        {REPORT_LAYOUT_SECTIONS.map((sec) => (
          <Card key={sec.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name={SOURCE_ICON[sec.source]} color={colors.textSecondary} size={20} />
              <Txt variant="label" tone="secondary">
                {SOURCE_LABEL[sec.source]}
              </Txt>
            </View>
            <Txt variant="title" accessibilityRole="header">
              {sec.title}
            </Txt>
            <View
              style={{
                minHeight: sec.id === 'diversity' || sec.id === 'composition' ? 120 : 64,
                borderRadius: 12,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: colors.border,
                padding: 14,
                justifyContent: 'center',
              }}
            >
              <Txt variant="caption" tone="muted">
                Placeholder · {sec.note}
              </Txt>
            </View>
          </Card>
        ))}
        <Button label="Download PDF" kind="secondary" onPress={() => setPdfNote(true)} />
        {pdfNote ? (
          <Banner title="Not in this specimen" body="Private PDF download of a released report arrives with the test-to-report slice (B3)." />
        ) : null}
      </View>
    </ScrollView>
  );
}
