import type { SafetyNote } from "@minui/core";
import { makeConfirmSentence, type ConfirmSentence } from "@host-ai/confirm.js";
import { makeSafetyTips, type SafetyTips } from "@host-ai/safetyTips.js";
import { useEffect, useMemo, useState } from "react";
import { formatWon } from "../ScreenFrame.js";
import type { Confirmation } from "./types.js";

/** 확인 화면에 붙는 도우미의 말 두 가지. 둘 다 없어도 화면은 그대로 쓸 수 있다. */
export function useConfirmAdvice(
  confirmation: Confirmation | null,
  notesFor: (confirmation: Confirmation) => readonly SafetyNote[],
) {
  /**
   * 확인 문장을 모델이 쓴다 (AI-4). **중계기가 없으면 `undefined`다** — 그러면 아래
   * 효과가 아무것도 안 하고, 화면은 지금까지의 고정 문구를 그대로 쓴다.
   *
   * <p>`useMemo`로 한 번만 만든다. 매 렌더 새로 만들면 아래 효과의 의존성이 매번
   * 달라져 확인 화면에 들어갈 때마다 모델을 다시 부른다.
   */
  const askConfirm = useMemo(() => makeConfirmSentence(), []);
  const [aiConfirm, setAiConfirm] = useState<ConfirmSentence | null>(null);

  /**
   * 점검마다 **지금 무엇을 하면 되는지** 한 줄 (AI-5).
   *
   * <p>확인 문장과 따로 묻는 이유는 캐시 때문이다. 확인 문장은 위험도와 점검 조합으로
   * 캐시되지만, 조언은 <b>점검 종류 이름만</b>으로 정해진다 — `SafetyKind`가 여섯이라
   * 조합이 유한하고, 며칠이면 사실상 전부 캐시돼 한도를 안 쓴다.
   */
  const askTips = useMemo(() => makeSafetyTips(), []);
  const [aiTips, setAiTips] = useState<SafetyTips | null>(null);

  /*
   * 확인 화면에 들어갈 때 한 번 묻는다. **보내는 것에 값이 없다** — 위험도와 걸린
   * 점검의 종류 이름뿐이고, 수취인·금액은 답이 온 뒤 이쪽에서 채운다 (`confirm.ts`).
   *
   * 부르는 쪽은 이 훅을 **조기 반환보다 위**에 둔다. `if (done)` 아래에 두면
   * 이체가 끝난 렌더에서 훅 수가 줄어 React가 트리를 통째로 버린다 — 실제로 그렇게 만들었다가 잡았다.
   */
  useEffect(() => {
    if (!confirmation || (!askConfirm && !askTips)) {
      setAiConfirm(null);
      setAiTips(null);
      return;
    }

    let cancelled = false;
    const kinds = notesFor(confirmation).map((note) => note.kind);

    void askConfirm?.(
      { riskLevel: "high", concerns: kinds },
      { payee: confirmation.payeeName, amount: formatWon(confirmation.amount) },
    )?.then((sentence) => {
      if (!cancelled) setAiConfirm(sentence);
    });

    // 걸린 것이 없으면 묻지 않는다. 조언할 대상이 없는데 한도를 쓸 이유가 없다.
    if (askTips && kinds.length > 0) {
      void askTips(kinds).then((tips) => {
        if (!cancelled) setAiTips(tips);
      });
    }

    return () => {
      cancelled = true;
    };
    // 확인 대상이 바뀔 때만 다시 묻는다. 잔액·목록이 갱신됐다고 다시 부르지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askConfirm, askTips, confirmation]);

  return { aiConfirm, aiTips };
}
