import { MathUtils, Vector3, type Group } from 'three';
import type { Ctx } from '../types';
import type { Character } from '../character/rig';
import type { Partner } from '../net/sync';
import { rooftops } from './rooftops';
import { trail } from './trail';

export type Walker = NonNullable<Ctx['player']> & { character: Character; anim: string; velocity: Vector3; yaw: number };
const { clamp, damp, smoothstep } = MathUtils;
const fuel = 5.5, gravity = 17.8, radius = 70;

export function banking() {
  const level = { roll: 0, beat: 0 };
  let last: number | undefined, roll = 0, beat = 0;
  return (dt: number, flyer: Pick<Partner,'yaw'|'velocity'> | null, reduced: boolean) => {
    if (!flyer && last === undefined && !roll && !beat) return level;
    const yaw = flyer?.yaw;
    const turn = last===undefined || yaw===undefined ? 0 : yaw-last;
    last = yaw;
    const rate = Math.atan2(Math.sin(turn),Math.cos(turn))/Math.max(dt,.001);
    roll = reduced ? 0 : damp(roll,clamp(-rate*.143,-.58,.58),Math.abs(rate)>1 ? 11 : 4,dt);
    beat = reduced ? 0 : damp(beat,flyer ? smoothstep(flyer.velocity.y,.4,3) : 0,9,dt);
    return {roll,beat};
  };
}

export function flight(ctx: Ctx, group: Group) {
  const wake = trail(ctx,group);
  const roofs = rooftops(ctx);
  let active: Character | null = null, energy = 1, time = 0, refill = 0;
  function close() {
    if (active) ctx.bus.dispatchEvent(new CustomEvent('wings:close',{detail:{character:active}}));
    active = null;
    time = 0;
  }
  return {
    get energy() { return energy; },
    get showMeter() { return active!==null || refill>0; },
    update(player: Walker | null, enabled: boolean, reduced: boolean, dt = 1/60, held = false) {
      const airborne = player?.active && ['start','jump','air'].includes(player.anim);
      const peak = player?.active ? roofs.sample(player.position,Boolean(enabled && airborne)) : roofs.reset();
      refill = Math.max(0,refill-dt);
      if (peak && player && !held && (airborne || refill>0) && player.velocity.y<=0 && player.position.y-peak.y<1.5) {
        const { position, velocity } = player;
        const spring = airborne ? 8 : 12;
        velocity.x = damp(velocity.x,(peak.x-position.x)*spring,28,dt);
        velocity.z = damp(velocity.z,(peak.z-position.z)*spring,28,dt);
      }
      if (!airborne) {
        if (active && energy<1) refill = .52;
        energy = 1;
      }
      if (!enabled || !airborne || !player) {
        close();
        if (!player?.active) wake.reset();
        return false;
      }
      if (active!==player.character) {
        close();
        active = player.character;
        ctx.bus.dispatchEvent(new CustomEvent('wings:open',{cancelable:true,
          detail:{character:active,position:player.position,velocity:player.velocity}}));
      }
      time += dt;
      const { position, velocity } = player;
      const distance = Math.hypot(position.x,position.z);
      if (distance>radius) {
        position.x *= radius/distance;
        position.z *= radius/distance;
      }
      const edge = smoothstep(distance,61,radius);
      const force = edge*dt*23/Math.max(1,distance);
      velocity.x -= position.x*force;
      velocity.z -= position.z*force;
      const ceiling = 22*Math.sqrt(Math.max(0,1-(distance/radius)**2));
      const floor = ctx.world?.floorAt(position.x,position.z,position.y-.35,.276) ?? 0;
      const lift = held && energy>0 && time>.13;
      if (lift) {
        energy = Math.max(0,energy-dt/fuel);
        const stroke = reduced ? 0 : .58*Math.sin(ctx.uniforms.uTime.value*10.8);
        velocity.y = damp(velocity.y,4.02+stroke,10,dt) + gravity*dt;
      }
      const sink = .48+1.32*smoothstep(position.y-floor,.05,1.18);
      const outward = Math.max(0,position.x*velocity.x+position.z*velocity.z);
      const approach = .64*outward*(22/radius)**2/Math.max(ceiling,1);
      position.y = Math.min(position.y,Math.max(floor,ceiling));
      const headroom = Math.max(floor,ceiling-approach)-position.y;
      const limit = clamp(headroom*2.4,-2.8,5.45);
      velocity.y = Math.min(limit+gravity*dt,Math.max(velocity.y,-sink+gravity*dt));
      return true;
    },
    draw: wake.update,
    dispose() { close(); roofs.reset(); wake.dispose(); },
  };
}
