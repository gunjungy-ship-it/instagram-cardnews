// Instagram API (Instagram 로그인 방식) 게시 클라이언트
// 흐름: 이미지별 컨테이너(is_carousel_item) → 상태 FINISHED 대기 → CAROUSEL 컨테이너 → 대기 → media_publish

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class InstagramClient {
  constructor({
    userId,
    accessToken,
    baseUrl = 'https://graph.instagram.com/v23.0',
    fetchImpl = fetch,
    pollIntervalMs = 3000,
    pollTimeoutMs = 120000,
    log = () => {},
  }) {
    if (!userId || !accessToken) throw new Error('IG_USER_ID / IG_ACCESS_TOKEN 이 .env에 필요합니다.');
    Object.assign(this, { userId, accessToken, baseUrl, fetchImpl, pollIntervalMs, pollTimeoutMs, log });
  }

  async request(method, path, params = {}) {
    const url = new URL(`${this.baseUrl}/${path}`);
    const body = new URLSearchParams({ ...params, access_token: this.accessToken });
    let res;
    if (method === 'GET') {
      body.forEach((v, k) => url.searchParams.set(k, v));
      res = await this.fetchImpl(url, { method });
    } else {
      res = await this.fetchImpl(url, { method, body });
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const e = data.error || {};
      throw new Error(`Instagram API ${method} ${path} 실패: ${e.message || res.status} (code ${e.code ?? '-'}, subcode ${e.error_subcode ?? '-'})`);
    }
    return data;
  }

  // graph.facebook.com(통합 로그인)과 graph.instagram.com(Instagram 로그인) 모두에서 동작하도록
  // /me 대신 IG 사용자 ID로 직접 조회한다. (Facebook 토큰의 /me는 IG 계정이 아니라 FB/시스템 사용자)
  me() {
    return this.request('GET', this.userId, { fields: 'id,username,media_count' });
  }

  publishingLimit() {
    return this.request('GET', `${this.userId}/content_publishing_limit`, { fields: 'quota_usage,config' });
  }

  async waitUntilFinished(containerId) {
    const start = Date.now();
    for (;;) {
      const { status_code, status } = await this.request('GET', containerId, { fields: 'status_code,status' });
      if (status_code === 'FINISHED') return;
      if (status_code === 'ERROR' || status_code === 'EXPIRED') {
        throw new Error(`컨테이너 ${containerId} 처리 실패: ${status_code} ${status || ''}`);
      }
      if (Date.now() - start > this.pollTimeoutMs) throw new Error(`컨테이너 ${containerId} 처리 시간 초과`);
      await sleep(this.pollIntervalMs);
    }
  }

  async publishImages(imageUrls, caption = '') {
    if (!imageUrls.length) throw new Error('이미지가 없습니다.');
    let creationId;
    if (imageUrls.length === 1) {
      ({ id: creationId } = await this.request('POST', `${this.userId}/media`, { image_url: imageUrls[0], caption }));
    } else {
      const children = [];
      for (const [i, image_url] of imageUrls.entries()) {
        const { id } = await this.request('POST', `${this.userId}/media`, { image_url, is_carousel_item: 'true' });
        this.log(`  이미지 ${i + 1}/${imageUrls.length} 컨테이너 ${id}`);
        children.push(id);
      }
      for (const id of children) await this.waitUntilFinished(id);
      ({ id: creationId } = await this.request('POST', `${this.userId}/media`, {
        media_type: 'CAROUSEL',
        children: children.join(','),
        caption,
      }));
    }
    this.log(`  게시 컨테이너 ${creationId}`);
    await this.waitUntilFinished(creationId);
    const { id: mediaId } = await this.request('POST', `${this.userId}/media_publish`, { creation_id: creationId });
    const { permalink } = await this.request('GET', mediaId, { fields: 'permalink' });
    return { mediaId, permalink };
  }
}

export function clientFromEnv(opts = {}) {
  return new InstagramClient({
    userId: process.env.IG_USER_ID,
    accessToken: process.env.IG_ACCESS_TOKEN,
    baseUrl: process.env.IG_API_BASE_URL || undefined,
    ...opts,
  });
}
