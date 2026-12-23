import type { MenuId, RepromptChoice, SearchCandidate } from "@minui/core";

export interface SttLike {
  readonly isSupported: boolean;
  start(): Promise<void>;
  stop(): void;
  /**
   * 말이 끝났음을 사용자가 직접 알린다. **선택 계약이다.**
   *
   * <p>있으면 화면이 끝내는 버튼을 만들고, 없으면 저절로 끝나기를 기다린다.
   *
   * <p>처음에는 스스로 끝나지 못하는 엔진(온디바이스 Whisper)을 위한 손잡이였는데,
   * 남긴 이유는 <b>사람 쪽</b>에 있다. 스스로 끝나는 엔진에서도 조용히 말하거나 말끝을
   * 흐리면 인식기가 끊을 때까지 기다려야 하고, <b>고령 사용자가 정확히 그렇게 말한다</b>
   * (기획안 §9.2). 끝을 본인이 정할 수 있으면 그 기다림이 사라진다.
   */
  finish?(): void | Promise<void>;
  /**
   * 이번 발화에서 나올 법한 말을 인식기에 미리 알려 준다 (M22). **선택 계약이다.**
   *
   * <p>`finish?()`와 같은 모양으로 둔다 — 있는 엔진에서만 걸리고, 없는 엔진에서는
   * 화면이 지금까지와 똑같이 돈다.
   */
  setPhrases?(phrases: readonly { phrase: string; boost: number }[]): void;
  /** 오디오가 기기를 떠나지 않는 인식을 쓸 수 있으면 쓴다 (M22). **선택 계약이다.** */
  preferLocal?(value: boolean): void;
  onPartial(callback: (text: string) => void): () => void;
  onFinal(
    callback: (result: {
      text: string;
      confidence: number;
      /**
       * 같은 발화에 대한 다른 후보들. 점수가 높은 것부터 (M21).
       *
       * <p><b>선택 계약이다.</b> 주지 않는 엔진에서는 지금까지처럼 1순위만 본다.
       */
      alternatives?: readonly { text: string; confidence: number }[];
    }) => void,
  ): () => void;
  onError(callback: (error: { code: string; message: string }) => void): () => void;
}

/** 화면이 지금 어느 단계인가. */
export type Phase =
  | { kind: "idle" }
  | { kind: "listening"; heard: string }
  | { kind: "candidates"; candidates: SearchCandidate[] }
  | { kind: "reprompt"; prompt: string; choices: RepromptChoice[] }
  /** 되묻기에서 카테고리를 고른 뒤. 그 카테고리의 메뉴를 그대로 보여 준다. */
  /**
   * 되묻기에서 선택지를 고른 뒤.
   *
   * <p>**`menuIds`를 함께 들고 온다** (M11). 전에는 이름만 들고 와서 화면이 그 이름으로
   * 카탈로그를 다시 걸렀는데, 이제 선택지가 갈래 조각일 수 있어 그렇게 하면 아무것도
   * 안 나온다. 무엇을 보여 줄지는 고른 쪽이 안다.
   */
  | { kind: "category"; name: string; menuIds: MenuId[] };

/** 도우미가 골라 온 메뉴 하나. 검증을 지난 뒤의 모양이다. */
export interface AiProposal {
  menuId: MenuId;
  why?: string | undefined;
  model?: string | undefined;
  dropped?: string | undefined;
}

/** 잘못 들은 말을 무엇으로 고쳐 들었는가. */
export interface HeardAs {
  query: string;
  model?: string | undefined;
}
