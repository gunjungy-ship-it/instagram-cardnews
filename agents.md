# 작업 기록

## 2026-11-28 초기 구성

- 네이버 블로그 / Threads 자동화(`naver-blog-harness-notes`)에 이어 인스타 카드뉴스 자동화용 레포 생성
- 구성: `src/template.js`(HTML 템플릿), `src/render.js`(puppeteer-core + 로컬 Chrome/Edge로 JPEG 렌더),
  `src/github.js`(커밋/푸시, SHA 고정 raw URL), `src/instagram-api.js`(캐러셀 게시 + 컨테이너 상태 폴링), `src/cli.js`
- 런타임: Node.js (이 PC엔 Python 없음)
- 남은 일: Instagram API 앱 설정 + 토큰 발급 → `.env`, 첫 카드뉴스 게시 테스트

## 2026-11-29 토큰 발급 + 첫 게시

- Meta 앱 Suen Poster(ID 1158549183323739)는 통합 로그인만 가능 → 로그인 구성 "Instagram API(통합 로그인)"
  (ID 2224897285126802, 시스템 사용자 토큰·만료 없음) 생성 후 토큰 발급. 절차는 README "Instagram API 준비" 참고
- @gunjungy_ (IG ID 17841417025462906): 테스터 초대 웹에서 수락, 토큰 발급 중 **크리에이터 계정**으로 전환
  (카테고리 개인 블로그, 프로필 비표시). 비즈니스 포트폴리오 "gunjungy_" 자동 생성
- `EAA…` 토큰이라 `IG_API_BASE_URL=https://graph.facebook.com/v23.0`. 게시 경로(`{ig-id}/media`, `media_publish`)는
  graph.instagram.com과 동일. `me()`는 `/me`(=FB 사용자) 대신 `{IG_USER_ID}`를 조회하도록 수정
- 첫 게시: `cards/2026-11-29-mbti-cafe` (6장) → https://www.instagram.com/p/DgT60cOD17y/
- 주의: `publish`는 `origin/<현재 브랜치>`에 카드 커밋이 있는지 검사하므로, 원격에 없는 브랜치/worktree에서는
  "푸시되지 않았습니다" 오류가 남 → main 체크아웃에서 실행
