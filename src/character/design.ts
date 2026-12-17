import type { Tier } from '../types';
import { sides, type Point, type skeleton } from './rig';
import { atelier, cloth, face, gem, gold, hair, knit, leather, skin, type Ring } from './tailor';

const champagne = '#f5c67c', rose = '#962340', cocoa = '#482634', fleece = '#ffedd4';

function portrait({ lathe, piping, jewel }: ReturnType<typeof atelier>, female: boolean, tier: Tier) {
  const complexion = female ? '#ffd5bc' : '#efb598';
  const mane = female ? ['#68293b', '#823447', '#592535'] : ['#261f35', '#413248', '#30293e'];
  lathe('head', [complexion, face, .72], [
    [1.332,.025,.029,0,.079],[1.341,.05,.06,0,.055],[1.366,.084,.087,0,.031],
    [1.395,.109,.104,0,.018],[1.423,.128,.119,0,.009],[1.456,.134,.127,0,.001],
    [1.49,.136,.13],[1.522,.135,.128],[1.57,.12,.111],[1.607,.083,.082],[1.624,.023,.03],
  ], 36, (point, angle) => {
    const ridge = Math.exp(-Math.pow(angle * 6, 2) - Math.pow((point.y - 1.422) * 51, 2));
    point.z += ridge * .013 + .005 * Math.sin(angle * 2) ** 2;
  });
  lathe('spine', [complexion, skin], [[1.218,.059,.053],[1.372,.051,.048]], 12);
  lathe('head', [mane[0], hair], [
    [1.352,.086,.055,0,-.069],[1.395,.135,.093,0,-.058],[1.466,.151,.128,0,-.034],
    [1.526,.155,.151,0,-.01],[1.576,.141,.14],[1.62,.099,.107],[1.643,.038,.047],[1.646,.008,.008],
  ], 26);
  for (const sign of [-1, 1]) {
    const centre = sign * .132;
    lathe('head', [complexion, skin], [[1.393,.008,.01,centre],[1.413,.021,.021,centre],
      [1.44,.02,.022,centre],[1.455,.006,.008,centre]], 8);
    if (female || sign < 0) {
      piping('head', [champagne, gold], [[centre,1.414,.015],[centre * 1.11,1.389,.034],[centre * 1.15,1.373,.043]], .003);
      jewel('head', [female ? '#52fff0' : '#ffbc58', gem], [centre * 1.15,1.367,.043], .009, 1.76);
    }
  }
  const locks = tier === 0 ? 11 : 15;
  for (let index = 0; index < locks; index++) {
    const angle = 1.06 + 4.16 * index / (locks - 1);
    const sine = Math.sin(angle), cosine = Math.cos(angle);
    const length = (female ? .397 : .169) + .042 * Math.sin(index * 6.9) - .035 * cosine;
    const wave = Math.sin(angle * 5) * .028;
    const rows: Ring[] = [];
    for (const ratio of [1, .87, .66, .48, .24, 0]) {
      const radius = .137 + .024 * Math.sin(ratio * 4) + ratio * .018 + Math.max(0,ratio-.83)*.107;
      const width = .043 * Math.min(1, (1 - ratio) * 4) + .001;
      rows.push([1.567 - length * ratio, width, width * .52,
        sine * radius + wave * ratio ** 2, cosine * radius - .044 * ratio + .018 * Math.sin(ratio * 7 + angle)]);
    }
    lathe(female ? 'locks' : 'head', [mane[index % 3], hair, .72], rows, 7, (point, _angle, row) => {
      const centre = rows[row][3]!, offset = rows[row][4]!;
      const delta = point.x - centre, depth = point.z - offset;
      point.x = centre + cosine * delta + sine * depth;
      point.z = offset - sine * delta + cosine * depth;
    });
  }
  const fringe = female ? [-.132,-.101,-.072,-.037,-.016,.022,.058,.097,.126] : [-.137,-.106,-.083,-.043,-.018,.026,.048,.094,.138];
  for (const [index, tip] of fringe.entries()) {
    const edge = Math.abs(tip) / .14;
    const end = (female ? 1.525 : 1.507) - .012 * Math.cos(index * 3) - edge ** 8 * (female ? .137 : .071);
    const start = (female ? -.032 : .041) * (1-edge);
    const rows: Ring[] = [];
    for (const ratio of [1,.8,.55,.32,.12,0]) {
      const sweep = tip * (1 - (1-ratio) ** (1 + edge*1.65)) + start * (1 - ratio) + .013 * Math.sin(ratio * Math.PI) * (female ? 1 : -1);
      const depth = (.027 + .132 * Math.sin(Math.sqrt(ratio) * 1.88)) * Math.sqrt(1 - Math.min(.91,(sweep / .157) ** 2));
      const width = .001 + Math.sin(ratio * Math.PI) ** 1.26 * (.035 - edge * .006);
      rows.push([end + (1.652 - end) * (1 - ratio) ** 1.36,width,width * .36,sweep,depth]);
    }
    lathe('head', [mane[(index + 1) % 3], hair, .6], rows, 8, point => { point.z -= point.x ** 2 * .19; });
    if (tier && index % 2 === 1) {
      const sign = tip < 0 ? -1 : 1;
      const wisps: Ring[] = rows.map(([height,width,depth,centre,offset],row) =>
        [height-.016*(1-row/6),width*.37,depth*.45,centre!+sign*.016,offset!+.009]);
      lathe('head', [mane[2],hair,.34],wisps,6);
    }
  }
  if (female) {
    const tilt = (point: {x:number; y:number}) => { point.y -= point.x * .25; };
    lathe('head', [rose, knit], [[1.552,.144,.145],[1.579,.175,.165,-.005,-.01],[1.612,.189,.175,-.017,-.017],
      [1.645,.167,.15,-.029,-.026],[1.673,.107,.092,-.034,-.027],[1.68,.028,.032,-.034,-.027]], 26, tilt);
    lathe('head', [cocoa, leather], [[1.545,.148,.148],[1.56,.157,.155]], 26, tilt);
    lathe('head', [champagne, gold], [[1.554,.156,.155],[1.558,.158,.157]], 26, tilt);
    jewel('head', [rose, cloth], [-.034,1.695,-.026], .015);
    for (let petal = 0; petal < 6; petal++) {
      const angle = petal * Math.PI / 3;
      piping('head', [champagne, gold], [[.117,1.555,.116],[.117 + .026 * Math.sin(angle),1.555 + .029 * Math.cos(angle),.122 - .019 * Math.sin(angle)]], .004);
    }
    jewel('head', ['#72e6d2', gem], [.117,1.555,.119], .012);
  } else {
    for (const sign of [-1,1]) {
      for (let layer = 0; layer < 3; layer++) {
        const offset = -.063 + layer * .049;
        lathe('head', [mane[layer], hair], [[1.528,.012,.025,sign*.158,offset],[1.571,.036,.046,sign*.122,offset],
          [1.607,.042,.037,sign*.088,offset],[1.639,.036,.03,sign*.044,offset],[1.65,.019,.018,sign*.016,offset]], 8);
      }
    }
  }
}

export function design(tier: Tier, bones: ReturnType<typeof skeleton>, female: boolean) {
  const shop = atelier(tier, bones, female);
  const { lathe, piping, jewel, finish } = shop;
  const coat = female ? '#ffe6c6' : '#243656';
  const panel = female ? '#e3ad8a' : '#3b5274';
  const scarf = female ? rose : '#318089';
  const trim = female ? cocoa : '#192033';
  const base = female ? .59 : .682;
  const flare = female ? .236 : .211;
  const chest = female ? .163 : .195;
  portrait(shop, female, tier);
  const pleat = (point: {y:number; z:number}, angle: number) => {
    const fold = Math.max(0, .91 - point.y);
    point.z += fold * .05 * Math.cos(angle * 10);
    point.y -= fold * .15 * (1 - Math.cos(angle));
  };
  lathe('hem', [coat, cloth], [[base,flare,.176],[base+.025,flare,.177],[.785,.197,.15],[.858,.176,.138],
    [.944,.144,.115],[.968,.145,.111]], 30, pleat);
  for (const [lift, size, colour, kind] of [[0,.027,trim,leather],[.032,.006,champagne,gold]] as const) {
    lathe('hem', [colour, kind, .5], [[base+lift,flare+.004,.181],[base+lift+size,flare+.002,.182]], 30, pleat);
  }
  lathe('spine', [coat, cloth], [[.915,.154,.119],[.987,.143,.113],[1.055,chest-.011,.124],
    [1.125,chest,.131,0,.006],[1.188,chest+.023,.111],[1.216,chest-.011,.092],[1.249,.074,.067]], 24);
  lathe('spine', [trim, leather], [[.914,.16,.126],[.926,.16,.125],[.963,.15,.122]], 22);
  for (const sign of [-1,1]) {
    const seam: Point[] = [[.032*sign,1.21,.105],[.034*sign,1.131,.139],[.038*sign,1.065,.123],[.043*sign,.974,.108]];
    piping('spine', [panel, cloth], seam, female ? .005 : .009);
    piping('spine', [panel, leather], [[sign*.1,1.212,.061],[sign*.105,1.16,.099],[sign*.057,1.101,.127],
      [sign*.027,1.162,.132]], .018, 7);
    piping('hem', [panel, cloth], [[sign*.093,.765,.143],[sign*.134,.807,.107],[sign*.165,.84,.06]], .015);
    piping('hem', [champagne, gold], [[sign*.092,.772,.149],[sign*.135,.814,.113],[sign*.166,.847,.065]], .0038);
    piping('hem', [panel, cloth], [[sign*.026,base,.181],[sign*.033,.773,.151],[sign*.041,.917,.118]], .006);
    piping('spine', [champagne, gold], [[sign*.026,.957,.126],[sign*.026,.926,.126],[0,.926,.127],[0,.957,.127],[sign*.026,.957,.126]], .0035);
  }
  for (let index = 0; index < 3; index++) {
    const height = 1.142 - index * .066;
    const offset = [.133,.124,.115][index];
    if (!female) {
      piping('spine', [trim,leather], [[-.086,height,offset-.009],[0,height,offset+.015],[.086,height,offset-.009]], .008);
      piping('spine', [champagne,gold], [[-.028,height-.006,offset+.02],[.028,height+.006,offset+.02]], .011, 7);
    }
    for (const sign of [-1,1]) jewel('spine', [champagne,gold], [sign * (female ? .045 : .078),height,offset-(female ? 0 : .008)], .012);
  }
  for (const side of sides) {
    const sign = side === 'left' ? 1 : -1;
    const arm = `${side}UpperArm` as const, glove = `${side}Hand` as const;
    const leg = `${side}UpperLeg` as const, boot = `${side}LowerLeg` as const, foot = `${side}Foot` as const;
    const sleeve = sign * (female ? .177 : .205), centre = sign * .088;
    lathe(arm, [coat,cloth], [[.695,.053,.057,sleeve],[.762,.064,.063,sleeve],[.818,.061,.064,sleeve],
      [.892,.057,.06,sleeve,.006],[.927,.066,.067,sleeve],[.956,.059,.062,sleeve],[1.09,.062,.07,sleeve],
      [1.158,.072,.077,sleeve],[1.196,.068,.071,sleeve-sign*.006],[1.219,.052,.056,sleeve-sign*.018],
      [1.232,.021,.031,sleeve-sign*.036]], 14);
    lathe(arm, [panel,cloth], [[1.126,.073,.083,sleeve],[1.175,.076,.084,sleeve],[1.201,.072,.077,sleeve-sign*.008],
      [1.23,.046,.046,sleeve-sign*.031]], 14, (point,angle) => { point.y -= .016*sign*Math.sin(angle); });
    lathe(arm, [champagne,gold], [[1.128,.074,.085,sleeve],[1.134,.075,.086,sleeve]], 14,
      (point,angle) => { point.y -= .016*sign*Math.sin(angle); });
    jewel(arm, [champagne,gold], [sleeve+sign*.062,1.15,.047],.011,1.55);
    lathe(arm, [female ? fleece : trim,knit], [[.683,.058,.061,sleeve],[.699,.068,.067,sleeve],[.745,.068,.067,sleeve],[.754,.065,.065,sleeve]], 14);
    lathe(arm, [champagne,gold], [[.759,.066,.065,sleeve],[.768,.067,.066,sleeve]], 12);
    lathe(glove, [trim,leather], [[.565,.012,.019,sleeve,.012],[.58,.028,.035,sleeve,.01],
      [.63,.037,.048,sleeve],[.684,.033,.042,sleeve],[.727,.036,.039,sleeve]], 11);
    lathe(glove, [trim,leather], [[.607,.008,.009,sleeve-sign*.013,.055],[.63,.018,.019,sleeve-sign*.018,.051],
      [.665,.016,.019,sleeve-sign*.014,.026]], 7);
    lathe(leg, [female ? '#4b3241' : '#21223a',cloth], [[.119,.047,.05,centre],[.316,.06,.064,centre,-.006],
      [.405,.052,.057,centre,.005],[.448,.056,.062,centre,.013],[.494,.064,.068,centre,.009],
      [.655,.073,.079,centre],[.792,.072,.074,centre],[.843,.058,.062,centre]], 14);
    const top = female ? .357 : .234;
    lathe(boot, [trim,leather], [[.068,.061,.073,centre],[.143,.057,.064,centre],
      [.17,.06,.066,centre],[top-.056,.07,.071,centre,-.007],[top,.075,.079,centre,-.007]], 14);
    lathe(boot, [female ? fleece : panel,knit], [[top-.032,.079,.081,centre,-.007],[top,.082,.083,centre,-.007],
      [top+.009,.077,.077,centre,-.007]], 14);
    lathe(boot, [panel,leather], [[.148,.059,.066,centre],[.169,.064,.07,centre]], 14);
    jewel(boot, [champagne,gold], [centre+sign*.059,.157,.028], .011);
    lathe(foot, [trim,leather], [[.019,.068,.126,centre,.046],[.053,.07,.123,centre,.047],
      [.076,.065,.112,centre,.04],[.097,.056,.073,centre,.014],[.14,.053,.059,centre]], 16);
    lathe(foot, ['#201624',leather], [[0,.066,.122,centre,.047],[.013,.072,.129,centre,.045],[.03,.071,.128,centre,.045]], 16);
    if (tier > 0) for (let row = 0; row < 3; row++) {
      piping(foot, [champagne,gold], [[centre-.037,.087+row*.012,.089-row*.016],[centre,.093+row*.012,.098-row*.016],
        [centre+.037,.087+row*.012,.089-row*.016]], .0028);
    }
  }
  for (const sign of [-1,1]) {
    lathe('spine', [scarf,knit], [[1.208,.117,.116],[1.232,.149,.143],[1.262,.154,.148],[1.294,.131,.127],[1.305,.089,.09]], 24,
      (point, angle) => { point.y += sign * .019 + sign * .019 * Math.sin(angle) - .009 * Math.cos(angle); });
    lathe('spine', [champagne,gold,.34], [[1.243,.153,.148],[1.246,.154,.149]], 24,
      (point, angle) => { point.y += sign * .019 + sign * .019 * Math.sin(angle) - .009 * Math.cos(angle); });
  }
  jewel('spine', [champagne,gold], [-.067,1.229,.129], .026, 1.24);
  jewel('spine', ['#ffe8a0',gem], [-.067,1.229,.144], .013, 1.27);
  for (const sign of [-1,1]) {
    const end = sign === 1 ? .704 : .826;
    const centre = sign*.102;
    const depth = female ? -.231 : -.195;
    lathe('scarf', [scarf,knit], [[end,.062,.013,centre,depth],[end+.073,.061,.017,centre,depth+.008],
      [.986,.057,.018,sign*.082,depth+.013],[1.11,.066,.018,sign*.043,depth+.034],
      [1.171,.057,.026,sign*.034,-.149],[1.245,.045,.027,sign*.023,-.118]], 14);
    for (const border of [-1,1]) {
      piping('scarf',[champagne,gold],[[centre+border*.058,end+.004,depth-.006],[centre+border*.057,end+.073,depth-.001],
        [sign*.082+border*.054,.986,depth+.003],[sign*.043+border*.062,1.11,depth+.024],
        [sign*.034+border*.05,1.171,-.167],[sign*.023+border*.04,1.245,-.133]],.0021);
    }
    for (const lift of [.017,.039]) piping('scarf', [champagne,gold], [[centre-.06,end+lift,depth],
      [centre,end+lift+.004,depth-.017],[centre+.06,end+lift,depth]], .004);
    for (let spoke=0; spoke<6; spoke++) {
      const angle = spoke*Math.PI/3;
      const branch: Point = [centre+.041*Math.cos(angle),end+.094+.041*Math.sin(angle),depth-.01];
      piping('scarf',[champagne,gold],[[centre,end+.094,depth-.013],branch],.0027);
      if (tier) jewel('scarf',[champagne,gold],branch,.005,1.2);
    }
    jewel('scarf', ['#ffce87',gem], [centre,end+.094,depth-.014], .009, 1.62);
    const count = tier ? 8 : 5;
    for (let tassel = 0; tassel < count; tassel++) {
      const lateral = centre + .11 * (tassel / (count - 1) - .5);
      piping('scarf', [tassel%3 ? scarf : champagne,cloth], [[lateral,end+.002,depth],
        [lateral+sign*.009,end-.035-.007*Math.sin(tassel),depth-.008]], .0055);
    }
  }
  return finish();
}
