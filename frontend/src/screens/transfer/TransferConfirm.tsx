import { requiresExtraConfirm, type SafetyNote } from "@minui/core";
import type { ConfirmSentence } from "@host-ai/confirm.js";
import type { SafetyTips } from "@host-ai/safetyTips.js";
import { ProvenanceBadge, SafetyNotes, SpeakButton } from "@minui/react";
import { useState } from "react";
import type { Account } from "../../api/types.js";
import { formatWon } from "../ScreenFrame.js";
import type { Confirmation } from "./types.js";

/**
 * 보내기 직전 확인. 받는 분·계좌번호·금액을 다시 읽고 표시해야 보내기가 열린다.
 *
 * <p>화면이 새로 뜰 때마다 확인 표시는 비어 있다. 고치러 갔다 오면 다시 표시해야 한다.
 */
export function TransferConfirm({
  confirmation,
  account,
  notes,
  aiConfirm,
  aiTips,
  error,
  sending,
  onEdit,
  onSend,
}: {
  confirmation: Confirmation;
  account: Account | undefined;
  notes: readonly SafetyNote[];
  aiConfirm: ConfirmSentence | null;
  aiTips: SafetyTips | null;
  error: string | null;
  sending: boolean;
  /** 돌아가서 고치기. */
  onEdit: () => void;
  onSend: () => void;
}) {
  /** 고위험 이체는 최종 버튼과 별도로 수취 정보 확인을 명시적으로 받는다. */
  const [recipientChecked, setRecipientChecked] = useState(false);
  const needsSafetyCheck = requiresExtraConfirm(notes);

  /*
   * **읽어 줄 문장을 여기서 만든다** (F16). 화면의 `<dt>`/`<dd>`를 긁어모으지 않는
   * 이유는 `SpeakButton`의 doc에 적어 뒀다 — 구조가 바뀌면 읽는 말이 조용히 달라진다.
   *
   * 계좌번호를 문장에 그대로 넣는다. 가리는 일은 구현체가 하고(`maskDigits`),
   * 화면은 <b>보이는 것과 같은 문장</b>을 넘기는 데만 책임진다. 두 곳에서 가리면
   * 규칙이 둘이 되고, 둘이 되는 순간 어긋난다.
   */
  const spokenSummary = [
    `${account?.nickname ?? "선택한 통장"}에서`,
    `${confirmation.payeeName}님, 계좌번호 ${confirmation.payeeNumber}로`,
    `${formatWon(confirmation.amount)}을 보냅니다.`,
    "맞으면 확인 표시를 하고 보내기를 눌러 주세요.",
  ].join(" ");

  return (
    <>
      <div className="confirm-head">
        {/*
          모델이 쓴 문장이 있으면 그것을 쓰고, 없으면 지금까지의 고정 문구를 쓴다.
          **없는 것이 고장으로 보이지 않는다** — 두 문장 다 같은 일을 말한다.

          출처 배지를 붙이는 이유: 이 자리는 돈이 나가기 직전이라, 화면의 말이
          누구 말인지 사용자가 알 수 있어야 한다.
        */}
        <p className="field-note">
          {aiConfirm ? (
            <>
              <ProvenanceBadge provenance="ai" model={aiConfirm.model} />
              {aiConfirm.text}
            </>
          ) : (
            "아직 보내지 않았어요. 아래 내용을 확인해 주세요."
          )}
        </p>
        <SpeakButton
          text={aiConfirm ? `${aiConfirm.text} ${spokenSummary}` : spokenSummary}
          label="보낼 내용을 소리로 들려주기"
        />
      </div>
      <dl className="transfer-confirmation">
        <div>
          <dt>보낼 통장</dt>
          <dd>{account?.nickname ?? "선택한 통장"}</dd>
        </div>
        <div>
          <dt>받는 분</dt>
          <dd>{confirmation.payeeName}</dd>
        </div>
        <div>
          <dt>받는 계좌번호</dt>
          <dd>{confirmation.payeeNumber}</dd>
        </div>
        <div>
          <dt>보낼 금액</dt>
          <dd>{formatWon(confirmation.amount)}</dd>
        </div>
      </dl>
      <SafetyNotes
        notes={notes}
        formatAmount={formatWon}
        {...(aiTips
          ? {
              tips: Object.fromEntries(aiTips.tips.map((tip) => [tip.kind, tip.text])),
              tipModel: aiTips.model,
            }
          : {})}
      />
      <label className="recipient-check">
        <input
          type="checkbox"
          checked={recipientChecked}
          onChange={(event) => setRecipientChecked(event.target.checked)}
        />
        <span>
          {needsSafetyCheck
            ? "받는 분과 계좌번호가 맞습니다."
            : "받는 분과 계좌번호를 확인했습니다."}
        </span>
      </label>
      {!recipientChecked && (
        <p className="field-note" role="status">
          확인 표시를 해야 보낼 수 있어요.
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button
        type="button"
        className="secondary-button"
        onClick={onEdit}
        disabled={sending}
      >
        돌아가서 고치기
      </button>
      <button
        type="button"
        className="primary-button"
        onClick={() => onSend()}
        disabled={sending || !recipientChecked}
      >
        {sending ? "보내는 중" : "네, 확인하고 보내기"}
      </button>
    </>
  );
}
