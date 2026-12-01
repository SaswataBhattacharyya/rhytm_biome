import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { brandMotion, watchTestIntro } from '@rb-lab/shared';

const TestIntroContext = createContext(brandMotion.testIntro);

export function TestIntroProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState(brandMotion.testIntro);
  useEffect(() => {
    const url = process.env.EXPO_PUBLIC_RB_MOTION_CONFIG_URL;
    if (!url) return;
    const watcher = watchTestIntro(url, () => AppState.currentState === 'active', setMode);
    const subscription = AppState.addEventListener('change', watcher.refresh);
    return () => { subscription.remove(); watcher.stop(); };
  }, []);
  return <TestIntroContext.Provider value={mode}>{children}</TestIntroContext.Provider>;
}

export const useTestIntro = () => useContext(TestIntroContext);
