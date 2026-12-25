import { getCollection, type CollectionEntry } from 'astro:content';
import { COVER_SCENES, getSeriesMeta, type CoverScene, type SeriesMeta } from '../data/site';

export type Post = CollectionEntry<'posts'>;

export interface ReadingStats {
  minutes: number;
  hangul: number;
  words: number;
  codeLines: number;
  /** 대략적인 글자 수(한글 음절 + 영단어 + 코드 줄) */
  chars: number;
}

/**
 * 한글 글자수 기반 읽기 시간 계산.
 * - 한글 음절 480자/분, 영단어 220단어/분, 코드 60줄/분을 합산해 반올림(최소 1분).
 * - 코드 펜스·마크다운 기호는 본문 집계에서 제외합니다.
 */
export function getReadingStats(body: string): ReadingStats {
  const codeBlocks = body.match(/```[\s\S]*?```/g) ?? [];
  const codeLines = codeBlocks.reduce((sum, block) => {
    const lines = block.split('\n').length - 2;
    return sum + Math.max(0, lines);
  }, 0);

  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`[^`]*`/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_|~\-]/g, ' ');

  const hangul = (text.match(/[\uAC00-\uD7A3]/g) ?? []).length;
  const words = (text.replace(/[\uAC00-\uD7A3]/g, ' ').match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) ?? []).length;

  const minutes = Math.max(1, Math.round(hangul / 480 + words / 220 + codeLines / 60));

  return {
    minutes,
    hangul,
    words,
    codeLines,
    chars: hangul + words + codeLines,
  };
}

export function getReadingMinutes(post: Post): number {
  return getReadingStats(post.body ?? '').minutes;
}

export function isPublished(post: Post): boolean {
  return !post.data.draft;
}

export async function getAllPosts(): Promise<Post[]> {
  const posts = await getCollection('posts');
  return posts.sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id),
  );
}

export async function getPublishedPosts(): Promise<Post[]> {
  return (await getAllPosts()).filter(isPublished);
}

/** 공개 페이지용: 프로덕션에서는 초안을 숨기고, 개발 서버에서는 배지와 함께 보여 줍니다. */
export async function getVisiblePosts(): Promise<Post[]> {
  const all = await getAllPosts();
  return import.meta.env.DEV ? all : all.filter(isPublished);
}

export function getSeriesMetaSafe(series: string): SeriesMeta {
  return getSeriesMeta(series);
}

export function getCoverScene(post: Post): CoverScene {
  return post.data.cover ?? COVER_SCENES[post.id] ?? getSeriesMeta(post.data.series).scene;
}

export function getCoverTone(post: Post): SeriesMeta['tone'] {
  return getSeriesMeta(post.data.series).tone;
}

/** 시리즈 안에서 pubDate 오름차순으로 정렬한 글 목록 (1편, 2편 …) */
export function sortSeriesPosts(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf() || a.id.localeCompare(b.id),
  );
}

export interface SeriesGroup {
  meta: SeriesMeta;
  posts: Post[];
  /** 시리즈에 속한 글들의 최신 발행일 */
  latest: Date;
  totalMinutes: number;
}

export function groupBySeries(posts: Post[], metaFor: (id: string) => SeriesMeta): SeriesGroup[] {
  const map = new Map<string, Post[]>();
  for (const post of posts) {
    const list = map.get(post.data.series) ?? [];
    list.push(post);
    map.set(post.data.series, list);
  }

  return [...map.entries()]
    .map(([id, list]) => {
      const ordered = sortSeriesPosts(list);
      const latest = ordered.reduce(
        (max, p) => (p.data.pubDate.valueOf() > max.valueOf() ? p.data.pubDate : max),
        ordered[0].data.pubDate,
      );
      const totalMinutes = ordered.reduce((sum, p) => sum + getReadingMinutes(p), 0);
      return { meta: metaFor(id), posts: ordered, latest, totalMinutes };
    })
    .sort((a, b) => a.meta.order - b.meta.order);
}

export function collectTags(posts: Post[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.data.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ko'));
}

/** 이전/다음 글: 같은 시리즈 안에서 발행 순서 기준 */
export function getSeriesNeighbors(
  post: Post,
  allPosts: Post[],
): { prev: Post | null; next: Post | null; index: number; total: number } {
  const same = sortSeriesPosts(allPosts.filter((p) => p.data.series === post.data.series));
  const index = same.findIndex((p) => p.id === post.id);
  return {
    prev: index > 0 ? same[index - 1] : null,
    next: index >= 0 && index < same.length - 1 ? same[index + 1] : null,
    index: index + 1,
    total: same.length,
  };
}
