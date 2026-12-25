/**
 * remark-callouts
 * 마크다운 인용문으로 콜아웃을 쓸 수 있게 해 주는 아주 작은 플러그인입니다.
 *
 *   > [!NOTE]
 *   > 본문...
 *
 * 지원 타입: NOTE, TIP, WARNING, DANGER, IMPORTANT(→ warning), QUOTE
 * `> [!NOTE] 첫 문장` 처럼 같은 줄에 이어 써도 됩니다.
 */
const CALLOUT_RE = /^\[!(NOTE|TIP|WARNING|DANGER|IMPORTANT|QUOTE)\]\s*/i;

const TYPE_MAP = {
  note: 'note',
  tip: 'tip',
  warning: 'warning',
  danger: 'danger',
  important: 'warning',
  quote: 'quote',
};

function walk(node) {
  if (!node || !Array.isArray(node.children)) return;

  for (const child of node.children) {
    if (child.type === 'blockquote') {
      const firstPara = child.children.find((c) => c.type === 'paragraph');
      if (firstPara && firstPara.children.length > 0) {
        const first = firstPara.children[0];
        if (first.type === 'text') {
          const match = first.value.match(CALLOUT_RE);
          if (match) {
            const type = TYPE_MAP[match[1].toLowerCase()] ?? 'note';
            first.value = first.value.replace(CALLOUT_RE, '');
            if (!first.value.trim()) firstPara.children.shift();
            if (firstPara.children.length === 0) {
              child.children.splice(child.children.indexOf(firstPara), 1);
            }
            child.data = child.data || {};
            child.data.hName = 'div';
            child.data.hProperties = {
              class: ['callout', `callout-${type}`],
              'data-callout': type,
            };
          }
        }
      }
    }
    walk(child);
  }
}

export default function remarkCallouts() {
  return (tree) => walk(tree);
}
