export type PlannerView = 'calendar' | 'agenda' | 'month';
export type StartPage = 'today' | 'planner';

export function readStartPage(): StartPage {
  try {
    return localStorage.getItem('orbit.start-page') === 'planner'
      ? 'planner'
      : 'today';
  } catch {
    return 'today';
  }
}

export function readPlannerView(): PlannerView {
  try {
    const value = localStorage.getItem('orbit.planner-view');
    return value === 'agenda' || value === 'month' ? value : 'calendar';
  } catch {
    return 'calendar';
  }
}
