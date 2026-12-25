import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { SERIES_IDS } from './data/site';

/**
 * 콘텐츠 컬렉션 설정 (Astro 5 Content Layer).
 * 글은 src/content/posts/*.md 에 두면 됩니다.
 * 알 수 없는 series 값은 'dev-tools'로 안전하게 떨어뜨려 전체 빌드가 멈추지 않게 합니다.
 */
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().default(''),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    series: z.enum(SERIES_IDS).catch('dev-tools'),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    /** 사람이 끝까지 읽고 사실·문장을 확인했는지. false면 "AI 초안 · 검수 전" 배지가 붙습니다. */
    reviewed: z.boolean().default(false),
    authoring: z.enum(['human', 'ai-assisted']).default('ai-assisted'),
    repoVisibility: z.enum(['public', 'private']).optional(),
    /** 커버 아트 장면을 강제로 지정할 때(선택). 없으면 시리즈 기본 장면을 씁니다. */
    cover: z
      .enum(['memory', 'workflow', 'gateway', 'cluster', 'browser', 'chart', 'server'])
      .optional(),
  }),
});

export const collections = { posts };
