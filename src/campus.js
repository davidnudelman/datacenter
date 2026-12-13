'use strict';
// A single calendar drives both the legacy economy and the new batch scheduler.
const studio = {
  ready: false,
  iso: true,
  cat: 0,
  tab: 'offers',
  path: [],
  job: null,
  dirty: true,
  last: 0,
  overlay: null,
  speed: 30000,
  menuFrozen: false,
  returnFocus: null,
  drawAt: 0,
  uiAt: 0,
  plain: false,
  pausedAt: null,
};
const sites = {
  alpine: {
    name: 'Alpenpark',
    hint: 'Milde Temperaturen, normale Stromkosten.',
    energy: 1,
    cool: 1,
    goal: 18000,
    jobs: 3,
  },
  frost: {
    name: 'Nordhafen',
    hint: '40 % weniger Kühlkosten, 15 % teurerer Strom.',
    energy: 1.15,
    cool: 0.6,
    goal: 28000,
    jobs: 4,
  },
  mesa: {
    name: 'Sonnenfels',
    hint: '25 % günstigerer Strom, doppelte Kühlkosten.',
    energy: 0.75,
    cool: 2,
    goal: 45000,
    jobs: 6,
  },
};
const lab = [
  ['Wärmerückgewinnung', 'Senkt die Kühlkosten für den gesamten Standort um 25 %.', 'cool'],
  ['Glasfaser', 'Erhöht den Abstand zwischen zwei Racks im Lastpfad von 3 auf 5 Felder.', 'network'],
  ['Speicherpuffer', 'Ein zusätzlicher Reservemonat pro Rechenauftrag bei Störungen.', 'shield'],
  ['Undervolting', 'Senkt den Stromverbrauch im Lastpfad um 2 kW pro Rack.', 'power'],
  ['Smart Grid', 'Senkt die Stromkosten am gesamten Standort um 10 %.', 'bolt'],
  ['Kompression', 'Erhöht die Prämie für neue Lastpfade um 25 %.', 'chip'],
];
function blankCampus(site = 'alpine', layout = 'blank') {
  return {
    site,
    layout,
    points: 0,
    up: [],
    wins: 0,
    done: 0,
    round: 0,
    active: null,
    fraction: 0,
    won: false,
    defeated: false,
    arrears: 0,
    history: [],
  };
}
const siteInfo = () => sites[g.campus?.site] || sites.alpine;
const acquired = (i) => Boolean(g.campus?.up?.includes(i));
const campusCoolRate = () => siteInfo().cool * (acquired(0) ? 0.75 : 1);
const campusPowerRate = () => siteInfo().energy * (acquired(4) ? 0.9 : 1);
const healthy = (b) => !!b && (!b.status || b.status === 'ok');
const reserved = (b) => !!g.campus?.active?.ids.includes(b.id);
const taskPower = () => (g.campus?.active?.kw || 6) - (acquired(3) ? 2 : 0);
const taskCooling = () => g.campus?.active?.tons || 1.2;
const byId = (id) => g.buildings.find((b) => b.id === id);
const rangeLimit = () => (acquired(1) ? 5 : 3);
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function nextStart() {
  try {
    const item = sessionStorage.getItem('dcNext');
    sessionStorage.removeItem('dcNext');
    return JSON.parse(item);
  } catch {
    return null;
  }
}
function startCampus(mode) {
  g.campus = blankCampus(mode.site, mode.layout);
  g.difficulty = mode.difficulty;
  g.money = START_BUDGET[g.difficulty];
  g.dcName = storedCompany() || siteInfo().name;
  g.lastTick = performance.now();
  g.lastOfferSpawnAt = Date.now();
  ensureStarterEntrance();
  if (mode.layout === 'intro') {
    enterIntroMode();
    showIntroStepModal();
  } else if (mode.layout === 'ready') {
    // All equipment, floors and connections use the same prices and constraints as player builds.
    batchPlacing = true;
    for (let y = 1; y <= 14; y++) for (let x = 1; x <= 18; x++) placeTile('floor', x, y);
    for (const y of [3, 6, 9, 12]) {
      for (let x = 2; x <= 16; x++) {
        placeTile('pwire', x, y);
        if (x >= 4) placeTile('cwire', x, y);
      }
    }
    for (let y = 2; y <= 13; y++) {
      placeTile('pwire', 3, y);
      placeTile('cwire', 15, y);
    }
    for (const [type, x, y] of [
      ['utility', 2, 2],
      ['generator', 4, 2],
      ['ups', 2, 5],
      ['mmr', 2, 8],
      ['noc', 3, 11],
      ['wcrac', 14, 2],
      ['crac', 16, 5],
      ['sprinkler', 9, 3],
      ['sprinkler', 9, 9],
      ['sprinkler', 5, 5],
      ['sprinkler', 13, 6],
      ['sprinkler', 3, 10],
      ['sprinkler', 3, 4],
      ['sprinkler', 15, 4],
      ['sprinkler', 14, 10],
    ])
      placeBuilding(type, x, y);
    for (const y of [4, 7, 10])
      for (let x = 6; x < 13; x++) {
        placeBuilding('rack', x, y);
        if (y === 10 && x <= 10) {
          const b = g.buildings.at(-1);
          b.xcEnabled = true;
          g.money -= xcCost(b);
        }
      }
    batchPlacing = false;
    recompute();
    const offer = (name, qty, perMonth, months, requiresXC = false) => ({
      id: g.idCtr++,
      type: 'rack',
      name,
      qty,
      perMonth,
      months,
      expiresIn: 6,
      segment: requiresXC ? 'premium' : 'standard',
      persona: 'steady',
      requiresXC,
    });
    g.offers = [offer('Alpin Data', 7, 10500, 24)];
    acceptOffer(g.offers[0].id);
    g.contracts[0].autoRenew = true;
    g.offers = [offer('Nimbus Cloud', 6, 8400, 12), offer('Orbit Systems', 4, 7200, 18, true)];
    g.campus.wins = 0;
    for (const [list, marks] of [
      [GOALS, g.goalDone],
      [START_GUIDE, g.guideDone],
      [MID_GOALS, g.midGoalDone],
      [CAMPAIGNS, g.campaignDone],
    ]) {
      for (const rule of list) if (rule.test()) marks[rule.id] = true;
    }
    g.msgLog = [];
    g.banner = null;
    g.particles = [];
    g.campus.awaitingInput = true;
    updateTechs(140);
    g.tech.forEach((tc, i) => {
      tc.x = [7, 13, 5, 11][i % 4];
      tc.y = [12, 8, 6, 2][i % 4];
      tc._rx = tc._px = tc.x;
      tc._ry = tc._py = tc.y;
    });
  } else {
    recompute();
    spawnOffer();
  }
  g.lastTick = performance.now();
  recompute();
}
function finishLessons() {
  if (!g.introMode) return;
  g.introMode = false;
  g.introRequireNewGame = false;
  g.introFinishAt = 0;
  g.tool = null;
  g.campus.layout = 'blank';
  panel(
    'Standort in Betrieb',
    `<p>Du hast deinen ersten Kunden versorgt. Dein Rechenzentrum bleibt erhalten. Ab jetzt laufen reguläre Ereignisse im Kids-Modus.</p><button class="primary" onclick="closeModal();openJobs()">Lastpfade entdecken</button>`,
  );
}
function validSave(d) {
  if (!d || typeof d !== 'object') return false;
  const safeShape = JSON.stringify(d, (key, val) =>
    ['msg', 'dcName', 'name', 'text'].includes(key) && typeof val === 'string' ? '' : val,
  );
  if (/<[!/a-z]/i.test(safeShape)) return false;
  if ((d.cyberRaids || []).some((a) => !Number.isSafeInteger(a.id) || !Number.isSafeInteger(a.mmrId)))
    return false;
  if (
    !d ||
    !Number.isFinite(d.money) ||
    !Number.isInteger(d.month) ||
    d.month < 1 ||
    d.month > 12 ||
    !Number.isInteger(d.year) ||
    !Array.isArray(d.buildings) ||
    d.buildings.length > GW * GH
  )
    return false;
  const ids = new Set();
  for (const b of d.buildings) {
    if (b.type === 'xc') continue;
    const type = { halfrack: 'rack', suite: 'cage' }[b.type] || b.type,
      def = B[type];
    if (
      !Object.hasOwn(B, type) ||
      !Number.isInteger(b.id) ||
      ids.has(b.id) ||
      !Number.isInteger(b.x) ||
      !Number.isInteger(b.y) ||
      b.x < 0 ||
      b.y < 0 ||
      b.x + def.w > GW ||
      b.y + def.h > GH
    )
      return false;
    ids.add(b.id);
  }
  for (const c of Array.isArray(d.contracts) ? d.contracts : [])
    if (c.qty == null && Array.isArray(c.buildings)) c.qty = c.buildings.length;
  for (const list of [d.contracts || [], d.offers || []]) {
    if (
      !Array.isArray(list) ||
      list.some(
        (o) =>
          !Number.isInteger(o.id) ||
          !Number.isFinite(o.perMonth) ||
          typeof o.name !== 'string' ||
          !Number.isInteger(o.qty) ||
          o.qty < 1 ||
          o.qty > GW * GH ||
          !['rack', 'cage', 'suite', 'halfrack'].includes(o.type),
      )
    )
      return false;
  }
  if (d.contracts?.some((c) => !Array.isArray(c.buildings))) return false;
  for (const key of ['floor', 'pWire', 'cWire', 'bWall', 'bDuct', 'floorTone']) {
    const map = d[key];
    if (map && (typeof map !== 'object' || Object.keys(map).some((k) => !/^\d{1,2},\d{1,2}$/.test(k))))
      return false;
  }
  for (const key of ['unlockedW', 'unlockedH'])
    if (
      d[key] != null &&
      (!Number.isInteger(d[key]) || d[key] < 1 || d[key] > (key === 'unlockedW' ? GW : GH))
    )
      return false;
  return true;
}
function restoreCampus(data) {
  const c = data.campus || {};
  g.campus = { ...blankCampus(), ...c, awaitingInput: false };
  for (const entry of [...g.offers, ...g.contracts]) {
    if (entry.type === 'suite') entry.type = 'cage';
    if (entry.type === 'halfrack') entry.type = 'rack';
  }
  if (!Object.hasOwn(sites, g.campus.site)) g.campus.site = 'alpine';
  if (
    !Array.isArray(g.campus.up) ||
    !Array.isArray(g.campus.history) ||
    !Number.isInteger(g.campus.round) ||
    !Number.isInteger(g.campus.done)
  )
    throw Error('Forschungsdaten');
  if (
    c.active &&
    (!Array.isArray(c.active.ids) ||
      c.active.ids.some((id) => !Number.isInteger(id)) ||
      !Number.isFinite(c.active.reward))
  )
    throw Error('Lastpfad');
  for (const key of ['tech', 'events', 'fireCrew', 'cyberRaids'])
    g[key] = Array.isArray(data[key]) ? data[key] : [];
  g.eventCooldown = data.eventCooldown || 0;
  g.introRequireNewGame = false;
  g.particles = [];
  g.banner = null;
  g.hx = g.hy = -1;
  studio.path = [];
  studio.job = null;
  studio.tab = 'offers';
  g.idCtr = Math.max(1, g.idCtr, ...[...g.offers, ...g.contracts, ...g.buildings].map((b) => b.id + 1));
  g.campus.fraction = clamp(Number(data.monthFrac) || 0, 0, 0.999);
  studio.speed = g.tickMs || c.lastSpeed || 30000;
  g.lastTick = performance.now() - g.campus.fraction * studio.speed;
  const delta = data.savedAt ? Date.now() - data.savedAt : 0;
  if (g.gridOutageMs > 0) recompute();
  if (g.lastOfferSpawnAt) g.lastOfferSpawnAt += delta;
  for (const o of g.offers) if (o.autoAcceptAt) o.autoAcceptAt += delta;
  studio.pausedAt = studio.menuFrozen || g.paused ? Date.now() : null;
}
function monthProgress() {
  if (stopped()) return g.campus?.fraction || 0;
  return clamp((performance.now() - g.lastTick) / Math.max(1, g.tickMs), 0, 1);
}
function stopped() {
  return g.paused || studio.menuFrozen || g.campus?.awaitingInput || document.hidden || g.campus?.defeated;
}
function clockFreeze() {
  if (studio.pausedAt != null) return;
  studio.pausedAt = Date.now();
  if (!g.paused && !g.campus?.awaitingInput)
    g.campus.fraction = clamp((performance.now() - g.lastTick) / (g.tickMs || 30000), 0, 1);
}
function clockResume() {
  if (stopped()) return;
  const skip = studio.pausedAt == null ? 0 : Date.now() - studio.pausedAt;
  studio.pausedAt = null;
  g.lastTick = performance.now() - (g.campus.fraction || 0) * g.tickMs;
  g.lastOfferSpawnAt += skip;
  for (const o of g.offers) if (o.autoAcceptAt) o.autoAcceptAt += skip;
}
function wake() {
  if (g.campus.awaitingInput) {
    g.campus.awaitingInput = false;
    g.lastOfferSpawnAt = Date.now();
    studio.pausedAt = null;
    clockResume();
  }
}
function speed(ms) {
  if (g.campus?.defeated && ms) {
    endScreen(false);
    return;
  }
  wake();
  clockFreeze();
  g.paused = !ms;
  g.tickMs = ms;
  g.speedLbl = ms ? (ms === 3000 ? 'Turbo' : 'Normal') : 'Pause';
  if (ms) studio.speed = ms;
  g.campus.lastSpeed = studio.speed;
  clockResume();
  syncHUD();
  sfxClick();
}
function resumeMenu() {
  studio.menuFrozen = false;
  if (studio.pausedAt != null) clockResume();
  if (studio.returnFocus?.isConnected) studio.returnFocus.focus({ preventScroll: true });
  studio.returnFocus = null;
}
function offersForCycle() {
  const titles = [
    'Wettermodell',
    'Filmrendering',
    'Kartografie',
    'Genomarchiv',
    'Lichtsimulation',
    'Klimaprognose',
  ];
  return [0, 1].map((i) => {
    const rank = Math.min(5, g.campus.done);
    const count = 3 + rank + (i ? 3 : 0);
    return {
      name: titles[(g.campus.round * 2 + i) % titles.length],
      count,
      kw: i ? 9 : 6,
      tons: i ? 2 : 1.2,
      months: i ? 3 : 1,
      base: count * (i ? 4600 : 2100),
      hard: !!i,
    };
  });
}
function routeCost(job, path) {
  const links = path.slice(1).map((id, i) => distance(byId(id), byId(path[i])));
  const bonus = links.filter((d) => d === 1).length;
  return Math.round(job.base * (1 + 0.08 * bonus) * (acquired(5) ? 1.25 : 1));
}
function pathError(job, ids, finish) {
  if (!job || g.campus.active) return 'Es läuft bereits ein Auftrag.';
  if (finish && ids.length !== job.count) return `Wähle ${job.count} freie Racks.`;
  if (ids.length > job.count || new Set(ids).size !== ids.length) return 'Jedes Rack nur einmal auswählen.';
  for (let i = 0; i < ids.length; i++) {
    const b = byId(ids[i]);
    if (!healthy(b) || b.type !== 'rack' || b.contractId || !isDistribOk(b))
      return 'Wähle ein freies, versorgtes Rack.';
    if (i && distance(b, byId(ids[i - 1])) > rangeLimit())
      return `Maximal ${rangeLimit()} Felder pro Verbindung.`;
  }
  if (finish && pUsed() + job.count * (job.kw - (acquired(3) ? 2 : 0)) > pCap())
    return 'Stromreserve zu klein.';
  if (finish && cUsed() + job.count * job.tons > cCap() + 0.001) return 'Kühlreserve zu klein.';
  return '';
}
function startPath(index) {
  if (g.campus.active || g.introMode) return;
  if (!studio.iso) toggleView25d();
  selectTool(null);
  g.overlay = null;
  studio.path = [];
  studio.job = offersForCycle()[index];
  closeModal();
  foldMobile();
  syncHUD();
}
function extendPath(b) {
  if (!b) return;
  const i = studio.path.indexOf(b.id);
  if (i >= 0) studio.path.length = i;
  else {
    const err = pathError(studio.job, [...studio.path, b.id], false);
    if (err) return notify(err, 'bad', { force: true });
    studio.path.push(b.id);
    chime(studio.path.length);
  }
  syncHUD();
}
function suggestPath() {
  const pool = freeIT('rack', false),
    limit = rangeLimit();
  let best = [],
    budget = 2000;
  function branch(path) {
    if (path.length > best.length) best = path;
    if (path.length === studio.job.count || --budget < 0) return;
    const prev = path.at(-1);
    const next = pool
      .filter((b) => !path.includes(b) && distance(b, prev) <= limit)
      .sort((a, b) => distance(prev, a) - distance(prev, b));
    for (const b of next) {
      branch([...path, b]);
      if (best.length === studio.job.count || budget <= 0) return;
    }
  }
  for (const b of pool) {
    branch([b]);
    if (best.length === studio.job.count || budget <= 0) break;
  }
  studio.path = best.map((b) => b.id);
  chime(best.length);
  syncHUD();
  if (best.length < studio.job.count)
    notify('Kein kompletter Pfad gefunden. Ergänze Racks in Reichweite.', 'bad');
  if (best.length) {
    const mean = (k) => best.reduce((s, b) => s + b[k], 0) / best.length;
    centerViewOnTile(mean('x'), mean('y'));
  }
}
function runPath() {
  const job = studio.job,
    ids = studio.path,
    err = pathError(job, ids, true);
  if (err) return notify(err, 'bad');
  g.campus.active = {
    ...job,
    ids,
    reward: routeCost(job, ids),
    left: job.months,
    grace: acquired(2) ? 2 : 1,
  };
  studio.job = null;
  studio.path = [];
  invalidateUpsCache();
  wake();
  sfxContract();
  updateUI();
  notify(`${job.name} läuft · ${job.months} Mo.`, 'good');
}
function releasePath() {
  g.campus.active = null;
  g.campus.round++;
  invalidateUpsCache();
  updateUI();
}
function routeStable(a) {
  return (
    a.ids.every((id) => {
      const b = byId(id);
      return healthy(b) && !b.contractId && isDistribOk(b);
    }) &&
    pUsed() <= pCap() &&
    cUsed() <= cCap() + 0.001
  );
}
function settleCampusMonth() {
  const c = g.campus,
    a = c.active;
  c.history.push(g.lastReport?.profit || 0);
  if (c.history.length > 24) c.history.shift();
  if (a) {
    if (routeStable(a)) {
      if (--a.left === 0) {
        c.done++;
        c.points += a.hard ? 2 : 1;
        g.money += a.reward;
        sfxContract();
        notify(
          `${a.name} fertig · +${fm(a.reward)} und ${a.hard ? 2 : 1} Forschungspunkt${pl(a.hard, 'e')}`,
          'good',
        );
        if (c.done % 3 === 0) {
          // A repeat client joins the market. The rack footprint competes with the next batch.
          const qty = 5 + Math.min(5, Math.floor(c.done / 6));
          g.offers.unshift({
            id: g.idCtr++,
            name: a.name + ' Institut',
            qty,
            type: 'rack',
            months: 18,
            perMonth: qty * 1620,
            expiresIn: 5,
            segment: 'premium',
            persona: 'strict',
            slaPenaltyMult: 2.1,
            special: true,
          });
          notify('Folgeauftrag im Posteingang · ' + qty + ' Racks für 18 Monate', 'good');
        }
        releasePath();
      }
    } else if (--a.grace < 0) {
      notify('Lastpfad abgebrochen. Die Reserve ist aufgebraucht.', 'bad');
      releasePath();
    } else notify('Lastpfad unterbrochen. Bis zum Monatsende Versorgung wiederherstellen.', 'bad');
  }
  c.arrears = g.money < 0 && !isKidsDifficulty() ? c.arrears + 1 : 0;
  if (c.arrears >= 3) {
    c.defeated = true;
    speed(0);
    endScreen(false);
  } else if (c.arrears)
    notify(
      `Liquidität negativ · ${3 - c.arrears} Monate bis zur Insolvenz. Bank oder Rückbau nutzen.`,
      'bad',
    );
  else if (
    !c.won &&
    c.done >= siteInfo().jobs &&
    g.lastReport.profit >= siteInfo().goal &&
    hasRedundancyForMission() &&
    g.reliabilityStreak >= 3
  ) {
    c.won = true;
    sfxEventGood();
    endScreen(true);
  }
}
function learn(i) {
  if (acquired(i) || g.campus.points < 1 || !lab[i]) return;
  g.campus.points--;
  g.campus.up.push(i);
  sfxEventGood();
  updateUI();
  openLab();
}
