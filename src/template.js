// 카드 한 장의 HTML을 만든다. 1080x1350 (인스타 4:5 세로 비율)
export const WIDTH = 1080;
export const HEIGHT = 1350;

export const DEFAULT_THEME = {
  bg: '#FFF8EC',
  text: '#1F1F1F',
  accent: '#FF6B35',
  sub: '#6B6B6B',
  font: "'Pretendard', 'Malgun Gothic', '맑은 고딕', sans-serif",
};

export function escapeHtml(s = '') {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// 줄바꿈 → <br>, **강조** → 포인트 색
export function richText(s = '') {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, '<span class="hl">$1</span>')
    .replace(/\n/g, '<br>');
}

export function slideHtml(card, slide, index, total) {
  const t = { ...DEFAULT_THEME, ...(card.theme || {}) };
  const type = slide.type || (index === 0 ? 'cover' : 'content');
  const handle = card.handle ? `<div class="handle">${escapeHtml(card.handle)}</div>` : '';
  const page = type === 'cover' ? '' : `<div class="page">${index + 1} / ${total}</div>`;

  let inner;
  if (type === 'cover') {
    inner = `
      ${slide.kicker ? `<div class="kicker">${richText(slide.kicker)}</div>` : ''}
      <h1 class="cover-title">${richText(slide.title)}</h1>
      ${slide.subtitle ? `<p class="cover-sub">${richText(slide.subtitle)}</p>` : ''}
      <div class="swipe">밀어서 보기 →</div>`;
  } else if (type === 'end') {
    inner = `
      <h2 class="end-title">${richText(slide.title)}</h2>
      ${slide.body ? `<p class="body center">${richText(slide.body)}</p>` : ''}
      <div class="cta">저장 · 공유 · 팔로우</div>`;
  } else {
    inner = `
      ${slide.num != null ? `<div class="num">${escapeHtml(slide.num)}</div>` : ''}
      <h2 class="title">${richText(slide.title)}</h2>
      <div class="bar"></div>
      ${slide.body ? `<p class="body">${richText(slide.body)}</p>` : ''}`;
  }

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; }
  body { background: ${t.bg}; color: ${t.text}; font-family: ${t.font};
         word-break: keep-all; overflow-wrap: break-word; }
  .wrap { position: relative; width: 100%; height: 100%; padding: 120px 100px;
          display: flex; flex-direction: column; justify-content: center; }
  .wrap.cover, .wrap.end { align-items: center; text-align: center; }
  .hl { color: ${t.accent}; }
  .kicker { font-size: 40px; font-weight: 700; color: ${t.accent}; margin-bottom: 40px; }
  .cover-title { font-size: 104px; font-weight: 800; line-height: 1.25; letter-spacing: -2px; }
  .cover-sub { font-size: 44px; color: ${t.sub}; margin-top: 48px; line-height: 1.5; }
  .swipe { position: absolute; bottom: 110px; font-size: 34px; color: ${t.sub}; }
  .num { font-size: 120px; font-weight: 800; color: ${t.accent}; line-height: 1; margin-bottom: 30px; }
  .title { font-size: 76px; font-weight: 800; line-height: 1.3; letter-spacing: -1px; }
  .bar { width: 120px; height: 10px; background: ${t.accent}; margin: 56px 0; border-radius: 5px; }
  .body { font-size: 46px; line-height: 1.65; }
  .body.center { margin-top: 48px; }
  .end-title { font-size: 84px; font-weight: 800; line-height: 1.3; }
  .cta { margin-top: 80px; padding: 26px 60px; border-radius: 60px; background: ${t.accent};
         color: #fff; font-size: 40px; font-weight: 700; }
  .handle { position: absolute; top: 60px; left: 100px; font-size: 32px; font-weight: 700; color: ${t.sub}; }
  .page { position: absolute; top: 60px; right: 100px; font-size: 32px; color: ${t.sub}; }
  </style></head><body><div class="wrap ${type}">${handle}${page}${inner}</div></body></html>`;
}
