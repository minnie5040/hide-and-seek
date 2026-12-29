# 꼭꼭 숨어라

한옥 마당에서 하는 숨바꼭질 게임입니다. 설치 없이 `index.html`을 브라우저로 열면 됩니다.

## 모드

- **혼자 술래**: 등불을 비추며 숨은 친구를 모두 찾습니다. 뛰어다니는 친구는 불빛 안에서만 보입니다.
- **혼자 숨기**: 장독, 볏짚, 덤불에 숨어 컴퓨터 술래를 피합니다.
- **친구랑 같이**: 방 번호로 2~8명이 실시간으로 함께합니다. `firebase-config.js`에 설정을 넣어야 보입니다.

## 조작

| | 키보드 | 터치 |
|---|---|---|
| 이동 | 방향키, WASD | 화면 끌기 |
| 찾기·숨기 | 스페이스 | 둥근 버튼 |
| 시점 바꾸기 | V | 시점 버튼 |
| 멈춤 | Esc | 멈춤 버튼 |

## 멀티플레이 설정 (Firebase)

1. Firebase 프로젝트를 만들고 Authentication에서 **익명** 로그인을 켭니다.
2. Realtime Database를 만들고 규칙에 `database.rules.json` 내용을 붙여 넣습니다.
3. 웹 앱을 추가해 나온 `firebaseConfig` 값을 `firebase-config.js`에 넣습니다. `databaseURL`이 꼭 있어야 합니다.

`vendor/`에는 Firebase JavaScript SDK 13.5.1(Apache-2.0)이 들어 있습니다.
