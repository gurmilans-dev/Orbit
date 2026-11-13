import { createContext, useContext } from 'react';
import type { PreferenceFeedback } from '../../i18n/language-context';
import type { PlannerView, StartPage } from './navigation-preferences';

export interface NavigationPreferences {
  getStartPage: () => StartPage;
  getPlannerView: () => PlannerView;
  setStartPage: (page: StartPage) => void;
  setPlannerView: (view: PlannerView) => void;
  startFeedback: PreferenceFeedback;
  viewFeedback: PreferenceFeedback;
}
export const NavigationContext = createContext<
  NavigationPreferences | undefined
>(undefined);
export function useNavigationPreferences() {
  const value = useContext(NavigationContext);
  if (!value) throw new Error('NavigationPreferencesProvider is required');
  return value;
}

export const PlannerSessionContext = createContext<
  | {
      date: string | undefined;
      setDate: (date: string | undefined) => void;
    }
  | undefined
>(undefined);
export function usePlannerSession() {
  const value = useContext(PlannerSessionContext);
  if (!value) throw new Error('PlannerSessionProvider is required');
  return value;
}
