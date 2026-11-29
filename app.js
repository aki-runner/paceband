import { STR } from './lib/i18n.js?v=1.0.5';
import { compute, validTime, BAND_CHARS } from './lib/race.js?v=1.0.5';

// ---- AdSense: fill in after the site is ready (leave client empty = no ads). ?ads=demo shows placeholders.
const ADSENSE = { client: 'ca-pub-2476309358811533', slotBottom: '2053897700', slotWait: '5696408052' };

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const form = $('#form');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

// ---------------- language
let lang = store.get('pb-lang') || ((navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en');
const t = k => (STR[lang] && STR[lang][k]) ?? STR.ja[k] ?? k;
function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('title');
  document.querySelector('meta[name=description]').content = t('desc');
  $$('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  $$('[data-ph]').forEach(el => { el.placeholder = t(el.dataset.ph); });
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  update();
}
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; store.set('pb-lang', lang); applyLang(); window.gtag?.('event', 'lang_switch', { language: lang }); }));

// ---------------- state
const S = { input_by: 'time', distance: 'full', band_color: '#1A1A1A', text_color: '#FFE800' };
const BAND_SW = [['#1A1A1A', 'Black'], ['#F2F2F2', 'White'], ['#1F3A68', 'Navy'], ['#C8102E', 'Red']];
const TEXT_SW = [['#FFE800', 'Yellow'], ['#F2F2F2', 'White'], ['#FF7A1A', 'Orange'], ['#1A1A1A', 'Black']];

function seg(sel, key, after) {
  $$(sel).forEach(b => b.addEventListener('click', () => { S[key] = b.dataset[Object.keys(b.dataset)[0]]; after && after(); update(); }));
}
seg('[data-by]', 'input_by');
seg('[data-dist]', 'distance');

function swatches(target, list) {
  const box = document.querySelector(`.sw[data-target=${target}]`);
  box.innerHTML = '';
  for (const [c, name] of list) {
    const b = document.createElement('button');
    b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', name); b.dataset.c = c;
    b.addEventListener('click', () => { S[target] = c; update(); });
    box.append(b);
  }
  const l = document.createElement('label');
  l.innerHTML = '+<input type="color">';
  l.setAttribute('aria-label', 'Other color');
  l.querySelector('input').addEventListener('input', e => { S[target] = e.target.value.toUpperCase(); update(); });
  box.append(l);
}
swatches('band_color', BAND_SW);
swatches('text_color', TEXT_SW);

form.addEventListener('input', update);
form.addEventListener('change', update);

function params() {
  const f = Object.fromEntries(new FormData(form));
  return {
    input_by: S.input_by, goal_time: f.goal_time.trim(), goal_pace: f.goal_pace.trim(),
    distance: S.distance, custom_km: Math.min(100, Math.max(1, Number(f.custom_km) || 30)),
    split_km: Number(f.split_km), wrist: Math.min(230, Math.max(130, Math.round(Number(f.wrist) || 170))),
    header: f.header || 'text', header_text: f.header_text.trim(), taper_top: f.taper_top.trim(),
    half_label: f.half_label.trim(), fin_label: f.fin_label.trim(),
    band_w: Number(f.band_w), strap_w: Math.min(Number(f.strap_w), Number(f.band_w)), taper_pace: !!f.taper_pace, show_k: !!f.show_k,
    band_color: S.band_color, text_color: S.text_color,
  };
}

let current = null;
function update() {
  const p = params();
  $$('[data-by]').forEach(b => b.setAttribute('aria-pressed', b.dataset.by === p.input_by));
  $$('[data-dist]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dist === p.distance));
  $$('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === S[b.parentElement.dataset.target]));
  $('#f-time').hidden = p.input_by !== 'time';
  $('#f-pace').hidden = p.input_by !== 'pace';
  $('#f-custom').hidden = p.distance !== 'custom';
  $('#bw-val').textContent = p.band_w + ' mm';
  $('#sw-val').textContent = p.strap_w + ' mm';

  const okTime = p.input_by !== 'time' || validTime(p.goal_time, 3);
  const okPace = p.input_by !== 'pace' || validTime(p.goal_pace, 2);
  $('#e-time').textContent = okTime ? '' : t('badTime');
  $('#e-pace').textContent = okPace ? '' : t('badPace');
  const textOk = [p.header_text, p.taper_top, p.half_label, p.fin_label].every(s => BAND_CHARS.test(s));
  $('#race-err').hidden = textOk;
  $('#make').disabled = !(okTime && okPace && textOk);
  $('#print').disabled = !(okTime && okPace);
  if (!(okTime && okPace)) return;

  const r = compute(p);
  current = { p, r };
  // preview
  const band = $('#pv-band');
  band.style.background = p.band_color; band.style.color = p.text_color;
  band.style.width = Math.round(p.band_w * 6) + 'px';
  for (const id of ['#pv-tail1', '#pv-tail2']) { const e = $(id); e.style.background = p.band_color; e.style.width = Math.round(p.strap_w * 6) + 'px'; }
  const hdr = p.header === 'goal' ? r.goalTxt : p.header === 'text' ? p.header_text : '';
  band.replaceChildren();
  const add = (cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; band.append(d); return d; };
  if (p.taper_top) add('c', p.taper_top);
  if (hdr) add('hd', hdr).style.fontSize = Math.min(24, (p.band_w * 6 - 20) / Math.max(1, hdr.length) * 1.45) + 'px';
  for (const it of r.items) {
    const d = document.createElement('div'); d.className = 'r';
    const a = document.createElement('span'); a.textContent = it.k;
    const b = document.createElement('span'); b.textContent = it.t;
    d.append(a, b); band.append(d);
  }
  if (p.taper_pace) add('c', r.paceTxt);
  $('#pv-goal').textContent = r.goalTxt;
  $('#pv-pace').textContent = r.paceTxt + ' /km';
  $('#pv-w').textContent = `${p.band_w} / ${p.strap_w} mm`;
  $('#pv-l').textContent = r.length + ' mm';
}

// ---------------- 3MF
let worker = null, jobId = 0, lastUrl = null;
const dlg = $('#dlg');
function fileName(p, r) {
  const n = (p.header_text || 'band').replace(/[^A-Za-z0-9-]+/g, '') || 'band';
  return `PaceBand_${n}_${r.goalTxt.replace(/:/g, '-')}.3mf`;
}
$('#make').addEventListener('click', () => {
  if (!current) return;
  const { p, r } = current;
  worker ??= new Worker('worker.js?v=1.0.5', { type: 'module' });
  const id = ++jobId;
  $('#d-making').hidden = false; $('#d-done').hidden = true; $('#d-err').hidden = true;
  $('#d-bar').style.width = '5%'; $('#d-msg').textContent = t('loading');
  dlg.showModal();
  showAd('wait');
  track('make_3mf');
  const { band_color, text_color, ...rest } = p;
  worker.onmessage = ({ data }) => {
    if (data.id !== id) return;
    if (data.error) { console.error(data.error); $('#d-making').hidden = true; $('#d-err').hidden = false; $('#d-err').textContent = t('failed'); return; }
    if (data.stage === 'load') $('#d-bar').style.width = '15%';
    if (data.stage === 'render') { $('#d-bar').style.width = (15 + data.step * 27) + '%'; $('#d-msg').textContent = `${t('renderStep')} ${data.step}/${data.of}`; }
    if (data.done) {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(new Blob([data.bytes], { type: 'model/3mf' }));
      const name = fileName(p, r);
      const a = $('#d-dl'); a.href = lastUrl; a.download = name;
      $('#d-name').textContent = name;
      $('#d-making').hidden = true; $('#d-done').hidden = false;
      track('3mf_ready');
    }
  };
  worker.postMessage({ id, params: { ...rest, band_color, text_color }, name: `Pace band ${p.header_text}`.trim() });
});
$('#d-close').addEventListener('click', () => dlg.close());
$('#d-dl').addEventListener('click', () => track('download_3mf'));

// ---------------- paper
function paperStrip(p, r, bg, fg, line, label) {
  const W = Math.max(20, p.band_w), GLUE = 25, BODY = p.wrist;
  const hdr = p.header === 'goal' ? r.goalTxt : p.header === 'text' ? p.header_text : '';
  const top = (p.taper_top ? 4.5 : 0) + (hdr ? 9 : 0), bot = p.taper_pace ? 5 : 0;
  const n = r.items.length;
  const rowH = Math.min(6.5, (BODY - top - bot - 8) / n);
  const chars = Math.max(...r.items.map(i => i.t.length)) + Math.max(...r.items.map(i => i.k.length)) + 1;
  const fs = Math.min(4.6, rowH * 0.78, (W - 3.4) / (0.62 * chars));
  const wide = [...hdr].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1.1 : 0.72), 0);
  const hs = Math.min(6.5, (W - 3.4) / Math.max(1, wide));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = r.items.map(i => `<div class="r num" style="height:${rowH}mm;font-size:${fs}mm;border-color:${line}"><span>${esc(i.k)}</span><span>${esc(i.t)}</span></div>`).join('');
  return `<div class="strip"><div class="cutlbl">${t('cut')}</div>
    <div class="cutbox" style="width:${W + 1.2}mm;padding:.6mm">
      <div class="glue" style="height:${GLUE}mm">${t('glue')}</div>
      <div class="body" style="height:${BODY}mm;background:${bg};color:${fg}">
        ${p.taper_top ? `<div class="c num">${esc(p.taper_top)}</div>` : ''}
        ${hdr ? `<div class="hd" style="font-size:${hs}mm">${esc(hdr)}</div>` : ''}
        ${rows}
        ${p.taper_pace ? `<div class="c num" style="margin-top:1.5mm">${esc(r.paceTxt)} /km</div>` : ''}
      </div></div><div class="slbl">${label}</div></div>`;
}
$('#print').addEventListener('click', () => {
  track('print_paper');
  if (!current) return;
  const { p, r } = current;
  const dist = p.distance === 'custom' ? `${p.custom_km} km` : t(p.distance === '10k' ? 'k10' : p.distance);
  const title = [p.header_text, p.taper_top].filter(Boolean).join(' ');
  const ticks = [0, 10, 20, 30, 40, 50].map(x => `<i style="left:${x}mm;height:${x % 50 ? 2.5 : 4}mm"></i>`).join('');
  $('#paper').innerHTML = `
    <div class="strips">
      ${paperStrip(p, r, '#FFFFFF', '#111111', '#BBBBBB', t('whiteStrip'))}
      ${paperStrip(p, r, p.band_color, p.text_color, 'rgba(128,128,128,.5)', t('darkStrip'))}
    </div>
    <div class="side">
      <div><div class="num" style="font-weight:800;letter-spacing:.06em">PACE BAND</div>
        <h2>${title.replace(/[&<>]/g, '')}</h2>
        <div class="sub num">${t('goal')} ${r.goalTxt} ・ ${r.paceTxt} /km ・ ${dist} ・ ${p.split_km} km${t('every_')}</div></div>
      <div class="box"><b>${t('paperTitle')}</b><div>1. ${t('paper1')}</div><div>2. ${t('paper2')}</div><div>3. ${t('paper3')}</div></div>
      <div><b>${t('paperCheck')}</b><div class="ruler">${ticks}</div><div class="num" style="font-size:2.8mm">0 — 50 mm</div></div>
      <div class="foot2">paceband.akirunner.com ・ Created by akirunner</div>
    </div>`;
  window.print();
});

// ---------------- ads
// GA4 のイベント（入力内容は送らない）
const track = (name, params = {}) => { try { window.gtag?.('event', name, params); } catch {} };
const demoAds = new URLSearchParams(location.search).get('ads') === 'demo';
let adsLoaded = false;
const adDone = {};
// 作成中の枠は、前の広告が空だったとき、または前の読み込みから60秒以上たってから作り直したときだけ読み込み直す
// （AdSense は操作なしの自動更新を禁止しているので、ユーザーが作ったときだけ・60秒以上あける）
const AD_RELOAD_MS = 60000;
function adCanReload(which, el) {
  if (!adDone[which]) return true;
  if (which !== 'wait') return false;
  const ins = el.querySelector('ins.adsbygoogle');
  return (ins && ins.dataset.adStatus === 'unfilled') || Date.now() - adDone[which] >= AD_RELOAD_MS;
}
function showAd(which) {
  const el = $(which === 'wait' ? '#ad-wait' : '#ad-bottom');
  if (demoAds) { el.hidden = false; el.classList.add('demo'); el.querySelector('.adbox').textContent = which === 'wait' ? 'Ad 300×250' : 'Ad'; return; }
  const slot = which === 'wait' ? ADSENSE.slotWait : ADSENSE.slotBottom;
  if (!ADSENSE.client || !slot || !adCanReload(which, el)) return;
  if (!adsLoaded && !document.querySelector('script[src*="adsbygoogle.js"]')) {
    const s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE.client}`;
    document.head.append(s); adsLoaded = true;
  }
  el.hidden = false;
  el.querySelector('.adbox').innerHTML = `<ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE.client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); adDone[which] = Date.now(); } catch {}
}
showAd('bottom');

document.getElementById('year').textContent = new Date().getFullYear();
applyLang();
