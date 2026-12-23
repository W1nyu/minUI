import { useSyncExternalStore } from "react";

/** 두 화면을 나란히 놓을 수 있는 폭. `app.css`의 넓은 화면 규칙과 같은 값이다. */
const WIDE = "(min-width: 64rem)";

function query(): MediaQueryList | null {
  // jsdom에는 matchMedia가 없다. 그때는 휴대폰 배치로 그린다.
  return typeof window.matchMedia === "function" ? window.matchMedia(WIDE) : null;
}

function subscribe(onChange: () => void): () => void {
  const media = query();
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

/** PC처럼 넓은 화면인가. */
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches ?? false);
}
