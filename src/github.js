import { execFileSync } from 'node:child_process';

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

export function parseRepo(remoteUrl) {
  const m = remoteUrl.match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/);
  if (!m) throw new Error(`GitHub 원격 주소를 해석하지 못했습니다: ${remoteUrl}`);
  return `${m[1]}/${m[2]}`;
}

export function repoSlug() {
  return process.env.GITHUB_REPO || parseRepo(git(['remote', 'get-url', 'origin']));
}

// 커밋 SHA 고정 URL → raw.githubusercontent 캐시(약 5분) 때문에 옛 이미지가 올라가는 문제 방지
export function rawUrl(repo, sha, filePath) {
  return `https://raw.githubusercontent.com/${repo}/${sha}/${filePath.replaceAll('\\', '/')}`;
}

export function commitAndPush(dir, message) {
  git(['add', '--', dir]);
  const staged = git(['diff', '--cached', '--name-only', '--', dir]);
  if (staged) git(['commit', '-m', message, '--', dir]);
  git(['push', 'origin', 'HEAD']);
  return Boolean(staged);
}

// 카드 폴더의 이미지가 커밋되어 있고 원격에 푸시되었는지 확인한 뒤 그 커밋 SHA를 돌려준다
export function pushedShaFor(dir) {
  const dirty = git(['status', '--porcelain', '--', dir])
    .split('\n')
    .filter((l) => l && !l.endsWith('published.json'));
  if (dirty.length) throw new Error(`${dir}에 커밋되지 않은 변경이 있습니다. 먼저 push 하세요.\n${dirty.join('\n')}`);
  const sha = git(['log', '-1', '--format=%H', '--', dir]);
  if (!sha) throw new Error(`${dir}이 아직 커밋되지 않았습니다. 먼저 push 하세요.`);
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  try {
    git(['merge-base', '--is-ancestor', sha, `origin/${branch}`]);
  } catch {
    throw new Error(`커밋 ${sha.slice(0, 7)}이 아직 GitHub에 푸시되지 않았습니다. 먼저 push 하세요.`);
  }
  return sha;
}

export async function checkImageUrls(urls, fetchImpl = fetch) {
  const problems = [];
  for (const url of urls) {
    const res = await fetchImpl(url, { method: 'HEAD' });
    const type = res.headers.get('content-type') || '';
    if (!res.ok) problems.push(`${res.status} ${url}`);
    else if (!type.startsWith('image/jpeg')) problems.push(`JPEG 아님(${type}) ${url}`);
  }
  return problems;
}
