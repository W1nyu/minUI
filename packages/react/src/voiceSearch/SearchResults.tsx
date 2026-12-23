import {
  groupByPath,
  headingText,
  type MenuCatalog,
  type MenuId,
  type RepromptChoice,
  type SearchCandidate,
} from "@minui/core";
import type { AiProposal } from "./types.js";

/** 찾은 메뉴. 큰 버튼으로 최대 3개이고, 여는 것은 언제나 사용자의 탭이다. */
export function CandidateList({
  catalog,
  candidates,
  aiProposal,
  onChoose,
  onBrowseAll,
}: {
  catalog: MenuCatalog;
  candidates: SearchCandidate[];
  aiProposal: AiProposal | null;
  onChoose: (menuId: MenuId) => void;
  onBrowseAll?: (() => void) | undefined;
}) {
  const byId = new Map(catalog.map((menu) => [menu.id, menu]));

  return (
    <section className="minui-group" aria-label="찾은 메뉴">
      <h3 className="minui-group-name">이거 말씀하신 건가요?</h3>

      {/*
        **AI가 낸 것이면 그렇다고 말한다** (AI-9).

        화면에 뜨는 이름과 위험도는 모델의 것이 아니다 — `validateProposal`이
        카탈로그에서 다시 만든다. 모델이 정한 것은 <b>어느 것인지</b>와 <b>왜</b>
        한 줄뿐이고, 그 한 줄도 길이·숫자 검사를 지났다. 버린 것이 있으면 그것도
        적는다: 검증이 있다는 사실은 <b>버린 것을 보여 줄 때만</b> 사용자에게 보인다.
      */}
      {aiProposal &&
        candidates.some((candidate) => candidate.menuId === aiProposal.menuId) && (
          <p className="minui-ai-proposal" role="note">
            <span className="minui-ai-proposal-mark">
              AI 제안 · 메뉴와 위험도는 확인함
              {aiProposal.model ? ` (${aiProposal.model})` : ""}
            </span>
            {aiProposal.why && <span className="minui-ai-proposal-why">{aiProposal.why}</span>}
            {aiProposal.dropped && (
              <span className="minui-ai-proposal-dropped">
                AI가 쓴 설명 한 줄은 버렸어요 — {aiProposal.dropped}
              </span>
            )}
          </p>
        )}
      <ul className="minui-group-list">
        {candidates.map((candidate) => {
          const menu = byId.get(candidate.menuId);
          if (!menu) return null;
          return (
            <li key={candidate.menuId}>
              <button
                type="button"
                className="minui-candidate"
                onClick={() => onChoose(candidate.menuId)}
              >
                <span className="minui-candidate-label">{menu.label}</span>
                {/*
                  **무엇인지**와 **어디 있는지**는 다른 정보라 둘 다 준다.
                  뜻풀이는 `예수금` 같은 말이 뭔지 모를 때, 경로는 후보 이름이
                  서로 닮았을 때(`펀드검색` / `세제혜택펀드검색`) 필요하다.
                  후보는 최대 3개뿐이라 두 줄을 감당할 수 있다 — 전체 메뉴와
                  다른 판단이다.
                */}
                {menu.hint && (
                  <span className="minui-candidate-hint">{menu.hint}</span>
                )}
                {/*
                  **왜 이게 나왔는지**를 배운 말일 때만 적는다 (M8). 카탈로그에
                  원래 있던 말로 찾은 것은 사용자가 설명을 필요로 하지 않는다 —
                  모든 후보에 근거를 달면 그것이 다시 읽을 것이 되어 후보가
                  세 개뿐인 이 화면의 뜻이 사라진다.
                */}
                {candidate.matchedBy === "learned" && (
                  <span className="minui-candidate-learned">
                    전에 이렇게 찾으셨어요
                  </span>
                )}
                <span className="minui-candidate-why">
                  {headingText(menu.path?.join(">") ?? "") || menu.category}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {onBrowseAll && (
        <button type="button" className="minui-search-browse" onClick={onBrowseAll}>
          전체 메뉴에서 찾기
        </button>
      )}
    </section>
  );
}

/** 못 찾았을 때. 되묻되 고를 것을 함께 준다. */
export function RepromptList({
  prompt,
  choices,
  onChoose,
}: {
  prompt: string;
  choices: RepromptChoice[];
  onChoose: (choice: RepromptChoice) => void;
}) {
  return (
    <section className="minui-group" aria-label="다시 찾기">
      {/* 막다른 길을 만들지 않는다 — 되묻되 고를 것을 함께 준다 (기획안 F4). */}
      <h3 className="minui-group-name">{prompt}</h3>
      <ul className="minui-group-list">
        {choices.map((choice) => (
          <li key={choice.label}>
            <button
              type="button"
              className="minui-candidate"
              /*
               * 고른 카테고리로 **검색을 다시 돌리지 않는다.**
               * 카테고리 이름은 검색어가 아니라서(MenuIndex가 일부러 제외한다)
               * 다시 돌리면 같은 되묻기로 돌아온다 — 막다른 길을 없애려던 화면이
               * 스스로 막다른 길이 되는 셈이다. 대신 그 갈래의 메뉴를 바로 보여 준다.
               */
              onClick={() => onChoose(choice)}
            >
              <span className="minui-candidate-label">{choice.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 되묻기에서 고른 갈래의 메뉴 전부. */
export function CategoryList({
  catalog,
  name,
  menuIds,
  onChoose,
}: {
  catalog: MenuCatalog;
  name: string;
  menuIds: MenuId[];
  onChoose: (menuId: MenuId) => void;
}) {
  return (
    <section className="minui-group" aria-label="찾은 메뉴">
      <h3 className="minui-group-name">{name}</h3>
      {/*
        한 갈래가 수백 개일 수 있다(신한 `개인` 아래 400개 넘음). 평평하게 쏟으면
        되묻기를 없애려던 화면이 다시 탐색 문제가 된다 — 상위메뉴로 묶어 보여 준다.
      */}
      {groupByPath(
        /*
         * **고른 쪽이 준 목록을 그대로 쓴다** (M11). 이름으로 다시 거르지 않는다 —
         * 선택지가 갈래 조각(`이체`)일 수 있고 그것은 카테고리 이름이 아니다.
         */
        catalog.filter((menu) => menuIds.includes(menu.id)),
        catalog,
      ).map((group) => (
        <div key={group.heading}>
          {group.heading !== "" && (
            <p className="minui-subgroup-name">{headingText(group.heading)}</p>
          )}
          <ul className="minui-group-list">
            {group.menus.map((menu) => (
              <li key={menu.id}>
                <button
                  type="button"
                  className="minui-candidate"
                  onClick={() => onChoose(menu.id)}
                >
                  <span className="minui-candidate-label">{menu.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
