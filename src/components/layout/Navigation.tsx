import { Moon, Plus, SlidersHorizontal, Sun } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink } from 'react-router';
import {
  destinations,
  navigationGroups,
  navigationMessages,
} from '../../app/navigation';
import { useTheme } from '../../app/providers/theme-context';
import { useStorage } from '../../app/providers/storage-context';
import { useInboxSummary } from '../../features/inbox/use-inbox-summary';
import { Button } from '../ui/Button';
import { OrbitMark } from '../ui/OrbitMark';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  {
    primary: 'Primary',
    home: 'Orbit home',
    caption: 'Your personal space',
    capture: 'Capture',
    settings: 'Settings',
    onDevice: 'On this device',
    switchTheme: (theme: 'light' | 'dark') => `Switch to ${theme} theme`,
  },
  {
    primary: 'Principale',
    home: 'Home di Orbit',
    caption: 'Il tuo spazio personale',
    capture: 'Annota',
    settings: 'Impostazioni',
    onDevice: 'Su questo dispositivo',
    switchTheme: (theme: 'light' | 'dark') =>
      `Passa al tema ${theme === 'light' ? 'chiaro' : 'scuro'}`,
  },
);

function InboxCount() {
  const result = useInboxSummary(0);
  if (result.status !== 'ready' || result.data.count === 0) return null;
  // The link keeps the exact name “Inbox”; the count is a visual hint only.
  return (
    <span className="nav-count" aria-hidden="true">
      {result.data.count}
    </span>
  );
}

export function Navigation({
  id,
  collapsed = false,
  toggle,
  onNavigate,
  onCapture,
}: {
  id?: string;
  collapsed?: boolean;
  toggle?: ReactNode;
  onNavigate?: () => void;
  onCapture: () => void;
}) {
  const { resolvedTheme, setMode } = useTheme();
  const { state } = useStorage();
  const t = useMessages(messages);
  const nav = useMessages(navigationMessages);
  const groupPrefix = useId();
  const hintTimer = useRef<number | null>(null);
  const hintOwner = useRef<HTMLElement | null>(null);
  const [hint, setHint] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);
  const cancelHide = useCallback(() => {
    if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
    hintTimer.current = null;
  }, []);
  const hideHint = useCallback(() => {
    cancelHide();
    setHint(null);
  }, [cancelHide]);
  const leaveHint = () => {
    if (hintOwner.current?.matches(':focus-visible')) return;
    cancelHide();
    hintTimer.current = window.setTimeout(hideHint, 150);
  };
  useEffect(() => {
    if (!collapsed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hideHint();
    };
    window.addEventListener('resize', hideHint);
    window.addEventListener('scroll', hideHint, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelHide();
      window.removeEventListener('resize', hideHint);
      window.removeEventListener('scroll', hideHint, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [collapsed, cancelHide, hideHint]);
  const showHint = (event: SyntheticEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const text = element.getAttribute('aria-label');
    if (!text) return;
    cancelHide();
    hintOwner.current = element;
    const rect = element.getBoundingClientRect();
    setHint({ text, top: rect.top + rect.height / 2, left: rect.right + 12 });
  };
  const hintEvents = collapsed
    ? {
        onMouseEnter: showHint,
        onFocus: showHint,
        onMouseLeave: leaveHint,
        onBlur: hideHint,
      }
    : {};
  const navigate = () => {
    hideHint();
    onNavigate?.();
  };
  const groups = navigationGroups
    .map((group) => ({
      id: group,
      label: nav.groups[group],
      items: destinations.filter((item) => item.group === group),
    }))
    .filter((group) => group.items.length);
  return (
    <nav id={id} aria-label={t.primary} className="sidebar-content">
      <div className="sidebar-brand-row">
        <Link
          className="brand"
          to="/today"
          onClick={navigate}
          aria-label={collapsed ? t.home : undefined}
          title={t.home}
        >
          <OrbitMark size={30} />
          <span className="brand-copy">
            <span className="brand-name">Orbit</span>
            <span className="brand-caption">{t.caption}</span>
          </span>
        </Link>
        {toggle}
      </div>
      <button
        type="button"
        className="capture-trigger"
        aria-label={collapsed ? t.capture : undefined}
        {...hintEvents}
        aria-keyshortcuts="N"
        disabled={state.status !== 'ready'}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          hideHint();
          onCapture();
        }}
      >
        <Plus size={18} aria-hidden="true" />
        <span className="nav-label">{t.capture}</span>
        <kbd aria-hidden="true">N</kbd>
      </button>
      <div className="primary-nav">
        {groups.map((group) => (
          <div
            key={group.id}
            className="nav-group"
            role="group"
            aria-labelledby={`${groupPrefix}-${group.id}`}
          >
            <p id={`${groupPrefix}-${group.id}`} className="nav-group-label">
              {group.label}
            </p>
            {group.items.map(({ id, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className="nav-item"
                aria-label={collapsed ? nav.destinations[id].title : undefined}
                {...hintEvents}
                onClick={navigate}
              >
                <Icon size={20} aria-hidden="true" />
                <span className="nav-label">{nav.destinations[id].title}</span>
                {path === '/inbox' && state.status === 'ready' && (
                  <InboxCount />
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </div>
      <div className="sidebar-footer">
        <NavLink
          to="/settings"
          className="nav-item"
          aria-label={collapsed ? t.settings : undefined}
          {...hintEvents}
          onClick={navigate}
        >
          <SlidersHorizontal size={20} aria-hidden="true" />
          <span className="nav-label">{t.settings}</span>
        </NavLink>
        <div className="sidebar-bottom">
          <span className="device-label">
            <span
              className={`status-dot ${state.status === 'ready' ? 'is-ready' : ''}`}
            />
            {t.onDevice}
          </span>
          <Button
            variant="ghost"
            className="icon-button"
            {...hintEvents}
            aria-label={t.switchTheme(
              resolvedTheme === 'dark' ? 'light' : 'dark',
            )}
            onClick={() => {
              hideHint();
              setMode(resolvedTheme === 'dark' ? 'light' : 'dark');
            }}
          >
            {resolvedTheme === 'dark' ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
      {collapsed &&
        hint &&
        createPortal(
          <span
            className="sidebar-tooltip"
            aria-hidden="true"
            style={{ top: hint.top, left: hint.left }}
            onMouseEnter={cancelHide}
            onMouseLeave={leaveHint}
          >
            {hint.text}
          </span>,
          document.body,
        )}
    </nav>
  );
}
