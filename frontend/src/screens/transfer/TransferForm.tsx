import { useId } from "react";
import { formatWon } from "../ScreenFrame.js";
import type { TransferFormState } from "./useTransferForm.js";

/**
 * **한 화면 한 가지** (F18). M16의 도움 정도가 지금까지는 밀도만 바꿨는데, 이체는
 * 이 앱에서 <b>한 화면이 가장 많은 것을 요구하는 자리</b>다 — 받는 분과 금액을 함께
 * 물어보고 그 아래에 통장·고지·제안이 같이 있다.
 *
 * <p>공개 데모는 한 가지 일반 화면으로 고정한다. 같은 상태·같은 API·같은 확인 단계를
 * 쓰므로, 이체 순서와 마지막 확인은 화면 도움 설정에 따라 바뀌지 않는다.
 */
const stepwise: boolean = false;

/** 이 화면의 제목과 안내. 틀은 `TransferScreen`이 그린다. */
export function transferFormFrame(form: TransferFormState, onBack: () => void) {
  const onPayeeStep = form.step === "payee";
  if (!stepwise) return { onBack, guide: "받는 분과 보낼 금액을 적으세요." };
  return {
    onBack: onPayeeStep ? onBack : () => form.setStep("payee"),
    guide: onPayeeStep ? "누구에게 보낼지 먼저 고르세요." : "얼마를 보낼지 적으세요.",
  };
}

/** 받는 분과 금액을 적는 화면의 내용. */
export function TransferForm({
  form,
  isOpenBankingMock,
  onReview,
}: {
  form: TransferFormState;
  isOpenBankingMock: boolean;
  /** 내용 확인하기를 눌렀을 때. */
  onReview: () => void;
}) {
  const {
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
  } = form;

  const payeeFieldId = useId();
  const amountFieldId = useId();
  const sourceFieldId = useId();

  /*
   * 두 갈래가 **같은 조각**을 쓴다. 조각을 복사해 두면 한쪽만 고쳐지는 날이 오고,
   * 그날 두 도움 정도의 화면이 서로 다른 것을 묻게 된다.
   */
  const payeeField = (
    <>
      <label className="field-label" htmlFor={payeeFieldId}>
        받는 분
      </label>
      {heardPayee && (
        <p className="field-note" role="status">
          <strong>{heardPayee}</strong>님으로 골랐어요. 맞는지 확인해 주세요.
        </p>
      )}
      <select
        id={payeeFieldId}
        className="field"
        value={payeeId}
        onChange={(event) => setPayeeId(event.target.value)}
      >
        {/*
          비어 있는 상태에 이름을 준다. 빈 칸이 고장으로 읽히지 않게, 그리고
          무엇을 해야 하는지가 칸 안에서 보이게.
        */}
        <option value="">받는 분을 고르세요</option>
        {payees.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.number})
          </option>
        ))}
      </select>
    </>
  );

  const amountField = (
    <>
      <label className="field-label" htmlFor={amountFieldId}>
        보낼 금액
      </label>
      <input
        id={amountFieldId}
        className="field"
        inputMode="numeric"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        placeholder="예: 187000"
      />

      {/*
        들은 금액은 채우지 않고 제안한다 (§9.3). 누르지 않으면 아무 일도 일어나지 않으므로,
        잘못 들었어도 사용자가 알아채지 못해서 생기는 손해가 없다.
      */}
      {heardAmount !== null && amount === "" && (
        <button
          type="button"
          className="suggestion"
          onClick={() => setAmount(String(heardAmount))}
        >
          {formatWon(heardAmount)}이라고 들었어요 — 눌러서 넣기
        </button>
      )}
    </>
  );

  const errorLine = error && (
    <p className="error" role="alert">
      {error}
    </p>
  );

  const accountLine =
    accounts.length > 1 ? (
      <>
        <label className="field-label" htmlFor={sourceFieldId}>
          보낼 통장
        </label>
        <select
          id={sourceFieldId}
          className="field"
          value={account?.id ?? ""}
          onChange={(event) => setSourceId(event.target.value)}
        >
          {accounts.map((item) => (
            <option key={item.id} value={item.id}>
              {item.nickname} ({formatWon(item.balance)})
            </option>
          ))}
        </select>
      </>
    ) : (
      <p className="field-note">
        보낼 통장: {account?.nickname} ({formatWon(account?.balance ?? 0)})
      </p>
    );

  const mockNote = isOpenBankingMock && (
    <p className="mock-api-note">
      시연용 가상 Open Banking 요청입니다. 실제 계좌·토큰은 쓰지 않습니다.
    </p>
  );

  /*
   * **단순형 — 한 번에 하나만 묻는다** (F18).
   *
   * 통장 줄과 Mock 고지를 첫 걸음에만 둔다. 두 걸음 모두에 붙이면 "한 가지만"이라는
   * 약속이 첫 줄부터 깨진다. 걸음 표시("1 / 2 단계")를 두는 것은 <b>끝이 보여야
   * 시작한다</b>는 이유다 — 몇 걸음인지 모르는 절차는 그 자체가 벽이다.
   */
  if (stepwise) {
    const onPayeeStep = step === "payee";

    return (
      <>
        <p className="step-mark">{onPayeeStep ? "1 / 2 단계" : "2 / 2 단계"}</p>
        {onPayeeStep ? (
          <>
            {accountLine}
            {mockNote}
            {payeeField}
            {errorLine}
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                if (!payee) {
                  setError("받는 분을 선택해 주세요.");
                  return;
                }
                setError(null);
                setStep("amount");
              }}
            >
              다음
            </button>
          </>
        ) : (
          <>
            <p className="field-note">
              받는 분: <strong>{payee?.name}</strong>
            </p>
            {amountField}
            {errorLine}
            <button
              type="button"
              className="secondary-button"
              onClick={() => setStep("payee")}
            >
              받는 분 다시 고르기
            </button>
            <button type="button" className="primary-button" onClick={onReview}>
              내용 확인하기
            </button>
          </>
        )}
      </>
    );
  }

  return (
    <>
      {accountLine}
      {mockNote}
      {payeeField}
      {amountField}
      {errorLine}
      <button
        type="button"
        className="primary-button"
        onClick={onReview}
      >
        내용 확인하기
      </button>
    </>
  );
}
