import {describe,it,expect} from "vitest";
import {createCareer} from "./career";
import {sponsorAccount,paySponsorWeek,processSponsorContracts,requestSponsorRenewal,endDefaultedSponsor} from "./commercial-contracts";
describe("Commercial contracts",()=>{
 it("posts each weekly contract payment once",()=>{const c=createCareer("T","corinthians");const amount=c.sponsors.reduce((n,s)=>n+s.weekly,0),cash=c.balance;paySponsorWeek(c);expect(c.balance).toBe(cash+amount);paySponsorWeek(c);expect(c.balance).toBe(cash+amount);});
 it("renews only at the end of the original contract",()=>{let c=createCareer("T","corinthians");const s=c.sponsors[0]!;c.date=s.until;const old=s.until;c=requestSponsorRenewal(c,s.id).career;expect(sponsorAccount(c,s).renewal).toBeDefined();processSponsorContracts(c);expect(c.sponsors[0]!.until).toBe(old);c.date=new Date(Date.parse(old)+86400000).toISOString().slice(0,10);processSponsorContracts(c);expect(c.sponsors[0]!.until>old).toBe(true);});
 it("keeps commercial receivables after termination",()=>{let c=createCareer("T","corinthians");const s=c.sponsors[0]!;c.date="2027-02-01";c.sponsorAccounts={[s.id]:{arrears:1000,paidTotal:0,overdueSince:"2027-01-01",resumeOn:"2027-02-05"}};c=endDefaultedSponsor(c,s.id).career;expect(c.sponsors.some(x=>x.id===s.id)).toBe(false);const cash=c.balance;c.date="2027-02-05";processSponsorContracts(c);expect(c.balance).toBe(cash+1000);processSponsorContracts(c);expect(c.balance).toBe(cash+1000);});
});
