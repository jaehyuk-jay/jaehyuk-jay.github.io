/** 날짜는 빌드 환경 시간대와 무관하게 UTC 기준으로 고정 포맷합니다. */
const pad = (n: number) => String(n).padStart(2, '0');

export function isoDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** 2026.12.22 */
export function formatDotDate(date: Date): string {
  return `${date.getUTCFullYear()}.${pad(date.getUTCMonth() + 1)}.${pad(date.getUTCDate())}`;
}

/** 2026년 12월 22일 */
export function formatKoreanDate(date: Date): string {
  return `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`;
}

/** 2026.12 */
export function formatYearMonth(date: Date): string {
  return `${date.getUTCFullYear()}.${pad(date.getUTCMonth() + 1)}`;
}

export function tagHref(tag: string): string {
  return `/posts/?tag=${encodeURIComponent(tag)}`;
}

export function seriesHref(id: string): string {
  return `/series/${id}/`;
}

export function postHref(id: string): string {
  return `/posts/${id}/`;
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
