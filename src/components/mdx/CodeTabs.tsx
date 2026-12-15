import { useState } from 'react';

export interface CodeTab {
  label: string;
  language?: string;
  code: string;
}

interface Props {
  tabs: CodeTab[];
}

export default function CodeTabs({ tabs }: Props) {
  const [active, setActive] = useState(0);
  const current = tabs[active];
  if (!current) return null;

  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex border-b border-line bg-bg/60 px-2 pt-1.5" role="tablist">
        {tabs.map((tab, idx) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={idx === active}
            onClick={() => setActive(idx)}
            className={`border-b-2 px-3 py-1.5 font-mono text-xs transition-colors ${
              idx === active
                ? 'border-accent text-ink'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink">
        <code data-language={current.language}>{current.code}</code>
      </pre>
    </div>
  );
}
