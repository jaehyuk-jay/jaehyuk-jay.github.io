#!/usr/bin/env python3
"""
jay.log OG 이미지 생성기 (선택 도구)
- public/og-default.png (1200×630) 와 공개 글별 public/og/<slug>.png 를 만듭니다.
- 요구 사항: Python 3 + playwright (Chromium). 없으면 사이트는 og-default.png 없이도 동작하지만
  BaseLayout 기본 OG 경로가 /og-default.png 이므로 한 번은 만들어 두는 것을 권장합니다.

사용:
    python3 scripts/generate-og.py
"""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except Exception as exc:  # pragma: no cover
    print("playwright가 필요합니다:", exc)
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "src" / "content" / "posts"
PUBLIC_DIR = ROOT / "public"
OG_DIR = PUBLIC_DIR / "og"

SERIES_NAMES = {
    "ai-automation": "AI 자동화",
    "dev-tools": "개발 도구",
    "automation-infra": "자동화 인프라",
    "cloud-k8s": "클라우드·K8s",
    "web-product": "웹 프로덕트",
    "optimization": "최적화·계산",
    "self-hosting": "셀프 호스팅",
}

FONT_CSS = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
MONO_CSS = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap"

LOGO_SVG = """
<svg width="52" height="52" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="lg" x1="2" y1="1" x2="30" y2="31" gradientUnits="userSpaceOnUse">
      <stop stop-color="#12837A"/><stop offset="0.55" stop-color="#0F766E"/><stop offset="1" stop-color="#0B4F4A"/>
    </linearGradient>
  </defs>
  <rect x="0.5" y="0.5" width="31" height="31" rx="9" fill="url(#lg)"/>
  <rect x="0.5" y="0.5" width="31" height="31" rx="9" stroke="rgba(255,255,255,0.14)"/>
  <circle cx="19.4" cy="7.4" r="2.1" fill="#FCD34D"/>
  <path d="M19 12.2V20.4C19 23.9 16.8 25.7 13.7 25.7C11.9 25.7 10.5 25.1 9.4 24.1" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>
</svg>
"""


def page_html(eyebrow: str, title_lines: list[str], meta: str, footer: str) -> str:
    lines = "<br/>".join(html.escape(line) for line in title_lines)
    size = 66 if max(len(line) for line in title_lines) <= 17 else 58
    return f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"/>
<link rel="stylesheet" href="{FONT_CSS}"/>
<link rel="stylesheet" href="{MONO_CSS}"/>
<style>
  * {{ box-sizing: border-box; margin: 0; }}
  html, body {{ width: 1200px; height: 630px; overflow: hidden; }}
  body {{
    font-family: 'Pretendard Variable', Pretendard, system-ui, sans-serif;
    background:
      radial-gradient(620px 430px at 84% 14%, rgba(94,234,212,.24), transparent 70%),
      radial-gradient(520px 380px at 4% 96%, rgba(245,158,11,.16), transparent 70%),
      linear-gradient(155deg, #0c1a1e 0%, #0d1117 58%, #0e1a33 100%);
    color: #f4f4f5; position: relative; letter-spacing: -0.02em;
  }}
  .grid {{
    position: absolute; inset: 0;
    background-image:
      radial-gradient(rgba(234,246,244,.16) 1px, transparent 1.4px),
      linear-gradient(to right, rgba(234,246,244,.055) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(234,246,244,.055) 1px, transparent 1px);
    background-size: 22px 22px, 88px 88px, 88px 88px;
    background-position: 0 0, 12px 12px, 12px 12px;
    mask-image: radial-gradient(125% 115% at 50% 42%, #000 40%, transparent 100%);
    -webkit-mask-image: radial-gradient(125% 115% at 50% 42%, #000 40%, transparent 100%);
    opacity: .8;
  }}
  .topo {{ position: absolute; right: -40px; top: 40px; width: 560px; height: 560px; opacity: .95; }}
  .wrap {{ position: absolute; inset: 0; padding: 56px 64px 52px; display: flex; flex-direction: column; }}
  .brand {{ display: flex; align-items: center; gap: 14px; font-family: 'JetBrains Mono', monospace; font-size: 26px; font-weight: 600; color: #eaf6f4; }}
  .brand .dot {{ color: #fbbf24; }}
  .eyebrow {{ margin-top: 62px; display: inline-flex; align-items: center; gap: 10px; font-size: 24px; font-weight: 600; color: #5eead4; width: fit-content; }}
  .eyebrow::before {{ content: ''; width: 10px; height: 10px; border-radius: 50%; background: #fbbf24; box-shadow: 0 0 0 6px rgba(251,191,36,.14); }}
  h1 {{ margin-top: 20px; max-width: 900px; font-size: {size}px; font-weight: 800; line-height: 1.24; letter-spacing: -0.03em; color: #ffffff; text-wrap: balance; }}
  .meta {{ margin-top: 26px; font-family: 'JetBrains Mono', monospace; font-size: 21px; color: #a6a9b4; }}
  .foot {{ margin-top: auto; display: flex; align-items: center; justify-content: space-between; font-family: 'JetBrains Mono', monospace; font-size: 20px; color: #8f95a3; }}
  .foot .tag {{ display: inline-flex; align-items: center; gap: 8px; color: #eaf6f4; font-family: 'Pretendard Variable', Pretendard, sans-serif; font-size: 21px; font-weight: 600; }}
  .foot .tag i {{ width: 8px; height: 8px; border-radius: 50%; background: #5eead4; }}
</style></head>
<body>
  <div class="grid"></div>
  <svg class="topo" viewBox="0 0 560 560" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="300" cy="280" r="210" stroke="rgba(234,246,244,.18)" stroke-dasharray="6 10"/>
    <circle cx="300" cy="280" r="140" stroke="rgba(234,246,244,.12)"/>
    <path d="M90 340 C 170 340, 190 270, 280 270" stroke="#5eead4" stroke-width="3" stroke-dasharray="8 8" opacity=".85"/>
    <path d="M320 270 C 400 270, 410 360, 490 360" stroke="#5eead4" stroke-width="3" stroke-dasharray="8 8" opacity=".85"/>
    <rect x="170" y="200" width="220" height="140" rx="30" fill="#12242b" stroke="#5eead4" stroke-opacity=".6" stroke-width="2.5"/>
    <circle cx="206" cy="240" r="8" fill="#5eead4"/><circle cx="232" cy="240" r="8" fill="rgba(234,246,244,.25)"/><circle cx="258" cy="240" r="8" fill="rgba(234,246,244,.25)"/>
    <rect x="206" y="272" width="130" height="13" rx="6" fill="rgba(234,246,244,.45)"/>
    <rect x="206" y="298" width="86" height="12" rx="6" fill="rgba(234,246,244,.26)"/>
    <circle cx="90" cy="340" r="13" fill="#fbbf24"/>
    <circle cx="490" cy="360" r="13" fill="#5eead4"/>
    <circle cx="280" cy="270" r="6" fill="#fbbf24"/>
    <circle cx="420" cy="316" r="6" fill="#fbbf24"/>
  </svg>
  <div class="wrap">
    <div class="brand">{LOGO_SVG}<span>jay<span class="dot">.</span>log</span></div>
    <div class="eyebrow">{html.escape(eyebrow)}</div>
    <h1>{lines}</h1>
    <div class="meta">{html.escape(meta)}</div>
    <div class="foot">
      <span>jaehyuk-jay.github.io</span>
      <span class="tag"><i></i>{html.escape(footer)}</span>
    </div>
  </div>
</body></html>"""


def parse_frontmatter(text: str) -> dict[str, str]:
    match = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?", text, re.S)
    data: dict[str, str] = {}
    if not match:
        return data
    for line in match.group(1).splitlines():
        kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", line)
        if not kv:
            continue
        key, value = kv.group(1), kv.group(2).strip()
        if value.startswith('"') and value.endswith('"'):
            value = value[1:-1].replace('\\"', '"')
        elif value.startswith("'") and value.endswith("'"):
            value = value[1:-1]
        data[key] = value
    return data


def split_title(title: str, limit: int = 16) -> list[str]:
    """제목을 2~3줄로 자연스럽게 나눈다 (공백 기준)."""
    if len(title) <= limit:
        return [title]
    words = title.split(" ")
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) > limit and current:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    if len(lines) > 3:
        lines = [lines[0], " ".join(lines[1:-1]), lines[-1]]
    return lines


def main() -> None:
    OG_DIR.mkdir(parents=True, exist_ok=True)
    jobs: list[tuple[Path, str, list[str], str, str]] = [
        (
            PUBLIC_DIR / "og-default.png",
            "기술 블로그 · 경험담",
            ["인프라를 만들고,", "귀찮은 걸 자동화하며", "겪은 기록."],
            "Go · Kubernetes · Cloud · AI Agent · Troubleshooting",
            "AI 초안 + 사람 검수",
        )
    ]

    if POSTS_DIR.exists():
        for path in sorted(POSTS_DIR.glob("*.md")):
            fm = parse_frontmatter(path.read_text(encoding="utf-8"))
            if fm.get("draft", "false").lower() == "true":
                continue
            title = fm.get("title", path.stem)
            series = SERIES_NAMES.get(fm.get("series", ""), "기록")
            date = fm.get("pubDate", "")
            date_label = date.replace("-", ".") if date else ""
            jobs.append(
                (
                    OG_DIR / f"{path.stem}.png",
                    series,
                    split_title(title),
                    f"{date_label} · jay.log",
                    "경험담 · 설계 회고",
                )
            )

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        context = browser.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page = context.new_page()
        for out_path, eyebrow, lines, meta, footer in jobs:
            page.set_content(page_html(eyebrow, lines, meta, footer), wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(250)
            page.screenshot(path=str(out_path))
            print("saved", out_path.relative_to(ROOT))
        browser.close()


if __name__ == "__main__":
    main()
