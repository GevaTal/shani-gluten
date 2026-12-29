// Keys and touch -> 'left' 'right' 'jump' 'roll' 'whip' 'pause', or 'any' for other keys (they only close a card). A swipe acts after 24 px of travel, without waiting for the finger to lift.
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', ArrowDown: 'roll', KeyS: 'roll', Space: 'whip', KeyX: 'whip', Enter: 'whip', Escape: 'pause', KeyP: 'pause' };
const SWIPE = 24;
/** onAct(action). playing(): true while keys belong to the run; menus keep their own keys otherwise. */
export function createInput(target, { onAct, playing, onGesture }) {
  const touches = new Map();
  const inUi = (e) => e.target instanceof Element && e.target.closest('button, a, input, select, [role=button]');
  const onKey = (e) => {
    const a = KEYS[e.code] ?? 'any'; if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code !== 'Escape' && e.target instanceof Element && e.target.closest('input, textarea, select')) return; // typing a name, moving a slider
    if (a === 'pause') { if (!e.repeat) onAct(a, e.code); e.preventDefault(); return; }
    if (!playing()) { if (e.code.startsWith('Arrow')) e.preventDefault(); return; }
    if (a !== 'any') e.preventDefault(); if (!e.repeat) onAct(a);
  };
  const down = (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; if (!playing() || inUi(e)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY, done: false, moved: false }); };
  const move = (e) => {
    const s = touches.get(e.pointerId); if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    // after one swipe the finger must travel again from here, so one long drag can hold several moves only if it turns or goes on clearly
    const a = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'jump' : 'roll';
    if (!s.done || (a !== s.last && Math.max(Math.abs(dx), Math.abs(dy)) > SWIPE * 1.5) || Math.hypot(dx, dy) > SWIPE * 5) { if (playing() && onAct(a)) { touches.delete(e.pointerId); return; } s.last = a; s.done = true; s.x = e.clientX; s.y = e.clientY; } else if (a === s.last) { /* same way: wait for a long second pull */ }
  };
  const up = (e) => { const s = touches.get(e.pointerId); if (!s) return; touches.delete(e.pointerId); if (!s.done && e.type === 'pointerup' && playing()) onAct('whip'); };
  for (const e of ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => onGesture?.(), { capture: true, passive: true }); // before a menu can swallow it: sound may start only here
  addEventListener('keydown', onKey); target.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  target.addEventListener('contextmenu', (e) => e.preventDefault()); target.addEventListener('touchmove', (e) => { if (playing()) e.preventDefault(); }, { passive: false });
}
