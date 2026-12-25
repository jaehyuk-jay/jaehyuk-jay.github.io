import type { CoverScene, Tone } from './site';

export type ProjectStatus = 'public' | 'live' | 'private';

export interface ProjectLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  status: ProjectStatus;
  year: string;
  links?: ProjectLink[];
  /** 블로그에 관련 글이 있으면 자동으로 링크를 붙입니다 (없으면 표시하지 않음). */
  postSlug?: string;
  tone: Tone;
  scene: CoverScene;
}

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  public: 'public repo',
  live: 'live',
  private: 'private · concept',
};

/**
 * 공개해도 무방한 설명만 담습니다.
 * 비공개 저장소의 URL·호스트·계정·키·내부 수치는 적지 않습니다.
 */
export const PROJECTS: Project[] = [
  {
    id: 'agent-office',
    name: 'Agent Office',
    tagline: 'AI 에이전트의 세션 기록을 아이소메트릭 오피스로',
    description:
      '로컬 AI 에이전트의 세션 기록을 읽어, 아이소메트릭 오피스 속 캐릭터가 움직이는 모습으로 바꿔 보여 주는 대시보드예요. 우주정거장·식당 테마와 데스크톱 위젯도 함께 들어 있어요.',
    tags: ['JavaScript', 'Node.js', 'Visualization'],
    status: 'public',
    year: '2026',
    links: [
      { label: 'GitHub 저장소', href: 'https://github.com/jaehyuk-jay/agent-office', external: true },
    ],
    postSlug: 'agent-office-isometric',
    tone: 'cobalt',
    scene: 'workflow',
  },
  {
    id: 'dutchtrip',
    name: 'Dutchtrip',
    tagline: '링크 하나로 끝내는 여행 경비 정산',
    description:
      '여행 경비를 함께 기록하고 한 번에 정산하는 웹서비스예요. 링크로 정산 현황을 공유하고, 장부 입력부터 송금 안내까지 이어서 볼 수 있어요.',
    tags: ['Next.js', 'Supabase', 'TypeScript', 'Web Service'],
    status: 'live',
    year: '2026',
    links: [{ label: 'dutchtrip.kr', href: 'https://dutchtrip.kr', external: true }],
    postSlug: 'dutchtrip-link-settlement',
    tone: 'teal',
    scene: 'browser',
  },
  {
    id: 'tokenfire',
    name: 'tokenfire (Hearthlight)',
    tagline: '여러 기기의 AI 토큰 사용량을 cozy-card로',
    description:
      '공개 프로젝트 tokenfire를 개인용으로 커스텀한 포크예요. 여러 기기의 토큰 사용량을 별도 서버 없이 GitHub Gist로 합산하고, cozy-card SVG 배지를 자동으로 갱신해요.',
    tags: ['Rust', 'CLI', 'GitHub Gist'],
    status: 'private',
    year: '2026',
    links: [
      { label: '원작 keemtj/tokenfire', href: 'https://github.com/keemtj/tokenfire', external: true },
      {
        label: 'cozy-card SVG',
        href: 'https://gist.githubusercontent.com/jaehyuk-jay/f3628fc98723f54e420642833b87c5ce/raw/cozy-card-light.svg',
        external: true,
      },
    ],
    postSlug: 'tokenfire-multidevice-gist',
    tone: 'amber',
    scene: 'chart',
  },
  {
    id: 'assistant-hub',
    name: '비서실 허브 (assistant-hub)',
    tagline: '여러 AI 비서에게 일을 나눠 주는 개인 서버',
    description:
      '여러 AI 비서에게 맡길 일을 나눠 주고 결과를 모으는 개인 서버예요. 작업함 확인, 보고 양식, 다른 비서에게 일 넘기기와 파일 주고받기를 한곳에서 처리해요.',
    tags: ['AI Agent', 'Automation', 'Self-hosting'],
    status: 'private',
    year: '2026',
    tone: 'teal',
    scene: 'gateway',
  },
  {
    id: 'ai-hub',
    name: 'AI Hub',
    tagline: '여러 AI 코딩 CLI를 한 창에서 번갈아 쓰기',
    description:
      '구독 중인 여러 AI 코딩 CLI를 한 대화 창에서 번갈아 쓰며 코드 수정과 리뷰를 이어 가는 데스크톱 앱이에요. Electron과 TypeScript로 만들고 있어요.',
    tags: ['Electron', 'TypeScript', 'AI CLI'],
    status: 'private',
    year: '2026',
    postSlug: 'ai-hub-multi-cli',
    tone: 'cobalt',
    scene: 'workflow',
  },
  {
    id: 'hopterm',
    name: 'hopterm',
    tagline: '사람은 터미널로, AI는 MCP로 쓰는 SSH 클라이언트',
    description:
      '점프 호스트를 매번 입력하지 않도록 만든 SSH 클라이언트예요. 사람은 xterm.js 터미널로, AI는 MCP Streamable HTTP로 같은 세션을 공유해요.',
    tags: ['SSH', 'MCP', 'Terminal'],
    status: 'private',
    year: '2026',
    postSlug: 'hopterm-ssh-mcp',
    tone: 'cobalt',
    scene: 'server',
  },
  {
    id: 'experience-group-helper',
    name: 'ExperienceGroupHelper',
    tagline: '앱 전용 체험단 신청을 대신 처리하는 게이트웨이',
    description:
      '앱 안에서만 되는 체험단 신청을 대신 처리하도록 직접 만든 개인용 게이트웨이예요. Android 폰 에이전트, Python HTTPS Gateway, GitHub Actions CI로 구성했어요.',
    tags: ['Android', 'Python', 'Gateway'],
    status: 'private',
    year: '2026',
    postSlug: 'mobile-automation-accessibility-gateway',
    tone: 'cobalt',
    scene: 'gateway',
  },
  {
    id: 'cka-lab',
    name: 'cka-lab',
    tagline: 'Killercoda 위에서 돌리는 CKA·CKS 실습장',
    description:
      'Killercoda 위에서 CKA·CKS 시나리오를 준비하고 채점·초기화하는 Kubernetes 실습 플랫폼이에요. labctl로 시나리오 25개를 관리해요.',
    tags: ['Kubernetes', 'Python', 'CKA/CKS'],
    status: 'private',
    year: '2026',
    postSlug: 'cka-lab-killercoda',
    tone: 'cobalt',
    scene: 'cluster',
  },
  {
    id: 'dutyful',
    name: 'dutyful',
    tagline: '병동 근무표를 자동으로 짜 주는 웹앱',
    description:
      '간호사 병동의 근무표를 자동으로 편성하는 웹앱이에요. 병동마다 다른 듀티 규칙 24종을 OR-Tools CP-SAT 제약 모델로 풀고, Next.js 화면과 Python 솔버로 서비스해요.',
    tags: ['OR-Tools', 'CP-SAT', 'Python', 'Next.js'],
    status: 'private',
    year: '2026',
    postSlug: 'dutyful-cp-sat-rostering',
    tone: 'green',
    scene: 'chart',
  },
  {
    id: 'fc-enhance',
    name: 'fc-enhance',
    tagline: '선수 강화 기대 비용 계산기',
    description:
      '게임 선수 강화의 확률과 재료 가격을 넣으면 단계별 기대 비용을 계산해 주는 도구예요. 감으로 정하던 강화 판단을 숫자로 비교하려고 만들었어요.',
    tags: ['TypeScript', 'Next.js', 'MDP', 'Monte Carlo'],
    status: 'private',
    year: '2026',
    postSlug: 'fc-enhance-expected-cost',
    tone: 'amber',
    scene: 'chart',
  },
  {
    id: 'pf-guide',
    name: 'pf-guide',
    tagline: '자동 매매 없이, ETF 리밸런싱 가이드를 직접 호스팅',
    description:
      '결정론 알고리즘이 리밸런싱 가이드를 계산하고 LLM은 설명만 맡는 개인 ETF 리밸런싱 앱이에요. FastAPI와 SQLite로 만들고 Litestream·Cloudflare R2/Tunnel로 직접 호스팅해요.',
    tags: ['FastAPI', 'SQLite', 'Litestream', 'Cloudflare R2'],
    status: 'private',
    year: '2026',
    postSlug: 'pf-guide-litestream-r2',
    tone: 'green',
    scene: 'server',
  },
  {
    id: 'invest-bot',
    name: 'invest-bot',
    tagline: '계산은 Python, 의견은 AI CLI인 텔레그램 투자 비서',
    description:
      '텔레그램에서 쓰는 개인 투자 비서예요. 계산은 Python이, 의견은 구독 중인 AI CLI가 맡고, 실제 매매는 자동으로 실행하지 않아요.',
    tags: ['Python', 'Telegram', 'AI CLI'],
    status: 'private',
    year: '2026',
    postSlug: 'invest-bot-hybrid',
    tone: 'amber',
    scene: 'workflow',
  },
];
