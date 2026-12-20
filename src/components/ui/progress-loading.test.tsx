// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, it, expect } from "vitest";
import { ProgressLoading } from "./progress-loading";
afterEach(cleanup);
describe("Nova Era loading", () => {
  it("does not invent numerical progress when no measurement is supplied", () => {
    render(<ProgressLoading />);
    const p = screen.getByRole("progressbar");
    expect(p.hasAttribute("aria-valuenow")).toBe(false);
    expect(screen.queryByText(/94%/)).toBeNull();
  });
  it("reports completed stages and clamps supplied progress", () => {
    render(<ProgressLoading progress={75} stage="Salvando a carreira" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("75");
    expect(screen.getByText("75%")).toBeTruthy();
  });
});
it("keeps the stop action available and only requests one save", () => {
  let saves = 0;
  render(
    <ProgressLoading
      progress={110}
      stage="Dia 5"
      stop={{ label: "Parar e salvar", onStop: () => saves++ }}
    />,
  );
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
  const stop = screen.getByRole("button", { name: "Parar e salvar" });
  fireEvent.click(stop);
  fireEvent.click(stop);
  expect(saves).toBe(1);
  expect(screen.getByText("Salvando…")).toBeTruthy();
});
