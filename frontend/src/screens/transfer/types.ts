/** 사용자가 확인 중인 이체. 보내기 직전에 원본과 다시 대조한다. */
export interface Confirmation {
  fromAccountId: string;
  payeeId: string;
  payeeName: string;
  payeeNumber: string;
  amount: number;
}
