import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            ShellRoot()
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}

/// 앱 화면 전체: 흰 바탕, 그 위에 웹 화면, 맨 위에 인트로 (LaunchIntro.swift)
private struct ShellRoot: View {
    @State private var siteReady = false
    @State private var introOpening = false
    @State private var introDone = false

    var body: some View {
        ZStack {
            // 시계·배터리 표시 뒤와 홈 막대 뒤는 웹 화면이 아니라 이 흰 바탕이에요 (사이트 바탕색과 같음)
            Color.white.ignoresSafeArea()

            // 웹 화면은 시계·배터리 표시 아래부터 홈 막대 위까지만 차지해요.
            // 전에는 화면 끝까지 채워서(.ignoresSafeArea()) 맨 위 글자가 시계와 겹쳤어요 (2027-01-02 시뮬레이터에서 확인).
            // 이렇게 하면 카카오 로그인처럼 우리가 못 고치는 화면도 같이 해결돼요. 키보드는 웹 화면이 알아서 피하니 그대로 둬요
            CapacitorView(onFirstLoad: { siteReady = true })
                .ignoresSafeArea(.keyboard, edges: .bottom)

            // 켤 때 나오는 인트로. 사이트를 불러오는 동안 보여 주고, 다 불러오면 별 모양으로 열리며 사라져요
            if !introDone {
                LaunchIntro(
                    siteReady: siteReady,
                    onOpen: { introOpening = true },
                    onFinish: { introDone = true }
                )
                .ignoresSafeArea()
                .zIndex(1)
            }
        }
        // 인트로는 밤하늘이라 시계·배터리 글자를 희게, 첫 화면이 열리면 검게
        .preferredColorScheme(introOpening ? .light : .dark)
    }
}
