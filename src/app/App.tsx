import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { TodayPage } from '../features/today/TodayPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { InboxPage } from '../features/inbox/InboxPage';
import { HabitsPage } from '../features/habits/HabitsPage';
import { PlannerPage } from '../features/planner/PlannerPage';
import {
  GoalsPage,
  ProjectsPage,
} from '../features/direction/DirectionOverview';
import { GoalDetailPage } from '../features/direction/GoalDetailPage';
import { ProjectDetailPage } from '../features/direction/ProjectDetailPage';
import { RewardsPage } from '../features/rewards/RewardsPage';
import { ReviewPage } from '../features/review/ReviewPage';
import { NotFoundPage } from './NotFoundPage';
import { ErrorBoundary } from './ErrorBoundary';
import { ThemeProvider } from './providers/ThemeProvider';
import { AccountProvider } from '../features/account/AccountProvider';
import { LanguageProvider } from '../i18n/LanguageProvider';
import {
  NavigationPreferencesProvider,
  PlannerSessionProvider,
} from './providers/NavigationPreferencesProvider';
import { useNavigationPreferences } from './providers/navigation-context';

function StartPageRedirect() {
  const { getStartPage } = useNavigationPreferences();
  return <Navigate to={`/${getStartPage()}`} replace />;
}

export function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <NavigationPreferencesProvider>
            <AccountProvider>
              <PlannerSessionProvider>
                <HashRouter>
                  <Routes>
                    <Route element={<AppShell />}>
                      <Route index element={<StartPageRedirect />} />
                      <Route path="/today" element={<TodayPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="/inbox" element={<InboxPage />} />
                      <Route path="/habits" element={<HabitsPage />} />
                      <Route path="/planner" element={<PlannerPage />} />
                      <Route path="/goals" element={<GoalsPage />} />
                      <Route path="/goals/:id" element={<GoalDetailPage />} />
                      <Route path="/projects" element={<ProjectsPage />} />
                      <Route
                        path="/projects/:id"
                        element={<ProjectDetailPage />}
                      />
                      <Route path="/rewards" element={<RewardsPage />} />
                      <Route path="/review" element={<ReviewPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>
                </HashRouter>
              </PlannerSessionProvider>
            </AccountProvider>
          </NavigationPreferencesProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </LanguageProvider>
  );
}
