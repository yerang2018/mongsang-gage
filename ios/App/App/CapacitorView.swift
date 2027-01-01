import SwiftUI
import Capacitor
import WebKit

/// 웹 화면. 첫 화면을 다 불러오면 onFirstLoad를 한 번 불러요 (App.swift가 그때 시작 그림을 걷어요)
public struct CapacitorView: UIViewControllerRepresentable {
    var onFirstLoad: () -> Void = {}

    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        let controller = ShellViewController()
        controller.onFirstLoad = onFirstLoad
        return controller
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// 웹 화면이 첫 불러오기를 마쳤는지 지켜봐요
final class ShellViewController: CAPBridgeViewController {
    var onFirstLoad: () -> Void = {}
    private var loadingObservation: NSKeyValueObservation?
    private var reported = false

    override func viewDidLoad() {
        super.viewDidLoad() // 여기서 사이트를 불러오기 시작해요

        // 화면 왼쪽 끝을 오른쪽으로 밀면 앞 화면으로 돌아가요. 앱에는 브라우저의 뒤로 버튼이 없어서,
        // 이게 없으면 카카오 로그인 화면에 들어갔다가 앱으로 돌아올 방법이 없어요 (2027-01-02 시뮬레이터에서 확인)
        webView?.allowsBackForwardNavigationGestures = true

        // 불러오기가 끝나면 알려요. 인터넷이 안 돼서 연결 안내 화면이 떠도 끝난 것으로 봐요
        loadingObservation = webView?.observe(\.isLoading, options: [.new]) { [weak self] _, change in
            guard change.newValue == false else { return }
            DispatchQueue.main.async { self?.reportFirstLoad() }
        }

        // 인터넷이 아주 느려도 시작 그림에 갇히지 않게, 10초가 지나면 그냥 웹 화면을 보여 줘요
        DispatchQueue.main.asyncAfter(deadline: .now() + 10) { [weak self] in
            self?.reportFirstLoad()
        }
    }

    private func reportFirstLoad() {
        guard !reported else { return }
        reported = true
        loadingObservation = nil
        onFirstLoad()
    }
}
