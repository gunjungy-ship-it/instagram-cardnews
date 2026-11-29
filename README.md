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

신규 Meta 앱은 "Instagram 로그인으로 API 설정"을 쓸 수 없고 **통합 로그인(비즈니스용 Facebook 로그인)** 만 됩니다.
이 방식은 `EAA…` 토큰을 주며 API 주소는 `https://graph.facebook.com/v23.0` 입니다. Facebook 페이지는 필요 없습니다.

1. developers.facebook.com → 앱 → 이용 사례 **"Instagram에서 메시지 및 콘텐츠 관리"(Instagram API)** 추가 → 맞춤 설정
2. **앱 역할 → 역할**에서 인스타 계정을 **Instagram 테스터**로 추가
3. **테스터 초대 수락** — 모바일 앱에는 메뉴가 없고, **웹(instagram.com)에서 초대받은 계정으로 로그인했을 때만**
   `instagram.com/accounts/manage_access/` 에 "테스터 초대" 탭이 보입니다 → 수락
   (웹에서 다른 계정으로 로그인돼 있으면 ≡ 더 보기 → **프로필 전환** 으로 로그인)
4. 이용 사례 화면 **1. 앱 구성 → 새로운 구성 만들기 → 템플릿으로 만들기**
   (시스템 사용자 액세스 토큰, **만료 없음**, 자산 = Instagram 계정)
5. **2. 액세스 토큰 생성 → 계정 추가** → **토큰 생성** → 팝업에서 "Instagram으로 계속하기"
   - 개인 계정이면 여기서 **프로페셔널 계정(크리에이터/비즈니스) 전환**을 요구함 → 전환
   - 자산 선택(비즈니스 포트폴리오 자동 생성) → Continue → 권한 확인 → Save
     ("Allow access to messages"는 끄면 Save가 비활성화되므로 켠 채로 저장)
   - 토큰은 대시보드에 표시되지 않고, 팝업이 이동하는 주소
     `developers.facebook.com/tools/explorer/callback/#access_token=…` 의 해시에 담겨 옵니다.
6. `.env`: `IG_USER_ID`(대시보드에 표시되는 IG 계정 ID), `IG_ACCESS_TOKEN`, `IG_API_BASE_URL=https://graph.facebook.com/v23.0`
7. `npm start --silent -- me` 로 확인 (계정 ID/username/media_count + 게시 한도)

Instagram 로그인 방식(`IGAA…` 토큰)이라면 `IG_API_BASE_URL=https://graph.instagram.com/v23.0` 를 쓰고, 장기 토큰은 약 60일 유효합니다.

## 제한 사항

- 이미지 JPEG만 지원, 캐러셀 최대 10장, 24시간 게시 100건
- 캐러셀 이미지는 첫 장 비율로 잘리므로 모든 장을 같은 크기(1080x1350)로 렌더
