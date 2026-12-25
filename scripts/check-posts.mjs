#!/usr/bin/env node
/**
 * 블로그 글 머지 게이트 (간이 스캔)
 *   node scripts/check-posts.mjs
 *
 * 1) src/content/posts/*.md 의 frontmatter 형식을 검사합니다.
 * 2) 토큰·비밀값, 개인정보, 사설 네트워크 패턴을 정규식으로 찾습니다. (error)
 * 3) BLOG_BLOCKLIST 환경변수 또는 scripts/blocklist.local 파일이 있으면
 *    그 안의 금지어를 글에서 찾습니다. (error)
 *
 * ⚠️ 금지어 목록 자체가 민감 정보일 수 있으므로 public 저장소에는 올리지 말고
 *    로컬 파일(scripts/blocklist.local, gitignore됨)이나 CI Secret(BLOG_BLOCKLIST)으로 불러옵니다.
 *
 * 사용법:
 *   npm run lint:posts
 *   BLOG_BLOCKLIST="term1, term2" npm run lint:posts
 *   BLOG_BLOCKLIST_FILE=path/to/list.txt npm run lint:posts
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const POSTS_DIR = path.join(ROOT, 'src', 'content', 'posts');
const DEFAULT_BLOCKLIST_FILE = path.join(SCRIPT_DIR, 'blocklist.local');

const color = (() => {
  const on = process.stdout.isTTY && !process.env.NO_COLOR;
  const wrap = (code) => (s) => (on ? `\x1b[${code}m${s}\x1b[0m` : s);
  return { red: wrap('31'), yellow: wrap('33'), green: wrap('32'), dim: wrap('2'), bold: wrap('1'), cyan: wrap('36') };
})();

function loadSeriesIds() {
  const siteFile = path.join(ROOT, 'src', 'data', 'site.ts');
  if (!existsSync(siteFile)) return [];
  const source = readFileSync(siteFile, 'utf8');
  const match = source.match(/export const SERIES_IDS\s*=\s*\[([\s\S]*?)\]\s*as const/);
  if (!match) return [];
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function loadBlocklist() {
  const terms = new Map();
  const add = (raw, origin) => {
    for (const piece of String(raw).split(/\r?\n|,/)) {
      const term = piece.trim();
      if (!term || term.startsWith('#')) continue;
      terms.set(term.toLowerCase(), { term, origin });
    }
  };

  if (process.env.BLOG_BLOCKLIST) add(process.env.BLOG_BLOCKLIST, 'env BLOG_BLOCKLIST');

  const file = process.env.BLOG_BLOCKLIST_FILE || DEFAULT_BLOCKLIST_FILE;
  if (existsSync(file)) add(readFileSync(file, 'utf8'), path.relative(ROOT, file));

  return [...terms.values()];
}

/** 아주 단순한 frontmatter 파서 (key: value, 인라인 배열, 불리언, 날짜 문자열). */
function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { ok: false, error: 'frontmatter(---) 블록이 없습니다.', data: {}, body: source };

  const data = {};
  const lines = match[1].split(/\r?\n/);
  let currentKey = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const listItem = line.match(/^\s*-\s+(.*)$/);
    if (listItem && currentKey) {
      const value = stripQuotes(listItem[1].trim());
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      data[currentKey].push(value);
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    currentKey = kv[1];
    let value = kv[2].trim();
    value = value.replace(/\s+#.*$/, '').trim();
    if (value === '') {
      data[currentKey] = [];
      continue;
    }
    if (/^\[.*\]$/.test(value)) {
      data[currentKey] = value
        .slice(1, -1)
        .split(',')
        .map((v) => stripQuotes(v.trim()))
        .filter(Boolean);
    } else if (/^(true|false)$/i.test(value)) {
      data[currentKey] = value.toLowerCase() === 'true';
    } else if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      data[currentKey] = stripQuotes(value);
    } else {
      data[currentKey] = stripQuotes(value);
    }
  }

  return { ok: true, data, body: source.slice(match[0].length) };
}

function stripQuotes(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function isValidDate(value) {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time);
}

// ---------------------------------------------------------------------------
// 패턴 규칙
// ---------------------------------------------------------------------------
const RULES = [
  {
    id: 'secret-token',
    level: 'error',
    label: '토큰·비밀값으로 보이는 문자열',
    patterns: [
      /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
      /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
      /\bsk-[A-Za-z0-9_-]{20,}\b/g,
      /\bAKIA[0-9A-Z]{16}\b/g,
      /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
      /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
      /\b(?:api[_-]?key|secret[_-]?key|password|passwd|access[_-]?token)\s*[:=]\s*['"][^'"\s]{8,}['"]/gi,
    ],
  },
  {
    id: 'personal-info',
    level: 'error',
    label: '개인정보 패턴(전화번호·주민번호·이메일)',
    patterns: [
      /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b/g,
      /\b\d{6}-[1-4]\d{6}\b/g,
      /\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    ],
  },
  {
    id: 'private-network',
    level: 'error',
    label: '사설 IP·내부 도메인 패턴',
    patterns: [
      /\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g,
      /\b[a-z0-9-]+\.(?:internal|intranet|lan|corp|local)\b/gi,
    ],
  },
];

function describeHit(source, offset) {
  const lines = source.slice(0, offset).split(/\r?\n/);
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

function scanFile(filePath, fileLabel) {
  const source = readFileSync(filePath, 'utf8');
  const errors = [];
  const warnings = [];
  const pushHit = (level, ruleId, message, offset) => {
    const { line, column } = describeHit(source, offset);
    const entry = { level, ruleId, message, line, column };
    if (level === 'error') errors.push(entry);
    else warnings.push(entry);
  };

  // 1) frontmatter
  const fm = parseFrontmatter(source);
  if (!fm.ok) {
    errors.push({ level: 'error', ruleId: 'frontmatter', message: fm.error, line: 1, column: 1 });
  } else {
    const d = fm.data;
    const seriesIds = loadSeriesIds();
    const required = ['title', 'description', 'pubDate', 'series', 'tags', 'draft', 'reviewed'];
    for (const key of required) {
      if (d[key] === undefined) {
        errors.push({ level: 'error', ruleId: 'frontmatter', message: `필수 frontmatter 항목이 없습니다: ${key}`, line: 1, column: 1 });
      }
    }
    if (typeof d.title === 'string' && d.title.trim().length === 0) {
      errors.push({ level: 'error', ruleId: 'frontmatter', message: 'title 이 비어 있습니다.', line: 1, column: 1 });
    }
    if (typeof d.title === 'string' && d.title.length > 80) {
      warnings.push({ level: 'warning', ruleId: 'frontmatter', message: `title 이 깁니다(${d.title.length}자). 60자 안팎을 권장합니다.`, line: 1, column: 1 });
    }
    if (d.pubDate !== undefined && !isValidDate(d.pubDate)) {
      errors.push({ level: 'error', ruleId: 'frontmatter', message: `pubDate 형식이 YYYY-MM-DD 가 아닙니다: ${d.pubDate}`, line: 1, column: 1 });
    }
    if (d.updatedDate !== undefined && !isValidDate(d.updatedDate)) {
      errors.push({ level: 'error', ruleId: 'frontmatter', message: `updatedDate 형식이 YYYY-MM-DD 가 아닙니다: ${d.updatedDate}`, line: 1, column: 1 });
    }
    if (typeof d.series === 'string' && seriesIds.length && !seriesIds.includes(d.series)) {
      errors.push({ level: 'error', ruleId: 'frontmatter', message: `series "${d.series}" 가 site.ts의 SERIES_IDS에 없습니다: ${seriesIds.join(', ')}`, line: 1, column: 1 });
    }
    if (d.tags !== undefined && (!Array.isArray(d.tags) || d.tags.length === 0)) {
      warnings.push({ level: 'warning', ruleId: 'frontmatter', message: 'tags 가 비어 있습니다. 검색과 아카이브 필터를 위해 1개 이상 권장합니다.', line: 1, column: 1 });
    }
    if (typeof d.description === 'string' && d.description.length > 160) {
      warnings.push({ level: 'warning', ruleId: 'frontmatter', message: `description 이 깁니다(${d.description.length}자). 검색 결과·OG 카드에는 120자 안팎이 좋습니다.`, line: 1, column: 1 });
    }
    if (d.draft === false && d.reviewed === false) {
      warnings.push({ level: 'warning', ruleId: 'review-gate', message: '공개 글인데 reviewed: false 입니다. 사람이 읽고 확인했을 때만 reviewed: true 로 바꿔 주세요. (배지가 "AI 초안 · 검수 전"으로 표시됩니다)', line: 1, column: 1 });
    }
    if (d.draft === true && d.reviewed === true) {
      warnings.push({ level: 'warning', ruleId: 'review-gate', message: 'draft: true 인데 reviewed: true 입니다. 발행 전이라면 reviewed: false 가 맞습니다.', line: 1, column: 1 });
    }
  }

  // 2) 정규식 규칙 (본문 + frontmatter 전체)
  for (const rule of RULES) {
    for (const re of rule.patterns) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(source)) !== null) {
        pushHit(rule.level, rule.id, `${rule.label}: "${m[0]}"`, m.index);
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    }
  }

  // 3) 금지어 목록
  const blocklist = loadBlocklist();
  const lower = source.toLowerCase();
  for (const { term } of blocklist) {
    let idx = lower.indexOf(term.toLowerCase());
    while (idx !== -1) {
      pushHit('error', 'blocklist', `금지어 목록에 있는 표현: "${term}"`, idx);
      idx = lower.indexOf(term.toLowerCase(), idx + term.length);
    }
  }

  // 4) TODO/placeholder 같은 미완성 흔적은 경고만
  for (const marker of ['TODO', 'TBD', '작성 예정', 'lorem ipsum']) {
    const at = lower.indexOf(marker.toLowerCase());
    if (at !== -1) pushHit('warning', 'placeholder', `미완성 표시가 남아 있습니다: "${marker}"`, at);
  }

  return { fileLabel, errors, warnings };
}

// ---------------------------------------------------------------------------
// 실행
// ---------------------------------------------------------------------------
function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');

  if (!existsSync(POSTS_DIR)) {
    console.error(color.red(`글 디렉터리가 없습니다: ${POSTS_DIR}`));
    process.exit(1);
  }

  const files = readdirSync(POSTS_DIR)
    .filter((name) => /\.mdx?$/.test(name))
    .sort();

  const results = files.map((name) =>
    scanFile(path.join(POSTS_DIR, name), `src/content/posts/${name}`),
  );

  const totalErrors = results.reduce((n, r) => n + r.errors.length, 0);
  const totalWarnings = results.reduce((n, r) => n + r.warnings.length, 0);
  const blocklist = loadBlocklist();

  if (json) {
    console.log(JSON.stringify({ results, totalErrors, totalWarnings, blocklistCount: blocklist.length }, null, 2));
    process.exit(totalErrors > 0 ? 1 : 0);
  }

  console.log(color.bold(`\n📝 글 점검: ${files.length}편`));
  console.log(
    color.dim(
      `   금지어 목록: ${blocklist.length ? `${blocklist.length}개 (${[...new Set(blocklist.map((b) => b.origin))].join(', ')})` : '없음 — 환경변수 BLOG_BLOCKLIST 또는 scripts/blocklist.local 로 추가'}`,
    ),
  );

  for (const result of results) {
    const issues = [...result.errors, ...result.warnings];
    if (!issues.length) {
      console.log(`${color.green('✓')} ${result.fileLabel}`);
      continue;
    }
    console.log(`${result.errors.length ? color.red('✗') : color.yellow('!')} ${result.fileLabel}`);
    for (const issue of issues) {
      const tag =
        issue.level === 'error'
          ? color.red('error  ')
          : color.yellow('warning');
      console.log(`   ${tag} ${color.dim(`${issue.line}:${issue.column}`)} [${issue.ruleId}] ${issue.message}`);
    }
  }

  console.log('');
  if (totalErrors > 0) {
    console.log(color.red(`결과: error ${totalErrors}개 · warning ${totalWarnings}개 → 머지를 막습니다.`));
    process.exit(1);
  }
  console.log(color.green(`결과: error 0개 · warning ${totalWarnings}개 → 통과`));
}

main();
