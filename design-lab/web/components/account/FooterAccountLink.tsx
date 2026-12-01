'use client';

import Link from 'next/link';
import { useDailySession } from '../DailySession';

export function FooterAccountLink() {
  const daily = useDailySession();
  return daily?.state.status === 'signedIn'
    ? <Link href="/account">Account</Link>
    : <Link href="/sign-in">Sign in</Link>;
}
