import {FMOD_EVENTS,type AudioBackend,type FeedbackEvent} from "./feedback";
import type {SceneMood} from "./view-model";
// Compatible with the number/boolean/trigger handles exposed by an exported Rive ViewModel.
// This module never loads a CDN or creates a renderer itself.
type ValueHandle<T>={value:T};type TriggerHandle={trigger():void};
export interface RiveBindings{number(name:string):ValueHandle<number>|null|undefined;boolean(name:string):ValueHandle<boolean>|null|undefined;trigger(name:string):TriggerHandle|null|undefined}
export type RiveFrame={energy:number;morale:number;fatigue:number;momentum:number;mood:SceneMood};
export function syncRive(vm:RiveBindings,frame:RiveFrame){for(const name of ["energy","morale","fatigue","momentum"] as const){const h=vm.number(name);if(h)h.value=Math.max(0,Math.min(100,frame[name]));}for(const mood of ["calm","match","pressure","deadline","victory"] as const){const h=vm.boolean(mood);if(h)h.value=frame.mood===mood;}}
export function triggerRive(vm:RiveBindings,name:"tap"|"confirmed"|"goal"){vm.trigger(name)?.trigger();}
// The installed FMOD host owns bank loading, platform initialization and its update loop.
// The port is functional once a licensed initialized host is supplied; no fictitious SDK globals.
export interface FmodHost{playOneShot(path:string):void;setPaused(paused:boolean):void;dispose?():void}
export function createFmodBackend(host:FmodHost):AudioBackend{return {play(event:FeedbackEvent){host.setPaused(false);host.playOneShot(FMOD_EVENTS[event]);},pause(){host.setPaused(true);},dispose(){host.dispose?.();}};}
