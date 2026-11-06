import { CalendarDays, Inbox, Repeat2, Settings, Sunrise } from 'lucide-react';
import { NavLink } from 'react-router';
import { useStorage } from '../../app/providers/storage-context';
import { useInboxSummary } from '../../features/inbox/use-inbox-summary';
import { navigationMessages } from '../../app/navigation';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  {
    quickAccess: 'Quick access',
    settings: 'Settings',
    settingsLabel: 'Settings',
  },
  {
    quickAccess: 'Accesso rapido',
    settings: 'Impostazioni',
    settingsLabel: 'Opzioni',
  },
);

function InboxBadge() {
  const result = useInboxSummary(0);
  if (result.status !== 'ready' || result.data.count === 0) return null;
  return (
    <span className="tab-badge" aria-hidden="true">
      {result.data.count > 99 ? '99+' : result.data.count}
    </span>
  );
}

/**
 * Daily shortcuts below 1024px. The full drawer opens from the top-left header.
 */
export function MobileTabBar() {
  const { state } = useStorage();
  const t = useMessages(messages);
  const nav = useMessages(navigationMessages).destinations;
  return (
    <nav className="mobile-tabbar" aria-label={t.quickAccess}>
      <NavLink to="/today" className="tab-item">
        <Sunrise size={22} aria-hidden="true" />
        <span>{nav.today.title}</span>
      </NavLink>
      <NavLink to="/planner" className="tab-item">
        <CalendarDays size={22} aria-hidden="true" />
        <span>{nav.planner.title}</span>
      </NavLink>
      <NavLink to="/inbox" className="tab-item">
        <Inbox size={22} aria-hidden="true" />
        <span>{nav.inbox.title}</span>
        {state.status === 'ready' && <InboxBadge />}
      </NavLink>
      <NavLink to="/habits" className="tab-item">
        <Repeat2 size={22} aria-hidden="true" />
        <span>{nav.habits.title}</span>
      </NavLink>
      <NavLink to="/settings" className="tab-item" title={t.settings}>
        <Settings size={22} aria-hidden="true" />
        <span>{t.settingsLabel}</span>
      </NavLink>
    </nav>
  );
}
