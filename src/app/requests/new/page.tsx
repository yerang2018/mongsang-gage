import { redirect } from "next/navigation";

// 2026-11-20 예랑님 요청: 꿈 구하기 기능을 없앴어요. 예전에 받은 링크는 장터로 보내요.
export default function RequestsRemovedPage() {
  redirect("/market");
}
