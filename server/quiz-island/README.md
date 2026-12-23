# 퀴즈섬 탐험대 온라인 방 서버

게임 화면은 저장소 맨 위의 `창체 상식 넌센스(퀴즈섬 탐험대).html` 한 파일이다.
우리 사이트(GitHub Pages)는 파일만 보여 주는 곳이라 방을 만드는 서버가 돌아가지 않는다. 그래서 사이트에서는 **한 화면 모드(모둠 대항)**만 보인다.
이 폴더의 서버를 Cloudflare에 한 번 올리면 **방 만들기 · 방 들어가기**(각자 기기로 최대 6명)가 켜진다.

## 서버 올리기 (처음 한 번, 무료)
1. https://dash.cloudflare.com/sign-up 에서 무료 계정을 만든다.
2. Workers & Pages → Create → Import a repository → GitHub 연결 → `hs7733` 선택.
3. **Root directory(루트 디렉터리)** 칸에 `server/quiz-island`를 적고, 빌드 명령은 비워 둔 채 Deploy.
4. `https://quiz-island.<계정이름>.workers.dev` 주소가 생긴다. 이 주소로 바로 들어가도 온라인 방을 쓸 수 있다.
5. 우리 사이트에서도 켜려면 게임 HTML 앞부분의 `window.QUIZ_SERVER=''` 따옴표 안에 이 주소를 넣는다.

## 구조
- `src/worker.js`: Cloudflare Worker + Durable Object(방 하나 = 객체 하나, WebSocket 절전 API)
- `wrangler.toml`: 설정(무료 요금제용 SQLite Durable Object, 방 만들기 1분 8번 제한)
- `public/`: 올릴 때 게임 HTML을 복사해 만드는 폴더(저장소에는 넣지 않는다)

## 무료 요금제 기준 대략적인 한도(하루, UTC 0시 초기화)
- 10문제·6명 한 판에 요청 약 40회 → 하루 약 1,500~2,000판.
- 한도를 넘으면 그날은 방 만들기가 안 된다. 그때는 한 화면 모드를 쓴다.

## 내 컴퓨터에서 시험
```
npm install
npm run dev          # http://127.0.0.1:8787
node test/sim.mjs    # 방 4개에 6명씩 동시 시험
```
