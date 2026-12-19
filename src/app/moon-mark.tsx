// 몽상가게의 초승달 표시. 이모지(🌙)는 기기마다 모양과 노란색이 달라서 직접 그린 선 그림으로 바꿨어요.
// 색은 둘러싼 글자색(currentColor)을 따라가요: 먹보라 안에서 하나의 색으로만 보여요.
export default function MoonMark({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M18.4 14.4A7.6 7.6 0 0 1 9.6 5.6 7.7 7.7 0 1 0 18.4 14.4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M18 3.5v4M16 5.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
