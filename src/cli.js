import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { CARDS_DIR, cardDir, createCard, loadCard, slideFileName, readPublished, writePublished } from './card.js';
import { commitAndPush, pushedShaFor, rawUrl, repoSlug, checkImageUrls } from './github.js';
import { clientFromEnv } from './instagram-api.js';

const HELP = `사용법: npm start --silent -- <명령> [슬러그] [옵션]

  new <slug>              cards/<slug>/card.json 샘플 생성
  render <slug>           card.json → 01.jpg, 02.jpg ... (1080x1350 JPEG)
  push <slug>             카드 폴더 커밋 + GitHub 푸시
  urls <slug>             인스타에 넘길 공개 이미지 URL 출력 + 접근 확인
  publish <slug>          인스타그램에 캐러셀 게시 (--dry-run: 확인만, --force: 재게시 허용)
  list                    카드 목록과 게시 상태
  me                      토큰/계정 확인 + 24시간 게시 한도
`;

async function imageUrlsFor(slug) {
  const dir = cardDir(slug);
  const card = await loadCard(dir);
  const files = card.slides.map((_, i) => path.join(dir, slideFileName(i)));
  const missing = files.filter((f) => !existsSync(f));
  if (missing.length) throw new Error(`이미지가 없습니다. 먼저 render 하세요: ${missing.join(', ')}`);
  const sha = pushedShaFor(dir);
  const repo = repoSlug();
  return { dir, card, sha, urls: files.map((f) => rawUrl(repo, sha, f)) };
}

async function main(argv) {
  const [cmd, slug, ...rest] = argv;
  const flags = new Set(rest.filter((a) => a.startsWith('--')));
  const needSlug = () => {
    if (!slug) throw new Error(`슬러그가 필요합니다.\n\n${HELP}`);
  };

  switch (cmd) {
    case 'new': {
      needSlug();
      const dir = await createCard(slug);
      console.log(`생성: ${dir}/card.json — 내용을 수정한 뒤 render 하세요.`);
      break;
    }
    case 'render': {
      needSlug();
      const { renderCard } = await import('./render.js');
      const files = await renderCard(cardDir(slug));
      console.log(`렌더 완료 (${files.length}장):\n${files.map((f) => '  ' + f).join('\n')}`);
      break;
    }
    case 'push': {
      needSlug();
      const dir = cardDir(slug);
      await loadCard(dir);
      const committed = commitAndPush(dir, `card: ${slug}`);
      console.log(committed ? `커밋 및 푸시 완료: ${dir}` : `변경 없음, 푸시만 수행: ${dir}`);
      break;
    }
    case 'urls': {
      needSlug();
      const { urls } = await imageUrlsFor(slug);
      urls.forEach((u) => console.log(u));
      const problems = await checkImageUrls(urls);
      console.log(problems.length ? `\n접근 불가:\n${problems.join('\n')}` : `\n모든 이미지 접근 확인 (${urls.length}장)`);
      if (problems.length) process.exitCode = 1;
      break;
    }
    case 'publish': {
      needSlug();
      const { dir, card, sha, urls } = await imageUrlsFor(slug);
      const prev = await readPublished(dir);
      if (prev && !flags.has('--force')) {
        throw new Error(`이미 게시됨: ${prev.permalink} (${prev.publishedAt}). 다시 올리려면 --force`);
      }
      const problems = await checkImageUrls(urls);
      if (problems.length) throw new Error(`이미지 URL 접근 불가 (레포가 public인지 확인):\n${problems.join('\n')}`);
      console.log(`이미지 ${urls.length}장 확인 완료 (커밋 ${sha.slice(0, 7)})`);
      console.log(`캡션:\n${card.caption || '(없음)'}\n`);
      if (flags.has('--dry-run')) {
        console.log('--dry-run: 게시하지 않았습니다.');
        break;
      }
      const ig = clientFromEnv({ log: console.log });
      const result = await ig.publishImages(urls, card.caption || '');
      await writePublished(dir, { ...result, commit: sha, images: urls, publishedAt: new Date().toISOString() });
      console.log(`게시 완료: ${result.permalink}`);
      break;
    }
    case 'list': {
      const slugs = existsSync(CARDS_DIR)
        ? (await readdir(CARDS_DIR, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name)
        : [];
      if (!slugs.length) console.log('카드가 없습니다. new <slug>로 만드세요.');
      for (const s of slugs.sort()) {
        const pub = await readPublished(cardDir(s));
        console.log(`${s}\t${pub ? `게시됨 ${pub.permalink}` : '미게시'}`);
      }
      break;
    }
    case 'me': {
      const ig = clientFromEnv();
      console.log(await ig.me());
      console.log(JSON.stringify(await ig.publishingLimit(), null, 2));
      break;
    }
    default:
      console.log(HELP);
  }
}

main(process.argv.slice(2)).catch((e) => {
  console.error(`오류: ${e.message}`);
  process.exitCode = 1;
});
