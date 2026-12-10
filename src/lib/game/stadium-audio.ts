// Original procedural stadium sound. No external recordings, samples, lyrics or borrowed tunes.
// Web Audio is started only from a user gesture. All nodes are disposed when a match closes.
export type CrowdReaction="home-goal"|"away-goal"|"chance";
export class StadiumAudio{
 private context:AudioContext;
 private master:GainNode;
 private crowd:GainNode;
 private noise:AudioBufferSourceNode;
 private noiseBuffer:AudioBuffer;
 private pulse:GainNode;
 private lfo:OscillatorNode;
 private timer:ReturnType<typeof setInterval>|null=null;
 private active=false;
 private disposed=false;
 private strength=.7;
 private loud=.55;
 private special:boolean;
 private step=0;
 constructor(special=false){
  const C=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!C)throw Error("Áudio indisponível neste navegador");
  this.context=new C();const ctx=this.context;this.special=special;
  this.master=ctx.createGain();this.master.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=18;limiter.ratio.value=8;limiter.attack.value=.01;limiter.release.value=.25;
  this.master.connect(limiter).connect(ctx.destination);
  this.crowd=ctx.createGain();this.crowd.gain.value=.12;this.crowd.connect(this.master);
  this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
  const data=this.noiseBuffer.getChannelData(0);let smooth=0;
  for(let i=0;i<data.length;i++){smooth=.84*smooth+.16*(Math.random()*2-1);data[i]=smooth;}
  this.noise=ctx.createBufferSource();this.noise.buffer=this.noiseBuffer;this.noise.loop=true;
  const broad=ctx.createBiquadFilter();broad.type="bandpass";broad.frequency.value=620;broad.Q.value=.7;
  this.noise.connect(broad).connect(this.crowd);
  this.pulse=ctx.createGain();this.pulse.gain.value=.16;this.pulse.connect(this.crowd);
  // Nonverbal, diffuse stadium roar made by filtered noise, not recorded voices.
  for(const [hz,q,vol] of [[350,3,.6],[850,4,.45],[1500,3,.22]]){const form=ctx.createBiquadFilter();form.type="bandpass";form.frequency.value=hz!;form.Q.value=q!;const mix=ctx.createGain();mix.gain.value=vol!;this.noise.connect(form).connect(mix).connect(this.pulse);}
  this.lfo=ctx.createOscillator();this.lfo.type="sine";this.lfo.frequency.value=special?2.1:1.55;const depth=ctx.createGain();depth.gain.value=.075;this.lfo.connect(depth).connect(this.pulse.gain);this.noise.start();this.lfo.start();
 }
 async enable(){if(this.disposed)return;await this.context.resume();}
 setVolume(value:number){this.loud=Math.max(0,Math.min(.7,value));this.apply();}
 setIntensity(value:number){this.strength=Math.max(.15,Math.min(1,value));this.apply();}
 setActive(on:boolean){if(this.disposed)return;this.active=on;this.apply();if(on&&!this.timer)this.timer=setInterval(()=>this.beat(),this.special?245:380);if(!on&&this.timer){clearInterval(this.timer);this.timer=null;}}
 private apply(){if(this.disposed)return;const now=this.context.currentTime;this.master.gain.setTargetAtTime(this.active?this.loud*.6:0,now,.10);this.crowd.gain.setTargetAtTime(.08+this.strength*.32,now,.22);}
 private beat(){if(!this.active||this.disposed||this.context.state!=="running")return;const ctx=this.context,now=ctx.currentTime;const beat=this.step++%8;
 // Original syncopated drum/clap rhythm; not a transcription of any song.
 const strong=this.special?[0,3,4,6].includes(beat):beat%4===0;
 if(strong){const osc=ctx.createOscillator(),env=ctx.createGain();osc.type="sine";osc.frequency.setValueAtTime(106,now);osc.frequency.exponentialRampToValueAtTime(49,now+.16);env.gain.setValueAtTime((this.special?.11:.06)*this.strength,now);env.gain.exponentialRampToValueAtTime(.001,now+.23);osc.connect(env).connect(this.master);osc.start(now);osc.stop(now+.25);osc.onended=()=>{osc.disconnect();env.disconnect();};}
 if(beat%2===1||this.special&&beat===6){const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();n.buffer=this.noiseBuffer;filter.type="highpass";filter.frequency.value=1300;gain.gain.setValueAtTime(.10*this.strength,now);gain.gain.exponentialRampToValueAtTime(.001,now+.07);n.connect(filter).connect(gain).connect(this.master);n.start(now,Math.random()*2,.09);n.onended=()=>{n.disconnect();filter.disconnect();gain.disconnect();};}
 }
 react(kind:CrowdReaction){if(!this.active||this.disposed)return;const ctx=this.context,now=ctx.currentTime,peak=kind==="home-goal"?1:kind==="chance"?.6:.12;const gain=this.crowd.gain;gain.cancelScheduledValues(now);gain.setTargetAtTime(peak,now,.08);gain.setTargetAtTime(.08+this.strength*.32,now+(kind==="home-goal"?2.8:.65),.65);}
 dispose(){if(this.disposed)return;this.setActive(false);this.disposed=true;try{this.noise.stop();this.lfo.stop();}catch{}void this.context.close().catch(()=>{});}
}
