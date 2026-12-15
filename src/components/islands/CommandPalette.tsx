import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, Moon, Languages, Mail, ArrowRight, X } from 'lucide-react';
import type { Locale } from '@/i18n/ui';
import type { SearchItem } from '@/lib/search';

export interface CommandPaletteLabels {
  placeholder: string;
  empty: string;
  loading: string;
  error: string;
  retry: string;
  projectsGroup: string;
  postsGroup: string;
  actionsGroup: string;
  actionTheme: string;
  actionLang: string;
  actionCopyEmail: string;
  actionCopied: string;
}

interface Props {
  locale: Locale;
  alternateHref: string;
  email: string;
  labels: CommandPaletteLabels;
}

interface Entry {
  id: string;
  group: 'project' | 'post' | 'action';
  title: string;
  subtitle?: string;
  onSelect: () => void;
}

export default function CommandPalette({
  locale,
  alternateHref,
  email,
  labels,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  function clearCopyTimer() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }

  async function loadIndex() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/search-index.${locale}.json`);
      if (!res.ok) throw new Error('index fetch failed');
      const data = (await res.json()) as SearchItem[];
      setItems(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    function onTriggerClick(e: Event) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-open-command-palette]')) {
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onTriggerClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onTriggerClick);
      clearCopyTimer();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      clearCopyTimer();
      setCopied(false);
      setQuery('');
      setActiveIndex(0);
      return;
    }
    if (items === null && !loading) {
      void loadIndex();
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const entries = useMemo<Entry[]>(() => {
    const q = query.trim().toLowerCase();

    const filteredContent: Entry[] = (items ?? [])
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .map((item) => ({
        id: `${item.type}:${item.href}`,
        group: item.type,
        title: item.title,
        subtitle: item.summary,
        onSelect: () => {
          setOpen(false);
          window.location.href = item.href;
        },
      }));

    const allActions: Entry[] = [
      {
        id: 'action:theme',
        group: 'action',
        title: labels.actionTheme,
        onSelect: () => {
          const isDark = document.documentElement.classList.toggle('dark');
          try {
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
          } catch {}
          setOpen(false);
        },
      },
      {
        id: 'action:lang',
        group: 'action',
        title: labels.actionLang,
        onSelect: () => {
          setOpen(false);
          window.location.href = alternateHref;
        },
      },
      {
        id: 'action:email',
        group: 'action',
        title: copied ? labels.actionCopied : labels.actionCopyEmail,
        subtitle: email,
        onSelect: () => {
          void (async () => {
            if (!navigator.clipboard?.writeText) return;
            try {
              await navigator.clipboard.writeText(email);
              clearCopyTimer();
              setCopied(true);
              copyTimerRef.current = window.setTimeout(() => {
                copyTimerRef.current = null;
                setCopied(false);
                setOpen(false);
              }, 700);
            } catch {}
          })();
        },
      },
    ];
    const actions = allActions.filter((a) => !q || a.title.toLowerCase().includes(q));

    return [...filteredContent, ...actions];
  }, [items, query, labels, alternateHref, email, copied]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  function onInputKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(0, entries.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex].onSelect();
    }
  }

  const groupMeta: Array<{ key: Entry['group']; label: string }> = [
    { key: 'project', label: labels.projectsGroup },
    { key: 'post', label: labels.postsGroup },
    { key: 'action', label: labels.actionsGroup },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.placeholder}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder={labels.placeholder}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="rounded p-1 text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {loading && (
            <p className="px-3 py-6 text-center text-xs text-ink-muted">{labels.loading}</p>
          )}
          {error && (
            <div className="flex flex-col items-center gap-2 px-3 py-6 text-center text-xs text-ink-muted">
              <p>{labels.error}</p>
              <button
                type="button"
                onClick={() => void loadIndex()}
                className="rounded border border-line px-2.5 py-1 text-ink hover:border-ink-muted"
              >
                {labels.retry}
              </button>
            </div>
          )}
          {!loading && !error && entries.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-ink-muted">{labels.empty}</p>
          )}

          {!loading &&
            groupMeta.map(({ key, label }) => {
              const groupItems = entries.filter((e) => e.group === key);
              if (groupItems.length === 0) return null;
              return (
                <div key={key} className="mb-2 last:mb-0">
                  <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {label}
                  </p>
                  {groupItems.map((entry) => {
                    const idx = entries.indexOf(entry);
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={entry.onSelect}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          active ? 'bg-bg text-ink' : 'text-ink-secondary hover:bg-bg/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{entry.title}</p>
                          {entry.subtitle && (
                            <p className="truncate text-xs text-ink-muted">{entry.subtitle}</p>
                          )}
                        </div>
                        {entry.id === 'action:theme' ? (
                          <Moon className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : entry.id === 'action:lang' ? (
                          <Languages className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : entry.id === 'action:email' ? (
                          <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
