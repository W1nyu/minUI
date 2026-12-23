import type { MenuCatalog, MenuId } from "@minui/core";
import { useEffect, useId, useRef } from "react";
import { Icon } from "./Icon.js";
import { ProvenanceBadge } from "./ProvenanceBadge.js";
import type { MinUIInteraction } from "./interaction.js";
import { CandidateList, CategoryList, RepromptList } from "./voiceSearch/SearchResults.js";
import type { SttLike } from "./voiceSearch/types.js";
import { useVoiceSearch } from "./voiceSearch/useVoiceSearch.js";

export type { SttLike } from "./voiceSearch/types.js";

export interface VoiceSearchSheetProps {
  catalog: MenuCatalog;
  onClose: () => void;
  /**
   * 사용자가 고른 메뉴. **미리 채울 값이 함께 온다** (M9).
   *
   * <p>값을 만드는 것은 호스트가 엔진에 준 추출기이고, 그것이 없으면 두 번째 인자가
   * 비어 있을 뿐이다. 화면을 여는 것은 지금까지처럼 호스트다.
   */
  onSelect: (menuId: MenuId, prefill?: Record<string, unknown>) => void;
  /** `@minui/voice`의 SttProvider. 없으면 텍스트 검색만 노출한다. */
  stt?: SttLike;
  /** 호스트가 요청한 경우에만 음성 대기 시간을 요약해 알린다. */
  onInteraction?: (interaction: MinUIInteraction) => void;
  /** 되묻기로도 못 좁혔을 때, 전체 메뉴라는 탈출구를 호스트가 열어 준다. */
  onBrowseAll?: () => void;
}

/**
 * 말로 찾기 (기획안 F4 / §9.2).
 *
 * 지켜야 하는 것 세 가지가 화면 구조를 정한다.
 *   - 후보는 **큰 버튼으로** 최대 3개. 자동 실행하지 않고 사용자가 고른다.
 *   - 인식 실패는 막다른 길이 아니다. 되묻기 문구와 함께 다른 길을 함께 준다.
 *   - 마이크는 버튼을 누른 동안만 열리고, 열린 상태가 화면에 분명히 보인다 (§11.2).
 *
 * 음성을 못 쓰는 환경(권한 거부, 미지원 브라우저)에서도 이 화면은 그대로 쓸모 있다.
 * 텍스트 입력이 언제나 동등한 대안으로 있기 때문이다 — 음성은 보조 경로이지
 * 유일 경로가 아니다 (기획안 §14 리스크 대응).
 */
export function VoiceSearchSheet({
  catalog,
  onClose,
  onSelect,
  stt,
  onInteraction,
  onBrowseAll,
}: VoiceSearchSheetProps) {
  const {
    phase,
    setPhase,
    text,
    setText,
    notice,
    asking,
    aiProposal,
    heardAs,
    choose,
    runTextSearch,
    startListening,
    finishListening,
  } = useVoiceSearch({ onSelect, stt, onInteraction });
  const inputId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const voiceAvailable = stt?.isSupported === true;

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="minui-sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="minui-voice-title"
    >
      <div className="minui-sheet-header">
        <h2 className="minui-sheet-title" id="minui-voice-title">
          말로 찾기
        </h2>
        <button
          type="button"
          className="minui-sheet-close"
          onClick={onClose}
          ref={closeRef}
        >
          <span aria-hidden="true">←</span> 돌아가기
        </button>
      </div>

      <div className="minui-sheet-body">
        {voiceAvailable && (
          <button
            type="button"
            className="minui-mic"
            data-listening={phase.kind === "listening"}
            onClick={() =>
              void (phase.kind === "listening" && stt?.finish
                ? finishListening()
                : startListening())
            }
          >
            <Icon name="mic" />
            {phase.kind !== "listening"
              ? "눌러서 말하기"
              : /*
                 * 끝내는 손잡이가 있으면 무엇을 해야 하는지 글자로 말한다 —
                 * "듣고 있어요"만 떠 있으면 사용자는 계속 기다린다.
                 * 손잡이가 없는 엔진에서는 누를 것이 없으므로 상태만 알린다.
                 */
                stt?.finish
                ? "다 말했어요"
                : "듣고 있어요"}
          </button>
        )}

        {/* 마이크가 열려 있다는 것을 글자로도 알린다 (기획안 §11.2). */}
        <p className="minui-status" role="status">
          {phase.kind === "listening"
            ? phase.heard
              ? `"${phase.heard}"`
              : "말씀해 주세요"
            : asking
              ? "찾는 중"
              : notice}
        </p>

        <form
          className="minui-search-form"
          onSubmit={(event) => {
            event.preventDefault();
            void runTextSearch(text);
          }}
        >
          <label className="minui-group-name" htmlFor={inputId}>
            글로 찾기
          </label>
          <div className="minui-search-row">
            <input
              id={inputId}
              className="minui-search-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="예: 자동이체"
            />
            <button type="submit" className="minui-search-submit">
              찾기
            </button>
          </div>
        </form>

        {/*
          **무엇으로 고쳐 들었는지 먼저 말한다** (AI-6). 결과보다 위에 두는 이유는,
          사용자가 자기 말과 다른 답을 보기 **전에** 왜 다른지 알아야 하기 때문이다.
        */}
        {heardAs && (
          <p className="minui-heard-as" role="status">
            <span className="minui-heard-as-mark">이렇게 들었어요</span>
            <span className="minui-heard-as-query">{heardAs.query}</span>
            <ProvenanceBadge provenance="ai" model={heardAs.model} />
          </p>
        )}

        {phase.kind === "candidates" && (
          <CandidateList
            catalog={catalog}
            candidates={phase.candidates}
            aiProposal={aiProposal}
            onChoose={(menuId) => choose(menuId)}
            onBrowseAll={onBrowseAll}
          />
        )}

        {phase.kind === "reprompt" && (
          <RepromptList
            prompt={phase.prompt}
            choices={phase.choices}
            onChoose={(choice) =>
              setPhase({ kind: "category", name: choice.label, menuIds: choice.menuIds })
            }
          />
        )}

        {phase.kind === "category" && (
          <CategoryList
            catalog={catalog}
            name={phase.name}
            menuIds={phase.menuIds}
            onChoose={(menuId) => choose(menuId)}
          />
        )}
      </div>
    </div>
  );
}
