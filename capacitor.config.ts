import type { CapacitorConfig } from "@capacitor/cli";

// 아이폰 앱 껍데기 설정 (2026-12-29 예랑님 "앱으로 출시해보자").
// 앱은 운영 사이트를 그대로 띄워요. 화면을 고치면 사이트 배포만으로 앱에도 반영되고,
// 앱 자체(아이콘, 이름, Apple 로그인, 인앱결제 같은 기기 기능)를 고칠 때만 앱을 다시 빌드해요.
const config: CapacitorConfig = {
  appId: "com.mongsanggage.app",
  appName: "몽상가게",
  webDir: "app-shell",
  server: {
    url: "https://mongsang-gage.vercel.app",
    // 앱 안에서 열어도 되는 주소: 우리 사이트, 로그인(Supabase, 카카오). 그 밖의 링크는 사파리로 열려요
    allowNavigation: ["mongsang-gage.vercel.app", "*.supabase.co", "*.kakao.com", "*.kakaocdn.net"],
    // 인터넷이 안 돼서 사이트를 못 불러오면 app-shell/index.html(연결 안내와 "다시 열기")을 보여 줘요.
    // 이 줄이 없으면 그냥 빈 흰 화면이 떠요 (2027-01-02)
    errorPath: "index.html",
  },
  ios: {
    // 서버가 "앱에서 연 요청"을 알아보는 표시 (src/lib/app-request.ts). 앱에서는 결제 화면을 숨겨요
    appendUserAgent: "MongsangApp",
    contentInset: "never",
    backgroundColor: "#ffffff",
  },
};

export default config;
