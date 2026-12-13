'use strict';
const contacts = new Map();
let drag = null;
function resetGesture() {
  contacts.clear();
  drag = null;
  g.dragOn = false;
  g.hx = g.hy = -1;
  $('tip').hidden = true;
  for (const k in _panHeld) _panHeld[k] = false;
}
function pointers() {
  const [a, b] = contacts.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
}
const inside = (x, y) => x >= 0 && y >= 0 && x < g.unlockedW && y < g.unlockedH;
function hover(e) {
  const { tx, ty } = getWorldTile(e, !g.tool || g.tool === '__info' || g.tool === '__demo');
  g.hx = tx;
  g.hy = ty;
  studio.redraw = true;
  const tip = $('tip');
  tip.hidden = true;
  if ((e.pointerType === 'touch' && !g.dragOn) || !inside(tx, ty)) return;
  const b = byId(g.bCell[tx + ',' + ty]);
  let str = '';
  if (g.tool && g.tool !== '__demo' && g.tool !== '__info') {
    const a = placementPreviewMeta(g.tool, g.dragOn ? g.dragSX : tx, g.dragOn ? g.dragSY : ty, tx, ty);
    str = a.okCount
      ? `${a.okCount} × ${label(g.tool)} · ${fm(a.total)}${a.affordable ? '' : ' · Kapital fehlt'}`
      : !g.floor[tx + ',' + ty]
        ? 'Doppelboden fehlt'
        : b
          ? 'Feld belegt'
          : 'Hier nicht möglich';
  } else if (b) {
    const c = b.contractId ? contractById(b.contractId) : null;
    str =
      `${label(b.type)} · ${tx}/${ty}` +
      (c ? '\n' + c.name : reserved(b) ? '\nLastpfad' : B[b.type].cat === 'it' ? '\nFrei' : '');
    if (!healthy(b)) str += '\nStörung';
    if (B[b.type].cat === 'it')
      str +=
        '\n' +
        (isPowered(b) ? 'Strom ✓' : 'Strom fehlt') +
        ' · ' +
        (isCooled(b) ? 'Kühlung ✓' : 'Kühlung fehlt') +
        (b.xcEnabled ? ' · XC' : '');
  }
  if (str) {
    tip.textContent = str;
    tip.hidden = false;
    tip.style.left = clamp(e.clientX + 18, 6, innerWidth - tip.offsetWidth - 6) + 'px';
    tip.style.top = clamp(e.clientY + 22, 6, innerHeight - tip.offsetHeight - 6) + 'px';
  }
}
function beginPointer(e) {
  if (g.campus.defeated) {
    endScreen(false);
    return;
  }
  if (e.button === 2 || (e.button === 0 && e.ctrlKey) || studio.menuFrozen) return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (contacts.size > 1) {
    drag = null;
    g.dragOn = false;
    return;
  }
  foldMobile();
  hover(e);
  const build = e.button === 0 && !e.shiftKey && g.tool && g.tool !== '__info';
  drag = { x: e.clientX, y: e.clientY, pan: !build, far: false, id: e.pointerId };
  if (build && inside(g.hx, g.hy)) {
    g.dragOn = true;
    g.dragSX = g.hx;
    g.dragSY = g.hy;
  }
}
function movePointer(e) {
  if (contacts.has(e.pointerId)) {
    const old = contacts.get(e.pointerId),
      multi = contacts.size > 1,
      p = multi ? pointers() : null;
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (multi) {
      const n = pointers();
      moveCamera(n.x - p.x, n.y - p.y);
      magnify(n.d / p.d, n.x, n.y - world.getBoundingClientRect().top);
      return;
    }
    if (drag?.pan) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.far = true;
      if (drag.far) {
        moveCamera(e.clientX - old.x, e.clientY - old.y);
        g.hx = g.hy = -1;
        $('tip').hidden = true;
        return;
      }
    }
  }
  hover(e);
}
function endPointer(e) {
  contacts.delete(e.pointerId);
  if (drag?.id !== e.pointerId) return;
  const d = drag;
  drag = null;
  const { tx: x, ty: y } = getWorldTile(e, !g.tool || g.tool === '__info' || g.tool === '__demo');
  const building = g.dragOn;
  g.dragOn = false;
  $('tip').hidden = true;
  if (d.far || !inside(x, y) || studio.menuFrozen) return;
  if (building && g.tool) {
    wake();
    const sx = g.dragSX,
      sy = g.dragSY;
    if (g.tool === '__demo') {
      if (x === sx && y === sy) demolish(x, y);
      else
        showConfirmModal(
          'Fläche räumen?',
          `Markierte Fläche von ${Math.abs(sx - x) + 1} × ${Math.abs(sy - y) + 1} Feldern abreißen?`,
          'Räumen',
          'Abbrechen',
          () => demolishRect(Math.min(x, sx), Math.min(y, sy), Math.max(x, sx), Math.max(y, sy)),
        );
    } else {
      const meta = placementPreviewMeta(g.tool, sx, sy, x, y);
      if (!meta.affordable && meta.total > 0) notifyInsufficientFunds(meta.total, label(g.tool));
      else execPlan(g.tool, meta.plan);
    }
    updateUI();
  } else if (d.pan && e.button === 0) {
    const b = byId(g.bCell[x + ',' + y]);
    if (studio.job) extendPath(b);
    else if (b) showBuildingInfo(b.id);
    else if (g.tool === '__info') showTileInfo(x, y);
  }
}
for (const c of [world, canvas]) {
  c.addEventListener('pointerdown', beginPointer);
  c.addEventListener('pointermove', movePointer);
  c.addEventListener('pointerup', endPointer);
  c.addEventListener('pointercancel', resetGesture);
  c.addEventListener('pointerleave', () => {
    if (!drag) {
      g.hx = g.hy = -1;
      $('tip').hidden = true;
    }
  });
}
world.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    magnify(
      Math.exp(clamp(-e.deltaY * 0.00145, -0.3, 0.3)),
      e.clientX,
      e.clientY - world.getBoundingClientRect().top,
    );
    hover(e);
  },
  { passive: false },
);
world.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  resetGesture();
  const { tx, ty } = getWorldTile(e, true);
  if (inside(tx, ty)) openDebugMenuAt(tx, ty, e.clientX, e.clientY);
  else selectTool(null);
});
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase(),
    form = e.target.matches('input,textarea,select');
  if (studio.menuFrozen) {
    if (k === 'escape') {
      e.preventDefault();
      closeModal();
    }
    if (k === 'tab') {
      const els = [
        ...$('modal-box').querySelectorAll('button:not(:disabled),[href],input,select,textarea'),
      ].filter((n) => n.offsetWidth);
      if (e.shiftKey && e.target === els[0]) {
        e.preventDefault();
        els.at(-1)?.focus();
      } else if (!e.shiftKey && e.target === els.at(-1)) {
        e.preventDefault();
        els[0]?.focus();
      }
    }
    return;
  }
  if (form) return;
  if (e.ctrlKey || e.metaKey) {
    if (k === 's') {
      e.preventDefault();
      saveGame();
    }
    if (k === 'l') {
      e.preventDefault();
      loadGame();
    }
    if (k === 'd' && e.shiftKey) {
      e.preventDefault();
      copyStateDump();
    }
    return;
  }
  if (PAN_KEYS.has(e.key)) {
    e.preventDefault();
    setPanKeyState(e.key, true);
    return;
  }
  if (e.repeat) return;
  if (k === 'escape') {
    resetGesture();
    g.overlay = null;
    selectTool(null);
  } else if (k === ' ') {
    e.preventDefault();
    speed(g.paused ? studio.speed : 0);
  } else if (k === '2') selectTool('__demo');
  else if (k === 'm') showMessageLog();
  else if (k === 'home') {
    e.preventDefault();
    resetView();
  } else if (k === '+' || k === '=') magnify(1.2);
  else if (k === '-') magnify(1 / 1.2);
  else if (k === 'f6') {
    e.preventDefault();
    toggleView25d();
  } else if (k === 'f7') {
    e.preventDefault();
    g.perfOverlay = !g.perfOverlay;
    $('meter').hidden = !g.perfOverlay;
  } else if (k === 'f8') {
    e.preventDefault();
    g.debugShowTechIntent = !g.debugShowTechIntent;
  } else for (const i in layers) if (layers[i][3].toLowerCase() === k) toggleOverlay(i);
});
document.addEventListener('keyup', (e) => setPanKeyState(e.key, false));
window.addEventListener('blur', resetGesture);
window.addEventListener('resize', () => {
  if (studio.ready) resetView();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clockFreeze();
    resetGesture();
  } else clockResume();
  balance();
});
$('modal-bg').addEventListener('click', (e) => {
  if (e.target === $('modal-bg')) closeModal();
});
new MutationObserver(() => {
  const open = $('modal-bg').classList.contains('open');
  if (open && !studio.menuFrozen) {
    clockFreeze();
    studio.menuFrozen = true;
    resetGesture();
    studio.returnFocus = document.activeElement;
    $('modal-box').focus({ preventScroll: true });
  }
  if (!open && studio.menuFrozen) resumeMenu();
  if (open) {
    const title = $('modal-title');
    title.textContent = cleanText(title.textContent);
    $('modal-body').scrollTop = 0;
  }
  balance();
}).observe($('modal-bg'), { attributes: true, attributeFilter: ['class'] });
init();
