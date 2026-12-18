import * as THREE from 'three';
import type { Ctx } from '../types';
import { promptSource } from '../ui/prompts';
import { marketFir } from './layout';
import './baubles.css';

export const plaza = [[2.6,8.7],[9,-1.7],[1.75,-9.25],[-5.35,-7.25],[-4.9,8.6]]
  .map(([east,south])=>new THREE.Vector3(east,0,south));
export const complete = (1 << plaza.length)-1;

function count(mask: number) {
  let total = 0;
  while (mask) { total++; mask &= mask-1; }
  return total;
}

function valid(mask: number) {
  return Number.isInteger(mask) && mask>=0 && mask<=complete;
}

export function baubles(ctx: Ctx) {
  const { bus, uniforms: {uTime} } = ctx;
  const controller = new AbortController(), {signal} = controller;
  const state = {picked:0,hung:0,paired:false,finished:-Infinity};
  const prompt = promptSource(bus,{id:'market',icon:'bauble',key:'E',priority:15,action:interact});
  const guide = document.createElement('div');
  guide.className = 'market-guide';
  guide.hidden = true;
  document.body.append(guide);
  let indoors = false, connected = false, guiding = false;
  let next = -1, atTree = false, close = false, lastAngle = Infinity;

  function send() {
    const detail = {action:'baubles',picked:state.picked,hung:state.hung};
    bus.dispatchEvent(new CustomEvent('net:send',{detail}));
  }
  function merge(picked: number, hung: number) {
    const previous = state.hung;
    state.picked |= picked;
    state.hung |= hung;
    if (state.hung===complete && previous!==complete) {
      state.finished = uTime.value;
      const detail = {id:'market-starlight',name:'Ánh sao chợ Noel'};
      bus.dispatchEvent(new CustomEvent('inventory:add',{detail}));
    }
    if (previous!==state.hung && !indoors && ctx.player?.active && ctx.player.position.distanceToSquared(marketFir)<64) {
      if (state.hung===complete) ctx.emit('sound:sfx',{name:'lights-on'});
      else ctx.emit('sound:sfx',{name:'sparkle'});
    }
  }
  bus.addEventListener('net:event',event=>{
    const data = (event as CustomEvent).detail;
    if (data?.action!=='baubles' || data.self!==false || !valid(data.picked) || !valid(data.hung) ||
        (data.hung & data.picked)!==data.hung) return;
    state.paired = true;
    merge(data.picked,data.hung);
    update(indoors);
  },{signal});
  bus.addEventListener('net:partner',event=>{
    const present = !!(event as CustomEvent).detail;
    if (present===connected) return;
    connected = present;
    if (connected) {
      state.paired = true;
      send();
    }
  },{signal});

  function interact() {
    const feet = ctx.player?.position;
    if (!feet || !ctx.player?.active || indoors || signal.aborted || state.hung===complete) return;
    if (atTree && feet.distanceToSquared(marketFir)<=2.45**2) {
      const basket = state.picked & ~state.hung;
      if (!basket) {
        guiding = true;
        update(false);
        return;
      }
      merge(0,basket & -basket);
    } else if (close && next>=0 && !(state.picked & (1<<next)) && feet.distanceToSquared(plaza[next])<=1.65**2) {
      merge(1<<next,0);
      ctx.emit('sound:sfx',{name:'sparkle'});
    } else return;
    guiding = true;
    send();
    update(false);
  }

  function update(inside: boolean) {
    indoors = inside;
    const feet = ctx.player?.active && !inside ? ctx.player.position : undefined;
    const range = feet?.lengthSq() ?? Infinity;
    if (!feet || !Number.isFinite(range) || range>32**2 || Math.abs(feet.y)>2) {
      prompt();
      if (!guide.hidden) guide.hidden = true;
      return;
    }
    const distance = feet.distanceToSquared(marketFir);
    if (state.hung===complete) {
      prompt();
      const hidden = distance>100 || uTime.value-state.finished>4;
      if (guide.hidden !== hidden) guide.hidden = hidden;
      if (!guide.hidden && guide.className!=='market-guide won') {
        guide.className = 'market-guide won';
        guide.setAttribute('role','status');
        guide.textContent = 'Hoan hô! Quà đã vào túi.';
      }
      return;
    }
    next = -1;
    let nearest = Infinity;
    for (let index=0;index<plaza.length;index++) {
      if (state.picked & (1<<index)) continue;
      const range = feet.distanceToSquared(plaza[index]);
      if (range<nearest) { nearest = range; next = index; }
    }
    close = nearest<=1.65**2;
    atTree = distance<=2.45**2;
    const carrying = state.picked!==state.hung;
    if (atTree && carrying) prompt('Treo châu '+count(state.hung)+'/5');
    else if (atTree && !guiding) prompt('Tìm châu');
    else prompt(close ? 'Nhặt châu' : undefined);
    const returnToMarket = carrying && (distance<nearest || next<0);
    const hidden = (!guiding && !state.picked) || (atTree && carrying) || close;
    if (guide.hidden !== hidden) guide.hidden = hidden;
    if (guide.hidden) return;
    const goal = returnToMarket ? marketFir : plaza[next];
    const metres = Math.round(Math.sqrt(returnToMarket ? distance : nearest));
    const line = (returnToMarket ? 'Về chợ' : 'Tìm châu')+'  '+count(state.picked)+'/5   '+metres+' m';
    if (guide.textContent!==line) guide.textContent = line;
    const view = ctx.camera.matrixWorldInverse.elements;
    const angle = Math.round((Math.atan2(goal.x-feet.x,feet.z-goal.z)+Math.atan2(view[2],view[10]))*180/Math.PI);
    if (angle!==lastAngle) {
      guide.style.setProperty('--bearing',angle+'deg');
      lastAngle = angle;
    }
  }
  return {state,update,dispose() {controller.abort(); prompt(); guide.remove();}};
}
