/**
 * Android sandbox orders (Relay 11): the unconfirmed-order prompt (and
 * confirmation hand-off), Your orders and the order detail / confirmation.
 * Same states and copy as web; all response rules live in the shared
 * OrderPlacement and OrderHistory.
 */
import { MicrobeLoading } from './MicrobeLoading';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, View, findNodeHandle } from 'react-native';
import {
  PAYMENT_STATE_LABEL,
  SCALP_REVIEW_ORDER_ID,
  SCALP_REVIEW_STEPS,
  formatINR,
  formatOrderDate,
  fulfillmentLabel,
  orderItemCount,
  orderHistoryRows,
  spokenINR,
  type Order,
} from '@rb-lab/shared';
import { ScalpReviewPanel } from './ScalpReviewPanel';
import { TestPaymentPanel } from './TestPaymentPanel';
import { useCart } from '../data/CartProvider';
import { useDaily } from '../data/DailyProvider';
import { F, useAppTheme } from '../theme/ThemeProvider';
import { Banner, Button, Card, Txt } from './ui';

const timeOf = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const refTail = (ref: string) => ref.slice(-6).split('').join(' ');

/** Unconfirmed-attempt prompt; also opens the confirmation once the API has returned an order. Mounted on checkout and Your orders. */
export function OrderRecovery({ showOrdersLink = true }: { showOrdersLink?: boolean }) {
  const { placement, placementState: p, history } = useCart();
  const placed = p?.status === 'confirmed' ? p.order : null;
  useEffect(() => {
    if (!placed) return;
    history?.remember(placed);
    placement?.acknowledge();
    router.replace({ pathname: '/orders/[id]', params: { id: placed.id, placed: '1' } });
  }, [placed, history, placement]);
  const a = p?.attempt ?? null;
  const visible = !!a && (p?.status === 'unknown' || (p?.status === 'sending' && !!p.message));
  const checking = p?.status === 'sending';
  useEffect(() => {
    if (visible && p?.status === 'unknown' && p.message) AccessibilityInfo.announceForAccessibility(`Sandbox order not confirmed. ${p.message}`);
  }, [visible, p?.status, p?.message]);
  useEffect(() => {
    if (p?.outcome === 'no-order' && p.message) AccessibilityInfo.announceForAccessibility(`No order was created. ${p.message}`);
  }, [p?.outcome, p?.message]);

  const ordersLink = showOrdersLink ? <Button label="Your orders" kind="quiet" onPress={() => router.push('/orders')} /> : null;
  if (!visible && p?.outcome === 'no-order') {
    return (
      <Banner tone="info" title="No order was created" body={p.message ?? undefined}>
        {ordersLink}
      </Banner>
    );
  }
  if (!visible || !a) return null;
  return (
    <Banner tone="warning" title="Sandbox order not confirmed" body={p?.message ?? undefined}>
      <Txt variant="caption" tone="muted" accessibilityLabel={`${a.summary}, ${spokenINR(a.totalPaise)}, started ${timeOf(a.createdAt)}`}>
        {a.summary} · {formatINR(a.totalPaise)} · started {timeOf(a.createdAt)}
      </Txt>
      <Button
        label={checking ? 'Checking…' : 'Check order status'}
        loading={checking}
        accessibilityHint="Sends the same request again. A second order is never created."
        onPress={() => void placement?.recover()}
        style={{ marginTop: 6 }}
      />
      {ordersLink}
    </Banner>
  );
}

function Chip({ label }: { label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: colors.warning }}>
      <Txt variant="caption" style={{ fontFamily: F.semibold }}>
        {label}
      </Txt>
    </View>
  );
}

function rowLabel(o: Order, summary: string, status?: string) {
  return `Order placed ${formatOrderDate(o.created_at)}. ${summary}. Total ${spokenINR(o.total_paise)}. ${status ?? PAYMENT_STATE_LABEL[o.payment_state]}, sandbox. Reference ending ${refTail(o.order_number)}.`;
}

const OrderRow = function OrderRow({ o, summary, kitsOnly, rowRef }: { o: Order; summary: string; kitsOnly: boolean; rowRef?: (v: View | null) => void }) {
  const { colors } = useAppTheme();
  const { scalpReview } = useCart();
  const status = scalpReview && o.id === SCALP_REVIEW_ORDER_ID ? SCALP_REVIEW_STEPS[scalpReview.step].title : undefined;
  return (
    <Pressable
      ref={rowRef}
      accessibilityRole="button"
      accessibilityLabel={rowLabel(o, summary, status)}
      accessibilityHint="Opens the order"
      onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id, ...(kitsOnly ? { from: 'tests' } : {}) } })}
      style={({ pressed }) => ({
        gap: 6,
        minHeight: 64,
        padding: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <Txt variant="bodyStrong" style={{ flexShrink: 1 }}>
          {summary}
        </Txt>
        <Txt variant="data">{formatINR(o.total_paise)}</Txt>
      </View>
      <Txt variant="caption" tone="secondary">
        {formatOrderDate(o.created_at)}
      </Txt>
      <Txt variant="caption" tone="muted" style={{ fontFamily: F.mono }}>
        {o.order_number}
      </Txt>
      <Chip label={status ?? PAYMENT_STATE_LABEL[o.payment_state]} />
    </Pressable>
  );
};

const SandboxNote = () => (
  <Banner tone="warning" title="Sandbox orders" body="These are test records. No live payment is collected and no kit ships." />
);

export function OrdersContent({ kitsOnly = false }: { kitsOnly?: boolean }) {
  const { session, backend: daily } = useDaily();
  const { ordersBackend, history, historyState } = useCart();
  const rowRefs = useRef<(View | null)[]>([]);
  const focusFrom = useRef<number | null>(null);
  const signedIn = session.status === 'signedIn';

  useFocusEffect(
    useCallback(() => {
      if (history && signedIn) void history.loadFirst();
    }, [history, signedIn]),
  );
  const list = historyState?.list;
  const rows = orderHistoryRows(list?.items ?? [], kitsOnly);
  // After "Show more", move TalkBack focus to the first newly loaded order.
  useEffect(() => {
    const from = focusFrom.current;
    if (from === null || !list || list.more === 'loading') return;
    focusFrom.current = null;
    const node = rowRefs.current[from] ? findNodeHandle(rowRefs.current[from]) : null;
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  }, [list]);

  if (!ordersBackend) return <Banner title="Order history isn’t available" body="The orders service isn’t configured for this build." />;
  if (!signedIn) {
    return (
      <Card>
        <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to see your orders.' : 'Sign in to see the sandbox orders placed with your account.'}</Txt>
        <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: kitsOnly ? '/account-tests' : '/orders' } })} />
      </Card>
    );
  }
  const more = () => {
    if (!list || list.more === 'loading') return;
    focusFrom.current = rows.length;
    void history?.loadMore();
  };
  return (
    <View style={{ gap: 12 }}>
      {!kitsOnly && <><Txt variant="caption" tone="muted">
        {daily.mode === 'connected' ? `Connected · synthetic pilot (${ordersBackend.label})` : `Fixture preview · ${ordersBackend.label} · not connected to an account`}
      </Txt>
      <OrderRecovery showOrdersLink={false} /></>}
      {!list || list.status === 'idle' || list.status === 'loading' ? (
        <MicrobeLoading size="large">Loading your orders…</MicrobeLoading>
      ) : list.status === 'error' ? (
        <Banner tone="danger" title="Couldn’t load your orders" body={list.message ?? undefined}>
          <Button label="Try again" kind="secondary" onPress={() => void history?.loadFirst()} style={{ marginTop: 6 }} />
        </Banner>
      ) : !rows.length && !list.nextCursor ? (
        <Card>
          <Txt>{kitsOnly ? 'No kit orders to show yet.' : 'You haven’t placed any sandbox orders yet.'}</Txt>
          <Button label="Browse tests" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
        </Card>
      ) : (
        <>
          <Txt variant="caption" tone="muted" accessibilityLiveRegion="polite">
            Showing {rows.length} {kitsOnly ? 'kit ' : ''}{rows.length === 1 ? 'order' : 'orders'}
            {list.nextCursor || kitsOnly ? '' : ' · all orders'}
          </Txt>
          {rows.map(({ order: o, summary }, i) => (
            <OrderRow
              key={o.id}
              o={o}
              summary={summary}
              kitsOnly={kitsOnly}
              rowRef={(v) => {
                rowRefs.current[i] = v;
              }}
            />
          ))}
          {list.more === 'error' ? (
            <Banner tone="danger" title="Couldn’t load more" body={list.message ?? undefined}>
              <Button label="Try again" kind="secondary" onPress={more} style={{ marginTop: 6 }} />
            </Banner>
          ) : list.nextCursor ? (
            <Button label={list.more === 'loading' ? 'Loading more orders…' : 'Show more orders'} kind="secondary" loading={list.more === 'loading'} onPress={more} />
          ) : null}
        </>
      )}
      {kitsOnly && <Button kind="secondary" label="All your orders" onPress={() => router.push('/orders')} />}
      <SandboxNote />
    </View>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 2 }}>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
      {children}
    </View>
  );
}

export function OrderDetailContent({ id, placed, fromTests = false }: { id: string; placed: boolean; fromTests?: boolean }) {
  const { colors } = useAppTheme();
  const { session } = useDaily();
  const { ordersBackend, history, historyState, scalpReview } = useCart();
  const signedIn = session.status === 'signedIn';
  const d = historyState?.details[id];
  useEffect(() => {
    if (history && signedIn) void history.open(id);
  }, [history, signedIn, id]);
  useEffect(() => {
    if (placed && d?.status === 'ready' && d.order) {
      AccessibilityInfo.announceForAccessibility(`Sandbox order placed. Total ${spokenINR(d.order.total_paise)}. No money will be charged and no kit will ship.`);
    }
  }, [placed, d?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const toOrders = () => router.dismissTo('/orders');
  if (!ordersBackend) return <Banner title="Order history isn’t available" body="The orders service isn’t configured for this build." />;
  if (!signedIn) {
    return (
      <Card>
        <Txt>{session.status === 'expired' ? 'Your session ended. Sign in again to see this order.' : 'Sign in to see this order.'}</Txt>
        <Button label="Sign in" onPress={() => router.push({ pathname: '/sign-in', params: { next: `/orders/${id}${fromTests ? '?from=tests' : ''}` } })} />
      </Card>
    );
  }
  if (!d || d.status === 'loading') {
    return (
      <MicrobeLoading size="large">Loading this order…</MicrobeLoading>
    );
  }
  if (d.status === 'missing') {
    return (
      <Banner tone="danger" title="Order not found" body={d.message ?? undefined}>
        <Button label="Your orders" kind="secondary" onPress={() => router.replace('/orders')} style={{ marginTop: 6 }} />
      </Banner>
    );
  }
  if (d.status === 'error' || !d.order) {
    return (
      <Banner tone="danger" title="Couldn’t load this order" body={d.message ?? undefined}>
        <Button label="Try again" kind="secondary" onPress={() => void history?.open(id)} style={{ marginTop: 6 }} />
      </Banner>
    );
  }
  const o = d.order;
  const n = orderItemCount(o);
  const review = o.id === SCALP_REVIEW_ORDER_ID ? scalpReview : null;
  return (
    <View style={{ gap: 12 }}>
      {placed ? (
        <Banner tone="success" title="Your sandbox order is recorded" body="This is a test order. No money will be charged and no kit will ship." />
      ) : null}
      {review && <ScalpReviewPanel review={review} />}
      <Card>
        <Meta label="Order reference">
          <Txt variant="bodyStrong" style={{ fontFamily: F.mono }} accessibilityLabel={`Order reference ${o.order_number.split('').join(' ')}`}>
            {o.order_number}
          </Txt>
        </Meta>
        <Meta label="Placed">
          <Txt variant="bodyStrong">{formatOrderDate(o.created_at)}</Txt>
        </Meta>
        {ordersBackend.mode === 'connected' ? <TestPaymentPanel key={`${session.userId}:${id}`} id={id} /> : (
          <Meta label="Payment"><Chip label={PAYMENT_STATE_LABEL[o.payment_state]} /></Meta>
        )}
        <Meta label="Delivery">
          <Txt variant="bodyStrong">{review ? (review.step === 0 ? 'On its way' : 'Delivered') : fulfillmentLabel(o.fulfillment_state)}</Txt>
        </Meta>
      </Card>
      <Card>
        <Txt variant="title" accessibilityRole="header">
          Items ({n} {n === 1 ? 'item' : 'items'})
        </Txt>
        {o.items.map((l) => (
          <View
            key={l.line_id}
            accessible
            accessibilityLabel={`${l.title}${l.option_label ? `, ${l.option_label}` : ''}, quantity ${l.quantity}, ${spokenINR(l.final_paise)}`}
            style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}
          >
            <Txt variant="bodyStrong" style={{ flexShrink: 1 }}>
              {l.title}
              {l.option_label ? ` · ${l.option_label}` : ''} × {l.quantity}
            </Txt>
            <Txt variant="data">{formatINR(l.final_paise)}</Txt>
          </View>
        ))}
        <View accessible accessibilityLabel={`Total, ${spokenINR(o.total_paise)}`} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
          <Txt variant="title">Total</Txt>
          <Txt variant="title">{formatINR(o.total_paise)}</Txt>
        </View>
        <Txt variant="caption" tone="muted">
          The total includes sandbox delivery. Amounts were fixed when the order was placed.
        </Txt>
      </Card>
      <Button label="All your orders" kind="secondary" onPress={toOrders} />
      <Button label="Continue shopping" kind="quiet" onPress={() => router.push({ pathname: '/explore', params: { section: 'tests' } })} />
    </View>
  );
}
