import AVFoundation
import SwiftUI

/// 앱을 켤 때 나오는 인트로 (2027-01-02 예랑님 "앱 인트로도 모션 그래픽 애니메이션으로").
///
/// 별이 떨어지며 초승달을 그리고 → 달 끝에 가격표가 걸리고 → 별이 가격표에 내려앉으면 이름이 떠올라요 (Intro.mp4).
/// 이름까지 나오고 사이트도 다 불러왔으면, 가격표의 별이 커지면서 그 안으로 첫 화면이 열려요.
/// 사이트가 늦으면 로고가 살랑살랑 흔들리며 기다려요. 영상 원본과 다시 만드는 법은 design/app-intro/에 있어요.
struct LaunchIntro: UIViewRepresentable {
    /// 사이트를 다 불러왔는지 (CapacitorView가 알려 줘요)
    var siteReady: Bool
    /// 다 열려서 인트로를 치워도 될 때
    var onFinish: () -> Void

    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeUIView(context: Context) -> LaunchIntroView {
        let view = LaunchIntroView(reduceMotion: reduceMotion)
        view.onFinish = onFinish
        return view
    }

    func updateUIView(_ view: LaunchIntroView, context: Context) {
        if siteReady { view.siteIsReady() }
    }
}

final class LaunchIntroView: UIView {
    private enum Film {
        static let size = CGSize(width: 1320, height: 2868)
        /// 이름까지 다 나온 시각. 이때부터 첫 화면으로 넘어갈 수 있어요
        static let named: Double = 2.3
        /// 이 시간이 지나도록 영상이 시작도 못 했으면 기다리지 않고 넘어가요
        static let giveUp: Double = 4
        /// 가격표 위 별의 크기(영상 너비에 대한 비율)와 기울기
        static let starRadius: CGFloat = 0.053
        static let starTilt: CGFloat = 0.2
        /// 별의 자리(영상 너비·높이에 대한 비율). 가격표가 흔들려서 0.2초마다 적어 뒀어요 (design/app-intro의 pack이 알려 주는 값)
        static let starFrom = 2.2, starEvery = 0.2
        static let starX: [CGFloat] = [0.5383, 0.5418, 0.5396, 0.5399, 0.5443, 0.5494, 0.5532, 0.5556, 0.5563, 0.5550, 0.5520, 0.5478, 0.5430, 0.5383, 0.5345, 0.5321, 0.5314, 0.5325, 0.5354, 0.5396, 0.5444, 0.5492, 0.5532, 0.5557, 0.5563, 0.5550, 0.5520]
        static let starY: [CGFloat] = [0.4118, 0.4126, 0.4130, 0.4131, 0.4128, 0.4120, 0.4110, 0.4101, 0.4095, 0.4093, 0.4094, 0.4098, 0.4106, 0.4114, 0.4123, 0.4131, 0.4137, 0.4140, 0.4140, 0.4136, 0.4129, 0.4120, 0.4110, 0.4101, 0.4095, 0.4093, 0.4094]
        /// 4.2초부터는 3.2초마다 똑같이 되풀이돼요
        static let loopStart = 4.2, loop = 3.2

        static func star(at time: Double) -> CGPoint {
            var t = time.isFinite ? time : named
            if t > loopStart { t = loopStart + (t - loopStart).truncatingRemainder(dividingBy: loop) }
            let place = min(Double(starX.count - 1), max(0, (t - starFrom) / starEvery))
            let i = min(starX.count - 2, Int(place)), k = CGFloat(place - Double(i))
            return CGPoint(x: starX[i] + (starX[i + 1] - starX[i]) * k, y: starY[i] + (starY[i + 1] - starY[i]) * k)
        }
    }

    var onFinish: () -> Void = {}

    private let reduceMotion: Bool
    private let stage = UIView() // 영상과 시작 그림을 담는 판. 별 모양 구멍은 여기에 뚫어요
    private let still = UIImageView(image: UIImage(named: "Splash")) // 시작 화면과 같은 그림. 영상 첫 장면과 똑같아서 이음매가 안 보여요
    private let film = AVPlayerLayer()
    private var player: AVPlayer?
    private var observer: Any?
    private var ending: NSObjectProtocol?
    private var started = false
    private var named = false
    private var ready = false
    private var opening = false

    init(reduceMotion: Bool) {
        self.reduceMotion = reduceMotion
        super.init(frame: .zero)
        backgroundColor = .clear
        clipsToBounds = true
        isAccessibilityElement = false
        accessibilityElementsHidden = true
        still.contentMode = .scaleAspectFill
        stage.isUserInteractionEnabled = false
        stage.addSubview(still)
        addSubview(stage)
        film.videoGravity = .resizeAspectFill
        stage.layer.addSublayer(film)
        // 기다리기 싫으면 화면을 톡 눌러 넘길 수 있어요 (사이트가 준비됐을 때)
        addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(skip)))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("코드로만 만들어요") }

    deinit {
        if let observer { player?.removeTimeObserver(observer) }
        if let ending { NotificationCenter.default.removeObserver(ending) }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        stage.frame = bounds
        still.frame = bounds
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        film.frame = bounds
        CATransaction.commit()
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        guard let window, !started else { return }
        started = true
        window.overrideUserInterfaceStyle = .dark // 인트로는 밤하늘이라 시계·배터리 글자를 희게
        play()
    }

    // MARK: 영상

    private func play() {
        guard let url = Bundle.main.url(forResource: "Intro", withExtension: "mp4") else { return nameShown() }
        // 소리 없는 영상이라, 듣고 있던 음악이 끊기지 않게 해요
        try? AVAudioSession.sharedInstance().setCategory(.ambient, options: .mixWithOthers)
        let player = AVPlayer(url: url)
        player.isMuted = true
        player.allowsExternalPlayback = false
        player.preventsDisplaySleepDuringVideoPlayback = false
        player.actionAtItemEnd = .pause
        player.automaticallyWaitsToMinimizeStalling = false
        self.player = player
        film.player = player

        if reduceMotion {
            // "동작 줄이기"를 켠 분께는 움직임 없이 완성된 로고만 부드럽게 보여 줘요
            film.opacity = 0
            player.seek(to: CMTime(seconds: 5, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] _ in
                DispatchQueue.main.async { self?.film.opacity = 1 }
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in self?.nameShown() }
            return
        }

        observer = player.addBoundaryTimeObserver(forTimes: [NSValue(time: CMTime(seconds: Film.named, preferredTimescale: 600))], queue: .main) { [weak self] in
            self?.nameShown()
        }
        // 영상이 끝나도록 사이트가 안 떴으면 흔들리는 부분을 되풀이해요 (끝 장면과 똑같은 장면으로 돌아가서 이음매가 안 보여요)
        ending = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: player.currentItem, queue: .main) { [weak player] _ in
            player?.seek(to: CMTime(seconds: Film.loopStart + Film.loop, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero) { _ in
                player?.play()
            }
        }
        player.play()
        DispatchQueue.main.asyncAfter(deadline: .now() + Film.giveUp) { [weak self] in
            guard let self, (self.player?.currentTime().seconds ?? 0) < 0.1 else { return }
            self.nameShown()
        }
        // 영상이 중간에 멈춰도 갇히지 않게
        DispatchQueue.main.asyncAfter(deadline: .now() + Film.giveUp * 2) { [weak self] in self?.nameShown() }
    }

    private func nameShown() {
        named = true
        openIfPossible()
    }

    func siteIsReady() {
        guard !ready else { return }
        ready = true
        openIfPossible()
    }

    @objc private func skip() {
        nameShown()
    }

    // MARK: 별이 열리며 첫 화면으로

    private func openIfPossible() {
        guard named, ready, !opening, window != nil else { return }
        opening = true
        // 지금 화면 갱신(SwiftUI)이 끝난 다음에 시작해요
        DispatchQueue.main.async { [weak self] in self?.open() }
    }

    private func open() {
        if reduceMotion {
            blackenClock()
            UIView.animate(withDuration: 0.35, animations: { self.alpha = 0 }, completion: { _ in self.finish() })
            return
        }

        // 영상은 멈추지 않아요. 멈추면 별이 열리기 직전에 화면이 굳은 것처럼 보였어요 (가상 아이폰 녹화에서 0.7초쯤).
        // 그사이 가격표는 한두 점밖에 안 움직여서 별 자리가 어긋나 보이지 않아요
        let star = Film.star(at: player?.currentTime().seconds ?? Film.named)

        // 영상이 화면을 꽉 채우게 늘어난 만큼 별 자리도 똑같이 옮겨요
        let scale = max(bounds.width / Film.size.width, bounds.height / Film.size.height)
        let center = CGPoint(x: bounds.midX + (star.x - 0.5) * Film.size.width * scale, y: bounds.midY + (star.y - 0.5) * Film.size.height * scale)
        let small = Film.starRadius * Film.size.width * scale
        let corner = [CGPoint.zero, CGPoint(x: bounds.maxX, y: 0), CGPoint(x: 0, y: bounds.maxY), CGPoint(x: bounds.maxX, y: bounds.maxY)]
            .map { hypot($0.x - center.x, $0.y - center.y) }.max() ?? 1000
        let big = corner / Self.starWaist * 1.04 // 별의 오목한 허리까지 화면 밖으로 나가는 크기

        let steps = 48
        let stars: [CGPath] = (0...steps).map { i in
            let u = CGFloat(i) / CGFloat(steps)
            let breath = 1 + 0.45 * sin(min(1, u / 0.3) * .pi * 0.72) // 먼저 살짝 부풀었다가
            let grow = pow(max(0, (u - 0.14) / 0.86), 2.6) // 점점 빨라지며 활짝
            return Self.star(center: center, radius: small * breath + (big - small) * grow, angle: Film.starTilt - 0.5 * u * u)
        }
        let duration = 0.72
        // 시계 글자는 별이 화면 위쪽까지 닿을 무렵에 검게 바꿔요. 더 일찍 바꾸면 밤하늘 위에서 안 보여요
        DispatchQueue.main.asyncAfter(deadline: .now() + duration * 0.8) { [weak self] in self?.blackenClock() }

        // 별 모양 구멍: 인트로에서 별만큼 도려내서 아래의 첫 화면이 보이게 해요
        let hole = CAShapeLayer()
        hole.frame = bounds
        hole.fillRule = .evenOdd
        let holes: [CGPath] = stars.map { star in
            let path = CGMutablePath()
            path.addRect(bounds.insetBy(dx: -4, dy: -4))
            path.addPath(star)
            return path
        }
        let cream = UIColor(red: 1, green: 0.95, blue: 0.83, alpha: 1).cgColor
        // 별 둘레에 번지는 빛. 도려내는 판 안에 두면 별 바깥쪽에만 번져요
        var glows: [CALayer] = []
        for (radius, strength) in [(5.0, 0.7), (20.0, 0.75)] {
            let glow = CALayer()
            glow.frame = bounds
            glow.shadowColor = cream
            glow.shadowOffset = .zero
            glow.shadowRadius = radius
            glow.shadowOpacity = Float(strength)
            stage.layer.addSublayer(glow)
            glows.append(glow)
        }
        // 가장자리의 또렷한 선과, 처음에 별을 채우는 흰빛은 도려낸 그림 위에 따로 그려요
        let light = CALayer()
        light.frame = bounds
        layer.addSublayer(light)
        let rim = CAShapeLayer()
        rim.frame = bounds
        rim.fillColor = nil
        rim.strokeColor = cream
        rim.lineWidth = 2
        rim.lineJoin = .round
        light.addSublayer(rim)
        let fill = CAShapeLayer()
        fill.frame = bounds
        fill.fillColor = UIColor.white.cgColor
        light.addSublayer(fill)

        CATransaction.begin()
        CATransaction.setDisableActions(true)
        CATransaction.setCompletionBlock { [weak self] in self?.finish() }
        func grow(_ layer: CALayer, _ key: String, _ paths: [CGPath]) {
            let move = CAKeyframeAnimation(keyPath: key)
            move.values = paths
            move.calculationMode = .linear
            move.duration = duration
            layer.add(move, forKey: "open")
        }
        hole.path = holes.last
        grow(hole, "path", holes)
        for shape in [rim, fill] {
            shape.path = stars.last
            grow(shape, "path", stars)
        }
        for glow in glows {
            glow.shadowPath = stars.last
            grow(glow, "shadowPath", stars)
        }
        let clear = CAKeyframeAnimation(keyPath: "opacity")
        clear.values = [1, 1, 0]
        clear.keyTimes = [0, 0.42, 0.72]
        clear.duration = duration
        fill.opacity = 0
        fill.add(clear, forKey: "clear")
        stage.layer.mask = hole
        CATransaction.commit()
    }

    /// 첫 화면은 흰 바탕이라 시계·배터리 글자를 다시 검게
    private func blackenClock() {
        window?.overrideUserInterfaceStyle = .light
    }

    private func finish() {
        blackenClock()
        player?.pause()
        film.player = nil
        isHidden = true
        onFinish()
    }

    // MARK: 별 모양 (로고의 별과 같은 곡선: |x|^0.56 + |y|^0.56 = 1)

    /// 별에서 가장 오목한 곳까지의 거리 (꼭짓점까지를 1로 봤을 때)
    private static let starWaist: CGFloat = sqrt(2) * pow(2, -1 / 0.56)

    private static func star(center: CGPoint, radius: CGFloat, angle: CGFloat) -> CGPath {
        let path = CGMutablePath()
        let count = 160
        let points: [CGPoint] = (0..<count).map { i in
            let a = CGFloat(i) / CGFloat(count) * 2 * .pi
            let c = cos(a), s = sin(a)
            let x = (c < 0 ? -1 : 1) * pow(abs(c), 2 / 0.56) * radius
            let y = (s < 0 ? -1 : 1) * pow(abs(s), 2 / 0.56) * radius
            return CGPoint(x: center.x + x * cos(angle) - y * sin(angle), y: center.y + x * sin(angle) + y * cos(angle))
        }
        path.addLines(between: points)
        path.closeSubpath()
        return path
    }
}
