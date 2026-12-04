import { FIXTURE_ACCOUNTS } from '../daily/fixture';
import type { Order } from './types';

export const SCALP_REVIEW_ACCOUNT = FIXTURE_ACCOUNTS[0].userId;
export const SCALP_REVIEW_ORDER_ID = '00000000-0000-4000-8000-000000005c02';
export const SCALP_REVIEW_CODE = 'SCALP-0201';
export const SCALP_REVIEW_NAME = 'Where is my kit?';

export const SCALP_REVIEW_STEPS = [
  { title: 'Kit on its way', date: '2 Dec', body: 'Expected delivery on 4 Dec.', action: 'Simulate kit delivery', reviewer: true },
  { title: 'Kit delivered', date: '4 Dec', body: 'Enter the kit code to register it to your account.', action: 'Register kit', reviewer: false },
  { title: 'Kit registered', date: '4 Dec', body: 'Follow the instructions in your kit. Confirm once you’ve handed over your return.', action: 'Confirm sample sent', reviewer: false },
  { title: 'Sample on its way to the lab', date: '5 Dec', body: 'We’ll update this page when the lab receives your sample.', action: 'Simulate lab receipt', reviewer: true },
  { title: 'Sample received', date: '7 Dec', body: 'The lab received your sample. Your report is expected by 14 Dec.', action: 'Simulate a lab delay', reviewer: true },
  { title: 'Results delayed', date: '14 Dec', body: 'The lab needs more time. We’ll update this page when we have a new date. Keep your order reference handy if you contact support.', action: null, reviewer: false },
] as const;

export interface ScalpReview {
  step: number;
  advance: (expected: number) => void;
  reset: () => void;
}

export function advanceScalpReview(step: number | null, expected: number): number | null {
  return step === expected && SCALP_REVIEW_STEPS[step]?.action ? step + 1 : step;
}

export function seedScalpReviewOrder(): Order {
  return {
    id: SCALP_REVIEW_ORDER_ID,
    order_number: 'SB-SCALP-0201',
    created_at: '2026-12-02T06:00:00Z',
    total_paise: 249900,
    currency: 'INR',
    payment_state: 'paid',
    fulfillment_state: 'sandbox_only',
    revision: 1,
    items: [{
      line_id: '00000000-0000-4000-8000-000000005c03',
      kind: 'test',
      title: 'Scalp Microbiome Kit',
      quantity: 1,
      final_paise: 240000,
    }],
  };
}
