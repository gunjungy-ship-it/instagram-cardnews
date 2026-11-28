import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

export const CARDS_DIR = 'cards';
export const MAX_SLIDES = 10; // Instagram API 캐러셀 최대 10장
export const MAX_CAPTION = 2200;
export const MAX_HASHTAGS = 30;

export function cardDir(slug) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
    throw new Error(`슬러그는 영문 소문자/숫자/하이픈만 사용: "${slug}" (예: 2026-12-01-mbti-cafe)`);
  }
  return path.join(CARDS_DIR, slug);
}

export function slideFileName(i) {
  return `${String(i + 1).padStart(2, '0')}.jpg`;
}

export function validateCard(card) {
  const errors = [];
  if (!Array.isArray(card.slides) || card.slides.length === 0) errors.push('slides가 비어 있습니다.');
  else if (card.slides.length > MAX_SLIDES) errors.push(`슬라이드는 최대 ${MAX_SLIDES}장입니다 (현재 ${card.slides.length}).`);
  card.slides?.forEach((s, i) => {
    if (!s.title) errors.push(`${i + 1}번 슬라이드에 title이 없습니다.`);
  });
  const caption = card.caption ?? '';
  if (caption.length > MAX_CAPTION) errors.push(`캡션은 ${MAX_CAPTION}자 이하 (현재 ${caption.length}).`);
  const tags = caption.match(/#[^\s#]+/g) || [];
  if (tags.length > MAX_HASHTAGS) errors.push(`해시태그는 ${MAX_HASHTAGS}개 이하 (현재 ${tags.length}).`);
  return errors;
}

export async function loadCard(dir) {
  const file = path.join(dir, 'card.json');
  if (!existsSync(file)) throw new Error(`${file} 이 없습니다.`);
  const card = JSON.parse(await readFile(file, 'utf8'));
  const errors = validateCard(card);
  if (errors.length) throw new Error(`card.json 오류:\n - ${errors.join('\n - ')}`);
  return card;
}

export const SAMPLE_CARD = {
  handle: '@your_instagram',
  caption: '카드뉴스 캡션을 여기에 작성하세요.\n\n#카드뉴스 #정보',
  theme: { bg: '#FFF8EC', accent: '#FF6B35' },
  slides: [
    { type: 'cover', kicker: '오늘의 정보', title: '표지 제목을\n**두 줄로**', subtitle: '부제목 한 줄' },
    { num: '01', title: '첫 번째 포인트', body: '본문 내용.\n**강조**는 별표 두 개로 감싸기.' },
    { num: '02', title: '두 번째 포인트', body: '본문 내용' },
    { type: 'end', title: '도움이 됐다면\n저장해 두세요', body: '다음 카드뉴스도 기대해 주세요!' },
  ],
};

export async function createCard(slug) {
  const dir = cardDir(slug);
  if (existsSync(path.join(dir, 'card.json'))) throw new Error(`${dir} 이미 존재합니다.`);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'card.json'), JSON.stringify(SAMPLE_CARD, null, 2) + '\n');
  return dir;
}

export async function readPublished(dir) {
  const f = path.join(dir, 'published.json');
  return existsSync(f) ? JSON.parse(await readFile(f, 'utf8')) : null;
}

export async function writePublished(dir, info) {
  await writeFile(path.join(dir, 'published.json'), JSON.stringify(info, null, 2) + '\n');
}
