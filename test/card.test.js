import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateCard, cardDir, slideFileName, SAMPLE_CARD } from '../src/card.js';
import { parseRepo, rawUrl, checkImageUrls } from '../src/github.js';
import { slideHtml, richText } from '../src/template.js';

test('샘플 카드는 유효', () => {
  assert.deepEqual(validateCard(SAMPLE_CARD), []);
});

test('슬라이드 0장 / 11장 / 제목 누락 / 해시태그 과다 검출', () => {
  assert.equal(validateCard({ slides: [] }).length, 1);
  assert.match(validateCard({ slides: Array(11).fill({ title: 'a' }) })[0], /최대 10장/);
  assert.match(validateCard({ slides: [{}] })[0], /title/);
  const caption = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ');
  assert.match(validateCard({ slides: [{ title: 'a' }], caption })[0], /해시태그/);
});

test('슬러그 검증과 파일명', () => {
  assert.throws(() => cardDir('../x'));
  assert.throws(() => cardDir('한글'));
  assert.equal(slideFileName(0), '01.jpg');
  assert.equal(slideFileName(9), '10.jpg');
});

test('GitHub 원격 주소 → owner/repo, SHA 고정 raw URL', () => {
  assert.equal(parseRepo('https://github.com/a/b.git'), 'a/b');
  assert.equal(parseRepo('git@github.com:a/b.git'), 'a/b');
  assert.equal(rawUrl('a/b', 'abc', 'cards\\s\\01.jpg'), 'https://raw.githubusercontent.com/a/b/abc/cards/s/01.jpg');
});

test('이미지 URL 확인: 404와 JPEG 아님 검출', async () => {
  const fake = async (url) => ({
    ok: !url.includes('404'),
    status: url.includes('404') ? 404 : 200,
    headers: { get: () => (url.endsWith('.png') ? 'image/png' : 'image/jpeg') },
  });
  const p = await checkImageUrls(['https://x/1.jpg', 'https://x/404.jpg', 'https://x/2.png'], fake);
  assert.equal(p.length, 2);
});

test('템플릿: HTML 이스케이프와 강조', () => {
  assert.equal(richText('<b>**강조**\n줄'), '&lt;b&gt;<span class="hl">강조</span><br>줄');
  const html = slideHtml(SAMPLE_CARD, SAMPLE_CARD.slides[1], 1, 4);
  assert.match(html, /2 \/ 4/);
  assert.match(html, /첫 번째 포인트/);
});
