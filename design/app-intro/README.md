# 앱을 켤 때 나오는 인트로

2027-01-02에 예랑님이 "앱 인트로도 모션 그래픽 애니메이션으로" 만들어 달라고 해서 만들었어요. 앱 아이콘(`design/app-icon/`의 "가격표 단 달")과 똑같은 3D 모양, 색, 빛을 써요.

## 이야기

1. 밤하늘에서 별 하나가 떨어져요.
2. 별이 지나간 자리에 초승달이 그려져요.
3. 달 끝에 가격표가 걸리며 빙글 돌고 흔들려요.
4. 별이 가격표에 내려앉으며 반짝여요.
5. "몽상가게"가 한 글자씩 떠올라요. (여기까지 2.3초)
6. 사이트를 다 불러왔으면 가격표의 별이 커지면서 그 안으로 첫 화면이 열려요. 아직이면 로고가 살랑살랑 흔들리며 기다려요.

1~5는 영상(`ios/App/App/Intro.mp4`)이고, 6은 앱 코드(`ios/App/App/LaunchIntro.swift`)가 그려요.

## 파일

- `intro.js`: 3D 장면(three.js). 맨 위 `T`에 장면마다 시각이 적혀 있어요.
- `render.mjs`: 한 장씩 그려서 영상으로 묶어요.
- `fonts/SongMyung-subset.ttf`: 송명체에서 "몽상가게" 네 글자만 뽑은 글꼴(SIL Open Font License, 직지소프트). 글자를 바꾸면 Google Fonts에서 송명체를 받아 다시 뽑아야 해요.

## 다시 만들기

크롬과 ffmpeg가 있어야 해요.

```bash
cd design/app-intro && npm install
node render.mjs still 0.6,1.3,2.3   # 그 시각의 그림만 뽑아 보기 (out/still-*.png)
node render.mjs video               # 한 장씩 그리기. 그래픽 카드가 없으면 15~20분 (out/part-*.mkv)
node render.mjs pack                # 앱에 넣을 영상과 시작 화면 그림으로 묶어 제자리에 저장
```

`video`는 `RANGE=0-100-0`, `RANGE=100-444-1`처럼 장 번호를 나눠 여러 개를 동시에 돌리면 빨라요.

- 4.2초부터 7.4초까지는 처음과 끝이 똑같이 이어지는 구간이라, `pack`이 한 번 더 붙여 10.6초로 만들어요(그래도 사이트가 안 떴으면 앱이 이 구간을 되풀이해요).
- 가격표 별의 자리가 바뀌면 `LaunchIntro.swift`의 `Film.star`도 고쳐요. `out/stars-*.json`에 장마다 별의 자리가 적혀요.
