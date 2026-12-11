/**
 * Relay 31 · app chrome state: the side drawer (Menu) and the support sheet
 * (Chat with us). Kept free of ui.tsx so header buttons can use it without a
 * require cycle. Each opener registers itself so focus returns to it on close.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, findNodeHandle, type View } from 'react-native';
import { supportWhatsAppUrl } from '@rb-lab/shared';
import type { ViewRef } from '../types/refs';

type Opener = React.RefObject<ViewRef | null> | null;

interface ChromeCtx {
  drawer: boolean;
  support: boolean;
  openDrawer: (from?: Opener) => void;
  closeDrawer: () => void;
  openSupport: (from?: Opener) => void;
  closeSupport: () => void;
}

const Ctx = createContext<ChromeCtx | null>(null);

function refocus(opener: Opener) {
  const node = opener?.current ? findNodeHandle(opener.current) : null;
  // After the modal has gone, give screen-reader focus back to the control that opened it.
  if (node) setTimeout(() => AccessibilityInfo.setAccessibilityFocus(node), 250);
}

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [support, setSupport] = useState(false);
  const drawerOpener = useRef<Opener>(null);
  const supportOpener = useRef<Opener>(null);
  const openDrawer = useCallback((from?: Opener) => { drawerOpener.current = from ?? null; setDrawer(true); }, []);
  const closeDrawer = useCallback(() => { setDrawer(false); refocus(drawerOpener.current); }, []);
  const openSupport = useCallback((from?: Opener) => { supportOpener.current = from ?? null; setSupport(true); }, []);
  const closeSupport = useCallback(() => { setSupport(false); refocus(supportOpener.current); }, []);
  const value = useMemo(() => ({ drawer, support, openDrawer, closeDrawer, openSupport, closeSupport }),
    [drawer, support, openDrawer, closeDrawer, openSupport, closeSupport]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useChrome(): ChromeCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useChrome outside ChromeProvider');
  return v;
}

/** One configurable company WhatsApp Business number (digits, with country code). Unset → FAQs & Support only. */
export function whatsAppUrl(): string | null {
  return supportWhatsAppUrl(process.env.EXPO_PUBLIC_RB_WHATSAPP_NUMBER);
}
