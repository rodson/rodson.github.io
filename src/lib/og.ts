import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import type { Locale } from '../i18n/ui';
import { SITE } from '../i18n/ui';

interface FontEntry {
  name: string;
  data: Buffer;
  weight: 400 | 500 | 600;
  style: 'normal';
}

export type OgImageOptions = {
  title: string;
  subtitle: string;
  badge?: string;
  locale: Locale;
};

const CJK_RE = /[\u3000-\u9fff\uff00-\uffef]/;

let cachedLatinFonts: FontEntry[] | null = null;
let cachedCjkFonts: FontEntry[] | null = null;

function loadFirstExisting(paths: string[]): Buffer | null {
  for (const p of paths) {
    if (existsSync(p)) return readFileSync(p);
  }
  return null;
}

function getFonts(includeCjk: boolean): FontEntry[] {
  if (!cachedLatinFonts) {
    const geist400 = loadFirstExisting([
      resolve(
        process.cwd(),
        'node_modules/@fontsource/geist-sans/files/geist-sans-latin-400-normal.woff'
      ),
    ]);
    const geist600 = loadFirstExisting([
      resolve(
        process.cwd(),
        'node_modules/@fontsource/geist-sans/files/geist-sans-latin-600-normal.woff'
      ),
    ]);

    const latin: FontEntry[] = [];
    if (geist400) latin.push({ name: 'Geist Sans', data: geist400, weight: 400, style: 'normal' });
    if (geist600) latin.push({ name: 'Geist Sans', data: geist600, weight: 600, style: 'normal' });
    cachedLatinFonts = latin;
  }

  if (!includeCjk) {
    if (cachedLatinFonts.length === 0) {
      throw new Error('No build-time OG fonts found in node_modules');
    }
    return cachedLatinFonts;
  }

  if (!cachedCjkFonts) {
    const notoSc = loadFirstExisting([
      resolve(
        process.cwd(),
        'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-500-normal.woff'
      ),
      resolve(
        process.cwd(),
        'node_modules/@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff'
      ),
    ]);

    if (!notoSc) {
      throw new Error('Noto Sans SC WOFF font not found in node_modules/@fontsource/noto-sans-sc');
    }

    const cjk: FontEntry[] = [
      ...cachedLatinFonts,
      { name: 'Noto Sans SC', data: notoSc, weight: 500, style: 'normal' },
    ];
    cachedCjkFonts = cjk;
  }

  if (cachedCjkFonts.length === 0) {
    throw new Error('No build-time OG fonts found in node_modules');
  }

  return cachedCjkFonts;
}

export async function renderOgPng(opts: OgImageOptions): Promise<Buffer> {
  const includeCjk =
    opts.locale === 'zh' ||
    CJK_RE.test(`${opts.title}${opts.subtitle}${opts.badge ?? ''}`);

  const element = {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        backgroundColor: '#0A0A0B',
        color: '#F4F4F5',
        fontFamily: includeCjk ? 'Geist Sans, Noto Sans SC' : 'Geist Sans',
        border: '1px solid #27272A',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    fontSize: '24px',
                    fontWeight: 600,
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '12px',
                          height: '12px',
                          borderRadius: '9999px',
                          backgroundColor: '#60A5FA',
                        },
                      },
                    },
                    SITE.name,
                  ],
                },
              },
              opts.badge
                ? {
                    type: 'div',
                    props: {
                      style: {
                        border: '1px solid #27272A',
                        borderRadius: '9999px',
                        padding: '6px 18px',
                        fontSize: '18px',
                        color: '#A1A1AA',
                      },
                      children: opts.badge,
                    },
                  }
                : null,
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: opts.locale === 'zh' ? '50px' : '54px',
                    fontWeight: 600,
                    lineHeight: 1.2,
                    letterSpacing: '-0.02em',
                  },
                  children: opts.title,
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '24px',
                    color: '#A1A1AA',
                    lineHeight: 1.45,
                  },
                  children: opts.subtitle,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #27272A',
              paddingTop: '24px',
              fontSize: '20px',
              color: '#71717A',
            },
            children: [
              {
                type: 'div',
                props: { children: new URL(SITE.url).host },
              },
              {
                type: 'div',
                props: {
                  children:
                    opts.locale === 'zh'
                      ? 'Web 全栈开发 · AI Agent 工程'
                      : 'Full-Stack Web · AI Agent Engineering',
                },
              },
            ],
          },
        },
      ],
    },
  };

  const svg = await satori(element as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: getFonts(includeCjk),
  });

  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } });
  return Buffer.from(resvg.render().asPng());
}
