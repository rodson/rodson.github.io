import { describe, it, expect } from 'vitest';
import { buildSearchIndex } from '../src/lib/search';

describe('buildSearchIndex', () => {
  it('produces localized URLs and unified items for projects and posts', () => {
    const items = buildSearchIndex({
      locale: 'zh',
      projects: [
        {
          slug: 'agent-mesh',
          title: 'AgentMesh 编排引擎',
          summary: '多 Agent 任务编排与工具调用追踪框架',
          tags: ['ai-agent', 'TypeScript'],
          locale: 'zh',
        },
      ],
      posts: [
        {
          slug: 'reliable-agent-loops',
          title: '构建可靠的 AI Agent 循环',
          description: '从状态机到评测闭环',
          tags: ['AI Agent', 'Architecture'],
          locale: 'zh',
        },
      ],
    });

    expect(items).toEqual([
      {
        type: 'project',
        title: 'AgentMesh 编排引擎',
        summary: '多 Agent 任务编排与工具调用追踪框架',
        href: '/zh/projects/agent-mesh/',
        tags: ['ai-agent', 'TypeScript'],
        locale: 'zh',
      },
      {
        type: 'post',
        title: '构建可靠的 AI Agent 循环',
        summary: '从状态机到评测闭环',
        href: '/zh/blog/reliable-agent-loops/',
        tags: ['AI Agent', 'Architecture'],
        locale: 'zh',
      },
    ]);
  });
});
