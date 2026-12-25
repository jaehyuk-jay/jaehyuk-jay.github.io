# jay.log — jaehyuk-jay.github.io

> 인프라를 만들고, 귀찮은 걸 자동화하며 겪은 기록.

`jaehyuk-jay`의 개인 기술 블로그입니다. **Astro 5** 정적 사이트로 만들고 **GitHub Pages**에 배포합니다.
가이드형 글이 아니라 1인칭 경험담(문제 → 가설 → 실패 → 해결 → 배운 것)을 씁니다.

- 사이트 주소: `https://jaehyuk-jay.github.io`
- 저장소: `jaehyuk-jay/jaehyuk-jay.github.io` (user site, 루트 경로)
- 글쓰기·PR 규칙: [`EDITORIAL_GUIDE.md`](./EDITORIAL_GUIDE.md)
- PR 체크리스트: [`.github/PULL_REQUEST_TEMPLATE.md`](./.github/PULL_REQUEST_TEMPLATE.md)

---

## 기술 스택

| 항목 | 사용 |
| --- | --- |
| 프레임워크 | Astro `5.18.2` (static output) |
| RSS / Sitemap | `@astrojs/rss@4.0.15`, `@astrojs/sitemap@3.7.0` |
| 타입 체크 | `@astrojs/check@0.9.12`, `typescript@5.9.3` |
| 코드 하이라이트 | Shiki 듀얼 테마 (`github-light` / `github-dark`, CSS 변수 출력) |
| 검색 | 빌드 시 만드는 `/search-index.json` + 브라우저 내 클라이언트 검색 (서버 0) |
| 댓글 | Giscus 자리 (환경변수로 선택 활성화) |
| 폰트 | Pretendard Variable (dynamic subset CDN) + JetBrains Mono (Google Fonts) |
| 배포 | GitHub Actions → GitHub Pages (`withastro/action@v3` + `actions/deploy-pages@v4`) |
| Node | `>=20.3.0` (권장: 22, `.nvmrc` 참고) |

커버 이미지·OG 기본 이미지 외에 외부 이미지에 의존하지 않습니다. 커버 아트는 전부 코드로 그리는 인라인 SVG(`CoverArt.astro`)입니다.

## 빠른 시작

```bash
npm ci
npm run dev        # http://localhost:4321
npm run build      # astro check && astro build  → dist/
npm run preview    # dist/ 미리보기
npm run lint:posts # 글 게이트: frontmatter + 토큰·개인정보·금지어 스캔
```

| 스크립트 | 하는 일 |
| --- | --- |
| `dev` | 개발 서버 (초안도 배지와 함께 보임) |
| `check` | `astro check` 타입·문법 검사 |
| `build` | `astro check && astro build` (CI 배포도 이 스크립트를 씀) |
| `preview` | 빌드 결과 미리보기 |
| `lint:posts` | `node scripts/check-posts.mjs` |

## 폴더 구조

```text
jaehyuk-jay.github.io/
├── .github/
│   ├── PULL_REQUEST_TEMPLATE.md      # 머지 전 팩트체크 & 보안 검수 체크리스트
│   └── workflows/
│       ├── deploy.yml                # main.push → 빌드 → GitHub Pages 배포
│       └── check-posts.yml           # PR 검사: lint:posts → astro check → build
├── public/
│   ├── favicon.svg                   # 브랜드 엠블럼 (신호등 아님: teal 그라데이션 + 앰버 점)
│   ├── og-default.png                # 기본 OG 이미지 (1200×630)
│   ├── og/                           # 글별 OG 이미지(선택)
│   └── robots.txt
├── scripts/
│   ├── check-posts.mjs               # 글 게이트 스캐너 (의존성 0)
│   ├── blocklist.local               # (gitignore) 로컬 전용 금지어 목록
│   └── generate-og.py                # (선택) OG 이미지 생성 도구
├── src/
│   ├── content.config.ts             # Astro 5 Content Layer 스키마 (glob loader)
│   ├── content/posts/*.md            # 블로그 글
│   ├── data/
│   │   ├── site.ts                   # 사이트 설정·시리즈 7종·커버 장면 매핑
│   │   └── projects.ts               # /projects 쇼케이스 12개 (공개 설명만)
│   ├── lib/
│   │   ├── format.ts                 # 날짜·링크·이스케이프 헬퍼
│   │   └── posts.ts                  # 글 정렬·시리즈 그룹·읽기 시간 계산
│   ├── plugins/remark-callouts.mjs   # > [!NOTE] 콜아웃 플러그인
│   ├── layouts/BaseLayout.astro      # <head> 메타·OG·JSON-LD·테마 스크립트·헤더/푸터
│   ├── components/
│   │   ├── Header / Footer / Logo / Icon / ThemeToggle
│   │   ├── SearchModal.astro         # ⌘K / Ctrl+K 검색 모달
│   │   ├── CoverArt.astro            # 7개 장면 × 4개 톤 인라인 SVG 커버 아트
│   │   ├── FeaturedCard / PostCard / PostRow / SeriesCard / HeroStatusCard
│   │   ├── TableOfContents / SeriesNav / Giscus / Callout / ReviewBadge / SeriesBadge
│   │   └── ...
│   ├── pages/
│   │   ├── index.astro               # 홈 (히어로 · 대표 글 · 최신 글 · 시리즈)
│   │   ├── posts/index.astro         # 아카이브: 즉시 필터(태그·시리즈·검색) + 정렬
│   │   ├── posts/[slug].astro        # 글 상세: 진행률·TOC·복사·시리즈 내비·댓글 자리
│   │   ├── series/index.astro, series/[series].astro
│   │   ├── projects.astro            # 개인 프로젝트 12개
│   │   ├── about.astro               # 소개 + tokenfire cozy-card
│   │   ├── search-index.json.ts      # 정적 검색 인덱스
│   │   ├── rss.xml.ts                # RSS
│   │   └── 404.astro
│   └── styles/global.css             # 디자인 토큰 · 타이포그래피 · prose · 코드블록
├── astro.config.mjs
├── package.json / package-lock.json
├── tsconfig.json
├── .env.example
└── EDITORIAL_GUIDE.md
```

## 글 쓰기

1. `src/content/posts/<slug>.md`에 글을 만듭니다. (frontmatter 예시는 `EDITORIAL_GUIDE.md` 4장)
2. `npm run lint:posts`로 형식·금지 패턴을 확인합니다.
3. `npm run dev`에서 라이트/다크, 375px·1440px를 확인합니다.
4. `post/<slug>` 브랜치에 커밋하고 PR을 엽니다. CI가 `lint:posts` → `astro check` → `build`를 돌립니다.
5. 사람이 체크리스트를 확인하고 머지합니다. `main`에 올라가면 `deploy.yml`이 자동 배포합니다.

### 시리즈 7종 (`SERIES_IDS`)

`ai-automation` · `dev-tools` · `automation-infra` · `cloud-k8s` · `web-product` · `optimization` · `self-hosting`

시리즈 설명·톤·기본 커버 장면은 `src/data/site.ts`의 `SERIES`에서 관리합니다. 알 수 없는 시리즈 값은 스키마에서 `dev-tools`로 안전하게 떨어집니다(빌드 중단 방지).

### 초안과 검수 배지

- `draft: true`: 프로덕션 빌드에서 제외. 개발 서버와 `[slug]` 페이지 미리보기에서만 "초안" 배지와 함께 보입니다.
- `reviewed: false`: 카드·상세 상단에 **"AI 초안 · 검수 전"** 배지(앰버)가 붙습니다.
- `reviewed: true`: 사람이 끝까지 읽고 확인했을 때만. **"사람 검수 완료"** 배지(그린)가 붙습니다.
- 홈·아카이브·시리즈·검색 인덱스·RSS는 모두 `getPublishedPosts()`(초안 제외)를 씁니다.

## 디자인 시스템

### 컬러 토큰 (WCAG AA 4.5:1 이상)

| 역할 | 라이트 | 다크 |
| --- | --- | --- |
| 배경 | `#FAF9F6` 따뜻한 오프화이트 | `#0D1117` 옵시디언 |
| 서피스 | `#FFFFFF` | `#151922` |
| 서피스-2 | `#F1EFE8` | `#1B202C` |
| 보더 | `#E8E5DC` | `#262B36` |
| 본문 | `#18181B` (16.8:1) | `#F4F4F5` (17.2:1) |
| 보조 | `#52525B` (7.3:1) | `#A6A9B4` (8.1:1) |
| 흐린 글자 | `#63636E` (5.6:1) | `#8F95A3` (6.3:1) |
| 액센트(틸) | `#0F766E` (5.5:1) | `#5EEAD4` (12.8:1) |
| 코발트 | `#1D4ED8` | `#60A5FA` |
| 앰버(Hearthlight) | `#D97706` / 글자 `#92400E` | `#F59E0B` / 글자 `#FCD34D` |

- 시그니처 디테일은 **히어로의 미세 도트+블루프린트 그리드+은은한 라디얼 글로우**와 앰버 점(Hearthlight)에만 집중했습니다.
- 보라-핑크 그라데이션, 과한 카드 테두리, ALL CAPS 라벨 남발, 제목 속 단어 색 강조는 쓰지 않습니다.
- 커버 아트는 항상 짙은 잉크 배경 위 4가지 톤(`teal`, `cobalt`, `amber`, `green`)으로 그려, 라이트/다크 모두에서 같은 무게감을 유지합니다.

### 타이포그래피 (한국어 가독성 기준)

| 요소 | 값 |
| --- | --- |
| 본문 크기 | `clamp(1rem, 0.96rem + 0.16vw, 1.0625rem)` (16~17px, `rem` 기준) |
| 본문 행간 | `1.82` (`letter-spacing: -0.005em`) |
| h1 | 700~800 / `1.22` / `-0.025em` |
| h2 | 700 / `1.32` / `-0.025em`, 위 `3.2rem` · 아래 `1.1rem` |
| h3 | 600 / `1.4` / `-0.02em`, 위 `2.3rem` · 아래 `0.8rem` |
| 문단 간격 | `p { margin-block: 0 1.45em }` |
| 리스트 | `li { margin-bottom: .55em; line-height: 1.75 }` |
| 줄 길이 | 본문 `max-width: 44rem` (≈704px, 한글 40자 안팎) |
| 코드·표 | `max-width: 50rem` (≈800px)까지 넓게, 넘치면 가로 스크롤 |
| 줄바꿈 | `word-break: keep-all; overflow-wrap: break-word;` + 제목 `text-wrap: balance` |
| 양쪽 정렬 | 사용하지 않음 |
| 인라인 코드 | JetBrains Mono `0.85em`, 틴트 필 배경, `padding: .15em .42em`, `radius: 6px` |
| 코드블록 | **라이트/다크 모두 다크 서피스** `#181A22`, `radius: 12px`, `padding: 1.25rem 1.4rem`, `line-height: 1.7`, `0.9rem`, 상단 언어 라벨 + 복사 버튼 |
| 날짜·숫자 | `font-variant-numeric: tabular-nums` |

### 인터랙션·접근성

- **테마**: `<head>`의 zero-flash 인라인 스크립트가 페인트 전에 `html.dark`를 정합니다. `localStorage('jaylog-theme')` → 없으면 `prefers-color-scheme`. 토글 버튼은 `aria-label`/`title`과 `theme-color` 메타를 함께 갱신합니다.
- **⌘K / Ctrl+K 검색**: 헤더·히어로·모바일 메뉴·404 어디서든 열립니다. `/` 키로도 열리고, `↑↓` 이동 · `Enter` 열기 · `Esc` 닫기. 제목·요약·태그·시리즈 부분일치 + 부분순서(fuzzy) 점수, 결과 하이라이트 `<mark>`, 최근 글 6개 표시, 인덱스는 유휴 시간에 미리 받아 둡니다(OS에 맞춰 `⌘K` / `Ctrl K` 표기).
- **글 상세**: 상단 읽기 진행률 바(틸→코발트→앰버), 데스크톱 우측 sticky 목차(현재 섹션 하이라이트, 긴 목차는 자동 스크롤), 모바일 접이식 목차, 코드 복사 버튼("복사됨!" 1.7초 피드백), 표 가로 스크롤 래퍼, 외부 링크 새 탭, 시리즈 이전/다음 내비.
- **시리즈 내비**: 같은 시리즈의 `pubDate` 오름차순 기준으로 이전/다음 글과 파트 번호(`01 / 04`)를 표시합니다.
- **아카이브**: 검색어·태그 칩·시리즈·정렬을 DOM에서 즉시 처리하고 URL 쿼리(`?tag=&series=&q=&sort=`)와 동기화합니다. 글 상세의 태그 링크(`/posts/?tag=...`)로 들어오면 자동 필터링됩니다.
- **접근성**: skip link, `:focus-visible` 링, `aria-current`, `aria-pressed`, `aria-live`, `role="combobox/listbox"`, `prefers-reduced-motion` 존중. 375 / 768 / 1024 / 1440px에서 가로 스크롤 0.
- **SEO**: 페이지별 canonical·OG/Twitter 메타·`article:*` 메타, 홈 `WebSite`·글 `BlogPosting`·소개 `ProfilePage` JSON-LD, RSS(`/rss.xml`), `sitemap-index.xml`, `robots.txt`, 404 페이지.

## 읽기 시간과 글자 수

`src/lib/posts.ts`의 `getReadingStats()`가 본문(코드 펜스 제외)에서 계산합니다.

- 한글 음절 **480자/분** + 영단어 **220단어/분** + 코드 **60줄/분**을 합산해 반올림(최소 1분).
- 코드 블록은 본문 집계에서 빼고 줄 수로만 반영합니다.
- 글 상세 메타에 `약 N분 읽기 · N자`가 자동 표시됩니다.

## Giscus 댓글 활성화 (선택)

기본값은 **비활성**입니다. 글 하단에는 안내 카드만 보이고, 아래 설정을 넣으면 자동으로 활성화됩니다.

1. GitHub 저장소 `Settings → Features → Discussions`를 켭니다.
2. <https://giscus.app>에서 저장소를 연결하고 `repoId`, `categoryId`를 확인합니다.
3. 로컬 `.env` 또는 저장소 `Settings → Secrets and variables → Actions → Variables`에 등록합니다.

```dotenv
PUBLIC_GISCUS_ENABLED=true
PUBLIC_GISCUS_REPO=jaehyuk-jay/jaehyuk-jay.github.io
PUBLIC_GISCUS_REPO_ID=...
PUBLIC_GISCUS_CATEGORY=Comments
PUBLIC_GISCUS_CATEGORY_ID=...
PUBLIC_GISCUS_MAPPING=pathname
PUBLIC_GISCUS_REACTIONS=
```

- 테마 토글을 누르면 `postMessage`로 Giscus iframe 테마도 함께 바뀝니다.
- 활성화하지 않아도 빌드는 그대로 통과합니다.

## 보안: 글 게이트 스캐너 (`scripts/check-posts.mjs`)

`npm run lint:posts`가 `src/content/posts/*.md`를 검사합니다. 추가 의존성 없이 Node 20+에서 동작합니다.

| 검사 | 내용 | 결과 |
| --- | --- | --- |
| frontmatter | 필수 항목(`title`, `description`, `pubDate`, `series`, `tags`, `draft`, `reviewed`), 날짜 형식, 시리즈 enum | error |
| 검수 게이트 | 공개(`draft:false`)인데 `reviewed:false` / 초안인데 `reviewed:true` | warning |
| 토큰·비밀값 | `ghp_…`, `github_pat_…`, `sk-…`, `AKIA…`, `xox?-…`, PRIVATE KEY, `password: "…"` 패턴 | error |
| 개인정보 | 휴대폰 번호, 주민번호 형태, 이메일(`example.*` 제외) | error |
| 사설 네트워크 | `10.x`/`192.168.x`/`172.16–31.x`, `*.internal|intranet|lan|corp|local` | error |
| 금지어 목록 | `BLOG_BLOCKLIST` 환경변수 또는 `scripts/blocklist.local`의 단어(대소문자 무시 부분일치) | error |
| 미완성 표시 | `TODO`, `TBD`, `작성 예정`, `lorem ipsum` | warning |

### 금지어 목록은 저장소 밖에 둡니다

금지어 목록 자체에 비공개 도메인·회사명·개인 정보가 들어갈 수 있어 **public 저장소 파일에 커밋하지 않습니다.**

```bash
# 로컬: scripts/blocklist.local (gitignore됨) 에 한 줄에 한 단어
npm run lint:posts

# CI: GitHub Secret(BLOG_BLOCKLIST)에 같은 내용을 넣으면 PR 검사 때 자동 적용
gh secret set BLOG_BLOCKLIST --repo jaehyuk-jay/jaehyuk-jay.github.io < scripts/blocklist.local
```

- `scripts/blocklist.local`이 없으면 기본 정규식 검사(토큰·개인정보·사설 IP·내부 도메인)만 돌고, 스크립트가 그 사실을 출력합니다.
- CI에서 `secrets.BLOG_BLOCKLIST`가 비어 있어도 빌드는 계속되지만, Secret을 넣어 두는 것을 권장합니다.
- `.github/PULL_REQUEST_TEMPLATE.md`의 체크리스트가 사람 검수를 맡습니다. `.github/workflows/check-posts.yml`은 PR에서 `lint:posts → astro check → build`를 순서대로 실행합니다.

## 배포 (승인 후 실행)

> ⚠️ 저장소 생성·push·PR은 아직 하지 않았습니다. 아래는 사용자 승인 후 실행하는 절차입니다.

```bash
cd /workspace/projects/jaehyuk-jay.github.io

# 1) 이 폴더에는 이미 로컬 git 저장소(main)와 초기 커밋이 준비되어 있습니다. (원격·push 없음)
#    이후 변경이 생기면: git add -A && git commit -m "..."
git status

# 2) 공개 저장소 생성 + 첫 push
gh repo create jaehyuk-jay/jaehyuk-jay.github.io --public --source=. --remote=origin --push

# 3) 금지어 Secret 등록 (로컬 파일 사용)
gh secret set BLOG_BLOCKLIST --repo jaehyuk-jay/jaehyuk-jay.github.io < scripts/blocklist.local
```

4. GitHub 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다. (CLI로 하려면: `gh api --method POST repos/jaehyuk-jay/jaehyuk-jay.github.io/pages -H "Accept: application/vnd.github+json" -f build_type=workflow`)
5. `main`에 push되면 `.github/workflows/deploy.yml`이 `npm ci`(withastro/action) → `npm run build` → `actions/deploy-pages@v4` 순으로 배포합니다. 첫 실행 로그에서 `astro check`와 `astro build` 결과를 확인합니다.
6. 배포 후 `https://jaehyuk-jay.github.io`에서 홈·글·아카이브 필터·⌘K 검색·테마 토글·RSS(`/rss.xml`)·`/sitemap-index.xml`·404를 확인합니다.
7. Giscus를 쓸 경우 저장소 Variables(`PUBLIC_GISCUS_*`)를 등록하고 다시 배포합니다.

### 참고
- `jaehyuk-jay.github.io`는 user site이므로 `base` 경로 없이 루트(`/`)에 배포됩니다. 다른 이름으로 저장소를 만들면 `astro.config.mjs`의 `site`와 `base`를 함께 고쳐야 합니다.
- 기본 브랜치는 `main`이어야 `deploy.yml`이 트리거됩니다.
- `withastro/action@v3`는 lockfile을 보고 `npm ci`를 실행하고 `build` 스크립트를 실행합니다. `package.json`의 `build`는 `astro check && astro build`입니다.

## OG 이미지

- 기본 OG 이미지: `public/og-default.png` (1200×630)
- `scripts/generate-og.py`는 Playwright(Chromium)로 같은 템플릿의 이미지를 다시 만들거나 `public/og/<slug>.png`를 생성하는 선택 도구입니다. (없어도 사이트는 정상 동작)

## 크레딧

- 공개 프로젝트 `agent-office`, 라이브 서비스 `dutchtrip.kr` 관련 소개는 각 공개 정보만 사용했습니다.
- `tokenfire` cozy-card 배지는 원작 [keemtj/tokenfire](https://github.com/keemtj/tokenfire)의 테마를 사용한 공개 gist를 임베드합니다.
- 이 저장소의 글과 개인 프로젝트 설명은 개인 기록이며, 민감 정보는 담지 않습니다.
