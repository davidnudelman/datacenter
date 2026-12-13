'use strict';
const $ = (id) => document.getElementById(id);
const world = $('world'),
  screenPen = world.getContext('2d', { alpha: false });
const scene = {
  cache: document.createElement('canvas'),
  dirty: true,
  ordered: [],
  stamp: '',
  scale: 1,
  zoom: 1,
  tx: 0,
  ty: 0,
  ratio: 1,
  t: 0,
  hover: null,
  burst: null,
};
function invalidateScene() {
  scene.check = true;
}
function measure() {
  const el = $('stage');
  scene.w = el.clientWidth;
  scene.h = el.clientHeight;
  scene.ratio = Math.min(devicePixelRatio || 1, 2);
  world.width = Math.round(scene.w * scene.ratio);
  world.height = Math.round(scene.h * scene.ratio);
  const W = scene.w,
    H = scene.h,
    side =
      W >= 1020
        ? parseFloat(getComputedStyle($('stage')).getPropertyValue('--left')) +
          parseFloat(getComputedStyle($('stage')).getPropertyValue('--right')) +
          32
        : 0;
  let sx = (W - side) / (32 * (g.unlockedW + g.unlockedH) + 38),
    sy = (H - 90) / (16 * (g.unlockedW + g.unlockedH) + 40);
  if (W < 1020) sx *= W < 640 ? 1.52 : 1.04;
  scene.fit = Math.max(0.31, Math.min(sx, sy) * 1.01);
}
function centerIso(x, y) {
  scene.tx = scene.w / 2 - (scene.w >= 1020 ? 18 : 0) - vx(x, y) * scene.zoom;
  scene.ty = scene.h / 2 - 9 - vy(x, y) * scene.zoom;
}
function resetView() {
  measure();
  scene.zoom = scene.fit;
  centerIso(g.unlockedW / 2, g.unlockedH / 2);
  scene.dirty = true;
  if (g.introMode) {
    scene.zoom *= 1.24;
    centerIso(6.5, 5);
  }
  if (!studio.iso) {
    canvasWrap.scrollLeft = 0;
    canvasWrap.scrollTop = 0;
  }
  syncZoom();
}
function moveCamera(dx, dy) {
  if (!studio.iso) {
    canvasWrap.scrollLeft -= dx;
    canvasWrap.scrollTop -= dy;
    return;
  }
  const z = scene.zoom;
  scene.tx = clamp(
    scene.tx + dx,
    scene.w * 0.36 - g.unlockedW * 32 * z,
    scene.w * 0.64 + g.unlockedH * 32 * z,
  );
  scene.ty = clamp(scene.ty + dy, scene.h * 0.32 - (g.unlockedW + g.unlockedH) * 16 * z, scene.h * 0.68);
}
function magnify(factor, x = scene.w / 2, y = scene.h / 2) {
  if (!studio.iso) return;
  const old = scene.zoom;
  scene.zoom = clamp(old * factor, Math.min(scene.fit, 0.55) * 0.76, Math.max(2.2, scene.fit * 2.15));
  scene.tx = x - ((x - scene.tx) * scene.zoom) / old;
  scene.ty = y - ((y - scene.ty) * scene.zoom) / old;
  moveCamera(0, 0);
  syncZoom();
}
function getWorldTile(e, hit = false) {
  if (!studio.iso) return getTile(e);
  const r = world.getBoundingClientRect();
  const a = (e.clientX - r.left - scene.tx) / scene.zoom,
    b = (e.clientY - r.top - scene.ty) / scene.zoom;
  const u = b / 32 + a / 64,
    v = b / 32 - a / 64;
  if (hit) {
    for (let i = scene.ordered.length - 1; i >= 0; i--) {
      const m = scene.ordered[i],
        d = B[m.type];
      const top = m.type === 'sprinkler' ? 0.85 : m.type === 'rack' ? 1.65 : d.cat === 'cooling' ? 1.08 : 1.4;
      const lo = Math.max(0, m.x - u, m.y - v),
        hi = Math.min(top, m.x + d.w - u, m.y + d.h - v);
      if (lo <= hi) return { tx: m.x, ty: m.y };
    }
  }
  return { tx: Math.floor(u), ty: Math.floor(v) };
}
function identifyScene() {
  if (!scene.check) return;
  scene.check = false;
  const stamp = [
    g.unlockedW,
    g.unlockedH,
    Object.keys(g.floor).length,
    Object.keys(g.pWire).length,
    Object.keys(g.cWire).length,
    Object.keys(g.bWall).length,
    g.campus.active?.ids.join(','),
    ...g.buildings.map(
      (b) =>
        b.id +
        '-' +
        (b.status || '') +
        '-' +
        (b.contractId || 0) +
        '-' +
        +!!b.xcEnabled +
        '-' +
        (b.sprinkLevel || 0),
    ),
  ].join(':');
  if (stamp !== scene.stamp) {
    scene.dirty = true;
    scene.stamp = stamp;
    recompute();
  }
}
function rebuildScene() {
  const sum = g.unlockedW + g.unlockedH,
    bc = scene.cache;
  const width = sum * 32 + 1860,
    height = sum * 16 + 1200;
  const ratio = (scene.scale = Math.min(
    1.7,
    Math.max(1.08, scene.fit * 1.35),
    4608 / width,
    Math.sqrt(10500000 / (width * height)),
  ));
  scene.l = g.unlockedH * 32 + 930;
  scene.top = 600;
  bc.width = (width * ratio) | 0;
  bc.height = (height * ratio) | 0;
  pen = bc.getContext('2d', { alpha: false });
  pen.setTransform(ratio, 0, 0, ratio, scene.l * ratio, scene.top * ratio);
  artLayer();
  scene.dirty = false;
}
function drawCrew(t, fire = false) {
  const x = (t._rx ?? t.x) + 0.5,
    y = (t._ry ?? t.y) + 0.5;
  if (!Number.isFinite(x + y)) return;
  const [a, b] = at(x, y);
  if (g.bCell[(x | 0) + ',' + (y | 0)] && t.state !== 'repair' && !fire) return;
  const step = t.state === 'walk' || fire ? Math.sin(scene.t * 0.015) * 2 : 0;
  const cap = fire ? '#f75c37' : t.type === 'admin' ? '#eef9ff' : '#ffb432';
  pen.save();
  pen.translate(a, b);
  ellipse(1, 0, 9, 4, '#10274870');
  pen.fillStyle = '#192e43';
  pen.fillRect(-5, -10 + step, 4, 10);
  pen.fillRect(1, -10 - step, 4, 10);
  pen.translate(0, -Math.abs(step) * 0.65);
  pen.fillStyle = fire ? '#ec7440' : '#205e9c';
  pen.fillRect(-6, -19, 12, 11);
  pen.fillStyle = '#d5eff4';
  pen.fillRect(-6, -13, 12, 2);
  pen.fillStyle = '#142d47';
  pen.fillRect(-6, -23, 12, 7);
  pen.fillStyle = t.look?.skin || '#f1b58b';
  pen.fillRect(-5, -23, 8, 7);
  pen.fillStyle = '#1b2944';
  pen.fillRect(-4, -21, 1.8, 2);
  ellipse(0, -24, 7, 5.5, cap);
  ellipse(-2, -22, 7, 2, cap);
  pen.fillStyle = '#fff9bb';
  pen.fillRect(-3, -28, 3, 5);
  pen.restore();
  if (g.debugShowTechIntent) {
    cable(
      [
        [x, y, 0.9],
        [t.tx + 0.5, t.ty + 0.5, 0.8],
      ],
      '#ffff97',
      1.5,
    );
    textAt(t.state, a, b - 35, 11, '#172234');
  }
}
function drawActors(t) {
  const raided = new Set(g.cyberRaids.map((r) => r.mmrId));
  for (const b of scene.ordered) {
    const d = B[b.type],
      x = b.x + d.w / 2,
      y = b.y + d.h / 2,
      [a, k] = at(x, y);
    if (
      a * scene.zoom + scene.tx < -140 ||
      a * scene.zoom + scene.tx > scene.w + 140 ||
      k * scene.zoom + scene.ty < -80 ||
      k * scene.zoom + scene.ty > scene.h + 120
    )
      continue;
    if (b.type === 'rack' && healthy(b) && scene.zoom > 0.4) {
      const on = (t / 160 + b.id * 4.77) | 0;
      for (let j = 0; j < 3; j++) {
        const i = (on * (b.id + 5) + j * 5) % 9;
        face(b.x + 0.2, b.y + 0.96, 0.249 + i * 0.139, 0.17, 0.041, i % 3 === 0 ? '#ffe485' : '#73ffff');
      }
    }
    if (
      d.cooling &&
      healthy(b) &&
      isCoolingUnitActiveWithPower(b, g.pExt) &&
      !prefs.reduced &&
      scene.zoom > 0.45
    ) {
      if (b.type === 'wcrac') fan(x, y, 1.06, 33, t * 0.0017);
      if (b.type === 'ctower') for (let i = 0; i < 2; i++) fan(x, y - 0.7 + i * 1.4, 1.83, 25, t * 0.0015);
      if (b.type === 'crac') for (let i = 0; i < 2; i++) fan(x, y - 0.45 + i * 0.9, 1.06, 16, t * 0.002);
    }
    if (b.status === 'fire') {
      glow(a, k - 30, 55, '255,82,17', 0.9);
      for (let j = 0; j < 9; j++) {
        const h = (t * 0.0015 + j * 0.29) % 1,
          u = a + Math.sin(j * 3.48 + h) * 15;
        ellipse(
          u,
          k - 10 - h * 54,
          9 * (1 - h),
          19 * (1 - h),
          h > 0.65 ? '#37374eaa' : j % 2 ? '#ff602e' : '#ffca4f',
        );
      }
    }
    if (
      !healthy(b) ||
      raided.has(b.id) ||
      (d.cat === 'it' && !isDistribOk(b)) ||
      (d.cooling && !isCoolingUnitActiveWithPower(b, g.pExt))
    ) {
      ellipse(a, k - 63, 11, 11, '#e74f43', '#fff1d2', 2);
      textAt(raided.has(b.id) ? 'X' : '!', a, k - 58, 15, '#fff');
    }
    if (b.contractId && g.focusContractId === b.contractId && performance.now() < g.focusContractUntil)
      plate(b.x, b.y, 1.69, d.w, d.h, '#4ef3d377', '#63ffe1', 3);
  }
  for (const tc of g.tech) drawCrew(tc);
  for (const u of g.fireCrew) drawCrew(u, true);
  if (g.campus.site === 'frost' && !prefs.reduced) {
    pen.save();
    pen.globalAlpha = 0.6;
    pen.fillStyle = '#efffff';
    for (let i = 0; i < 95; i++)
      pen.fillRect(
        ((i * 437) % 2100) - 1030 + Math.sin(t * 0.0006 + i) * 39,
        ((i * 97 + t * 0.025) % 1500) - 400,
        2,
        2,
      );
    pen.restore();
  }
}
function drawRoutes(t) {
  const ids = studio.job ? studio.path : g.campus.active?.ids;
  if (!ids) return;
  if (studio.job) {
    const prev = byId(ids.at(-1));
    for (const b of freeIT('rack', false)) {
      if (ids.includes(b.id)) continue;
      const eligible = !prev || distance(b, prev) <= rangeLimit();
      plate(b.x, b.y, 1.68, 1, 1, eligible ? '#5affbf99' : '#66669466', eligible ? '#b7ffe9' : '#7b84a0', 2);
    }
  }
  const route = ids
    .map(byId)
    .filter(Boolean)
    .map((b) => [b.x + 0.5, b.y + 0.5, 1.85]);
  if (route.length > 1) {
    cable(route, '#2f1e5c', 8);
    cable(route, '#cc9aff', 4);
    for (let i = 1; i < route.length; i++) {
      const f = (t * 0.00135) % 1;
      ellipse(...at(...route[i].map((v, j) => v * f + route[i - 1][j] * (1 - f))), 3, 3, '#fff');
    }
  }
  route.forEach((v, i) => {
    const [a, b] = at(...v);
    ellipse(a, b, 10, 10, '#733cc5', '#eedfff', 2);
    textAt(i + 1, a, b + 4, 11, '#fff');
  });
}
function mapOverlays() {
  let mode = g.overlay;
  const t = g.tool;
  const hover = g.hx >= 0 && g.hy >= 0 && g.hx < g.unlockedW && g.hy < g.unlockedH;
  if (mode) {
    const srcs = scene.ordered.filter(
      (b) =>
        healthy(b) &&
        (mode === 'noc'
          ? b.type === 'noc'
          : mode === 'ups'
            ? b.type.startsWith('ups')
            : mode === 'sprink'
              ? b.type === 'sprinkler'
              : false),
    );
    for (let i = 0; i < g.unlockedW; i++)
      for (let j = 0; j < g.unlockedH; j++) {
        const key = i + ',' + j;
        if (!g.floor[key]) continue;
        const ok =
          mode === 'ups'
            ? upsProtectedSet().has(g.bCell[key])
            : mode === 'power'
              ? g.pExt.has(key)
              : mode === 'cool'
                ? g.cExt.has(key)
                : srcs.some((b) => coverage(b, i, j));
        plate(
          i,
          j,
          0.01,
          1,
          1,
          ok ? layers[mode][2] + '66' : '#39122f77',
          ok ? layers[mode][2] + 'bb' : '#61284288',
          0.8,
        );
      }
  }
  if (_jumpFlash.until > performance.now())
    plate(_jumpFlash.x, _jumpFlash.y, 1.78, 1, 1, '#ffec6277', '#fff093', 4);
  if (g.introMode && introCurrentStep()) {
    const tool = introCurrentStep().tool;
    if (tool === 'floor') plate(0, 0, 0.03, 8, 7, '#5affb52e', '#70ffd5', 3);
    else
      for (const k of INTRO_LAYOUT[tool] || []) {
        const [x, y] = k.split(',').map(Number);
        plate(x, y, 0.06, B[tool]?.w || 1, B[tool]?.h || 1, '#64ffd581', '#e1ffed', 2);
      }
  }
  if (!hover) return;
  if (!t || t === '__info' || studio.job) {
    const b = byId(g.bCell[g.hx + ',' + g.hy]);
    if (b) {
      const { x, y } = b,
        d = B[b.type];
      plate(
        x,
        y,
        b.type === 'rack' ? 1.69 : b.type === 'sprinkler' ? 0.95 : 1.19,
        d.w,
        d.h,
        '#d7ffff42',
        '#d8ffff',
        1.5,
      );
    }
    return;
  }
  const sx = g.dragOn ? g.dragSX : g.hx,
    sy = g.dragOn ? g.dragSY : g.hy;
  if (t === '__demo') {
    plate(
      Math.min(sx, g.hx),
      Math.min(sy, g.hy),
      0.1,
      Math.abs(sx - g.hx) + 1,
      Math.abs(sy - g.hy) + 1,
      '#fd545f77',
      '#ff6666',
      2.4,
    );
    return;
  }
  const plan = getDragPlan(t, sx, sy, g.hx, g.hy);
  const d = B[t];
  if (d && ['noc', 'mmr', 'sprinkler'].includes(t)) {
    const r = d.serviceRadius || d.connectivityRadius || SPRINK[g.sprinkPlaceLv].radius;
    const x = Math.max(0, g.hx - r),
      y = Math.max(0, g.hy - r);
    plate(
      x,
      y,
      0.04,
      Math.min(g.unlockedW, g.hx + d.w + r) - x,
      Math.min(g.unlockedH, g.hy + d.h + r) - y,
      '#67ffbb2a',
      '#68f6bc',
      1.5,
    );
  }
  for (const { x, y } of plan) {
    const ok = canPlaceInPlan(t, x, y);
    plate(x, y, 0.09, d?.w || 1, d?.h || 1, ok ? '#25f2ae77' : '#f55a5866', ok ? '#baffe3' : '#ff5b56', 2);
    if (d && ok && plan.length < 60) {
      pen.globalAlpha = 0.67;
      machine({ x, y, type: t, id: -1, sprinkLevel: g.sprinkPlaceLv });
      pen.globalAlpha = 1;
    }
  }
}
function coverage(b, x, y) {
  const d = B[b.type];
  if (
    b.type === 'sprinkler' &&
    (!sprinklerOperationalForFire(b) ||
      g.floorIsland?.[x + ',' + y] !== b._islandComp ||
      (b._fireIsReal && g.fireComp[x + ',' + y] !== b._fireComp))
  )
    return false;
  const r = b.type === 'sprinkler' ? sprinkData(b).radius : d.serviceRadius;
  return tileInRectRadius(x, y, b.x, b.y, d.w, d.h, r);
}
function showBuildEffect(plan, amount) {
  if (!plan.length) return;
  const { x, y } = plan[plan.length >> 1];
  if (normalizeFloorTool(g.tool || '') === 'floor') scene.dirty = true;
  spawnBurst((x + 0.5) * TILE, (y + 0.5) * TILE, '#67ffcb', 13);
  if (amount > 0) spawnMoneyPop((x + 0.5) * TILE, (y + 0.5) * TILE, '−' + fm(amount), '#ffd480');
}
function sparks(dt) {
  const step = dt / 16.67;
  for (let i = g.particles.length - 1; i >= 0; i--) {
    const p = g.particles[i];
    p.life -= step;
    if (p.life <= 0 || prefs.reduced) {
      g.particles.splice(i, 1);
      continue;
    }
    const [a, b] = at(p.x / TILE, p.y / TILE);
    const age = p.maxLife - p.life;
    pen.globalAlpha = Math.min(1, p.life / 16);
    if (p.text) {
      const y = b - 58 - age * 0.89;
      pen.font = 'bold 15px Plex,monospace';
      pen.textAlign = 'center';
      pen.lineWidth = 4;
      pen.strokeStyle = '#0c172d';
      pen.strokeText(p.text, a, y);
      pen.fillStyle = p.col;
      pen.fillText(p.text, a, y);
    } else {
      pen.fillStyle = p.col;
      pen.fillRect(a + p.vx * age * 0.45, b + p.vy * age * 0.45 - 28 + age * age * 0.014, p.size, p.size);
    }
  }
  pen.globalAlpha = 1;
}
function drawIso(dt) {
  identifyScene();
  if (scene.dirty) rebuildScene();
  pen = screenPen;
  const z = scene.zoom * scene.ratio;
  pen.setTransform(z, 0, 0, z, scene.tx * scene.ratio, scene.ty * scene.ratio);
  const cache = scene.cache;
  pen.fillStyle = '#142e43';
  pen.fillRect(-9000, -9000, 18000, 18000);
  pen.drawImage(cache, -scene.l, -scene.top, cache.width / scene.scale, cache.height / scene.scale);
  if (!prefs.reduced && scene.zoom > 0.44) {
    for (let i = 0; i < Math.min(16, g.unlockedW); i++) {
      const n = (scene.t * 0.002 + i * 3.27) % (g.unlockedW - 5);
      const x = 2 + n,
        y = 3 + 3 * (i % 4);
      if (g.pWire[Math.floor(x) + ',' + y]) ellipse(...at(x, y + 0.39, 0.05), 1.9, 1.3, '#fff2b0');
      if (g.cWire[Math.floor(x) + ',' + y]) ellipse(...at(x, y + 0.61, 0.05), 1.9, 1.3, '#c1ffff');
    }
  }
  drawActors(scene.t);
  mapOverlays();
  drawRoutes(scene.t);
  sparks(dt);
}
function drawPlan(dt) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawStaticLayer();
  drawGridLines();
  drawBuildings();
  drawJumpFlash();
  drawLockedAreaOverlay();
  if (g.overlay) drawOverlay();
  if (!stopped() && !prefs.reduced) {
    _flowTimer += dt;
    if (_flowTimer > 110) {
      _flowTimer = 0;
      spawnFlowParticles();
    }
  }
  drawTechs();
  drawFireCrew();
  drawCyberRaids();
  drawNocCyberTeams();
  drawNocRadiusOverlay();
  drawUpsOverlay();
  drawHoverRadius();
  drawPreview();
  updateAndDrawParticles(dt);
}
function frame(now) {
  const delta = studio.last ? Math.min(now - studio.last, 100) : 16.67;
  studio.last = now;
  updateKeyboardPan(now);
  if (!stopped()) {
    tick(now);
    if (!stopped()) {
      updatePowerOutage(delta);
      updateEvents(delta);
      updateCyberRaids(delta);
      updateFire(delta);
      updateTechs(delta);
      g.gameHour = (g.gameHour + delta / 500) % 24;
    }
  }
  if (_netDirty) recompute();
  if (!studio.iso) {
    identifyScene();
    updateRenderQuality(delta);
  }
  if (!g.paused && !studio.menuFrozen && !prefs.reduced) scene.t += delta;
  if (now - studio.uiAt >= 420 || studio.dirty) {
    studio.uiAt = now;
    studio.dirty = false;
    invalidateScene();
    syncHUD();
  }
  if (
    now - studio.drawAt >= (prefs.reduced || (stopped() && !g.campus.awaitingInput) ? 47 : 15) ||
    studio.redraw
  ) {
    _perfAvgMs = _perfAvgMs * 0.93 + (now - studio.drawAt) * 0.07;
    _perfFps = 1000 / Math.max(1, _perfAvgMs);
    const dt = Math.min(100, now - studio.drawAt);
    studio.drawAt = now;
    studio.redraw = false;
    if (!studio.menuFrozen || scene.dirty || g.particles.length) {
      if (studio.iso) drawIso(dt);
      else drawPlan(dt);
    }
    $('clockfill').style.transform = 'scaleX(' + monthProgress() + ')';
    if (g.perfOverlay)
      $('meter').textContent = Math.round(_perfFps) + ' fps · ' + g.buildings.length + ' Objekte';
  }
  requestAnimationFrame(frame);
}
