import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InstagramClient } from '../src/instagram-api.js';

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init) => {
    const u = new URL(url);
    const params = init.method === 'GET' ? Object.fromEntries(u.searchParams) : Object.fromEntries(init.body);
    const call = { method: init.method, path: u.pathname.replace('/v23.0/', ''), params };
    calls.push(call);
    const body = handler(call, calls);
    return { ok: !body.error, status: body.error ? 400 : 200, json: async () => body };
  };
  return { impl, calls };
}

const client = (fetchImpl) =>
  new InstagramClient({ userId: 'U1', accessToken: 'tok', fetchImpl, pollIntervalMs: 1 });

test('캐러셀: 아이템 컨테이너 → CAROUSEL → 게시 순서', async () => {
  let n = 0;
  const { impl, calls } = fakeFetch((c) => {
    if (c.method === 'POST' && c.path === 'U1/media') return { id: `C${++n}` };
    if (c.method === 'POST' && c.path === 'U1/media_publish') return { id: 'M1' };
    if (c.params.fields === 'status_code,status') return { status_code: 'FINISHED' };
    if (c.params.fields === 'permalink') return { permalink: 'https://instagram.com/p/x' };
    return {};
  });
  const r = await client(impl).publishImages(['https://a/1.jpg', 'https://a/2.jpg'], '캡션');
  assert.deepEqual(r, { mediaId: 'M1', permalink: 'https://instagram.com/p/x' });

  const posts = calls.filter((c) => c.method === 'POST');
  assert.equal(posts[0].params.is_carousel_item, 'true');
  assert.equal(posts[1].params.image_url, 'https://a/2.jpg');
  assert.equal(posts[2].params.media_type, 'CAROUSEL');
  assert.equal(posts[2].params.children, 'C1,C2');
  assert.equal(posts[2].params.caption, '캡션');
  assert.equal(posts[3].params.creation_id, 'C3');
  assert.ok(calls.every((c) => c.params.access_token === 'tok'));
});

test('단일 이미지는 캐러셀 없이 바로 게시', async () => {
  const { impl, calls } = fakeFetch((c) => {
    if (c.path === 'U1/media') return { id: 'C1' };
    if (c.path === 'U1/media_publish') return { id: 'M1' };
    if (c.params.fields === 'status_code,status') return { status_code: 'FINISHED' };
    return { permalink: 'p' };
  });
  await client(impl).publishImages(['https://a/1.jpg'], 'cap');
  const create = calls.find((c) => c.path === 'U1/media');
  assert.equal(create.params.caption, 'cap');
  assert.equal(create.params.is_carousel_item, undefined);
});

test('IN_PROGRESS면 FINISHED까지 폴링', async () => {
  let polls = 0;
  const { impl } = fakeFetch((c) => {
    if (c.path === 'U1/media') return { id: 'C1' };
    if (c.path === 'U1/media_publish') return { id: 'M1' };
    if (c.params.fields === 'status_code,status') return { status_code: ++polls < 3 ? 'IN_PROGRESS' : 'FINISHED' };
    return { permalink: 'p' };
  });
  await client(impl).publishImages(['https://a/1.jpg']);
  assert.equal(polls, 3);
});

test('컨테이너 ERROR면 게시하지 않고 실패', async () => {
  const { impl, calls } = fakeFetch((c) => {
    if (c.path === 'U1/media') return { id: 'C1' };
    if (c.params.fields === 'status_code,status') return { status_code: 'ERROR', status: 'bad image' };
    return {};
  });
  await assert.rejects(client(impl).publishImages(['https://a/1.jpg']), /ERROR/);
  assert.ok(!calls.some((c) => c.path === 'U1/media_publish'));
});

test('API 에러 메시지 전달', async () => {
  const { impl } = fakeFetch(() => ({ error: { message: 'Invalid token', code: 190 } }));
  await assert.rejects(client(impl).me(), /Invalid token.*code 190/);
});

test('토큰 없으면 생성 실패', () => {
  assert.throws(() => new InstagramClient({ userId: '', accessToken: '' }), /IG_ACCESS_TOKEN/);
});
