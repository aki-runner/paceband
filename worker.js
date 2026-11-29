// Runs OpenSCAD (WebAssembly) off the main thread and returns a 2-colour 3MF.
import { createOpenSCAD } from './vendor/openscad.js';
import { build3mf } from './lib/build3mf.js?v=1.0.2';

let assets = null;
async function loadAssets() {
  if (!assets) assets = (async () => {
    const wasmRes = fetch('vendor/openscad.wasm');
    let mod;
    try { mod = await WebAssembly.compileStreaming(wasmRes); }
    catch { mod = await WebAssembly.compile(await (await fetch('vendor/openscad.wasm')).arrayBuffer()); }
    const [scad, font] = await Promise.all([
      fetch('scad/pace_band.scad').then(r => r.arrayBuffer()),
      fetch('scad/fonts/Inter-Bold.otf').then(r => r.arrayBuffer()),
    ]);
    return { mod, scad: new Uint8Array(scad), font: new Uint8Array(font) };
  })();
  try { return await assets; } catch (e) { assets = null; throw e; }
}

function defArg(k, v) {
  if (typeof v === 'boolean' || typeof v === 'number') return `${k}=${v}`;
  return `${k}="${String(v).replace(/["\\]/g, '')}"`;
}

async function renderPart(a, part, params) {
  const log = [];
  const o = await createOpenSCAD({ wasmModule: a.mod, print: () => {}, printErr: s => log.push(s) });
  const m = o.getInstance();
  m.FS.mkdir('/w'); m.FS.mkdir('/w/fonts');
  m.FS.writeFile('/w/pace_band.scad', a.scad);
  m.FS.writeFile('/w/fonts/Inter-Bold.otf', a.font);
  const args = ['/w/pace_band.scad', '-o', '/w/o.off', '--backend=manifold', '-D', `part="${part}"`];
  for (const [k, v] of Object.entries(params)) args.push('-D', defArg(k, v));
  let rc;
  try { rc = m.callMain(args); } catch (e) { throw new Error('OpenSCAD: ' + (e && e.message) + '\n' + log.slice(-5).join('\n')); }
  if (rc !== 0) throw new Error('OpenSCAD exit ' + rc + '\n' + log.slice(-5).join('\n'));
  return new TextDecoder().decode(m.FS.readFile('/w/o.off'));
}

self.onmessage = async ({ data }) => {
  const { id, params, name } = data;
  try {
    self.postMessage({ id, stage: 'load' });
    const a = await loadAssets();
    const out = {};
    const parts = [['body', 'web_body'], ['text', 'web_text'], ['clip', 'web_clip']];
    for (let i = 0; i < parts.length; i++) {
      self.postMessage({ id, stage: 'render', step: i + 1, of: parts.length });
      out[parts[i][0]] = await renderPart(a, parts[i][1], params);
    }
    const bytes = build3mf({ ...out, bandColor: params.band_color, textColor: params.text_color, name });
    self.postMessage({ id, done: true, bytes }, [bytes.buffer]);
  } catch (e) {
    self.postMessage({ id, error: String(e && e.message || e) });
  }
};
