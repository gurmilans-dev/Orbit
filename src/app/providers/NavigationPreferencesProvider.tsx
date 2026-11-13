import { useState, type ReactNode } from 'react';
import type { PreferenceFeedback } from '../../i18n/language-context';
import {
  readPlannerView,
  readStartPage,
  type PlannerView,
  type StartPage,
} from './navigation-preferences';
import { NavigationContext, PlannerSessionContext } from './navigation-context';

/** Device preferences outlive account changes; open tabs keep their own active view. */
export function NavigationPreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [startFallback, setStartFallback] = useState<StartPage>();
  const [viewFallback, setViewFallback] = useState<PlannerView>();
  const [startFeedback, setStartFeedback] = useState<PreferenceFeedback>('');
  const [viewFeedback, setViewFeedback] = useState<PreferenceFeedback>('');
  return (
    <NavigationContext
      value={{
        getStartPage: () => startFallback ?? readStartPage(),
        getPlannerView: () => viewFallback ?? readPlannerView(),
        setStartPage: (page) => {
          try {
            localStorage.setItem('orbit.start-page', page);
            setStartFallback(undefined);
            setStartFeedback('saved');
          } catch {
            setStartFallback(page);
            setStartFeedback('unsaved');
          }
        },
        setPlannerView: (view) => {
          try {
            localStorage.setItem('orbit.planner-view', view);
            setViewFallback(undefined);
            setViewFeedback('saved');
          } catch {
            setViewFallback(view);
            setViewFeedback('unsaved');
          }
        },
        startFeedback,
        viewFeedback,
      }}
    >
      {children}
    </NavigationContext>
  );
}

/** Mounted inside the account-keyed StorageProvider, above routes. Never persisted. */
export function PlannerSessionProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState<string>();
  return (
    <PlannerSessionContext value={{ date, setDate }}>
      {children}
    </PlannerSessionContext>
  );
}
