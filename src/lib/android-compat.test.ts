import {beforeEach,describe,it,expect,vi} from "vitest";
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
import {authReturnUrl} from "./auth-navigation";
import {safeExternalUrl} from "./platform-services";
import {createCareer} from "./game/career";
import {createSlot,getSlot} from "./game/career-slots";
import {saveSlotCareer,getSlotSaveStatus} from "./game/career-slot-storage";
beforeEach(()=>{localStorage.clear();vi.restoreAllMocks();});
describe("Android compatibility",()=>{
 it("never sends localhost as an Android email redirect",()=>{expect(authReturnUrl("https://localhost",false,true)).toBe("com.clubecampeao.world://auth/callback");expect(authReturnUrl("https://localhost",true,true)).toBe("com.clubecampeao.world://auth/callback");expect(authReturnUrl("https://example.com",true,false)).toBe("https://example.com/reset-password");});
 it("only opens valid HTTPS external sources",()=>{expect(safeExternalUrl("https://example.com")).toBe("https://example.com/");for(const raw of ["javascript:alert(1)","file:///x","https://user@example.com","http://example.com"])expect(safeExternalUrl(raw)).toBeNull();});
 it("reports disk errors instead of creating a false save",async()=>{const c=createCareer("T","corinthians");const id=createSlot(c.manager,c.clubId,c);expect(getSlot(id)?.manager).toBe("T");vi.spyOn(Storage.prototype,"setItem").mockImplementation(()=>{throw new DOMException("Storage full","QuotaExceededError");});await expect(saveSlotCareer(id,null,{...c,balance:1})).rejects.toThrow();expect(getSlotSaveStatus(id,null)).toBe("error");expect(getSlot(id)?.balance).toBe(c.balance);expect(()=>createSlot("Other",c.clubId,c)).toThrow();});
});
