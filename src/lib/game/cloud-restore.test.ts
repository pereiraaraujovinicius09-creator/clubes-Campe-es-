import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerV2 } from "./career";
import { getSlotDurable, saveSlotDurable } from "./career-slots";
import { listRemoteCareers, loadSlotCareer, restoreRemoteCareer } from "./career-slot-storage";

const account = "user-a";
const row = {
  id: "01234567-0123-4567-8901-0123456789ab",
  user_id: account,
  club_name: "Corinthians",
  season: "2026",
  current_date: "2026-01-05",
  updated_at: "2026-01-05T00:00:00Z",
  manager: "Visitante",
};
const slot = "slot-" + row.id;
const career = {
  version: 2,
  clubId: "corinthians",
  manager: "Visitante",
  season: "2026",
  date: row.current_date,
  balance: 220,
  squad: [],
  fixtures: [],
} as unknown as CareerV2;
const api = vi.hoisted(() => ({ list: vi.fn(), one: vi.fn(), eq: vi.fn(), upsert: vi.fn() }));
vi.mock("./datapack", () => ({
  initializeDataPackStorage: async () => {},
  dataPackClubCatalog: () => [],
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: api.eq }),
      upsert: api.upsert,
    }),
  },
}));
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  api.eq.mockReturnValue({ eq: api.eq, order: api.list, maybeSingle: api.one });
  api.list.mockResolvedValue({ data: [row, { ...row, user_id: "other" }], error: null });
  api.one.mockResolvedValue({ data: { ...row, data: career }, error: null });
});
describe("Restauração de uma carreira em outro aparelho", () => {
  it("só lista a conta ativa e restaura sem enviar dados ao servidor", async () => {
    const results = await listRemoteCareers(account);
    expect(results).toHaveLength(1);
    expect(api.eq).toHaveBeenCalledWith("user_id", account);
    expect(await restoreRemoteCareer(account, results[0]!)).toEqual({ id: slot, copy: false });
    expect(api.eq).toHaveBeenCalledWith("id", row.id);
    expect((await loadSlotCareer(slot, account)).career).toEqual(career);
    expect(api.upsert).not.toHaveBeenCalled();
    expect(await getSlotDurable(slot, "other")).toBeNull();
    expect(await getSlotDurable(slot, null)).toBeNull();
  });
  it("abre uma cópia se o slot local já tiver progresso", async () => {
    const local = { ...career, balance: 1000 };
    await saveSlotDurable(slot, local, account);
    const result = await restoreRemoteCareer(account, (await listRemoteCareers(account))[0]!);
    expect(result.copy).toBe(true);
    expect(result.id).not.toEqual(slot);
    expect(await getSlotDurable(slot, account)).toEqual(local);
    expect(await getSlotDurable(result.id, account)).toEqual(career);
  });
  it("recusa uma conta trocada, uma revisão diferente ou dados parciais", async () => {
    const entry = (await listRemoteCareers(account))[0]!;
    await expect(restoreRemoteCareer("another", entry)).rejects.toThrow(/outra conta/);
    expect(api.one).not.toHaveBeenCalled();
    api.one.mockResolvedValueOnce({
      data: { ...row, data: career, updated_at: "newer" },
      error: null,
    });
    await expect(restoreRemoteCareer(account, entry)).rejects.toThrow(/mudou/);
    api.one.mockResolvedValueOnce({ data: { ...row, data: { version: 2 } }, error: null });
    await expect(restoreRemoteCareer(account, entry)).rejects.toThrow(/incompletos/);
    expect(await getSlotDurable(slot, account)).toBeNull();
  });
  it("distingue falha de conexão de conta sem carreiras", async () => {
    api.list.mockResolvedValueOnce({ data: null, error: { code: "offline" } });
    await expect(listRemoteCareers(account)).rejects.toThrow(/consultar/);
    api.list.mockResolvedValueOnce({ data: [], error: null });
    expect(await listRemoteCareers(account)).toEqual([]);
  });
});
