import type { APIRoute } from 'astro';
import { formatDotDate } from '../lib/format';
import { getPublishedPosts, getReadingMinutes, getSeriesMetaSafe } from '../lib/posts';

/**
 * ⌘K 검색 모달이 메모리에서 즉시 필터링할 정적 인덱스.
 * 프로덕션 빌드에서는 초안(draft: true)이 빠집니다.
 */
export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const data = posts.map((post) => {
    const meta = getSeriesMetaSafe(post.data.series);
    return {
      id: post.id,
      title: post.data.title,
      description: post.data.description,
      tags: post.data.tags,
      series: post.data.series,
      seriesName: meta.name,
      seriesTitle: meta.title,
      pubDate: post.data.pubDate.toISOString(),
      pubDateLabel: formatDotDate(post.data.pubDate),
      readingMinutes: getReadingMinutes(post),
      featured: post.data.featured,
    };
  });

  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
};
