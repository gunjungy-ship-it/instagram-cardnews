# instagram-cardnews

카드뉴스 자동화: **card.json 작성 → JPEG 렌더 → GitHub 저장 → Instagram 캐러셀 게시**

```
cards/<slug>/card.json   ← 내용(캡션, 슬라이드)
cards/<slug>/01.jpg ...  ← 렌더 결과 (1080x1350, 4:5) — GitHub에 커밋
cards/<slug>/published.json ← 게시 기록 (중복 게시 방지)
```

Instagram API는 이미지를 **공개 URL**로만 받으므로 이 레포는 public이어야 합니다.
게시할 때는 `https://raw.githubusercontent.com/<owner>/<repo>/<커밋SHA>/cards/<slug>/01.jpg` 처럼
커밋 SHA로 고정된 URL을 사용합니다 (raw 캐시 때문에 옛 이미지가 올라가는 문제 방지).

## 설치

```bash
npm install
cp .env.example .env   # IG_USER_ID, IG_ACCESS_TOKEN 입력
```

렌더링은 PC에 설치된 Chrome/Edge를 사용합니다 (puppeteer-core).

## 사용법

```bash
npm start --silent -- new 2026-12-01-mbti-cafe      # 샘플 card.json 생성
# card.json 수정
npm start --silent -- render 2026-12-01-mbti-cafe   # 01.jpg ~ 생성 → 이미지 확인
npm start --silent -- push 2026-12-01-mbti-cafe     # 커밋 + GitHub 푸시
npm start --silent -- urls 2026-12-01-mbti-cafe     # 공개 URL 출력 + 접근 확인
npm start --silent -- publish 2026-12-01-mbti-cafe --dry-run
npm start --silent -- publish 2026-12-01-mbti-cafe  # 인스타 게시
npm start --silent -- list                          # 카드 목록/게시 상태
npm start --silent -- me                            # 토큰 확인 + 24시간 게시 한도
npm test
```

## card.json

```json
{
  "handle": "@my_account",
  "caption": "캡션 본문\n\n#해시태그 #최대30개",
  "theme": { "bg": "#FFF8EC", "text": "#1F1F1F", "accent": "#FF6B35", "sub": "#6B6B6B" },
  "slides": [
    { "type": "cover", "kicker": "작은 머리말", "title": "표지 제목\n**강조**", "subtitle": "부제" },
    { "num": "01", "title": "본문 제목", "body": "본문\n**강조**" },
    { "type": "end", "title": "마무리", "body": "저장/팔로우 유도 문구" }
  ]
}
```

- `type`: `cover` / `content`(기본) / `end`
- `\n` 줄바꿈, `**텍스트**` 포인트 색 강조
- 슬라이드 최대 10장, 캡션 2200자, 해시태그 30개

## Instagram API 준비 (최초 1회)

1. 인스타그램 계정을 **프로페셔널 계정(크리에이터/비즈니스)** 으로 전환
2. developers.facebook.com → 앱(기존 앱 또는 새 앱)에 이용 사례 **Instagram API (Instagram 로그인으로 API 설정)** 추가
3. 권한 `instagram_business_basic`, `instagram_business_content_publish`
4. 앱 역할에 인스타 계정을 **Instagram 테스터**로 추가 → 인스타 설정에서 초대 수락
5. "액세스 토큰 생성"에서 계정 토큰 발급 → `.env`의 `IG_ACCESS_TOKEN`, `IG_USER_ID`
6. `npm start --silent -- me` 로 확인

장기 토큰은 약 60일 유효합니다.

## 제한 사항

- 이미지 JPEG만 지원, 캐러셀 최대 10장, 24시간 게시 100건
- 캐러셀 이미지는 첫 장 비율로 잘리므로 모든 장을 같은 크기(1080x1350)로 렌더
