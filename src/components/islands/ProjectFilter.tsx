import { useEffect, useState } from 'react';

export type ProjectCategory = 'ai-agent' | 'ai-app' | 'fullstack' | 'open-source';

export interface FilterableProject {
  title: string;
  summary: string;
  href: string;
  category: ProjectCategory;
  stack: string[];
}

interface Props {
  items: FilterableProject[];
  labels: {
    all: string;
    'ai-agent': string;
    'ai-app': string;
    fullstack: string;
    'open-source': string;
    empty: string;
  };
}

const CATEGORIES: Array<'all' | ProjectCategory> = [
  'all',
  'ai-agent',
  'ai-app',
  'fullstack',
  'open-source',
];

export default function ProjectFilter({ items, labels }: Props) {
  const [selected, setSelected] = useState<'all' | ProjectCategory>('all');

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('category');
    if (param && CATEGORIES.includes(param as 'all' | ProjectCategory)) {
      setSelected(param as 'all' | ProjectCategory);
    }
  }, []);

  function selectCategory(cat: 'all' | ProjectCategory) {
    setSelected(cat);
    const url = new URL(window.location.href);
    if (cat === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', cat);
    }
    window.history.replaceState({}, '', url);
  }

  const visible =
    selected === 'all' ? items : items.filter((item) => item.category === selected);

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Project categories">
        {CATEGORIES.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectCategory(cat)}
              className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                active
                  ? 'border-ink bg-ink text-bg'
                  : 'border-line bg-surface text-ink-secondary hover:border-ink-muted hover:text-ink'
              }`}
            >
              {labels[cat]}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-sm text-ink-muted">{labels.empty}</p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map((project) => (
            <a
              key={project.href}
              href={project.href}
              className="group block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-ink-muted/60"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-medium tracking-tight text-ink transition-colors group-hover:text-accent">
                  {project.title}
                </h2>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                  {labels[project.category]}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {project.summary}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.stack.slice(0, 5).map((tech) => (
                  <span
                    key={tech}
                    className="rounded bg-bg px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
