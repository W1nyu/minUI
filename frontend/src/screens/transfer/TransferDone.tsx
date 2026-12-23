import { useState } from "react";
import { formatWon } from "../ScreenFrame.js";

/** 이체를 마친 화면의 내용. */
export function TransferDone({
  done,
  isOpenBankingMock,
  onBack,
}: {
  done: { payee: string; amount: number };
  isOpenBankingMock: boolean;
  onBack: () => void;
}) {
  return (
    <>
      <p className="notice transfer-done" role="status">
        {done.payee}님께 {formatWon(done.amount)}을 보냈습니다.
      </p>
      {isOpenBankingMock && (
        <p className="mock-api-note">
          가상 오픈뱅킹 Mock이 성공 응답을 보냈고, 테스트 원장이 바뀌었습니다.
        </p>
      )}
      <WrongTransferHelp />
      <button type="button" className="primary-button" onClick={onBack}>
        확인
      </button>
    </>
  );
}

/**
 * 잘못 보냈을 때 무엇을 하는가 (F15).
 *
 * <p>완료 화면은 지금까지 "보냈습니다"와 확인 버튼뿐이었다. 실수를 알아차리는 자리가
 * 바로 여기인데, 여기서 할 수 있는 일이 <b>확인을 누르는 것</b>뿐이면 사용자는 앱을
 * 껐다가 가족에게 전화한다.
 *
 * <p><b>숫자를 적지 않는다.</b> 반환 신청 기한도 수수료도 제도의 값이라 바뀐다.
 * 시연용 화면에 최신성이 필요한 값을 적으면 근거 없는 주장이 되고, 그것은 이 저장소가
 * 뜻풀이에 원문 인용을 붙인 이유와 정반대다 (기획안 §15). 그래서 <b>순서만</b> 적는다.
 *
 * <p>접어 둔 것도 판단이다. 방금 정상적으로 보낸 사람에게 반환 절차를 펼쳐 보이면
 * 방금 한 일이 잘못된 일처럼 읽힌다.
 */
function WrongTransferHelp() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="quiet-link" onClick={() => setOpen(true)}>
        잘못 보내셨나요?
      </button>
    );
  }

  return (
    <section className="wrong-transfer-help" aria-label="잘못 보냈을 때">
      <p className="field-note">순서대로 해 보세요.</p>
      <ol className="wrong-transfer-steps">
        <li>받는 분에게 먼저 연락해 돌려 달라고 부탁합니다.</li>
        <li>연락이 안 되면 보낸 은행 고객센터에 착오송금이라고 알립니다.</li>
        <li>은행에서 돌려받지 못하면 예금보험공사의 착오송금 반환지원 제도를 문의합니다.</li>
      </ol>
      <p className="mock-api-note">
        시연용 일반 안내입니다. 기한과 수수료는 은행과 예금보험공사 안내를 확인해 주세요.
      </p>
      <button type="button" className="quiet-link" onClick={() => setOpen(false)}>
        접기
      </button>
    </section>
  );
}
