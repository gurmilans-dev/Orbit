import { Link } from 'react-router';
import { inboxExcerpt } from './inbox-rules';
import { useInboxSummary } from './use-inbox-summary';
import { useMessages } from '../../i18n/language-context';
import { inboxMessages } from './inbox-messages';

/** Today's quiet reminder of captured thoughts that still need a decision. */
export function InboxGlance() {
  const result = useInboxSummary();
  const t = useMessages(inboxMessages);
  if (result.status !== 'ready' || result.data.count === 0) return null;
  const { count, latest } = result.data;
  return (
    <section className="inbox-glance" aria-labelledby="inbox-glance-heading">
      <h2 id="inbox-glance-heading">{t.title}</h2>
      <p>
        <span className="inbox-glance-count">{count}</span>{' '}
        <span className="field-help">{t.glanceWaiting(count)}</span>
      </p>
      <ul>
        {latest.map((item) => (
          <li key={item.id}>{inboxExcerpt(item.content)}</li>
        ))}
      </ul>
      <Link className="button button-primary" to="/inbox">
        {t.sort}
      </Link>
    </section>
  );
}
