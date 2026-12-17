import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const groups = {
  env: 'moon dust wind snow-nrg treads ice afterglow horizon pack timber foil',
  village: 'cobbles snow timber window wreath ice fir-rope lantern-silk knit sprig',
  tree: 'bark bark-n fir balsam velvet rime',
  lights: 'glass braid glint dapple',
  ornaments: 'gilt pile felt',
  props: 'atelier',
  particles: 'crystals stellar',
  character: 'wool expressions gilt',
  'PF-perf': 'spruce',
  sky: 'nocturne mulberry cirrus',
  social: 'frost gem',
  vfx: 'frost',
};

export async function plaza() {
  const paths = Object.entries(groups).flatMap(([folder, names]) =>
    names.split(' ').map(name => 'textures/' + folder + '/' + name + '.webp'));
  const images = await Promise.all(paths.map(async path => {
    const size = /expressions|fir\.|spruce/.test(path) ? 192 : /horizon|crystals|atelier|gilt|sprig/.test(path) ? 144 : 80;
    const image = await sharp('public/' + path).resize(size, size, { fit:'inside', withoutEnlargement:true })
      .webp({ quality:72, alphaQuality:80 }).toBuffer();
    return [path, 'data:image/webp;base64,' + image.toString('base64')];
  }));
  const mounts = {};
  for (const asset of ['houses','church','market','plaza']) {
    const file = readFileSync('public/models/village/' + asset + '.glb');
    const model = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
    for (const index of model.scenes[0].nodes) {
      const parent = model.nodes[index];
      mounts[parent.name] = (parent.children ?? []).map(child => model.nodes[child])
        .filter(node => node.extras?.mount).map(node => [node.name, node.translation]);
    }
  }
  const icons = {};
  for (const name of ['crests', 'tokens', 'garnet', 'sigils', 'sprint']) {
    const sprint = name === 'sprint';
    const path = sprint ? 'textures/CT-control/sprint.webp' : 'ui/' + name + '.webp';
    const atlas = await sharp('public/' + path).resize(sprint ? 128 : 192).webp({ quality:80 }).toBuffer();
    icons[name] = 'url(data:image/webp;base64,' + atlas.toString('base64') + ')';
  }
  return JSON.stringify({ images:Object.fromEntries(images), mounts, icons });
}

export function phonePlaza() {
  const invitation = fileURLToPath(new URL('../../src/net/invitation.ts', import.meta.url)).replaceAll('\\', '/');
  return {
    name: 'phone-plaza', apply:'build',
    async buildStart() {
      this.emitFile({ type:'chunk', id:invitation, name:'invitation' });
      this.emitFile({ type:'asset', name:'plaza.json', source:await plaza() });
    },
    transformIndexHtml: {
      order:'post',
      handler(html, { bundle }) {
        const pack = Object.values(bundle).find(item => item.type === 'asset' && item.names.includes('plaza.json'));
        const entry = Object.values(bundle).find(item => item.type === 'chunk' && item.moduleIds.includes(invitation));
        const boot = `<script>
          const timing = performance.getEntriesByType('navigation')[0];
          if (matchMedia('(pointer:coarse)').matches && !['1','2'].includes(new URLSearchParams(location.search).get('tier')) &&
              (timing?.responseStart - timing?.requestStart >= 140 ||
              ['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType))) {
            const link = document.createElement('link');
            link.rel = 'preload'; link.as = 'fetch'; link.crossOrigin = 'anonymous';
            link.fetchPriority = 'low'; link.id = 'plaza-pack'; link.href = './${pack.fileName}';
            document.head.append(link);
            document.documentElement.dataset.arriving = '';
            addEventListener('scene-ready', () => { delete document.documentElement.dataset.arriving; }, {once:true});
          }
        </script>`;
        return html.replace('<script type="module"', `<script type="module" fetchpriority="high" crossorigin src="./${entry.fileName}"></script>\n  <script type="module" fetchpriority="low"`)
          .replaceAll('<link rel="modulepreload"', '<link rel="modulepreload" fetchpriority="low"')
          .replace('</head>', boot + '</head>');
      },
    },
  };
}
