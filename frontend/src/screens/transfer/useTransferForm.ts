import { parseAmount, pickFromList } from "@minui/core";
import { useMemo, useState } from "react";
import { useBank } from "../../BankContext.js";
import type { Confirmation } from "./types.js";

/**
 * 이체 입력값 — 어느 통장에서, 누구에게, 얼마를.
 *
 * <p>확인 화면에 갔다가 돌아와도 적은 것이 남아 있어야 한다. 그래서 입력 화면이 아니라
 * 그 위(`TransferScreen`)에서 부른다.
 */
export function useTransferForm(spoken: string | undefined) {
  const { accounts, selectedAccount, payees } = useBank();

  /*
   * **수취인은 미리 고른다** — §9.3이 "최근 수취인 프리필"을 음성으로 가능한 쪽에 뒀다.
   * 목록에 없거나 두 이름이 비슷하면 `pickFromList`가 `null`을 주고, 그때는 평소대로
   * 첫 번째가 선택돼 있다. 비어 있는 칸은 사용자가 채우면 되지만 잘못 채워진 칸은
   * 사용자가 알아채야만 고쳐진다.
   */
  const heardPayee = useMemo(
    () => (spoken ? pickFromList(spoken, payees.map((p) => p.name)) : null),
    [spoken, payees],
  );

  /*
   * **금액은 미리 채우지 않는다.** §9.3이 "금액 확정"을 음성으로 불가한 쪽에 뒀고,
   * §7.4의 시퀀스도 "수취인 프리필, 금액 미입력"이라고 못박았다.
   *
   * <p>그렇다고 들은 것을 버리지도 않는다 — 버리면 사용자가 방금 말한 금액을 다시
   * 타이핑해야 하고, 그러면 M9가 없애려던 수고가 그대로 남는다. 대신 <b>제안</b>으로
   * 두어 한 번의 탭을 요구한다. "삼만원"이 "삼십만원"으로 잘못 들렸을 때, 채워진 칸은
   * 사용자가 알아채야 고쳐지지만 <b>제안은 누르지 않으면 아무 일도 일어나지 않는다.</b>
   */
  const heardAmount = useMemo(() => (spoken ? parseAmount(spoken) : null), [spoken]);

  /*
   * **못 고르면 비워 둔다.** 맨 앞 수취인으로 채우지 않는다.
   *
   * `pickFromList`는 애매하면 일부러 `null`을 주고, 그 doc이 이유를 못박아 뒀다 —
   * "비어 있는 칸은 사용자가 채우면 되지만, 잘못 채워진 칸은 사용자가 알아채야만
   * 고쳐진다." 여기서 `payees[0]`으로 기본값을 채우면 그 거절이 화면에서 사라진다.
   *
   * 리허설에서 실제로 그랬다. "삼촌한테 3만원 보내줘"라고 했더니 엔진은 아무도 안
   * 골랐는데 화면에는 `행복아파트 관리사무소`가 골라져 있었다. 고령 사용자와 큰
   * `보내기` 버튼이 함께 있는 화면에서 그것은 이 기능이 할 수 있는 가장 나쁜 실수다.
   */
  const [payeeId, setPayeeId] = useState(
    () => payees.find((p) => p.name === heardPayee)?.id ?? "",
  );
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"payee" | "amount">("payee");

  /*
   * 어느 통장에서 나가는가.
   *
   * <p>전에는 `accounts[0]`이었다 — 사용자가 한 사람이고 통장이 둘이던 때는 물을
   * 필요가 없었기 때문이다. 사람마다 통장 수가 다른 지금, 안 묻는 것은 <b>틀린 통장에서
   * 돈이 나가는 것</b>이 된다. 다만 통장이 하나뿐인 사람에게는 아래에서 칸 자체를
   * 안 그린다 — 모두에게 한 걸음을 물리면 이 저장소가 줄이려는 단계 수가 늘어난다.
   */
  const [sourceId, setSourceId] = useState(() => selectedAccount?.id ?? "");
  const account = accounts.find((item) => item.id === sourceId) ?? selectedAccount ?? accounts[0];
  const payee = payees.find((p) => p.id === payeeId);

  /** 적은 것을 확인할 모양으로 묶는다. 빠진 것이 있으면 이유를 적고 `null`을 준다. */
  function review(): Confirmation | null {
    setError(null);
    const value = Number(amount.replace(/[^0-9]/g, ""));

    if (!account || !payee) {
      setError("보낼 계좌와 받는 분을 선택해 주세요.");
      return null;
    }
    if (!value) {
      setError("보낼 금액을 입력해 주세요.");
      return null;
    }

    return {
      fromAccountId: account.id,
      payeeId: payee.id,
      payeeName: payee.name,
      payeeNumber: payee.number,
      amount: value,
    };
  }

  return {
    accounts,
    payees,
    account,
    payee,
    payeeId,
    setPayeeId,
    amount,
    setAmount,
    setSourceId,
    heardPayee,
    heardAmount,
    error,
    setError,
    step,
    setStep,
    review,
  };
}

export type TransferFormState = ReturnType<typeof useTransferForm>;
