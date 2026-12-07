# 웨일 확장 앱: 에듀플레이(EduPlay)

웨일 사이드바에서 에듀플레이 게임을 학년·과목·단원으로 찾고, 고른 게임은 브라우저 새 탭에서 엽니다.

- 사이드바 목록은 확장 안에서 직접 그린다(사이트를 iframe으로 띄우지 않는다). 검색, 학년·과목·이번 학기 거르기, 즐겨찾기(별), 최근 연 게임, 연작은 카드 하나에 편 단추
- 목록 데이터: 확장 안 `games.json`(+ 줄인 썸네일 `thumbs/`)으로 바로 보여 주고, 인터넷이 되면 사이트 `index.html`의 `FALLBACK` 목록(데이터만)을 받아 바꾼다. 그래서 **새 게임은 확장을 고치지 않아도 목록에 나타난다.** 사이트에서 받은 주소는 `https://gudtbsl123-alt.github.io/hs7733/…html`만 받는다
- 인터넷 끊김·학교망 차단·12초 넘게 느림: 저장된 목록을 그대로 보여 주고 노란 안내 줄을 띄운다
- 즐겨찾기·최근·받아 둔 목록은 확장의 localStorage에만 둔다. 권한(permissions)은 하나도 쓰지 않는다
- '큰 화면' 단추: 에듀플레이 사이트를 새 탭으로 열기

## 웨일 manifest 주의(설치 실패로 거절된 적 있음)
- 웨일은 `action`과 `sidebar_action`을 함께 쓸 수 없다(whale.dev 매니페스트 문서). 함께 쓰면 설치가 안 되어 1.3.0이 "This extension cannot be installed"로 거절됐다. `action`·`background`를 넣지 말 것
- `description`은 영문 기준 132자 이하(한글은 2자로 셈). 가운뎃점(·) 쓰지 말 것
- `manifest_version`은 3만 된다
- 허브의 `?from=whale`(`IN_WHALE`) 분기는 1.2.0까지 쓰던 방식이다. 지금 확장은 쓰지 않지만 옛 버전을 위해 남겨 둔다

## 직접 설치해 보기(스토어 등록 전)
1. 웨일 주소창에 `whale://extensions` 입력
2. 오른쪽 위 **개발자 모드** 켜기
3. **압축해제된 확장 앱을 로드합니다** → 이 `whale-extension` 폴더 선택(zip이면 먼저 압축을 풉니다)
4. 오른쪽 사이드바에 생긴 아이콘을 누릅니다

## 웨일 스토어에 올리기
1. 웨일 스토어(store.whale.naver.com)에서 네이버 아이디로 로그인 → 아래쪽 **개발자 센터**에서 개발자 등록
2. **새 항목** → 설치용 zip(`manifest.json`이 zip 맨 위에 있어야 함) 올리기
3. 설명·분류(교육)·스크린샷·아이콘(`icons/128.png`)을 채우고 심사 요청
4. 고칠 때는 `manifest.json`의 `version`을 올려 zip을 다시 올립니다

## zip 만들기
게임 목록·썸네일을 새로 넣고 zip까지 만든다(`manifest.json`의 version을 먼저 올린다).
```
node whale-extension/tools/build.js /tmp/eduplay-whale.zip
```
