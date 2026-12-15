const CJK_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g;
const LATIN_WORD_REGEX = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

export function estimateReadingTime(rawMdx: string): {
  minutes: number;
  words: number;
} {
  const cleaned = rawMdx
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_~-]/g, ' ');

  const cjkCount = (cleaned.match(CJK_REGEX) ?? []).length;
  const latinCount = (cleaned.replace(CJK_REGEX, ' ').match(LATIN_WORD_REGEX) ?? []).length;

  const minutes = Math.max(1, Math.round(latinCount / 220 + cjkCount / 320));
  return {
    minutes,
    words: latinCount + cjkCount,
  };
}
