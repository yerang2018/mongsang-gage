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

/// 앱 화면 전체: 흰 바탕, 그 위에 웹 화면, 웹 화면이 뜰 때까지는 맨 위에 시작 그림
private struct ShellRoot: View {
    @State private var firstLoadDone = false

    var body: some View {
        ZStack {
            // 시계·배터리 표시 뒤와 홈 막대 뒤는 웹 화면이 아니라 이 흰 바탕이에요 (사이트 바탕색과 같음)
            Color.white.ignoresSafeArea()

            // 웹 화면은 시계·배터리 표시 아래부터 홈 막대 위까지만 차지해요.
            // 전에는 화면 끝까지 채워서(.ignoresSafeArea()) 맨 위 글자가 시계와 겹쳤어요 (2027-01-02 시뮬레이터에서 확인).
            // 이렇게 하면 카카오 로그인처럼 우리가 못 고치는 화면도 같이 해결돼요. 키보드는 웹 화면이 알아서 피하니 그대로 둬요
            CapacitorView(onFirstLoad: {
                withAnimation(.easeOut(duration: 0.25)) { firstLoadDone = true }
            })
            .ignoresSafeArea(.keyboard, edges: .bottom)

            // 사이트를 불러오는 몇 초 동안 빈 흰 화면 대신 시작 그림을 그대로 보여 줘요
            if !firstLoadDone {
                LaunchCover()
                    .transition(.opacity)
                    .zIndex(1)
            }
        }
    }
}

/// 시작 그림. LaunchScreen.storyboard와 똑같이 그려서(화면을 꽉 채운 Splash 그림) 앱이 켜진 뒤에도 끊김 없이 이어져요
private struct LaunchCover: View {
    var body: some View {
        Color.white
            .overlay(
                Image("Splash")
                    .resizable()
                    .scaledToFill()
            )
            .clipped()
            .ignoresSafeArea()
            .accessibilityHidden(true)
    }
}
