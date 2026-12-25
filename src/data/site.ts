/**
 * 사이트 전역 설정과 시리즈 메타데이터.
 * 시리즈를 새로 만들 때는 여기(SERIES_IDS + SERIES)에 추가하면
 * 콘텐츠 스키마·시리즈 페이지·커버 아트가 자동으로 따라옵니다.
 */
export const SITE = {
  title: 'jay.log',
  name: 'jay.log',
  tagline: '인프라를 만들고, 귀찮은 걸 자동화하며 겪은 기록',
  description:
    '인프라를 만들고, 귀찮은 걸 자동화하며 겪은 기록. Go·Kubernetes·클라우드·AI 에이전트에 대한 경험담을 AI 초안과 사람 검수를 거쳐 정리합니다.',
  url: 'https://jaehyuk-jay.github.io',
  lang: 'ko',
  locale: 'ko_KR',
  author: {
    name: 'jaehyuk kim',
    handle: 'jaehyuk-jay',
    github: 'https://github.com/jaehyuk-jay',
    githubName: 'jaehyuk-jay',
  },
  startedYear: 2026,
  heroTags: ['Go', 'Kubernetes', 'Cloud', 'AI Agent', 'Troubleshooting'],
  tokenfireCard: {
    light:
      'https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-light.svg',
    dark: 'https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-dark.svg',
    repo: 'https://github.com/keemtj/tokenfire',
  },
} as const;

export const NAV = [
  { href: '/posts/', label: '글' },
  { href: '/series/', label: '시리즈' },
  { href: '/projects/', label: '프로젝트' },
  { href: '/about/', label: '소개' },
] as const;

export type CoverScene =
  | 'memory'
  | 'workflow'
  | 'gateway'
  | 'cluster'
  | 'browser'
  | 'chart'
  | 'server';

export type Tone = 'teal' | 'cobalt' | 'amber' | 'green';

export const SERIES_IDS = [
  'ai-automation',
  'dev-tools',
  'automation-infra',
  'cloud-k8s',
  'web-product',
  'optimization',
  'self-hosting',
] as const;

export type SeriesId = (typeof SERIES_IDS)[number];

export interface SeriesMeta {
  id: SeriesId;
  order: number;
  name: string;
  title: string;
  description: string;
  tone: Tone;
  scene: CoverScene;
}

export const SERIES: Record<SeriesId, SeriesMeta> = {
  'ai-automation': {
    id: 'ai-automation',
    order: 1,
    name: 'AI 자동화',
    title: 'AI 에이전트와 함께 일하는 설계',
    description:
      '여러 에이전트에게 일을 나누고, 기억과 승인 게이트를 설계하며 겪은 기록이에요. 만드는 과정에서 부딪힌 충돌과 되돌림을 그대로 남깁니다.',
    tone: 'teal',
    scene: 'memory',
  },
  'dev-tools': {
    id: 'dev-tools',
    order: 2,
    name: '개발 도구',
    title: '매일 쓰는 도구를 직접 만들기',
    description:
      '없으면 불편하고 있으면 계속 쓰게 되는 터미널, 데스크톱 앱, 봇을 직접 만든 이야기예요.',
    tone: 'amber',
    scene: 'workflow',
  },
  'automation-infra': {
    id: 'automation-infra',
    order: 3,
    name: '자동화 인프라',
    title: '자동화를 떠받치는 얇은 계층',
    description:
      '브라우저 밖에서 막힌 자동화를 게이트웨이와 상태 머신으로 뚫고, 실행기와 판단기를 분리한 기록이에요.',
    tone: 'cobalt',
    scene: 'gateway',
  },
  'cloud-k8s': {
    id: 'cloud-k8s',
    order: 4,
    name: '클라우드·K8s',
    title: '쿠버네티스와 클라우드 삽질기',
    description:
      'CKA·CKS를 준비하며 만든 실습 환경과 클라우드 인프라를 다루며 배운 것들을 정리해요.',
    tone: 'cobalt',
    scene: 'cluster',
  },
  'web-product': {
    id: 'web-product',
    order: 5,
    name: '웹 프로덕트',
    title: '작게 만들어 바로 쓰는 웹 서비스',
    description:
      '여행 정산부터 근무표까지, 주변에서 실제로 쓰는 웹 제품을 만들며 겪은 일이에요.',
    tone: 'teal',
    scene: 'browser',
  },
  optimization: {
    id: 'optimization',
    order: 6,
    name: '최적화·계산',
    title: '숫자로 결정을 돕는 계산기',
    description:
      '확률과 제약 조건을 계산해 기대값으로 답해 주는 도구를 만든 기록이에요.',
    tone: 'amber',
    scene: 'chart',
  },
  'self-hosting': {
    id: 'self-hosting',
    order: 7,
    name: '셀프 호스팅',
    title: '내 데이터를 직접 보관하기',
    description:
      '백업·복구·개인 서버 운영을 직접 손으로 구성하며 배운 것들이에요.',
    tone: 'green',
    scene: 'server',
  },
};

/**
 * 같은 시리즈 안에서도 글마다 다른 커버 아트를 쓰고 싶을 때 슬러그로 장면을 지정합니다.
 * (글 frontmatter의 `cover` 값이 있으면 그쪽이 우선)
 */
export const COVER_SCENES: Record<string, CoverScene> = {
  'agent-office-isometric': 'workflow',
  'invest-bot-hybrid': 'gateway',
  'hopterm-ssh-mcp': 'server',
  'tokenfire-multidevice-gist': 'chart',
  'dutyful-cp-sat-rostering': 'chart',
};

export function getSeriesMeta(id: string): SeriesMeta {
  return (SERIES as Record<string, SeriesMeta>)[id] ?? SERIES['dev-tools'];
}

export function isSeriesId(id: string): id is SeriesId {
  return (SERIES_IDS as readonly string[]).includes(id);
}
