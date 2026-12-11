import { describe, expect, it } from "vitest";
import { advanceMatchBatch, buildClub, buildSquad, createWorld } from "./simulation";

function fixture(){
 const team=(name:string)=>buildClub({name,short:name,color:"#ffffff",rating:75},buildSquad(name,75),"4-3-3");
 const w=createWorld(team("Home"),team("Away"),"pass-regression","home");
 w.running=true;
 return w;
}

describe("fixed pass trajectory",()=>{
 it("does not steer a pass toward a moving receiver every tick",()=>{
  const w=fixture(),receiver=w.clubs.home.starters[1]!;
  for(const p of w.clubs.away.starters){Object.assign(w.positions.away[p.id]!,{x:95,y:95,vx:0,vy:0});}
  Object.assign(w.positions.home[receiver.id]!,{x:65,y:65,vx:0,vy:0});
  Object.assign(w.ball,{x:20,y:20,z:0,side:"home",mode:"pass",ownerId:null,targetId:receiver.id,passDestination:{x:60,y:20},passTicks:0,vx:5,vy:0,vz:0});
  const next=advanceMatchBatch(w,1);
  expect(next.ball.mode).toBe("pass");
  expect(next.ball.x).toBeCloseTo(25);
  expect(next.ball.y).toBeCloseTo(20);
  expect(next.ball.passDestination).toEqual({x:60,y:20});
 });
 it("does not give a loose ball to a distant player instantly",()=>{
  const w=fixture();
  for(const side of ["home","away"] as const){for(const p of w.clubs[side].starters){Object.assign(w.positions[side][p.id]!,{x:90,y:90,vx:0,vy:0});}}
  Object.assign(w.ball,{x:10,y:10,z:0,mode:"loose",ownerId:null,targetId:null,vx:0,vy:0,vz:0});
  const next=advanceMatchBatch(w,1);
  expect(next.ball.ownerId).toBeNull();
  expect(next.ball.x).toBe(10);
  expect(next.ball.y).toBe(10);
 });
});

describe("coordinated team steering",()=>{
 it("keeps one ball hunter per team when the ball is loose",()=>{
  const w=fixture();
  for(const side of ["home","away"] as const)for(const p of w.clubs[side].starters)Object.assign(w.positions[side][p.id]!,{x:90,y:90,vx:0,vy:0});
  Object.assign(w.ball,{x:10,y:10,z:0,mode:"loose",ownerId:null,targetId:null,vx:0,vy:0});
  const next=advanceMatchBatch(w,1);
  for(const side of ["home","away"] as const){
   const hunters=Object.values(next.positions[side]).filter(p=>p.tx===10&&p.ty===10);
   expect(hunters).toHaveLength(1);
  }
 });
 it("keeps movement and match positions finite across a match",()=>{
  let w=fixture();
  for(let i=0;i<24&&!w.finished;i++){
   w.running=true;w=advanceMatchBatch(w,80);
   for(const side of ["home","away"] as const){
    for(const p of Object.values(w.positions[side])){
     expect(Number.isFinite(p.x)&&Number.isFinite(p.y)).toBe(true);
     expect(p.x).toBeGreaterThanOrEqual(1);expect(p.x).toBeLessThanOrEqual(99);
     expect(p.y).toBeGreaterThanOrEqual(1);expect(p.y).toBeLessThanOrEqual(99);
    }
    expect(w.stats[side].completedPasses).toBeLessThanOrEqual(w.stats[side].passes);
   }
  }
  expect(w.finished).toBe(true);
 });
});
