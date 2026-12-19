// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { advanceToMatch, createCareer, ensureFields, nextFixture } from "@/lib/game/career";
import { Game } from "./game";

const storage = vi.hoisted(() => ({
  loadSlotCareer: vi.fn(),
  saveSlotCareer: vi.fn().mockResolvedValue(null),
  getSlotSaveStatus: () => "saved",
  subscribeSlotSave: () => () => {},
  retrySlotSave: vi.fn(),
  setActiveSlot: vi.fn(),
}));
type LiveProps = React.ComponentProps<typeof import("@/components/live-match").LiveMatch>;
const live = vi.hoisted(() => ({ current: null as LiveProps | null }));
vi.mock("@/lib/game/career-slot-storage", () => storage);
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useNavigate: () => vi.fn(),
}));
vi.mock("@/components/live-match", () => ({
  LiveMatch: (props: LiveProps) => {
    live.current = props;
    const starters =
      (props.managedSide === "home" ? props.homeSquad : props.awaySquad)?.slice(0, 11) ?? [];
    return (
      <button
        onClick={() =>
          props.onFinish({
            home: 3,
            away: 1,
            goals: [],
            positions: {},
            lineupIds: starters.map((p) => p.id),
            squad: starters.map((p) => ({ id: p.id, energy: 72, injured: false, injuryDays: 0 })),
          })
        }
      >
        Finish test match
      </button>
    );
  },
}));
afterEach(cleanup);

describe("Live career fixture", () => {
  it("keeps the original opponents after saving the result and moving to the next fixture", async () => {
    const career = advanceToMatch(ensureFields(createCareer("Teste", "juventude")));
    career.otherSquads = {};
    career.moments = { initialized: true, pending: [], seen: ["intro"] };
    const original = nextFixture(career);
    storage.loadSlotCareer.mockResolvedValue({ career, rowId: null });
    render(<Game slotId="fixture-test" userId={null} />);
    fireEvent.click(await screen.findByRole("button", { name: /jogar partida/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^jogar$/i }));
    fireEvent.click(await screen.findByRole("button", { name: /ir para partida/i }));
    const opponents = { home: live.current?.home.name, away: live.current?.away.name };
    expect(opponents.home).toBeTruthy();
    expect(opponents.away).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Finish test match" }));
    await waitFor(() => expect(storage.saveSlotCareer).toHaveBeenCalledTimes(1));
    expect(live.current?.home.name).toBe(opponents.home);
    expect(live.current?.away.name).toBe(opponents.away);
    const saved = storage.saveSlotCareer.mock.calls[0]?.[2];
    expect(saved).not.toEqual(career);
    expect(nextFixture(saved)).not.toEqual(original);
  });
});
