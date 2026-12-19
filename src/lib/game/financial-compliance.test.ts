import {describe,it,expect} from "vitest";
import {createCareer} from "./career";
import {registerOverdue,advanceClaims,registrationBlocked,payFinancialClaim,outstandingClaims,scheduleTransferPayments,tickTransferPayments,negotiateClaim} from "./financial-compliance";
import {transferPlayer,proposeDeal} from "./transfers";
describe("Financial compliance",()=>{
 it("requires an overdue obligation and a decision, then blocks both free agents and loans",()=>{
 const c=createCareer("Teste","corinthians");c.date="2027-01-01";c.balance=1000000;
 expect(registrationBlocked(c)).toBe(false);registerOverdue(c,c.clubId,"Elenco",500000,"wages");expect(registrationBlocked(c)).toBe(false);
 c.date="2027-03-02";advanceClaims(c);expect(registrationBlocked(c)).toBe(false);
 c.date="2027-04-16";advanceClaims(c);expect(registrationBlocked(c)).toBe(true);
 expect(transferPlayer(c,"any","livre",c.clubId,{kind:"buy",fee:0,wage:1000,months:12}).error).toMatch(/Transfer ban/);
 expect(transferPlayer(c,"any","another",c.clubId,{kind:"loan",fee:0,wage:1000,months:6}).error).toMatch(/Transfer ban/);
 expect(proposeDeal(c,"any",{kind:"buy",fee:0,wage:1000,months:12}).error).toMatch(/Transfer ban/);
 const x=c.financialClaims![c.clubId]![0]!;const part=payFinancialClaim(c,x.id,250000).career;expect(registrationBlocked(part)).toBe(true);expect(outstandingClaims(part)).toBe(250000);
 const done=payFinancialClaim(part,x.id,250000).career;expect(registrationBlocked(done)).toBe(false);expect(done.balance).toBe(500000);expect(outstandingClaims(done)).toBe(0);
 });
 it("uses the same restriction for AI and does not remove the club",()=>{const c=createCareer("Teste","corinthians");c.date="2027-01-01";registerOverdue(c,"flamengo","Elenco",10000,"wages");c.date="2027-05-01";advanceClaims(c,"flamengo");expect(registrationBlocked(c,"flamengo")).toBe(true);expect(registrationBlocked(c)).toBe(false);expect(transferPlayer(c,"any","livre","flamengo",{kind:"buy",fee:0,wage:1000,months:12}).error).toMatch(/Transfer ban/);});
});

it("accounts for transfer installment and transfers the overdue settlement to the creditor",()=>{let c=createCareer("T","corinthians");c.date="2027-01-01";c.balance=200; c.aiBalances={flamengo:0};expect(scheduleTransferPayments(c,c.clubId,"flamengo","p",1200,3)).toBe(400);c.date="2027-01-31";tickTransferPayments(c);expect(c.balance).toBe(0);expect(c.aiBalances["flamengo"]).toBe(200);expect(outstandingClaims(c)).toBe(200);tickTransferPayments(c);expect(outstandingClaims(c)).toBe(200);c.balance=500;const x=c.financialClaims![c.clubId]![0]!;c=payFinancialClaim(c,x.id,200).career;expect(c.aiBalances!["flamengo"]).toBe(400);expect(c.balance).toBe(300);});
it("allows a simulated repayment agreement after a decision",()=>{let c=createCareer("T","corinthians");c.date="2027-01-01";registerOverdue(c,c.clubId,"Elenco",400,"wages");c.date="2027-03-02";advanceClaims(c);c.balance=1000;c=negotiateClaim(c,c.financialClaims![c.clubId]![0]!.id).career;expect(c.balance).toBe(900);for(const d of ["2027-04-01","2027-05-01","2027-05-31"]){c.date=d;advanceClaims(c);}expect(outstandingClaims(c)).toBe(0);expect(c.balance).toBe(600);expect(registrationBlocked(c)).toBe(false);});
