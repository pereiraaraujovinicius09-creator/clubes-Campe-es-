import {describe,it,expect} from "vitest";
import {createCareer,type Fixture} from "./career";
import {archiveClip,historicKey,CLIP_LIMIT,FRAME_LIMIT,type HistoricalClip} from "./historic-replay";
describe("Bounded historical clips",()=>{
 it("retains only recent clips and never grows a full replay per fixture",()=>{const c=createCareer("Teste","corinthians");const clip:HistoricalClip={home:{name:"A",color:"#ffffff"},away:{name:"B",color:"#000000"},frames:Array.from({length:100},(_,i)=>({tick:i,minute:90,score:[1,0],ball:[50,50,0],players:[]}))};let last:Fixture|undefined;for(let i=0;i<CLIP_LIMIT+3;i++){last={id:"clip"+i,round:i,date:c.date,home:c.clubId,away:"flamengo",hg:1,ag:0};archiveClip(c,last,clip);}expect(c.historicalClips).toHaveLength(CLIP_LIMIT);expect(c.historicalClips?.[0]?.frames).toHaveLength(FRAME_LIMIT);expect(c.historicalClips?.[0]?.key).toBe(historicKey(c.season,last!));archiveClip(c,last!,clip);expect(c.historicalClips).toHaveLength(CLIP_LIMIT);expect(clip.frames).toHaveLength(100);});
});
