import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.js";

/** 첫 화면에서 가상 이체 시연으로 가는 유일한 통로. */
function bankEntry() {
  return screen.getByRole("link", { name: "가상 이체 시연" });
}

describe("첫 화면 — 바깥 시연 도구", () => {
  it("가상 이체는 접을 수 있는 시연 도구 메뉴 안에서 연다", () => {
    render(<App />);

    const actions = screen.getByRole("navigation", { name: "시연 도구" });
    const phone = document.querySelector(".app")!;
    const siteTabs = document.querySelector(".site-tabs")!;
    const toggle = within(actions).getByRole("button", { name: "시연 도구 열기" });

    expect(siteTabs).toContainElement(screen.getByRole("navigation", { name: "이식 대상" }));
    expect(siteTabs).toContainElement(actions);
    expect(within(actions).getByRole("link", { name: "가상 이체 시연" })).toBe(bankEntry());
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    // 이식 통로는 가상 이체 시연 바로 밑에 같이 산다.
    const studioEntry = within(actions).getByRole("button", {
      name: "+ 다른 금융사 얹어 보기",
    });
    expect(studioEntry).toHaveProperty("hidden", false);
    const list = document.querySelector(".external-demo-actions-list")!;
    expect([...list.children]).toEqual([bankEntry(), studioEntry]);
    expect(phone.contains(actions)).toBe(true);
  });

  it("설명 배너 없이 바로 시연으로 들어간다", () => {
    render(<App />);

    expect(screen.queryByText("공모전 시연")).not.toBeInTheDocument();
    expect(screen.queryByText(/말로 찾고|테스트 계좌와|이식 데모|기기 안에서/)).not.toBeInTheDocument();
  });

  it("배포 기준 경로로 이동한다", () => {
    render(<App />);

    // vite의 base가 "/"인 테스트에서는 "/bank/"다. Pages에서는 "/minUI/bank/"가 된다.
    expect(bankEntry()).toHaveAttribute("href", `${import.meta.env.BASE_URL}bank/`);
  });

  it("AI 검증기 진입은 보여 주지 않는다", () => {
    render(<App />);

    expect(screen.queryByRole("button", { name: /AI가 못 하는 것/ })).not.toBeInTheDocument();
  });

  it("이식 통로를 누르면 Studio가 열린다", () => {
    render(<App />);

    const studioEntry = screen.getByRole("button", { name: "+ 다른 금융사 얹어 보기" });
    fireEvent.click(studioEntry);

    expect(screen.getByRole("heading", { name: "MinUI Studio" })).toBeInTheDocument();
  });

  it("금융사 메뉴의 수집·이식 설명을 화면에 보이지 않는다", () => {
    render(<App />);

    expect(screen.queryByText(/수집본|이식 검증용|메뉴 체계를 그대로/)).not.toBeInTheDocument();
  });

  it("홈 카드 편집과 배치 설명 도구를 보이지 않는다", async () => {
    window.history.replaceState(null, "", import.meta.env.BASE_URL);
    render(<App />);

    await screen.findByRole("button", { name: /전체 메뉴/ });
    expect(screen.queryByRole("button", { name: "홈 카드 고르기" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "왜 이렇게 보이나요?" })).not.toBeInTheDocument();
  });
});

describe("첫 화면 — 넓은 화면", () => {
  afterEach(() => vi.unstubAllGlobals());

  function renderWide() {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    window.history.replaceState(null, "", import.meta.env.BASE_URL);
    render(<App />);
  }

  it("원래 메뉴와 쉬운 모드를 함께 보여 준다", async () => {
    renderWide();

    const original = await screen.findByRole("region", { name: "원래 메뉴" });
    const easy = screen.getByRole("region", { name: "쉬운 모드" });
    expect(within(original).getByRole("heading", { name: /메뉴 930개/ })).toBeInTheDocument();
    expect(within(easy).getByRole("heading", { name: /카드 4개/ })).toBeInTheDocument();
    expect(easy.querySelectorAll(".minui-card")).toHaveLength(4);
    // 둘 다 보이므로 전환 버튼은 필요 없다.
    expect(screen.queryByRole("group", { name: "화면 방식" })).not.toBeInTheDocument();
  });

  it("누른 쪽에 화면이 열리고 다른 쪽은 그대로 남는다", async () => {
    renderWide();

    const original = await screen.findByRole("region", { name: "원래 메뉴" });
    const easy = screen.getByRole("region", { name: "쉬운 모드" });

    // 버튼이 930개라 이름으로 찾으면 느리다. 글자로 찾는다.
    fireEvent.click(within(original).getByText("전체계좌"));
    expect(original.querySelector("[role=dialog]")).toHaveAccessibleName("전체계좌");
    expect(easy.querySelector("[role=dialog]")).toBeNull();

    fireEvent.click(easy.querySelector(".minui-card")!);
    expect(easy.querySelector("[role=dialog]")).not.toBeNull();
    expect(original.querySelector("[role=dialog]")).toBeNull();
  });
});
