import * as THREE from 'three';
import { Batch, finish } from './batch';
import type { Site } from './layout';

const cedar = 0x613427, brass = 0xe6b865, cream = 0xfff2d7, frost = 0xe9f2ff;
const paint = [0xa53c42, 0x195049, 0x2b5269, 0x873648];
const round = new THREE.CylinderGeometry(.5, .5, 1, 12);
const ball = new THREE.IcosahedronGeometry(.5, 0);
const roofEnd = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);

export function cottageShape(site: Site) {
  const church = site.kind === 'church';
  const eaves = church ? 5.5 : site.height * .635;
  const crest = church ? 9.4 : site.height;
  const chimney = new THREE.Vector3(-site.width * .27, crest + .3, -site.depth * .17);
  return { eaves, crest, chimney };
}

function pitched(batch: Batch, width: number, depth: number, eaves: number, rise: number, simple: boolean) {
  const half = width / 2;
  const slope = Math.atan2(rise, half);
  const span = Math.hypot(rise, half);
  batch.piece(roofEnd, 0, eaves + rise / 3, 0, width / Math.sqrt(3), rise / 1.5, depth, 0xefd4a5, finish.timber);
  for (const side of [-1, 1]) {
    const tilt = -side * slope;
    if (!simple) batch.box(side * half / 2, eaves + rise / 2, 0, span + .94, .28, depth + 1, cedar, 0, tilt);
    batch.box(side * half / 2, eaves + rise / 2 + .23, 0, span + 1.06, .3, depth + 1.08, frost, finish.snow, tilt);
  }
}

function glazing(batch: Batch, east: number, up: number, face: number, width: number, height: number, shutter: number, simple: boolean) {
  batch.panel(east, up, face + .035, width, height, cream, finish.pane);
  if (simple) {
    batch.panel(east,up,face+.02,width+.21,height+.24,cedar,finish.plain);
    batch.panel(east,up,face+.046,.071,height,cedar,finish.plain);
    batch.panel(east,up+.09,face+.046,width,.067,cedar,finish.plain);
    return;
  }
  for (const side of [-1, 1]) {
    const edge = east + side * (width / 2 + .056);
    batch.box(edge, up, face + .065, .12, height + .22, .17, cedar);
    batch.box(east, up + side * (height / 2 + .05), face + .08, width + .26, .11, .2, cedar);
    if (shutter) {
      batch.box(edge + side * .22, up, face + .09, .31, height + .13, .075, shutter, finish.timber);
      for (const strap of [-1, 1]) batch.box(edge + side * .22, up + strap * .37, face + .14, .32, .05, .03, brass);
    }
  }
  batch.box(east, up, face + .085, .055, height, .07, cedar);
  batch.box(east, up + .12, face + .085, width, .055, .07, cedar);
  batch.box(east, up - height / 2, face + .18, width + .32, .085, .22, frost);
}

function belfry(batch: Batch, site: Site) {
  batch.frame.makeTranslation(0, 0, site.depth / 2 - 1.18);
  batch.box(0, 4.65, 0, 3.65, 9.5, 3.15, 0xf8d8bb, finish.stone);
  for (const side of [-1, 1]) {
    batch.box(side * 1.7, 4.2, 1.56, .29, 8.4, .23, cream);
    batch.box(side * 1.42, 10.45, 0, .37, 2.25, 2.92, cedar, finish.timber);
  }
  batch.box(0, 1.54, 1.61, 2.17, 3.2, .21, cedar, finish.timber);
  batch.panel(0, 2, 1.74, 1.35, 1.35, cream, finish.wreath);
  batch.piece(new THREE.CylinderGeometry(1.36,1.36,.12,32).rotateX(Math.PI / 2), 0, 6, 1.62, 1, 1, 1, 0xff9d56, finish.glow);
  for (let petal = 0; petal < 12; petal++) {
    const angle = petal * Math.PI / 6;
    batch.box(0, 6, 1.71, .065, 2.8, .1, cedar, 0, angle / 2);
    batch.piece(ball, .92 * Math.sin(angle), 6 + .92 * Math.cos(angle), 1.7, .34, .56, .14,
      petal % 2 ? 0xe44950 : 0x55c8bd, finish.glow, -angle);
  }
  for (const height of [9.42, 11.62]) batch.box(0, height, 0, 4.04, .28, 3.68, frost, finish.snow);
  batch.piece(new THREE.LatheGeometry([[.08, 1.05], [.41,.86], [.54,.23], [.72,.06], [.72,0], [.52,.1]].map(point => new THREE.Vector2(...point)), 16),
    0, 9.89, 0, 1, 1.32, 1, brass);
  batch.piece(ball, 0, 9.83, 0, .3, .3, .3, brass);
  batch.piece(new THREE.ConeGeometry(2.87, 3.9, 4, 1, false, Math.PI / 4), 0, 13.53, 0, 1, 1, 1, frost, finish.snow);
  batch.box(0, 15.69, 0, .085, 1.33, .085, brass, finish.glow);
  batch.box(0, 15.82, 0, .82, .085, .085, brass, finish.glow);
}

function cottage(batch: Batch, site: Site, simple: boolean) {
  const { width, depth, kind } = site;
  const { eaves, crest, chimney } = cottageShape(site);
  const church = kind === 'church';
  const variant = Number(kind.at(-1)) || 0;
  const shutter = paint[variant % paint.length];
  const face = depth / 2;
  batch.box(0, eaves / 2 - .18, 0, width, eaves + .36, depth, variant % 2 ? 0xffe5bb : 0xe8c69e,
    church ? finish.stone : finish.timber);
  pitched(batch, width, depth, eaves, crest - eaves, simple);
  if (!church) {
    batch.box(chimney.x, crest - 1.11, chimney.z, .72, 2.75, .75, 0xb18576, finish.stone);
    batch.box(chimney.x, crest + .24, chimney.z, .93, .2, .96, frost);
  }
  for (let facade = 0; facade < 4; facade++) {
    const front = facade === 0, length = facade % 2 ? depth : width, edge = facade % 2 ? width / 2 : face;
    batch.frame.makeRotationY(facade * Math.PI / 2);
    for (const side of [-1, 1]) {
      const east = side * length * .288;
      if (!church || !front) {
        glazing(batch, east, church ? 2.7 : 1.48, edge, 1.12, church ? 3.5 : 1.2, shutter, simple);
        if (eaves > 4.6 && !church) glazing(batch, east, eaves - 1.32, edge, 1.08, 1.22, shutter, simple);
      }
      if (!simple) batch.box(side * (length / 2 - .1), eaves / 2, edge, .21, eaves, .26, 0x482b24);
    }
    if (front && !church) {
      batch.box(0, 1.06, edge + .08, 1.32, 2.28, .21, shutter, finish.timber);
      if (!simple) {
        batch.panel(0, 1.54, edge + .21, .94, .98, cream, finish.wreath);
        batch.piece(ball, .48, 1.01, edge + .25, .13, .13, .13, brass);
        batch.box(0, .085, edge + .29, 1.75, .17, .6, 0xbdb4ae, finish.stone);
        batch.box(0, 2.34, edge + .18, 1.79, .16, .48, frost);
        if (variant % 2) {
          batch.box(0, 2.81, edge + .42, width - .24, .18, .9, cedar);
          batch.box(0, 3.61, edge + .82, width - .24, .14, .21, frost);
          for (let rail = -9; rail <= 9; rail++) batch.box(rail * (width - .5) / 18, 3.2, edge + .82, .084, .84, .09, shutter);
        }
      }
    }
    if (facade % 2 === 0 && !church) glazing(batch, 0, eaves + .94, edge, 1.03, 1.12, 0, simple);
    if (simple) {
      batch.panel(0,2.63,edge+.03,length,.22,cedar,finish.plain);
      batch.panel(0,eaves,edge+.03,length,.23,cedar,finish.plain);
      continue;
    }
    if (!front) batch.box(0, .16, edge, length, 1.03, .21, 0xc8b8b1, finish.stone);
    batch.box(0, eaves, edge, length + .27, .21, .37, cedar);
    batch.box(0, 2.66, edge, length + .14, .2, .24, cedar);
    if (facade % 2 === 0) {
      for (const side of [-1,1]) {
        batch.beam(new THREE.Vector3(side * .52, eaves, edge + .12), new THREE.Vector3(side * .26 * width, eaves + 1.23, edge + .12), .145, cedar);
      }
    }
  }
  if (church) belfry(batch, site);
}

function booth(batch: Batch, kind: string) {
  const style = Number(kind.at(-1)) - 1;
  const colour = paint[style];
  batch.box(0, .41, 0, 4, 1.14, 2.35, 0xffd290, finish.timber);
  batch.box(0, 1.01, 0, 4.18, .15, 2.68, cedar);
  batch.box(0, 1.72, -1.13, 4, 1.91, .15, 0xd6aa7a, finish.timber);
  for (const side of [-1,1]) {
    batch.box(side * 1.9, 1.69, 1.1, .146, 2.34, .146, cedar);
    batch.panel(side * 1.86, 2.15, 1.23, .56, .56, cream, finish.wreath);
  }
  for (let stripe = -7; stripe <= 7; stripe++) {
    const tint = stripe % 2 ? colour : cream;
    batch.box(stripe * .302, 2.93, 0, .303, .16, 3.22, tint);
    batch.box(stripe * .302, 2.76, 1.52, .303, .39, .1, tint);
    batch.piece(ball, stripe * .302, 2.57, 1.52, .32, .28, .12, tint);
  }
  batch.box(0, 3.09, 0, 4.67, .21, 3.3, frost, finish.snow);
  batch.box(0, 1.67, -.75, 3.96, .09, .7, cedar);
  for (let item = 0; item < 12; item++) {
    const east = (item - 5.5) * .278;
    const tint = [0xe6af65, 0xcc2832, 0x4b826c, 0xffe9bc][(item + style) % 4];
    batch.piece(round, east, 1.88, -.76, .177, .34, .177, tint);
    batch.piece(round, east, 2.12, -.76, .087, .17, .087, brass);
    if (style === 2 && Math.abs(east) < .61) continue;
    batch.piece(style === 1 ? ball : round, east, 1.18, .93, .253, .21, .253, style ? tint : 0xc58143);
    batch.piece(ball, east, 1.32, .93, .13, .11, .13, brass);
  }
  if (style === 2) {
    batch.piece(round, 0, 1.31, .85, .85, .47, .85, 0x925436);
    batch.piece(round, 0, 1.55, .85, .9, .059, .9, brass);
    batch.piece(round, 0, 1.585, .85, .8, .021, .8, 0x872438);
  }
}

function streetFurniture(batch: Batch, kind: string) {
  if (kind === 'lamp_post') {
    for (const [base, height, diameter] of [[-.28,.68,.45],[.39,2.55,.123],[.44,.11,.25],[2.76,.16,.32],[2.92,.12,.56],[3.55,.11,.61]]) {
      batch.piece(round, 0, base + height / 2, 0, diameter, height, diameter, height < .2 ? brass : 0x243039);
    }
    batch.piece(new THREE.CylinderGeometry(.248,.17,.54,6), 0, 3.29, 0, 1, 1, 1, 0xffc779, finish.glow);
    for (let rib = 0; rib < 6; rib++) {
      const angle = rib * Math.PI / 3;
      batch.box(.215 * Math.sin(angle),3.29,.215 * Math.cos(angle),.035,.58,.035,cedar);
    }
    batch.piece(new THREE.ConeGeometry(.38,.31,8), 0,3.78,0,1,1,1,frost);
    batch.piece(ball,0,3.97,0,.125,.18,.125,brass);
  } else if (kind === 'well') {
    batch.piece(round,0,.39,0,2.28,1.11,2.28,0xbaaba4,finish.stone);
    batch.piece(round,0,.952,0,1.76,.04,1.76,0x142637);
    for (const side of [-1,1]) batch.box(side*.97,1.68,0,.21,1.97,.23,cedar);
    batch.box(0,1.82,0,2.59,.126,.126,cedar);
    batch.box(0,1.46,0,.032,.73,.032,brass);
    batch.box(0,2.74,0,2.71,.23,2.42,cedar);
    batch.box(0,2.91,0,2.82,.2,2.53,frost,finish.snow);
  } else if (kind === 'signpost') {
    batch.box(0,1.1,0,.15,2.8,.15,cedar);
    for (const side of [-1,1]) {
      batch.box(.19*side,2+side*.22,.1,1.15,.32,.115,paint[side+1]);
      batch.box(.19*side,2.17+side*.22,.1,1.17,.063,.17,frost);
      batch.box(.19*side,2+side*.22,.17,.48,.037,.02,brass);
      for (const wing of [-1,1]) batch.box(.39*side,2+side*.22+wing*.045,.17,.16,.035,.02,brass,0,-wing*side*.68);
    }
  } else {
    const bench = kind === 'bench';
    for (const side of [-1,1]) {
      batch.box(side * (bench ? .81 : 1.21),.39,bench ? -.22 : 0,.13,1.41,.14,cedar);
      if (bench) batch.box(side*.81,.17,.22,.13,.64,.14,cedar);
    }
    for (const up of [.71,.93]) batch.box(0,up,bench ? -.22 : 0,bench ? 2 : 2.6,.18,.08,0xf2b27c,finish.timber);
    batch.box(0,1.05,bench ? -.22 : 0,bench ? 2.05 : 2.67,.091,.17,frost);
    if (bench) {
      batch.box(0,.45,0,2,.14,.66,cedar);
      batch.box(0,.53,0,2.06,.063,.68,frost,finish.snow);
    } else {
      for (let slat = -3; slat <= 3; slat++) batch.box(slat*.3,.46,0,.14,1.17,.089,cedar);
    }
  }
}

export function craft(site: Site, simple: boolean) {
  const batch = new Batch();
  if (site.kind.startsWith('house') || site.kind === 'church' || site.kind === 'cabin') cottage(batch, site, simple);
  else if (site.kind.startsWith('stall')) booth(batch, site.kind);
  else streetFurniture(batch, site.kind);
  const geometry = batch.build();
  if (site.kind.startsWith('stall')) geometry.scale(.87,.96,.86);
  return geometry;
}
