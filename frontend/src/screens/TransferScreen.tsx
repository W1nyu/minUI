import { DEFAULT_CONFIG, checkTransfer } from "@minui/core";
import { useState } from "react";
import { useBank } from "../BankContext.js";
import { buildTransferFacts } from "../safetyFacts.js";
import { ScreenFrame } from "./ScreenFrame.js";
import { TransferConfirm } from "./transfer/TransferConfirm.js";
import { TransferDone } from "./transfer/TransferDone.js";
import { TransferForm, transferFormFrame } from "./transfer/TransferForm.js";
import type { Confirmation } from "./transfer/types.js";
import { useConfirmAdvice } from "./transfer/useConfirmAdvice.js";
import { useTransferForm } from "./transfer/useTransferForm.js";

/**
 * 계좌 이체.
 *
 * 기획안 §9.3의 선이 **이 파일에서 실제로 그어진다** — 음성이 수취인을 미리 채워 줄 수는
 * 있어도, 금액 입력과 최종 확정은 언제나 여기서 사람이 한다.
 *
 * <p>적기(`TransferForm`) → 확인(`TransferConfirm`) → 완료(`TransferDone`) 순서이고,
 * 이 파일은 그 순서와 실제로 보내는 일만 맡는다.
 */
export function TransferScreen({
  onBack,
  spoken,
}: {
  onBack: () => void;
  /** 음성으로 열렸다면 사용자가 한 말 (M9). 도메인 해석은 이 화면이 한다. */
  spoken?: string;
}) {
  const { transactions, complete, api, reload } = useBank();
  const isOpenBankingMock = api.demoMode === "open-banking-mock";
  const form = useTransferForm(spoken);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [done, setDone] = useState<{ payee: string; amount: number } | null>(null);
  const [sending, setSending] = useState(false);

  /*
   * **안심 점검** (F13). 전에는 「같은 이름의 받는 분」 하나였고 그 판정이 이 파일 안에
   * 있었다. 여섯으로 넓히면서 규칙을 엔진으로 옮겼다 — 다른 금융 앱도 같은 문을
   * 쓰려면 규칙이 화면 안에 있으면 안 된다 (`packages/core/src/safety.ts`).
   *
   * 점검은 이체를 <b>막지 않는다.</b> `stop`이 하나라도 있으면 확인 표시를 하나 더
   * 받을 뿐이고, 그 표시가 없어도 기존 확인 단계는 그대로 있다.
   */
  const notesFor = (target: Confirmation) =>
    checkTransfer(
      buildTransferFacts({
        payee: {
          id: target.payeeId,
          name: target.payeeName,
          number: target.payeeNumber,
          lastSentAt: "",
        },
        amount: target.amount,
        balance: form.account?.balance ?? 0,
        transactions,
        payees: form.payees,
      }),
      DEFAULT_CONFIG,
    );

  const { aiConfirm, aiTips } = useConfirmAdvice(confirmation, notesFor);

  async function send(confirmed: NonNullable<typeof confirmation>) {
    form.setError(null);
    const source = form.accounts.find((entry) => entry.id === confirmed.fromAccountId);
    const destination = form.payees.find((entry) => entry.id === confirmed.payeeId);

    if (
      !source ||
      !destination ||
      destination.name !== confirmed.payeeName ||
      destination.number !== confirmed.payeeNumber
    ) {
      setConfirmation(null);
      form.setError("보낼 계좌 또는 받는 분이 바뀌었습니다. 다시 확인해 주세요.");
      return;
    }

    setSending(true);
    try {
      // 멱등성 키. M1 백엔드에서 중복 이체를 막는 데 쓰인다.
      const result = await api.transfer(
        {
          fromAccountId: source.id,
          toAccountId: destination.id,
          amount: confirmed.amount,
        },
        crypto.randomUUID(),
      );
      setDone({ payee: result.payee, amount: result.amount });
      complete("transfer.account");
      await reload();
    } catch (cause) {
      form.setError(cause instanceof Error ? cause.message : "이체하지 못했습니다.");
    } finally {
      setSending(false);
    }
  }

  /*
   * 세 단계가 **같은 틀 하나**를 쓰고 안의 내용만 바뀐다. 단계마다 틀을 새로 만들면
   * 대화상자가 닫혔다 열린 것이 되어 스크린리더가 처음부터 다시 읽는다.
   */
  if (done) {
    return (
      <ScreenFrame title="이체 완료" onBack={onBack}>
        <TransferDone done={done} isOpenBankingMock={isOpenBankingMock} onBack={onBack} />
      </ScreenFrame>
    );
  }

  if (confirmation) {
    const edit = () => setConfirmation(null);

    return (
      <ScreenFrame
        title="보낼 내용 확인"
        onBack={edit}
        menuId="transfer.account"
        guide="받는 분, 계좌번호, 금액을 확인하고 표시해 주세요."
      >
        <TransferConfirm
          confirmation={confirmation}
          account={form.account}
          notes={notesFor(confirmation)}
          aiConfirm={aiConfirm}
          aiTips={aiTips}
          error={form.error}
          sending={sending}
          onEdit={edit}
          onSend={() => void send(confirmation)}
        />
      </ScreenFrame>
    );
  }

  return (
    <ScreenFrame title="계좌 이체" menuId="transfer.account" {...transferFormFrame(form, onBack)}>
      <TransferForm
        form={form}
        isOpenBankingMock={isOpenBankingMock}
        onReview={() => {
          const next = form.review();
          if (next) setConfirmation(next);
        }}
      />
    </ScreenFrame>
  );
}
