import { useState } from 'react';
import { ChevronRight } from 'lucide-react';

export interface AgentFlowStep {
  id: string;
  phase: string;
  label: string;
  latencyMs?: number;
  input: string;
  output: string;
}

interface Props {
  title?: string;
  steps: AgentFlowStep[];
  inputLabel?: string;
  outputLabel?: string;
}

export default function AgentFlow({
  title = 'Agent Execution Trace',
  steps,
  inputLabel = 'Input',
  outputLabel = 'Output',
}: Props) {
  const [activeId, setActiveId] = useState(steps[0]?.id ?? '');
  const current = steps.find((s) => s.id === activeId) ?? steps[0];

  if (!current) return null;

  return (
    <div className="not-prose my-7 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="font-mono text-xs font-medium text-ink">{title}</span>
        {current.latencyMs !== undefined && (
          <span className="font-mono text-[11px] text-ink-muted">{current.latencyMs}ms</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-bg/60 px-3.5 py-3">
        {steps.map((step, idx) => {
          const active = step.id === current.id;
          return (
            <div key={step.id} className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => setActiveId(step.id)}
                className={`rounded-md border px-2.5 py-1 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/10 text-ink'
                    : 'border-line bg-surface text-ink-secondary hover:border-ink-muted hover:text-ink'
                }`}
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  {step.phase}
                </span>
                <span className="block text-xs font-medium">{step.label}</span>
              </button>
              {idx < steps.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">{inputLabel}</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md bg-bg p-3 font-mono text-xs leading-relaxed text-ink-secondary">
            {current.input}
          </pre>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">{outputLabel}</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md bg-bg p-3 font-mono text-xs leading-relaxed text-ink">
            {current.output}
          </pre>
        </div>
      </div>
    </div>
  );
}
