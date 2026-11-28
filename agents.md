# 작업 기록

## 2026-11-28 초기 구성

- 네이버 블로그 / Threads 자동화(`naver-blog-harness-notes`)에 이어 인스타 카드뉴스 자동화용 레포 생성
- 구성: `src/template.js`(HTML 템플릿), `src/render.js`(puppeteer-core + 로컬 Chrome/Edge로 JPEG 렌더),
  `src/github.js`(커밋/푸시, SHA 고정 raw URL), `src/instagram-api.js`(캐러셀 게시 + 컨테이너 상태 폴링), `src/cli.js`
- 런타임: Node.js (이 PC엔 Python 없음)
- 남은 일: Instagram API 앱 설정 + 토큰 발급 → `.env`, 첫 카드뉴스 게시 테스트
