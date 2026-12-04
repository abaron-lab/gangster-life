// Eingabe: Desktop (Tasten + Maus) und Touch (Joystick + Wischen) automatisch.
export const input = { x: 0, y: 0, bx: 0, by: 0, lookX: 0, lookY: 0, action: false };
const keys = {};
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyE') input.action = true; });
addEventListener('keyup', e => { keys[e.code] = false; });

// Maus: Ziehen = Umsehen
let dragging = false;
addEventListener('mousedown', e => { dragging = !e.target.closest('.ui'); });
addEventListener('mouseup', () => { dragging = false; });
addEventListener('mousemove', e => {
  if (dragging) { input.lookX += e.movementX; input.lookY += e.movementY; }
});

// Touch: links unten Joystick, rechte Bildschirmhälfte wischen = Umsehen
let stick = null, look = null;
const base = document.createElement('div'), knob = document.createElement('div');
if (isTouch) {
  base.style.cssText = 'position:fixed;left:30px;bottom:30px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.25);border:2px solid rgba(255,255,255,.5);pointer-events:none;';
  knob.style.cssText = 'position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.6);';
  base.appendChild(knob);
  document.body.appendChild(base);
}
const R = 60;
function stickPos() { const r = base.getBoundingClientRect(); return [r.left + R, r.top + R]; }
function setStick(t) {
  const [cx, cy] = stickPos();
  let dx = t.clientX - cx, dy = t.clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > R) { dx = dx / len * R; dy = dy / len * R; }
  input.x = dx / R; input.y = -dy / R;
  knob.style.transform = `translate(${dx}px,${dy}px)`;
}
addEventListener('touchstart', e => {
  if (e.target.closest('.ui')) return; // Tasten selbst behandeln
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth / 2 && stick === null) { stick = t.identifier; setStick(t); }
    else if (look === null) { look = { id: t.identifier, x: t.clientX, y: t.clientY }; }
  }
  e.preventDefault();
}, { passive: false });
addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === stick) setStick(t);
    else if (look && t.identifier === look.id) {
      input.lookX += (t.clientX - look.x) * 1.5; input.lookY += (t.clientY - look.y) * 1.5;
      look.x = t.clientX; look.y = t.clientY;
    }
  }
  e.preventDefault();
}, { passive: false });
function end(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === stick) { stick = null; input.x = 0; input.y = 0; knob.style.transform = ''; }
    if (look && t.identifier === look.id) look = null;
  }
}
addEventListener('touchend', end);
addEventListener('touchcancel', end);

// Jeden Frame aufrufen: liest Tasten, gibt Umsehen-Werte ab und setzt sie zurück.
export function pollInput() {
  const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const ky = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const out = { x: kx || input.bx || input.x, y: ky || input.by || input.y, lookX: input.lookX, lookY: input.lookY, action: input.action };
  input.lookX = 0; input.lookY = 0; input.action = false;
  return out;
}
