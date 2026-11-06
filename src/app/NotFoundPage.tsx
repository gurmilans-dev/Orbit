import { Link } from 'react-router';
import { PageHeader } from '../components/ui/PageHeader';
import { commonMessages } from '../i18n/common';
import { defineMessages } from '../i18n/active';
import { useMessages } from '../i18n/language-context';

const messages = defineMessages(
  {
    notFound: 'Page not found',
    notFoundDescription: 'This page isn’t part of your Orbit.',
  },
  {
    notFound: 'Pagina non trovata',
    notFoundDescription: 'Questa pagina non fa parte del tuo Orbit.',
  },
);

export function NotFoundPage() {
  const t = useMessages(messages);
  const common = useMessages(commonMessages);
  return (
    <>
      <PageHeader title={t.notFound} description={t.notFoundDescription} />
      <Link className="button button-secondary" to="/today">
        {common.backToToday}
      </Link>
    </>
  );
}
