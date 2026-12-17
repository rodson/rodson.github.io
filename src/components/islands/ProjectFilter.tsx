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
      <div className="flex flex-wrap gap-x-6 gap-y-2" role="tablist" aria-label="Project categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selected === cat}
            onClick={() => selectCategory(cat)}
            className="tab-underline"
          >
            {labels[cat]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-sm text-ink-muted">{labels.empty}</p>
      ) : (
        <div className="mt-8">
          {visible.map((project, i) => (
            <a key={project.href} href={project.href} className="editorial-row group">
              <span className="w-8 shrink-0 font-mono text-xs text-ink-muted" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1.0625rem] font-medium tracking-tight text-ink transition-colors group-hover:text-accent">
                  {project.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">
                  {project.summary}
                </span>
              </span>
              <span className="hidden shrink-0 font-mono text-xs text-ink-muted sm:block">
                {labels[project.category]}
              </span>
              <span className="editorial-row__arrow shrink-0 text-sm text-accent" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
