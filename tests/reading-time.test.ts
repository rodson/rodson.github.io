import { describe, it, expect } from 'vitest';
import { estimateReadingTime } from '../src/lib/reading-time';

describe('estimateReadingTime', () => {
  it('returns at least 1 minute for short content', () => {
    expect(estimateReadingTime('Hello world').minutes).toBe(1);
  });

  it('counts English words ignoring markdown syntax and code fences', () => {
    const englishText = Array(440).fill('agent').join(' ');
    const codeFence = '```ts\n' + Array(200).fill('const x = 1;').join('\n') + '\n```';
    const result = estimateReadingTime(`# Title\n\n${englishText}\n\n${codeFence}`);
    expect(result.minutes).toBe(2);
  });

  it('counts CJK characters accurately for Chinese prose', () => {
    const chineseText = '人工智能代理系统架构设计实践'.repeat(60); // 840 chars
    const result = estimateReadingTime(chineseText);
    expect(result.minutes).toBe(3);
  });
});
