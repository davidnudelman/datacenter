'use strict';
const paths = {
  cash: 'M20 6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h15V6M21 11h-6v5h6z',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  power: 'M14 2 4 14h7l-1 8 10-13h-7z',
  cool: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1',
  rack: 'M3 3h18v7H3zM3 14h18v7H3zM7 6.5h.2M7 17.5h.2M12 6.5h5m-5 11h5',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  play: 'M7 4v16l12-8z',
  fast: 'M3 5v14l9-7zM13 5v14l9-7z',
  calendar: 'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h1m4 0h1m4 0h1M7 17h1m4 0h1',
  menu: 'M3 6h18M3 12h18M3 18h18',
  x: 'M5 5l14 14M19 5 5 19',
  minus: 'M5 12h14',
  plus: 'M4 12h16M12 4v16',
  build: 'm14 8-11 11 2 2L16 10M11 5l4-3 7 7-3 4-2-2-2 1-5-5zM4 3l4 2-1 2-2 1zM8 8l2 2m4 4 6 6',
  flag: 'M5 22V3m0 1c5-5 9 5 15 0v10c-6 5-10-5-15 0',
  pin: 'M19 10q0 5-7 12Q5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  pointer: 'M4 3l16 7-7 3-3 7z',
  demo: 'M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14m-8 4v6m4-6v6',
  focus: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',
  chip: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  network: 'M9 2h6v6H9zM3 16h6v6H3zm12 0h6v6h-6zM12 8v4m-6 4v-4h12v4',
  graph: 'M4 3v18h17M8 16v-4m5 4V6m5 10V9',
  bell: 'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20q2 3 4 0M12 2v1',
  brief: 'M3 7h18v13H3zM9 7V4h6v3M3 12q9 3 18 0M12 12v3',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  save: 'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  go: 'M4 12h16m-6-6 6 6-6 6',
  chev: 'm9 6 6 6-6 6',
  yes: 'm4 12 5 5L20 6',
  close: 'm14 6-6 6 6 6',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  lab: 'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  route:
    'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 6h9q5 0 4 4t-4 3H7q-4 0-4 3t4 2h9',
  cloud: 'M6 19a5 5 0 0 1 0-10 7 7 0 0 1 14 2 4 4 0 0 1-1 8z',
  orbit: 'M17 9a6 6 0 1 1-10 6 6 6 0 1 1 10-6M21 4C18 1-2 16 3 20S26 7 21 4',
  screen: 'M2 4h20v13H2zM12 17v4m-4 0h8M5 11h3l2-4 3 7 2-3h4',
  battery: 'M2 7h17v10H2zM22 10v4M6 10v4m4-4v4m4-4v4',
  expand: 'M3 9V3h6M3 3l7 7M15 3h6v6m0-6-7 7m7 5v6h-6m6 0-7-7M9 21H3v-6m0 6 7-7',
  warn: 'M12 3 2 21h20zM12 9v5m0 3v.2',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  settings: 'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4h4v4H8zm5 6h4v4h-4zM6 16h4v4H6z',
};
function icon(n, size = 18) {
  const fill = ['pause', 'play', 'fast'].includes(n);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${fill ? 1 : 1.85}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[n] || paths.layers}"/></svg>`;
}
const ib = (n, title, click, id = '') =>
  `<button class="ic" ${id ? 'id="' + id + '"' : ''} aria-label="${title}" title="${title}" onclick="${click}">${icon(n, 19)}</button>`;
const tag = (i, name, action) => `<button onclick="${action}">${icon(i)}${name}</button>`;
function content(id, html) {
  let el = $(id);
  if (el.__last !== html) {
    el.innerHTML = html;
    el.__last = html;
  }
}
function cleanText(s) {
  return String(s)
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .trim();
}
const layers = {
  power: ['bolt', 'Strom', '#ffc659', 'P'],
  cool: ['cool', 'Kühlung', '#54caff', 'C'],
  noc: ['screen', 'NOC', '#70e4d3', 'N'],
  sprink: ['shield', 'Brandschutz', '#ff8270', 'F'],
  ups: ['battery', 'USV', '#c09bfa', 'U'],
};
const groups = [
  ['star', 'Schnellzugriff', ['floor', 'rack', 'utility', 'pwire', 'crac', 'cwire', 'mmr', 'noc']],
  ['layers', 'Bau & IT', ['floor', 'bwall', 'rack', 'cage', 'mmr', '__xcmass']],
  ['bolt', 'Stromversorgung', ['utility', 'pwire', 'generator', 'ups', 'upsfly']],
  ['cool', 'Kühlung', ['cwire', 'crac', 'wcrac', 'ctower']],
  ['shield', 'Betrieb', ['noc', 'sprinkler', 'sales_office', 'bwall']],
];
function categoryOf(t) {
  return Math.max(
    0,
    groups.findIndex((row) => row[2].includes(normalizeFloorTool(t))),
  );
}
const info = {
  floor: 'Ziehe eine Fläche auf dem Gelände auf. Neue Geräte brauchen Doppelboden.',
  rack: 'Vermietbare Server · 3 kW und 0,6 T pro belegtem Rack. Braucht Strom und Kühlung.',
  pwire: 'Ziehe eine Trasse vom Trafo zu den Geräten. Auch unter Gebäuden möglich.',
  cwire: 'Verlege Klimaplatten zwischen Kühlanlage und Racks. Auch unter Gebäuden möglich.',
  utility: '200 kW Netzanschluss. 1.200 $ Netzgebühr pro Monat, anfangs halbiert.',
  generator: 'Liefert 300 kW bei Netzausfall nach der Startphase. Tankfüllung beachten.',
  ups: 'Überbrückt mit 120 kW die Startzeit der Notstromaggregate.',
  upsfly: 'Überbrückt mit 40 kW die Startzeit der Notstromaggregate.',
  crac: '15 T Kühlung, 8 kW Strombedarf. Mit dem Trafo verbinden.',
  wcrac: '40 T Kühlung für 18 kW.',
  ctower: '80 T Kühlung für 25 kW.',
  mmr: 'Netzwerkknoten für Cross-Connect (XC), Radius 8. Braucht Strom.',
  noc: 'Leitstelle für Wartung und Störungen, Radius 11. Stellt vier Techniker.',
  __xcmass: 'Ziehe über freie IT-Geräte in Reichweite eines aktiven MMR. Ab $1.500 je Port.',
  __demo: 'Einzelne Geräte anklicken oder Fläche ziehen. Belegte Racks sind geschützt.',
  bwall: 'Trennt Brandabschnitte. Leitungen benötigen eine kostenpflichtige Durchführung.',
  sales_office: 'Verlängert Verträge oder nimmt passende Aufträge automatisch an. Im Gebäude einstellen.',
  sprinkler: 'Schützt Geräte vor Feuer. Stufe und Einsatzradius beachten.',
  cage: 'Abgeschlossene Fläche für große Kunden. Strom und Kühlbedarf hängen vom Auftrag ab.',
};
function label(t) {
  return (
    {
      utility: 'Trafo',
      crac: 'CRAC-Kühlung',
      generator: 'Notstrom',
      mmr: 'Meet-Me-Room',
      noc: 'Leitstelle',
      cage: 'Private Cage',
      __xcmass: 'XC-Ports',
      __demo: 'Abriss',
      upsfly: 'Schwungrad',
      sales_office: 'Vertriebsbüro',
    }[t] ||
    B[t]?.name ||
    TT[t]?.name ||
    ''
  );
}
function buildUI() {
  storePrefs();
  const stat = (id, n, name, action) =>
    `<button class="stat" id="stat-${id}" onclick="${action}">${icon(n, 22)}<span><small>${name}</small><strong id="val-${id}"></strong><i><em id="bar-${id}"></em></i></span></button>`;
  $('hud').innerHTML =
    `<button class="brand" onclick="showTopMenu()" aria-label="Spielmenü"><img src="icon.svg" width="32" height="36" alt=""><span>Datacenter<b>Manager</b></span></button>
  ${stat('money', 'cash', 'Kapital', 'finance()')}${stat('p', 'bolt', 'Strom', "toggleOverlay('power')")}${stat('c', 'cool', 'Kühlung', "toggleOverlay('cool')")}${stat('r', 'rack', 'Racks', "marketTab('active')")}
  <div id="clock"><button id="date" onclick="finance()"></button><i><em id="clockfill"></em></i></div>
  <div class="speed">${ib('pause', 'Pause · Leertaste', 'speed(0)', 's0')}${ib('play', 'Normal · 30 s pro Monat', 'speed(30000)', 's30000')}${ib('fast', 'Turbo · 3 s pro Monat', 'speed(3000)', 's3000')}</div>
  <div class="utilities">${ib('save', 'Spielstände', 'showSaveSlots()')}${ib('sound', 'Ton an oder aus', 'toggleMute()', 'audio-toggle')}${ib('menu', 'Spielmenü', 'showTopMenu()', 'menu-button')}</div>`;
  $('modal-x').innerHTML = icon('x');
  $('build').innerHTML =
    `<div class="hd">${icon('build', 20)}<h2>Bauen</h2>${ib('close', 'Baukatalog einklappen', "fold('build')")}</div>
    <div id="categories">${groups.map(([i, title], k) => ib(i, title, `chooseCat(${k})`, 'cat' + k)).join('')}</div>
    <div id="catalog"></div><div id="land"></div>`;
  $('market').innerHTML =
    `<div class="hd">${icon('brief', 20)}<h2>Verträge</h2>${ib('chev', 'Verträge einklappen', "fold('business')")}</div><div id="market-tabs"></div><div id="cards"></div>`;
  $('controls').innerHTML =
    `<div class="glass tools">${ib('pointer', 'Auswählen · Esc', 'selectTool(null)', 'cursor')}${ib('demo', 'Abriss · 2', "selectTool('__demo')", 'bulldoze')}</div>
    <div class="glass tools">${Object.entries(layers)
      .map(([k, [i, n, c, h]]) => ib(i, n + ' · ' + h, `toggleOverlay('${k}')`, 'layer-' + k))
      .join('')}</div>`;
  for (const [k, [i, n, c]] of Object.entries(layers)) $('layer-' + k).style.setProperty('--tone', c);
  $('zoom').innerHTML =
    ib('minus', 'Verkleinern', 'magnify(.82)') +
    `<button id="zoom-pct" title="Kamera zurücksetzen" onclick="resetView()"></button>` +
    ib('plus', 'Vergrößern', 'magnify(1/.82)') +
    ib('focus', 'Zentrieren · Pos1', 'resetView()');
  $('dock').innerHTML =
    `<button id="mob-build" onclick="fold('build')">${icon('build')}Bauen</button><button id="mob-market" onclick="fold('business')">${icon('brief')}Verträge <i id="offer-num"></i></button>${tag('graph', 'Finanzen', 'finance()')}${tag('flag', 'Ziele', 'milestones()')}<button onclick="openLab()">${icon('lab')}Forschung <i id="points"></i></button>${tag('bell', 'Meldungen', 'showMessageLog()')}${tag('book', 'Hilfe', 'help()')}<span></span><button onclick="toggleView25d()" id="view-toggle"></button>${tag('settings', 'Optionen', 'settings()')}`;
}
function mobile() {
  return innerWidth < 1020;
}
function fold(id) {
  const other = id === 'build' ? 'business' : 'build';
  if (mobile()) {
    $(other).classList.remove('unfold');
    $(id).classList.toggle('unfold');
  } else $(id).classList.toggle('fold');
}
function foldMobile() {
  for (const id of ['build', 'business']) $(id).classList.remove('unfold');
}
function chooseCat(n) {
  studio.cat = n;
  sfxClick();
  syncCatalog();
}
function syncCatalog() {
  const [i, title, items] = groups[studio.cat];
  groups.forEach((a, j) => $('cat' + j).classList.toggle('on', j === studio.cat));
  content(
    'catalog',
    `<div class="overline">${title}</div>` +
      items
        .map((t) => {
          const d = B[t] || TT[t];
          return `<button class="tool" data-t="${t}" onclick="chooseTool('${t}')" title="${info[t]}"><canvas width="104" height="96"></canvas><span>${label(t)}<small>${fm(d?.cost || 1500)}${t === '__xcmass' ? ' +' : ''}</small></span><b>${d?.w ? d.w + '×' + d.h : ''}</b></button>`;
        })
        .join(''),
  );
  for (const el of document.querySelectorAll('.tool')) {
    el.classList.toggle('on', el.dataset.t === normalizeFloorTool(g.tool));
    miniature(el.firstChild, el.dataset.t);
  }
}
function chooseTool(t) {
  if (g.tool && normalizeFloorTool(g.tool) === t) selectTool(null);
  else selectTool(t);
}
function selectTool(t) {
  if (t && g.introMode && !introToolAllowedNow(t) && t !== '__demo') {
    notify('Folge zuerst der aktuellen Lektion.', 'bad');
    return;
  }
  studio.path = [];
  studio.job = null;
  g.dragOn = false;
  g.tool = t;
  g.hx = g.hy = -1;
  if (t && !groups[studio.cat][2].includes(normalizeFloorTool(t))) studio.cat = categoryOf(t);
  sfxClick();
  foldMobile();
  syncCatalog();
  syncHUD();
  $('tip').hidden = true;
}
function toggleOverlay(k) {
  g.overlay = g.overlay === k ? null : k;
  foldMobile();
  sfxClick();
  syncHUD();
}
function toggleView25d() {
  if (studio.job) {
    studio.path = [];
    studio.job = null;
  }
  studio.iso = !studio.iso;
  world.hidden = !studio.iso;
  canvasWrap.hidden = studio.iso;
  $('zoom').hidden = !studio.iso;
  g.hx = g.hy = -1;
  g.dragOn = false;
  scene.dirty = true;
  syncHUD();
}
function syncZoom() {
  $('zoom-pct').textContent = Math.round((scene.zoom / scene.fit) * 100) + '%';
}
function updateUI() {
  if (!studio.ready) return;
  checkGoals();
  checkGuide();
  checkMidGoals();
  checkCampaign();
  updateIntroModeProgress();
  studio.dirty = true;
  invalidateScene();
  syncCatalog();
  syncHUD();
}
function updateOffersUI() {
  studio.dirty = true;
}
function updateContractsUI() {
  studio.dirty = true;
}
function marketTab(key) {
  studio.tab = key;
  sfxClick();
  if (mobile()) {
    $('build').classList.remove('unfold');
    $('business').classList.add('unfold');
  }
  $('business').classList.remove('fold');
  syncMarket();
  $('cards').scrollTop = 0;
}

function syncHUD() {
  const c = g.campus;
  if (!c) return;
  const money = mRev() - mExp(),
    racks = g.buildings.filter((b) => b.type === 'rack'),
    used = racks.filter((b) => b.contractId || reserved(b)).length;
  content(
    'val-money',
    fm(g.money) +
      `<small class="${money < 0 ? 'red' : 'good'}">${money >= 0 ? '+' : ''}${fm(money)} / Mo.</small>`,
  );
  for (const [k, a, b, unit] of [
    ['p', pUsed(), pCap(), 'kW'],
    ['c', cUsed(), cCap(), 'T'],
    ['r', used, racks.length, 'belegt'],
  ]) {
    content('val-' + k, `${+a.toFixed(1)} <span>/ ${b} ${unit}</span>`);
    $('bar-' + k).style.width = Math.min(100, (100 * a) / Math.max(1, b)) + '%';
    $('stat-' + k).classList.toggle('over', a > b + 0.001);
  }
  $('date').title = c.awaitingInput
    ? 'Die Zeit startet mit dem ersten Auftrag, Bau oder Klick auf Play.'
    : fDate();
  content('date', icon('calendar', 15) + MONTHS[g.month - 1] + ' ' + g.year);
  for (const k of [0, 30000, 3000]) $('s' + k).classList.toggle('on', g.tickMs === k);
  content('audio-toggle', icon(prefs.muted ? 'mute' : 'sound'));
  content(
    'location',
    `<button onclick="showRenameDcModal()">${icon('pin', 16)}${escHtml(g.dcName)}</button><i></i><button onclick="milestones()">Stufe ${areaStageInfo().level}</button>`,
  );
  content('view-toggle', icon('layers') + (studio.iso ? 'Grundriss' : 'Isometrie'));
  $('cursor').classList.toggle('on', !g.tool && !studio.job);
  $('bulldoze').classList.toggle('on', g.tool === '__demo');
  for (const key in layers) $('layer-' + key).classList.toggle('on', g.overlay === key);
  $('stage').classList.toggle('building', !!g.tool || !!studio.job);
  const next = EXPAND_TIERS.find((e) => e.w > g.unlockedW || e.h > g.unlockedH);
  content(
    'land',
    next ? tag('expand', 'Fläche erweitern', 'expandDialog()') : '<small>Maximale Fläche</small>',
  );
  const broken = g.buildings.filter((b) => !healthy(b)),
    raid = g.cyberRaids[0];
  const alert = c.defeated
    ? 'Insolvenz'
    : raid
      ? 'Cyberangriff ' + Math.round(raid.breach) + ' %'
      : isGridOutageActive()
        ? 'Netzausfall'
        : broken.length
          ? broken.length + ' Störung' + pl(broken.length > 1, 'en')
          : c.arrears
            ? 'Insolvenzrisiko'
            : g.heatWaveMonths
              ? 'Hitzewelle'
              : g.powerEventMonths
                ? 'Hoher Strompreis'
                : '';
  $('status').classList.toggle('urgent', !!alert);
  content(
    'status',
    `<button class="glass ${alert ? 'fault' : ''}" onclick="operations()"><i></i>${alert || 'Systeme stabil'}</button>`,
  );
  content('points', c.points ? String(c.points) : '');
  content('offer-num', String(g.offers.length));
  syncObjective();
  syncMarket();
  syncAction();
}
function syncObjective() {
  const c = g.campus,
    a = c.active,
    step = introCurrentStep();
  let title = 'Neue Kunden',
    line = 'Nimm eine Kundenanfrage an.',
    reward = 'Vertrag abschließen',
    action = "marketTab('offers')",
    n = 0;
  if (g.introMode && step) {
    title = 'Lektion ' + (g.introStep + 1) + ' / 10';
    line = step.label;
    reward = 'Anleitung';
    action = 'lesson()';
    n = g.introStep / 10;
  } else if (
    g.campus.layout === 'blank' &&
    g.campus.wins === 0 &&
    START_GUIDE.find((o) => !g.guideDone[o.id])
  ) {
    const guide = START_GUIDE.find((o) => !g.guideDone[o.id]);
    title = 'Erste Schritte';
    line = cleanText(guide.label);
    reward = '+' + fm(guide.reward);
    action = guide.tool ? `selectTool('${guide.tool}')` : action;
  } else if (c.wins || c.done) {
    if (!c.done) {
      title = 'Freie Rechenzeit';
      line = 'Schließe deinen ersten Lastpfad ab.';
      reward = '1 Forschungspunkt';
      action = 'openJobs()';
      n = a?.left ? 1 - a.left / a.months : 0;
    } else if (c.points && !c.up.length) {
      title = 'Erste Forschung';
      line = 'Investiere deinen Forschungspunkt.';
      reward = 'Zum Labor';
      action = 'openLab()';
    } else {
      title = c.won ? 'Standort gemeistert' : 'Standortziel';
      line = `${c.done} / ${siteInfo().jobs} Lastpfade · ${fm(siteInfo().goal)} Gewinn pro Monat`;
      reward = 'Alle Ziele';
      action = 'milestones()';
      n = Math.min(c.done / siteInfo().jobs, 1);
    }
  }
  content(
    'objective',
    `<button class="objective" onclick="${action}"><div class="overline">${icon('flag', 16)} Nächstes Ziel ${icon('chev', 15)}</div><h3>${title}</h3><span>${line}</span>${n > 0 ? `<progress value="${n}" max="1"></progress>` : ''}</button>`,
  );
  content(
    'compute',
    `<button class="path" onclick="openJobs()"><span>${icon('route', 22)}</span><div>${a ? escHtml(a.name) : 'Lastpfad'}<small>${a ? (routeStable(a) ? a.left + ' Mo. übrig · ' + fm(a.reward) : 'Versorgung prüfen') : 'Freie Racks nutzen'}</small></div>${icon('chev', 16)}</button>`,
  );
}
function syncAction() {
  const j = studio.job,
    t = normalizeFloorTool(g.tool),
    p = studio.path;
  let html = '';
  if (j) {
    const err = pathError(j, p, true);
    html = `<div class="route-info"><b>${escHtml(j.name)} · ${p.length} / ${j.count}</b><span>${err || 'Prämie ' + fm(routeCost(j, p))}</span></div><button onclick="suggestPath()">Vorschlag</button><button class="primary" onclick="runPath()" ${err ? 'disabled' : ''}>Start</button>`;
  } else if (g.tool) {
    html = `<b>${label(g.tool)}</b>`;
    if (t === 'floor')
      html += ['floor', 'floor_light', 'floor_blue', 'floor_green', 'floor_pink']
        .map(
          (a, i) =>
            `<button class="swatch ${a === g.tool ? 'on' : ''}" style="background:${FLOOR_PALETTES[floorToneFromTool(a)].b}" title="${TT[a].name}" onclick="selectTool('${a}')"></button>`,
        )
        .join('');
    if (t === 'sprinkler')
      html += `<select aria-label="Löschanlage" onchange="g.sprinkPlaceLv=Number(this.value);syncAction()">${SPRINK.map((a, i) => `<option value="${i}" ${g.sprinkPlaceLv === i ? 'selected' : ''}>${a.name} · ${fm(sprinkCumCost(i))}</option>`).join('')}</select>`;
    if (t !== 'sprinkler') html += `<small>${info[t] || ''}</small>`;
  } else if (g.overlay) {
    const [i, n, c] = layers[g.overlay];
    html = `<b style="color:${c}">${n}</b><small>Farbe zeigt Versorgung oder Abdeckung</small>`;
  } else if (g.paused) html = tag('play', 'Fortsetzen', 'speed(studio.speed)');
  content(
    'action',
    html
      ? `<div class="glass">${html}${!g.tool && !j && !g.overlay ? '' : ib('x', 'Schließen', 'if(!g.tool && !studio.job)g.overlay=null;selectTool(null)')}</div>`
      : '',
  );
}
function offerStatus(o) {
  if (o.renewal) return '';
  const pick = pickOfferBuildings(o);
  if (!pick.sel) {
    if (pick.reason === 'split') return 'Brandabschnitte prüfen';
    if (o.requiresXC && freeIT(o.type, false).length >= o.qty) return 'XC-Ports fehlen';
    return `${o.qty - freeIT(o.type, o.requiresXC).length} ${o.type === 'rack' ? 'Racks' : 'Cages'} fehlen`;
  }
  const { addP, addC } = projectedLoadForOffer(o);
  if (pUsed() + addP > pCap()) return 'Strom fehlt';
  if (cUsed() + addC > cCap()) return 'Kühlung fehlt';
  return '';
}
function card(o, active = false) {
  const name = escHtml(o.name),
    status = active ? '' : offerStatus(o);
  const text =
    o.qty +
    ' ' +
    (o.type === 'rack' ? 'Rack' : 'Cage') +
    (o.qty === 1 ? '' : 's') +
    (o.requiresXC ? ' + XC' : '') +
    ' · ' +
    (active ? o.remaining : o.months) +
    ' Mo.';
  const logo =
    o.name === 'Nimbus Cloud'
      ? 'cloud'
      : o.name === 'Orbit Systems'
        ? 'orbit'
        : o.type === 'cage'
          ? 'chip'
          : 'layers';
  const ask = `detail(${o.id},${active})`;
  const expire = o.autoAcceptAt
    ? 'Auto ' + Math.max(0, Math.ceil((o.autoAcceptAt - Date.now()) / 1000)) + 's'
    : o.expiresIn + ' Mo.';
  return `<article class="card"><button class="card-top" onclick="${ask}"><span class="company logo-${logo}">${icon(logo, 20)}</span><span class="card-name">${name}<small>${text}</small></span></button>
    <div class="terms"><b>+${fm(o.perMonth)} <small>/ Mo.</small></b><small title="${active ? 'Zufriedenheit' : 'Angebot gültig'}">${icon(active ? 'yes' : 'time', 13)} ${active ? (o.satisfaction ?? 100) + ' %' : expire}</small></div>
    <div class="deal">${active ? `<button onclick="locate(${o.id})">Anzeigen</button><button onclick="${ask}">Verwalten</button>` : `<button class="${status ? '' : 'primary'}" onclick="${status ? ask : `sign(${o.id})`}">${status || (o.renewal ? 'Verlängern' : 'Annehmen')}</button>${ib('x', 'Ablehnen', `declineOffer(${o.id});sfxClick()`)}`}</div></article>`;
}
function syncMarket() {
  const active = studio.tab === 'active';
  content(
    'market-tabs',
    `<button class="${active ? '' : 'sel'}" onclick="marketTab('offers')">Anfragen <i>${g.offers.length}</i></button><button class="${active ? 'sel' : ''}" onclick="marketTab('active')">Aktiv <i>${g.contracts.length}</i></button>`,
  );
  const list = active ? [...g.contracts] : [...g.offers].sort((a, b) => (b.renewal | 0) - (a.renewal | 0));
  if (active)
    list.sort((a, b) =>
      g.contractSortMode === 'name'
        ? a.name.localeCompare(b.name)
        : g.contractSortMode === 'revenue'
          ? b.perMonth - a.perMonth
          : a.satisfaction - b.satisfaction || a.remaining - b.remaining,
    );
  content(
    'cards',
    (active && list.length
      ? `<button class="sort" onclick="toggleContractSort()">Sortiert nach ${{ name: 'Name', revenue: 'Umsatz' }[g.contractSortMode] || 'Status'} ↕</button>`
      : '') +
      (list.length
        ? list.map((o) => card(o, active)).join('')
        : `<div class="empty">${active ? 'Noch keine Kunden.' : g.paused ? 'Für Anfragen Spiel fortsetzen.' : 'Neue Anfragen treffen bald ein.'}</div>`),
  );
}
function locate(id) {
  const b = byId(g.contracts.find((c) => c.id === id)?.buildings[0]);
  if (!b) return;
  focusContract(id);
  foldMobile();
  closeModal();
  centerViewOnTile(b.x, b.y);
  startJumpFlash(b.x, b.y);
}
function sign(id) {
  if (g.campus.defeated) return endScreen(false);
  const o = g.offers.find((v) => v.id === id);
  if (!o) return;
  wake();
  acceptOffer(id);
  if (g.contracts.some((c) => c.name === o.name)) foldMobile();
}
function panel(title, body) {
  resetModalChrome();
  _modalConfirmOnYes = null;
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = body;
  $('modal-bg').classList.add('open');
  $('modal-body').scrollTop = 0;
  sfxClick();
}
function detail(id, active) {
  const o = (active ? g.contracts : g.offers).find((v) => v.id === id);
  if (!o) return;
  const s = active ? '' : offerStatus(o),
    p = projectedLoadForOffer(o);
  const tool = s.includes('XC')
    ? '__xcmass'
    : s.includes('Strom')
      ? 'utility'
      : s.includes('Kühlung')
        ? 'crac'
        : s.includes('Brand')
          ? 'bwall'
          : o.type;
  panel(
    o.name,
    `<div class="big-number">${fm(o.perMonth)} / Monat</div><p>${o.qty} × ${label(o.type)} · ${o.remaining || o.months} Monate · ${segCfg(o.segment).label} · ${personaCfg(o.persona).label || 'Standard'}</p>
  <p>${o.requiresXC ? 'XC-Port erforderlich. ' : ''}${o.requiresSplitFireComp ? 'Zwei getrennte Brandabschnitte erforderlich. ' : ''}${active ? 'Zufriedenheit ' + (o.satisfaction ?? 100) + ' %' : o.renewal ? 'Verlängerung' : 'Zusatzlast ' + p.addP.toFixed(1) + ' kW / ' + p.addC.toFixed(1) + ' T'}</p>
  ${active ? `<p>${escHtml(contractIssueText(o) || 'Keine gemeldeten Probleme.')}</p><div class="pairs"><button onclick="locate(${o.id})">Auf Karte zeigen</button><button onclick="toggleAutoRenew(${o.id});detail(${o.id},true)">Auto-Verlängerung ${o.autoRenew ? 'an' : 'aus'}</button></div>` : s ? `<p class="red">${s}. Prüfe auch die Versorgung.</p><button class="primary" onclick="closeModal();selectTool('${tool}')">${label(tool)} bauen</button>` : `<button class="primary" onclick="closeModal();sign(${id})">Annehmen</button>`}`,
  );
}
function openJobs() {
  const a = g.campus.active;
  if (g.campus.defeated) return endScreen(false);
  if (g.introMode) {
    lesson();
    return;
  }
  if (a) {
    panel(
      a.name,
      `<p>${a.ids.length} Racks · ${a.left} Monate verbleiben · ${a.grace} Reservemonate</p><p>${routeStable(a) ? 'Alle Verbindungen stabil.' : 'Versorgung gestört. Prüfe Strom, Kühlung und Geräte.'}</p><div class="big-number">${fm(a.reward)}</div>
      <button onclick="closeModal();foldMobile();if(!studio.iso)toggleView25d();resetView()">Pfad ansehen</button>
      <button onclick="showConfirmModal('Auftrag abbrechen?','Die Racks werden ohne Prämie freigegeben.','Freigeben','Zurück',releasePath)">Abbrechen</button>`,
    );
    return;
  }
  panel(
    'Lastpfad',
    `<p>Verbinde freie Racks für einen Rechenauftrag. Nach jedem dritten Abschluss erhältst du ein Mietangebot. Jeder Sprung darf bis zu ${rangeLimit()} Felder weit sein. Direkte Nachbarn bringen je 8 % extra.</p>
    <div class="pairs">${offersForCycle()
      .map(
        (
          job,
          i,
        ) => `<div class="block"><h3>${job.name}</h3><p>${job.count} Racks · ${job.months} Mo.<br>${job.count * (job.kw - (acquired(3) ? 2 : 0))} kW · ${+(job.count * job.tons).toFixed(1)} T</p>
    <strong class="good">ab ${fm(job.base * (acquired(5) ? 1.25 : 1))}</strong><p>+${i + 1} Forschungspunkt${pl(i, 'e')}</p>
    <button class="primary" onclick="startPath(${i})">Pfad legen ${icon('go')}</button></div>`,
      )
      .join('')}</div>
    <p>Racks sind bis zum Abschluss reserviert. Strom und Kühlung werden monatlich abgerechnet. Bei Störungen hast du ${acquired(2) ? 'zwei Reservemonate' : 'einen Reservemonat'}.</p>`,
  );
}
function openLab() {
  panel(
    'Forschung',
    `<p>${g.campus.points} Punkte verfügbar · Schließe Lastpfade ab, um Forschungspunkte zu verdienen. Jedes Projekt kostet einen Punkt.</p><div class="pairs">
  ${lab.map(([title, hint, key], i) => `<div class="block"><h3>${icon(key)}${title}</h3><p>${hint}</p><button onclick="learn(${i})" ${acquired(i) || g.campus.points < 1 ? 'disabled' : ''}>${acquired(i) ? '✓ Aktiv' : 'Erforschen · 1 Pkt.'}</button></div>`).join('')}</div>`,
  );
}
function endScreen(win) {
  panel(
    win ? 'Standort gemeistert' : 'Insolvenz',
    `<h3>${siteInfo().name} · ${fDate()}</h3><p>${win ? 'Die Leistungsziele sind erreicht. Du kannst im freien Betrieb weiterspielen oder einen weiteren Standort aufbauen.' : 'Drei Monate mit negativem Kapital. Der letzte Autosave bleibt verfügbar.'}</p><div class="pairs">
  <button class="primary" onclick="${win ? 'closeModal()' : 'if(loadAutosave())closeModal()'}">${win ? 'Weiterspielen' : 'Letzten Monat laden'}</button><button onclick="newGameConfirm()">Neuer Standort</button></div>`,
  );
}
function operations() {
  if (g.campus.defeated) return endScreen(false);
  const list = g.buildings.filter((b) => !healthy(b));
  const alert = g.cyberRaids[0],
    area = areaStageInfo(),
    rank = rzScoreInfo(area.level, area.total);
  panel(
    'Betriebsstatus',
    `<h3>Qualität ${rank.tier} · ${rank.score} / 100</h3><p>Gesamtstufe ${rank.overallLevel} / 10 · bis zu ${rank.offerCap} Anfragen · regulär alle ${rank.offerSec} s</p><p>Strom ${ufPct()[0]} % · Kühlung ${ufPct()[1]} % · PUE ${pueVal()?.toFixed(2) || '–'} · Zuverlässigkeit ${g.reliabilityStreak} Mo.</p>
  ${isGridOutageActive() ? `<p class="red">Netzausfall · ${Math.ceil(g.gridOutageMs / 1000)} s · ${escHtml(currentPowerMode())}</p>` : ''}
  ${alert ? `<p class="red">Cyberangriff auf MMR · ${Math.round(alert.breach)} %</p><div class="pairs"><button onclick="showBuildingInfo(${alert.mmrId})">Abwehr öffnen</button><button onclick="buyCyberEmergency();closeModal()">Notfallteam · ${fm(cyberEmergencyCost(alert))}</button></div>` : ''}
  ${g.heatWaveMonths ? `<p>Hitzewelle · ${g.heatWaveMonths} Mo.</p>` : ''}${g.powerEventMonths ? `<p>Strompreis × ${g.powerEventMult.toFixed(2)} für ${g.powerEventMonths} Mo.</p>` : ''}
  ${list.map((b) => `<button onclick="centerViewOnTile(${b.x},${b.y});showBuildingInfo(${b.id})">${bldRefText(b)} · ${{ fire: 'Brand', broken: 'Defekt', overheating: 'Überhitzt', destroyed: 'Zerstört' }[b.status] || 'Störung'}</button>`).join('') || '<p>Keine Gerätestörungen.</p>'}
  <div class="pairs">${tag('bell', 'Kundenmeldungen', 'showIncidentsModal()')}${tag('cash', 'Bank', 'showBank()')}</div>`,
  );
}
function expandDialog() {
  const t = EXPAND_TIERS.find((o) => o.w > g.unlockedW || o.h > g.unlockedH);
  if (t)
    panel(
      'Fläche erweitern',
      `<h3>${t.label}</h3><p>${g.unlockedW} × ${g.unlockedH} → ${t.w} × ${t.h} Felder</p><button class="primary" onclick="expandArea();resetView();closeModal();foldMobile()" ${g.money < t.cost ? 'disabled' : ''}>Kaufen · ${fm(t.cost)}</button>`,
    );
}
function milestones() {
  const s = siteInfo(),
    items = [
      [g.campus.done >= s.jobs, `${g.campus.done} / ${s.jobs} Lastpfade abgeschlossen`],
      [g.lastReport?.profit >= s.goal, fm(s.goal) + ' Gewinn im letzten Monat'],
      [hasRedundancyForMission(), 'Notstromaggregat und USV bereit'],
      [g.reliabilityStreak >= 3, '3 Monate mit Kunden, Stromreserve, NOC und Löschschutz'],
    ];
  panel(
    'Standortziele',
    `<h3>${s.name}</h3><p>${s.hint} Erfülle alle vier Ziele bei einem Monatsabschluss.</p>${items.map(([done, v]) => `<p class="${done ? 'good' : ''}">${done ? '✓' : '○'} ${v}</p>`).join('')}<button onclick="showProgress()">Weitere Ziele & Kampagne</button>`,
  );
}
function finance() {
  const rev = mRev(),
    exp = mExpBreakdown(),
    hist = g.campus.history,
    top = Math.max(1, ...hist.map(Math.abs));
  panel(
    'Finanzen',
    `<div class="big-number">${fm(g.money)}</div>
   ${hist.length ? `<div class="plot">${hist.map((v, i) => `<i title="Monat −${hist.length - 1 - i} · ${fm(v)}" style="height:${Math.max(2, Math.abs(v / top) * 60)}px;background:var(--${v < 0 ? 'bad' : 'accent'})"></i>`).join('')}</div>` : ''}
   <p>Prognose für den laufenden Monat</p>
   ${[
     ['Umsatz', rev],
     ['Strom', -exp.energy],
     ['Kühlung', -exp.cooling],
     ['Instandhaltung', -exp.upkeep],
     ['Netzanschluss & XC', -exp.utility - exp.xc],
     ['Ergebnis', rev - exp.total],
   ]
     .map(([k, v]) => `<div class="row">${k}<b>${fm(v)}</b></div>`)
     .join('')}
   <p>Prämien, Baukosten und Einmalzahlungen sind separat. Drei negative Kontostände in Folge führen im Standardmodus zur Insolvenz.</p>
   <div class="pairs"><button onclick="showBank()">Bank</button><button onclick="showReportDetailModal()" ${g.lastReport ? '' : 'disabled'}>Letzter Monatsbericht</button></div>`,
  );
}

function showTopMenu() {
  panel(
    'Datacenter Manager',
    `<p>${escHtml(g.dcName)} · ${fDate()} · ${difficultyCfg().name}</p><div class="pairs">
  ${tag('play', 'Fortsetzen', 'closeModal()')}${tag('save', 'Spielstände', 'showSaveSlots()')}${tag('plus', 'Neues Spiel', 'newGameConfirm()')}${tag('settings', 'Optionen', 'settings()')}
  ${tag('pin', 'Umbenennen', 'showRenameDcModal()')}${tag('book', 'Spielhilfe', 'help()')}${tag('flag', 'Standortziele', 'milestones()')}${tag('screen', 'Betriebsstatus', 'operations()')}
  ${tag('brief', 'Kundenmeldungen', 'showIncidentsModal()')}${tag('route', 'Lastpfad', 'openJobs()')}
  ${allowDebugCheats() ? tag('settings', 'Entwickler', 'showDeveloperOptions()') : ''}</div>
  <p>Originalspiel von Joerg Kost &amp; Erik Kost · Campus Edition</p>`,
  );
}
function newGameConfirm() {
  panel(
    'Neuer Standort',
    `<p>Ein Neustart beendet die laufende Runde. Manuelle Spielstände bleiben erhalten.</p><div class="pairs">${Object.entries(
      sites,
    )
      .map(
        ([k, s]) =>
          `<label class="block"><b><input type="radio" name="site" value="${k}" ${g.campus.site === k ? 'checked' : ''}> ${s.name}</b><p>${s.hint}</p></label>`,
      )
      .join('')}</div>
  <div class="row"><label for="start-type">Start</label><select id="start-type"><option value="blank">Leeres Grundstück</option><option value="ready">Ausgestatteter Campus</option><option value="intro">Geführtes Tutorial</option></select></div>
  <div class="row"><label for="start-diff">Regeln</label><select id="start-diff"><option value="standard">Standard · $2 Mio.</option><option value="kids">Kids · $3 Mio.</option></select></div>
  <p>Im Tutorial spielst du ohne Störungen mit $4 Mio. Auf einem ausgestatteten Campus ist die Technik bereits bezahlt.</p><button class="primary" onclick="launchSite()">Neu starten</button>`,
  );
}
function launchSite() {
  const cfg = {
    site: document.querySelector('[name=site]:checked').value,
    difficulty: $('start-diff').value,
    layout: $('start-type').value,
  };
  try {
    sessionStorage.setItem('dcNext', JSON.stringify(cfg));
    location.reload();
  } catch {
    panel('Speicherzugriff fehlt', 'Bitte erlaube die lokale Speicherung im Browser.');
  }
}
function exportSave() {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([JSON.stringify(serializeState())], { type: 'application/json' }));
  a.href = url;
  a.download = 'campus-' + curMonthAbs() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function settings() {
  panel(
    'Optionen',
    `<h3>Audio</h3>
  ${[
    ['fx', 'Effekte'],
    ['music', 'Musik'],
    ['amb', 'Umgebung'],
  ]
    .map(
      ([key, title]) =>
        `<label class="row">${title}<input type="range" min="0" max="100" value="${prefs[key]}" oninput="prefs.${key}=+this.value;storePrefs()"></label>`,
    )
    .join('')}
  <div class="pairs">${tag(prefs.muted ? 'mute' : 'sound', prefs.muted ? 'Ton aus' : 'Ton an', 'toggleMute();settings()')}${tag('layers', g.uiTheme === 'dark' ? 'Dunkel' : 'Hell', 'toggleTheme();settings()')}
  ${tag('settings', difficultyCfg().name, 'cycleDifficulty();settings()')}${tag('screen', studio.iso ? 'Grundriss öffnen' : 'Isometrie öffnen', 'toggleView25d();closeModal()')}</div>
  <label class="row">Sprache<select translate="no" aria-label="Language" onchange="setLang(this.value);settings()">${Object.entries(LANGS)
    .map(([k, n]) => `<option value="${k}" ${lang === k ? 'selected' : ''}>${n}</option>`)
    .join('')}</select></label>
  <label class="row">Bewegung reduzieren<input type="checkbox" ${prefs.reduced ? 'checked' : ''} onchange="prefs.reduced=this.checked;storePrefs()"></label>
  ${
    isKidsDifficulty()
      ? [
          ['kidsNoCyber', 'Cyberangriffe aus'],
          ['kidsNoMaintFailures', 'Wartungsausfälle aus'],
          ['kidsFunMoments', 'Überraschungen'],
        ]
          .map(
            ([k, t]) =>
              `<label class="row">${t}<input type="checkbox" ${g[k] ? 'checked' : ''} onchange="g.${k}=this.checked"></label>`,
          )
          .join('')
      : ''
  }
  <p>Bildrate mit F7 anzeigen · Technikerziele mit F8</p>`,
  );
}
function showWelcome(name) {
  const current = name ?? (storedCompany() || g.dcName);
  panel(
    'Willkommen',
    `<p>Wähle deine Sprache und gib deinem Rechenzentrum einen Namen.</p>
  <h3>Sprache</h3><div class="pairs" translate="no">${Object.entries(LANGS)
    .map(
      ([k, n]) =>
        `<button class="${lang === k ? 'primary' : ''}" onclick="setLang('${k}');showWelcome($('welcome-name').value)">${n}</button>`,
    )
    .join('')}</div>
  <h3>Firmenname</h3>
  <input id="welcome-name" type="text" maxlength="28" value="${escHtml(current)}" placeholder="Name deiner Datacenter-Firma" aria-label="Firmenname"
    onkeydown="if(event.key==='Enter')finishWelcome()"
    style="width:100%;padding:8px 10px;box-sizing:border-box;font:inherit">
  <button class="primary" onclick="finishWelcome()">Los geht's</button>`,
  );
  setTimeout(() => $('welcome-name')?.focus(), 20);
}
function finishWelcome() {
  const raw = ($('welcome-name')?.value || '').trim();
  const name = raw ? sanitizeDcName(raw) : g.dcName;
  setLang(lang);
  setCompany(raw ? name : '');
  g.dcName = name;
  closeModal();
  updateUI();
}
function lesson() {
  const s = introCurrentStep();
  if (!s) return;
  panel(
    s.label,
    `<p>${s.text}</p><p>Die empfohlenen Bauplätze sind türkis markiert.</p><button class="primary" onclick="closeModal();assistLesson()">Schritt mit Bauhilfe ausführen</button>`,
  );
}
function assistLesson() {
  const s = introCurrentStep(),
    t = s?.tool;
  if (!s) return;
  if (!t) {
    if (s.id === 'i_contract') {
      ensureIntroContractOffer();
      const o = g.offers.find(isOfferAcceptableNow);
      if (o) sign(o.id);
    } else {
      const b = g.buildings.find((o) => o.type === 'rack');
      if (b) xcActivate(b.id);
    }
    return;
  }
  const plan =
    t === 'floor'
      ? getDragPlan(t, 0, 0, 7, 6)
      : INTRO_LAYOUT[t].map((k) => {
          const [x, y] = k.split(',').map(Number);
          return { x, y };
        });
  for (const p of getDragPlan('floor', 0, 0, 7, 6))
    if (!g.floor[p.x + ',' + p.y]) placeTile('floor', p.x, p.y);
  execPlan(t, plan);
}
function help() {
  panel(
    'Spielhilfe',
    `<h3>Erste Einnahmen</h3><p>Nimm eine Anfrage an. Klicke den Kundennamen für Details an. Vermietete Racks verdienen jeden Monat Geld. Nutze freie Racks vorübergehend für einen Lastpfad.</p>
  <h3>Standort ausbauen</h3><p>Setze Geräte auf Doppelboden. Verbinde den Trafo mit der Kühlung und den Racks über Stromtrassen. Verlege Klimaplatten von der Kühlung zu den Racks. Für XC brauchst du einen Meet-Me-Room mit Strom.</p>
  <p>Mit Ziehen baust du mehrere Geräte. Ohne Werkzeug bewegst du die Karte. Scrolle zum Zoomen. Tippe auf Gebäude für Details oder öffne das Aktionsmenü mit Rechtsklick. Auf Touchscreens verschiebst und zoomst du mit zwei Fingern.</p>
  <p>Leertaste · Pause &nbsp; Esc · Abwählen &nbsp; 2 · Abriss &nbsp; WASD · Kamera &nbsp; P/C/N/F/U · Ebenen &nbsp; F6 · Ansicht &nbsp; M · Meldungen &nbsp; Strg+S/L · Speichern/Laden</p>
  <div class="pairs">${tag('play', 'Neues Spiel & Tutorial', 'newGameConfirm()')}<a target="_blank" rel="noopener" href="${lang === 'en' ? 'PLAYERGUIDE.html' : 'SPIELERHANDBUCH.html'}">Spielerhandbuch ↗</a></div>`,
  );
}

function silentMessage(text, type) {
  if (text.includes('Einnahmen · ')) return true;
  if (type === 'bad') return false;
  return /Einnahmen · |^📊 IT:|^🧭 Guide|^🎓 Intro|^📂 Spielstand automatisch|^🎯 |^🧩 |^🏁 /.test(text);
}
