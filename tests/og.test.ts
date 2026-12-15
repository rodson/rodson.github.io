import { describe, it, expect } from 'vitest';
import { renderOgPng } from '../src/lib/og';

describe('renderOgPng', () => {
  it('generates a valid PNG buffer for English titles', async () => {
    const png = await renderOgPng({
      title: 'Building Reliable AI Agent Loops',
      subtitle: 'Deterministic state machines and trace replay in TypeScript.',
      badge: 'AI Agent',
      locale: 'en',
    });
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(png.byteLength).toBeGreaterThan(5_000);
  });

  it('generates a valid PNG buffer for Chinese titles without error', async () => {
    const png = await renderOgPng({
      title: '构建可靠的 AI Agent 执行循环',
      subtitle: '从确定性状态机到全链路评测回放的工程实践。',
      badge: 'AI Agent',
      locale: 'zh',
    });
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(png.byteLength).toBeGreaterThan(5_000);
  }, 15_000);
});
