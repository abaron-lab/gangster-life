import { game, SEASON_ICONS, seasonOf } from './state.js';
import { input } from './input.js';

// Bildschirm-Oberfläche: Geld, Hinweise, Kontext-Button, Auto-Tasten.
const css = document.createElement('style');
css.textContent = `
.ui{font-family:system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none;touch-action:none}
#hud{position:fixed;top:10px;left:64px;right:10px;display:flex;gap:10px;align-items:center;font-size:15px;text-shadow:0 1px 2px #000;pointer-events:none;flex-wrap:wrap}
#hud .pill{background:rgba(0,0,0,.45);padding:4px 10px;border-radius:12px}
#toast{position:fixed;top:56px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.65);padding:8px 14px;border-radius:12px;font-size:16px;opacity:0;transition:opacity .3s;pointer-events:none;text-align:center;max-width:80%}
.btn{position:fixed;background:rgba(0,0,0,.5);border:2px solid rgba(255,255,255,.6);color:#fff;border-radius:16px;font-size:18px;padding:12px 18px;min-width:56px;touch-action:none}
.btn:active{background:rgba(255,255,255,.35)}
#ctx{right:20px;bottom:150px;display:none;background:rgba(224,64,64,.8);font-weight:bold}
#menuBtn{left:10px;top:10px;padding:6px 12px;font-size:22px}
.carbtn{bottom:20px;width:64px;height:64px;font-size:26px;padding:0;display:none}
#fps{position:fixed;right:8px;top:8px;font-size:12px;background:rgba(0,0,0,.5);padding:2px 6px;border-radius:6px;display:none}
`;
document.head.appendChild(css);

const el = (tag, id, cls, html) => {
  const e = document.createElement(tag); if (id) e.id = id; e.className = 'ui ' + (cls || '');
  if (html) e.innerHTML = html; document.body.appendChild(e); return e;
};
const hud = el('div', 'hud');
const toastEl = el('div', 'toast');
const ctx = el('button', 'ctx', 'btn');
export const fpsEl = el('div', 'fps');
export const menuBtn = el('button', 'menuBtn', 'btn', '⋮');

// Auto-Tasten (unten rechts): links, rechts, Gas, Bremse
const carBtns = [];
function carBtn(label, right, key, val) {
  const b = el('button', null, 'btn carbtn', label); b.style.right = right + 'px';
  const on = e => { e.preventDefault(); input[key] = val; };
  const off = e => { e.preventDefault(); input[key] = 0; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
  b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  carBtns.push(b);
}
carBtn('◀', 250, 'bx', -1); carBtn('▶', 180, 'bx', 1);
carBtn('⛽', 80, 'by', 1); carBtn('⏹', 10, 'by', -1);
export function showCarControls(on) { carBtns.forEach(b => b.style.display = on ? 'block' : 'none'); }

let toastT = 0;
export function toast(msg, sec = 2.5) {
  toastEl.textContent = msg; toastEl.style.opacity = 1; toastT = sec;
}

// Aktionen: Module melden pro Frame eine mögliche Aktion (Label + Funktion).
const providers = [];
export const registerAction = fn => providers.push(fn);
let current = null;
ctx.addEventListener('click', () => current && current.run());
addEventListener('keydown', e => { if (e.code === 'KeyE' && current) current.run(); });

export function updateUI(dt) {
  current = null;
  if (!(game.jailT > 0)) for (const p of providers) { current = p(); if (current) break; }
  ctx.style.display = current ? 'block' : 'none';
  if (current) ctx.textContent = current.label + ' (E)';
  if (toastT > 0 && (toastT -= dt) <= 0) toastEl.style.opacity = 0;
  const h = Math.floor(game.time / 60) % 24, m = Math.floor(game.time % 60);
  hud.innerHTML = `<span class="pill">💰 ${Math.floor(game.money)}/${game.bag}</span>` +
    `<span class="pill">❤ ${Math.round(game.hp)}</span><span class="pill">🍔 ${Math.round(game.hunger)}</span><span class="pill">💧 ${Math.round(game.thirst)}</span>` +
    `<span class="pill">⭐ ${'★'.repeat(game.wanted)}${'☆'.repeat(5 - game.wanted)}</span>` +
    `<span class="pill">🕒 ${h}:${String(m).padStart(2, '0')} ${SEASON_ICONS[seasonOf()]}</span>`;
}

// Fenster mit Auswahlzeilen. rowsFn() liefert [{label, sub, run, disabled}] und wird nach jedem Klick neu gelesen.
const panel = el('div', 'panel');
panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,380px);max-height:80vh;overflow:auto;background:rgba(20,20,30,.92);border-radius:18px;padding:14px;display:none;z-index:10;touch-action:pan-y';
let panelRows = null, panelTitle = '';
export const panelOpen = () => panel.style.display === 'block';
export function closePanel() { panel.style.display = 'none'; panelRows = null; }
export function openPanel(title, rowsFn) { panelTitle = title; panelRows = rowsFn; drawPanel(); panel.style.display = 'block'; }
function drawPanel() {
  panel.innerHTML = `<div style="font-size:20px;font-weight:bold;margin-bottom:8px">${panelTitle}</div>`;
  for (const r of panelRows()) {
    const b = document.createElement('button');
    b.className = 'btn'; b.style.cssText = 'position:static;display:block;width:100%;margin:6px 0;text-align:left;font-size:16px;padding:8px 14px';
    b.innerHTML = r.label + (r.sub ? `<br><small style="opacity:.75">${r.sub}</small>` : '');
    if (r.disabled) b.style.opacity = .45;
    b.onclick = () => { if (r.run && !r.disabled) r.run(); if (panelRows) drawPanel(); };
    panel.appendChild(b);
  }
  const c = document.createElement('button');
  c.className = 'btn'; c.style.cssText = 'position:static;display:block;width:100%;margin-top:10px;background:rgba(224,64,64,.7)';
  c.textContent = 'Schließen'; c.onclick = closePanel; panel.appendChild(c);
}
