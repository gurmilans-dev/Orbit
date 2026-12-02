import { Search, X } from 'lucide-react';
import { useRef } from 'react';
import { defineMessages } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';

const messages = defineMessages(
  {
    search: 'Search this collection',
    clear: 'Clear search',
    none: 'No matches. Try a different search.',
  },
  {
    search: 'Cerca in questa raccolta',
    clear: 'Cancella ricerca',
    none: 'Nessun risultato. Prova una ricerca diversa.',
  },
);

export function CollectionSearch({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const t = useMessages(messages);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="collection-search">
      <Search size={17} aria-hidden="true" />
      <input
        ref={input}
        className="collection-search-input"
        type="search"
        aria-label={label ?? t.search}
        placeholder={label ?? t.search}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label={t.clear}
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function SearchEmpty() {
  const t = useMessages(messages);
  return (
    <p className="compact-empty" role="status">
      {t.none}
    </p>
  );
}
