import type { Tier } from '../types';
import { sides, type Point, type skeleton } from './rig';
import { atelier, cloth, face, gem, gold, hair, knit, leather, skin, type Ring } from './tailor';

const champagne = '#f5c67c', rose = '#962340', cocoa = '#482634', fleece = '#ffedd4';

function portrait({ lathe, piping, jewel, strand }: ReturnType<typeof atelier>, female: boolean, tier: Tier) {
  const complexion = female ? '#ffead6' : '#ffdfcb';
  const mane = female ? ['#68293b', '#823447', '#592535'] : ['#261f35', '#413248', '#30293e'];
  lathe('head', [complexion, face, .88], [
    [1.331,.009,.017,0,.084],[1.34,.032,.046,0,.063],[1.366,.076,.086,0,.032],
    [1.395,.103,.104,0,.018],[1.423,.12,.119,0,.009],[1.456,.134,.127,0,.001],
    [1.49,.136,.13],[1.522,.135,.128],[1.57,.12,.111],[1.607,.083,.082],[1.624,.023,.03],
  ], 36, (point, angle) => {
    const ridge = Math.exp(-Math.pow(angle * 6, 2) - Math.pow((point.y - 1.422) * 51, 2));
    if (!female) {
      point.x *= .905;
      point.y -= .012 * Math.max(0,1-(point.y-1.331)/.08);
    }
    point.z += ridge * .015 + .005 * Math.sin(angle * 2) ** 2;
  });
  lathe('spine', [complexion, skin], [[1.208,.056,.05],[1.372,.046,.046]], 12);
  lathe('head', [mane[0], hair], [
    [1.367,.069,.053,0,-.061],[1.395,.103,.093,0,-.058],[1.466,.151,.128,0,-.034],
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
    const length = (female ? .421 : .241) + .044*Math.sin(index*8.7) - .047*cosine;
    const wave = .018*Math.sin(angle*5)-.019;
    const root = female ? 1.596-.036*sine : 1.639;
    const bone = female ? 'locks' : 'head';
    const rows: Ring[] = [];
    for (const ratio of [1,.92,.81,.67,.44,.22,0]) {
      const radius = (female ? .127 : .059)+Math.min(1,ratio*3.3)*(female ? .022 : .085)
        +.013*Math.sin(ratio*4)+.018*ratio**4;
      const width = .043*Math.sin(Math.min(1,(1-ratio)*2.16)*Math.PI/2)+.0005;
      const drift = wave*ratio+.021*Math.sin(8*ratio+angle*3)*ratio;
      rows.push([root-length*ratio,width,width*.55,sine*radius+cosine*drift,
        cosine*radius-sine*drift-(female ? .057 : .033)*ratio]);
    }
    lathe(bone,[mane[index%3],hair,.58],rows,6,(point, _angle, row) => {
      const centre = rows[row][3]!, offset = rows[row][4]!;
      const delta = point.x - centre, depth = point.z - offset;
      point.x = centre + cosine * delta + sine * depth;
      point.z = offset - sine * delta + cosine * depth;
    });
    if (tier || index%2) {
      const over: Ring[] = rows.map(([height,width,,centre,offset],row) => {
        const sweep = .015*Math.sin(row*.93+angle)+.018;
        const lift = row===rows.length-1 ? -.021 : .003+width*.43;
        return [height-.016+row*.003,width*.46,.004,centre!+sine*lift+cosine*sweep,offset!+cosine*lift-sine*sweep];
      });
      strand(bone,mane[(index+1)%3],over,angle);
    }
    if (!female && tier) strand('head',mane[index%3],[
      [1.43+.036*Math.sin(index*4),.0005,.001,sine*.197-.019,cosine*.196-.021],
      [1.513,.026,.008,sine*.174,cosine*.181-.016],
      [1.576,.033,.008,sine*.151+.012*cosine,cosine*.153-.012*sine],
      [1.623,.034,.008,sine*.101+.02*cosine,cosine*.113-.02*sine],
      [1.639,.011,.003,sine*.017,cosine*.02]],angle);
  }
  const fringe = female ? [-.132,-.101,-.072,-.037,-.016,.022,.058,.097,.126] : [-.138,-.113,-.081,-.042,-.019,.015,.041,.095,.138];
  for (const [index, tip] of fringe.entries()) {
    const edge = Math.abs(tip) / .14;
    const end = (female ? 1.526 : 1.522)-.016*Math.cos(index*2.54)-edge**8*(female ? .137 : .077);
    const start = (female ? -.032 : .041) * (1-edge);
    const rows: Ring[] = [];
    for (const ratio of [1,.89,.77,.62,.46,.31,.16,0]) {
      const sweep = tip * (1 - (1-ratio) ** (1 + edge*1.65)) + start * (1 - ratio) + .013 * Math.sin(ratio * Math.PI) * (female ? 1 : -1);
      const depth = (.027 + .132 * Math.sin(Math.sqrt(ratio) * 1.88)) * Math.sqrt(1 - Math.min(.91,(sweep / .157) ** 2));
      const width = .0006+Math.sin(ratio*Math.PI)**1.46*(.035-edge*.004);
      rows.push([end + (1.652 - end) * (1 - ratio) ** 1.36,width,width * .36,sweep,depth]);
    }
    lathe('head', [mane[(index + 1) % 3], hair, .6], rows, 7, point => { point.z -= point.x ** 2 * .19; });
    if (tier || index%2) {
      const sign = tip < 0 ? -1 : 1;
      const wisps: Ring[] = rows.map(([height,width,depth,centre,offset],row) =>
        [height-.016*(1-row/rows.length),width*.27,.0024,centre!+sign*.009,offset!+depth*.86+.004-centre!**2*.19]);
      strand('head',mane[index%3],wisps,0);
    }
  }
  for (const side of sides) {
    const sign = side==='left' ? 1 : -1;
    const curl = `${side}Curl` as const;
    const end = female ? 1.305 : 1.397;
    lathe(curl,[mane[1],hair,.51],[[end,.0004,.001,.109*sign,.107],[end+.043,.011,.014,.129*sign,.109],
      [1.461,.023,.026,.128*sign,.089],[1.514,.021,.022,.119*sign,.08],[1.567,.017,.016,.103*sign,.061]],6);
    strand(curl,mane[0],[[end+.026,.0005,.001,.149*sign,.115],[1.431,.009,.003,.135*sign,.122],
      [1.466,.013,.005,.122*sign,.113],[1.542,.006,.003,.106*sign,.082]],sign*.36);
  }
  const sprout: Point[] = female ? [[-.122,1.53,.093],[-.147,1.553,.101],[-.168,1.559,.102],
    [-.186,1.558,.095],[-.201,1.549,.083],[-.207,1.533,.069],[-.204,1.512,.062]] :
    [[.032,1.629,.005],[.022,1.659,.015],[.003,1.677,.025],[-.022,1.685,.028],
     [-.048,1.683,.024],[-.073,1.67,.016],[-.081,1.654,.01]];
  piping('head',[mane[1],hair,.34],sprout,.008,5,true);
  if (female) {
    const tilt = (point: {x:number; y:number}) => { point.y -= point.x * .195; };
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
      for (let layer = 0; layer < 2; layer++) {
        const offset = -.043 + layer * .066;
        lathe('head', [mane[layer], hair], [[1.485+.022*layer,.001,.001,sign*.164,offset],[1.571,.032,.041,sign*.128,offset],
          [1.607,.042,.037,sign*.088,offset],[1.639,.036,.03,sign*.044,offset],[1.65,.007,.008,sign*.016,offset*.28]], 7);
      }
    }
  }
}

export function design(tier: Tier, bones: ReturnType<typeof skeleton>, female: boolean) {
  const shop = atelier(tier, bones);
  const { lathe, piping, jewel, finish } = shop;
  const coat = female ? '#ffe6c6' : '#324c78';
  const panel = female ? '#d89479' : '#53759c';
  const scarf = female ? rose : '#318089';
  const trim = female ? cocoa : '#25314e';
  const fur = (point: {x:number;y:number;z:number},angle: number) => {
    const nap = .0038*Math.sin(angle*6+point.y*128)+.002*Math.sin(angle*11);
    point.x += nap*Math.sin(angle);
    point.z += nap*Math.cos(angle);
    point.y += .003*Math.cos(angle*8);
  };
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
    const seam: Point[] = [[.012*sign,1.21,.104],[.013*sign,1.131,.138],[.013*sign,1.055,.125],[.013*sign,.984,.115],[.013*sign,.954,.116]];
    piping('spine',[panel,cloth],seam,.0035);
    lathe('spine',[panel,cloth,.5],[[1.084,.001,.001,.06*sign,.121],[1.141,.047,.011,.077*sign,.129],
      [1.175,.053,.014,.091*sign,.108],[1.224,.038,.011,.097*sign,.066]],8,
      point => {point.z -= .44*(point.x*sign-.077);});
    piping('spine',[champagne,gold],[[sign*.131,1.181,.105],[sign*.117,1.141,.119],[sign*.06,1.084,.125],
      [sign*.027,1.141,.152],[sign*.04,1.181,.131]],.003);
    piping('spine',[panel,cloth],[[sign*.059,1.21,-.079],[sign*.092,1.128,-.107],[sign*.076,1.059,-.111],
      [sign*.058,.978,-.108],[sign*.058,.96,-.113]],.004);
    piping('hem', [panel, cloth], [[sign*.093,.765,.143],[sign*.134,.807,.107],[sign*.165,.84,.06]], .015);
    piping('hem', [champagne, gold], [[sign*.092,.772,.149],[sign*.135,.814,.113],[sign*.166,.847,.065]], .0038);
    piping('hem', [panel, cloth], [[sign*.026,base,.181],[sign*.033,.773,.151],[sign*.041,.917,.118]], .006);
    piping('spine', [champagne, gold], [[sign*.026,.957,.126],[sign*.026,.926,.126],[0,.926,.127],[0,.957,.127],[sign*.026,.957,.126]], .0035);
  }
  for (let index = 0; index < 3; index++) {
    const height = 1.112 - index * .061;
    const offset = [.136,.125,.116][index];
    if (!female) {
      piping('spine', [trim,leather], [[-.086,height,offset-.013],[0,height,offset+.015],[.086,height,offset-.013]], .008);
      piping('spine', [champagne,gold], [[-.031,height-.006,offset+.012],[-.022,height-.004,offset+.02],[.022,height+.004,offset+.02],[.031,height+.006,offset+.012]], .009, 6);
    }
    for (const sign of [-1,1]) {
      const button = sign*(female ? .043 : .082);
      const depth = offset-(female ? -.002 : .01);
      lathe('spine',[champagne,gold,.54],[[height-.015,.006,.005,button,depth],[height-.009,.014,.011,button,depth],
        [height+.009,.014,.011,button,depth],[height+.015,.006,.005,button,depth]],7);
      jewel('spine',[female ? rose : trim,leather],[button,height,depth+.01],.008);
    }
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
    lathe(arm, [female ? fleece : '#a9bbcb',knit], [[.683,.054,.056,sleeve],[.693,.069,.069,sleeve],[.719,.073,.072,sleeve],[.745,.068,.067,sleeve],[.754,.063,.063,sleeve]], 18,fur);
    lathe(arm, [champagne,gold], [[.759,.066,.065,sleeve],[.768,.067,.066,sleeve]], 12);
    const mitten = female ? '#7c2543' : '#33416a';
    lathe(glove,[mitten,knit],[[.557,.008,.013,sleeve-sign*.019,.018],[.563,.024,.033,sleeve-sign*.017,.013],
      [.582,.037,.049,sleeve-sign*.008,.008],[.613,.044,.055,sleeve,.003],[.648,.043,.052,sleeve],
      [.682,.034,.042,sleeve],[.717,.038,.043,sleeve]],11);
    lathe(glove,[mitten,knit],[[.599,.007,.009,sleeve-sign*.049,.064],[.605,.016,.016,sleeve-sign*.047,.064],
      [.624,.021,.022,sleeve-sign*.041,.06],[.651,.023,.025,sleeve-sign*.029,.041],
      [.668,.015,.015,sleeve-sign*.019,.023]],8);
    lathe(glove,[champagne,gold,.25],[[.659,.044,.05,sleeve],[.665,.043,.049,sleeve]],10);
    piping(glove,[fleece,cloth],[[sleeve+sign*.038,.651,.003],[sleeve+sign*.044,.616,.011],
      [sleeve+sign*.028,.58,.017],[sleeve+sign*.009,.565,.018]],.0027,4);
    lathe(leg, [female ? '#4b3241' : '#21223a',cloth], [[.119,.047,.05,centre],[.316,.06,.064,centre,-.006],
      [.405,.052,.057,centre,.005],[.448,.056,.062,centre,.013],[.494,.064,.068,centre,.009],
      [.655,.073,.079,centre],[.792,.072,.074,centre],[.843,.058,.062,centre]], 14);
    const top = female ? .357 : .234;
    lathe(boot, [trim,leather], [[.068,.061,.073,centre],[.143,.057,.064,centre],
      [.17,.06,.066,centre],[top-.056,.07,.071,centre,-.007],[top,.075,.079,centre,-.007]], 14);
    lathe(boot, [female ? fleece : '#a9bbcb',knit], [[top-.037,.077,.078,centre,-.007],[top-.018,.085,.087,centre,-.007],
      [top,.082,.083,centre,-.007],[top+.009,.075,.074,centre,-.007]], 18,fur);
    lathe(boot, [panel,leather], [[.148,.059,.066,centre],[.169,.064,.07,centre]], 14);
    jewel(boot, [champagne,gold], [centre+sign*.059,.157,.028], .011);
    lathe(foot, [trim,leather], [[.019,.068,.126,centre,.046],[.053,.07,.123,centre,.047],
      [.076,.065,.112,centre,.04],[.097,.056,.073,centre,.014],[.14,.053,.059,centre]], 16);
    lathe(foot, ['#201624',leather], [[0,.066,.122,centre,.047],[.013,.072,.129,centre,.045],[.03,.071,.128,centre,.045]], 16);
    for (let row=0;row<(tier ? 3 : 2);row++) {
      for (const cross of [-1,1]) {
        const bottom = [.078,.089,.104,.125][row];
        const upper = [.089,.104,.125][row];
        const start = [.139,.104,.076][row], end = [.104,.076,.06][row];
        piping(foot,[fleece,cloth],[[centre+cross*.027,bottom,start],[centre,.49*(bottom+upper)+.005,(start+end)*.5+.011+.003*cross],
          [centre-cross*.027,upper,end]],.0034,4);
        if (tier) jewel(foot,[champagne,gold],[centre+cross*.027,bottom,start],.006);
      }
    }
  }
  for (const sign of [-1,1]) {
    lathe('spine', [scarf,knit], [[1.184,.117,.116],[1.208,.149,.143],[1.233,.154,.148],[1.257,.131,.127],[1.268,.079,.081]], 24,
      (point, angle) => { point.y += sign * .019 + sign * .019 * Math.sin(angle) - .009 * Math.cos(angle); });
    lathe('spine', [champagne,gold,.34], [[1.215,.153,.148],[1.218,.154,.149]], 24,
      (point, angle) => { point.y += sign * .019 + sign * .019 * Math.sin(angle) - .009 * Math.cos(angle); });
  }
  jewel('spine', [champagne,gold], [-.067,1.203,.129], .026, 1.24);
  jewel('spine', ['#ffe8a0',gem], [-.067,1.203,.144], .013, 1.27);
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
    const count = tier ? 12 : 6;
    for (let tassel = 0; tassel < count; tassel++) {
      const lateral = centre + .11 * (tassel / (count - 1) - .5);
      piping('scarf', [tassel%4 ? scarf : champagne,cloth], [[lateral,end+.004,depth],
        [lateral+sign*.004,end-.018,depth-.007],[lateral+sign*.01+.004*Math.sin(tassel),end-.048-.008*Math.sin(tassel),depth-.011]],.005,4,true);
    }
  }
  return finish();
}
