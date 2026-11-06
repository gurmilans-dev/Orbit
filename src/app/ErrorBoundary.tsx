import { Component, type ReactNode } from 'react';
import { Button } from '../components/ui/Button';
import { defineMessages, pick } from '../i18n/active';

const messages = defineMessages(
  {
    title: 'Orbit couldn’t open this page',
    body: 'Reload to try again. Your local data has not been cleared.',
    reload: 'Reload Orbit',
  },
  {
    title: 'Orbit non è riuscito ad aprire questa pagina',
    body: 'Ricarica per riprovare. I tuoi dati locali non sono stati cancellati.',
    reload: 'Ricarica Orbit',
  },
);

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      const t = pick(messages);
      return (
        <main className="fatal-error">
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <Button onClick={() => window.location.reload()}>{t.reload}</Button>
        </main>
      );
    }
    return this.props.children;
  }
}
