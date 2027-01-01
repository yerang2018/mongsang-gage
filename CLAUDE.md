# 몽상가게 — Claude 작업 안내

좋은 꿈을 "꿈 구슬"로 사고파는 모바일 웹. 이 문서에는 **지금 맞는 내용만** 적는다.
- 서비스 방향과 디자인 원칙: [PRODUCT.md](PRODUCT.md)
- 무엇을 왜 바꿨는지: [docs/변경기록.md](docs/변경기록.md) (지난 기록이라 지금과 다른 내용이 있음)
- 행동 지표 보는 법: [docs/metrics.md](docs/metrics.md)

숫자(구슬, 꿈값, 등급 기준)가 이 문서와 코드에서 다르면 코드가 맞다. 고치면서 이 문서도 같이 고칠 것.

## 사용자에 대해
- 코딩을 모르는 대학생 예랑님. **존댓말 한국어로**, 쉬운 말로 설명하고 용어는 한 줄로 풀어 줄 것.
- 할 수 있는 건 Claude가 직접 한다(브라우저로 Supabase 설정, SQL 실행 등). 예랑님께 넘기는 것: 로그인, 결제·카드, 비밀 키 복사, 이메일 링크 누르기.
- API 키는 채팅에 받지 말고 `.env.local`에만. 비밀 키 값은 출력하지 말 것(`cut -d= -f1`로 이름만 확인).

## 지금 서비스 (2026-12-20 기준)
### 흐름
1. **시작**: 카카오로 시작하기 또는 게스트로 들어가기(익명 로그인) → 닉네임(자동 추천, 직접 고칠 수 있음). `/login` 이메일 로그인은 관리자와 예전 계정용. 이메일 연결 기능은 없앰(`/account/link`는 첫 화면으로 보냄).
2. **꿈 적기** `/dreams/new`: 꿈 내용 + 앞둔 일(선택). 기분·생년월일(양력)·태어난 시간은 "더 자세한 해몽을 원하면"에 접어 둠. 생년월일과 시간은 만세력 계산에만 쓰고 저장하지 않는다.
3. **해몽** → 봉투를 여는 연출 → 등급·결과. **언제나 소장(나만 보기)으로 저장**하고, 맨 아래 [소장하기]·[판매하기]에서 본인이 고른다(`dreams/[id]/sell-panel.tsx`). 판매 중인 꿈은 다시 소장으로 내릴 수 있다. 판매 서약은 팔 때만 받는다.
4. **장터** `/market`: 누구나 봄. 첫 화면은 꿈 5개, 최신순·등급순, 검색, 등급 고르기, 베스트셀러.
5. **구매** `/sale/[id]`: 구슬로만 산다. 원문은 사기 전 앞 18글자쯤만, 산 뒤 전부(`src/lib/dream-preview.ts`가 서버에서 잘라 보냄. 원문 전체를 브라우저로 보내지 않기).
6. **증서** `/trades/[id]`: 기운 양도서 그림. 거래 당사자만.
- 꿈 하나를 **여러 명이 살 수 있다**(같은 사람은 한 번, 하루 판매 30번까지). 팔려도 장터에 남고 주인은 꾼 사람 그대로. DB 0022, 운영 DB에 실행함(2026-12-20). 그 전에 판매 완료된 꿈은 한 사람 것으로 둔다.
- 사용방법은 `/guide`(로고 옆 링크). 아래 탭은 MY(`/`)·장터(`/market`) 두 개.

### 구슬과 꿈값
| 항목 | 값 | 고치는 곳 |
|---|---|---|
| 가입 | 300구슬 | `BEAD_REWARDS`(`src/lib/grades.ts`) + DB 함수 `handle_new_user`(0019) |
| 꿈 기록 | 50구슬, 하루 3번 | `BEAD_REWARDS` + DB 함수 `record_dream`(0019) |
| 충전 | 900원=100 / 1,900원=300 / 2,900원=500 | `src/lib/beads.ts` |
| 꿈값 | 천운몽 500 / 대길몽 300 / 길몽 200 / 소길몽 100 / 평몽 30 / 액땜몽은 못 팜 | `GRADES`(`src/lib/grades.ts`) |
| 등급 기준 점수 | 90 / 78 / 60 / 50 / 20 / 0 | `GRADES` |
- 거래 수수료 0. 판 사람은 꿈값을 그대로 구슬로 받는다. 구슬 → 현금 출금은 없다.
- 충전은 카카오페이 송금 링크 + 주문번호 → `/admin`에서 [입금 확인] → 구슬 지급. 이미 만든 주문은 만들 때의 금액과 구슬 그대로.
- 구슬 잔액 = `bead_ledger.delta` 합계. 모든 증감은 장부에 남기고 `unique(user_id, reason, ref_key)`로 중복 지급을 막는다.

### 디자인
- 흰 바탕 + 먹보라 `#403154` 한 가지 강조색. 본문·버튼 SUIT, 제목 고운바탕(`font-title`), 서비스 이름 송명체(`--font-brand`).
- **`--color-white`는 거의 검정 글자색 `#212124`, `--color-night`가 진짜 흰색이다.** `text-white/60`, `bg-white/10`은 옅은 글자와 칸이라는 뜻. 흰 글자가 필요하면 `text-night`.
- 꿈 표지(`src/app/dream-cover.tsx`): 해몽 AI가 준 영어 낱말로 Unsplash 사진을 찾아 `dreams.photo`에 저장(`src/lib/photo.ts`). 사진이 없으면 운마다 색이 다른 달밤 그림.
- "상위 N%" 표시는 쓰지 않는다. '갓 나옴' 딱지, 가짜 활동 표시도 쓰지 않는다(실제 거래만).
- 설명 글을 늘리지 않는다("글이 많다, 뭔 앱인지 모르겠다"는 후기). 자세한 설명은 `/guide`에.
- **여백 규칙**(2026-12-27, 예랑님이 보낸 영상 기준): 요소 사이 간격은 8·16·24만 쓴다(Tailwind `2`·`4`·`6`). 묶음 안은 8, 묶음 사이는 24. 화면 양옆 16(`layout.tsx`의 `px-4`, 화면 끝까지 닿는 줄은 `-mx-4 px-4`). 카드 안쪽은 사방 같은 값(`p-4`, 큰 카드는 `p-6`). 내용은 왼쪽 같은 줄에서 시작. 입력칸·버튼·작은 딱지 안쪽은 누르기 편한 높이(48)를 지키려고 예외. 관리자 화면은 적용하지 않았다.

### 해몽
- `src/lib/dream.ts`가 프롬프트·점수, `src/lib/gemini.ts`가 호출. 점수 = 상징 5~65 + 기분 -5~12 + 행동 -5~13 + 생생함 0~10.
- 모델 순서: `gemini-flash-lite-latest` → `gemini-3.5-flash` → `gemini-3.8-flash` → `gemini-flash-latest`. 목표 15초. 첫 시도 13초, 한 번 30초, 전체 100초 제한, 두 바퀴. "생각"은 LOW(기본값이면 40초 넘게 걸림).
- 기다리는 동안 내용을 미리 보여 주지 않는다(봉투 전 스포 금지).
- **옛 해몽서 사전**(2026-12-26, `src/lib/dream-lore.ts`): 저작권이 끝난 『주공해몽』·『잠부론』 「몽렬」·『열자』 「주목왕」의 구절 340여 개(원문 + 직접 옮긴 뜻). 꿈 글의 낱말로 맞는 구절을 찾아 지시문에 넣고, AI가 썼다고 한 번호 중 실제로 건넨 구절만 `reading.basis.lore`에 남긴다. 원문은 위키문헌에서 옮겼고 책에 있는지 대조했다. 남의 사주·해몽 글을 긁어 넣지 않는다. 죽음·병·불륜을 못박는 구절은 싣지 않는다.
- **만세력 계산**(`src/lib/saju.ts`, npm `manseryeok` MIT, 한국천문연구원 자료 기반): 생년월일이 있으면 일간 오행을 계산하고 꿈 상징의 오행과의 사이(상생·상극·비화)를 한 줄로 만든다. 생년월일·시간은 AI에게 보내지 않고 저장하지도 않는다. 남는 것은 오행 한 글자와 설명 한 줄(`reading.basis.saju`)뿐. 점수는 바꾸지 않는다.
- 결과 화면 "이 해몽의 근거" 칸(`reading-sections.tsx`)은 `reading.basis`가 있을 때만 나온다. 근거는 서버 코드가 채우고 AI는 써넣지 못한다(`ReadingAISchema`). "전문가 감수"라고 쓰지 않는다(감수받은 적 없음). 시험: `npx tsx scripts/test-dream-lore.ts`.
- 로또·도박·의료 진단·확정 보장 표현 금지. 꿈에 나온 실제 이름은 "친구", "엄마"처럼 바꾼다(제목과 한 줄 풀이가 장터에 공개되므로).
- 힘든 꿈(`safety_flag`)은 저장하지 않고 위로의 말만 보여 준다(`src/app/safety-notice.tsx`).
- 공개되는 닉네임은 첫 글자만 남긴다(`mask_nickname`).

### 아이폰 앱 (2026-12-29 시작, 아직 앱스토어 제출 전)
- Capacitor 9 껍데기(`ios/`, `capacitor.config.ts`)가 운영 사이트를 그대로 띄운다. 화면 수정은 사이트 배포만으로 앱에 반영되고, 아이콘·권한·플러그인을 바꿀 때만 앱을 다시 빌드한다. 번들 ID `com.mongsanggage.app`, 아이폰 전용, 세로 고정.
- **빌드**: 평소에는 `.github/workflows/ios.yml`이 GitHub의 맥에서 서명 없이 빌드만 확인한다(`ios/`·`capacitor.config.ts`가 바뀔 때). **앱스토어에 올릴 파일은 맥북의 Xcode로 만든다**(2027-01-01 예랑님 "니가 알아서 다 만들어". 열쇠를 GitHub에 넣는 일을 예랑님께 넘기지 않으려고 바꿈). 껍데기 앱이라 빌드 산출물이 200MB쯤이지만, 맥북 저장 공간이 적으니 **저장소 밖 임시 폴더에 만들고 올린 뒤 지운다.** 명령: `xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath <임시 폴더>/App.xcarchive -derivedDataPath <임시 폴더>/dd DEVELOPMENT_TEAM=<팀 ID> -allowProvisioningUpdates archive`. Xcode(Settings → Accounts)에 애플 계정이 로그인돼 있어야 하고, 비밀번호와 인증번호는 예랑님만 넣을 수 있다. Actions의 "TestFlight로 올리기"는 비밀 값(`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`)이 없어 지금은 쓰지 않는다.
- **화면 위아래**: 앱의 웹 화면은 시계·배터리 표시 아래부터 홈 막대 위까지만 차지한다(`ios/App/App/App.swift`). 그래서 사이트 쪽에서 아이폰 화면 위아래 여백을 따로 챙길 필요가 없고, 카카오 로그인 같은 남의 화면도 겹치지 않는다. 처음에는 사이트 CSS로 띄웠다가(PR 17) 시작 화면이 밀려서 앱 껍데기에서 고치고 CSS는 되돌렸다. 앱은 밝은 모양으로 고정했다(`Info.plist`의 `UIUserInterfaceStyle`, 사이트가 흰 바탕 하나뿐이라서).
- **켤 때 나오는 인트로**(2027-01-02, `ios/App/App/LaunchIntro.swift` + `Intro.mp4`): 별이 떨어지며 초승달을 그리고, 달 끝에 가격표가 걸리고, 별이 가격표에 내려앉으면 "몽상가게"가 떠오른다. 2.3초 뒤 사이트까지 다 불러왔으면 가격표의 별이 커지며 그 안으로 첫 화면이 열린다. 사이트가 늦으면 로고가 살랑살랑 흔들리며 기다리고, 10초가 지나면 그냥 연다(`CapacitorView.swift`). 톡 누르면 건너뛴다. 아이폰의 "동작 줄이기"를 켠 사람에게는 멈춘 로고만 보여 준다. 시작 화면(LaunchScreen의 `Splash`)은 영상 첫 장면과 같은 그림이라 이어져 보이니, 영상을 바꾸면 `Splash`도 같이 바꾼다. 영상 원본(3D)과 다시 만드는 법은 `design/app-intro/`. 앱에만 있고 웹사이트에는 없다. 바꾸면 앱을 다시 빌드해야 한다.
- 앱에는 브라우저의 뒤로 버튼이 없다. 화면 왼쪽 끝을 오른쪽으로 밀면 앞 화면으로 돌아간다(`CapacitorView.swift`의 `allowsBackForwardNavigationGestures`). 이게 없으면 카카오 로그인 화면에서 앱으로 돌아올 방법이 없다. 새 화면을 만들 때는 머리글(`Brand`)처럼 돌아갈 길이 화면 안에도 있게 한다.
- 화면을 고친 뒤 앱에서 어떻게 보이는지는 시뮬레이터의 실제 앱으로 확인한다. 브라우저의 휴대폰 크기 보기로는 시계와 겹치는 것 같은 문제가 안 보인다.
- 인터넷이 안 돼서 사이트를 못 불러오면 `app-shell/index.html`이 뜬다(`capacitor.config.ts`의 `server.errorPath`).
- Capacitor CLI는 Node 24가 필요한데 맥북은 22다. 맥북에서는 `npx -y node@24 node_modules/@capacitor/cli/bin/capacitor sync ios`처럼 실행한다. 플러그인을 추가하면 sync로 `ios/App/CapApp-SPM/Package.swift`를 갱신해 함께 커밋한다.
- 앱 안에서만 쓰는 기능은 `src/lib/native-app.ts`의 `isIosApp()`으로 가른다. Apple 로그인은 앱에서만 보이고(`landing.tsx`), 아이폰 창에서 받은 토큰으로 `signInWithIdToken`(게스트는 `linkIdentity`). Supabase Apple 설정: Client IDs에 번들 ID, 이메일 없는 사용자 허용. 비밀 키는 넣지 않았다(웹 Apple 로그인은 없음).
- 앱 아이콘은 3D로 그린 "가격표 단 달"이다(2027-01-01 예랑님이 고름. 노란 초승달에 보라 가격표. 바탕은 별 없는 차분한 남보라, 시안 `tagB`). 원본과 다시 그리는 법은 `design/app-icon/`에 있다. 아이콘은 투명 채널이 없어야 한다. 웹사이트의 달 표시(`src/app/moon-mark.tsx`)와 탭 아이콘(`favicon.ico`)은 예전 모양 그대로다.
- **결제 없는 무료 앱으로 먼저 낸다**(2026-12-29 예랑님 결정. 사업자 등록을 예비창업 자격 때문에 미루는 중이라 인앱결제는 등록 뒤에). 앱이 보내는 표시 `MongsangApp`(capacitor.config.ts `appendUserAgent`)을 서버가 `src/lib/app-request.ts`의 `isAppRequest()`로 알아보고, 앱에서는 충전 버튼·충전 화면·충전 주문을 막는다. 앱 화면에 "웹에서 충전하세요" 같은 안내를 넣지 말 것(애플 심사 거절 사유).
- **계정 삭제**(애플 심사 필수): MY 맨 아래 "계정 삭제" → `/account/delete` → `/api/account/delete`가 DB 함수 `delete_account`(0023)를 부르고 로그인 계정을 지운다. 판 꿈·거래 기록이 있으면 줄은 남기고 닉네임을 `탈퇴회원########`로 바꾼다. 웹과 앱 모두에 보인다.
- **신고·차단은 아이폰 앱 안에서만 보인다**(2026-12-30 예랑님 허락. 웹은 11-04 요청대로 버튼 없음). 판매 화면의 `SafetyMenu`(`safety-actions.tsx`), MY 아래 "차단 목록"(`/account/blocks`), 장터·베스트셀러는 `src/lib/blocks.ts`의 `hideBlocked`로 거른다. DB 0024(`user_blocks`).
- DB 0023·0024는 운영 DB에 실행함(2026-12-30, 예랑님 허락). 실제 사이트에서 버리는 손님 계정으로 차단 → 계정 삭제까지 확인함. 거래 기록이 있는 계정의 삭제(줄을 남기는 경우)는 임시 DB에서만 확인.
- 앱스토어 소개 글·화면 사진 문구에 "재미로 보는 콘텐츠예요", "보장이 아니에요" 같은 면책 문구를 넣지 않는다(2026-12-30 예랑님 요청).
- **이용약관 `/terms`, 개인정보 처리방침 `/privacy`**(2027-01-02, 애플 심사 필수: 처리방침 주소, 글을 올리는 앱의 약관 동의). 누구나 열 수 있는 주소지만 **링크는 아이폰 앱 안에서만 보인다**: 시작 화면의 동의 한 줄(`landing.tsx`)과 MY 맨 아래(`page.tsx`). 웹사이트에는 링크를 두지 않았다(2026-10-30 예랑님이 작은 안내 글씨와 개인정보 안내를 빼 달라고 함). 내용은 실제 코드·DB와 맞춰 썼으니 받는 정보, 맡기는 회사, 신고 처리 방식이 바뀌면 같이 고치고 시행일(`src/app/legal.tsx`)을 바꾼다. 약관에 "만 14세부터", "신고는 24시간 안에 확인"이라고 적었다(애플이 글 올리는 앱에 요구하는 약속이라 관리자 화면의 신고를 매일 봐야 한다). 문의 메일은 `src/lib/contact.ts`.
- **문의 `/support`**(2027-01-02): 앱스토어 등록 정보의 "지원 URL"이다. 사이트와 앱 안에는 링크를 두지 않았다. 주소를 바꾸면 App Store Connect도 같이 바꾼다.
- **App Store Connect**(2027-01-02): 예랑님 개인 개발자 계정(팀 `36RTPZM7DN`, 업바이블과 같은 계정)에 앱 아이디 `com.mongsanggage.app`(Sign In with Apple 포함)를 등록하고 앱을 만들었다. 앱 번호 `6855172653`, 이름 "몽상가게 - 꿈해몽, 꿈일기, 꿈 사고팔기", SKU `mongsanggage-ios-001`. 등록 정보 초안은 CLAUDE 문서(https://claude.ai/artifact/3Z7hvB9sVgH8kseoNJmgxC)의 글을 넣었다. **심사 제출은 예랑님이 직접 말했을 때만** 한다.
- **앱 파일 서명과 올리기**(2027-01-02): 맥북 Xcode에는 애플 계정이 없고, App Store Connect API 팀 열쇠("mongsang-gage upload", 역할 앱 관리)로 올린다. 열쇠는 `~/.appstoreconnect/private_keys/`, 배포 인증서의 개인 키는 `~/.appstoreconnect/signing/`에만 있다. **내용을 출력하거나 저장소·채팅에 넣지 말 것.** 보관 파일(archive)은 자동 서명으로 만들고, 올릴 때(export)는 수동 서명으로 인증서 "Apple Distribution"과 프로파일 "Mongsang Gage App Store"를 지정한다. 자동 서명으로 올리면 "Cloud signing permission error"가 난다. 둘 다 2028-01-01에 끝나니 그 전에 새로 만든다. 같은 버전으로 다시 올릴 때는 빌드 번호(`CURRENT_PROJECT_VERSION`)를 하나 올린다.
- **앱 안의 그림 저장**: 앱에는 내려받기 기능이 없다. 그림 저장 버튼은 `src/app/save-image.tsx`를 쓴다(브라우저는 내려받기, 앱은 공유 창의 "이미지 저장"). `Info.plist`의 `NSPhotoLibraryAddUsageDescription`을 지우면 공유 창에 "이미지 저장"이 안 나온다. 카메라·마이크·위치를 쓰는 기능을 넣을 때도 `Info.plist`에 설명을 먼저 넣는다.
- **AI 동의**(2027-01-02, 애플 심사 규칙 5.1.2(i)): 앱에서 첫 해몽 전에 Google Gemini에 보내는 내용을 알리고 허락을 받는다(`src/app/dreams/new/ai-consent.tsx`, 기기에 기억). AI에 보내는 내용이나 회사를 바꾸면 이 창과 `/privacy`를 같이 고치고 `KEY` 번호를 올려 다시 묻는다. Gemini 무료 등급이라 Google이 내용을 서비스 개선에 쓰고 사람이 읽을 수 있다고 적었다. 유료 등급으로 바꾸면 이 문장을 고친다.
- 남은 일: 심사 제출(예랑님 말이 있어야 누른다), 실제 아이폰에서 Apple 로그인 확인, 사업자 등록 뒤 인앱결제. Apple 계정 삭제 때 로그인 연결을 서버에서 끊기(애플이 권함, Sign in with Apple 열쇠가 필요). Gemini 약관은 18세 미만이 쓸 만한 앱에 쓰지 말라고 하는데 우리 약관은 만 14세부터라 예랑님 결정이 필요하다.

### 지금 안 쓰는 것
- 꿈 구하기는 없앰(`/requests/*`는 장터로 보냄). DB 표와 함수(0008)는 남아 있음.
- 선물 만들기 화면은 연결돼 있지 않음. 예전에 만든 선물 링크 `/g/[token]`은 계속 열린다.
- 코드만 남고 화면에 안 쓰는 파일: `gift-form.tsx`, `occasion-banner.tsx`, `fake-door.tsx`.

## 운영 DB는 실제 고객 데이터다
- 2026-11-18부터 모르는 사람들이 쓰고 있다. **삭제 전에 연결 삭제(cascade)까지 확인하고, 몇 건이 지워지는지 예랑님께 보여 드린 뒤 허락을 받을 것.**
- 미리보기와 로컬도 운영 DB를 같이 쓴다. 시험으로 꿈·거래·구슬을 만들지 않는다. 예시 화면이 필요하면 임시 페이지에 그려 보고 커밋 전에 지운다.
- 마이그레이션은 예랑님 허락 뒤에만. **0013은 예전 잔액 전체를 환산하는 파일이라 운영 DB에 다시 실행하면 안 된다.**
- DB 변경 방법: `supabase/migrations/00NN_*.sql` 새 파일 → `npx tsx scripts/check-sql.ts`로 로컬 검사 → Supabase SQL Editor에서 실행.
- 등급·가격처럼 사용자가 조작하면 안 되는 쓰기는 service_role 전용 SQL 함수로 한다.

## 배포
- https://mongsang-gage.vercel.app (Vercel `yerangeee/mongsang-gage`, 서울 서버). **main에 합치면 1분쯤 뒤 운영에 자동 배포**되고, 다른 브랜치는 미리보기만 만들어진다.
- 자동 배포가 안 될 때만 `npx --yes vercel@latest deploy --prod --yes`.
- 환경 변수 이름은 `.env.example` 참고. 값은 `.env.local`과 Vercel에만 둔다. 서버를 켤 때 `SUPABASE_SECRET_KEY=`처럼 빈 값을 넘기지 말 것(`.env.local`을 가려 해몽이 고장 난 적 있음).
- `vercel.json`의 `framework: nextjs`를 지우면 404가 난다. Vercel은 보안에 취약한 Next.js 버전의 배포를 거부한다.
- 카톡 미리보기 그림은 카카오가 저장해 둔다. 바꿨는데 예전 그림이 뜨면 카카오 개발자 "공유 디버거"에서 지운다.

## 작업 요령
- 작업 폴더는 맥북 `~/Developer/mongsang-gage` 하나만 쓴다.
- Node는 `~/.local/node/bin` → 명령 앞에 `export PATH="$HOME/.local/node/bin:$PATH";`
- 개발 서버와 Gemini 호출은 샌드박스 밖에서 실행한다.
- 검사: `npx tsc --noEmit`, `npm run lint`, `npx tsx scripts/check-sql.ts`, `npx tsx scripts/test-dream-input.ts`, `npx tsx scripts/test-market-search.ts`
- 새 행동 기록은 `/api/track`에 종류를 추가해서 남긴다.
- 로그인 뒤 돌아갈 주소는 `kk_next` 쿠키로 전달한다(`src/lib/next-path.ts`).
- 앱 안 브라우저는 `window.confirm`·`prompt`·클립보드를 막는다. 확인 질문은 화면 안에서 한다.
- Supabase 기본 메일은 시간당 2통 한도다.

## 커밋·푸시 규칙 (2026-11-23 예랑님 요청)
- 코드를 고치면 묻지 않고 **커밋하고 GitHub에 푸시까지** 한다. 커밋 메시지는 한국어.
- 제목은 바꾼 내용 한 줄, 본문에는 **왜 고쳤는지**(예랑님 요청 문구, 후기, 버그 원인)를 적는다. 이유가 드러나지 않으면 지어내지 말고 한 줄로 여쭤본다.
- 큰 결정은 `docs/변경기록.md`에도 한 줄 남긴다. 이 문서에는 옛 내용을 쌓지 말고 최신 내용으로 바꿔 쓴다.
- 작업이 끝나면 **작업 브랜치를 main에 합친다**(상시 허락). 타입·린트·테스트가 깨지거나 충돌이 나면 합치지 않고 알린다. 강제 푸시와 히스토리 고쳐쓰기는 금지.
- 몽상가게는 코드를 고치면 묻지 않고 운영 배포까지 한다(2026-11-25). main에 합치면 자동으로 된다.
- 끝나면 무엇을 커밋하고 합쳤는지 한 줄로 알린다.

## 작업 시작 전 확인·인터뷰 규칙 (2026-12-01 예랑님 요청)
- 규모 있는 작업(새 기능, 큰 화면 변경)은 **시작 전에** 목표, 원하는 모습, 방향을 여쭤 확인받는다.
- 원하는 바가 모호하면 임의로 판단하지 말고 예랑님을 인터뷰한다. 질문 수는 제한하지 않는다.
- 작은 수정이나 지시가 분명한 일은 바로 처리한다.
