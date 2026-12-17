import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { compile } from 'tailwindcss';
import { ui } from '../src/i18n/ui';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

const hasClass = (source: string, name: string) =>
  new RegExp(`(?:class|className)=[^\\n]*\\b${name}\\b`).test(source);

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'content' ? [] : walk(path);
    return /\.(astro|tsx|ts|css)$/.test(entry.name) ? [path] : [];
  });
}

async function compiledCss(candidates: string[] = []): Promise<string> {
  const root = process.cwd();
  const loadStylesheet = async (id: string, base: string) => {
    const path = id.startsWith('.')
      ? resolve(base, id)
      : id === 'tailwindcss'
        ? resolve(root, 'node_modules/tailwindcss/index.css')
        : resolve(root, 'node_modules', id);
    const file = path.endsWith('.css') ? path : `${path}.css`;
    return { path: file, base: dirname(file), content: readFileSync(file, 'utf8') };
  };
  const compiler = await compile(read('src/styles/global.css'), { base: root, loadStylesheet });
  return compiler.build(candidates);
}

function parseVars(source: string, selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = source.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  const vars: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[name] = value.trim();
  }
  return vars;
}

function luminance(hex: string): number {
  const channels = hex.slice(1).match(/../g)!.map((pair) => {
    const c = parseInt(pair, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('quiet editorial visual system', () => {
  it('pins the light and dark palettes to AA-compliant values', () => {
    const css = read('src/styles/global.css');
    const light = parseVars(css, ':root');
    const dark = parseVars(css, ':root.dark');

    expect(light['--accent']).toBe('#A6482F');
    expect(light['--text-muted']).toBe('#6E6B63');
    expect(dark['--accent']).toBe('#D98A6A');
    expect(dark['--text-muted']).toBe('#8B887E');

    const pairs = [light, dark].flatMap((theme) =>
      ['--text-muted', '--accent', '--text-secondary', '--text'].flatMap((fg) =>
        ['--bg', '--surface'].map((bg) => contrast(theme[fg], theme[bg]))
      )
    );
    expect(Math.min(...pairs)).toBeGreaterThanOrEqual(4.5);
  });

  it('defines the shared editorial utilities, display font, and CJK/motion guards', () => {
    const css = read('src/styles/global.css');
    for (const cls of [
      '.shell', '.grid-12', '.rail-3', '.content-9', '.prose-8', '.toc-3',
      '.mono-label', '.display', '.editorial-row', '.editorial-row__arrow',
      '.link-underline', '.section-rule', '.tab-underline', '.signoff',
    ]) {
      expect(css).toContain(cls);
    }
    expect(css).toContain('--font-display');
    expect(css).toMatch(/:lang\(zh\)[^}]*text-transform:\s*none/);
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion');
  });

  it('adds the editorial UI strings to both locales', () => {
    for (const key of ['hero.overline', 'section.index', 'footer.signoff', 'footer.getInTouch']) {
      expect((ui.en as Record<string, string>)[key]).toBeTruthy();
      expect((ui.zh as Record<string, string>)[key]).toBeTruthy();
    }
  });

  it('uses one universal shell and keeps zero-FOUC theme handling', () => {
    expect(read('src/layouts/BaseLayout.astro')).toContain('astro:after-swap');
    expect(read('src/layouts/BaseLayout.astro')).toContain('ClientRouter');
    for (const file of [
      'src/layouts/BaseLayout.astro',
      'src/components/astro/Header.astro',
      'src/components/astro/Footer.astro',
      'src/components/views/HomeView.astro',
      'src/components/views/ProjectsIndexView.astro',
      'src/layouts/ProseLayout.astro',
    ]) {
      expect(read(file)).not.toContain('wide');
    }
    const footer = read('src/components/astro/Footer.astro');
    expect(footer).toMatch(/class="[^"]*\bshell\b/);
    expect(footer).toContain("t('footer.signoff')");
    expect(footer).toContain("t('footer.getInTouch')");
    expect(read('src/pages/404.astro')).not.toContain('rounded-lg bg-ink');
  });

  it('rebuilds home and row components in the editorial idiom', () => {
    const home = read('src/components/views/HomeView.astro');
    for (const cls of ['display', 'mono-label', 'section-rule', 'rail-3', 'content-9']) {
      expect(hasClass(home, cls)).toBe(true);
    }
    expect(home).toContain("t('hero.overline')");
    expect(home).toContain("t('section.index')");

    const projectCard = read('src/components/astro/ProjectCard.astro');
    const postRow = read('src/components/astro/PostRow.astro');
    for (const source of [home, projectCard, postRow]) {
      expect(source).not.toContain('rounded');
      expect(source).not.toContain('bg-accent');
      expect(source).not.toContain('text-bg');
    }
    expect(hasClass(projectCard, 'editorial-row')).toBe(true);
    expect(hasClass(postRow, 'editorial-row')).toBe(true);
    expect(ui.en['hero.bio'].length).toBeLessThan(160);
    expect(ui.zh['hero.bio'].length).toBeLessThan(100);
  });

  it('aligns index views and the project filter with editorial rows', () => {
    const filter = read('src/components/islands/ProjectFilter.tsx');
    expect(hasClass(filter, 'tab-underline')).toBe(true);
    expect(hasClass(filter, 'editorial-row')).toBe(true);
    for (const marker of ['history.replaceState', 'role="tab"', 'aria-selected']) {
      expect(filter).toContain(marker);
    }
    expect(filter).not.toContain('rounded-full');
    expect(filter).not.toContain('rounded-xl');

    const projectsIndex = read('src/components/views/ProjectsIndexView.astro');
    const blogIndex = read('src/components/views/BlogIndexView.astro');
    for (const source of [projectsIndex, blogIndex]) {
      expect(hasClass(source, 'mono-label')).toBe(true);
      expect(hasClass(source, 'display')).toBe(true);
      expect(hasClass(source, 'section-rule')).toBe(true);
    }
    expect(blogIndex).toContain('groupPostsByYear');
  });

  it('rebuilds prose pages on the editorial grid', () => {
    const layout = read('src/layouts/ProseLayout.astro');
    expect(hasClass(layout, 'grid-12')).toBe(true);
    expect(hasClass(layout, 'prose-8')).toBe(true);
    for (const marker of ['bindCodeCopyButtons', 'astro:page-load']) {
      expect(layout).toContain(marker);
    }
    for (const banned of ['rounded-lg', 'xl:grid-cols-[', 'backdrop-blur']) {
      expect(layout).not.toContain(banned);
    }

    const toc = read('src/components/astro/TableOfContents.astro');
    expect(hasClass(toc, 'toc-3')).toBe(true);
    for (const marker of ['aria-label', 'xl:block', 'sticky']) {
      expect(toc).toContain(marker);
    }

    const callout = read('src/components/astro/Callout.astro');
    for (const banned of ['bg-accent', 'bg-amber', 'rounded-lg']) {
      expect(callout).not.toContain(banned);
    }
    expect(callout).toContain('--border');

    for (const file of [
      'src/components/views/ProjectDetailView.astro',
      'src/components/views/BlogPostView.astro',
    ]) {
      const source = read(file);
      for (const banned of ['rounded-full', 'rounded-xl', 'text-bg', 'bg-accent']) {
        expect(source).not.toContain(banned);
      }
      expect(hasClass(source, 'display')).toBe(true);
    }
  });

  it('restyles about as editorial definition lists', () => {
    const about = read('src/components/views/AboutView.astro');
    for (const cls of ['grid-12', 'rail-3', 'section-rule', 'display']) {
      expect(hasClass(about, cls)).toBe(true);
    }
    for (const marker of ['bioParagraphs', 'timeline', 'stackGroups']) {
      expect(about).toContain(marker);
    }
    for (const banned of ['rounded-xl', 'rounded-lg', 'text-accent']) {
      expect(about).not.toContain(banned);
    }
  });

  it('brings islands and MDX components into the editorial palette', () => {
    const palette = read('src/components/islands/CommandPalette.tsx');
    for (const marker of [
      'role="dialog"', 'aria-modal', 'data-open-command-palette', "e.key === 'Escape'", 'ArrowDown',
    ]) {
      expect(palette).toContain(marker);
    }
    for (const banned of ['backdrop-blur', 'rounded-xl']) {
      expect(palette).not.toContain(banned);
    }

    const codeTabs = read('src/components/mdx/CodeTabs.tsx');
    const agentFlow = read('src/components/mdx/AgentFlow.tsx');
    for (const source of [codeTabs, agentFlow]) {
      for (const banned of ['border-accent', 'bg-accent', 'rounded-xl']) {
        expect(source).not.toContain(banned);
      }
    }
    expect(codeTabs).toContain('role="tab"');
  });

  it('restyles build-time OG cards for the editorial palette', () => {
    const og = read('src/lib/og.ts');
    for (const color of ['#F7F5F0', '#191917', '#A6482F']) {
      expect(og).toContain(color);
    }
    for (const banned of ['#0A0A0B', '#60A5FA', "borderRadius: '9999px'"]) {
      expect(og).not.toContain(banned);
    }
  });

  it('leaves no old-template vocabulary in src', () => {
    const banned = ['#2563EB', '#60A5FA', '#0A0A0B', 'rounded-full', 'backdrop-blur', 'bg-ink'];
    const offenders: string[] = [];
    for (const file of walk(resolve(process.cwd(), 'src'))) {
      const source = readFileSync(file, 'utf8');
      for (const needle of banned) {
        if (source.includes(needle)) offenders.push(`${relative(process.cwd(), file)}: ${needle}`);
      }
    }
    expect(offenders).toEqual([]);
    expect(Object.keys(ui.zh).sort()).toEqual(Object.keys(ui.en).sort());
  });

  it('keeps editorial labels clear of Tailwind utility collisions in compiled CSS', async () => {
    const compiled = await compiledCss(['overline', 'mono-label']);
    expect(compiled).toMatch(/\.mono-label\s*\{[^}]*text-transform:\s*uppercase/);
    expect(compiled).not.toMatch(/\.mono-label\s*\{[^}]*text-decoration-line/);
    for (const file of walk(resolve(process.cwd(), 'src'))) {
      expect(readFileSync(file, 'utf8')).not.toMatch(
        /(?:class|className)=["'][^"']*\boverline\b/
      );
    }
  });

  it('provides a metric-adjusted display font fallback to avoid hero CLS', () => {
    const css = read('src/styles/global.css');
    expect(css).toContain('Instrument Serif Fallback');
    expect(css).toMatch(/@font-face\s*\{[^}]*size-adjust:\s*\d+(\.\d+)?%/);
    expect(css).toMatch(/--font-display:[^;]*Instrument Serif Fallback/);
  });

  it('suppresses view-transition fades under reduced motion', async () => {
    const compiled = await compiledCss();
    const block = compiled.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain('::view-transition-old(*)');
    expect(block).toContain('::view-transition-new(*)');
    expect(block).toMatch(/animation:\s*none\s*!important/);
  });

  it('gives every view exactly one display-styled h1', () => {
    for (const file of [
      'src/components/views/HomeView.astro',
      'src/components/views/ProjectsIndexView.astro',
      'src/components/views/BlogIndexView.astro',
      'src/components/views/AboutView.astro',
    ]) {
      const source = read(file);
      const headings = source.match(/<h1[^>]*>/g) ?? [];
      expect(headings).toHaveLength(1);
      expect(hasClass(headings[0] ?? '', 'display')).toBe(true);
    }
  });

  it('retunes the print palette for dark mode', () => {
    const css = read('src/styles/global.css');
    const block = css.match(/@media print\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(block).toContain(':root.dark');
    expect(block).toMatch(/--text:\s*#000000/);
    expect(block).toMatch(/--bg:\s*#ffffff/);
  });

  it('uses a JS-free dot matrix instead of contour lines', async () => {
    const layout = read('src/layouts/BaseLayout.astro');
    expect(layout).toContain('id="ambient-bg"');
    expect(layout).toContain('transition:persist="ambient-bg"');
    expect(layout).toContain('aria-hidden="true"');
    expect(layout).not.toContain('ambient-canvas');
    expect(layout).not.toContain('initAmbient');
    for (const file of walk(resolve(process.cwd(), 'src'))) {
      const source = readFileSync(file, 'utf8');
      expect(source).not.toContain('ambient-canvas');
      expect(source).not.toContain('initAmbient');
    }
    const css = await compiledCss();
    expect(css).toMatch(/\.ambient-bg\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.ambient-bg\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.ambient-bg::before\s*\{[^}]*radial-gradient/);
    expect(css).toMatch(/background-size:\s*22px\s+22px/);
    expect(css).toMatch(/mask-image:\s*radial-gradient/);
    expect(css).toContain('--ambient-dot');
    expect(css).not.toContain('--ambient-bloom');
    expect(css).toMatch(/@keyframes ambient-drift/);
    expect(css).toMatch(/\.ambient-bg::after\s*\{[^}]*feTurbulence/);
    expect(css).toMatch(/@media print\s*\{[\s\S]*?\.ambient-bg\s*\{[^}]*display:\s*none/);
    expect(css).toMatch(/header,\s*main,\s*footer\s*\{[^}]*z-index:\s*1/);
    for (const opacity of css.match(/--ambient-grain:\s*([\d.]+)/g) ?? []) {
      expect(Number(opacity.split(':')[1].trim())).toBeLessThanOrEqual(0.04);
    }
  });
  it('disables the dot-matrix animation under reduced motion and tunes dark mode', async () => {
    const css = await compiledCss();
    const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(reduced).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*none/);
    expect(css).toMatch(/:root\.dark\s*\{[^}]*--ambient-dot/);
    expect(css).toMatch(/::view-transition-old\(\*\)/);
  });
  it('has no stale ambient test tracked in git', () => {
    const tracked = execFileSync('git', ['ls-tree', '--name-only', 'HEAD', 'tests/'], { encoding: 'utf8' });
    expect(tracked).not.toContain('ambient.test.ts');
  });

  it('pins the dot matrix tokens, grid and mask in compiled CSS', async () => {
    const css = await compiledCss();
    expect(css).toContain('--ambient-dot');
    expect(css).not.toContain('--ambient-bloom');
    expect(css).toMatch(/background-size:\s*22px\s+22px/);
    expect(css).toMatch(/mask-image:\s*radial-gradient/);
    expect(css).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*60s|animation:\s*ambient-drift/);
    expect(css).not.toMatch(/radial-gradient\([^)]*var\(--accent\)/);
    expect(css).toMatch(/:root\.dark\s*\{[^}]*--ambient-dot/);
  });
  it('keeps dot-matrix guards for reduced motion, print and dark mode', async () => {
    const css = await compiledCss();
    const reduced = css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(reduced).toMatch(/\.ambient-bg::before\s*\{[^}]*animation:\s*none/);
    expect(css).toMatch(/@media print\s*\{[\s\S]*?\.ambient-bg\s*\{[^}]*display:\s*none/);
    expect(css).toMatch(/--ambient-dot:\s*rgba\(239,236,228/);
    expect(css).toMatch(/::view-transition-old\(\*\)/);
  });
  it('pins the calibrated dot contrast, radius and fade', async () => {
    const css = await compiledCss();
    expect(css).toContain('--ambient-dot: rgba(25,25,23,0.11)');
    expect(css).toContain('--ambient-dot: rgba(239,236,228,0.14)');
    expect(css).toMatch(/radial-gradient\(circle, var\(--ambient-dot\) 1\.2px, transparent 1\.6px\)/);
    expect(css).toMatch(/background-size:\s*22px\s+22px/);
    expect(css).toMatch(/mask-image:\s*radial-gradient\([^)]*transparent 95%\)/);
  });
});
