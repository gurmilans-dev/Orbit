import { NotificationRuntime } from '../../notifications/NotificationRuntime';
import { AppointmentRoute } from '../../features/calendar/AppointmentRoute';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { destinations, navigationMessages } from '../../app/navigation';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { useStorage } from '../../app/providers/storage-context';
import { CaptureDialog } from '../../features/inbox/CaptureDialog';
import { Navigation } from './Navigation';
import { MobileTabBar } from './MobileTabBar';
import { StorageNotice } from './StorageNotice';
import { Button } from '../ui/Button';
import { OrbitMark } from '../ui/OrbitMark';
import { ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';
import { isCaptureShortcut } from './capture-shortcut';
import { SyncStatus } from '../../features/account/SyncStatus';

const messages = defineMessages(
  {
    settings: 'Settings',
    notFound: 'Page not found',
    skip: 'Skip to content',
    sidebar: 'Orbit sidebar',
    navigation: 'Navigation',
    openNavigation: 'Open navigation',
    closeNavigation: 'Close navigation',
    collapseNavigation: 'Collapse navigation',
    expandNavigation: 'Expand navigation',
    layoutUnsaved:
      'Layout changed for this session. Your browser could not save the preference.',
    footer: 'A personal Life OS · stored on this device',
  },
  {
    settings: 'Impostazioni',
    notFound: 'Pagina non trovata',
    skip: 'Vai al contenuto',
    sidebar: 'Barra laterale di Orbit',
    navigation: 'Navigazione',
    openNavigation: 'Apri menu',
    closeNavigation: 'Chiudi navigazione',
    collapseNavigation: 'Comprimi menu',
    expandNavigation: 'Espandi menu',
    layoutUnsaved:
      'Layout modificato per questa sessione. Il browser non ha potuto salvare la preferenza.',
    footer: 'Un Life OS personale · salvato su questo dispositivo',
  },
);

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem('orbit.sidebarCollapsed') === 'true';
  } catch {
    return false;
  }
}

function contentClass(pathname: string): string {
  if (pathname === '/planner') return 'planner-content';
  if (pathname === '/today') return 'today-content';
  return '';
}

export function AppShell() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [capturing, setCapturing] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(readSidebarCollapsed);
  const [layoutUnsaved, setLayoutUnsaved] = useState(false);
  const location = useLocation();
  const { state } = useStorage();
  const t = useMessages(messages);
  const nav = useMessages(navigationMessages).destinations;
  const destination = destinations.find(
    (item) =>
      item.path === location.pathname ||
      ((item.path === '/goals' || item.path === '/projects') &&
        location.pathname.startsWith(`${item.path}/`)),
  );
  const title =
    location.pathname === '/settings'
      ? t.settings
      : destination
        ? nav[destination.id].title
        : t.notFound;

  useEffect(() => {
    document.title = `${title} · Orbit`;
  }, [title]);

  useEffect(() => {
    document
      .querySelector<HTMLHeadingElement>('main h1')
      ?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const ready = state.status === 'ready';
  useEffect(() => {
    if (!ready) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isCaptureShortcut(event)) return;
      event.preventDefault();
      setCapturing(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [ready]);

  const closeNavigation = () => dialogRef.current?.close();
  const openCapture = () => {
    if (ready) setCapturing(true);
  };
  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('orbit.sidebarCollapsed', String(next));
      setLayoutUnsaved(false);
    } catch {
      setLayoutUnsaved(true);
    }
  };
  const toggleLabel = sidebarCollapsed
    ? t.expandNavigation
    : t.collapseNavigation;
  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        {t.skip}
      </a>
      <aside className="desktop-sidebar" aria-label={t.sidebar}>
        <Navigation
          id="desktop-navigation"
          collapsed={sidebarCollapsed}
          onCapture={openCapture}
          toggle={
            <Button
              variant="ghost"
              className="sidebar-toggle"
              aria-label={toggleLabel}
              title={toggleLabel}
              aria-expanded={!sidebarCollapsed}
              aria-controls="desktop-navigation"
              onClick={toggleSidebar}
            >
              {sidebarCollapsed ? (
                <ChevronRight size={18} aria-hidden="true" />
              ) : (
                <ChevronLeft size={18} aria-hidden="true" />
              )}
            </Button>
          }
        />
      </aside>
      <header className="mobile-header">
        <Button
          variant="ghost"
          className="icon-button"
          aria-label={t.openNavigation}
          aria-haspopup="dialog"
          aria-controls="navigation-drawer"
          onClick={() => dialogRef.current?.showModal()}
        >
          <Menu size={22} aria-hidden="true" />
        </Button>
        <div className="mobile-brand">
          <OrbitMark size={26} />
          <span>Orbit</span>
        </div>
      </header>
      <dialog
        id="navigation-drawer"
        ref={dialogRef}
        className="navigation-dialog"
        aria-labelledby="navigation-title"
      >
        <div className="drawer-heading">
          <h2 id="navigation-title" className="sr-only">
            {t.navigation}
          </h2>
          <Button
            variant="ghost"
            className="icon-button"
            aria-label={t.closeNavigation}
            onClick={closeNavigation}
          >
            <X size={22} aria-hidden="true" />
          </Button>
        </div>
        <Navigation
          onNavigate={closeNavigation}
          onCapture={() => {
            closeNavigation();
            openCapture();
          }}
        />
      </dialog>
      <main
        id="main-content"
        className={`main-content ${contentClass(location.pathname)}`}
        data-page={destination?.id ?? 'settings'}
        tabIndex={-1}
      >
        <div className="page-column">
          {layoutUnsaved && (
            <p className="form-feedback" role="status">
              {t.layoutUnsaved}
            </p>
          )}
          <StorageNotice />
          {ready && <NotificationRuntime />}
          <Outlet />
        </div>
        <footer className="content-footer">
          <span>Orbit</span>
          <span>{t.footer}</span>
          <SyncStatus />
        </footer>
      </main>
      <AppointmentRoute />
      <MobileTabBar />
      {capturing && <CaptureDialog onClose={() => setCapturing(false)} />}
    </div>
  );
}
