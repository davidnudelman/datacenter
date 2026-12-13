'use strict';

// ═══════════════════════════════════════════════════════
//  CONSTANTS
// ═══════════════════════════════════════════════════════
const TILE = 32;
const GW = 72;
const GH = 44;

const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const FIRE_BRIGADE_TRIGGER_TILES = 15;
const FIRE_BRIGADE_MANUAL_COST = 50000;
const DEBUG_BIGFIRE_MIN_TILES = 32; // Debug: gezielt großer Brand zum Stresstest
const DEMOLISH_FIRE_BLOCK_RADIUS = 3; // Kacheln (Chebyshev): kein Abriss nahe aktivem Brand
const FIRE_SUPP_SPREAD_TICK_CHANCE = 0.12; // trotz aktiver Löschung seltene Flare-up-Ticks
const FIRE_SUPP_SPREAD_MULT = 0.28; // aktive Löschung reduziert Überspring-Risiko stark
const COOL_AIRFLOW_NEAR_DIST = 4; // Kacheln bis zur Kuehlquelle fuer "High-Airflow"-Zone
const COOL_OVERHEAT_RISK_MULT = 0.65; // 35% weniger Ueberhitzungsrisiko in High-Airflow-Zone
// Strom-Notfalllogik:
// - Trafo versorgt im Normalbetrieb
// - Bei Netzausfall ueberbrueckt USV kurz
// - NEA liefert erst nach Synchronisationszeit
const UPS_BRIDGE_KW = 120; // kW je USV waehrend Netzausfall-Syncphase
const NEA_SYNC_MONTHS = 0.4; // NEA-Synchronisation in Spielmonaten
const POWER_BLIP_MIN_MONTHS = 1.0; // Dauer Netzausfall in Spielmonaten
const POWER_BLIP_MAX_MONTHS = 2.0;
const POWER_OUTAGE_DAMAGE_STEP_MS = 900; // Intervall fuer Ausfall-Checks waehrend Unterdeckung
const NEA_FULL_LOAD_MONTHS = 3.0; // Volllast-Laufzeit einer NEA-Tankfüllung
const NEA_REFUEL_LOW = 0.25; // unter 25% wird Nachfuellen angefordert
const NEA_REFUEL_COST = 2500; // Kosten pro Nachfuellen
const NEA_REFUEL_WORK_TICKS = 220; // Arbeitszeit im Work-State (deutlich länger, kein Schnell-Cheat)
const NEA_REFUEL_COOLDOWN_MONTHS = 2; // nach Auftanken erneuter Auftrag erst nach X Monaten
const CYBER_GRACE_MONTHS = 36; // keine zufälligen Cyberangriffe in den ersten Monaten
const FIRE_GRACE_MONTHS = 24; // keine zufälligen Brände in den ersten 2 Jahren (Eingewöhnungsphase)
const POWER_BLIP_GRACE_MONTHS = 12; // keine zufälligen Stromausfälle in den ersten 12 Monaten (Eingewöhnungsphase)
const COOLING_FAIL_GRACE_MONTHS = 9; // keine zufälligen Klima-Ausfälle in den ersten 9 Monaten
const INCIDENT_GLOBAL_COOLDOWN_MONTHS = 4; // Mindestabstand zwischen beliebigen Zufalls-Störereignissen
const INCIDENT_TYPE_COOLDOWNS = {
  // Mindestabstand je Ereignistyp (Monate)
  fire: 4,
  powerBlip: 4,
  cyberAttack: 6,
  coolingFail: 5,
};
const INCIDENT_OVERDUE_FORCE_MONTHS = 20; // Safety-Net: erst nach langer Event-Dürre forcieren
const EVENT_CHECK_TRIGGER_CHANCE = 0.25; // Trefferchance pro Event-Check
const EVENT_HISTORY_MAX = 400; // Verlauf für Event-Checks/-Treffer im Save/Dump
const MSG_LOG_MAX = 50;
const BANK_LOAN_AMOUNT = 50000;
const BANK_LOAN_INTEREST = 0.05; // Fixzins pro Kreditpaket (einmalig bei Rueckzahlung)
const BANK_MAX_LOANS = 1; // nur ein aktiver Kredit gleichzeitig
// Performance toggles (schneller Rollback):
// Auf `false` setzen, um den alten Pfad wiederherzustellen.
let PERF_BUILDING_SORT_CACHE_ENABLED = true; // (1) drawBuildings sort nicht pro Frame
const PERF_GRID_VIEW_CULL_ENABLED = false; // (2) Grid-Culling (aus: vermeidet Scroll-Artefakte)
const PERF_PARTICLE_BUDGET_ENABLED = true; // (3) Partikel begrenzen / adaptiver Flow
const PERF_VIEWPORT_RENDER_CULL_ENABLED = true; // (4) Viewport-Culling für Gebäude/Overlay (Nachzieh-Fix: clear immer voll)
const PERF_ADAPTIVE_LOD_ENABLED = true; // (5) bei wenig FPS/fastem Scrollen Detail runter
let PERF_STATIC_LAYER_CACHE_ENABLED = true; // (6) Boden/Trassen/Wände in Offscreen-Cache
let PERF_BUILDING_SPRITE_CACHE_ENABLED = true; // (7) Rack-Basis als Sprite-Cache
const PERF_PARTICLE_MAX = 900;
const RACK_LOD_DESIGN_ENABLED = true; // vereinfachtes Rack-Design im LOD-Modus
const RACK_LOD_MED_RACKS = 420;
const RACK_LOD_FLAT_RACKS = 850;
const RACK_LOD_MED_FPS = 34;
const RACK_LOD_FLAT_FPS = 24;
// Rack-LOD-Hysterese gegen Flackern nahe Grenzwerten:
const RACK_LOD_MED_LEAVE_FPS = 38;
const RACK_LOD_FLAT_LEAVE_FPS = 28;
// LOD-Hysterese gegen Flackern nahe Grenz-FPS:
const PERF_LOD_ENTER_FPS = 28;
const PERF_LOD_LEAVE_FPS = 33;
const PERF_LOD_ENTER_SCROLL = 1650;
const PERF_LOD_LEAVE_SCROLL = 850;
const PERF_LOD_CONFIRM_MS = 700;
const PERF_LOD_MIN_HOLD_MS = 1800;

// Tile-layer tools → go into g.floor / g.pWire / g.cWire / g.bWall
const TT = {
  floor: { id: 'floor', name: 'Doppelboden', cost: 400 },
  floor_light: { id: 'floor_light', name: 'Doppelboden Hellgrau', cost: 400, floorTone: 'light' },
  floor_blue: { id: 'floor_blue', name: 'Doppelboden Blau', cost: 400, floorTone: 'blue' },
  floor_green: { id: 'floor_green', name: 'Doppelboden Grün', cost: 400, floorTone: 'green' },
  floor_pink: { id: 'floor_pink', name: 'Doppelboden Pink', cost: 400, floorTone: 'pink' },
  pwire: { id: 'pwire', name: 'Stromtrasse', cost: 250 },
  cwire: { id: 'cwire', name: 'Klimaplatte', cost: 250 },
  bwall: { id: 'bwall', name: 'Brandwand', cost: 320 },
  bduct: { id: 'bduct', name: 'Brandabschnitt-Öffnung', cost: 5500 },
};

const FLOOR_PALETTES = {
  light: {
    a: '#a3adb9',
    b: '#b0bac6',
    spec: 'rgba(255,255,255,.18)',
    shade: 'rgba(0,0,0,.14)',
    dot: 'rgba(0,0,0,.08)',
  },
  neutral: {
    a: '#8893a1',
    b: '#95a1af',
    spec: 'rgba(255,255,255,.15)',
    shade: 'rgba(0,0,0,.17)',
    dot: 'rgba(0,0,0,.09)',
  },
  blue: {
    a: '#7690ae',
    b: '#829ec0',
    spec: 'rgba(210,232,255,.16)',
    shade: 'rgba(10,24,46,.17)',
    dot: 'rgba(10,24,46,.09)',
  },
  green: {
    a: '#78988b',
    b: '#84a698',
    spec: 'rgba(215,255,234,.15)',
    shade: 'rgba(12,34,24,.16)',
    dot: 'rgba(12,34,24,.09)',
  },
  pink: {
    a: '#a682a6',
    b: '#b48eb4',
    spec: 'rgba(255,225,255,.15)',
    shade: 'rgba(44,18,44,.15)',
    dot: 'rgba(44,18,44,.09)',
  },
};
function normalizeFloorTool(tool) {
  return tool === 'floor_light' || tool === 'floor_blue' || tool === 'floor_green' || tool === 'floor_pink'
    ? 'floor'
    : tool;
}
function floorToneFromTool(tool) {
  if (tool === 'floor_light') return 'light';
  if (tool === 'floor_blue') return 'blue';
  if (tool === 'floor_green') return 'green';
  if (tool === 'floor_pink') return 'pink';
  return 'neutral';
}
function normalizeFloorToneKey(tone) {
  if (tone === 'red') return 'pink';
  return tone && FLOOR_PALETTES[tone] ? tone : 'neutral';
}

// Building definitions — all require floor under every cell
const B = {
  utility: {
    id: 'utility',
    name: 'Trafo',
    w: 1,
    h: 2,
    cost: 14000,
    cat: 'power',
    powerGen: 200,
    lbl: 'TRF',
    col: '#2d1800',
    brd: '#e67e22',
  },
  generator: {
    id: 'generator',
    name: 'NEA (Dieselaggregat)',
    w: 2,
    h: 2,
    cost: 34000,
    cat: 'power',
    powerGen: 300,
    lbl: 'NEA',
    col: '#211000',
    brd: '#d35400',
  },
  ups: {
    id: 'ups',
    name: 'USV Batterie',
    w: 3,
    h: 2,
    cost: 21000,
    cat: 'power',
    bridgeKW: UPS_BRIDGE_KW,
    lbl: 'USV',
    col: '#211d00',
    brd: '#f1c40f',
  },
  upsfly: {
    id: 'upsfly',
    name: 'USV Schwungrad',
    w: 1,
    h: 1,
    cost: 16000,
    cat: 'power',
    bridgeKW: 40,
    lbl: 'USF',
    col: '#211d00',
    brd: '#f39c12',
  },
  crac: {
    id: 'crac',
    name: 'CRAC-Unit',
    w: 1,
    h: 2,
    cost: 15000,
    cat: 'cooling',
    cooling: 15,
    powerDraw: 8,
    lbl: 'CRC',
    col: '#001422',
    brd: '#2980b9',
  },
  wcrac: {
    id: 'wcrac',
    name: 'CRAC XL',
    w: 2,
    h: 2,
    cost: 41000,
    cat: 'cooling',
    cooling: 40,
    powerDraw: 18,
    lbl: 'XL',
    col: '#000e18',
    brd: '#1565c0',
  },
  ctower: {
    id: 'ctower',
    name: 'Kühlturm',
    w: 2,
    h: 3,
    cost: 68000,
    cat: 'cooling',
    cooling: 80,
    powerDraw: 25,
    lbl: 'KT',
    col: '#000810',
    brd: '#0277bd',
  },
  rack: {
    id: 'rack',
    name: 'Server-Rack',
    w: 1,
    h: 1,
    cost: 6200,
    cat: 'it',
    rent: 700,
    powerDraw: 3,
    coolingDraw: 0.6,
    lbl: 'RK',
    col: '#4b5561',
    brd: '#9aa8b5',
  },
  cage: {
    id: 'cage',
    name: 'Private Cage / Suite',
    w: 6,
    h: 4,
    cost: 100000,
    cat: 'it',
    rent: 11000,
    powerDraw: 25,
    coolingDraw: 5,
    lbl: 'PC',
    col: '#58606a',
    brd: '#b8c2cc',
  },
  mmr: {
    id: 'mmr',
    name: 'Meet-Me-Room',
    w: 3,
    h: 2,
    cost: 29000,
    cat: 'network',
    lbl: 'MMR',
    col: '#5a4916',
    brd: '#e2bb42',
    connectivityRadius: 8,
  },
  noc: {
    id: 'noc',
    name: 'NOC-Raum',
    w: 3,
    h: 2,
    cost: 36000,
    cat: 'support',
    lbl: 'NOC',
    col: '#080f1a',
    brd: '#0d47a1',
    serviceRadius: 11,
  },
  soc: {
    id: 'soc',
    name: 'SOC-Zelle (Legacy)',
    w: 1,
    h: 1,
    cost: 27000,
    cat: 'support',
    lbl: 'SOC',
    col: '#06141f',
    brd: '#1d9bf0',
    serviceRadius: 14,
    powerDraw: 2,
  },
  sales_office: {
    id: 'sales_office',
    name: 'Sales Office',
    w: 3,
    h: 2,
    cost: 110000,
    cat: 'support',
    lbl: 'SLS',
    col: '#0c1a2e',
    brd: '#1f6feb',
    powerDraw: 2,
  },
  sprinkler: {
    id: 'sprinkler',
    name: 'Löschanlage',
    w: 1,
    h: 1,
    cost: 17000,
    cat: 'support',
    lbl: 'SPK',
    col: '#001a10',
    brd: '#00c853',
  },
};

// Löschanlage-Upgrade-Stufen (bld.sprinkLevel = 0/1/2)
const SPRINK = [
  {
    name: 'Wasser',
    icon: '💧',
    col: '#00c853',
    brd: '#00c853',
    upgCost: 35000,
    radius: 3,
    suppTime: 9000, // ms Löschdauer
    desc: 'Radius 3 · Günstig · Wasserschaden → schwerer Ausfall, lange Reparatur',
  },
  {
    name: 'Hochdrucknebel',
    icon: '🌫',
    col: '#29b6f6',
    brd: '#0288d1',
    upgCost: 35000,
    radius: 2,
    suppTime: 5000,
    desc: 'Radius 2 · Feinnebel → kurze Downtime',
  },
  {
    name: 'Inert-Löschgas',
    icon: '☁',
    col: '#b0bec5',
    brd: '#90a4ae',
    upgCost: null,
    radius: 2,
    suppTime: 2000,
    desc: 'Radius 2 · FM-200/CO₂ → geringer Folgeschaden · benötigt Brandabschnitt',
  },
];
function sprinkLevel(bld) {
  return bld.sprinkLevel ?? 0;
}
function sprinkData(bld) {
  return SPRINK[sprinkLevel(bld)];
}
function sprinkUpgradeCost(lv) {
  return lv >= 0 && lv < SPRINK.length - 1 ? SPRINK[lv].upgCost || 0 : 0;
}
// Kumulierte Kosten für Sprinkler auf gewünschter Stufe (Basis + alle Upgrades davor)
function sprinkCumCost(lv) {
  let c = B.sprinkler.cost;
  for (let i = 0; i < lv; i++) c += SPRINK[i].upgCost || 0;
  return c;
}

// Flächenerweiterung (Tiers)
const EXPAND_TIERS = [
  { w: 28, h: 20, cost: 180000, label: 'Starter-Rechenzentrum' },
  { w: 32, h: 24, cost: 340000, label: 'Lokaler Standort' },
  { w: 40, h: 26, cost: 620000, label: 'Stadt-Rechenzentrum' },
  { w: 44, h: 27, cost: 900000, label: 'Metropol-Standort' },
  // Midgame: erst tiefer, Spaetgame dann auch in die Breite.
  { w: 44, h: 30, cost: 1300000, label: 'Regionales Rechenzentrum' },
  { w: 44, h: 32, cost: 1850000, label: 'Überregionales Rechenzentrum' },
  { w: 44, h: 33, cost: 2400000, label: 'Landes-Rechenzentrum' },
  { w: 44, h: 34, cost: 3000000, label: 'Multi-Site-Betrieb' },
  { w: 56, h: 34, cost: 3800000, label: 'Nationaler Verbund' },
  { w: 60, h: 36, cost: 4700000, label: 'DACH-Verbund' },
  { w: 64, h: 38, cost: 5700000, label: 'Europäischer Verbund' },
  { w: 68, h: 41, cost: 6900000, label: 'Hyperscale-Campus' },
  { w: 72, h: 44, cost: 8200000, label: 'Hyperscale-Verbund' },
];

// Stromtarif-Feature vorerst deaktiviert: feste Balanced-Werte (keine UI-Umschaltung).
const POWER_TARIFFS = {
  balanced: {
    id: 'balanced',
    name: 'Balanced',
    energyMult: 1.0,
    utilityFeeMult: 1.0,
    eventRiskMult: 1.0,
    color: '#a8ccff',
  },
};
function tariffCfg() {
  return POWER_TARIFFS.balanced;
}

const DIFFICULTIES = {
  kids: { id: 'kids', name: 'Kids', eventMult: 0.45, failMult: 0.55, slaBase: 8, offerInterval: 26000 },
  standard: {
    id: 'standard',
    name: 'Standard',
    eventMult: 1.0,
    failMult: 1.0,
    slaBase: 5,
    offerInterval: 30000,
  },
};
const START_BUDGET = {
  kids: 3000000,
  standard: 2000000,
};
function difficultyCfg() {
  return DIFFICULTIES[g.difficulty] || DIFFICULTIES.standard;
}
function isBeginnerDifficulty() {
  return g.difficulty === 'kids';
}
function isKidsDifficulty() {
  return g.difficulty === 'kids';
}
function kidsNoCyber() {
  return isKidsDifficulty() && g.kidsNoCyber !== false;
}
function kidsNoMaintFailures() {
  return isKidsDifficulty() && g.kidsNoMaintFailures !== false;
}
function kidsFunMomentsOn() {
  return isKidsDifficulty() && g.kidsFunMoments !== false;
}
function allowDebugCheats() {
  try {
    const p = decodeURIComponent((location && location.pathname) || '').toLowerCase();
    return p.includes('joerg');
  } catch (_) {
    const p = ((location && location.pathname) || '').toLowerCase();
    return p.includes('joerg');
  }
}
function sanitizeDcName(v) {
  const s = String(v == null ? '' : v)
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return 'DC-01';
  return s.slice(0, 28);
}

// Kundensegmente machen Verträge wirtschaftlich unterscheidbar.
const SEGMENTS = {
  value: { id: 'value', label: 'Preisfokussiert', revMult: [0.82, 0.95], slaPenalty: 1.2, renewal: +0.08 },
  standard: { id: 'standard', label: 'Standard', revMult: [0.95, 1.08], slaPenalty: 1.7, renewal: 0.0 },
  premium: { id: 'premium', label: 'Premium', revMult: [1.08, 1.25], slaPenalty: 2.4, renewal: -0.05 },
  mission: {
    id: 'mission',
    label: 'Mission-Critical',
    revMult: [1.2, 1.45],
    slaPenalty: 3.0,
    renewal: -0.12,
  },
};
function segCfg(id) {
  return SEGMENTS[id] || SEGMENTS.standard;
}

const PERSONAS = {
  saver: {
    id: 'saver',
    label: 'Kostenfuchs',
    satLossMult: 0.9,
    satGainMult: 0.9,
    renewBias: 0.1,
    priceMult: 0.9,
  },
  steady: {
    id: 'steady',
    label: 'Planer',
    satLossMult: 1.0,
    satGainMult: 1.0,
    renewBias: 0.0,
    priceMult: 1.0,
  },
  strict: {
    id: 'strict',
    label: 'SLA-Hardliner',
    satLossMult: 1.3,
    satGainMult: 0.9,
    renewBias: -0.06,
    priceMult: 1.06,
  },
  green: {
    id: 'green',
    label: 'Effizienzfokus',
    satLossMult: 1.0,
    satGainMult: 1.0,
    renewBias: 0.03,
    priceMult: 1.02,
  },
};
function personaCfg(id) {
  return PERSONAS[id] || PERSONAS.steady;
}
function randomPersona(segment) {
  const r = Math.random();
  if (segment === 'value') return r < 0.62 ? 'saver' : 'steady';
  if (segment === 'mission') return r < 0.52 ? 'strict' : r < 0.86 ? 'steady' : 'green';
  if (segment === 'premium') return r < 0.32 ? 'strict' : r < 0.72 ? 'steady' : 'green';
  return r < 0.2 ? 'saver' : r < 0.88 ? 'steady' : 'green';
}

/** Private Cage: `powerNeed`/`coolNeed` = kW bzw. T **pro** gebuchter Fläche (Kunde variiert). Fehlt → Fallback B.cage. */

// ── Firmennamen-Generator ──
const _CG = {
  pre: [
    'Digital',
    'Cyber',
    'Smart',
    'Cloud',
    'Data',
    'Net',
    'Tech',
    'Next',
    'Nova',
    'Prime',
    'Alpha',
    'Nord',
    'West',
    'Euro',
    'Global',
    'Future',
    'Hybrid',
    'Open',
    'Core',
    'Quantum',
    'Fin',
    'Capital',
    'Health',
    'Bio',
    'Med',
    'Auto',
    'Green',
    'Red',
    'Blue',
    'Fast',
    'Peak',
    'Urban',
    'Rural',
    'Aero',
    'Macro',
    'Micro',
    'Omni',
    'Meta',
    'Terra',
    'Apex',
    'Vertex',
    'Signal',
    'Pulse',
    'Fusion',
    'Orbit',
    'Vector',
    'Atlas',
    'Helix',
    'Secure',
    'Bright',
    'Polar',
  ],
  nom: [
    'Systems',
    'Solutions',
    'Services',
    'Networks',
    'Analytics',
    'Technologies',
    'Group',
    'Holding',
    'Finance',
    'Cloud',
    'Health',
    'Media',
    'Automotive',
    'Logistics',
    'Energy',
    'Security',
    'Commerce',
    'Industries',
    'Computing',
    'Consulting',
    'Ventures',
    'Labs',
    'Works',
    'Dynamics',
    'Partners',
    'Platforms',
    'Ops',
    'Infra',
    'Digital',
    'Compute',
    'Stack',
    'Fabric',
    'Grid',
    'Traffic',
    'Hosting',
    'Dataworks',
    'Engineering',
    'AI',
    'Telematics',
    'Robotics',
  ],
  mid: ['Infra', 'Tech', 'Data', 'Cloud', 'Net', 'Core', 'Compute', 'Logic', 'Matrix', 'Ops', 'Sec', 'Flow'],
  tail: [
    'One',
    'Works',
    'Plus',
    'Prime',
    'Hub',
    'Factory',
    'Forge',
    'Point',
    'Bridge',
    'Center',
    'Connect',
    'Harbor',
    'Pulse',
    'Grid',
    'Node',
    'Pilot',
    'Shift',
    'Scale',
    'Vault',
  ],
  sfx: ['GmbH', 'AG', 'SE', 'Ltd.', 'Corp.', 'KG', 'GmbH & Co. KG'],
  city: [
    'München',
    'Berlin',
    'Hamburg',
    'Frankfurt',
    'Stuttgart',
    'Köln',
    'Düsseldorf',
    'Wien',
    'Zürich',
    'Dresden',
    'Leipzig',
    'Hannover',
    'Nürnberg',
    'Dortmund',
    'Bremen',
    'Essen',
    'Bonn',
    'Karlsruhe',
    'Mannheim',
    'Augsburg',
    'Münster',
    'Bochum',
    'Freiburg',
    'Linz',
    'Graz',
    'Salzburg',
    'Basel',
    'Genf',
  ],
  region: ['Nord', 'Süd', 'West', 'Rhein', 'Main', 'Isar', 'Elbe', 'Donau', 'Alpen', 'Hanse'],
  fun: [
    'Bits & Brezn GmbH',
    "Rack'n'Roll AG",
    '404 Solutions SE',
    'Ping & Pray Ltd.',
    'Kabelsalat Consulting KG',
    'Nocturnal NOC Corp.',
    'Serverkeks Systems GmbH',
    'Feuerfrei Datacenter AG',
    'Uptime & Söhne GmbH',
    'Packet Palooza SE',
  ],
  gov: [
    'Bundesamt für Digitales',
    'Landesamt IT NRW',
    'Stadtwerke Digital',
    'Bundesnetzagentur',
    'Statistisches Bundesamt',
    'Zentralarchiv IT',
    'Bundesrechenzentrum',
    'KFW Digital',
    'Agentur für Arbeit IT',
    'Landesrechenzentrum Bayern',
    'IT-Dienstleistungszentrum Bund',
  ],
};
function _rc(a) {
  return a[Math.floor(Math.random() * a.length)];
}
function _rw(a, wf) {
  let sum = 0;
  for (const x of a) sum += Math.max(0, wf(x));
  if (sum <= 0) return _rc(a);
  let r = Math.random() * sum;
  for (const x of a) {
    r -= Math.max(0, wf(x));
    if (r <= 0) return x;
  }
  return a[a.length - 1];
}
function _ri(a, b) {
  return Math.floor(a + Math.random() * (b - a + 1));
}
function _rr(a, b) {
  return Math.round((a + Math.random() * (b - a)) * 10) / 10;
}
function randCo(gov = false) {
  if (gov) return _rc(_CG.gov);
  // Kleine Easter-Egg-Chance für humorvolle Namen.
  if (Math.random() < 0.06) {
    const n = _rc(_CG.fun);
    return Math.random() < 0.5 ? `${n} ${_rc(_CG.city)}` : n;
  }
  const sfx = _rc(_CG.sfx);
  const city = _rc(_CG.city);
  const region = _rc(_CG.region);
  const p = Math.random();
  // Mehrere Muster, damit Namen nicht zu ähnlich wirken.
  if (p < 0.12) {
    // z.B. "Apex Infra Works GmbH Berlin"
    const name = `${_rc(_CG.pre)} ${_rc(_CG.mid)} ${_rc(_CG.tail)} ${sfx}`;
    return Math.random() < 0.45 ? `${name} ${city}` : name;
  }
  if (p < 0.24) {
    // z.B. "Rhein DataSystems AG"
    const name = `${region} ${_rc(_CG.mid)}${_rc(_CG.nom)} ${sfx}`;
    return Math.random() < 0.35 ? `${name} ${city}` : name;
  }
  if (p < 0.36) {
    // z.B. "CloudPulse Partners KG München"
    const name = `${_rc(_CG.pre)}${_rc(_CG.tail)} ${_rc(_CG.nom)} ${sfx}`;
    return Math.random() < 0.5 ? `${name} ${city}` : name;
  }
  if (p < 0.48) {
    // z.B. "DataForge Berlin AG"
    const name = `${_rc(_CG.pre)}${_rc(_CG.tail)} ${city} ${sfx}`;
    return name;
  }
  if (p < 0.6) {
    // z.B. "Blue Logic Harbor SE"
    return `${_rc(_CG.pre)} ${_rc(_CG.mid)} ${_rc(_CG.tail)} ${sfx}`;
  }
  if (p < 0.72) {
    // z.B. "NorthBridge Compute Point GmbH"
    return `${_rc(_CG.region)}${_rc(_CG.tail)} ${_rc(_CG.mid)} ${_rc(_CG.tail)} ${sfx}`;
  }
  if (p < 0.84) {
    // z.B. "DataOps Rhein Hub AG"
    return `${_rc(_CG.mid)}${_rc(_CG.tail)} ${_rc(_CG.region)} ${_rc(_CG.tail)} ${sfx}`;
  }
  if (p < 0.94) {
    // z.B. "Nova Dynamics GmbH & Co. KG"
    return `${_rc(_CG.pre)} ${_rc(_CG.nom)} ${sfx}`;
  }
  // z.B. "Vector-Matrix Technologies SE"
  return `${_rc(_CG.pre)}-${_rc(_CG.mid)} ${_rc(_CG.nom)} ${sfx}`;
}

// Profile: Wertebereiche statt Fixwerte → jedes Angebot ist leicht anders
const CTEMPLATES = [
  // ── Racks ──
  { _p: 'rack-xs', type: 'rack', qty: [1, 2], months: [6, 12], pm: [700, 1500] },
  { _p: 'rack-s', type: 'rack', qty: [2, 4], months: [12, 24], pm: [1600, 3200] },
  { _p: 'rack-m', type: 'rack', qty: [4, 8], months: [12, 36], pm: [3200, 6200] },
  { _p: 'rack-l', type: 'rack', qty: [8, 15], months: [24, 48], pm: [6000, 10500] },
  { _p: 'rack-gov', type: 'rack', qty: [3, 6], months: [48, 60], pm: [2600, 5000], gov: true },
  // ── Cages ──
  { _p: 'cage-s', type: 'cage', qty: 1, months: [12, 24], pm: [5000, 7800], pw: [12, 20], co: [2.0, 4.0] },
  { _p: 'cage-m', type: 'cage', qty: 1, months: [24, 36], pm: [7600, 12000], pw: [18, 30], co: [3.5, 6.0] },
  {
    _p: 'cage-hp',
    type: 'cage',
    qty: 1,
    months: [24, 48],
    pm: [17000, 32000],
    pw: [72, 118],
    co: [14.0, 25.0],
  }, // KI/HPC (hohe Last)
  { _p: 'cage-2', type: 'cage', qty: 2, months: [24, 48], pm: [9000, 17000], pw: [18, 32], co: [3.5, 7.0] },
  {
    _p: 'cage-gov',
    type: 'cage',
    qty: 1,
    months: [48, 60],
    pm: [13000, 23000],
    pw: [18, 28],
    co: [3.5, 6.0],
    gov: true,
  },
  {
    _p: 'cage-tel',
    type: 'cage',
    qty: 2,
    months: [36, 60],
    pm: [10000, 18000],
    pw: [20, 35],
    co: [4.0, 8.0],
  }, // Telco
  // ── Hyperscaler (selten, hohe Last) ──
  {
    _p: 'cage-hyper-xc',
    type: 'cage',
    qty: 1,
    months: [36, 60],
    pm: [28000, 52000],
    pw: [46, 82],
    co: [9.0, 16.0],
    requiresXC: true,
  },
  {
    _p: 'cage-hyper2-xc',
    type: 'cage',
    qty: 2,
    months: [36, 60],
    pm: [38000, 70000],
    pw: [44, 78],
    co: [8.5, 15.0],
    requiresXC: true,
  },
  // ── XC-Pflicht (nur wenn MMR + XC-Port vorhanden) ──
  { _p: 'rack-xc-s', type: 'rack', qty: [2, 4], months: [12, 24], pm: [2400, 4500], requiresXC: true }, // Cloud-Edge
  { _p: 'rack-xc-m', type: 'rack', qty: [4, 8], months: [24, 36], pm: [4500, 8200], requiresXC: true }, // Finance/Trading
  { _p: 'rack-xc-l', type: 'rack', qty: [6, 12], months: [24, 48], pm: [7000, 12500], requiresXC: true }, // CDN/Media
  {
    _p: 'cage-xc',
    type: 'cage',
    qty: 1,
    months: [24, 48],
    pm: [19000, 34000],
    pw: [22, 42],
    co: [4.5, 10.0],
    requiresXC: true,
  }, // Hyperscaler
  {
    _p: 'cage-xc-2',
    type: 'cage',
    qty: 2,
    months: [36, 60],
    pm: [17000, 30000],
    pw: [20, 38],
    co: [4.0, 9.0],
    requiresXC: true,
  }, // Multi-Cage Hyperscaler
];
const SPECIAL_CTEMPLATES = [
  {
    _p: 'special-night-compute',
    type: 'rack',
    qty: [8, 14],
    months: [12, 24],
    pm: [11000, 22000],
    flavor: '🌙 Night-Compute-Deal',
  },
  {
    _p: 'special-public-bundle',
    type: 'rack',
    qty: [12, 20],
    months: [24, 48],
    pm: [16000, 30000],
    gov: true,
    flavor: '🏛 Behörden-Bundle',
  },
  {
    _p: 'special-burst-xc',
    type: 'cage',
    qty: 1,
    months: [12, 24],
    pm: [18000, 30000],
    pw: [38, 65],
    co: [7.5, 13.5],
    requiresXC: true,
    flavor: '🚀 Burst-Interconnect',
  },
];

// ═══════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════
const INTRO_PREF_KEY = 'dc_mgr_pref_intro_auto';
const TEST_PREF_KEY = 'dc_mgr_pref_testing_mode';
const HINTS_PREF_KEY = 'dc_mgr_pref_beginner_hints';
const THEME_PREF_KEY = 'dc_mgr_pref_theme';
const INTRO_PLAY_ONCE_KEY = 'dc_mgr_intro_play_once';
function normTheme(v) {
  return v === 'dark' ? 'dark' : 'light';
}
function readThemePref() {
  try {
    const v = localStorage.getItem(THEME_PREF_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch (_) {}
  return 'dark';
}
function writeThemePref(v) {
  try {
    localStorage.setItem(THEME_PREF_KEY, normTheme(v));
  } catch (_) {}
}
function readIntroAutoPref() {
  try {
    const v = localStorage.getItem(INTRO_PREF_KEY);
    if (v === '0') return false;
    if (v === '1') return true;
  } catch (_) {}
  return true; // default: beim ersten Start zeigen
}
function writeIntroAutoPref(v) {
  try {
    localStorage.setItem(INTRO_PREF_KEY, v ? '1' : '0');
  } catch (_) {}
}
function readTestingModePref() {
  try {
    const v = localStorage.getItem(TEST_PREF_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch (_) {}
  return false;
}
function writeTestingModePref(v) {
  try {
    localStorage.setItem(TEST_PREF_KEY, v ? '1' : '0');
  } catch (_) {}
}
function readBeginnerHintsPref() {
  try {
    const v = localStorage.getItem(HINTS_PREF_KEY);
    if (v === '0') return false;
    if (v === '1') return true;
  } catch (_) {}
  return true;
}
function writeBeginnerHintsPref(v) {
  try {
    localStorage.setItem(HINTS_PREF_KEY, v ? '1' : '0');
  } catch (_) {}
}
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function demandQualityScore() {
  if (introModeActive()) return 0.35; // Intro bleibt stabil, aber nicht komplett "tot"
  const [up, uc, ux] = ufPct();
  const infra = clamp01(((up || 0) + (uc || 0) + (ux || 0)) / 300);

  const itAll = g.buildings.filter((b) => B[b.type].cat === 'it' && b.status !== 'destroyed');
  const itReady = itAll.filter((b) => isDistribOk(b));
  const itFreeReady = itReady.filter((b) => !b.contractId);
  const itBooked = itReady.filter((b) => !!b.contractId);
  // Kapazitäts-Score: belohnt hohe Auslastung UND noch etwas freie Kapazität (Puffer)
  // 100% belegt = 85% Score (kein Puffer), <50% belegt bei mind. 6 Racks = gut, 0 Racks = 0
  const capScore =
    itReady.length === 0
      ? 0
      : itBooked.length === 0
        ? clamp01(itReady.length / 10) // leere RZ: Score nach Größe
        : clamp01(
            (itBooked.length / Math.max(1, itReady.length)) * 0.85 + (itFreeReady.length > 0 ? 0.15 : 0),
          );

  const hasMmr = g.buildings.some(
    (b) => b.type === 'mmr' && b.status !== 'destroyed' && b.status !== 'broken',
  );
  const xcReady = itFreeReady.filter((b) => b.xcEnabled).length;
  const xcScore = hasMmr ? clamp01(xcReady / 10) : 0;

  const critCount = g.buildings.filter((b) => isCriticalFireWatchBld(b)).length;
  const missingFire = criticalFireWatchMissing(true).length;
  const fireScore = critCount > 0 ? clamp01(1 - missingFire / Math.max(1, critCount)) : 0.55;

  const nocReady = itReady.length ? itReady.filter((b) => !!nocForBld(b)).length : 0;
  const nocScore = itReady.length ? clamp01(nocReady / itReady.length) : 0.45;

  const satAvg = g.contracts.length
    ? g.contracts.reduce((s, c) => s + (c.satisfaction ?? 100), 0) / g.contracts.length
    : 72;
  const satScore = clamp01(satAvg / 100);

  const incidentCount = g.buildings.filter((b) => b.contractId && b.status && b.status !== 'ok').length;
  const reliabScore = clamp01(1 - incidentCount / Math.max(1, g.contracts.length * 2));

  return clamp01(
    infra * 0.26 +
      capScore * 0.2 +
      xcScore * 0.12 +
      fireScore * 0.12 +
      nocScore * 0.1 +
      satScore * 0.1 +
      reliabScore * 0.1,
  );
}
function demandScoreBreakdown() {
  if (introModeActive()) return [];
  const [up, uc, ux] = ufPct();
  const infra = clamp01(((up || 0) + (uc || 0) + (ux || 0)) / 300);
  const itAll = g.buildings.filter((b) => B[b.type].cat === 'it' && b.status !== 'destroyed');
  const itReady = itAll.filter((b) => isDistribOk(b));
  const itFreeReady = itReady.filter((b) => !b.contractId);
  const itBooked2 = itReady.filter((b) => !!b.contractId);
  const capScore =
    itReady.length === 0
      ? 0
      : itBooked2.length === 0
        ? clamp01(itReady.length / 10)
        : clamp01(
            (itBooked2.length / Math.max(1, itReady.length)) * 0.85 + (itFreeReady.length > 0 ? 0.15 : 0),
          );
  const hasMmr = g.buildings.some(
    (b) => b.type === 'mmr' && b.status !== 'destroyed' && b.status !== 'broken',
  );
  const xcReady = itFreeReady.filter((b) => b.xcEnabled).length;
  const xcScore = hasMmr ? clamp01(xcReady / 10) : 0;
  const critCount = g.buildings.filter((b) => isCriticalFireWatchBld(b)).length;
  const missingFire = criticalFireWatchMissing(true).length;
  const fireScore = critCount > 0 ? clamp01(1 - missingFire / Math.max(1, critCount)) : 0.55;
  const nocReady = itReady.length ? itReady.filter((b) => !!nocForBld(b)).length : 0;
  const nocScore = itReady.length ? clamp01(nocReady / itReady.length) : 0.45;
  const satAvg = g.contracts.length
    ? g.contracts.reduce((s, c) => s + (c.satisfaction ?? 100), 0) / g.contracts.length
    : 72;
  const satScore = clamp01(satAvg / 100);
  const incidentCount = g.buildings.filter((b) => b.contractId && b.status && b.status !== 'ok').length;
  const reliabScore = clamp01(1 - incidentCount / Math.max(1, g.contracts.length * 2));
  const fmt = (v) => Math.round(v * 100) + '%';
  const icon = (v) => (v >= 0.6 ? '✅' : v >= 0.4 ? '⚠' : '❌');
  const auslastung = itReady.length ? Math.round((itBooked2.length / itReady.length) * 100) : 0;
  return [
    { label: 'Infrastruktur', val: infra, hint: 'Strom- & Kühlversorgung der IT-Flächen' },
    {
      label: `Auslastung ${auslastung}%`,
      val: capScore,
      hint: `${itBooked2.length}/${itReady.length} IT-Flächen vermietet — hohe Auslastung = guter Score`,
    },
    { label: 'Feuerschutz', val: fireScore, hint: 'Sprinklerabdeckung kritischer Gebäude' },
    { label: 'NOC-Abdeckung', val: nocScore, hint: 'IT-Gebäude unter NOC-Überwachung' },
    { label: 'Zufriedenheit', val: satScore, hint: 'Ø Kundenzufriedenheit aktiver Verträge' },
    { label: 'Zuverlässigkeit', val: reliabScore, hint: 'Aktive Verträge ohne Ausfall' },
    { label: 'XC-Netz', val: xcScore, hint: 'Freie Cross-Connect-Ports (braucht MMR)' },
  ].map((f) => ({ ...f, icon: icon(f.val), pct: fmt(f.val) }));
}
function areaStageInfo() {
  let idx = -1;
  for (let i = 0; i < EXPAND_TIERS.length; i++) {
    const t = EXPAND_TIERS[i];
    if (g.unlockedW >= t.w && g.unlockedH >= t.h) idx = i;
  }
  const level = idx + 2;
  const total = EXPAND_TIERS.length + 1;
  const label = idx >= 0 ? EXPAND_TIERS[idx].label : 'Basis-Ausbau';
  return { idx, level, total, label };
}
function rzScoreInfo(areaLevel = 1, areaTotal = 13) {
  const score = Math.round(demandQualityScore() * 100);
  let tier = 'D';
  let label = 'Instabil';
  let col = '#a83a2a';
  if (score >= 85) {
    tier = 'S';
    label = 'Exzellent';
    col = '#1a7f37';
  } else if (score >= 70) {
    tier = 'A';
    label = 'Sehr gut';
    col = '#0a66c2';
  } else if (score >= 55) {
    tier = 'B';
    label = 'Stabil';
    col = '#1f6aa5';
  } else if (score >= 40) {
    tier = 'C';
    label = 'Aufbau';
    col = '#9a6700';
  } else if (score >= 25) {
    tier = 'D';
    label = 'Fragil';
    col = '#b54708';
  }
  // Nichtlinear: frühe Progression langsamer, hohe Levels erst bei sehr gutem Betrieb.
  let rzLevel = 1;
  if (score >= 30) rzLevel = 2;
  if (score >= 38) rzLevel = 3;
  if (score >= 46) rzLevel = 4;
  if (score >= 54) rzLevel = 5;
  if (score >= 62) rzLevel = 6;
  if (score >= 70) rzLevel = 7;
  if (score >= 78) rzLevel = 8;
  if (score >= 85) rzLevel = 9;
  if (score >= 92) rzLevel = 10;
  const areaNorm = Math.max(0, Math.min(1, areaLevel / Math.max(1, areaTotal)));
  const overallLevel = Math.max(1, Math.min(10, Math.round(rzLevel * 0.75 + areaNorm * 10 * 0.25)));
  const offerCap = demandOfferCap();
  const offerSec = (effectiveOfferInterval() / 1000).toFixed(0);
  return { score, tier, label, col, rzLevel, overallLevel, offerCap, offerSec };
}
function demandOfferCap() {
  if (introModeActive()) return 2;
  const s = demandQualityScore();
  if (s >= 0.72) return 3;
  if (s >= 0.38) return 2;
  return 2;
}
function effectiveOfferInterval() {
  const base = difficultyCfg().offerInterval;
  const s = demandQualityScore();
  // schwache Qualität -> langsamer; starke Qualität -> deutlich öfter Anfragen
  const demandMult = 1.35 - 0.73 * s; // 1.35 … 0.62
  const testMult = g.testingMode ? 0.55 : 1;
  return Math.max(5000, Math.round(base * demandMult * testMult));
}

let g = {
  money: 2000000,
  dcName: 'DC-01',
  month: 1,
  year: 2025,
  floor: {}, // "x,y" → true
  floorTone: {}, // "x,y" → neutral|blue|green|red
  pWire: {}, // "x,y" → true
  cWire: {}, // "x,y" → true
  bWall: {}, // "x,y" → true
  bDuct: {}, // "x,y" → Brandwand-Durchführung
  buildings: [],
  bCell: {}, // “x,y” → buildingId
  pReach: new Set(),
  pReachGrid: new Set(), // Grid-Reichweite (nur Trafo-Netz) fuer USV-Lade-/Anschlussstatus
  cReach: new Set(),
  pExt: new Set(), // Strom inkl. Übergang über angrenzende IT/Netz (SimCity-„Nachbar”)
  cExt: new Set(), // Kühlung analog
  contracts: [],
  offers: [],
  tool: null,
  sprinkPlaceLv: 0,
  overlay: null,
  dragOn: false,
  dragSX: 0,
  dragSY: 0,
  hx: -1,
  hy: -1,
  paused: false,
  speedLbl: 'Normal',
  tickMs: 30000,
  lastTick: 0,
  idCtr: 1,
  goalDone: {}, // id → einmal erfüllt
  midGoalDone: {}, // id → mittlere Ziele abgeschlossen
  guideDone: {}, // id → gefuehrter Start Schritt abgeschlossen
  campaignDone: {}, // id → Midgame-Kampagne abgeschlossen
  stats: { contractsEver: 0, ufGoodStreak: 0 },
  reliabilityStreak: 0,
  lastReliabilityBonusMonth: 0,
  powerEventMult: 1, // Strompreis-Multiplikator (random events)
  powerEventMonths: 0, // wie viele Monate noch aktiv
  heatWaveMonths: 0, // laufende Hitzewelle in Monaten
  heatWaveSeverity: 0, // 0..1 als Aufschlag auf Energiekosten
  powerTariff: 'balanced',
  gridOutageMs: 0, // Restdauer Netzausfall (Realtime-ms)
  generatorSyncMs: 0, // bis NEA nach Netzausfall Last uebernimmt
  powerOutageDamageAccMs: 0, // Tick-Akkumulator fuer Unterversorgungsfolgen im Ausfall
  gridStressMs: 0, // Trafo-Unterdeckung sammelt sich -> Brownout
  difficulty: 'standard',
  macroEventCooldown: 0, // Monate bis naechstes Makro-Event moeglich
  incidentGlobalCooldownMo: 0, // Monate bis zum nächsten zufälligen Störereignis
  incidentTypeCooldownMo: { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 }, // je Ereignistyp
  lastIncidentTypeMonthAbs: { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 }, // zuletzt je Ereignistyp
  eventHistory: [], // letzte Event-Checks/Events für Debug & Dump
  wireStyle: 'plates', // legacy field, Stil ist fest auf "plates"
  uiTheme: readThemePref(), // light | dark
  introAuto: readIntroAutoPref(), // Intro beim App-Start automatisch zeigen
  testingMode: readTestingModePref(), // testfreundlicher Modus: weniger Events, schnellere Angebote
  debugShowBlocker: false, // Debug-Hinweis: zentraler Blocker-Chip + Next-Step Text
  debugShowTechIntent: false, // Debug-Overlay: NOC-Techniker Aufträge/Ziele auf der Karte
  view25d: true, // 2.5D-Optik (rein visuell) an/aus
  beginnerHints: readBeginnerHintsPref(), // reduzierte, klare Next-Step-Hinweise
  introMode: false, // geführter Intro-Spielen-Modus
  introStep: 0,
  introStepShown: -1,
  introFinishAt: 0, // Epoch-ms; >0 => Intro-Finale-Countdown läuft
  introRequireNewGame: false, // Abschluss-Dialog darf nicht geschlossen werden
  introSpendPwire: 0,
  introSpendCwire: 0,
  introSpendCoolBuild: 0,
  kidsNoCyber: true,
  kidsNoMaintFailures: true,
  kidsFunMoments: true,
  kidsMilestonesDone: {},
  bankLoans: 0, // Anzahl offener Kreditpakete (max 1, je 50k -> 52.5k Rueckzahlung)
  lastReport: null, // letzter Monatsabschluss für Report-Panel
  lastOfferSpawnAt: 0,
  focusContractId: null,
  focusContractUntil: 0,
  msgLog: [], // Chronik aller Notifications (unten anklickbar)
  incidents: [], // Narrative Kundenmeldungen [{month, name, text, type}] max 8
  // ── Live-Effekte ──
  particles: [], // [{x,y,vx,vy,life,maxLife,col,size,text,type}]
  tech: [], // Array von Techniker-Sprites (skaliert mit Fläche)
  fireCrew: [], // temporäre Feuerwehr bei Großbrand
  fireBrigadeCooldown: 0, // ms bis nächster automatischer Feuerwehr-Großeinsatz
  fireCrewNoFireMs: 0,
  fireCrewEndNotified: false,
  fireWatchLastWarnMonth: 0,
  cyberRaids: [], // aktive Cyber-Raids auf MMR
  banner: null, // {text,life,maxLife,col} — Canvas-Event-Banner
  events: [], // aktive Ereignisse [{type,bldId,timer,maxTimer}]
  eventCooldown: 0, // Frames bis nächstes Event möglich
  gameHour: 9, // 0-23 Spieluhr für Tag/Nacht
  showMiniMap: false, // Minimap deaktiviert
  perfOverlay: false, // Performance-Debug-Overlay (F7)
  measureMode: false, // detaillierte Frame-Messung (F10)
  unlockedW: 20, // freigeschaltete Breite (Startwert, Erweiterung per expandArea)
  unlockedH: 16, // freigeschaltete Höhe
};

// ═══════════════════════════════════════════════════════
//  BFS — Connectivity
// ═══════════════════════════════════════════════════════
function neighborKeys(k) {
  const ci = k.indexOf(','),
    x = +k.slice(0, ci),
    y = +k.slice(ci + 1);
  const out = [];
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const nx = x + dx,
      ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < GW && ny < GH) out.push(`${nx},${ny}`);
  }
  return out;
}

/** Wie SimCity: Ist ein IT/Netz-Gebäude ans „Leitungsnetz“ angebunden, zählen alle seine Kacheln als versorgt; Nachbargebäude können ohne eigene Trasse auf jeder Kachel mit anbinden. */
function extendThroughEquipment(baseReach, buildingsList) {
  const list = buildingsList || g.buildings;
  const P = new Set(baseReach);
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of list) {
      const d = B[b.type];
      if (d.cat !== 'it' && d.cat !== 'network') continue;
      const cells = [];
      for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) cells.push(`${b.x + dx},${b.y + dy}`);
      let touches = false;
      for (const k of cells) {
        if (P.has(k)) {
          touches = true;
          break;
        }
        for (const nk of neighborKeys(k)) {
          if (P.has(nk)) {
            touches = true;
            break;
          }
        }
        if (touches) break;
      }
      if (!touches) continue;
      for (const k of cells) {
        if (!P.has(k)) {
          P.add(k);
          changed = true;
        }
      }
    }
  }
  return P;
}

function isGridOutageActive() {
  return (g.gridOutageMs || 0) > 0;
}
function generatorFuel(b) {
  return Math.max(0, Math.min(1, b?.fuel ?? 1));
}
function currentPowerMode() {
  if (!isGridOutageActive()) return 'grid';
  return (g.generatorSyncMs || 0) > 0 ? 'ups-bridge' : 'nea-online';
}
function activePowerKwForBuilding(bld, mode) {
  const d = B[bld.type];
  if (!d) return 0;
  if (mode === 'grid') return bld.type === 'utility' ? d.powerGen || 0 : 0;
  if (mode === 'nea-online') return bld.type === 'generator' && generatorFuel(bld) > 0 ? d.powerGen || 0 : 0;
  if (mode === 'ups-bridge') {
    if (g._upsBridgeFailed) return 0;
    if (!d.bridgeKW) return 0;
    // USV-Leistung gibt es nur, wenn die Anlage vorher am Trafo-Netz hing
    // und damit geladen/angeschlossen war.
    return isBuildingPoweredByReach(bld, g.pReachGrid) ? d.bridgeKW : 0;
  }
  return 0;
}
function isActivePowerSourceBuilding(bld, mode) {
  if (bld.status === 'destroyed' || bld.status === 'fire' || bld.status === 'broken') return false;
  return activePowerKwForBuilding(bld, mode) > 0;
}
function isBuildingPoweredByReach(bld, reach) {
  const d = B[bld.type];
  if (!d || !reach) return false;
  for (let dy = 0; dy < d.h; dy++) {
    for (let dx = 0; dx < d.w; dx++) {
      if (reach.has(`${bld.x + dx},${bld.y + dy}`)) return true;
    }
  }
  return false;
}
function isCoolingUnitActiveWithPower(bld, pExt) {
  const d = B[bld.type];
  if (!d || !d.cooling) return false;
  if (bld.status === 'destroyed' || bld.status === 'fire' || bld.status === 'broken') return false;
  return isBuildingPoweredByReach(bld, pExt || g.pExt);
}

function recompute() {
  const pMode = currentPowerMode();
  const pSrc = new Set(),
    pSrcGrid = new Set(),
    cSrc = new Set();
  for (const bld of g.buildings) {
    if (bld.status === 'destroyed' || bld.status === 'fire' || bld.status === 'broken') continue;
    const d = B[bld.type];
    for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) {
        const k = `${bld.x + dx},${bld.y + dy}`;
        if (isActivePowerSourceBuilding(bld, pMode)) pSrc.add(k);
        if (isActivePowerSourceBuilding(bld, 'grid')) pSrcGrid.add(k);
      }
  }
  g.pReach = bfs(pSrc, g.pWire);
  g.pReachGrid = pMode === 'grid' ? g.pReach : bfs(pSrcGrid, g.pWire);
  g.pExt = extendThroughEquipment(g.pReach);
  for (const bld of g.buildings) {
    if (!isCoolingUnitActiveWithPower(bld, g.pExt)) continue;
    const d = B[bld.type];
    for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) {
        cSrc.add(`${bld.x + dx},${bld.y + dy}`);
      }
  }
  g.cReach = bfs(cSrc, g.cWire);
  g.cExt = extendThroughEquipment(g.cReach);
  recomputeFireCompartments();
  invalidateUpsCache();
  invalidateNocForBldCache();
  invalidatePowerCoolCache();
  invalidateNocColorCache();
  _netDirty = false;
  invalidateScene();
}

function recomputeFireCompartments() {
  // 1) Bauinseln: zusammenhaengende Doppelbodenflaechen (ohne Brandwand-Betrachtung).
  const islands = {};
  let islandId = 0;
  for (const k of Object.keys(g.floor)) {
    if (islands[k]) continue;
    islandId++;
    const q = [k];
    islands[k] = islandId;
    for (let i = 0; i < q.length; i++) {
      const cur = q[i];
      for (const nk of neighborKeys(cur)) {
        if (!g.floor[nk] || islands[nk]) continue;
        islands[nk] = islandId;
        q.push(nk);
      }
    }
  }

  // Markiere Inseln, in denen ueberhaupt Brandwaende vorkommen.
  const islandHasWall = {};
  for (const k of Object.keys(g.bWall)) {
    if (!g.bWall[k]) continue;
    const iid = islands[k];
    if (iid) islandHasWall[iid] = true;
  }

  // 2) Brandabschnitte: getrennt durch Brandwaende.
  const comps = {};
  let compId = 0;
  for (const k of Object.keys(g.floor)) {
    if (g.bWall[k] || comps[k]) continue;
    compId++;
    const q = [k];
    comps[k] = compId;
    for (let i = 0; i < q.length; i++) {
      const cur = q[i];
      for (const nk of neighborKeys(cur)) {
        if (!g.floor[nk] || g.bWall[nk] || comps[nk]) continue;
        comps[nk] = compId;
        q.push(nk);
      }
    }
  }
  g.fireComp = comps;
  g.floorIsland = islands;
  g.islandHasWall = islandHasWall;
  for (const bld of g.buildings) {
    const d = B[bld.type];
    const votesComp = {},
      votesIsland = {};
    let bestComp = null,
      bestCompN = 0;
    let bestIsland = null,
      bestIslandN = 0;
    for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) {
        const k = `${bld.x + dx},${bld.y + dy}`;
        const cid = comps[k],
          iid = islands[k];
        if (cid) {
          const n = (votesComp[cid] || 0) + 1;
          votesComp[cid] = n;
          if (n > bestCompN) {
            bestCompN = n;
            bestComp = cid;
          }
        }
        if (iid) {
          const n = (votesIsland[iid] || 0) + 1;
          votesIsland[iid] = n;
          if (n > bestIslandN) {
            bestIslandN = n;
            bestIsland = iid;
          }
        }
      }
    bld._fireComp = bestComp;
    bld._islandComp = bestIsland;
    bld._fireIsReal = !!(bestIsland && islandHasWall[bestIsland]);
  }
}

function bfs(sources, wireMap) {
  // Sources are always reachable; expand through floor+wire neighbours
  const vis = new Set(sources);
  const q = [...sources];
  let qi = 0;
  while (qi < q.length) {
    const key = q[qi++];
    const ci = key.indexOf(',');
    const x = +key.slice(0, ci),
      y = +key.slice(ci + 1);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const nk = `${nx},${ny}`;
      if (!vis.has(nk) && g.floor[nk] && wireMap[nk]) {
        vis.add(nk);
        q.push(nk);
      }
    }
  }
  return vis;
}

// Power/Cool-Cache: einmal nach recompute() befüllt, O(1) je Aufruf
let _powerCoolCache = null;
function invalidatePowerCoolCache() {
  _powerCoolCache = null;
}
function _buildPowerCoolCache() {
  _powerCoolCache = new Map();
  for (const b of g.buildings) {
    const d = B[b.type];
    if (d.cat !== 'it' && d.cat !== 'network') {
      _powerCoolCache.set(b.id, { p: d.powerDraw ? isBuildingPoweredByReach(b, g.pExt) : true, c: true });
      continue;
    }
    let p = true,
      c = true;
    done: for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) {
        const k = `${b.x + dx},${b.y + dy}`;
        if (p && !g.pExt.has(k)) p = false;
        if (c && !g.cExt.has(k)) c = false;
        if (!p && !c) break done;
      }
    _powerCoolCache.set(b.id, { p, c });
  }
}
function isPowered(bld) {
  if (!_powerCoolCache) _buildPowerCoolCache();
  return (_powerCoolCache.get(bld.id) ?? { p: true }).p;
}
function isCooled(bld) {
  if (!_powerCoolCache) _buildPowerCoolCache();
  return (_powerCoolCache.get(bld.id) ?? { c: true }).c;
}
function supplyBlockedByBrandwall(bld, kind) {
  const d = B[bld.type];
  if (d.cat !== 'it' && d.cat !== 'network') return false;
  const reach = kind === 'power' ? g.pExt : g.cExt;
  for (let dy = 0; dy < d.h; dy++) {
    for (let dx = 0; dx < d.w; dx++) {
      const x = bld.x + dx,
        y = bld.y + dy;
      const k = `${x},${y}`;
      if (reach.has(k)) continue;
      for (const [ox, oy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nx = x + ox,
          ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const nk = `${nx},${ny}`;
        if (!reach.has(nk)) continue;
        // Versorgung liegt direkt nebenan, aber Brandwand ohne Durchführung trennt.
        if ((g.bWall[k] || g.bWall[nk]) && !(g.bDuct[k] || g.bDuct[nk])) return true;
      }
    }
  }
  return false;
}
function coolingAirflowTierAt(tx, ty) {
  let min = 99;
  for (const b of g.buildings) {
    if (!isCoolingUnitActiveWithPower(b, g.pExt)) continue;
    const bd = B[b.type];
    const cx = b.x + bd.w / 2,
      cy = b.y + bd.h / 2;
    const dist = Math.max(Math.abs(cx - (tx + 0.5)), Math.abs(cy - (ty + 0.5)));
    if (dist < min) min = dist;
  }
  return min <= COOL_AIRFLOW_NEAR_DIST ? 2 : 1;
}
function hasHighAirflowBonus(bld) {
  const d = B[bld.type];
  if (d.cat !== 'it' && d.cat !== 'network') return false;
  for (let dy = 0; dy < d.h; dy++) {
    for (let dx = 0; dx < d.w; dx++) {
      if (coolingAirflowTierAt(bld.x + dx, bld.y + dy) >= 2) return true;
    }
  }
  return false;
}
/** Cross-Connect: Rack/Cage braucht aktiven XC-Port und MMR in Reichweite. */
function isDistribOk(bld) {
  const d = B[bld.type];
  if (d.cat !== 'it' && d.cat !== 'network') return true;
  if (bld.type === 'mmr') return isPowered(bld); // MMR braucht kein Kühlung
  return isPowered(bld) && isCooled(bld);
}

// ═══════════════════════════════════════════════════════
//  RESOURCES
// ═══════════════════════════════════════════════════════
function pCap(modeOverride) {
  const mode = modeOverride || currentPowerMode();
  return g.buildings.reduce((s, b) => {
    if (b.status === 'destroyed' || b.status === 'fire' || b.status === 'broken') return s;
    return s + activePowerKwForBuilding(b, mode);
  }, 0);
}
function upsBridgeSnapshot() {
  const cap = Math.max(0, pCap('ups-bridge'));
  const load = Math.max(0, pUsed());
  return {
    cap,
    load,
    covered: cap > 0 && cap >= load - 0.01,
    deficit: Math.max(0, load - cap),
  };
}
function bldPosText(bld) {
  return `(Z:${bld.y} S:${bld.x})`;
}
function bldRefText(bld) {
  const d = B[bld.type];
  return `${d ? d.name : bld.type} ${bldPosText(bld)}`;
}

/** Vertrag: Private Cage kann kundenspezifische kW/T haben (contractPower / contractCool am Gebäude). */
function effPowerDraw(b) {
  if (reserved(b)) return taskPower();
  const d = B[b.type];
  if (!b.contractId) return 0;
  if (d.cat !== 'it' && d.cat !== 'network') return 0;
  if (b.type === 'cage' && b.contractPower != null) return b.contractPower;
  return d.powerDraw || 0;
}
function effCoolingDraw(b) {
  if (reserved(b)) return taskCooling();
  const d = B[b.type];
  if (!b.contractId) return 0;
  if (d.cat !== 'it' && d.cat !== 'network') return 0;
  if (b.type === 'cage' && b.contractCool != null) return b.contractCool;
  return d.coolingDraw || 0;
}
function itPowerLoad() {
  return g.buildings.reduce((s, b) => {
    if (b.status === 'destroyed' || b.status === 'fire') return s;
    return s + effPowerDraw(b);
  }, 0);
}

function pUsed() {
  return g.buildings.reduce((s, b) => {
    if (b.status === 'destroyed' || b.status === 'fire') return s;
    const d = B[b.type];
    if (d.cat === 'it' || d.cat === 'network') return s + effPowerDraw(b);
    return s + (d.powerDraw || 0);
  }, 0);
}
function cCap() {
  return g.buildings.reduce((s, b) => {
    if (!isCoolingUnitActiveWithPower(b, g.pExt)) return s;
    return s + (B[b.type].cooling || 0);
  }, 0);
}
function cUsed() {
  return g.buildings.reduce((s, b) => {
    if (b.status === 'destroyed' || b.status === 'fire') return s;
    const d = B[b.type];
    if (d.cat === 'it' || d.cat === 'network') return s + effCoolingDraw(b);
    return s + (d.coolingDraw || 0);
  }, 0);
}
function mRev() {
  const contracts = g.contracts.reduce((s, c) => s + c.perMonth, 0);
  const peering =
    g.buildings.filter((b) => b.type === 'mmr' && b.status !== 'destroyed' && b.status !== 'broken').length *
    1000;
  return contracts + peering;
}
function bankRepayPerLoan() {
  return Math.round(BANK_LOAN_AMOUNT * (1 + BANK_LOAN_INTEREST));
}
function bankDebtTotal() {
  return (g.bankLoans || 0) * bankRepayPerLoan();
}
function energyTierMult(load, cap) {
  if (cap <= 0) return 1;
  const u = load / cap;
  if (u <= 0.7) return 1;
  if (u <= 0.85) return 1 + ((u - 0.7) / 0.15) * 0.2; // bis 1.20
  if (u <= 1.0) return 1.2 + ((u - 0.85) / 0.15) * 0.3; // bis 1.50
  return Math.min(2.1, 1.5 + (u - 1.0) * 0.8);
}
function heatWaveEnergyMult() {
  if ((g.heatWaveMonths || 0) <= 0) return 1;
  const pue = pueVal() || 1.25;
  const severity = Math.max(0, g.heatWaveSeverity || 0);
  const pueStress = Math.max(0, Math.min(1, (pue - 1.15) / 0.6));
  return 1 + severity * (0.55 + pueStress * 0.45);
}
function monthlyBaseUpkeepForBuilding(b) {
  if (!b || b.status === 'destroyed' || b.status === 'fire') return 0;
  switch (b.type) {
    case 'rack':
      return 55;
    case 'cage':
      return 380;
    case 'utility':
      return 120;
    case 'generator':
      return 240;
    case 'ups':
      return 90;
    case 'upsfly':
      return 70;
    case 'crac':
      return 180;
    case 'wcrac':
      return 320;
    case 'ctower':
      return 540;
    case 'mmr':
      return 140;
    case 'noc':
      return 140;
    case 'sales_office':
      return 3200;
    case 'sprinkler':
      return 60;
    default: {
      const d = B[b.type];
      return d ? Math.round(d.cost * 0.0035) : 0;
    }
  }
}
function mExpBreakdown(extraPower = 0) {
  const t = tariffCfg();
  const load = pUsed() + extraPower;
  const coolLoad = cUsed();
  const tierMult = energyTierMult(load, pCap());
  const heatMult = heatWaveEnergyMult();
  // PUE-Aufschlag: jeder 0.1 PUE über 2.0 kostet +2% Energiekosten (max +50%)
  // Schlechtes Kühldesign/Overhead wird damit direkt spürbar in der Monatsrechnung.
  const pue = pueVal();
  const pueSurchargeMult = pue != null && pue > 2.0 ? Math.min(1.5, 1 + (pue - 2.0) * 0.2) : 1.0;
  const powerCost =
    campusPowerRate() *
    load *
    85 *
    (g.powerEventMult || 1) *
    t.energyMult *
    tierMult *
    heatMult *
    pueSurchargeMult;
  const coolingCost =
    campusCoolRate() * coolLoad * 120 * (g.powerEventMult || 1) * t.energyMult * heatMult * pueSurchargeMult;
  const upkeep = g.buildings.reduce((s, b) => s + monthlyBaseUpkeepForBuilding(b), 0);
  const gameMonth = (g.year - 2025) * 12 + g.month;
  const utilityGrace = gameMonth <= 6 ? 0.5 : 1.0; // Erste 6 Monate: 50% Rabatt auf Netzgebühr (Einstiegshilfe)
  const utilityFee =
    g.buildings.filter((b) => b.type === 'utility' && b.status !== 'destroyed' && b.status !== 'fire')
      .length *
    1200 *
    t.utilityFeeMult *
    utilityGrace;
  const xcOpex = g.buildings
    .filter((b) => b.xcEnabled && b.contractId)
    .reduce((s, b) => s + (b.type === 'cage' ? 450 : 180), 0);
  return {
    energy: Math.round(powerCost),
    cooling: Math.round(coolingCost),
    upkeep: Math.round(upkeep),
    utility: Math.round(utilityFee),
    xc: Math.round(xcOpex),
    total: Math.round(powerCost + coolingCost + upkeep + utilityFee + xcOpex),
    tierMult,
    heatMult,
    pueSurchargeMult,
  };
}
function mExp() {
  return mExpBreakdown().total;
}
function monthlyOpsStats() {
  const alive = g.buildings.filter((b) => b.status !== 'destroyed');
  const racks = alive.filter((b) => b.type === 'rack');
  const cages = alive.filter((b) => b.type === 'cage');
  const rackBooked = racks.filter((b) => !!b.contractId).length;
  const cageBooked = cages.filter((b) => !!b.contractId).length;
  return {
    racksTotal: racks.length,
    racksBooked: rackBooked,
    racksFree: Math.max(0, racks.length - rackBooked),
    cagesTotal: cages.length,
    cagesBooked: cageBooked,
    cagesFree: Math.max(0, cages.length - cageBooked),
    contracts: g.contracts.length,
  };
}
function freeCapacityCountForOfferType(type, requiresXC = false) {
  return freeIT(type, requiresXC).length;
}
function normalizeCustomerName(name, opts = {}) {
  const allowGrowthSuffix = !!opts.allowGrowthSuffix;
  let raw = String(name || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(?:\s+Ausbau)+$/gi, '')
    .trim();
  if (!raw) raw = 'Bestandskunde';
  return allowGrowthSuffix ? `${raw} Ausbau` : raw;
}
function runwayMonths(profit) {
  if (profit >= 0) return Infinity;
  if (g.money <= 0) return 0;
  return g.money / Math.abs(profit);
}
function pueVal() {
  const it = itPowerLoad();
  if (it < 0.1) return null;
  const base = pUsed() / it;
  if ((g.heatWaveMonths || 0) <= 0) return base;
  return Math.max(1.01, base + (g.heatWaveSeverity || 0) * 0.12);
}
function ufPct() {
  const it = g.buildings.filter((b) => B[b.type].cat === 'it' || B[b.type].cat === 'network');
  if (!it.length) return [100, 100, 100];
  return [
    Math.round((100 * it.filter((b) => isPowered(b)).length) / it.length),
    Math.round((100 * it.filter((b) => isCooled(b)).length) / it.length),
    Math.round((100 * it.filter((b) => isDistribOk(b)).length) / it.length),
  ];
}
/** Prüft ob Rack/Cage im Radius eines aktiven MMR liegt (für XC-Port). */
function mmrInRange(bld) {
  const d = B[bld.type];
  const cx = bld.x + d.w / 2,
    cy = bld.y + d.h / 2;
  return g.buildings.some((b) => {
    if (b.type !== 'mmr') return false;
    if (!healthy(b) || !isPowered(b)) return false;
    const r = B.mmr.connectivityRadius;
    return Math.abs(b.x + B.mmr.w / 2 - cx) <= r && Math.abs(b.y + B.mmr.h / 2 - cy) <= r;
  });
}
function isBldInRangeOfMmr(mmr, bld) {
  if (!mmr || mmr.type !== 'mmr' || !bld) return false;
  const d = B[bld.type];
  if (!d) return false;
  const cx = bld.x + d.w / 2,
    cy = bld.y + d.h / 2;
  const r = B.mmr.connectivityRadius;
  return Math.abs(mmr.x + B.mmr.w / 2 - cx) <= r && Math.abs(mmr.y + B.mmr.h / 2 - cy) <= r;
}
function xcCost(bld) {
  return bld.type === 'cage' ? 5000 : 1500;
}
function xcDeactivate(bldId) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld) return;
  if (!bld.xcEnabled) {
    notify('Kein aktiver XC-Port', 'bad');
    return;
  }
  // Vertrag prüfen — requiresXC-Verträge brauchen XC
  if (bld.contractId) {
    const c = g.contracts.find((x) => x.id === bld.contractId);
    if (c && c.requiresXC) {
      notify('⚠ Aktiver XC-Vertrag — erst Vertrag kündigen lassen', 'bad');
      return;
    }
  }
  bld.xcEnabled = false;
  notify('🔌 XC-Port getrennt', 'good');
  updateUI();
  document.getElementById('modal-bg').classList.remove('open');
}
function xcActivate(bldId) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld) return;
  if (introModeActive()) {
    const step = introCurrentStep();
    if (step?.id !== 'i_xc') {
      notify(
        `🎓 Intro: XC kommt später — erst Schritt „${step?.label || 'aktueller Schritt'}“ erledigen.`,
        'bad',
      );
      return;
    }
    const activeXc = g.buildings.filter((x) => x.xcEnabled).length;
    if (activeXc >= INTRO_MAX_XC_PORTS) {
      notify(`🎓 Intro: Maximal ${INTRO_MAX_XC_PORTS} XC-Port im Intro.`, 'bad');
      return;
    }
  }
  const cost = xcCost(bld);
  if (g.money < cost) {
    notify('Nicht genug Kapital für XC-Port', 'bad');
    return;
  }
  if (!mmrInRange(bld)) {
    notify('Kein MMR in Reichweite', 'bad');
    return;
  }
  g.money -= cost;
  bld.xcEnabled = true;
  spawnMoneyPop((bld.x + 0.5) * TILE, (bld.y + 0.5) * TILE, `-${fm(cost)}`, '#ce93d8');
  notify(`🔌 XC-Port aktiviert — Premium-Verträge verfügbar`, 'good');
  sfxEventGood();
  // Erst das aktuelle Kontext-Modal schließen, dann UI/Intro fortschreiben.
  // Sonst kann der neue Intro-Schritt (z.B. NOC-Hinweis) direkt wieder zugemacht werden.
  closeModal();
  updateUI();
}
function isXCMassEligible(bld) {
  if (!bld) return false;
  if (bld.type !== 'rack' && bld.type !== 'cage') return false;
  if (bld.status === 'destroyed' || bld.status === 'fire' || bld.status === 'broken') return false;
  if (bld.xcEnabled) return false;
  if (!mmrInRange(bld)) return false;
  return true;
}
function xcMassCandidatesForPlan(plan) {
  const ids = new Set();
  for (const p of plan) {
    const bid = g.bCell[`${p.x},${p.y}`];
    if (bid !== undefined) ids.add(bid);
  }
  return [...ids].map((id) => g.buildings.find((b) => b.id === id)).filter(isXCMassEligible);
}
function fm(v) {
  return (v < 0 ? '-' : '') + '$' + Math.abs(Math.round(v)).toLocaleString(numLocale());
}
function notifyInsufficientFunds(required, context = '') {
  const need = Math.max(0, Math.round(required || 0));
  const have = Math.max(0, Math.round(g.money || 0));
  const miss = Math.max(0, need - have);
  notify(
    `Zu wenig Kapital${context ? ` für ${context}` : ''} · Fehlt ${fm(miss)} (Benötigt ${fm(need)} / Verfügbar ${fm(have)})`,
    'bad',
  );
}
function fDate() {
  return `Monat ${(g.year - 2025) * 12 + g.month}`;
}

/** Entspannte Einmal-Ziele — Prämie aufs Konto, kein Straf-System. */
const GOALS = [
  {
    id: 'floor',
    label: 'Mind. 16 Doppelboden-Kacheln',
    reward: 3500,
    test: () => Object.keys(g.floor).length >= 16,
  },
  {
    id: 'trace',
    label: '40 Trassen-Teile (⚡/❄)',
    reward: 4500,
    test: () => Object.keys(g.pWire).length + Object.keys(g.cWire).length >= 40,
  },
  {
    id: 'deal',
    label: 'Ersten Kundenvertrag abschließen',
    reward: 6000,
    test: () => (g.stats.contractsEver || 0) >= 1,
  },
  { id: 'rent', label: 'Mind. 15.000 $ Miete pro Monat', reward: 5500, test: () => mRev() >= 15000 },
  {
    id: 'cage',
    label: 'Einen Private Cage vermieten',
    reward: 9000,
    test: () => g.buildings.some((b) => b.type === 'cage' && b.contractId),
  },
  {
    id: 'ix',
    label: 'Meet-Me-Room bauen & XC-Port aktivieren',
    reward: 5000,
    test: () => g.buildings.some((b) => b.type === 'mmr') && g.buildings.some((b) => b.xcEnabled),
  },
  {
    id: 'uf',
    label: 'UF: 90 % Strom & Kühlung (mind. 2 IT)',
    reward: 7500,
    test: () => {
      const it = g.buildings.filter((b) => B[b.type].cat === 'it' || B[b.type].cat === 'network');
      if (it.length < 2) return false;
      const [up, uc] = ufPct();
      return up >= 90 && uc >= 90;
    },
  },
];

/** Mittlere Ziele: Aufbauphase Richtung stabiles Midgame. */
const MID_GOALS = [
  { id: 'mg_rev40', label: 'Monatsumsatz >= $40.000', reward: 14000, test: () => mRev() >= 40000 },
  {
    id: 'mg_profit15',
    label: 'Monatsgewinn >= $15.000',
    reward: 15000,
    test: () => mRev() - mExp() >= 15000,
  },
  {
    id: 'mg_itmix',
    label: 'Mind. 20 aktive IT-Flächen (Rack/Cage)',
    reward: 18000,
    test: () => {
      const active = g.buildings.filter((b) => B[b.type].cat === 'it' && b.contractId);
      let units = 0;
      for (const b of active) units += b.type === 'cage' ? 12 : 1; // Cage zählt als größere Mietfläche
      return units >= 20;
    },
  },
  {
    id: 'mg_quality',
    label: '6 Monate in Folge UF >= 95/95',
    reward: 16000,
    test: () => (g.stats.ufGoodStreak || 0) >= 6,
  },
  {
    id: 'mg_sla',
    label: 'SLA-Stabilität: 6 Monate ohne Verstoß',
    reward: 17000,
    test: () => g.reliabilityStreak >= 6,
  },
  {
    id: 'mg_xc3',
    label: 'Mind. 3 aktive XC-Verträge',
    reward: 19000,
    test: () => g.contracts.filter((c) => c.requiresXC).length >= 3,
  },
];

const START_GUIDE = [
  {
    id: 'g_floor',
    label: 'Doppelboden legen (mind. 12 Kacheln)',
    reward: 1500,
    tool: 'floor',
    test: () => Object.keys(g.floor).length >= 12,
  },
  {
    id: 'g_power',
    label: 'Trafo bauen (NEA/USV nur als Absicherung)',
    reward: 1800,
    tool: 'utility',
    test: () => g.buildings.some((b) => b.type === 'utility'),
  },
  {
    id: 'g_pwire',
    label: 'Stromtrasse vom Trafo aus legen',
    reward: 1200,
    tool: 'pwire',
    test: () => Object.keys(g.pWire || {}).length >= 6,
  },
  {
    id: 'g_cool',
    label: 'Kühlanlage bauen (mit Stromtrasse versorgen)',
    reward: 1800,
    tool: 'crac',
    test: () => g.buildings.some((b) => B[b.type].cooling && isCoolingUnitActiveWithPower(b, g.pExt)),
  },
  {
    id: 'g_cwire',
    label: 'Klimatrasse vom Klimagerät aus legen',
    reward: 1200,
    tool: 'cwire',
    test: () => Object.keys(g.cWire || {}).length >= 6,
  },
  {
    id: 'g_it',
    label: 'Ein versorgtes Rack setzen (⚡ + ❄)',
    reward: 2500,
    tool: 'rack',
    test: () => g.buildings.some((b) => b.type === 'rack' && isDistribOk(b)),
  },
  {
    id: 'g_xc',
    label: 'MMR bauen und XC per Rechtsklick aktivieren',
    reward: 2800,
    tool: 'mmr',
    test: () => g.buildings.some((b) => b.type === 'mmr') && g.buildings.some((b) => b.xcEnabled),
  },
  {
    id: 'g_contract',
    label: 'Ersten Vertrag annehmen',
    reward: 3500,
    tool: null,
    test: () => (g.stats.contractsEver || 0) >= 1,
  },
];

const INTRO_MAX_FLOOR_TILES = 36;
const INTRO_MAX_TRAFO = 1;
const INTRO_MAX_RACKS = 4;
const INTRO_MAX_MMR = 1;
const INTRO_MAX_XC_PORTS = 1;
const INTRO_MAX_NOC = 1;
const INTRO_MAX_PWR_WIRE_SPEND = 0; // Legacy (Intro-Limit deaktiviert)
const INTRO_MAX_COOL_WIRE_SPEND = 0; // Legacy (Intro-Limit deaktiviert)
const INTRO_MAX_COOL_BUILD_SPEND = 36000; // z.B. 1x Water CRAC oder 1x Kühlturm

// Intro-Bauplan (festes Lernlayout) — nur im Intro erzwingen.
const INTRO_LAYOUT_ENFORCED = true;
const INTRO_LAYOUT = {
  floorRect: { x0: 0, y0: 0, x1: 12, y1: 9 },
  pwire: ['0,2', '1,2', '2,2', '3,2', '0,3', '0,4', '0,5', '0,6'],
  cwire: ['1,5', '2,5', '3,5', '4,5', '4,2', '4,3', '4,4'],
  rack: ['3,2', '4,2', '5,2', '6,2'],
  utility: ['0,1'],
  crac: ['0,5'],
  mmr: ['1,5'],
  noc: ['4,3'],
  sprinkler: ['2,2'],
};
const INTRO_LAYOUT_SET = {
  pwire: new Set(INTRO_LAYOUT.pwire),
  cwire: new Set(INTRO_LAYOUT.cwire),
  rack: new Set(INTRO_LAYOUT.rack),
  utility: new Set(INTRO_LAYOUT.utility),
  crac: new Set(INTRO_LAYOUT.crac),
  mmr: new Set(INTRO_LAYOUT.mmr),
  noc: new Set(INTRO_LAYOUT.noc),
  sprinkler: new Set(INTRO_LAYOUT.sprinkler),
};
function introLayoutAllows(tool, x, y) {
  const t = normalizeFloorTool(tool);
  if (!introModeActive() || !INTRO_LAYOUT_ENFORCED) return true;
  const k = `${x},${y}`;
  if (t === 'floor') {
    const r = INTRO_LAYOUT.floorRect;
    return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  }
  if (t === 'pwire') return INTRO_LAYOUT_SET.pwire.has(k);
  if (t === 'cwire') return INTRO_LAYOUT_SET.cwire.has(k);
  if (t === 'rack') return INTRO_LAYOUT_SET.rack.has(k);
  if (t === 'utility') return INTRO_LAYOUT_SET.utility.has(k);
  if (t === 'crac') return INTRO_LAYOUT_SET.crac.has(k);
  if (t === 'mmr') return INTRO_LAYOUT_SET.mmr.has(k);
  if (t === 'noc') return INTRO_LAYOUT_SET.noc.has(k);
  if (t === 'sprinkler') return INTRO_LAYOUT_SET.sprinkler.has(k);
  return true;
}

const INTRO_PLAY_STEPS = [
  {
    id: 'i_floor',
    label: 'Lege Doppelboden (mind. 12 Kacheln)',
    tool: 'floor',
    reward: 1200,
    text: `Ziehe mit gedrückter Maustaste eine kleine Fläche mit Doppelboden (im Intro empfohlen: bis ${INTRO_MAX_FLOOR_TILES} Kacheln).`,
    test: () => Object.keys(g.floor).length >= 12,
  },
  {
    id: 'i_racks',
    label: 'Baue 1-4 Racks (maximal 4)',
    tool: 'rack',
    reward: 1400,
    text: `Setze jetzt erste Racks (maximal ${INTRO_MAX_RACKS} im Intro).`,
    test: () => g.buildings.filter((b) => b.type === 'rack').length >= 1,
  },
  {
    id: 'i_power',
    label: 'Baue einen Trafo (NEA/USV sind Backup)',
    tool: 'utility',
    reward: 1500,
    text: `Der Trafo ist die Grundversorgung. NEA/USV nutzt du später als Absicherung (maximal ${INTRO_MAX_TRAFO} Trafo).`,
    test: () => g.buildings.some((b) => b.type === 'utility'),
  },
  {
    id: 'i_cool',
    label: 'Baue eine Kühlanlage (mit Strom)',
    tool: 'crac',
    reward: 1500,
    text: `Setze eine CRAC/Water-CRAC/Kühlturm-Anlage auf eine versorgte Fläche mit Stromtrasse vom Trafo (Klima-Bau-Budget max ${fm(INTRO_MAX_COOL_BUILD_SPEND)}).`,
    test: () => g.buildings.some((b) => B[b.type].cooling),
  },
  {
    id: 'i_pwire',
    label: 'Lege Stromtrasse (Rack + Kühlung verbinden)',
    tool: 'pwire',
    reward: 1000,
    text: `Ziehe Stromtrasse so, dass sowohl Rack als auch Kühlgerät verbunden sind.`,
    test: () =>
      g.buildings.some((b) => b.type === 'rack' && isPowered(b)) &&
      g.buildings.some((b) => B[b.type].cooling && isCoolingUnitActiveWithPower(b, g.pExt)),
  },
  {
    id: 'i_cwire',
    label: 'Lege Klimatrassen von der Kühlung',
    tool: 'cwire',
    reward: 1000,
    text: `Ziehe Klimaplatten vom Klimagerät aus, bis deine Racks gekühlt sind.`,
    test: () => g.buildings.some((b) => b.type === 'rack' && isCooled(b)),
  },
  {
    id: 'i_mmr',
    label: 'Baue 1 MMR',
    tool: 'mmr',
    reward: 2300,
    text: `Setze genau einen Meet-Me-Room. Danach wird das Werkzeug automatisch abgewählt.`,
    test: () => g.buildings.some((b) => b.type === 'mmr'),
  },
  {
    id: 'i_xc',
    label: 'Aktiviere 1 XC-Port',
    tool: null,
    reward: 2500,
    text: `Per Rechtsklick auf Rack/Cage das Aktionsmenü öffnen und „XC-Port aktivieren“ klicken (maximal ${INTRO_MAX_XC_PORTS} XC-Port im Intro).`,
    test: () => g.buildings.some((b) => b.xcEnabled),
  },
  {
    id: 'i_noc',
    label: 'Baue 1 NOC',
    tool: 'noc',
    reward: 1800,
    text: `Setze einen NOC-Raum als Leitstelle (maximal ${INTRO_MAX_NOC} NOC im Intro).`,
    test: () => g.buildings.some((b) => b.type === 'noc'),
  },
  {
    id: 'i_contract',
    label: 'Nimm den ersten Vertrag an',
    tool: null,
    reward: 2200,
    text: `Öffne rechts bei Kundenanfragen ein Angebot und klicke auf „Annehmen“.`,
    test: () => (g.stats.contractsEver || 0) >= 1,
  },
];

const INTRO_STEP_TOOLS = {
  i_floor: ['floor'],
  i_racks: ['rack'],
  i_power: ['utility'],
  i_cool: ['crac'],
  i_pwire: ['pwire'],
  i_cwire: ['cwire'],
  i_mmr: ['mmr'],
  i_xc: [],
  i_noc: ['noc'],
  i_contract: [],
};

function introCurrentStep() {
  if (!introModeActive() || introModeDone()) return null;
  return INTRO_PLAY_STEPS[g.introStep] || null;
}
function introToolAllowedNow(tool) {
  const t = normalizeFloorTool(tool);
  if (t === 'floor') return true; // Fläche darf im Intro immer erweitert werden
  const step = introCurrentStep();
  if (!step) return true;
  const allowed = INTRO_STEP_TOOLS[step.id];
  if (!allowed || !allowed.length) return true;
  return allowed.includes(t);
}

function introModeActive() {
  return !!g.introMode;
}
function introModeDone() {
  return g.introStep >= INTRO_PLAY_STEPS.length;
}
function updateIntroFinishCountdown() {
  if (introModeDone()) finishLessons();
}
function startIntroFinishCountdown() {
  finishLessons();
}
function enterIntroMode() {
  g.introMode = true;
  g.introStep = 0;
  g.introStepShown = -1;
  g.introFinishAt = 0;
  g.introRequireNewGame = false;
  g.introSpendPwire = 0;
  g.introSpendCwire = 0;
  g.introSpendCoolBuild = 0;
  g.difficulty = 'kids';
  g.beginnerHints = true;
  g.testingMode = false;
  g.kidsNoCyber = true;
  g.kidsNoMaintFailures = true;
  g.kidsFunMoments = false; // Intro: keine Zufalls-Bonusrufe, Fokus auf Schritte
  g.money = Math.max(g.money, 4000000);
  g.goalDone = {};
  g.midGoalDone = {};
  g.guideDone = {};
  g.campaignDone = {};
  notify('🎓 Intro spielen gestartet: ohne Stress, Schritt für Schritt.', 'good');
}
let _introProgressBusy = false;
function showIntroStepModal() {
  const step = introCurrentStep();
  if (!step) return;
  g.introStepShown = g.introStep;
  g.tool = step.tool;
  g.dragOn = false;
  if (g.tool) studio.cat = categoryOf(g.tool);
  syncCatalog();
}
function updateIntroModeProgress() {
  if (_introProgressBusy) return;
  _introProgressBusy = true;
  try {
    if (!introModeActive()) return;
    if (introModeDone()) {
      updateIntroFinishCountdown();
      return;
    }
    const step = INTRO_PLAY_STEPS[g.introStep];
    if (!step) return;
    if (step.id === 'i_contract') ensureIntroContractOffer();
    if (step.test()) {
      const completedStepId = step.id;
      g.money += step.reward;
      notify(`🎓 Intro: ${step.label} · +${fm(step.reward)}`, 'good');
      g.introStep++;
      g.introStepShown = -1;
      if (completedStepId === 'i_mmr') {
        selectTool(null);
      }
      if (introModeDone()) {
        startIntroFinishCountdown();
        return;
      }
      const nextStep = INTRO_PLAY_STEPS[g.introStep];
      if (nextStep?.id === 'i_contract') ensureIntroContractOffer();
      if (nextStep?.id === 'i_noc' || nextStep?.id === 'i_contract') {
        showIntroStepModal();
        return;
      }
    }
    const modalOpen = document.getElementById('modal-bg')?.classList.contains('open');
    if (!modalOpen && g.introStepShown !== g.introStep) {
      showIntroStepModal();
    }
  } finally {
    _introProgressBusy = false;
  }
}

const CAMPAIGNS = [
  {
    id: 'c_redundancy',
    label: '12 Monate ohne SLA-Verstoß (mit aktiven Verträgen)',
    reward: 25000,
    test: () => g.reliabilityStreak >= 12,
  },
  { id: 'c_scale', label: 'Monatsumsatz >= $80.000', reward: 30000, test: () => mRev() >= 80000 },
  {
    id: 'c_ix',
    label: 'Mind. 6 aktive XC-Verträge',
    reward: 28000,
    test: () => g.contracts.filter((c) => c.requiresXC).length >= 6,
  },
  {
    id: 'c_fire',
    label: 'Mind. 3 Brandabschnitte mit aktiven Kunden',
    reward: 22000,
    test: () => {
      const withContracts = g.buildings.filter((b) => b.contractId && b._fireComp != null && b._fireIsReal);
      return new Set(withContracts.map((b) => b._fireComp)).size >= 3;
    },
  },
];

function guideAction(tool) {
  if (!tool) {
    notify('Nächster Schritt: Vertrag rechts annehmen', '');
    return;
  }
  if (tool === 'sprinkler') g.sprinkPlaceLv = 0;
  selectTool(tool);
}

function checkGoals() {
  for (const goal of GOALS) {
    if (g.goalDone[goal.id]) continue;
    try {
      if (goal.test()) {
        g.goalDone[goal.id] = true;
        g.money += goal.reward;
        notify(`🎯 ${goal.label} — +${fm(goal.reward)}`, 'good');
      }
    } catch (_) {
      /* ignore */
    }
  }
}

function checkMidGoals() {
  for (const goal of MID_GOALS) {
    if (g.midGoalDone[goal.id]) continue;
    try {
      if (goal.test()) {
        g.midGoalDone[goal.id] = true;
        g.money += goal.reward;
        notify(`🧩 ${goal.label} — +${fm(goal.reward)}`, 'good');
      }
    } catch (_) {}
  }
}

function checkGuide() {
  for (const step of START_GUIDE) {
    if (g.guideDone[step.id]) continue;
    try {
      if (step.test()) {
        g.guideDone[step.id] = true;
        g.money += step.reward;
        notify(`🧭 Guide: ${step.label} — +${fm(step.reward)}`, 'good');
      }
    } catch (_) {}
  }
}

function checkCampaign() {
  for (const c of CAMPAIGNS) {
    if (g.campaignDone[c.id]) continue;
    try {
      if (c.test()) {
        g.campaignDone[c.id] = true;
        g.money += c.reward;
        notify(`🏁 Kampagne: ${c.label} — +${fm(c.reward)}`, 'good');
      }
    } catch (_) {}
  }
}

function showReportDetailModal() {
  const r = g.lastReport;
  if (!r) {
    notify('Noch kein Monatsabschluss verfügbar', 'bad');
    return;
  }
  const pCol = r.profit >= 0 ? '#3fb950' : '#f85149';
  const segCol = { value: '#8b949e', standard: '#c9d1d9', premium: '#ffd700', 'mission-critical': '#ff9100' };
  const catLabel = {
    power: '⚡ Strom',
    cooling: '❄ Kühlung',
    it: '🖥 IT',
    network: '🌐 Netzwerk',
    support: '🛠 Support',
  };

  // Einnahmen-Tabelle
  const contracts = r.contractDetails || [];
  let incRows = contracts.length
    ? contracts
        .map(
          (c) =>
            `<tr><td style="color:${segCol[c.segment] || '#c9d1d9'}">${escHtml(c.name)}</td><td style="color:#8b949e;font-size:9px">${c.segment}</td><td style="text-align:right;color:#3fb950">${fm(c.perMonth)}</td><td style="text-align:right;color:#8b949e">${c.remaining}Mo</td><td style="text-align:right;color:${c.satisfaction < 40 ? '#f85149' : c.satisfaction < 70 ? '#d29922' : '#3fb950'}">${c.satisfaction ?? 100}%</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="5" style="color:#6e7681;text-align:center">Keine aktiven Verträge</td></tr>`;

  // Kosten-Tabelle
  const ub = r.upkeepByCat || {};
  const costRows = [
    [
      '⚡ Strom (Last)',
      r.energy,
      `Lastfaktor ${(r.tier || 1).toFixed(2)}x${(r.heatMult || 1) > 1 ? ' · Hitze ' + (r.heatMult || 1).toFixed(2) + 'x' : ''}`,
    ],
    ['❄ Kühlung', r.cooling || 0, ''],
    ['🛠 Unterhalt: Strom', ub.power || 0, ''],
    ['🛠 Unterhalt: Kühlung', ub.cooling || 0, ''],
    ['🛠 Unterhalt: IT', ub.it || 0, ''],
    ['🛠 Unterhalt: Netzwerk', ub.network || 0, ''],
    ['🛠 Unterhalt: Support', ub.support || 0, ''],
    ['📋 Sales Office', ub.sales || 0, ''],
    ['🏙 Netzgebühr (Trafo)', r.utility, ''],
    ['🔌 XC-Betrieb', r.xc, ''],
  ].filter(([, v]) => v > 0);
  let expRows = costRows
    .map(
      ([lbl, val, hint]) =>
        `<tr><td>${lbl}</td><td style="color:#8b949e;font-size:9px">${hint}</td><td style="text-align:right;color:#f85149">&minus;${fm(val)}</td></tr>`,
    )
    .join('');

  const html = `
  <div style="max-height:75vh;overflow-y:auto;padding:0 2px">
    <h3 style="margin:0 0 10px;color:#e6edf3">📋 Monatsreport — ${escHtml(r.date)}</h3>
    <div style="display:flex;gap:16px;margin-bottom:12px;font-size:11px">
      <span>Umsatz <b style="color:#3fb950">${fm(r.rev)}</b></span>
      <span>Kosten <b style="color:#f85149">&minus;${fm(r.exp)}</b></span>
      <span>Netto <b style="color:${pCol}">${r.profit >= 0 ? '+' : ''}${fm(r.profit)}</b></span>
      ${r.pue != null ? `<span style="color:#8aa4bf">PUE ${r.pue.toFixed(2)}</span>` : ''}
    </div>

    <div style="font-weight:700;color:#8aa4bf;margin-bottom:4px;font-size:10px">EINNAHMEN (${fm(r.rev)})</div>
    <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:12px">
      <thead><tr style="color:#6e7681;border-bottom:1px solid #30363d">
        <th style="text-align:left;padding:2px 4px">Kunde</th><th style="text-align:left">Segment</th>
        <th style="text-align:right">/Mo</th><th style="text-align:right">Rest</th><th style="text-align:right">Zufr.</th>
      </tr></thead>
      <tbody>${incRows}</tbody>
      <tfoot><tr style="border-top:1px solid #30363d;font-weight:700">
        <td colspan="2" style="padding-top:3px">Gesamt</td>
        <td style="text-align:right;color:#3fb950;padding-top:3px">${fm(r.rev)}</td><td colspan="2"></td>
      </tr></tfoot>
    </table>

    <div style="font-weight:700;color:#8aa4bf;margin-bottom:4px;font-size:10px">AUSGABEN (${fm(r.exp)})</div>
    <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:12px">
      <thead><tr style="color:#6e7681;border-bottom:1px solid #30363d">
        <th style="text-align:left;padding:2px 4px">Position</th><th style="text-align:left">Info</th><th style="text-align:right">Betrag</th>
      </tr></thead>
      <tbody>${expRows}</tbody>
      <tfoot><tr style="border-top:1px solid #30363d;font-weight:700">
        <td colspan="2" style="padding-top:3px">Gesamt</td>
        <td style="text-align:right;color:#f85149;padding-top:3px">&minus;${fm(r.exp)}</td>
      </tr></tfoot>
    </table>

    <div style="text-align:right;font-size:11px;font-weight:700;color:${pCol};border-top:1px solid #30363d;padding-top:6px">
      Ergebnis: ${r.profit >= 0 ? '+' : ''}${fm(r.profit)}
    </div>
  </div>`;

  document.getElementById('modal-title').textContent = '';
  document.getElementById('modal-body').innerHTML =
    html +
    `<div style="text-align:right;margin-top:10px"><button onclick="closeModal()" style="padding:6px 16px;background:#1f2d3a;border:1px solid #3b82f6;color:#b9d8ff;border-radius:5px;cursor:pointer">Schließen</button></div>`;
  const closeBtn = document.getElementById('modal-close');
  if (closeBtn) closeBtn.style.display = 'none';
  document.getElementById('modal-bg').classList.add('open');
}

// ═══════════════════════════════════════════════════════
//  SPEICHERN / LADEN (localStorage + Koordinaten GW×GH)
// ═══════════════════════════════════════════════════════
const SAVE_KEY = 'dc_mgr_save_v1'; // Legacy-Single-Save (Fallback/Migration)
const SAVE_SLOT_COUNT = 8;
const SAVE_KEY_PREFIX = 'dc_mgr_save_slot_v1_';
const SAVE_META_KEY = 'dc_mgr_save_meta_v1';
const SAVE_ACTIVE_SLOT_KEY = 'dc_mgr_save_active_slot_v1';
const AUTOSAVE_KEY = 'dc_mgr_autosave_v1';
const AUTOSAVE_META_KEY = 'dc_mgr_autosave_meta_v1';
const AUTOSAVE_PREV_KEY = 'dc_mgr_autosave_prev_v1';
const AUTOSAVE_PREV_META_KEY = 'dc_mgr_autosave_prev_meta_v1';
const SAVE_VER = 1;
const NEW_GAME_ONCE_KEY = 'dc_mgr_newgame_once';
const NEW_GAME_DIFFICULTY_KEY = 'dc_mgr_newgame_difficulty_once';
let _activeSaveSlot = 0;

function clampSaveSlot(slot) {
  const n = slot | 0 || 1;
  return Math.max(1, Math.min(SAVE_SLOT_COUNT, n));
}
function saveSlotKey(slot) {
  return `${SAVE_KEY_PREFIX}${clampSaveSlot(slot)}`;
}
function readSaveMeta() {
  try {
    const raw = localStorage.getItem(SAVE_META_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : {};
  } catch (_) {
    return {};
  }
}
function writeSaveMeta(meta) {
  try {
    localStorage.setItem(SAVE_META_KEY, JSON.stringify(meta || {}));
  } catch (_) {}
}
function slotLabelDate(ts) {
  if (!ts) return 'leer';
  try {
    return new Date(ts).toLocaleString(numLocale(), {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (_) {
    return 'gespeichert';
  }
}
function getActiveSaveSlot() {
  if (_activeSaveSlot >= 1 && _activeSaveSlot <= SAVE_SLOT_COUNT) return _activeSaveSlot;
  try {
    const raw = localStorage.getItem(SAVE_ACTIVE_SLOT_KEY);
    if (raw != null) _activeSaveSlot = clampSaveSlot(+raw);
  } catch (_) {}
  if (!(_activeSaveSlot >= 1 && _activeSaveSlot <= SAVE_SLOT_COUNT)) _activeSaveSlot = 1;
  return _activeSaveSlot;
}
function setActiveSaveSlot(slot) {
  _activeSaveSlot = clampSaveSlot(slot);
  try {
    localStorage.setItem(SAVE_ACTIVE_SLOT_KEY, String(_activeSaveSlot));
  } catch (_) {}
}
function getRawSaveForSlot(slot) {
  const s = clampSaveSlot(slot);
  let raw = null;
  try {
    raw = localStorage.getItem(saveSlotKey(s));
  } catch (_) {}
  if (!raw && s === 1) {
    try {
      raw = localStorage.getItem(SAVE_KEY);
    } catch (_) {}
  }
  return raw;
}
function getRawAutosave() {
  try {
    return localStorage.getItem(AUTOSAVE_KEY);
  } catch (_) {
    return null;
  }
}
function getRawAutosavePrev() {
  try {
    return localStorage.getItem(AUTOSAVE_PREV_KEY);
  } catch (_) {
    return null;
  }
}
function makeMetaFromData(data) {
  return {
    ts: Date.now(),
    dcName: sanitizeDcName(data?.dcName ?? g.dcName),
    month: data?.month ?? g.month,
    year: data?.year ?? g.year,
    money: data?.money ?? g.money,
    map: `${data?.GW || GW}x${data?.GH || GH}`,
    contracts: Array.isArray(data?.contracts) ? data.contracts.length : g.contracts?.length || 0,
  };
}
function readAutosaveMeta() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_META_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : null;
  } catch (_) {
    return null;
  }
}
function writeAutosaveMeta(meta) {
  try {
    localStorage.setItem(AUTOSAVE_META_KEY, JSON.stringify(meta || {}));
  } catch (_) {}
}
function readAutosavePrevMeta() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_PREV_META_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : null;
  } catch (_) {
    return null;
  }
}
function writeAutosavePrevMeta(meta) {
  try {
    localStorage.setItem(AUTOSAVE_PREV_META_KEY, JSON.stringify(meta || {}));
  } catch (_) {}
}
function migrateLegacySaveToSlots() {
  try {
    const hasSlot1 = !!localStorage.getItem(saveSlotKey(1));
    if (hasSlot1) return;
    const legacy = localStorage.getItem(SAVE_KEY);
    if (!legacy) return;
    localStorage.setItem(saveSlotKey(1), legacy);
    const meta = readSaveMeta();
    let parsed = null;
    try {
      parsed = JSON.parse(legacy);
    } catch (_) {}
    meta['1'] = makeMetaFromData(parsed);
    writeSaveMeta(meta);
  } catch (_) {}
}
function getAutosaveInfo() {
  const raw = getRawAutosave();
  if (!raw) return { has: false, date: 'leer', desc: '—' };
  const m = readAutosaveMeta();
  if (m) {
    const dc = sanitizeDcName(m.dcName || 'DC-01');
    const desc = `${dc} · Monat ${m.month ?? '?'}/${m.year ?? '?'} · ${(m.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${m.contracts ?? '?'}`;
    return { has: true, date: slotLabelDate(m.ts), desc };
  }
  try {
    const d = JSON.parse(raw);
    const dc = sanitizeDcName(d.dcName || 'DC-01');
    const desc = `${dc} · Monat ${d.month ?? '?'}/${d.year ?? '?'} · ${(d.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${(d.contracts || []).length}`;
    return { has: true, date: 'gespeichert', desc };
  } catch (_) {
    return { has: true, date: 'gespeichert', desc: '(unbekanntes Format)' };
  }
}
function getAutosavePrevInfo() {
  const raw = getRawAutosavePrev();
  if (!raw) return { has: false, date: 'leer', desc: '—' };
  const m = readAutosavePrevMeta();
  if (m) {
    const dc = sanitizeDcName(m.dcName || 'DC-01');
    const desc = `${dc} · Monat ${m.month ?? '?'}/${m.year ?? '?'} · ${(m.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${m.contracts ?? '?'}`;
    return { has: true, date: slotLabelDate(m.ts), desc };
  }
  try {
    const d = JSON.parse(raw);
    const dc = sanitizeDcName(d.dcName || 'DC-01');
    const desc = `${dc} · Monat ${d.month ?? '?'}/${d.year ?? '?'} · ${(d.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${(d.contracts || []).length}`;
    return { has: true, date: 'gespeichert', desc };
  } catch (_) {
    return { has: true, date: 'gespeichert', desc: '(unbekanntes Format)' };
  }
}
function getSaveSlotInfo(slot) {
  const s = clampSaveSlot(slot);
  const meta = readSaveMeta();
  const m = meta[String(s)] || null;
  const raw = getRawSaveForSlot(s);
  if (!raw) {
    return { slot: s, has: false, date: 'leer', desc: '—' };
  }
  if (m) {
    const dc = sanitizeDcName(m.dcName || 'DC-01');
    const desc = `${dc} · Monat ${m.month ?? '?'}/${m.year ?? '?'} · ${(m.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${m.contracts ?? '?'}`;
    return { slot: s, has: true, date: slotLabelDate(m.ts), desc };
  }
  // Fallback, wenn Meta fehlt
  try {
    const d = JSON.parse(raw);
    const dc = sanitizeDcName(d.dcName || 'DC-01');
    const desc = `${dc} · Monat ${d.month ?? '?'}/${d.year ?? '?'} · ${(d.money ?? 0).toLocaleString(numLocale())} $ · Verträge ${(d.contracts || []).length}`;
    return { slot: s, has: true, date: 'gespeichert', desc };
  } catch (_) {
    return { slot: s, has: true, date: 'gespeichert', desc: '(unbekanntes Format)' };
  }
}

function rebuildBCell() {
  g.bCell = {};
  for (const b of g.buildings) {
    const d = B[b.type];
    if (!d) continue;
    for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) g.bCell[`${b.x + dx},${b.y + dy}`] = b.id;
  }
}

function migrateLoadedState() {
  for (const b of g.buildings) {
    if (b.type === 'suite') b.type = 'cage';
    if (b.type === 'halfrack') b.type = 'rack'; // Half-Rack entfernt → zu Server-Rack migrieren
    if (b.type === 'generator' && b.fuel == null) b.fuel = 1;
    // Interne, abgeleitete Felder nie aus Save übernehmen.
    delete b._fireComp;
    delete b._islandComp;
    delete b._fireIsReal;
  }
  for (const c of g.contracts || []) {
    c.name = normalizeCustomerName(c.name);
    if (c.persona === 'growth') c.persona = 'steady';
  }
  for (const o of g.offers || []) {
    o.name = normalizeCustomerName(o.name, {
      allowGrowthSuffix: /(?:\s+Ausbau)+$/i.test(String(o.name || '')),
    });
    if (o.persona === 'growth') o.persona = 'steady';
  }
  if (!g.goalDone) g.goalDone = {};
  if (!g.midGoalDone) g.midGoalDone = {};
  if (!g.guideDone) g.guideDone = {};
  if (!g.campaignDone) g.campaignDone = {};
  if (!g.stats) g.stats = { contractsEver: 0 };
  if (g.stats.ufGoodStreak == null) g.stats.ufGoodStreak = 0;
  if (g.stats.hardMonthsNoCancel == null) g.stats.hardMonthsNoCancel = 0;
  if (g.reliabilityStreak == null) g.reliabilityStreak = 0;
  if (g.lastReliabilityBonusMonth == null) g.lastReliabilityBonusMonth = 0;
  if ((g.stats.contractsEver || 0) === 0 && g.contracts.length > 0) g.stats.contractsEver = 1;
  // Alte xc-Gebäude aus Saves entfernen (refundlos — waren nie funktional)
  g.buildings = g.buildings.filter((b) => b.type !== 'xc');
  delete g.xWire;
  if (!g.bWall) g.bWall = {};
  if (!g.bDuct) g.bDuct = {};
  if (!g.floorTone) g.floorTone = {};
  for (const k of Object.keys(g.floorTone)) {
    if (!g.floor[k]) delete g.floorTone[k];
    else g.floorTone[k] = normalizeFloorToneKey(g.floorTone[k]);
  }
  for (const k of Object.keys(g.bDuct)) {
    if (!g.floor[k] || !g.bWall[k]) delete g.bDuct[k];
  }
  if (g.powerEventMult == null) g.powerEventMult = 1;
  if (g.powerEventMonths == null) g.powerEventMonths = 0;
  if (g.heatWaveMonths == null) g.heatWaveMonths = 0;
  if (g.heatWaveSeverity == null) g.heatWaveSeverity = 0;
  if (!g.powerTariff) g.powerTariff = 'balanced';
  if (g.gridOutageMs == null) g.gridOutageMs = 0;
  if (g.generatorSyncMs == null) g.generatorSyncMs = 0;
  if (g.powerOutageDamageAccMs == null) g.powerOutageDamageAccMs = 0;
  if (g.gridStressMs == null) g.gridStressMs = 0;
  if (!Array.isArray(g.msgLog)) g.msgLog = [];
  if (g.msgLog.length > MSG_LOG_MAX) g.msgLog = g.msgLog.slice(-MSG_LOG_MAX);
  g.dcName = sanitizeDcName(g.dcName || 'DC-01');
  if (!g.difficulty || g.difficulty === 'sandbox' || g.difficulty === 'hard') g.difficulty = 'standard';
  if (g.macroEventCooldown == null) g.macroEventCooldown = 0;
  if (g.incidentGlobalCooldownMo == null) g.incidentGlobalCooldownMo = 0;
  if (!g.incidentTypeCooldownMo || typeof g.incidentTypeCooldownMo !== 'object')
    g.incidentTypeCooldownMo = { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 };
  for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
    g.incidentTypeCooldownMo[t] = Math.max(0, g.incidentTypeCooldownMo[t] | 0);
  }
  if (!g.lastIncidentTypeMonthAbs || typeof g.lastIncidentTypeMonthAbs !== 'object') {
    const now = curMonthAbs();
    g.lastIncidentTypeMonthAbs = { fire: now, powerBlip: now, cyberAttack: now, coolingFail: now };
  }
  for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
    g.lastIncidentTypeMonthAbs[t] = Math.max(0, g.lastIncidentTypeMonthAbs[t] | 0);
  }
  g.wireStyle = 'plates';
  if (g.introAuto == null) g.introAuto = readIntroAutoPref();
  if (g.testingMode == null) g.testingMode = readTestingModePref();
  if (g.beginnerHints == null) g.beginnerHints = readBeginnerHintsPref();
  if (g.introMode == null) g.introMode = false;
  if (g.introStep == null) g.introStep = 0;
  if (g.introStepShown == null) g.introStepShown = -1;
  if (g.introSpendPwire == null) g.introSpendPwire = 0;
  if (g.introSpendCwire == null) g.introSpendCwire = 0;
  if (g.introSpendCoolBuild == null) g.introSpendCoolBuild = 0;
  if (g.introFinishAt == null) g.introFinishAt = 0;
  if (g.introRequireNewGame == null) g.introRequireNewGame = false;
  if (g.fireWatchLastWarnMonth == null) g.fireWatchLastWarnMonth = 0;
  if (g.kidsNoCyber == null) g.kidsNoCyber = true;
  if (g.kidsNoMaintFailures == null) g.kidsNoMaintFailures = true;
  if (g.kidsFunMoments == null) g.kidsFunMoments = true;
  if (g.view25d == null) g.view25d = true;
  if (!g.kidsMilestonesDone) g.kidsMilestonesDone = {};
  if (g.bankLoans == null) g.bankLoans = 0;
  g.bankLoans = Math.max(0, Math.min(BANK_MAX_LOANS, g.bankLoans | 0));
  writeIntroAutoPref(!!g.introAuto);
  writeTestingModePref(!!g.testingMode);
  writeBeginnerHintsPref(!!g.beginnerHints);
  if (!g.uiTheme) g.uiTheme = readThemePref();
  g.uiTheme = normTheme(g.uiTheme);
  writeThemePref(g.uiTheme);
  if (!g.lastReport) g.lastReport = null;
  g.showMiniMap = false;
  // Kompatibilität: ältere Versionen endeten versehentlich bei 44x34.
  // Wenn dieser alte Endstand erreicht war, auf heutiges Kartenmaximum anheben.
  if (!g.campus && (g.unlockedW | 0) === 44 && (g.unlockedH | 0) === 34) {
    g.unlockedW = GW;
    g.unlockedH = GH;
  }
  g.unlockedW = Math.max(1, Math.min(GW, g.unlockedW | 0 || 20));
  g.unlockedH = Math.max(1, Math.min(GH, g.unlockedH | 0 || 16));
  g.focusContractId = null;
  g.focusContractUntil = 0;
  if (!Array.isArray(g.eventHistory)) g.eventHistory = [];
  if (g.eventHistory.length > EVENT_HISTORY_MAX) g.eventHistory = g.eventHistory.slice(-EVENT_HISTORY_MAX);
  // Live-Effekte immer frisch initialisieren (nicht speichern)
  g.particles = [];
  g.banner = null;
  if (!Array.isArray(g.tech)) g.tech = [];
  g.fireCrew = [];
  g.cyberRaids = [];
  g.fireBrigadeCooldown = 0;
  g.fireCrewNoFireMs = 0;
  g.fireCrewEndNotified = false;
}

function serializeState() {
  return {
    v: SAVE_VER,
    GW,
    GH,
    upsFailed: !!g._upsBridgeFailed,
    campus: g.campus,
    tech: g.tech,
    events: g.events,
    cyberRaids: g.cyberRaids,
    fireCrew: g.fireCrew,
    eventCooldown: g.eventCooldown,
    savedAt: Date.now(),
    monthFrac: monthProgress(),
    money: g.money,
    dcName: sanitizeDcName(g.dcName),
    month: g.month,
    year: g.year,
    floor: g.floor,
    floorTone: g.floorTone,
    pWire: g.pWire,
    cWire: g.cWire,
    bWall: g.bWall,
    bDuct: g.bDuct,
    buildings: g.buildings,
    contracts: g.contracts,
    offers: g.offers,
    idCtr: g.idCtr,
    speedLbl: g.speedLbl,
    tickMs: g.tickMs,
    paused: g.paused,
    goalDone: g.goalDone,
    midGoalDone: g.midGoalDone,
    guideDone: g.guideDone,
    campaignDone: g.campaignDone,
    stats: g.stats,
    reliabilityStreak: g.reliabilityStreak,
    lastReliabilityBonusMonth: g.lastReliabilityBonusMonth,
    powerEventMult: g.powerEventMult,
    powerEventMonths: g.powerEventMonths,
    heatWaveMonths: g.heatWaveMonths,
    heatWaveSeverity: g.heatWaveSeverity,
    powerTariff: g.powerTariff,
    gridOutageMs: g.gridOutageMs,
    generatorSyncMs: g.generatorSyncMs,
    powerOutageDamageAccMs: g.powerOutageDamageAccMs,
    gridStressMs: g.gridStressMs,
    macroEventCooldown: g.macroEventCooldown,
    incidentGlobalCooldownMo: g.incidentGlobalCooldownMo,
    incidentTypeCooldownMo: g.incidentTypeCooldownMo,
    lastIncidentTypeMonthAbs: g.lastIncidentTypeMonthAbs,
    eventHistory: (g.eventHistory || []).slice(-EVENT_HISTORY_MAX),
    wireStyle: g.wireStyle,
    uiTheme: g.uiTheme,
    difficulty: g.difficulty,
    introAuto: g.introAuto,
    testingMode: g.testingMode,
    beginnerHints: g.beginnerHints,
    view25d: g.view25d,
    introMode: g.introMode,
    introStep: g.introStep,
    introStepShown: g.introStepShown,
    introFinishAt: g.introFinishAt,
    introRequireNewGame: g.introRequireNewGame,
    introSpendPwire: g.introSpendPwire,
    introSpendCwire: g.introSpendCwire,
    introSpendCoolBuild: g.introSpendCoolBuild,
    fireWatchLastWarnMonth: g.fireWatchLastWarnMonth,
    kidsNoCyber: g.kidsNoCyber,
    kidsNoMaintFailures: g.kidsNoMaintFailures,
    kidsFunMoments: g.kidsFunMoments,
    kidsMilestonesDone: g.kidsMilestonesDone,
    bankLoans: g.bankLoans,
    lastReport: g.lastReport,
    incidents: (g.incidents || []).slice(0, 8),
    msgLog: (g.msgLog || []).slice(-MSG_LOG_MAX),
    lastOfferSpawnAt: g.lastOfferSpawnAt,
    showMiniMap: g.showMiniMap,
    unlockedW: g.unlockedW,
    unlockedH: g.unlockedH,
  };
}

function applyState(data) {
  try {
    if (!validSave(data)) return false;
  } catch {
    return false;
  }
  const previous = g;
  g = { ...g };
  try {
    if (!restoreCore(data)) {
      g = previous;
      return false;
    }
  } catch (e) {
    g = previous;
    console.warn('Laden abgebrochen', e);
    return false;
  }
  return true;
}
function restoreCore(data) {
  if (data.GW > GW || data.GH > GH) {
    notify('Spielstand nutzt groessere Karte als diese Version (GW×GH).', 'bad');
    return false;
  }
  g._upsBridgeFailed = !!data.upsFailed;
  g.money = data.money;
  g.dcName = sanitizeDcName(data.dcName ?? g.dcName);
  g.month = data.month;
  g.year = data.year;
  g.floor = data.floor || {};
  g.floorTone = data.floorTone || {};
  for (const k of Object.keys(g.floorTone)) g.floorTone[k] = normalizeFloorToneKey(g.floorTone[k]);
  g.pWire = data.pWire || {};
  g.cWire = data.cWire || {};
  g.bWall = data.bWall || {};
  g.bDuct = data.bDuct || {};
  g.buildings = data.buildings || [];
  markBuildingsRenderDirty();
  markStaticLayerDirty();
  g.contracts = data.contracts || [];
  invalidateContractByIdCache();
  g.offers = data.offers || [];
  g.idCtr = data.idCtr || 1;
  // Tempo-Stufen: nur Pause/Normal/Turbo.
  // Alte Saves mit "Schnell" werden auf "Normal" gemappt.
  const loadedSpeedLbl = String(data.speedLbl || 'Normal');
  const loadedTickMs = data.tickMs == null ? 30000 : data.tickMs | 0;
  if (!!data.paused || loadedSpeedLbl === 'Pause' || loadedTickMs === 0) {
    g.speedLbl = 'Pause';
    g.tickMs = 0;
    g.paused = true;
  } else if (loadedSpeedLbl === 'Turbo' || loadedTickMs <= 3000) {
    g.speedLbl = 'Turbo';
    g.tickMs = 3000;
    g.paused = false;
  } else {
    g.speedLbl = 'Normal';
    g.tickMs = 30000;
    g.paused = false;
  }
  g.goalDone = data.goalDone || {};
  g.midGoalDone = data.midGoalDone || {};
  g.guideDone = data.guideDone || {};
  g.campaignDone = data.campaignDone || {};
  g.stats = data.stats || { contractsEver: 0 };
  if (g.stats.ufGoodStreak == null) g.stats.ufGoodStreak = 0;
  g.reliabilityStreak = data.reliabilityStreak || 0;
  g.lastReliabilityBonusMonth = data.lastReliabilityBonusMonth || 0;
  g.powerEventMult = data.powerEventMult ?? 1;
  g.powerEventMonths = data.powerEventMonths ?? 0;
  g.heatWaveMonths = Math.max(0, data.heatWaveMonths || 0);
  g.heatWaveSeverity = Math.max(0, Math.min(1, data.heatWaveSeverity || 0));
  g.powerTariff = data.powerTariff || 'balanced';
  g.gridOutageMs = Math.max(0, data.gridOutageMs || 0);
  g.generatorSyncMs = Math.max(0, data.generatorSyncMs || 0);
  g.powerOutageDamageAccMs = Math.max(0, data.powerOutageDamageAccMs || 0);
  g.gridStressMs = Math.max(0, data.gridStressMs || 0);
  g.difficulty = data.difficulty && data.difficulty !== 'sandbox' ? data.difficulty : 'standard';
  if (g.difficulty === 'hard') g.difficulty = 'standard';
  g.macroEventCooldown = data.macroEventCooldown ?? 0;
  g.incidentGlobalCooldownMo = Math.max(0, data.incidentGlobalCooldownMo || 0);
  g.incidentTypeCooldownMo =
    data.incidentTypeCooldownMo && typeof data.incidentTypeCooldownMo === 'object'
      ? { ...data.incidentTypeCooldownMo }
      : { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 };
  for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
    g.incidentTypeCooldownMo[t] = Math.max(0, g.incidentTypeCooldownMo[t] | 0);
  }
  const nowAbs = curMonthAbs();
  g.lastIncidentTypeMonthAbs =
    data.lastIncidentTypeMonthAbs && typeof data.lastIncidentTypeMonthAbs === 'object'
      ? { ...data.lastIncidentTypeMonthAbs }
      : { fire: nowAbs, powerBlip: nowAbs, cyberAttack: nowAbs, coolingFail: nowAbs };
  for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
    g.lastIncidentTypeMonthAbs[t] = Math.max(0, g.lastIncidentTypeMonthAbs[t] | 0);
  }
  g.eventHistory = Array.isArray(data.eventHistory) ? data.eventHistory.slice(-EVENT_HISTORY_MAX) : [];
  g.wireStyle = 'plates';
  g.uiTheme = normTheme(data.uiTheme ?? readThemePref());
  g.introAuto = data.introAuto ?? readIntroAutoPref();
  g.testingMode = data.testingMode ?? readTestingModePref();
  g.beginnerHints = data.beginnerHints ?? readBeginnerHintsPref();
  g.view25d = data.view25d ?? true;
  g.introMode = !!data.introMode;
  g.introStep = Math.max(0, data.introStep || 0);
  g.introStepShown = data.introStepShown == null ? -1 : data.introStepShown | 0;
  g.introFinishAt = Math.max(0, data.introFinishAt || 0);
  g.introRequireNewGame = !!data.introRequireNewGame;
  g.introSpendPwire = Math.max(0, data.introSpendPwire || 0);
  g.introSpendCwire = Math.max(0, data.introSpendCwire || 0);
  g.introSpendCoolBuild = Math.max(0, data.introSpendCoolBuild || 0);
  g.fireWatchLastWarnMonth = Math.max(0, data.fireWatchLastWarnMonth || 0);
  g.kidsNoCyber = data.kidsNoCyber ?? true;
  g.kidsNoMaintFailures = data.kidsNoMaintFailures ?? true;
  g.kidsFunMoments = data.kidsFunMoments ?? true;
  g.kidsMilestonesDone = data.kidsMilestonesDone || {};
  g.bankLoans = Math.max(0, Math.min(BANK_MAX_LOANS, data.bankLoans || 0));
  g.incidents = Array.isArray(data.incidents) ? data.incidents.slice(0, 8) : [];
  g.msgLog = Array.isArray(data.msgLog) ? data.msgLog.slice(-MSG_LOG_MAX) : [];
  writeIntroAutoPref(!!g.introAuto);
  writeTestingModePref(!!g.testingMode);
  writeBeginnerHintsPref(!!g.beginnerHints);
  writeThemePref(g.uiTheme);
  g.lastReport = data.lastReport || null;
  g.lastOfferSpawnAt = data.lastOfferSpawnAt || 0;
  g.showMiniMap = false;
  g.focusContractId = null;
  g.focusContractUntil = 0;
  g.events = [];
  g.eventCooldown = 0;
  g.gameHour = data.gameHour ?? 9;
  g.fireCrew = [];
  g.fireBrigadeCooldown = 0;
  g.fireCrewNoFireMs = 0;
  g.fireCrewEndNotified = false;
  g.cyberRaids = [];
  g.unlockedW = data.unlockedW || data.GW || GW;
  g.unlockedH = data.unlockedH || data.GH || GH;
  g.tool = null;
  g.overlay = null;
  g.dragOn = false;
  g.tool = null;
  g.overlay = null;
  g.dragOn = false;
  g.campus = data.campus || null;
  migrateLoadedState();
  restoreCampus(data);
  _rackSpriteCache.clear();
  rebuildBCell();
  recompute();
  applyTheme(g.uiTheme);
  studio.ready && resetView();
  updateUI();
  return true;
}

function saveGame(slot = null) {
  if (g.campus?.defeated) {
    notify('Lade zuerst einen laufenden Spielstand.', 'bad');
    return;
  }
  const s = clampSaveSlot(slot ?? getActiveSaveSlot());
  try {
    const payload = serializeState();
    localStorage.setItem(saveSlotKey(s), JSON.stringify(payload));
    const meta = readSaveMeta();
    meta[String(s)] = makeMetaFromData(payload);
    writeSaveMeta(meta);
    setActiveSaveSlot(s);
    notify(`💾 Spielstand gespeichert auf Slot ${s} · Kachel 0…${GW - 1} × 0…${GH - 1}`, 'good', {
      force: true,
    });
    showBanner(`💾 Slot ${s} gespeichert`, '#58a6ff', 70);
  } catch (e) {
    notify('Speichern fehlgeschlagen', 'bad');
  }
}
function saveAutoGame() {
  if (g.campus?.defeated || !studio.ready) return;
  try {
    const prevRaw = getRawAutosave();
    const prevMeta = readAutosaveMeta();
    if (prevRaw) {
      localStorage.setItem(AUTOSAVE_PREV_KEY, prevRaw);
      if (prevMeta) writeAutosavePrevMeta(prevMeta);
    }
    const payload = serializeState();
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
    writeAutosaveMeta(makeMetaFromData(payload));
  } catch (_) {
    notify('Autosave fehlgeschlagen. JSON exportieren, um den Spielstand zu sichern.', 'bad');
  }
}

function loadAutosave(which = 'current') {
  const isPrev = which === 'prev';
  const raw = isPrev ? getRawAutosavePrev() : getRawAutosave();
  if (!raw) {
    notify(isPrev ? 'Autosave (vorher) ist leer' : 'Autosave ist leer', 'bad');
    return false;
  }
  try {
    const data = JSON.parse(raw);
    if (data.v != null && data.v > SAVE_VER) {
      notify('Autosave von neuerer Version', 'bad');
      return false;
    }
    if (applyState(data)) {
      const meta = makeMetaFromData(data);
      if (isPrev) writeAutosavePrevMeta(meta);
      else writeAutosaveMeta(meta);
      notify(isPrev ? '📂 Autosave (vorher) geladen' : '📂 Autosave geladen', 'good', { force: true });
      showBanner(isPrev ? '📂 Autosave (vorher) geladen' : '📂 Autosave geladen', '#3fb950', 70);
      return true;
    }
  } catch (_) {
    notify(isPrev ? 'Autosave (vorher) Laden fehlgeschlagen' : 'Autosave Laden fehlgeschlagen', 'bad');
  }
  return false;
}

function loadGame(slot = null) {
  const s = clampSaveSlot(slot ?? getActiveSaveSlot());
  try {
    const raw = getRawSaveForSlot(s);
    if (!raw) {
      notify(`Slot ${s} ist leer`, 'bad');
      return;
    }
    const data = JSON.parse(raw);
    if (data.v != null && data.v > SAVE_VER) {
      notify('Spielstand von neuerer Version — bitte Seite aktualisieren', 'bad');
      return;
    }
    if (applyState(data)) {
      setActiveSaveSlot(s);
      const meta = readSaveMeta();
      meta[String(s)] = makeMetaFromData(data);
      writeSaveMeta(meta);
      notify(`📂 Spielstand geladen aus Slot ${s}`, 'good', { force: true });
      showBanner(`📂 Slot ${s} geladen`, '#3fb950', 70);
    }
  } catch (e) {
    notify('Laden fehlgeschlagen', 'bad');
  }
}

function tryAutoLoadGame() {
  migrateLegacySaveToSlots();
  const autosaveRaw = getRawAutosave();
  if (autosaveRaw) {
    try {
      const autosaveData = JSON.parse(autosaveRaw);
      if (!(autosaveData.v != null && autosaveData.v > SAVE_VER)) {
        const ok = applyState(autosaveData);
        if (ok) {
          writeAutosaveMeta(makeMetaFromData(autosaveData));
          notify('📂 Spielstand automatisch geladen (Autosave)', 'good');

          return true;
        }
      }
    } catch (_) {}
  }
  const autosavePrevRaw = getRawAutosavePrev();
  if (autosavePrevRaw) {
    try {
      const autosavePrevData = JSON.parse(autosavePrevRaw);
      if (!(autosavePrevData.v != null && autosavePrevData.v > SAVE_VER)) {
        const ok = applyState(autosavePrevData);
        if (ok) {
          writeAutosavePrevMeta(makeMetaFromData(autosavePrevData));
          notify('📂 Spielstand automatisch geladen (Autosave vorher)', 'good');

          return true;
        }
      }
    } catch (_) {}
  }
  const primary = clampSaveSlot(getActiveSaveSlot());
  const order = [primary];
  for (let i = 1; i <= SAVE_SLOT_COUNT; i++) if (i !== primary) order.push(i);
  try {
    for (const s of order) {
      const raw = getRawSaveForSlot(s);
      if (!raw) continue;
      let data;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        continue;
      }
      if (data.v != null && data.v > SAVE_VER) continue;
      let ok = false;
      try {
        ok = applyState(data);
      } catch (e) {
        continue;
      }
      if (!ok) continue;
      setActiveSaveSlot(s);
      notify(`📂 Spielstand automatisch geladen (Slot ${s})`, 'good');

      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}

function showContractExpiredBanner() {}
function showSaveSlots(mode = 'both') {
  const m = mode === 'save' || mode === 'load' ? mode : 'both';
  const active = clampSaveSlot(getActiveSaveSlot());
  const autosave = getAutosaveInfo();
  const autosavePrev = getAutosavePrevInfo();
  const rows = [];
  const autosaveLoadBtn = autosave.has
    ? `<button onclick="if(loadAutosave('current'))closeModal()" style="padding:4px 8px;background:#10321f;border:1px solid #2ea043;color:#b7f7c7;border-radius:4px;cursor:pointer">📂 Laden</button>`
    : `<button disabled style="padding:4px 8px;background:#1a1f26;border:1px solid #30363d;color:#6e7681;border-radius:4px;cursor:not-allowed">📂 Leer</button>`;
  const autosavePrevLoadBtn = autosavePrev.has
    ? `<button onclick="if(loadAutosave('prev'))closeModal()" style="padding:4px 8px;background:#10321f;border:1px solid #2ea043;color:#b7f7c7;border-radius:4px;cursor:pointer">📂 Laden</button>`
    : `<button disabled style="padding:4px 8px;background:#1a1f26;border:1px solid #30363d;color:#6e7681;border-radius:4px;cursor:not-allowed">📂 Leer</button>`;
  rows.push(
    `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #2d333b">
      <div>
        <div><b>Autosave</b> <span style="color:#8b949e">· ${autosave.date}</span></div>
        <div style="font-size:11px;color:#9fb3c8">${escHtml(autosave.desc)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${autosaveLoadBtn}</div>
    </div>`,
  );
  rows.push(
    `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #2d333b">
      <div>
        <div><b>Autosave (vorher)</b> <span style="color:#8b949e">· ${autosavePrev.date}</span></div>
        <div style="font-size:11px;color:#9fb3c8">${escHtml(autosavePrev.desc)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${autosavePrevLoadBtn}</div>
    </div>`,
  );
  for (let s = 1; s <= SAVE_SLOT_COUNT; s++) {
    const inf = getSaveSlotInfo(s);
    const activeBadge = s === active ? `<span style="color:#58a6ff;font-size:10px"> (aktiv)</span>` : '';
    const saveBtn = `<button onclick="saveGame(${s});closeModal()" style="padding:4px 8px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;border-radius:4px;cursor:pointer">💾 Speichern</button>`;
    const loadBtn = inf.has
      ? `<button onclick="loadGame(${s});closeModal()" style="padding:4px 8px;background:#10321f;border:1px solid #2ea043;color:#b7f7c7;border-radius:4px;cursor:pointer">📂 Laden</button>`
      : `<button disabled style="padding:4px 8px;background:#1a1f26;border:1px solid #30363d;color:#6e7681;border-radius:4px;cursor:not-allowed">📂 Leer</button>`;
    const setActiveBtn = `<button onclick="setActiveSaveSlot(${s});showSaveSlots('${m}')" style="padding:4px 8px;background:#1f2430;border:1px solid #4b5563;color:#d1d5db;border-radius:4px;cursor:pointer">⭐ Aktiv</button>`;
    const actions =
      m === 'save'
        ? `${saveBtn} ${setActiveBtn}`
        : m === 'load'
          ? `${loadBtn} ${setActiveBtn}`
          : `${saveBtn} ${loadBtn} ${setActiveBtn}`;
    rows.push(
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #2d333b">
        <div>
          <div><b>Slot ${s}</b>${activeBadge} <span style="color:#8b949e">· ${inf.date}</span></div>
          <div style="font-size:11px;color:#9fb3c8">${escHtml(inf.desc)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${actions}</div>
      </div>`,
    );
  }
  document.getElementById('modal-title').textContent = '💾 Speicherstände';
  document.getElementById('modal-body').innerHTML =
    `<div class="pairs"><button onclick="exportSave()">JSON exportieren</button><button onclick="showJsonImportModal()">JSON importieren</button></div><div style="font-size:11px;color:#8b949e;margin-bottom:8px">Strg+S/L nutzt den aktiven Slot (${active}). Autosave wird monatlich geschrieben; „Autosave (vorher)“ bleibt als Rollback erhalten.</div>
     ${rows.join('')}`;
  document.getElementById('modal-bg').classList.add('open');
}

function makeHealthReportForDump() {
  const zoneKeyFor = (bld) => {
    if (bld && bld._fireIsReal && bld._fireComp != null) return `f:${bld._fireComp}`;
    if (bld && bld._islandComp != null) return `i:${bld._islandComp}`;
    return `b:${bld?.id ?? '?'}`;
  };
  const zoneLabelFor = (key) => {
    if (!key) return 'unbekannt';
    if (key.startsWith('f:')) return `Brandabschnitt ${key.slice(2)}`;
    if (key.startsWith('i:')) return `Bauinsel ${key.slice(2)}`;
    return `Einzelgebäude ${key.slice(2)}`;
  };
  const bldRef = (bld) => {
    if (!bld) return '?';
    return `${bld.type}#${bld.id}@${bld.x},${bld.y}`;
  };
  const summarizeZones = (buildings, limit = 10) => {
    const m = new Map();
    for (const bld of buildings) {
      const zKey = zoneKeyFor(bld);
      let z = m.get(zKey);
      if (!z) {
        z = { key: zKey, label: zoneLabelFor(zKey), buildings: [] };
        m.set(zKey, z);
      }
      z.buildings.push({
        ref: bldRef(bld),
        id: bld.id,
        type: bld.type,
        status: bld.status || 'ok',
        age: bld.age || 0,
        contractId: bld.contractId ?? null,
      });
    }
    return [...m.values()]
      .sort((a, b) => b.buildings.length - a.buildings.length)
      .slice(0, limit)
      .map((z) => ({
        key: z.key,
        label: z.label,
        count: z.buildings.length,
        buildings: z.buildings,
      }));
  };

  const alive = g.buildings.filter((b) => b && b.status !== 'destroyed');
  const topOldContractRacks = alive
    .filter((b) => b.type === 'rack' && !!b.contractId)
    .map((b) => {
      const mc = maintConfig(b.type);
      const age = b.age || 0;
      const overdue = Math.max(0, age - mc.warn);
      const failChance = overdue > 0 ? Math.min(overdue * mc.rate * difficultyCfg().failMult, mc.cap) : 0;
      const c = contractById(b.contractId);
      return {
        ref: bldRef(b),
        id: b.id,
        ageMonths: age,
        maintWarnMonths: mc.warn,
        maintOverdueMonths: overdue,
        maintFailChance: Math.round(failChance * 1000) / 1000,
        status: b.status || 'ok',
        contract: {
          id: b.contractId,
          name: c?.name || null,
          remainingMonths: c?.remaining ?? null,
        },
      };
    })
    .sort((a, b) => b.ageMonths - a.ageMonths)
    .slice(0, 10);

  const noNocTargets = alive.filter((b) => {
    if (b.type === 'noc' || b.type === 'sprinkler') return false;
    const d = B[b.type];
    const relevant = !!(b.contractId || d?.powerGen || d?.cooling || b.type === 'mmr');
    if (!relevant) return false;
    return !nocForBld(b);
  });
  const noSprinkCritical = criticalFireWatchMissing(true).filter((b) => b.status !== 'destroyed');
  const noSprinkContractIt = alive.filter((b) => {
    const d = B[b.type];
    if (!d || d.cat !== 'it') return false;
    if (!b.contractId) return false;
    return !sprinklerCoversBld(b, true);
  });

  return {
    summary: {
      speed: g.speedLbl,
      tickMs: g.tickMs,
      paused: !!g.paused,
      topOldContractRacksCount: topOldContractRacks.length,
      noNocRelevantBuildings: noNocTargets.length,
      noSprinkCriticalBuildings: noSprinkCritical.length,
      noSprinkContractItBuildings: noSprinkContractIt.length,
    },
    topOldContractRacks,
    noNocZones: summarizeZones(noNocTargets, 10),
    noSprinklerCriticalZones: summarizeZones(noSprinkCritical, 10),
    noSprinklerContractItZones: summarizeZones(noSprinkContractIt, 10),
  };
}

function makeStateDumpObject() {
  const hx = g.hx,
    hy = g.hy;
  const hasHover = hx >= 0 && hy >= 0;
  const hk = hasHover ? `${hx},${hy}` : null;
  const hBid = hasHover ? (g.bCell[hk] ?? null) : null;
  const hBld = hBid != null ? g.buildings.find((b) => b.id === hBid) : null;
  const hType = hBld ? B[hBld.type] : null;
  const powerUF = ufPct();
  const eh = g.eventHistory || [];
  const recentEvents = eh.filter((e) => e && e.kind === 'event').slice(-30);
  const recentChecks = eh.filter((e) => e && e.kind === 'check').slice(-60);
  const eventCounts = { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 };
  for (const e of recentEvents) {
    if (e && e.type && eventCounts[e.type] != null) eventCounts[e.type]++;
  }
  return {
    dumpVersion: 1,
    createdAt: new Date().toISOString(),
    meta: {
      dcName: sanitizeDcName(g.dcName),
      difficulty: g.difficulty,
      month: g.month,
      year: g.year,
      dateLabel: fDate(),
      money: g.money,
      map: { GW, GH, unlockedW: g.unlockedW, unlockedH: g.unlockedH },
      capacities: {
        power: { used: pUsed(), cap: pCap() },
        cooling: { used: cUsed(), cap: cCap() },
      },
      uf: { power: powerUF[0], cooling: powerUF[1], distribution: powerUF[2] },
      active: { contracts: g.contracts.length, offers: g.offers.length, buildings: g.buildings.length },
      eventDebug: {
        lastIncidentTypeMonthAbs: g.lastIncidentTypeMonthAbs || null,
        recentEventCounts: eventCounts,
        recentChecks,
        recentEvents,
      },
      healthReport: makeHealthReportForDump(),
    },
    hover: !hasHover
      ? null
      : {
          tile: { x: hx, y: hy, key: hk },
          floor: !!g.floor[hk],
          pWire: !!g.pWire[hk],
          cWire: !!g.cWire[hk],
          bWall: !!g.bWall[hk],
          bDuct: !!g.bDuct[hk],
          pReach: g.pReach.has(hk),
          pExt: g.pExt.has(hk),
          cReach: g.cReach.has(hk),
          cExt: g.cExt.has(hk),
          building: !hBld
            ? null
            : {
                id: hBld.id,
                type: hBld.type,
                name: hType.name,
                status: hBld.status || 'ok',
                contractId: hBld.contractId ?? null,
                powerOK: isPowered(hBld),
                coolOK: isCooled(hBld),
                fireComp: hBld._fireComp ?? null,
                islandComp: hBld._islandComp ?? null,
                fireIsReal: !!hBld._fireIsReal,
              },
        },
    state: serializeState(),
  };
}

async function copyStateDump() {
  const dumpObj = makeStateDumpObject();
  const text = JSON.stringify(dumpObj, null, 2);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      notify('📋 State-Dump in Zwischenablage kopiert', 'good');
      return;
    }
  } catch (_) {}
  // Fallback fuer Umgebungen ohne Clipboard-Rechte.
  const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  document.getElementById('modal-title').textContent = '📋 State-Dump';
  document.getElementById('modal-body').innerHTML =
    `<div style="margin-bottom:6px;color:#6e7681">Clipboard blockiert. Bitte Text unten kopieren und senden:</div>
     <textarea id="dump-fallback-ta" style="width:100%;height:260px;font-family:monospace;font-size:11px">${safe}</textarea>`;
  document.getElementById('modal-bg').classList.add('open');
  setTimeout(() => {
    const ta = document.getElementById('dump-fallback-ta');
    if (ta) {
      ta.focus();
      ta.select();
    }
  }, 20);
}

function stateFromImportedJson(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (obj.state && typeof obj.state === 'object') return obj.state; // Dump-Format
  if (obj.v != null && obj.floor && obj.buildings) return obj; // direkter State
  return null;
}

function importStateFromJsonText(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch (_) {
    notify('JSON ungültig', 'bad');
    return false;
  }
  const state = stateFromImportedJson(obj);
  if (!state) {
    notify('Unbekanntes JSON-Format (erwarte Dump mit "state" oder direkten State)', 'bad');
    return false;
  }
  if (state.v != null && state.v > SAVE_VER) {
    notify('JSON stammt aus neuerer Version — bitte Seite aktualisieren', 'bad');
    return false;
  }
  if (!applyState(state)) {
    notify('JSON konnte nicht angewendet werden', 'bad');
    return false;
  }
  notify('🧪 JSON-Spielstand geladen', 'good');
  return true;
}

function onJsonImportFile(ev) {
  const file = ev?.target?.files?.[0];
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    const txt = String(fr.result || '');
    const ta = document.getElementById('json-import-ta');
    if (ta) ta.value = txt;
  };
  fr.onerror = () => notify('Datei konnte nicht gelesen werden', 'bad');
  fr.readAsText(file);
}

function loadStateFromJsonInput() {
  const ta = document.getElementById('json-import-ta');
  const txt = ta ? ta.value.trim() : '';
  if (!txt) {
    notify('Kein JSON eingefügt', 'bad');
    return;
  }
  if (importStateFromJsonText(txt)) closeModal();
}

function showJsonImportModal() {
  document.getElementById('modal-title').textContent = '🧪 Spielstand importieren';
  document.getElementById('modal-body').innerHTML =
    `<div style="color:#8b949e;font-size:11px;margin-bottom:8px">
      Unterstützt: kompletter Dump (<code>{"state":...}</code>) oder direkter Save-State.
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <label style="padding:6px 10px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;border-radius:5px;cursor:pointer">
        📄 Datei wählen
        <input id="json-import-file" type="file" accept=".json,application/json" onchange="onJsonImportFile(event)" style="display:none">
      </label>
      <button onclick="loadStateFromJsonInput()" style="padding:6px 10px;background:#10321f;border:1px solid #2ea043;color:#b7f7c7;border-radius:5px;cursor:pointer">📂 JSON laden</button>
    </div>
    <textarea id="json-import-ta" spellcheck="false" style="width:100%;height:260px;font-family:monospace;font-size:11px"></textarea>`;
  document.getElementById('modal-bg').classList.add('open');
}

function refreshXY() {}
// ═══════════════════════════════════════════════════════
//  TILE PLACEMENT
// ═══════════════════════════════════════════════════════
function placeTile(tool, x, y) {
  const t = normalizeFloorTool(tool);
  if (x < 0 || y < 0 || x >= GW || y >= GH) return false;
  if (x >= g.unlockedW || y >= g.unlockedH) return false;
  const k = `${x},${y}`;
  if (t === 'floor') {
    const tone = floorToneFromTool(tool);
    const tileCost = (TT[tool] && TT[tool].cost) || TT.floor.cost;
    if (!g.floor[k]) {
      if (g.money < tileCost) return false;
      g.floor[k] = true;
      g.money -= tileCost;
    } else {
      const curTone = (g.floorTone && g.floorTone[k]) || 'neutral';
      if (curTone === tone) return false;
    }
    if (!g.floorTone) g.floorTone = {};
    g.floorTone[k] = tone;
    markStaticLayerDirty();
    return true;
  }
  if (t === 'pwire') {
    if (!g.floor[k] || g.pWire[k]) return false;
    const needsOpen = !!(g.bWall[k] && !g.bDuct[k]);
    const total = TT.pwire.cost + (needsOpen ? TT.bduct.cost : 0);
    if (g.money < total) return false;
    if (needsOpen) g.bDuct[k] = true;
    if (introModeActive()) g.introSpendPwire += total;
    g.pWire[k] = true;
    g.money -= total;
    markStaticLayerDirty();
    return true;
  }
  if (t === 'cwire') {
    if (!g.floor[k] || g.cWire[k]) return false;
    const needsOpen = !!(g.bWall[k] && !g.bDuct[k]);
    const total = TT.cwire.cost + (needsOpen ? TT.bduct.cost : 0);
    if (g.money < total) return false;
    if (needsOpen) g.bDuct[k] = true;
    if (introModeActive()) g.introSpendCwire += total;
    g.cWire[k] = true;
    g.money -= total;
    markStaticLayerDirty();
    return true;
  }
  if (t === 'bwall') {
    if (!g.floor[k] || g.bWall[k]) return false;
    if (g.bCell[k] !== undefined) return false;
    const needsOpen = !!((g.pWire[k] || g.cWire[k]) && !g.bDuct[k]);
    const total = TT.bwall.cost + (needsOpen ? TT.bduct.cost : 0);
    if (g.money < total) return false;
    g.bWall[k] = true;
    if (needsOpen) g.bDuct[k] = true;
    g.money -= total;
    markStaticLayerDirty();
    return true;
  }
  return false;
}

function canPlace(type, x, y) {
  const d = B[type];
  if (x < 0 || y < 0 || x + d.w > GW || y + d.h > GH) return false;
  if (x + d.w > g.unlockedW || y + d.h > g.unlockedH) return false;
  // Klima-Neubau sperren, solange eine Klimaeinheit mit Ausfall offen ist.
  if ((type === 'crac' || type === 'wcrac' || type === 'ctower') && hasBrokenCoolingUnit()) return false;
  // Keine Löschanlagen während eines aktiven Brands — Cheat-Prevention
  if (type === 'sprinkler' && g.buildings.some((b) => b.status === 'fire')) return false;
  // Inert-Löschgas nur in echten Brandabschnitten (Insel muss mind. eine Brandwand enthalten).
  if (type === 'sprinkler' && (g.sprinkPlaceLv | 0) === 2) {
    const k = `${x},${y}`;
    const islandId = g.floorIsland?.[k];
    if (!islandId || !g.islandHasWall?.[islandId]) return false;
  }
  if (
    type === 'sales_office' &&
    g.buildings.some((b) => b.type === 'sales_office' && b.status !== 'destroyed')
  )
    return false;
  for (let dy = 0; dy < d.h; dy++)
    for (let dx = 0; dx < d.w; dx++) {
      const k = `${x + dx},${y + dy}`;
      if (!g.floor[k]) return false;
      if (g.bWall[k]) return false;
      if (g.bCell[k] !== undefined) return false;
    }
  return true;
}

function placeBuilding(type, x, y) {
  if (!canPlace(type, x, y)) return false;
  const cost = type === 'sprinkler' ? sprinkCumCost(g.sprinkPlaceLv) : B[type].cost;
  if (introModeActive()) {
    if (type === 'utility' && g.buildings.filter((b) => b.type === 'utility').length >= INTRO_MAX_TRAFO)
      return false;
    if (type === 'rack' && g.buildings.filter((b) => b.type === 'rack').length >= INTRO_MAX_RACKS)
      return false;
    if (type === 'mmr' && g.buildings.filter((b) => b.type === 'mmr').length >= INTRO_MAX_MMR) return false;
    if (
      (type === 'crac' || type === 'wcrac' || type === 'ctower') &&
      g.introSpendCoolBuild + cost > INTRO_MAX_COOL_BUILD_SPEND
    )
      return false;
  }
  if (g.money < cost) return false;
  g.money -= cost;
  if (introModeActive() && (type === 'crac' || type === 'wcrac' || type === 'ctower'))
    g.introSpendCoolBuild += cost;
  const id = g.idCtr++;
  const bld = { id, type, x, y, contractId: null, hp: 100, age: 0 };
  if (type === 'generator') bld.fuel = 1;
  if (type === 'sprinkler' && g.sprinkPlaceLv > 0) bld.sprinkLevel = g.sprinkPlaceLv;
  g.buildings.push(bld);
  markBuildingsRenderDirty();
  markStaticLayerDirty();
  const d = B[type];
  for (let dy = 0; dy < d.h; dy++) for (let dx = 0; dx < d.w; dx++) g.bCell[`${x + dx},${y + dy}`] = id;
  if (!batchPlacing) recompute();
  return true;
}

// ═══════════════════════════════════════════════════════
//  DRAG PLAN
// ═══════════════════════════════════════════════════════
function getDragPlan(tool, sx, sy, ex, ey) {
  const x0 = Math.min(sx, ex),
    x1 = Math.max(sx, ex);
  const y0 = Math.min(sy, ey),
    y1 = Math.max(sy, ey);
  const plan = [];
  if (TT[tool] || tool === '__xcmass') {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) plan.push({ x, y });
  } else if (B[tool]) {
    const d = B[tool];
    for (let y = y0; y + d.h - 1 <= y1; y += d.h)
      for (let x = x0; x + d.w - 1 <= x1; x += d.w) plan.push({ x, y });
    if (!plan.length) plan.push({ x: x0, y: y0 });
  }
  return plan;
}

/** Wie drawPreview: gültige Platzierungen zählen → Gesamtkosten (Aufziehen). */
function placementPreviewMeta(tool, sx, sy, ex, ey) {
  const plan = getDragPlan(tool, sx, sy, ex, ey);
  const t = normalizeFloorTool(tool);
  if (tool === '__xcmass') {
    const cands = xcMassCandidatesForPlan(plan);
    const total = cands.reduce((s, b) => s + xcCost(b), 0);
    const unit = cands.length ? Math.round(total / cands.length) : 0;
    return {
      plan,
      okCount: cands.length,
      total,
      unit,
      openingCount: 0,
      openingExtra: 0,
      affordable: g.money >= total,
    };
  }
  let okCount = 0;
  let openingCount = 0;
  let floorNewCount = 0;
  let floorRecolorCount = 0;
  for (const { x, y } of plan) {
    if (canPlaceInPlan(tool, x, y)) {
      okCount++;
      const k = `${x},${y}`;
      if (t === 'floor') {
        if (!g.floor[k]) floorNewCount++;
        else floorRecolorCount++;
      }
      if ((tool === 'pwire' || tool === 'cwire') && g.bWall[k] && !g.bDuct[k]) openingCount++;
      if (tool === 'bwall' && (g.pWire[k] || g.cWire[k]) && !g.bDuct[k]) openingCount++;
    }
  }
  let unit = 0;
  if (TT[tool]) unit = TT[tool].cost;
  else if (B[tool]) unit = tool === 'sprinkler' ? sprinkCumCost(g.sprinkPlaceLv) : B[tool].cost;
  const openingExtra = openingCount * TT.bduct.cost;
  const total = (t === 'floor' ? floorNewCount : okCount) * unit + openingExtra;
  return {
    plan,
    okCount,
    total,
    unit,
    openingCount,
    openingExtra,
    floorNewCount,
    floorRecolorCount,
    affordable: g.money >= total,
  };
}

function openingTilesForPlan(tool, plan) {
  if (tool !== 'pwire' && tool !== 'cwire' && tool !== 'bwall') return [];
  const out = [];
  for (const { x, y } of plan) {
    if (!canPlaceInPlan(tool, x, y)) continue;
    const k = `${x},${y}`;
    if ((tool === 'pwire' || tool === 'cwire') && g.bWall[k] && !g.bDuct[k]) out.push({ x, y });
    if (tool === 'bwall' && (g.pWire[k] || g.cWire[k]) && !g.bDuct[k]) out.push({ x, y });
  }
  return out;
}

let _modalConfirmOnYes = null;
let _showNewGameAfterIntroClose = false;
function resetModalChrome() {
  const btn = document.getElementById('modal-close');
  if (!btn) return;
  btn.style.display = 'block';
  btn.textContent = 'OK';
}
function showConfirmModal(title, bodyHtml, yesLabel, noLabel, onYes) {
  _modalConfirmOnYes = onYes || null;
  const yLbl = yesLabel || 'Bestätigen';
  const nLbl = noLabel || 'Abbrechen';
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = `${bodyHtml}
<div style="display:flex;gap:8px;margin-top:14px;margin-bottom:10px">
  <button onclick="acceptModalConfirm()" style="flex:1;padding:8px 10px;background:linear-gradient(to bottom,#2db850,#1a9e3a);border:1px solid #14802c;color:#fff;border-radius:5px;cursor:pointer;font-weight:700">${yLbl}</button>
  <button onclick="cancelModalConfirm()" style="flex:1;padding:8px 10px;background:linear-gradient(to bottom,#e83030,#c81818);border:1px solid #a01010;color:#fff;border-radius:5px;cursor:pointer;font-weight:700">${nLbl}</button>
</div>`;
  const closeBtn = document.getElementById('modal-close');
  if (closeBtn) closeBtn.style.display = 'none';
  document.getElementById('modal-bg').classList.add('open');
}
function acceptModalConfirm() {
  const fn = _modalConfirmOnYes;
  _modalConfirmOnYes = null;
  if (typeof fn === 'function') fn();
  closeModal();
}
function cancelModalConfirm() {
  _modalConfirmOnYes = null;
  resetModalChrome();
  closeModal();
}

function canPlaceInPlan(tool, x, y) {
  const t = normalizeFloorTool(tool);
  if (x < 0 || y < 0 || x >= GW || y >= GH) return false;
  if (x >= g.unlockedW || y >= g.unlockedH) return false;
  if (!introLayoutAllows(tool, x, y)) return false;
  const k = `${x},${y}`;
  if (t === '__xcmass') {
    const bid = g.bCell[k];
    if (bid === undefined) return false;
    const bld = g.buildings.find((b) => b.id === bid);
    return isXCMassEligible(bld);
  }
  if (t === 'floor') {
    const targetTone = floorToneFromTool(tool);
    const curTone = (g.floorTone && g.floorTone[k]) || 'neutral';
    return !g.floor[k] || curTone !== targetTone;
  }
  if (t === 'pwire') return !!g.floor[k] && !g.pWire[k];
  if (t === 'cwire') return !!g.floor[k] && !g.cWire[k];
  if (t === 'bwall') return !!g.floor[k] && !g.bWall[k] && g.bCell[k] === undefined;
  if (B[t]) return canPlace(t, x, y);
  return false;
}

function hasBrokenCoolingUnit() {
  return g.buildings.some((b) => {
    const d = B[b.type];
    return !!(d && d.cooling && b.status === 'broken');
  });
}

function firstBrokenCoolingUnit() {
  return (
    g.buildings.find((b) => {
      const d = B[b.type];
      return !!(d && d.cooling && b.status === 'broken');
    }) || null
  );
}

function repairStepForBuilding(bld, overtime = false) {
  // Klima-Reparaturen deutlich langsamer als IT/Support-Reparaturen.
  const isCoolingRepair = !!B[bld?.type]?.cooling;
  const base = isCoolingRepair ? 0.0035 : 0.04;
  return overtime ? base * 3 : base;
}

let batchPlacing = false;
function execPlanNow(tool, plan) {
  if (g.campus?.defeated) return;
  const paid = g.money,
    before = g.buildings.length;
  batchPlacing = true;
  try {
    buildBatch(
      tool,
      plan.filter((p) => introLayoutAllows(tool, p.x, p.y)),
    );
  } finally {
    batchPlacing = false;
  }
  if (g.money !== paid || g.buildings.length !== before) showBuildEffect(plan, paid - g.money);
}
function buildBatch(tool, plan) {
  if (introModeActive()) {
    if (!introToolAllowedNow(tool)) {
      const step = introCurrentStep();
      notify(`🎓 Intro: Erst Schritt „${step?.label || 'aktueller Schritt'}“ abschließen.`, 'bad');
      updateUI();
      return;
    }
    // Doppelboden im Intro nicht hart deckeln: Fortschritt ja, Frust-Sperre nein.
    if (B[tool]) {
      if (tool === 'utility' && g.buildings.filter((b) => b.type === 'utility').length >= INTRO_MAX_TRAFO) {
        notify(`🎓 Intro: Maximal ${INTRO_MAX_TRAFO} Trafo im Intro.`, 'bad');
        updateUI();
        return;
      }
      if (tool === 'rack' && g.buildings.filter((b) => b.type === 'rack').length >= INTRO_MAX_RACKS) {
        notify(`🎓 Intro: Maximal ${INTRO_MAX_RACKS} Racks im Intro.`, 'bad');
        updateUI();
        return;
      }
      if (tool === 'mmr' && g.buildings.filter((b) => b.type === 'mmr').length >= INTRO_MAX_MMR) {
        notify(`🎓 Intro: Maximal ${INTRO_MAX_MMR} MMR im Intro.`, 'bad');
        updateUI();
        return;
      }
      if (tool === 'noc' && g.buildings.filter((b) => b.type === 'noc').length >= INTRO_MAX_NOC) {
        notify(`🎓 Intro: Maximal ${INTRO_MAX_NOC} NOC im Intro.`, 'bad');
        updateUI();
        return;
      }
      if (
        (tool === 'crac' || tool === 'wcrac' || tool === 'ctower') &&
        g.introSpendCoolBuild >= INTRO_MAX_COOL_BUILD_SPEND
      ) {
        notify(`🎓 Intro: Klima-Bau-Budget erreicht (${fm(INTRO_MAX_COOL_BUILD_SPEND)}).`, 'bad');
        updateUI();
        return;
      }
    }
  }
  if (tool === '__xcmass') {
    const cands = xcMassCandidatesForPlan(plan);
    if (!cands.length) {
      notify('Keine XC-fähigen Rack/Cage im Raster (MMR-Reichweite prüfen)', 'bad');
      updateUI();
      return;
    }
    const total = cands.reduce((s, b) => s + xcCost(b), 0);
    if (g.money < total) {
      notifyInsufficientFunds(total, 'XC-Raster');
      updateUI();
      return;
    }
    let n = 0,
      spent = 0;
    for (const b of cands) {
      const cost = xcCost(b);
      if (g.money < cost) break;
      g.money -= cost;
      b.xcEnabled = true;
      n++;
      spent += cost;
    }
    if (n > 0) {
      sfxEventGood();
      notify(`🔌 XC-Raster: ${n} Port(s) aktiviert · ${fm(spent)}`, 'good');
      updateUI();
    } else {
      notify('Keine XC-Ports aktiviert', 'bad');
      updateUI();
    }
    return;
  }
  if (TT[tool]) {
    let placeable = 0;
    let minCost = Infinity;
    for (const { x, y } of plan) {
      if (!canPlaceInPlan(tool, x, y)) continue;
      placeable++;
      const k = `${x},${y}`;
      const extra =
        ((tool === 'pwire' || tool === 'cwire') && g.bWall[k] && !g.bDuct[k]) ||
        (tool === 'bwall' && (g.pWire[k] || g.cWire[k]) && !g.bDuct[k])
          ? TT.bduct.cost
          : 0;
      minCost = Math.min(minCost, TT[tool].cost + extra);
    }
    if (placeable > 0 && g.money < minCost && normalizeFloorTool(tool) !== 'floor') {
      notifyInsufficientFunds(minCost, TT[tool].name);
      updateUI();
      return;
    }
  } else if (B[tool]) {
    if ((tool === 'crac' || tool === 'wcrac' || tool === 'ctower') && hasBrokenCoolingUnit()) {
      const broken = firstBrokenCoolingUnit();
      notify(
        `❄ Kühl-Neubau gesperrt: erst ${broken ? bldRefText(broken) : 'ausgefallenes Klimagerät'} reparieren.`,
        'bad',
      );
      updateUI();
      return;
    }
    if (tool === 'sprinkler' && g.buildings.some((b) => b.status === 'fire')) {
      notify('🔥 Löschanlage kann während eines aktiven Brands nicht platziert werden!', 'bad');
      updateUI();
      return;
    }
    const unitCost = tool === 'sprinkler' ? sprinkCumCost(g.sprinkPlaceLv) : B[tool].cost;
    let placeable = 0;
    for (const { x, y } of plan) {
      if (canPlace(tool, x, y)) placeable++;
    }
    if (placeable > 0 && g.money < unitCost) {
      notifyInsufficientFunds(unitCost, B[tool].name);
      updateUI();
      return;
    }
  }

  let n = 0;
  if (TT[tool]) {
    for (const { x, y } of plan) {
      if (placeTile(tool, x, y)) n++;
    }
  } else if (B[tool]) {
    const unitCost = tool === 'sprinkler' ? sprinkCumCost(g.sprinkPlaceLv) : B[tool].cost;
    for (const { x, y } of plan) {
      if (g.money < unitCost) break;
      if (placeBuilding(tool, x, y)) n++;
    }
  }
  if (n > 0) {
    sfxPlace();
    recompute();
    notify(`${n}× ${B[tool]?.name || TT[tool]?.name} platziert`, 'good');
    if (kidsFunMomentsOn()) {
      const isInfra = !!TT[tool];
      const per = isInfra ? 10 : 40;
      const rawBonus = n * per;
      const bonus = Math.min(5000, Math.max(120, rawBonus));
      g.money += bonus;
      notify(`🎉 Bau-Bonus: +${fm(bonus)}`, 'good');
      spawnBurst(canvas.width * 0.52, canvas.height * 0.36, '#3fb950', 10);
    }
    updateKidsMilestones();
    updateUI();
    // IT-Gebäude gebaut → Angebote neu prüfen (Verfügbarkeit/Buttons aktualisieren)
    if (B[tool] && (B[tool].cat === 'it' || B[tool].cat === 'network')) updateOffersUI();
  } else {
    // Spezifische Fehlermeldung je Gebäudetyp
    if (
      B[tool] &&
      tool === 'sales_office' &&
      g.buildings.some((b) => b.type === 'sales_office' && b.status !== 'destroyed')
    ) {
      notify('⚠ Sales Office bereits vorhanden — nur 1 pro Rechenzentrum erlaubt', 'bad');
    } else {
      notify('Keine gültige Platzierung möglich (Fläche/Kapital prüfen)', 'bad');
    }
    updateUI();
  }
}

function execPlan(tool, plan) {
  const openings = openingTilesForPlan(tool, plan);
  if (openings.length) {
    const sample = openings
      .slice(0, 4)
      .map((p) => `${p.x}/${p.y}`)
      .join(', ');
    const suffix = openings.length > 4 ? ` … +${openings.length - 4} weitere` : '';
    const totalOpen = openings.length * TT.bduct.cost;
    showConfirmModal(
      '🧱 Brandabschnitt-Öffnung',
      `Brandabschnitt-Öffnung an <b>${openings.length}</b> Kachel(n) nötig:<br><span style="color:#9fb3c8">${sample}${suffix}</span><br><br>Zusätzliche Kosten: <b>${fm(totalOpen)}</b><br>Jetzt bauen?`,
      'Bauen',
      'Abbrechen',
      () => execPlanNow(tool, plan),
    );
    return;
  }
  execPlanNow(tool, plan);
}

// ═══════════════════════════════════════════════════════
//  DEMOLISH
// ═══════════════════════════════════════════════════════
// Gibt Rückerstattung zurück (kann negativ sein = Abbruchkosten)
function demolishRefund(bld) {
  const base = B[bld.type].cost;
  if (bld.status === 'destroyed') return -Math.round(base * 0.1); // Abbruchkosten
  if (bld.status === 'broken') return Math.round(base * 0.15); // Schrottpreis
  return Math.round(base * 0.3); // Normal
}
function demolishRefundLabel(bld) {
  if (bld.status === 'destroyed') return `Abbruchkosten (${fm(-demolishRefund(bld))})`;
  if (bld.status === 'broken') return `15% Schrottpreis (${fm(demolishRefund(bld))})`;
  return `30% Rückerstattung (${fm(demolishRefund(bld))})`;
}

/** Gibt xcEnabled-Gebäude zurück, die nach Abriss von mmrId kein anderes MMR mehr haben. */
function xcOrphanedBy(mmrId) {
  return g.buildings.filter((b) => {
    if (!b.xcEnabled) return false;
    if (!mmrInRange(b)) return false; // liegt nicht mal im aktuellen MMR
    // Hat es noch ein anderes aktives MMR?
    const d = B[b.type];
    const cx = b.x + d.w / 2,
      cy = b.y + d.h / 2;
    return !g.buildings.some((m) => {
      if (m.id === mmrId || m.type !== 'mmr') return false;
      if (m.status === 'destroyed' || m.status === 'broken') return false;
      const r = B.mmr.connectivityRadius;
      return Math.abs(m.x + B.mmr.w / 2 - cx) <= r && Math.abs(m.y + B.mmr.h / 2 - cy) <= r;
    });
  });
}

function ensureStarterEntrance() {
  // Startkachel 0,0 hat immer Doppelboden; Entrance bleibt rein visuelle Markierung.
  const k = '0,0';
  if (!g.floor[k]) {
    g.floor[k] = true;
    markStaticLayerDirty();
  }
  if (!g.floorTone) g.floorTone = {};
  if (!g.floorTone[k]) g.floorTone[k] = 'neutral';
  return true;
}

function tileNearActiveFire(x, y, r = DEMOLISH_FIRE_BLOCK_RADIUS) {
  for (const b of g.buildings) {
    if (b.status !== 'fire') continue;
    const d = B[b.type];
    // Abstand Tile -> Gebäude-Rechteck (Chebyshev)
    const dx = Math.max(0, b.x - x, x - (b.x + d.w - 1));
    const dy = Math.max(0, b.y - y, y - (b.y + d.h - 1));
    if (Math.max(dx, dy) <= r) return true;
  }
  return false;
}

function demolish(x, y) {
  if (tileNearActiveFire(x, y)) {
    notify(`🔥 Abriss gesperrt: zu nah am Brand (Radius ${DEMOLISH_FIRE_BLOCK_RADIUS})`, 'bad');
    return;
  }
  const k = `${x},${y}`;
  const bid = g.bCell[k];
  if (bid !== undefined) {
    const bld = g.buildings.find((b) => b.id === bid);
    if (!bld) return;
    if (bld.status === 'fire') {
      notify('🔥 Gebäude brennt — erst löschen!', 'bad');
      return;
    }
    if ((bld.contractId || reserved(bld)) && bld.status !== 'destroyed') {
      notify('Aktiver Vertrag – kein Abriss!', 'bad');
      return;
    }
    if (bld.type === 'mmr') {
      const orphaned = xcOrphanedBy(bld.id);
      if (orphaned.length) {
        const names = orphaned.map((b) => `(${b.x},${b.y})`).join(', ');
        notify(
          `⚠ ${orphaned.length} XC-Port(s) hängen an diesem MMR: ${names} — erst XC-Verbindungen aufheben oder zweites MMR in Reichweite bauen.`,
          'bad',
        );
        return;
      }
    }
    const refund = demolishRefund(bld);
    const d = B[bld.type];
    for (let dy = 0; dy < d.h; dy++)
      for (let dx = 0; dx < d.w; dx++) delete g.bCell[`${bld.x + dx},${bld.y + dy}`];
    g.buildings = g.buildings.filter((b) => b.id !== bid);
    markBuildingsRenderDirty();
    markStaticLayerDirty();
    sfxDemolish();
    g.money += refund;
    recompute();
    if (refund < 0) notify(`🗑 Schutt beseitigt — Abbruchkosten: ${fm(-refund)}`, 'bad');
    else notify(`Abgerissen — ${demolishRefundLabel(bld)}`, 'good');
    updateUI();
    return;
  }
  if (g.pWire[k] || g.cWire[k] || g.bWall[k] || g.bDuct[k]) {
    sfxDemolish();
    delete g.pWire[k];
    delete g.cWire[k];
    delete g.bWall[k];
    delete g.bDuct[k];
    markStaticLayerDirty();
    recompute();
    notify('Unterflur-Element entfernt', 'good');
    updateUI();
    return;
  }
  if (g.floor[k]) {
    notify('Doppelboden bleibt erhalten — Abriss entfernt nur Inhalte', '');
    return;
  }
}

function demolishRect(x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (tileNearActiveFire(x, y)) {
        notify(
          `🔥 Abriss-Raster gesperrt: Brand im Sicherheitsradius (${DEMOLISH_FIRE_BLOCK_RADIUS})`,
          'bad',
        );
        return;
      }
    }
  const removed = new Set();
  let removedAny = false;
  let touched = false;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const bid = g.bCell[`${x},${y}`];
      if (bid !== undefined && !removed.has(bid)) {
        const bld = g.buildings.find((b) => b.id === bid);
        if (
          bld &&
          bld.status !== 'fire' &&
          ((!bld.contractId && !reserved(bld)) || bld.status === 'destroyed') &&
          !(bld.type === 'mmr' && xcOrphanedBy(bld.id).length)
        ) {
          const refund = demolishRefund(bld);
          const d = B[bld.type];
          for (let dy = 0; dy < d.h; dy++)
            for (let dx = 0; dx < d.w; dx++) delete g.bCell[`${bld.x + dx},${bld.y + dy}`];
          g.buildings = g.buildings.filter((b) => b.id !== bid);
          removedAny = true;
          g.money += refund;
          removed.add(bid);
          touched = true;
        }
      }
    }
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const k = `${x},${y}`;
      if (g.bCell[k] !== undefined) continue; // Nie Infrastruktur unter verbleibenden Gebaeuden loeschen
      if (g.pWire[k] || g.cWire[k] || g.bWall[k] || g.bDuct[k]) touched = true;
      delete g.pWire[k];
      delete g.cWire[k];
      delete g.bWall[k];
      delete g.bDuct[k];
    }
  if (!touched) {
    notify('Keine gueltigen Objekte zum Abriss in der Flaeche', '');
    return;
  }
  if (removedAny) markBuildingsRenderDirty();
  if (touched || removedAny) markStaticLayerDirty();
  sfxDemolish();
  recompute();
  updateUI();
  notify('Fläche abgerissen', 'good');
}

// ═══════════════════════════════════════════════════════
//  CONTRACTS
// ═══════════════════════════════════════════════════════
function freeIT(type, requiresXC) {
  const pool = g.buildings.filter((b) => {
    if (b.contractId || reserved(b) || !healthy(b)) return false;
    if (!isDistribOk(b)) return false;
    if (requiresXC && (!b.xcEnabled || !mmrInRange(b))) return false;
    if (type === 'rack') return b.type === 'rack';
    return b.type === type;
  });
  // Standardvertraege (ohne XC-Pflicht) nutzen zuerst non-XC Flaechen,
  // XC-Flaechen erst als Fallback.
  if (!requiresXC) {
    pool.sort((a, b) => {
      const ax = a.xcEnabled ? 1 : 0;
      const bx = b.xcEnabled ? 1 : 0;
      if (ax !== bx) return ax - bx;
      return a.id - b.id;
    });
  }
  return pool;
}
function offerCompartmentKey(b) {
  if (!b) return null;
  if (b._fireIsReal && b._fireComp != null) return `c:${b._fireComp}`;
  if (b._islandComp != null) return `i:${b._islandComp}`;
  return null;
}
function pickOfferBuildings(o, poolOverride = null) {
  const pool = poolOverride || freeIT(o.type, o.requiresXC);
  const qty = Math.max(0, o?.qty | 0);
  if (pool.length < qty) return { sel: null, reason: 'capacity' };
  const needSplit = !!(o && o.requiresSplitFireComp && qty >= 2 && (o.type === 'rack' || o.type === 'cage'));
  if (!needSplit) return { sel: pool.slice(0, qty), reason: '' };
  const byKey = new Map();
  for (const b of pool) {
    const key = offerCompartmentKey(b);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(b);
  }
  if (byKey.size < 2) return { sel: null, reason: 'split' };
  const sel = [];
  const first = pool.find((b) => offerCompartmentKey(b));
  const firstKey = offerCompartmentKey(first);
  const second = pool.find((b) => {
    const k = offerCompartmentKey(b);
    return k && k !== firstKey;
  });
  if (!first || !second) return { sel: null, reason: 'split' };
  const seen = new Set();
  sel.push(first);
  seen.add(first.id);
  sel.push(second);
  seen.add(second.id);
  for (const b of pool) {
    if (sel.length >= qty) break;
    if (seen.has(b.id)) continue;
    sel.push(b);
    seen.add(b.id);
  }
  if (sel.length < qty) return { sel: null, reason: 'capacity' };
  const distinct = new Set(sel.map(offerCompartmentKey).filter(Boolean));
  if (distinct.size < 2) return { sel: null, reason: 'split' };
  return { sel, reason: '' };
}

function clearContractFromBuildings(contract) {
  invalidateUpsCache();
  invalidateContractByIdCache();
  for (const bid of contract.buildings || []) {
    const b = g.buildings.find((x) => x.id === bid);
    if (!b) continue;
    b.contractId = null;
    delete b.contractPower;
    delete b.contractCool;
    delete b.slaTimer;
    delete b._adminSlaUsed;
    delete b._adminSlaCooldown;
  }
}

function terminateContract(contractId, opts = {}) {
  const c = g.contracts.find((x) => x.id === contractId);
  if (!c) return false;
  if (isKidsDifficulty() && opts.reason === 'failure') {
    c.satisfaction = Math.max(55, (c.satisfaction ?? 100) - 12);
    if (opts.penalty && opts.penalty > 0) g.money -= Math.round(opts.penalty * 0.2);
    for (const bid of c.buildings || []) {
      const b = g.buildings.find((x) => x.id === bid);
      if (!b) continue;
      delete b.slaTimer;
      delete b._slaWarned;
      if (b.status === 'destroyed') {
        b.status = 'broken';
        b.hp = Math.max(30, b.hp || 30);
        b.repairProgress = 0.35;
      }
    }
    notify(`🛟 Kids-Schutz: ${c.name} bleibt aktiv (nur Zufriedenheit gesenkt).`, '');
    recompute();
    updateUI();
    updateContractsUI();
    return false;
  }
  // Incident nur bei echtem Versagen — normaler Vertragsablauf erzeugt keine Meldung
  if (!isKidsDifficulty() && opts.reason === 'failure') addIncident(c.name, 'cancel');
  clearContractFromBuildings(c);
  const beginnerSoftener = isBeginnerDifficulty() && opts.reason === 'failure' ? 0 : 1;
  if (opts.penalty && opts.penalty > 0) g.money -= Math.round(opts.penalty * beginnerSoftener);
  if (opts.reason === 'failure') {
    g.stats.contractFails = (g.stats.contractFails || 0) + 1;
    g.stats.lastFailMonth = (g.year - 2025) * 12 + g.month;
  }
  g.contracts = g.contracts.filter((x) => x.id !== contractId);
  invalidateContractByIdCache();
  recompute();
  updateUI();
  updateContractsUI();
  return true;
}

function cageDemandFromOffer(o) {
  return {
    p: o.powerNeed != null ? o.powerNeed : B.cage.powerDraw,
    c: o.coolNeed != null ? o.coolNeed : B.cage.coolingDraw,
  };
}

/** Projektion Strom/Kühlung wenn Angebot angenommen wird (Private Cage = Werte aus Anfrage pro Einheit). */
function projectedLoadForOffer(o) {
  const picked = pickOfferBuildings(o);
  if (!picked.sel) return null;
  const sel = picked.sel;
  let addP = 0,
    addC = 0;
  for (const b of sel) {
    if (o.type === 'cage') {
      const dem = cageDemandFromOffer(o);
      addP += dem.p;
      addC += dem.c;
    } else {
      addP += B[b.type].powerDraw || 0;
      addC += B[b.type].coolingDraw || 0;
    }
  }
  return { addP, addC };
}

function offerCapacityOk(o) {
  const proj = projectedLoadForOffer(o);
  if (!proj) return false;
  return pUsed() + proj.addP <= pCap() && cUsed() + proj.addC <= cCap() + 0.00001;
}

function _snapMonths(m) {
  const s = [6, 12, 24, 36, 48, 60];
  return s.reduce((b, v) => (Math.abs(v - m) < Math.abs(b - m) ? v : b), 12);
}
function randomSegment(requiresXC) {
  const r = Math.random();
  if (requiresXC) {
    if (r < 0.4) return 'premium';
    if (r < 0.75) return 'mission';
    return 'standard';
  }
  if (r < 0.35) return 'value';
  if (r < 0.75) return 'standard';
  if (r < 0.93) return 'premium';
  return 'mission';
}
function offerIncrementalCosts(o) {
  const proj = projectedLoadForOffer(o);
  if (!proj) return null;
  const expBase = mExpBreakdown().total;
  const expWith = mExpBreakdown(proj.addP).total;
  const delta = Math.max(0, expWith - expBase);
  return { delta, addP: proj.addP, addC: proj.addC };
}
function offerContribution(o) {
  const c = offerIncrementalCosts(o);
  if (!c) return null;
  return o.perMonth - c.delta;
}
function normalizedOfferContribution(perMonth, contrib) {
  if (contrib == null || !Number.isFinite(contrib)) return null;
  const noise = Math.max(25, Math.min(100, Math.round(perMonth * 0.01)));
  return Math.abs(contrib) <= noise ? 0 : contrib;
}
function offerEstimatedCost(o) {
  if (!o) return null;
  const qty = Math.max(1, o.qty | 0);
  let unit = 0;
  if (o.type === 'rack') {
    const cfg = OFFER_BALANCE.rack;
    const p = B.rack.powerDraw || 0;
    const c = B.rack.coolingDraw || 0;
    unit =
      B.rack.rent +
      p * cfg.pCoef +
      c * cfg.cCoef +
      cfg.baseOpex +
      B.rack.cost / cfg.capexMonths +
      cfg.infraReserve;
    if (o.requiresXC) unit += cfg.xcAdd;
  } else if (o.type === 'cage') {
    const cfg = OFFER_BALANCE.cage;
    const dem = cageDemandFromOffer(o);
    const loadAddon = cageLoadSurcharge(dem);
    unit =
      B.cage.rent +
      dem.p * cfg.pCoef +
      dem.c * cfg.cCoef +
      cfg.baseOpex +
      B.cage.cost / cfg.capexMonths +
      cfg.infraReserve +
      loadAddon;
    if (o.requiresXC) unit += cfg.xcAdd;
  } else {
    return null;
  }
  return Math.round(unit * qty);
}
function offerOperatorCostEstimate(o, contract = null) {
  if (!o) return null;
  const qty = Math.max(1, o.qty | 0);
  let unit = 0;
  if (o.type === 'rack') {
    const p = B.rack.powerDraw || 0;
    const c = B.rack.coolingDraw || 0;
    unit =
      p * 52 +
      c * 78 +
      OFFER_BALANCE.rack.baseOpex +
      OFFER_BALANCE.rack.infraReserve +
      B.rack.cost / OFFER_BALANCE.rack.capexMonths;
    if (o.requiresXC) unit += OFFER_BALANCE.rack.xcAdd;
  } else if (o.type === 'cage') {
    const dem = cageDemandFromOffer(o, contract || null);
    const sharedInfra = dem.p * 22 + dem.c * 48 + 900;
    unit =
      dem.p * 52 +
      dem.c * 78 +
      OFFER_BALANCE.cage.baseOpex +
      OFFER_BALANCE.cage.infraReserve +
      sharedInfra +
      cageLoadSurcharge(dem) +
      B.cage.cost / OFFER_BALANCE.cage.capexMonths;
    if (o.requiresXC) unit += OFFER_BALANCE.cage.xcAdd;
  } else {
    return null;
  }
  return Math.round(unit * qty);
}
function offerTargetMarginRange(o) {
  if (!o) return { min: 1000, max: 4000 };
  if (o.type === 'rack') {
    return o.requiresXC ? { min: 2400, max: 5000 } : { min: 1800, max: 3800 };
  }
  const seg = o.segment || 'standard';
  const persona = o.persona || 'steady';
  let min = 6000,
    max = 11000;
  if (seg === 'value') {
    min = 4500;
    max = 8500;
  } else if (seg === 'premium') {
    min = 8000;
    max = 14000;
  } else if (seg === 'mission') {
    min = 10000;
    max = 17000;
  }
  if (persona === 'saver') {
    min -= 600;
    max -= 1000;
  } else if (persona === 'strict') {
    min += 1200;
    max += 2000;
  } else if (persona === 'green') {
    min += 700;
    max += 1200;
  }
  if (o.requiresXC) {
    min += 2000;
    max += 3500;
  }
  if (o.special) {
    min += 1800;
    max += 3200;
  }
  min = Math.max(800, Math.round(min / 100) * 100);
  max = Math.max(min + 600, Math.round(max / 100) * 100);
  return { min, max };
}
function rebalanceOfferToTargetMargin(o) {
  if (!o) return;
  const ownCost = offerOperatorCostEstimate(o, null);
  if (ownCost == null || !Number.isFinite(ownCost)) return;
  const mr = offerTargetMarginRange(o);
  let target = o.perMonth;
  if (target < ownCost + mr.min) target = ownCost + mr.min;
  if (target > ownCost + mr.max) target = ownCost + mr.max;
  o.perMonth = Math.round(target / 100) * 100;
}
function offerInfraPressure(o, contract = null) {
  if (!o) return null;
  const qty = Math.max(1, o.qty | 0);
  if (o.type === 'rack') {
    return {
      p: Math.round((B.rack.powerDraw || 0) * qty * 10) / 10,
      c: Math.round((B.rack.coolingDraw || 0) * qty * 10) / 10,
    };
  }
  if (o.type === 'cage') {
    const p =
      o.powerNeed != null
        ? o.powerNeed
        : contract && contract.powerNeed != null
          ? contract.powerNeed
          : B.cage.powerDraw;
    const c =
      o.coolNeed != null
        ? o.coolNeed
        : contract && contract.coolNeed != null
          ? contract.coolNeed
          : B.cage.coolingDraw;
    return {
      p: Math.round(p * qty * 10) / 10,
      c: Math.round(c * qty * 10) / 10,
    };
  }
  return null;
}
function offerMarginBadge(perMonth, contrib) {
  if (contrib == null || !Number.isFinite(contrib) || perMonth <= 0)
    return '<div class="od" style="color:#8b949e">Marge: nicht berechenbar</div>';
  if (Math.abs(contrib) <= Math.max(25, Math.min(100, Math.round(perMonth * 0.01)))) {
    return '<div class="od" style="color:#8b949e">⚪ Marge knapp / ausgeglichen</div>';
  }
  const ratio = contrib / perMonth;
  if (ratio >= 0.2) return '<div class="od" style="color:#3fb950">🟢 Marge gut</div>';
  if (ratio >= 0.08) return '<div class="od" style="color:#d29922">🟡 Marge mittel</div>';
  return '<div class="od" style="color:#f85149">🔴 Marge schwach</div>';
}
// Angebots-Preisuntergrenzen für stabilere Wirtschaft:
// nicht nur Listenpreis, sondern auch ein Anteil Infrastruktur/CapEx.
const OFFER_BALANCE = {
  rack: {
    pCoef: 60,
    cCoef: 85,
    baseOpex: 55,
    capexMonths: 48,
    infraReserve: 90,
    xcAdd: 180,
  },
  cage: {
    pCoef: 112,
    cCoef: 155,
    baseOpex: 1000,
    capexMonths: 60,
    infraReserve: 2200,
    xcAdd: 1500,
  },
};
function cageLoadSurcharge(dem) {
  if (!dem) return 0;
  const p = Math.max(0, dem.p || 0);
  const c = Math.max(0, dem.c || 0);
  let surcharge = 0;
  if (p > 16) surcharge += (p - 16) * 40;
  if (p > 32) surcharge += (p - 32) * 55;
  if (p > 48) surcharge += (p - 48) * 75;
  if (c > 4) surcharge += (c - 4) * 70;
  if (c > 8) surcharge += (c - 8) * 90;
  return Math.round(surcharge);
}
function normalizeOfferPrice(offer) {
  if (!offer) return;
  const qty = Math.max(1, offer.qty | 0);
  let minUnit = 0;
  if (offer.type === 'rack') {
    // Rack-Floor: Listenmiete + Energie/Kühlungsdruck + Opex + CapEx-Rückführung.
    const cfg = OFFER_BALANCE.rack;
    const p = B.rack.powerDraw || 0;
    const c = B.rack.coolingDraw || 0;
    minUnit =
      B.rack.rent +
      p * cfg.pCoef +
      c * cfg.cCoef +
      cfg.baseOpex +
      B.rack.cost / cfg.capexMonths +
      cfg.infraReserve;
    if (offer.requiresXC) minUnit += cfg.xcAdd;
  } else if (offer.type === 'cage') {
    // Cage-Floor: Basis + Lastaufschlag nach Kundenbedarf + höherer Infra-Anteil.
    const cfg = OFFER_BALANCE.cage;
    const dem = cageDemandFromOffer(offer);
    const loadAddon = cageLoadSurcharge(dem);
    minUnit =
      B.cage.rent +
      dem.p * cfg.pCoef +
      dem.c * cfg.cCoef +
      cfg.baseOpex +
      B.cage.cost / cfg.capexMonths +
      cfg.infraReserve +
      loadAddon;
    if (offer.requiresXC) minUnit += cfg.xcAdd;
  } else {
    return;
  }
  const minTotal = Math.round((minUnit * qty) / 100) * 100;
  if (offer.perMonth < minTotal) offer.perMonth = minTotal;
}
function _buildOffer(tmpl) {
  const qty = Array.isArray(tmpl.qty) ? _ri(tmpl.qty[0], tmpl.qty[1]) : tmpl.qty;
  const months = _snapMonths(_ri(tmpl.months[0], tmpl.months[1]));
  let pm = Math.round(_ri(tmpl.pm[0], tmpl.pm[1]) / 100) * 100;
  const name = randCo(!!tmpl.gov);
  const segment = randomSegment(!!tmpl.requiresXC);
  const persona = randomPersona(segment);
  const pcfg = personaCfg(persona);
  const sf = segCfg(segment);
  const revMult = _rr(sf.revMult[0], sf.revMult[1]);
  pm = Math.round((pm * revMult) / 100) * 100;
  pm = Math.round((pm * (pcfg.priceMult || 1)) / 100) * 100;
  const xcOfferMult = tmpl._p === 'special-burst-xc' ? 1.2 : 1.3;
  if (tmpl.requiresXC) pm = Math.round((pm * xcOfferMult) / 100) * 100; // XC lohnt sich wirtschaftlich deutlicher
  const o = {
    id: g.idCtr++,
    name,
    type: tmpl.type,
    qty,
    months,
    perMonth: pm,
    expiresIn: 6,
    segment,
    persona,
    slaPenaltyMult: sf.slaPenalty,
  };
  if (tmpl.pw) o.powerNeed = _ri(tmpl.pw[0], tmpl.pw[1]);
  if (tmpl.co) o.coolNeed = _rr(tmpl.co[0], tmpl.co[1]);
  if (tmpl.requiresXC) o.requiresXC = true;
  if ((o.type === 'rack' || o.type === 'cage') && o.qty >= 2) {
    const splitChance = o.segment === 'mission' ? 0.42 : o.segment === 'premium' ? 0.24 : 0.08;
    if (Math.random() < splitChance) o.requiresSplitFireComp = true;
  }
  if (tmpl.flavor) o.flavor = tmpl.flavor;
  if (tmpl._p && tmpl._p.startsWith('special-')) o.special = true;
  normalizeOfferPrice(o);
  rebalanceOfferToTargetMargin(o);
  return o;
}
function spawnOffer() {
  if (g.offers.length >= demandOfferCap()) return;
  const demandS = demandQualityScore();
  const area = areaStageInfo();
  const rz = rzScoreInfo(area.level, area.total);
  const hasMMR = g.buildings.some(
    (b) => b.type === 'mmr' && b.status !== 'destroyed' && b.status !== 'broken',
  );
  const xcFreeRacks = hasMMR && g.buildings.some((b) => b.xcEnabled && !b.contractId && isDistribOk(b));
  const hyperUnlocked = xcFreeRacks && area.level >= 8 && rz.overallLevel >= 7;
  // XC templates erscheinen moderat; Hyperscaler selten.
  const xcPool = CTEMPLATES.filter((t) => t.requiresXC);
  const stdPool = CTEMPLATES.filter((t) => !t.requiresXC);
  const hyperPool = xcPool.filter((t) => t._p && t._p.startsWith('cage-hyper'));
  const xcCorePool = xcPool.filter((t) => !hyperPool.includes(t));
  const templateWeight = (t) => {
    const p = t._p || '';
    // Frühgame: kleine Rack-Angebote bevorzugen wenn Spieler wenig Racks hat
    const freeRackCount = g.buildings.filter(
      (b) => (b.type === 'rack' || b.type === 'halfrack') && !b.contractId,
    ).length;
    const earlyBoost = freeRackCount <= 4 ? 1.6 : freeRackCount <= 8 ? 1.2 : 1.0;
    if (t.type === 'rack') {
      const smallRack = p === 'rack-xs' || p === 'rack-s';
      return (1.3 - demandS * 0.35) * (smallRack ? earlyBoost : 1.0);
    }
    if (p.includes('cage-hyper')) return 0.08 + demandS * 0.5;
    if (p.includes('cage-hp')) return 0.12 + demandS * 0.3;
    if (p.includes('cage-gov')) return 0.1 + demandS * 0.24;
    return 0.16 + demandS * 0.3; // Cage-Deals steigen mit Reife
  };
  let tmpl;
  const specialPool = SPECIAL_CTEMPLATES.filter((t) => !t.requiresXC || xcFreeRacks);
  const specialChance = 0.05 + demandS * 0.08;
  const hyperChance = (hyperUnlocked ? 0.03 : 0) + demandS * (hyperUnlocked ? 0.18 : 0);
  const xcChance = 0.18 + demandS * 0.3;
  if (!introModeActive() && specialPool.length && Math.random() < specialChance) {
    tmpl = _rw(specialPool, (t) => (t.requiresXC ? 0.8 : 1.2));
  } else if (hyperUnlocked && hyperPool.length && Math.random() < hyperChance) {
    tmpl = _rw(hyperPool, () => 1); // seltenes Hyperscaler-Ereignis
  } else if (xcFreeRacks && xcCorePool.length && Math.random() < xcChance) {
    tmpl = _rw(xcCorePool, templateWeight);
  } else {
    tmpl = _rw(stdPool, templateWeight);
  }
  const o = _buildOffer(tmpl);
  g.offers.push(o);
  g.lastOfferSpawnAt = Date.now();
  updateOffersUI();
  const specialTag = o.special ? ` · ${o.flavor || 'Special Offer'}` : '';
  notify(`Neue Anfrage: ${o.name}` + (o.requiresXC ? ' 🔌' : '') + specialTag, 'good');
  // Sales Office: Countdown setzen wenn Modus 'all'
  const _so = activeSalesOffice();
  if (_so && _so.salesMode === 'all' && isOfferAcceptableNow(o)) {
    o.autoAcceptAt = Date.now() + 10000;
    updateOffersUI();
  }
}
function debugSpawnOfferByProfile(profile) {
  if (!allowDebugCheats()) return;
  const by = (pred) => CTEMPLATES.filter(pred);
  let pool = [];
  let label = 'Angebot';
  switch (profile) {
    case 'rack':
      pool = by((t) => t.type === 'rack' && !t.requiresXC);
      label = 'Rack';
      break;
    case 'cage':
      pool = by((t) => t.type === 'cage' && !t.requiresXC && !String(t._p || '').includes('hyper'));
      label = 'Cage';
      break;
    case 'ai':
      pool = by((t) => t._p === 'cage-hp');
      label = 'AI/HPC Cage';
      break;
    case 'hyper':
      pool = by((t) => String(t._p || '').includes('cage-hyper'));
      label = 'Hyperscaler Cage';
      break;
    case 'xc':
      pool = by((t) => !!t.requiresXC);
      label = 'XC';
      break;
    case 'split':
      pool = by((t) => (t.type === 'rack' || t.type === 'cage') && !String(t._p || '').includes('hyper'));
      label = '2 Brandabschnitte';
      break;
  }
  if (!pool.length) {
    notify(`⚠ Debug-Angebot fehlgeschlagen: kein Profil "${profile}" gefunden`, 'bad');
    return;
  }
  const o = _buildOffer(_rw(pool, () => 1));
  if (profile === 'split') {
    o.requiresSplitFireComp = true;
    if ((o.qty | 0) < 2) {
      const oldQty = Math.max(1, o.qty | 0);
      const perUnit = Math.max(100, Math.round(o.perMonth / oldQty));
      o.qty = 2;
      o.perMonth = Math.round((perUnit * o.qty) / 100) * 100;
      normalizeOfferPrice(o);
      rebalanceOfferToTargetMargin(o);
    }
  }
  g.offers.push(o);
  g.lastOfferSpawnAt = Date.now();
  updateOffersUI();
  notify(
    `🧪 Debug-Angebot (${label}): ${normalizeCustomerName(o.name)}${o.requiresXC ? ' 🔌' : ''}${o.requiresSplitFireComp ? ' 🧱' : ''}`,
    'good',
  );
}
function toggleAutoRenew(cid) {
  const c = g.contracts.find((x) => x.id === cid);
  if (!c) return;
  c.autoRenew = !c.autoRenew;
  updateContractsUI();
}
function activeSalesOffice() {
  return (
    g.buildings.find(
      (b) => b.type === 'sales_office' && b.status !== 'destroyed' && b.status !== 'broken' && isPowered(b),
    ) || null
  );
}
function setSalesMode(bid, mode) {
  const b = g.buildings.find((x) => x.id === bid);
  if (!b) return;
  b.salesMode = mode;
  // Countdowns setzen oder löschen je nach Modus
  for (const o of g.offers) {
    if (o.renewal) continue;
    if (mode === 'all' && !o.autoAcceptAt && isOfferAcceptableNow(o)) {
      o.autoAcceptAt = Date.now() + 10000;
    } else if (mode !== 'all') {
      delete o.autoAcceptAt;
    }
  }
  const labels = { off: 'Manuell', renewals: 'Auto-Verlängerung', all: 'Alles automatisch' };
  notify(`📋 Sales Office: ${labels[mode] || mode}`, 'good');
  updateOffersUI();
  showBuildingInfo(bid);
}
function isOfferAcceptableNow(o) {
  if (!o || o.renewal) return false;
  const picked = pickOfferBuildings(o);
  if (!picked.sel) return false;
  return offerCapacityOk(o);
}
function ensureIntroContractOffer() {
  if (!introModeActive()) return;
  const step = introCurrentStep();
  if (step?.id !== 'i_contract') return;
  if ((g.stats.contractsEver || 0) >= 1) return;
  if (g.offers.some((o) => !o.renewal && isOfferAcceptableNow(o))) return;

  if (g.offers.length >= 3) {
    let idx = g.offers.findIndex((o) => !o.renewal && !isOfferAcceptableNow(o));
    if (idx < 0) idx = g.offers.findIndex((o) => !o.renewal);
    if (idx < 0) idx = g.offers.length - 1;
    if (idx >= 0) g.offers.splice(idx, 1);
  }
  const introOffer = {
    id: g.idCtr++,
    name: 'Intro Testkunde GmbH',
    type: 'rack',
    qty: 1,
    months: 12,
    perMonth: 1200,
    expiresIn: 6,
    segment: 'value',
    persona: 'steady',
    slaPenaltyMult: 1.2,
    _introForced: true,
  };
  g.offers.unshift(introOffer);
  g.lastOfferSpawnAt = Date.now();
  updateOffersUI();
  notify('🎓 Intro: Rechts ist ein passendes Angebot bereit — bitte annehmen.', 'good');
}

function acceptOffer(oid) {
  const o = g.offers.find((x) => x.id === oid);
  if (!o) return;

  // ── Verlängerungsangebot ──
  if (o.renewal) {
    const c = g.contracts.find((x) => x.id === o.contractId);
    if (c) {
      c.name = normalizeCustomerName(c.name);
      c.remaining += o.months;
      c.months = o.months;
      c.perMonth = o.perMonth;
      if (o.segment) c.segment = o.segment;
      if (o.persona) c.persona = o.persona;
      if (o.requiresXC != null) c.requiresXC = !!o.requiresXC;
      if (o.requiresSplitFireComp != null) c.requiresSplitFireComp = !!o.requiresSplitFireComp;
      if (o.slaPenaltyMult) c.slaPenaltyMult = o.slaPenaltyMult;
      const blds = c.buildings.map((bid) => g.buildings.find((b) => b.id === bid)).filter(Boolean);
      for (const b of blds) {
        const d = B[b.type];
        const wx = (b.x + d.w / 2) * TILE,
          wy = (b.y + d.h / 2) * TILE;
        spawnBurst(wx, wy, '#58a6ff', 12);
        spawnMoneyPop(wx, wy - 10, `+${o.months} Mo`, '#79c0ff');
      }
      notify(`🔄 ${c.name} verlängert — +${o.months} Mo · ${fm(o.perMonth)}/Mo`, 'good');
      sfxContract();
      showBanner(`🔄 ${c.name} verlängert!`, '#58a6ff', 100);
    }
    g.offers = g.offers.filter((x) => x.id !== oid);
    updateOffersUI();
    updateContractsUI();
    updateUI();
    return;
  }

  const avail = freeIT(o.type, o.requiresXC);
  const picked = pickOfferBuildings(o, avail);
  if (!picked.sel) {
    const label = o.type === 'rack' ? 'Racks' : 'Private Cages';
    const hint = o.requiresXC ? ' (XC-Port erforderlich)' : '';
    if (picked.reason === 'split') {
      notify('🧱 Angebot verlangt 2 Brandabschnitte: passende freie Flächen fehlen.', 'bad');
    } else {
      notify(`Zu wenig freie ${label} mit UF${hint}! Brauche ${o.qty}, habe ${avail.length}`, 'bad');
    }
    return;
  }
  const sel = picked.sel;
  const proj = projectedLoadForOffer(o);
  const addP = proj.addP,
    addC = proj.addC;
  if (pUsed() + addP > pCap()) {
    notify('Nicht genug Strom für diese Kundenlast!', 'bad');
    return;
  }
  if (cUsed() + addC > cCap() + 0.00001) {
    notify('Nicht genug Kühlung für diese Kundenlast!', 'bad');
    return;
  }
  const cid = g.idCtr++;
  const dem = o.type === 'cage' ? cageDemandFromOffer(o) : null;
  g.contracts.push({
    id: cid,
    name: normalizeCustomerName(o.name),
    type: o.type,
    qty: o.qty,
    months: o.months,
    remaining: o.months,
    perMonth: o.perMonth,
    buildings: sel.map((b) => b.id),
    powerNeed: o.powerNeed,
    coolNeed: o.coolNeed,
    satisfaction: 100,
    segment: o.segment || 'standard',
    persona: o.persona || 'steady',
    requiresXC: !!o.requiresXC,
    requiresSplitFireComp: !!o.requiresSplitFireComp,
    slaPenaltyMult: o.slaPenaltyMult || 1.7,
  });
  for (const b of sel) {
    b.contractId = cid;
    if (b.type === 'cage' && dem) {
      b.contractPower = dem.p;
      b.contractCool = dem.c;
    }
  }
  invalidateUpsCache();
  invalidateContractByIdCache();
  g.offers = g.offers.filter((x) => x.id !== oid);
  notify(
    `✓ ${o.name} – ${fm(o.perMonth)}/Mo · ${o.months} Mo` + (dem ? ` · Last ${dem.p} kW / ${dem.c} T` : ''),
    'good',
  );
  g.stats.contractsEver = (g.stats.contractsEver || 0) + 1;
  // 🎉 Celebration burst auf den gebuchten Gebäuden
  for (const b of sel.slice(0, 6)) {
    const d = B[b.type];
    const wx = (b.x + d.w / 2) * TILE,
      wy = (b.y + d.h / 2) * TILE;
    spawnBurst(wx, wy, '#3fb950', 14);
    if (b === sel[0]) spawnMoneyPop(wx, wy - 10, `+${fm(o.perMonth)}/Mo`, '#5eff90');
  }
  if (g.campus) g.campus.wins++;
  sfxContract();
  showBanner(`✓ ${o.name} unterschreibt!`, '#3fb950', 100);
  updateOffersUI();
  updateContractsUI();
  updateKidsMilestones();
  updateUI();
}

function declineOffer(oid) {
  wake();
  g.offers = g.offers.filter((x) => x.id !== oid);
  updateOffersUI();
}
function maybeMonthlyFlavorEvent() {
  if (introModeActive()) return;
  if (g.paused) return;
  if (Math.random() > 0.14) return;
  const events = [
    () =>
      notify('📡 Peering-Note: Zusätzlicher Datenknoten im Umfeld erhöht Sichtbarkeit bei XC-Kunden.', ''),
    () =>
      notify('📰 Branchenfunk: Dein DC gilt als „zuverlässig“ — mehr hochwertige Leads wahrscheinlich.', ''),
  ];
  const fn = events[Math.floor(Math.random() * events.length)];
  fn();
}

// ═══════════════════════════════════════════════════════
//  TICK
// ═══════════════════════════════════════════════════════
function tick(now) {
  if (g.paused || now - g.lastTick < g.tickMs) return;
  g.lastTick = now;
  g.campus.fraction = 0;
  g.month++;
  if (g.month > 12) {
    g.month = 1;
    g.year++;
  }
  for (const b of g.buildings) {
    if (b.type !== 'generator') continue;
    if ((b._refuelCooldownMo || 0) > 0) b._refuelCooldownMo = Math.max(0, (b._refuelCooldownMo | 0) - 1);
  }

  if (isKidsDifficulty() && (g.powerEventMonths > 0 || g.powerEventMult > 1)) {
    g.powerEventMonths = 0;
    g.powerEventMult = 1;
  }
  if (isKidsDifficulty() && (g.heatWaveMonths > 0 || g.heatWaveSeverity > 0)) {
    g.heatWaveMonths = 0;
    g.heatWaveSeverity = 0;
  }

  // Power event countdown
  if (g.powerEventMonths > 0) {
    g.powerEventMonths--;
    if (g.powerEventMonths === 0) {
      g.powerEventMult = 1;
      notify('⚡ Strompreise normalisiert', 'good');
    }
  }
  if (g.heatWaveMonths > 0) {
    g.heatWaveMonths--;
    if (g.heatWaveMonths === 0) {
      g.heatWaveSeverity = 0;
      notify('🌡 Hitzewelle vorbei — Kühlkosten normalisieren sich', 'good');
    }
  }
  if (g.macroEventCooldown > 0) g.macroEventCooldown--;
  if (g.incidentGlobalCooldownMo > 0) g.incidentGlobalCooldownMo--;
  if (g.incidentTypeCooldownMo) {
    for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
      if ((g.incidentTypeCooldownMo[t] || 0) > 0) g.incidentTypeCooldownMo[t]--;
    }
  }

  // Wirtschaftstransparenz: Monatsabschluss immer mit Kostenaufschlüsselung rechnen,
  // damit Balance-Anpassungen später zentral über mExpBreakdown möglich bleiben.
  const rev = mRev(),
    expB = mExpBreakdown(),
    exp = expB.total,
    profit = rev - exp;
  g.money += profit;
  if (kidsFunMomentsOn() && Math.random() < 0.35) {
    const r = Math.random();
    if (r < 0.45) {
      const bonus = 1200 + Math.floor(Math.random() * 2800);
      g.money += bonus;
      notify(`🎁 Kids-Bonus: +${fm(bonus)}`, 'good');
      showBanner(`🎁 Bonus +${fm(bonus)}`, '#3fb950', 80);
    } else if (r < 0.75) {
      spawnEmergencyOffer();
      notify('🎈 Kids-Moment: Extra-Kundenanfrage!', 'good');
    } else {
      const bad = g.buildings.filter(
        (b) => b.status && b.status !== 'ok' && b.status !== 'destroyed' && b.status !== 'fire',
      );
      if (bad.length) {
        const b = bad[Math.floor(Math.random() * bad.length)];
        b.status = 'ok';
        delete b.repairProgress;
        delete b.slaTimer;
        notify(`🛠 Kids-Hilfe: ${bldRefText(b)} wurde stabilisiert.`, 'good');
      }
    }
  }
  const ops = monthlyOpsStats();
  // Detail-Aufschlüsselung: Einnahmen pro Vertrag
  const contractDetails = g.contracts
    .map((c) => ({
      name: c.name,
      segment: c.segment || 'standard',
      perMonth: c.perMonth,
      remaining: c.remaining,
      satisfaction: c.satisfaction ?? 100,
    }))
    .sort((a, b) => b.perMonth - a.perMonth);
  // Unterhalt pro Kategorie
  const upkeepByCat = { power: 0, cooling: 0, it: 0, network: 0, support: 0, sales: 0 };
  for (const b of g.buildings) {
    if (b.status === 'destroyed' || b.status === 'fire') continue;
    const up = monthlyBaseUpkeepForBuilding(b);
    if (b.type === 'sales_office') {
      upkeepByCat.sales = (upkeepByCat.sales || 0) + up;
      continue;
    }
    const cat = B[b.type]?.cat || 'support';
    upkeepByCat[cat] = (upkeepByCat[cat] || 0) + up;
  }
  g.lastReport = {
    date: fDate(),
    rev,
    exp,
    profit,
    energy: expB.energy,
    cooling: expB.cooling,
    upkeep: expB.upkeep,
    utility: expB.utility,
    xc: expB.xc,
    pue: pueVal(),
    tier: expB.tierMult,
    heatMult: expB.heatMult,
    contractDetails,
    upkeepByCat,
    ops,
    score: Math.round(demandQualityScore() * 100),
  };

  // Pulse the money stat when it changes
  if (profit !== 0) {
    const me = document.getElementById('s-money');
    if (me) {
      me.classList.remove('stat-pop');
      void me.offsetWidth;
      me.classList.add('stat-pop');
    }
  }

  // Floating money pops — pro Vertrag, auf dem ersten zugehörigen Gebäude
  for (const c of g.contracts) {
    const firstBld = g.buildings.find((b) => c.buildings.includes(b.id));
    if (!firstBld) continue;
    const d = B[firstBld.type];
    const wx = (firstBld.x + d.w / 2) * TILE,
      wy = (firstBld.y + d.h / 2) * TILE;
    spawnMoneyPop(wx, wy, `+${fm(c.perMonth)}`, '#3fb950');
  }
  // Cost pop (center of canvas)
  if (exp > 0) spawnMoneyPop(canvas.width / 2, canvas.height * 0.65, `−${fm(exp)}`, '#f85149');

  // Monthly financial summary notification
  if (rev > 0 || exp > 0) {
    const sign = profit >= 0 ? '+' : '';
    notify(
      `${fDate()}: ${fm(rev)} Einnahmen · −${fm(exp)} Kosten = ${sign}${fm(profit)} (⚡${fm(expB.energy)} · ❄${fm(expB.cooling)} · 🛠${fm(expB.upkeep)} · 🏙${fm(expB.utility)} · 🔌${fm(expB.xc)})`,
      profit >= 0 ? 'good' : 'bad',
    );
    if ((expB.heatMult || 1) > 1) {
      notify(
        `🌡 Hitzewelle aktiv: Energiekosten-Faktor ${(expB.heatMult || 1).toFixed(2)}x · PUE ${pueVal() != null ? pueVal().toFixed(2) : '—'}`,
        '',
      );
    }
    if ((expB.pueSurchargeMult || 1) > 1.01) {
      notify(
        `⚠ PUE ${pueVal().toFixed(2)} — Ineffizientes Design: +${Math.round((expB.pueSurchargeMult - 1) * 100)}% Energieaufschlag`,
        'bad',
      );
    }
    notify(
      `📊 IT: Racks frei ${ops.racksFree} · gebucht ${ops.racksBooked} · gesamt ${ops.racksTotal} | Cages frei ${ops.cagesFree} · gebucht ${ops.cagesBooked} · gesamt ${ops.cagesTotal} | Verträge ${ops.contracts}`,
      '',
    );
    // Canvas banner + sound for big profit/loss
    if (profit > 5000) {
      sfxMonthProfit();
      showBanner(`${sign}${fm(profit)} diesen Monat`, '#3fb950', 80);
    } else if (profit < -3000) {
      sfxMonthLoss();
      showBanner(`${fm(profit)} Verlust!`, '#f85149', 80);
    } else if (profit > 0) sfxMonthProfit();
    else if (profit < 0) sfxMonthLoss();
  }
  maybeMonthlyFlavorEvent();

  // Capacity warnings
  const pc = pCap(),
    pu = pUsed(),
    cc = cCap(),
    cu = cUsed();
  if (pc > 0 && pu / pc >= 0.9) {
    sfxWarning();
    notify('⚠ Strom-Kapazität über 90 %! Mehr Netzanschluss/Generator bauen.', 'bad');
  } else if (pc > 0 && pu / pc >= 0.75) notify('⚡ Strom-Kapazität über 75 % — Ausbau planen.', '');
  if (cc > 0 && cu / cc >= 0.9) {
    sfxWarning();
    notify('⚠ Kühlungs-Kapazität über 90 %! Mehr CRAC/Kühlturm bauen.', 'bad');
  } else if (cc > 0 && cu / cc >= 0.75) notify('❄ Kühlungs-Kapazität über 75 % — Ausbau planen.', '');

  // Monatliches Autosave: Kinder finden den letzten Fortschritt nach Browser-Neustart wieder.

  const fireWatchMissing = criticalFireWatchMissing(true);
  const curMonthAbs = (g.year - 2025) * 12 + g.month;
  if (fireWatchMissing.length && g.fireWatchLastWarnMonth !== curMonthAbs) {
    notify(
      `🚿 Löschanlagen-Watch: ${fireWatchMissing.length} kritische Gebäude ohne aktiven Löschradius.`,
      'bad',
    );
    g.fireWatchLastWarnMonth = curMonthAbs;
  }

  updateSLATimers();

  // Positive Feedback-Loops: gutes Design soll sich messbar lohnen.
  const curMonth = (g.year - 2025) * 12 + g.month;
  const failedThisMonth = (g.stats.lastFailMonth || 0) === curMonth;
  const activeContracts = g.contracts.length;
  const [ufP, ufC] = ufPct();
  const enoughIT =
    g.buildings.filter((b) => B[b.type].cat === 'it' || B[b.type].cat === 'network').length >= 4;
  if (activeContracts > 0 && enoughIT && ufP >= 95 && ufC >= 95)
    g.stats.ufGoodStreak = (g.stats.ufGoodStreak || 0) + 1;
  else g.stats.ufGoodStreak = 0;
  const allReliable = activeContracts > 0 && g.contracts.every((c) => contractResilience(c));
  g.reliabilityStreak = allReliable ? g.reliabilityStreak + 1 : 0;
  if (
    allReliable &&
    g.reliabilityStreak > 0 &&
    g.reliabilityStreak % 3 === 0 &&
    g.lastReliabilityBonusMonth !== curMonth
  ) {
    const bonus = Math.round(2000 + activeContracts * 650 + Math.min(5000, mRev() * 0.03));
    g.money += bonus;
    g.lastReliabilityBonusMonth = curMonth;
    notify(`🛡 Design-Bonus: ${g.reliabilityStreak} Monate stabil redundant — +${fm(bonus)}`, 'good');
    showBanner(`🛡 Stabilitätsbonus +${fm(bonus)}`, '#3fb950', 90);
  }
  g.stats.hardMonthsNoCancel = 0;

  // Überhitzung: vermietete IT ohne Kühlung -> probabilistisch (nicht alle gleichzeitig)
  const noCoolCandidates = [];
  for (const bld of g.buildings) {
    if (!bld.contractId) {
      delete bld._noCoolMonths;
      continue;
    }
    if (B[bld.type].cat !== 'it') continue;
    if (bld.status && bld.status !== 'ok') {
      delete bld._noCoolMonths;
      continue;
    }
    if (!isCooled(bld)) {
      bld._noCoolMonths = (bld._noCoolMonths || 0) + 1;
      const d = B[bld.type];
      if (bld._noCoolMonths === 1) {
        notify(`🌡 ${bldRefText(bld)} verliert Kühlung — Risiko steigt in den nächsten Monaten`, 'bad');
        sfxWarning();
      } else if (bld._noCoolMonths === 2) {
        notify(`♨ ${bldRefText(bld)} läuft heiß — Ausfall ist jetzt möglich`, 'bad');
        sfxWarning();
      }
      noCoolCandidates.push(bld);
    } else {
      if (bld._noCoolMonths) delete bld._noCoolMonths; // Kühlung wiederhergestellt
    }
  }
  if (noCoolCandidates.length) {
    const shuffled = [...noCoolCandidates].sort(() => Math.random() - 0.5);
    const maxTrips = noCoolCandidates.length >= 10 ? 2 : 1; // pro Monat nur wenige harte Ausfälle
    let trips = 0;
    for (const bld of shuffled) {
      if (trips >= maxTrips) break;
      const m = bld._noCoolMonths || 0;
      if (m < 2) continue;
      // ab Monat 2 möglich, Chance steigt mit Dauer
      const airflowMult = hasHighAirflowBonus(bld) ? COOL_OVERHEAT_RISK_MULT : 1;
      const chance = Math.min(0.75, (0.18 + (m - 2) * 0.16) * airflowMult);
      if (Math.random() >= chance) continue;
      const d = B[bld.type];
      const cx = (bld.x + d.w / 2) * TILE,
        cy = (bld.y + d.h / 2) * TILE;
      bld.status = 'overheating';
      bld.repairProgress = 0;
      delete bld._noCoolMonths;
      spawnBurst(cx, cy, '#ff8800', 12);
      notify(`♨ Überhitzung: ${bldRefText(bld)} ausgefallen (${m} Mo ohne Kühlung)`, 'bad');
      sfxWarning();
      autoDispatch(bld);
      trips++;
    }
  }

  // Degradation: age++ für alle aktiven Gebäude, per-Typ Schwellenwerte
  for (const bld of g.buildings) {
    if (bld.status === 'destroyed' || bld.status === 'fire') continue;
    if (g.tech.some((t) => isOpsTech(t) && t._maintaining === bld.id)) continue;
    if (!isKidsDifficulty()) bld.age = (bld.age || 0) + 1;
    if (bld.contractId && healthy(bld)) {
      const mc = maintConfig(bld.type);
      if (!kidsNoMaintFailures() && bld.age > mc.warn) {
        const failChance = (bld.age - mc.warn) * mc.rate * difficultyCfg().failMult;
        if (Math.random() < Math.min(failChance, mc.cap)) {
          bld.status = 'broken';
          bld.repairProgress = 0.4;
          notify(`⚠ ${bldRefText(bld)} ausgefallen — Wartung überfällig! (${bld.age} Mo)`, 'bad');
          autoDispatch(bld);
        }
      }
    }
  }
  // Auto-Wartung: idle Einsatztechniker suchen überfällige Gebäude (wenn 80% des Schwellenwerts erreicht)
  for (const noc of g.buildings.filter((b) => b.type === 'noc')) {
    if (criticalBacklogForNoc(noc.id)) {
      if (Math.random() < 0.08) notify('🛠 NOC priorisiert Störungen — Wartungen warten kurz', '');
      continue; // Reparatur hat Vorrang vor Wartung
    }
    const idleTechs = g.tech.filter(
      (t) => t.nocId === noc.id && isOpsTech(t) && !t.repairTarget && !t._maintaining && t.state === 'idle',
    );
    if (!idleTechs.length) continue;
    // Gebäude nach Dringlichkeit sortieren (age/warn-Verhältnis)
    const needsMaint = g.buildings
      .filter(
        (b) =>
          b.status !== 'broken' &&
          b.status !== 'destroyed' &&
          b.status !== 'fire' &&
          !hasOpsTaskOnBuilding(b.id) &&
          nocForBld(b)?.id === noc.id,
      )
      .map((b) => ({ bld: b, ratio: (b.age || 0) / maintConfig(b.type).warn }))
      .filter((x) => x.ratio >= 0.8)
      .sort((a, b) => b.ratio - a.ratio);
    for (let i = 0; i < Math.min(idleTechs.length, needsMaint.length); i++) {
      const { bld } = needsMaint[i],
        tech = idleTechs[i],
        d = B[bld.type];
      tech.tx = bld.x + Math.floor(d.w / 2);
      tech.ty = bld.y + Math.floor(d.h / 2);
      tech.state = 'walk';
      tech._maintaining = bld.id;
      tech.timer = 36;
      if ((bld.age || 0) >= maintConfig(bld.type).warn)
        notify(`🔧 Auto-Wartung: ${bldRefText(bld)} (${bld.age} Mo)`, '');
    }
  }

  // Kundenzufriedenheit aktualisieren
  const curPue = pueVal();
  for (const c of g.contracts) {
    const pcfg = personaCfg(c.persona);
    const blds = c.buildings.map((id) => g.buildings.find((b) => b.id === id)).filter(Boolean);
    const anyDown = blds.some((b) => b.status && b.status !== 'ok');
    const noPower = blds.some((b) => !isPowered(b));
    const noCool = blds.some((b) => !isCooled(b));
    if (anyDown || noPower || noCool) {
      let sev = 8;
      if (noPower && noCool) sev = 16;
      else if (noPower)
        sev = 14; // ohne Strom geht nichts
      else if (noCool) sev = 10;
      if (anyDown) sev = Math.max(sev, 10);
      if (c.persona === 'strict') sev += 3;
      const loss = Math.round(sev * (pcfg.satLossMult || 1));
      c.satisfaction = Math.max(0, (c.satisfaction ?? 100) - loss);
    } else {
      const gain = Math.max(1, Math.round(2 * (pcfg.satGainMult || 1)));
      c.satisfaction = Math.min(100, (c.satisfaction ?? 100) + gain);
    }
    if (c.persona === 'green') {
      if (curPue != null && curPue <= 1.28) c.satisfaction = Math.min(100, (c.satisfaction ?? 100) + 2);
      else if (curPue != null && curPue >= 1.55) c.satisfaction = Math.max(0, (c.satisfaction ?? 100) - 3);
    }
    if (c.persona === 'saver') {
      const stress = (g.powerEventMult || 1) > 1 || (g.heatWaveMonths || 0) > 0;
      if (stress) c.satisfaction = Math.max(0, (c.satisfaction ?? 100) - 1);
    }
    if (c.persona === 'strict' && (g.gridOutageMs || 0) > 0) {
      c.satisfaction = Math.max(0, (c.satisfaction ?? 100) - 2);
    }
    // Einsteigerprofile: nie unter 25 fallen lassen (weniger Frustspirale).
    if (isBeginnerDifficulty()) c.satisfaction = Math.max(25, c.satisfaction ?? 25);
    // Narrative Kundenmeldungen bei Zufriedenheits-Schwellen (einmalig je Schwelle)
    const sat = c.satisfaction ?? 100;
    if (!isBeginnerDifficulty() && sat < 60 && sat >= 40 && !c._inc60) {
      c._inc60 = true;
      addIncident(c.name, 'warning60');
    }
    if (!isBeginnerDifficulty() && sat < 40 && !c._inc40) {
      c._inc40 = true;
      addIncident(c.name, 'warning40');
    }
    // Reset wenn Zufriedenheit sich wieder erholt
    if (sat >= 65) {
      delete c._inc60;
      delete c._inc40;
    }
  }
  // Frühe Kündigung bei sehr schlechter Zufriedenheit
  for (const c of [...g.contracts]) {
    if ((c.satisfaction ?? 100) < 20 && !c._cancelWarned) {
      c._cancelWarned = true;
      notify(`😡 ${c.name} ist extrem unzufrieden — droht mit Kündigung!`, 'bad');
    }
    if ((c.satisfaction ?? 100) < 10 && !isBeginnerDifficulty()) {
      notify(`😡 ${c.name} kündigt wegen mangelhaftem Service!`, 'bad');
      sfxEventBad();
      terminateContract(c.id, {
        penalty: Math.round(c.perMonth * (c.slaPenaltyMult || 1.7)),
        reason: 'failure',
      });
    }
  }

  // Frühwarnung 3 Monate vor Ablauf (1 Monat bevor das 🔄-Offer erscheint)
  for (const c of g.contracts) {
    if (c.remaining === 3 && !c._renewWarnSent) {
      c._renewWarnSent = true;
      notify(`📋 ${c.name}: Vertrag läuft in 3 Monaten ab (${fm(c.perMonth)}/Mo)`, '');
    }
  }
  for (const c of g.contracts) c.remaining--;
  const expC = g.contracts.filter((c) => c.remaining <= 0);
  for (const c of expC) {
    const lostRev = c.perMonth;
    terminateContract(c.id);
    sfxExpired();
    notify(`📦 ${c.name} ausgezogen — ${fm(lostRev)}/Mo Einnahmen weg`, 'bad');
    showContractExpiredBanner(c.name, lostRev);
    // Sofort neues Angebot spawnen damit Platz nicht lang leer bleibt
    setTimeout(() => spawnOffer(), 800);
  }

  // Verlängerungsangebote: 2 Monate vor Vertragsende
  let renewalOffersCreated = 0;
  let renewalDiscountCount = 0;
  let renewalRejectedCount = 0;
  let autoRenewedCount = 0;
  for (const c of g.contracts) {
    if (c.remaining === 2 && !g.offers.some((o) => o.renewal && o.contractId === c.id)) {
      const sat = c.satisfaction ?? 100;
      const newMonths = c.months || 12;
      const seg = segCfg(c.segment || 'standard');
      const pcfg = personaCfg(c.persona);
      const marketHint = (c.type === 'cage' ? B.cage.rent : B.rack.rent) * Math.max(1, c.qty);
      const pricePressure = Math.max(0, (c.perMonth - marketHint) / Math.max(1, marketHint)); // >0 = über Markt
      let renewChance = Math.max(
        0.05,
        Math.min(0.95, 0.35 + (sat / 100) * 0.55 - seg.renewal + pcfg.renewBias - pricePressure * 0.25),
      );
      if (c.persona === 'green' && curPue != null && curPue <= 1.28)
        renewChance = Math.min(0.97, renewChance + 0.08);
      if (c.persona === 'green' && curPue != null && curPue >= 1.55)
        renewChance = Math.max(0.05, renewChance - 0.1);
      if (c.persona === 'strict' && sat < 85) renewChance = Math.max(0.05, renewChance - 0.08);
      if (Math.random() > renewChance) {
        renewalRejectedCount++;
        sfxExpired();
        continue;
      }
      // Berechne neue Rate
      let newRate;
      if (sat >= 75) {
        const pAdj = Math.min(0.22, pricePressure * 0.22);
        const dMin = -0.04 - pAdj * 0.5;
        const dMax = Math.max(dMin + 0.02, 0.12 - pAdj);
        newRate = Math.round(c.perMonth * (1 + _rr(dMin, dMax)));
      } else {
        newRate = Math.round(c.perMonth * (0.92 - Math.min(0.07, pricePressure * 0.05)));
      }
      // Sales Office Auto-Verlängerung
      const so = activeSalesOffice();
      const doAutoRenew = (so && (so.salesMode === 'renewals' || so.salesMode === 'all')) || c.autoRenew;
      if (doAutoRenew && sat >= 40) {
        c.remaining += newMonths;
        c.months = newMonths;
        c.perMonth = newRate;
        notify(
          `🔄 ${normalizeCustomerName(c.name)} automatisch verlängert — +${newMonths} Mo · ${fm(newRate)}/Mo`,
          'good',
        );
        autoRenewedCount++;
        continue;
      }
      // Normaler Weg: Verlängerungsangebot spawnen
      if (sat >= 75) {
        const offer = {
          id: g.idCtr++,
          renewal: true,
          contractId: c.id,
          name: c.name,
          type: c.type,
          qty: c.buildings.length,
          months: newMonths,
          perMonth: newRate,
          expiresIn: 4,
          segment: c.segment,
          persona: c.persona,
          requiresXC: c.requiresXC,
          requiresSplitFireComp: c.requiresSplitFireComp,
          slaPenaltyMult: c.slaPenaltyMult,
        };
        normalizeOfferPrice(offer);
        g.offers.push(offer);
        renewalOffersCreated++;
      } else if (sat >= 40) {
        const offer = {
          id: g.idCtr++,
          renewal: true,
          contractId: c.id,
          name: c.name,
          type: c.type,
          qty: c.buildings.length,
          months: newMonths,
          perMonth: newRate,
          expiresIn: 4,
          segment: c.segment,
          persona: c.persona,
          requiresXC: c.requiresXC,
          requiresSplitFireComp: c.requiresSplitFireComp,
          slaPenaltyMult: c.slaPenaltyMult,
        };
        normalizeOfferPrice(offer);
        g.offers.push(offer);
        renewalOffersCreated++;
        renewalDiscountCount++;
      } else {
        // Unzufrieden: kein Verlängerungsangebot
        renewalRejectedCount++;
        sfxExpired();
      }
    }
  }
  if (renewalOffersCreated > 0) {
    const add = renewalDiscountCount > 0 ? ` · davon ${renewalDiscountCount} mit Rabatt` : '';
    notify(`🔄 ${renewalOffersCreated} Verlängerungsangebot(e) eingegangen${add}`, 'good');
  }
  if (renewalRejectedCount > 0) {
    notify(`😐 ${renewalRejectedCount} Kunde(n) wollen nicht verlängern`, 'bad');
  }

  for (const o of g.offers) o.expiresIn--;
  const expO = g.offers.filter((o) => o.expiresIn <= 0);
  let expRenewals = 0,
    expRequests = 0;
  for (const o of expO) {
    if (o.renewal) expRenewals++;
    else expRequests++;
  }
  if (expRenewals > 0) {
    notify(`🔄 ${expRenewals} Verlängerungsangebot(e) abgelaufen`, 'bad');
  }
  if (expRequests > 0) {
    sfxExpired();
    notify(`📭 ${expRequests} Anfrage(n) abgelaufen`, '');
  }
  g.offers = g.offers.filter((o) => o.expiresIn > 0);
  maybeRandomEvent();
  settleCampusMonth();
  updateUI();
  updateOffersUI();
  updateContractsUI();
  saveAutoGame();
}

// ═══════════════════════════════════════════════════════
//  AUDIO ENGINE (Web Audio API — keine externen Dateien)
// ═══════════════════════════════════════════════════════
let _ac = null,
  _muted = false;
function getAC() {
  if (!_ac) _ac = new (window.AudioContext || window.webkitAudioContext)();
  if (_ac.state === 'suspended') _ac.resume();
  return _ac;
}

/** Einzelner Sinuston mit Decay */
function _tone(freq, type, dur, vol, delay = 0, pitchEnd = null) {
  if (!canSound()) return;
  const ac = getAC(),
    t = ac.currentTime + delay;
  const osc = ac.createOscillator(),
    g = ac.createGain();
  osc.connect(g);
  g.connect(audioFX());
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (pitchEnd) osc.frequency.exponentialRampToValueAtTime(pitchEnd, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.start(t);
  osc.stop(t + dur);
}

/** Rauschen (für Crash/Abriss) */
function _noise(dur, vol, delay = 0) {
  if (!canSound()) return;
  const ac = getAC(),
    t = ac.currentTime + delay;
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ac.createBufferSource(),
    g = ac.createGain();
  src.buffer = buf;
  src.connect(g);
  g.connect(audioFX());
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.start(t);
  src.stop(t + dur);
}

// ── Sound-Bibliothek ──

/** Gebäude platzieren — satter Klunk */
function sfxPlace() {
  _tone(160, 'sine', 0.12, 0.35);
  _tone(80, 'sine', 0.2, 0.25, 0.05);
}

/** Vertrag angenommen — kleine Fanfare */
function sfxContract() {
  [523, 659, 784, 1047].forEach((f, i) => _tone(f, 'sine', 0.22, 0.18, i * 0.09));
  _tone(1047, 'sine', 0.4, 0.12, 0.36);
}

/** Monatlicher Gewinn — Kassen-Pling */
function sfxMonthProfit() {
  _tone(880, 'sine', 0.07, 0.18);
  _tone(1320, 'sine', 0.09, 0.14, 0.06);
}

/** Monatlicher Verlust — dumpfer Ton */
function sfxMonthLoss() {
  _tone(220, 'sine', 0.25, 0.18);
  _tone(160, 'sine', 0.3, 0.12, 0.1);
}

/** Kapazitäts-Warnung — Alarm-Buzz */
function sfxWarning() {
  _tone(440, 'sawtooth', 0.08, 0.12);
  _tone(440, 'sawtooth', 0.08, 0.12, 0.12);
  _tone(340, 'sawtooth', 0.15, 0.1, 0.24);
}

/** Abriss — Knall + Rauschen */
function sfxDemolish() {
  _noise(0.18, 0.3);
  _tone(120, 'sine', 0.15, 0.25, 0.02, 40);
}

/** Positives Event (Bonus, PUE, Rabatt) */
function sfxEventGood() {
  _tone(440, 'triangle', 0.15, 0.16);
  _tone(550, 'triangle', 0.15, 0.16, 0.1);
  _tone(660, 'triangle', 0.2, 0.14, 0.2);
}

/** Negatives Event (Strompreiserhöhung, Hitzewelle) */
function sfxEventBad() {
  _tone(330, 'sawtooth', 0.18, 0.14);
  _tone(260, 'sawtooth', 0.18, 0.12, 0.12);
  _tone(196, 'sawtooth', 0.25, 0.1, 0.24);
}

/** Anfrage / Notfall-Angebot */
function sfxNewOffer() {
  _tone(660, 'sine', 0.08, 0.15);
  _tone(880, 'sine', 0.12, 0.18, 0.07);
}

/** Vertrag / Anfrage abgelaufen */
function sfxExpired() {
  _tone(440, 'sine', 0.12, 0.14);
  _tone(330, 'sine', 0.18, 0.12, 0.1);
}

/** UI-Klick (Werkzeug wählen) */
function sfxClick() {
  _tone(600, 'sine', 0.05, 0.12);
}

// ═══════════════════════════════════════════════════════
//  CANVAS + RENDERING
// ═══════════════════════════════════════════════════════
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const canvasWrap = document.getElementById('canvas-wrap');
canvas.width = GW * TILE;
canvas.height = GH * TILE;
const _staticLayerCanvas = document.createElement('canvas');
const _staticLayerCtx = _staticLayerCanvas.getContext('2d');
_staticLayerCanvas.width = canvas.width;
_staticLayerCanvas.height = canvas.height;
let _staticLayerDirty = true;
function markStaticLayerDirty() {
  _staticLayerDirty = true;
  scene.dirty = true;
}
function visibleTileBounds(pad = 0) {
  if (!canvasWrap) return { x0: 0, y0: 0, x1: GW - 1, y1: GH - 1 };
  const sl = canvasWrap.scrollLeft || 0;
  const st = canvasWrap.scrollTop || 0;
  const vw = canvasWrap.clientWidth || canvas.width;
  const vh = canvasWrap.clientHeight || canvas.height;
  const x0 = clamp(Math.floor(sl / TILE) - pad, 0, GW - 1);
  const y0 = clamp(Math.floor(st / TILE) - pad, 0, GH - 1);
  const x1 = clamp(Math.floor((sl + vw - 1) / TILE) + pad, 0, GW - 1);
  const y1 = clamp(Math.floor((st + vh - 1) / TILE) + pad, 0, GH - 1);
  return { x0, y0, x1, y1 };
}

function rebuildStaticLayer() {
  const sctx = _staticLayerCtx;
  if (!sctx) return;
  sctx.clearRect(0, 0, _staticLayerCanvas.width, _staticLayerCanvas.height);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const k = `${x},${y}`;
      const px = x * TILE,
        py = y * TILE;
      if (!g.floor[k]) {
        sctx.fillStyle = (x + y) % 2 === 0 ? '#0d121a' : '#101620';
        sctx.fillRect(px, py, TILE, TILE);
        sctx.fillStyle = 'rgba(255,255,255,.02)';
        sctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        continue;
      }
      const toneKey = (g.floorTone && g.floorTone[k]) || 'neutral';
      const pal = FLOOR_PALETTES[toneKey] || FLOOR_PALETTES.neutral;
      const u = (x + y) % 2 === 0;
      sctx.fillStyle = u ? pal.a : pal.b;
      sctx.fillRect(px, py, TILE, TILE);
      sctx.fillStyle = pal.spec;
      sctx.fillRect(px, py, TILE, 1);
      sctx.fillRect(px, py, 1, TILE);
      sctx.fillStyle = pal.shade;
      sctx.fillRect(px, py + TILE - 1, TILE, 1);
      sctx.fillRect(px + TILE - 1, py, 1, TILE);

      const hasPW = !!g.pWire[k],
        hasCW = !!g.cWire[k],
        hasBW = !!g.bWall[k],
        hasBD = !!g.bDuct[k];
      const mx = px + TILE / 2,
        my = py + TILE / 2;
      if (hasCW) {
        const bx = px + 7,
          by = py + 7,
          bw = TILE - 14,
          bh = TILE - 14;
        sctx.fillStyle = 'rgba(70,170,255,.3)';
        sctx.fillRect(bx, by, bw, bh);
        sctx.strokeStyle = 'rgba(140,220,255,.7)';
        sctx.lineWidth = 1;
        sctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        sctx.strokeStyle = 'rgba(190,240,255,.45)';
        for (let gy = by + 2; gy < by + bh - 1; gy += 4) {
          sctx.beginPath();
          sctx.moveTo(bx + 2, gy);
          sctx.lineTo(bx + bw - 3, gy);
          sctx.stroke();
        }
        sctx.fillStyle = '#7bd7ff';
        sctx.beginPath();
        sctx.arc(mx, my, 1.8, 0, Math.PI * 2);
        sctx.fill();
      }
      if (hasPW) {
        sctx.strokeStyle = 'rgba(245,145,20,.88)';
        sctx.lineWidth = 2.2;
        sctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
        sctx.strokeStyle = 'rgba(255,210,130,.5)';
        sctx.lineWidth = 1;
        sctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        sctx.fillStyle = 'rgba(255,180,60,.88)';
        sctx.fillRect(px + TILE - 7, py + 3, 3, 3);
      }
      if (hasPW && hasCW) {
        sctx.strokeStyle = 'rgba(255,255,255,.2)';
        sctx.lineWidth = 1;
        sctx.strokeRect(px + 6.5, py + 6.5, TILE - 13, TILE - 13);
      }
      if (hasBW && !hasBD) {
        const bx = px + 3,
          by = py + 3,
          bw = TILE - 6,
          bh = TILE - 6;
        sctx.fillStyle = 'rgba(244,246,248,.94)';
        sctx.fillRect(bx, by, bw, bh);
        sctx.strokeStyle = 'rgba(170,178,188,.95)';
        sctx.lineWidth = 1;
        sctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        const rowH = 5;
        for (let ry = by + 2, row = 0; ry < by + bh - 2; ry += rowH, row++) {
          const off = (row % 2) * 3;
          for (let rx = bx + 2 + off; rx < bx + bw - 2; rx += 6) {
            sctx.fillStyle = 'rgba(208,70,62,.92)';
            sctx.fillRect(rx, ry, 4, 3);
          }
        }
        sctx.strokeStyle = 'rgba(255,255,255,.35)';
        sctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
      }
      if (hasBW && hasBD) {
        const bx = px + 3,
          by = py + 3,
          bw = TILE - 6,
          bh = TILE - 6;
        const chW = 10,
          chH = 10;
        const cx = mx - chW / 2,
          cy = my - chH / 2;
        sctx.fillStyle = 'rgba(244,246,248,.92)';
        sctx.fillRect(bx, by, bw, 4);
        sctx.fillRect(bx, by + bh - 4, bw, 4);
        sctx.fillRect(bx, by + 4, 4, bh - 8);
        sctx.fillRect(bx + bw - 4, by + 4, 4, bh - 8);
        sctx.strokeStyle = 'rgba(170,178,188,.95)';
        sctx.lineWidth = 1;
        sctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        const rowH = 5;
        for (let ry = by + 2, row = 0; ry < by + bh - 2; ry += rowH, row++) {
          const off = (row % 2) * 3;
          for (let rx = bx + 2 + off; rx < bx + bw - 2; rx += 6) {
            if (rx + 4 > cx && rx < cx + chW && ry + 3 > cy && ry < cy + chH) continue;
            sctx.fillStyle = 'rgba(208,70,62,.9)';
            sctx.fillRect(rx, ry, 4, 3);
          }
        }
        sctx.fillStyle = 'rgba(110,35,30,.65)';
        sctx.fillRect(cx, cy, chW, chH);
        sctx.strokeStyle = 'rgba(255,210,190,.65)';
        sctx.strokeRect(cx + 0.5, cy + 0.5, chW - 1, chH - 1);
        sctx.fillStyle = 'rgba(230,236,242,.85)';
        sctx.fillRect(bx + 2, by + 2, 1.5, 1.5);
        sctx.fillRect(bx + bw - 3.5, by + 2, 1.5, 1.5);
        sctx.fillRect(bx + 2, by + bh - 3.5, 1.5, 1.5);
        sctx.fillRect(bx + bw - 3.5, by + bh - 3.5, 1.5, 1.5);
      }
    }
  _staticLayerDirty = false;
}

function drawStaticLayer() {
  if (!PERF_STATIC_LAYER_CACHE_ENABLED) {
    drawTerrainBase();
    drawFloor();
    return;
  }
  if (_staticLayerDirty) rebuildStaticLayer();
  // Immer gesamten Static Layer zeichnen — verhindert schwarzen Blitz beim Scrollen.
  // Der offscreen-Canvas ist bereits gecacht, drawImage ist GPU-seitig sehr günstig.
  ctx.drawImage(_staticLayerCanvas, 0, 0);
}

// ── Löschanlage (Sprinkler 1×1) — mit Upgrade-Level ──
function drawBldSprinkler(bld, px, py, pw, ph) {
  const t = performance.now() / 1000;
  const lv = sprinkLevel(bld);
  const sd = SPRINK[lv];

  // Gehäuse-Farbe je Level
  const fronts = ['#001a10', '#001828', '#141820'];
  const tops = ['#002a18', '#002040', '#1e2030'];
  const sides = ['#000e08', '#001020', '#0c1018'];
  draw3DBox(px, py, pw, ph, fronts[lv], tops[lv], sides[lv]);

  const cx = px + pw / 2,
    cy = py + ph / 2 - 2;
  const pulse = 0.3 + 0.2 * Math.sin(t * 3);

  if (lv === 0) {
    // Wasser: klassisches Sprinkler-Kreuz + Wassertropfen-Puls
    ctx.fillStyle = sd.col;
    ctx.fillRect(cx - 5, cy - 1, 10, 2);
    ctx.fillRect(cx - 1, cy - 5, 2, 10);
    ctx.strokeStyle = `rgba(0,200,80,${pulse})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.sin(t * 3) * 2 + 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (lv === 1) {
    // Hochdrucknebel: Fächerform + Nebel-Partikel-Andeutung
    ctx.strokeStyle = sd.col;
    ctx.lineWidth = 1.5;
    for (let a = -2; a <= 2; a++) {
      const ang = a * 22 * (Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(ang) * 10, cy - Math.cos(ang) * 10);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(41,182,246,${pulse})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, Math.sin(t * 4) * 2 + 6, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else {
    // Inertgas: Zylinder-Symbol + Ringwellen
    ctx.fillStyle = sd.col;
    ctx.fillRect(cx - 3, cy - 7, 6, 10); // Zylinder
    ctx.beginPath();
    ctx.ellipse(cx, cy - 7, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(176,190,197,${pulse})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + i * 3 + Math.sin(t * 2 + i) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Level-Badge + Name
  ctx.fillStyle = sd.col;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`${sd.icon}${['W', 'N', 'G'][lv]}`, cx, py + ph);

  // Aktiv-Glow wenn gerade ausgelöst
  if (bld._spkActive > 0) {
    const a = Math.min(1, bld._spkActive / 800) * (0.55 + 0.35 * Math.sin(t * 9));
    ctx.save();
    ctx.strokeStyle = `rgba(79,195,247,${a})`;
    ctx.lineWidth = 3;
    ctx.shadowColor = '#4fc3f7';
    ctx.shadowBlur = 14;
    ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

// ═══════════════════════════════════════════════════════
//  NOC-RAUM (Network Operations Center) — kompaktes Gebäude (3×2)
// ═══════════════════════════════════════════════════════

function drawBldNOC(bld, px, py) {
  const pw = B.noc.w * TILE,
    ph = B.noc.h * TILE;
  const t = performance.now() / 1000;
  const secLv = nocCyberLevel(bld);

  const glow = 0.55 + 0.2 * Math.sin(t * 1.8);
  const wallH = Math.max(20, Math.floor(ph * 0.53));
  const deskY = py + wallH + 1;

  // Raumkörper + Glow
  ctx.fillStyle = '#0a121e';
  ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = '#060c15';
  ctx.fillRect(px + 1, py + 1, pw - 2, wallH - 1);
  ctx.save();
  ctx.shadowBlur = 10;
  ctx.shadowColor = `rgba(0,165,255,${glow})`;
  ctx.strokeStyle = `rgba(80,180,255,${0.55 + 0.25 * Math.sin(t * 1.6)})`;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
  ctx.restore();

  // Monitorwand (2 Reihen x 3 Panels) — Alarmfarben wie Referenz
  const cols = 3,
    rows = 2,
    gap = 3;
  const monW = Math.floor((pw - 8 - (cols - 1) * gap) / cols);
  const monH = Math.max(6, Math.floor((wallH - 7 - (rows - 1) * gap) / rows));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const mx = px + 4 + c * (monW + gap);
      const my = py + 3 + r * (monH + gap);
      ctx.fillStyle = '#162435';
      ctx.fillRect(mx, my, monW, monH);
      ctx.fillStyle = '#05101b';
      ctx.fillRect(mx + 1, my + 1, monW - 2, monH - 2);
      const alert = (Math.floor(t * 2) + i) % 5;
      const barCol = alert === 0 ? '#e53935' : alert <= 2 ? '#fbc02d' : '#29b6f6';
      ctx.fillStyle = barCol;
      ctx.fillRect(mx + 2, my + 2, monW - 4, 3);
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      for (let l = 0; l < 3; l++)
        ctx.fillRect(mx + 3, my + 7 + l * 3, Math.max(3, monW - 8 - seededR(i * 11 + l) * 4), 1);
      const ledOn = Math.sin(t * 2.2 + i) > -0.1;
      ctx.fillStyle = ledOn ? '#00e676' : '#0b4d2e';
      ctx.fillRect(mx + monW - 3, my + monH - 3, 2, 2);
    }
  }

  // Desk + zentraler Operator (kompakt)
  ctx.fillStyle = '#203142';
  ctx.fillRect(px + 4, deskY, pw - 8, ph - deskY + py - 3);
  ctx.fillStyle = '#2d475f';
  ctx.fillRect(px + 4, deskY, pw - 8, 2);
  const opX = px + pw / 2,
    opY = deskY + 3;
  ctx.fillStyle = '#263445';
  ctx.fillRect(opX - 5, opY + 3, 10, 4); // chair
  ctx.fillStyle = '#1e2a39';
  ctx.fillRect(opX - 4, opY - 5, 8, 8); // torso
  ctx.fillStyle = '#c18b66';
  ctx.fillRect(opX - 2, opY - 9, 4, 4); // head
  ctx.fillStyle = '#0e1722';
  ctx.fillRect(opX - 3, opY - 10, 6, 2); // hair
  ctx.fillStyle = 'rgba(0,230,130,.75)'; // keyboard glow
  ctx.fillRect(opX - 7, deskY + 6, 14, 2);

  // NOC-Badge
  ctx.fillStyle = 'rgba(7,16,28,.92)';
  ctx.fillRect(px + 3, py + 2, 22, 9);
  ctx.strokeStyle = 'rgba(110,210,255,.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 3.5, py + 2.5, 21, 8);
  ctx.fillStyle = 'rgba(150,230,255,.95)';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOC', px + 14, py + 7);

  if (secLv > 0) {
    const badge = 'CYB-I';
    ctx.fillStyle = 'rgba(7,20,40,.95)';
    ctx.fillRect(px + pw - 26, py + 2, 23, 9);
    ctx.strokeStyle = 'rgba(88,166,255,.85)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + pw - 25.5, py + 2.5, 22, 8);
    ctx.fillStyle = '#9ed0ff';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, px + pw - 14, py + 7);
    ctx.strokeStyle = 'rgba(88,166,255,.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3);
  }
}

function drawBldSalesOffice(bld, px, py) {
  const pw = B.sales_office.w * TILE,
    ph = B.sales_office.h * TILE; // 96×64
  const t = performance.now() / 1000;
  const mode = bld.salesMode || 'off';

  // Background
  ctx.fillStyle = '#0c1a2e';
  ctx.fillRect(px, py, pw, ph);

  // Border glow — color signals active mode
  const glowCol = mode === 'all' ? '#00c853' : mode === 'renewals' ? '#ffab00' : '#1f6feb';
  ctx.save();
  ctx.shadowBlur = 9;
  ctx.shadowColor = glowCol;
  ctx.strokeStyle = glowCol + (mode === 'off' ? '55' : '88');
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
  ctx.restore();

  // ── Network map panel (top 28px) ──
  const mapH = 27;
  ctx.fillStyle = '#060f1c';
  ctx.fillRect(px + 2, py + 2, pw - 4, mapH - 1);

  // 5 nodes arranged as a mini-topology
  const NX = px + 4,
    NY = py + 3,
    NW = pw - 8,
    NH = mapH - 4;
  const nodes = [
    { x: 0.12, y: 0.45 },
    { x: 0.35, y: 0.18 },
    { x: 0.55, y: 0.72 },
    { x: 0.68, y: 0.22 },
    { x: 0.88, y: 0.5 },
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [1, 4],
  ];

  // Edges
  ctx.strokeStyle = '#1a3860';
  ctx.lineWidth = 1;
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(NX + nodes[a].x * NW, NY + nodes[a].y * NH);
    ctx.lineTo(NX + nodes[b].x * NW, NY + nodes[b].y * NH);
    ctx.stroke();
  }

  // Animated data pulses along edges
  for (let i = 0; i < edges.length; i++) {
    const [a, b] = edges[i];
    const prog = (t * 0.55 + i * 0.37) % 1;
    const ax = NX + nodes[a].x * NW,
      ay = NY + nodes[a].y * NH;
    const bx = NX + nodes[b].x * NW,
      by = NY + nodes[b].y * NH;
    ctx.fillStyle = mode === 'all' ? '#00e676' : mode === 'renewals' ? '#ffca28' : '#4fc3f7';
    ctx.beginPath();
    ctx.arc(ax + (bx - ax) * prog, ay + (by - ay) * prog, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nodes
  for (let i = 0; i < nodes.length; i++) {
    const nx = NX + nodes[i].x * NW,
      ny = NY + nodes[i].y * NH;
    ctx.fillStyle = '#1c3a60';
    ctx.beginPath();
    ctx.arc(nx, ny, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3880cc';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(nx, ny, 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ── Desk area (bottom ~36px) ──
  const deskTop = py + mapH + 1;
  ctx.fillStyle = '#0f1e30';
  ctx.fillRect(px + 2, deskTop, pw - 4, ph - mapH - 3);
  // subtle vertical divider
  ctx.strokeStyle = '#162840';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + pw / 2, deskTop + 2);
  ctx.lineTo(px + pw / 2, py + ph - 3);
  ctx.stroke();

  // ── Person A (left): tippt am Computer ──
  {
    const cx = px + 22,
      cy = deskTop + 4;
    // Schreibtisch
    ctx.fillStyle = '#1e3348';
    ctx.fillRect(cx - 13, cy + 17, 26, 4);
    ctx.fillStyle = '#253d57';
    ctx.fillRect(cx - 13, cy + 17, 26, 2); // Tischkante heller
    // Monitor-Fuß + Bezel
    ctx.fillStyle = '#111f30';
    ctx.fillRect(cx - 1, cy + 14, 2, 3);
    ctx.fillStyle = '#192839';
    ctx.fillRect(cx - 8, cy + 5, 16, 10);
    ctx.fillStyle = '#0c2040';
    ctx.fillRect(cx - 7, cy + 6, 14, 8);
    // Screen: animierter Cursor-Blink + Textzeilen
    const blink = Math.floor(t * 2) % 2 === 0;
    for (let l = 0; l < 3; l++) {
      const lw = Math.round(seededR(l * 17 + 3) * 8) + 3;
      ctx.fillStyle = '#2a5080';
      ctx.fillRect(cx - 6, cy + 7 + l * 2, lw, 1);
    }
    if (blink) {
      ctx.fillStyle = '#58a6ff';
      ctx.fillRect(cx + 1, cy + 7, 1, 5);
    }
    // Tastatur
    ctx.fillStyle = '#1a3050';
    ctx.fillRect(cx - 8, cy + 21, 16, 3);
    ctx.fillStyle = '#223c5c';
    for (let k = 0; k < 4; k++) ctx.fillRect(cx - 7 + k * 4, cy + 22, 3, 1);
    // Stuhl (Rückenlehne)
    ctx.fillStyle = '#1e3a52';
    ctx.fillRect(cx - 5, cy + 26, 10, 3);
    ctx.fillStyle = '#18303f';
    ctx.fillRect(cx - 4, cy + 23, 8, 1); // Schultern-Linie
    // Körper / Oberkörper
    ctx.fillStyle = '#1a2f44';
    ctx.fillRect(cx - 4, cy + 17, 8, 7);
    // Arme — leicht animiert (tippen)
    const typeBob = Math.sin(t * 8) * 1.2;
    ctx.fillStyle = '#c18b66';
    // linker Arm: runter zur Tastatur
    ctx.fillRect(cx - 8, cy + 18 + Math.round(typeBob > 0 ? typeBob : 0), 3, 5);
    // rechter Arm
    ctx.fillRect(cx + 5, cy + 18 + Math.round(typeBob < 0 ? -typeBob : 0), 3, 5);
    // Kopf
    ctx.fillStyle = '#c18b66';
    ctx.fillRect(cx - 3, cy + 11, 6, 6);
    ctx.fillStyle = '#0d1e2e';
    ctx.fillRect(cx - 3, cy + 11, 6, 2); // Haare
    // winzige Augen
    ctx.fillStyle = '#1a1a2a';
    ctx.fillRect(cx - 2, cy + 14, 1, 1);
    ctx.fillRect(cx + 1, cy + 14, 1, 1);
  }

  // ── Person B (right): telefoniert ──
  {
    const cx = px + 74,
      cy = deskTop + 4;
    // Schreibtisch
    ctx.fillStyle = '#1e3348';
    ctx.fillRect(cx - 13, cy + 17, 26, 4);
    ctx.fillStyle = '#253d57';
    ctx.fillRect(cx - 13, cy + 17, 26, 2);
    // Monitor (leicht zur Seite gedreht / schmal)
    ctx.fillStyle = '#111f30';
    ctx.fillRect(cx - 1, cy + 14, 2, 3);
    ctx.fillStyle = '#192839';
    ctx.fillRect(cx - 7, cy + 5, 14, 10);
    ctx.fillStyle = '#102030';
    ctx.fillRect(cx - 6, cy + 6, 12, 8);
    // Screen: CRM/Pipeline Ansicht (grüne Balken)
    for (let l = 0; l < 3; l++) {
      const filled = seededR(l * 11 + 7) > 0.4;
      ctx.fillStyle = filled ? '#1a5c30' : '#112a1a';
      ctx.fillRect(cx - 5, cy + 7 + l * 2, 11, 1);
      if (filled) {
        ctx.fillStyle = '#2ea04f';
        ctx.fillRect(cx - 5, cy + 7 + l * 2, Math.round(seededR(l * 9 + 2) * 8) + 2, 1);
      }
    }
    // Stuhl
    ctx.fillStyle = '#1e3a52';
    ctx.fillRect(cx - 5, cy + 26, 10, 3);
    ctx.fillStyle = '#18303f';
    ctx.fillRect(cx - 4, cy + 23, 8, 1);
    // Körper
    ctx.fillStyle = '#1a2f44';
    ctx.fillRect(cx - 4, cy + 17, 8, 7);
    // Kopf (leicht angewinkelt → telefoniert nach links)
    ctx.fillStyle = '#a0704e';
    ctx.fillRect(cx - 4, cy + 11, 6, 6);
    ctx.fillStyle = '#1a1200';
    ctx.fillRect(cx - 4, cy + 11, 6, 2);
    ctx.fillStyle = '#1a1a2a';
    ctx.fillRect(cx - 3, cy + 14, 1, 1);
    ctx.fillRect(cx, cy + 14, 1, 1);
    // Rechter Arm: hoch ans Ohr — leicht wippend
    const phoneBob = Math.sin(t * 1.8) * 0.8;
    ctx.fillStyle = '#a0704e';
    // Unterarm schräg nach oben
    ctx.save();
    ctx.translate(cx + 3, cy + 19);
    ctx.rotate(-0.7 + phoneBob * 0.05);
    ctx.fillStyle = '#c8a077';
    ctx.fillRect(0, -6, 2, 7);
    ctx.restore();
    // Telefon/Hörer (kleines Rechteck am Ohr)
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(cx + 3, cy + 10, 3, 5);
    ctx.fillStyle = '#3a3a50';
    ctx.fillRect(cx + 3, cy + 10, 3, 1);
    // linker Arm: liegt auf Tisch
    ctx.fillStyle = '#a0704e';
    ctx.fillRect(cx - 8, cy + 19, 5, 4);
    // Notizbuch auf Tisch
    ctx.fillStyle = '#1e4a28';
    ctx.fillRect(cx - 12, cy + 18, 8, 3);
    ctx.fillStyle = '#2a6636';
    ctx.fillRect(cx - 12, cy + 18, 8, 1);
    for (let l = 0; l < 2; l++) {
      ctx.fillStyle = '#1a8a3a';
      ctx.fillRect(cx - 11, cy + 19 + l, 6, 0.5);
    }
  }

  // ── SALES badge ──
  ctx.fillStyle = 'rgba(6,14,26,.93)';
  ctx.fillRect(px + 2, py + 2, 30, 9);
  ctx.strokeStyle = 'rgba(63,147,255,.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 2.5, py + 2.5, 29, 8);
  ctx.fillStyle = 'rgba(140,195,255,.95)';
  ctx.font = 'bold 6.5px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SALES', px + 17, py + 7);

  // ── Mode dot (top-right corner) ──
  const dotCol = mode === 'all' ? '#00e676' : mode === 'renewals' ? '#ffa500' : '#2a3a4a';
  const dotBright = mode !== 'off' && 0.7 + 0.3 * Math.sin(t * 2.5);
  ctx.fillStyle = dotCol;
  ctx.globalAlpha = mode === 'off' ? 1 : dotBright;
  ctx.beginPath();
  ctx.arc(px + pw - 5, py + 6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// ═══════════════════════════════════════════════════════
//  LIVE-EFFECTS — Partikel, Techniker, Flow
// ═══════════════════════════════════════════════════════

// ── Partikel spawnen ──
function spawnParticle(o) {
  if (PERF_PARTICLE_BUDGET_ENABLED && g.particles.length >= PERF_PARTICLE_MAX) return false;
  g.particles.push({ life: o.life || 40, maxLife: o.life || 40, ...o });
  return true;
}

/** Floating money/text pop, aufsteigend */
function spawnMoneyPop(wx, wy, text, col) {
  spawnParticle({
    x: wx,
    y: wy,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -1.2 - Math.random() * 0.8,
    col: col || '#3fb950',
    text,
    type: 'text',
    size: 10,
    life: 55,
  });
}
/** Funken-Burst (Vertrags-Feiern) */
function spawnBurst(wx, wy, col, n) {
  for (let i = 0; i < (n || 12); i++) {
    const ang = Math.random() * Math.PI * 2,
      sp = 1.5 + Math.random() * 3;
    spawnParticle({
      x: wx,
      y: wy,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      col,
      size: 2 + Math.random() * 2,
      type: 'dot',
      life: 30 + Math.random() * 20,
    });
  }
}
/** Canvas-Banner (Event-Meldung) */
function showBanner(text, col, duration) {
  if (
    !studio.ready ||
    !text ||
    prefs.reduced ||
    !/(Stabilitätsbonus|\$.*diesen Monat|Verlust|erreicht|Monatsbonus)/.test(text)
  )
    return;
  const el = document.getElementById('notice');
  el.textContent = cleanText(text);
  el.style.color = col;
  clearTimeout(studio.noticeTimer);
  studio.noticeTimer = setTimeout(() => {
    el.textContent = '';
  }, 1950);
}

// ── Datenfluss-Partikel entlang Leitungen ──
let _flowTimer = 0;
let _eventDiag = {
  lastCheckMonthAbs: 0,
  lastResult: 'noch keine Prüfung',
  lastType: '-',
  lastRoll: null,
  lastEligible: '-',
  lastOverdue: '-',
};
function spawnFlowParticles() {
  // Strom-Partikel (orange) entlang pWire → Racks
  const pKeys = Object.keys(g.pWire);
  if (pKeys.length) {
    const k = pKeys[Math.floor(Math.random() * pKeys.length)];
    const ci = k.indexOf(','),
      tx = +k.slice(0, ci),
      ty = +k.slice(ci + 1);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const d = dirs[Math.floor(Math.random() * 4)];
    const nx = tx + d[0],
      ny = ty + d[1],
      nk = `${nx},${ny}`;
    if (g.pWire[nk] || g.pReach.has(nk)) {
      spawnParticle({
        x: tx * TILE + TILE / 2,
        y: ty * TILE + TILE / 2,
        vx: d[0] * (1.8 + Math.random() * 1.4),
        vy: d[1] * (1.8 + Math.random() * 1.4),
        col: '#ff8c00',
        size: 2,
        type: 'flow',
        life: 18 + Math.random() * 10,
        alpha: 0.8,
      });
    }
  }
  // Kälte-Partikel (blau) entlang cWire
  const cKeys = Object.keys(g.cWire);
  if (cKeys.length) {
    const k = cKeys[Math.floor(Math.random() * cKeys.length)];
    const ci = k.indexOf(','),
      tx = +k.slice(0, ci),
      ty = +k.slice(ci + 1);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const d = dirs[Math.floor(Math.random() * 4)];
    const nx = tx + d[0],
      ny = ty + d[1],
      nk = `${nx},${ny}`;
    if (g.cWire[nk] || g.cReach.has(nk)) {
      spawnParticle({
        x: tx * TILE + TILE / 2,
        y: ty * TILE + TILE / 2,
        vx: d[0] * (1.6 + Math.random() * 1.2),
        vy: d[1] * (1.6 + Math.random() * 1.2),
        col: '#00aaff',
        size: 1.8,
        type: 'flow',
        life: 18 + Math.random() * 10,
        alpha: 0.7,
      });
    }
  }
}

// ── Multi-Techniker-System ──
// Typen: 'field' = Feldtechniker (Helm+Weste), 'admin' = IT-Admin (Laptop)
// Anzahl skaliert mit Bodenfläche + IT-Gebäuden

function nocSpawn(noc) {
  const n = noc || g.buildings.find((b) => b.type === 'noc');
  return n ? { x: n.x + Math.floor(B.noc.w / 2), y: n.y + Math.floor(B.noc.h / 2) } : { x: 1, y: 1 };
}
const TECH_SKIN_TONES = ['#f2c6a2', '#dba07d', '#c8906a', '#a86d4c', '#8b573a', '#6e4530'];
const TECH_HAIR_TONES = ['#1c120b', '#2a1a0a', '#51321f', '#704830', '#101820', '#4a4a4a'];
const TECH_FIELD_OUTFITS = [
  {
    pants: '#2e4060',
    boots: '#1a2a40',
    vest: '#c85a0a',
    stripe: 'rgba(255,220,0,.72)',
    helmet: '#d4a800',
    helmetShade: '#b88e00',
  },
  {
    pants: '#32495f',
    boots: '#1c2d42',
    vest: '#b94e16',
    stripe: 'rgba(255,232,120,.75)',
    helmet: '#f0b400',
    helmetShade: '#c99600',
  },
  {
    pants: '#30456b',
    boots: '#1b2940',
    vest: '#d07012',
    stripe: 'rgba(255,236,145,.78)',
    helmet: '#f4c130',
    helmetShade: '#b38412',
  },
];
const TECH_ADMIN_OUTFITS = [
  { pants: '#303050', shoes: '#181820', jacket: '#253050', accent: 'rgba(80,160,255,.6)' },
  { pants: '#2f3348', shoes: '#171a23', jacket: '#2a3042', accent: 'rgba(120,200,255,.65)' },
  { pants: '#2b3146', shoes: '#121620', jacket: '#1f3654', accent: 'rgba(110,190,255,.62)' },
];
const CYBER_FIELD_OUTFIT = {
  pants: '#2b4f78',
  boots: '#1b2f4a',
  vest: '#1f66c1',
  stripe: 'rgba(160,215,255,.78)',
  helmet: '#f0b400',
  helmetShade: '#c99600',
};
function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function createTechLook(type) {
  return {
    skin: pickOne(TECH_SKIN_TONES),
    hair: pickOne(TECH_HAIR_TONES),
    hairStyle: Math.random() < 0.45 ? 'short' : Math.random() < 0.75 ? 'long' : 'bun',
    outfit: type === 'field' ? pickOne(TECH_FIELD_OUTFITS) : pickOne(TECH_ADMIN_OUTFITS),
    visor: Math.random() < 0.35,
  };
}
function makeTech(type, noc) {
  const s = nocSpawn(noc);
  return {
    type,
    nocId: noc?.id || null,
    x: s.x,
    y: s.y,
    tx: s.x,
    ty: s.y,
    state: 'idle',
    timer: Math.floor(Math.random() * 20),
    dir: 1,
    frame: Math.random(),
    look: createTechLook(type),
  };
}
function isOpsTech(tc) {
  return !!tc && (tc.type === 'field' || tc.type === 'admin');
}

// ── NOC-Radius-Hilfsfunktionen ──
// Rechteck-Radius (Chebyshev): besser für Grid-Spiele
function nocCoversTile(noc, tx, ty) {
  const r = B.noc.serviceRadius;
  const cx = noc.x + B.noc.w / 2,
    cy = noc.y + B.noc.h / 2;
  return Math.abs(tx + 0.5 - cx) <= r && Math.abs(ty + 0.5 - cy) <= r;
}
let _nocForBldCache = null;
function invalidateNocForBldCache() {
  _nocForBldCache = null;
}
// O(1) Vertrags-Lookup für drawBuildings() (ersetzt g.contracts.find pro Gebäude)
let _contractByIdMap = null;
function invalidateContractByIdCache() {
  _contractByIdMap = null;
}
function contractById(id) {
  if (!id) return null;
  if (!_contractByIdMap) _contractByIdMap = new Map(g.contracts.map((c) => [c.id, c]));
  return _contractByIdMap.get(id) ?? null;
}
function _buildNocForBldCache() {
  _nocForBldCache = new Map();
  const nocs = g.buildings.filter((b) => b.type === 'noc');
  for (const bld of g.buildings) {
    const d = B[bld.type];
    const noc = nocs.find((n) => {
      for (let dx = 0; dx < d.w; dx++)
        for (let dy = 0; dy < d.h; dy++) {
          if (nocCoversTile(n, bld.x + dx, bld.y + dy)) return true;
        }
      return false;
    });
    _nocForBldCache.set(bld.id, noc || null);
  }
}
function nocForBld(bld) {
  if (!_nocForBldCache) _buildNocForBldCache();
  return _nocForBldCache.get(bld.id) ?? null;
}
function totalUPSBridgeKW() {
  return g.buildings
    .filter(
      (b) =>
        B[b.type].bridgeKW &&
        b.status !== 'destroyed' &&
        b.status !== 'fire' &&
        isBuildingPoweredByReach(b, g.pReachGrid),
    )
    .reduce((s, b) => s + B[b.type].bridgeKW, 0);
}
// Cache für upsProtectedSet — wird nach recompute() invalidiert
let _upsSetCache = null;
function invalidateUpsCache() {
  _upsSetCache = null;
}
// Gibt zurück welche gebuchten IT-Gebäude durch USV abgedeckt sind (kapazitätsbasiert, kein Radius).
// Priorität: mission > premium > standard > value; innerhalb gleicher Prio: höherer Verbrauch zuerst.
function upsProtectedSet() {
  if (_upsSetCache) return _upsSetCache;
  const cap = totalUPSBridgeKW();
  if (cap <= 0) {
    _upsSetCache = new Set();
    return _upsSetCache;
  }
  const SEG_PRIO = { mission: 0, premium: 1, standard: 2, value: 3 };
  const contractMap = new Map(g.contracts.map((c) => [c.id, c]));
  const candidates = g.buildings
    .filter((b) => B[b.type].cat === 'it' && b.contractId && b.status !== 'destroyed')
    .map((b) => {
      const c = contractMap.get(b.contractId);
      const prio = SEG_PRIO[c?.segment || 'standard'] ?? 2;
      return { b, prio, kw: effPowerDraw(b) };
    })
    .sort((a, b) => a.prio - b.prio || b.kw - a.kw);
  const covered = new Set();
  let rem = cap;
  for (const { b, kw } of candidates) {
    if (rem >= kw) {
      covered.add(b.id);
      rem -= kw;
    }
  }
  _upsSetCache = covered;
  return covered;
}
function upsCoversIT(itBld) {
  return upsProtectedSet().has(itBld.id);
}

function inertGasCompartmentReady(sprinkBld) {
  if (!sprinkBld || sprinkBld.type !== 'sprinkler') return false;
  if (sprinkLevel(sprinkBld) !== 2) return true;
  const k = `${sprinkBld.x},${sprinkBld.y}`;
  const islandId = g.floorIsland?.[k];
  return !!(islandId && g.islandHasWall?.[islandId]);
}
function sprinklerOperationalForFire(sprinkBld, requireActive = true) {
  if (!sprinkBld || sprinkBld.type !== 'sprinkler') return false;
  if (requireActive && sprinkBld.status && sprinkBld.status !== 'ok') return false;
  return inertGasCompartmentReady(sprinkBld);
}
function sprinklerCanCoverTarget(sprinkBld, targetBld) {
  if (!sprinkBld || !targetBld) return false;
  // Mit echten Brandabschnitten: strikt innerhalb desselben Abschnitts.
  if (sprinkBld._fireIsReal || targetBld._fireIsReal) {
    return (
      sprinkBld._fireComp != null &&
      targetBld._fireComp != null &&
      sprinkBld._fireComp === targetBld._fireComp
    );
  }
  // Ohne Brandabschnitt: innerhalb derselben Bauinsel.
  if (sprinkBld._islandComp != null && targetBld._islandComp != null) {
    return sprinkBld._islandComp === targetBld._islandComp;
  }
  return true;
}

// Sprinkler-Suche für ein Gebäude — Chebyshev-Abstand zur nächsten Footprint-Kachel
// (korrekt für große Gebäude wie cage: Sprinkler am Rand zählt trotzdem)
function sprinklerForBld(bld) {
  const d = B[bld.type];
  return g.buildings.find((b) => {
    if (!sprinklerOperationalForFire(b, true)) return false;
    if (!sprinklerCanCoverTarget(b, bld)) return false;
    if (b._supp || g.buildings.some((o) => o._supp && o._supp.sprinkId === b.id)) return false;
    const r = sprinkData(b).radius;
    const sx = b.x + 0.5,
      sy = b.y + 0.5;
    const dx = Math.max(0, bld.x - sx, sx - (bld.x + d.w));
    const dy = Math.max(0, bld.y - sy, sy - (bld.y + d.h));
    return Math.max(dx, dy) <= r;
  });
}
function sprinklerCoversBld(bld, requireActive = true) {
  const d = B[bld.type];
  if (!d) return false;
  return g.buildings.some((s) => {
    if (!sprinklerOperationalForFire(s, requireActive)) return false;
    if (!sprinklerCanCoverTarget(s, bld)) return false;
    const r = sprinkData(s).radius;
    const sx = s.x + 0.5,
      sy = s.y + 0.5;
    const dx = Math.max(0, bld.x - sx, sx - (bld.x + d.w));
    const dy = Math.max(0, bld.y - sy, sy - (bld.y + d.h));
    return Math.max(dx, dy) <= r;
  });
}
function isCriticalFireWatchBld(bld) {
  if (!bld) return false;
  if (bld.status === 'destroyed') return false;
  const d = B[bld.type];
  return !!(d?.powerGen || d?.cooling || bld.type === 'noc');
}
function criticalFireWatchMissing(requireActive = true) {
  return g.buildings.filter((b) => isCriticalFireWatchBld(b) && !sprinklerCoversBld(b, requireActive));
}

// Löschanlage auslösen — startet animierten Löschvorgang (nicht sofort)
function activateSprinkler(sprinkBld, bld) {
  if (bld._supp) return; // läuft schon
  const lv = sprinkLevel(sprinkBld),
    sd = SPRINK[lv];
  const d = B[bld.type];
  const fcx = (bld.x + d.w / 2) * TILE,
    fcy = (bld.y + d.h / 2) * TILE;

  // Sprinkler Aktiv-Glow für Dauer des Löschvorgangs
  sprinkBld._spkActive = sd.suppTime + 800;

  // Suppression-Zustand am Gebäude hinterlegen
  bld._supp = { sprinkId: sprinkBld.id, lv, timer: 0, total: sd.suppTime };
  if (bld.fireIntensity == null) bld.fireIntensity = 0.2;

  // Initiale Aktivierungs-Partikel
  spawnBurst(fcx, fcy, sd.col, 8);
  notify(`${sd.icon} ${sd.name}-Anlage aktiviert — ${bldRefText(bld)} wird gelöscht…`, '');
  sfxEventGood();
}

/** Bounding-Box aller Bodenkacheln */
function floorBounds() {
  const keys = Object.keys(g.floor);
  if (!keys.length) return null;
  let x0 = GW,
    x1 = 0,
    y0 = GH,
    y1 = 0;
  for (const k of keys) {
    const ci = k.indexOf(','),
      x = +k.slice(0, ci),
      y = +k.slice(ci + 1);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1 };
}

/** Zielauswahl je Typ — bleibt im NOC-Radius */
function pickTarget(tc) {
  const myNoc = g.buildings.find((b) => b.id === tc.nocId);

  // Gelegentlich zurück zum NOC
  if (Math.random() < 0.18) return nocSpawn(myNoc);

  // Kacheln die in meinem NOC-Radius liegen
  const allFloor = Object.keys(g.floor);
  const myFloor = myNoc
    ? allFloor.filter((k) => {
        const ci = k.indexOf(','),
          x = +k.slice(0, ci),
          y = +k.slice(ci + 1);
        return nocCoversTile(myNoc, x, y);
      })
    : allFloor;
  if (!myFloor.length) return nocSpawn(myNoc);

  if (tc.type === 'security') {
    // Perimeter des NOC-Radius patrouillieren
    const b = floorBounds();
    if (!b) return nocSpawn(myNoc);
    const side = Math.floor(Math.random() * 4);
    const rnd = (a, b2) => a + Math.floor(Math.random() * (b2 - a + 1));
    switch (side) {
      case 0:
        return { x: rnd(b.x0, b.x1), y: b.y0 };
      case 1:
        return { x: b.x1, y: rnd(b.y0, b.y1) };
      case 2:
        return { x: rnd(b.x0, b.x1), y: b.y1 };
      default:
        return { x: b.x0, y: rnd(b.y0, b.y1) };
    }
  }
  if (tc.type === 'admin') {
    // Kaputte/brennende Gebäude bevorzugen — aber nicht wenn Löschanlage schon aktiv
    const broken = g.buildings.filter(
      (b) =>
        b.status &&
        b.status !== 'ok' &&
        b.status !== 'destroyed' &&
        !b._supp &&
        (!myNoc || nocForBld(b)?.id === myNoc.id),
    );
    if (broken.length && Math.random() < 0.5) {
      const b = broken[Math.floor(Math.random() * broken.length)],
        d = B[b.type];
      return { x: b.x + Math.floor(d.w / 2), y: b.y + Math.floor(d.h / 2) };
    }
    const itBlds = g.buildings.filter(
      (b) =>
        (B[b.type].cat === 'it' || B[b.type].cat === 'network') &&
        b.status !== 'destroyed' &&
        !b._supp &&
        (!myNoc || nocForBld(b)?.id === myNoc.id),
    );
    if (itBlds.length) {
      const b = itBlds[Math.floor(Math.random() * itBlds.length)],
        d = B[b.type];
      return { x: b.x + Math.floor(Math.random() * d.w), y: b.y + Math.floor(Math.random() * d.h) };
    }
  }
  // Feldtechniker: random Kachel im Radius
  const k = myFloor[Math.floor(Math.random() * myFloor.length)];
  const ci = k.indexOf(',');
  return { x: +k.slice(0, ci), y: +k.slice(ci + 1) };
}

function isCriticalCustomerBld(b) {
  return b && (b.type === 'rack' || b.type === 'cage' || b.type === 'suite');
}
function isBrokenForPriority(b) {
  return !!(
    b &&
    b.status &&
    b.status !== 'ok' &&
    b.status !== 'destroyed' &&
    !(b._fireRepairLockMs > 0 && b.status !== 'fire')
  );
}
function hasOpsTaskOnBuilding(bldId, exceptTech) {
  return g.tech.some(
    (t) => t !== exceptTech && isOpsTech(t) && (t.repairTarget === bldId || t._maintaining === bldId),
  );
}
function techLabel(tc) {
  if (!tc) return 'tech?';
  const tx = Math.round(tc.x ?? 0),
    ty = Math.round(tc.y ?? 0);
  return `${tc.type || 'ops'}@${tx},${ty}/noc${tc.nocId ?? '?'}`;
}
function isTechDebugEnabled() {
  try {
    return !!(window.__techDebug || localStorage.getItem('dc_debug_tech') === '1');
  } catch (_) {
    return !!window.__techDebug;
  }
}
function techDbg(msg, data) {
  if (!isTechDebugEnabled()) return;
  if (data !== undefined) console.log('[TECHDBG]', msg, data);
  else console.log('[TECHDBG]', msg);
}
function criticalBacklogForNoc(nocId) {
  return g.buildings.some(
    (b) =>
      isCriticalCustomerBld(b) &&
      isBrokenForPriority(b) &&
      nocForBld(b)?.id === nocId &&
      !hasOpsTaskOnBuilding(b.id),
  );
}
function pickCriticalRepairForNoc(nocId, fromTech) {
  const cands = g.buildings.filter(
    (b) =>
      isCriticalCustomerBld(b) &&
      isBrokenForPriority(b) &&
      nocForBld(b)?.id === nocId &&
      !hasOpsTaskOnBuilding(b.id),
  );
  if (!cands.length) return null;
  const sev = (b) => {
    if (b.status === 'fire') return 4;
    if (b.status === 'overheating') return 3;
    if (b.status === 'broken') return 2;
    return 1;
  };
  cands.sort((a, b) => {
    const ds = sev(b) - sev(a);
    if (ds) return ds;
    const ax = a.x + B[a.type].w / 2,
      ay = a.y + B[a.type].h / 2;
    const bx = b.x + B[b.type].w / 2,
      by = b.y + B[b.type].h / 2;
    return Math.hypot(fromTech.x - ax, fromTech.y - ay) - Math.hypot(fromTech.x - bx, fromTech.y - by);
  });
  return cands[0];
}
function pickFireRepairForNoc(nocId, fromTech) {
  const cands = g.buildings.filter(
    (b) => b.status === 'fire' && nocForBld(b)?.id === nocId && !hasOpsTaskOnBuilding(b.id),
  );
  if (!cands.length) return null;
  cands.sort((a, b) => {
    const ax = a.x + B[a.type].w / 2,
      ay = a.y + B[a.type].h / 2;
    const bx = b.x + B[b.type].w / 2,
      by = b.y + B[b.type].h / 2;
    return Math.hypot(fromTech.x - ax, fromTech.y - ay) - Math.hypot(fromTech.x - bx, fromTech.y - by);
  });
  return cands[0];
}
function pickRefuelTaskForNoc(nocId, fromTech) {
  const cands = g.buildings.filter((b) => {
    if (b.type !== 'generator') return false;
    if (b.status === 'destroyed' || b.status === 'fire') return false;
    if (nocForBld(b)?.id !== nocId) return false;
    if ((b._refuelCooldownMo || 0) > 0) return false;
    if ((b.fuel ?? 1) > NEA_REFUEL_LOW && !b._needsRefuel) return false;
    if (g.tech.some((t) => t._refueling === b.id)) return false;
    return true;
  });
  if (!cands.length) return null;
  cands.sort((a, b) => {
    const af = generatorFuel(a),
      bf = generatorFuel(b);
    if (af !== bf) return af - bf; // kritischstes zuerst
    const ax = a.x + B[a.type].w / 2,
      ay = a.y + B[a.type].h / 2;
    const bx = b.x + B[b.type].w / 2,
      by = b.y + B[b.type].h / 2;
    return Math.hypot(fromTech.x - ax, fromTech.y - ay) - Math.hypot(fromTech.x - bx, fromTech.y - by);
  });
  return cands[0];
}
function pickEmergencyRefuelForNoc(nocId, fromTech) {
  const cands = g.buildings.filter((b) => {
    if (b.type !== 'generator') return false;
    if (b.status === 'destroyed' || b.status === 'fire') return false;
    if (nocForBld(b)?.id !== nocId) return false;
    if ((b._refuelCooldownMo || 0) > 0) return false;
    if (g.tech.some((t) => t._refueling === b.id)) return false;
    return generatorFuel(b) <= 0 || b._manualRefuelRequested;
  });
  if (!cands.length) return null;
  cands.sort((a, b) => {
    const ap = a._manualRefuelRequested ? 0 : 1,
      bp = b._manualRefuelRequested ? 0 : 1;
    if (ap !== bp) return ap - bp;
    const af = generatorFuel(a),
      bf = generatorFuel(b);
    if (af !== bf) return af - bf;
    const ax = a.x + B[a.type].w / 2,
      ay = a.y + B[a.type].h / 2;
    const bx = b.x + B[b.type].w / 2,
      by = b.y + B[b.type].h / 2;
    return Math.hypot(fromTech.x - ax, fromTech.y - ay) - Math.hypot(fromTech.x - bx, fromTech.y - by);
  });
  return cands[0];
}

const TECH_SIM_STEP_BASE_MS = 100;
const TECH_SIM_STEP_PEAK_MS = 140;
const TECH_SIM_INCIDENTS_TO_PEAK = 10;
const NOC_FIRE_REPAIR_INTENSITY_DECAY_DEFAULT = 0.0072;
const NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL_DEFAULT = 0.012;
const NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT_DEFAULT = 0.78;
let NOC_FIRE_REPAIR_INTENSITY_DECAY = NOC_FIRE_REPAIR_INTENSITY_DECAY_DEFAULT; // reguläre NOC-Löschung pro Schritt
let NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL = NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL_DEFAULT; // manuell priorisierte NOC-Löschung
const NOC_FIRE_REPAIR_WALK_SPEED = 0.24; // Anlaufen bei Brandauftrag
const NOC_FIRE_REPAIR_WALK_SPEED_MANUAL = 0.32; // schneller bei manuellem Auftrag
let NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT =
  NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT_DEFAULT; // Trafo/USV/NEA: schwerer zu löschen, aber reaktiv
const FIRE_REPAIR_LOCK_MS = 18000; // kurze Sperre gegen sofortiges Auto-Reparieren nach Brandlöschung
let _techTimer = 0;
let _techSimStepCurMs = TECH_SIM_STEP_BASE_MS;
function isPowerCriticalFireTarget(b) {
  return !!(b && (b.type === 'generator' || b.type === 'utility' || b.type === 'ups' || b.type === 'upsfly'));
}
function hasActiveNocFireResponse(b) {
  if (!b) return false;
  return g.tech.some((t) => isOpsTech(t) && t.repairTarget === b.id && t.state === 'repair');
}
function fireTuneSnapshot() {
  return {
    normal: NOC_FIRE_REPAIR_INTENSITY_DECAY,
    manual: NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL,
    critical: NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT,
  };
}
function applyFireTune(kind, raw) {
  const v = Number(raw);
  if (!Number.isFinite(v)) return;
  if (kind === 'normal') {
    NOC_FIRE_REPAIR_INTENSITY_DECAY = clamp(v, 0.0015, 0.02);
  } else if (kind === 'manual') {
    NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL = clamp(v, 0.002, 0.03);
  } else if (kind === 'critical') {
    NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT = clamp(v, 0.2, 1.4);
  } else {
    return;
  }
  renderFireTuneLabels();
}
function resetFireTuneDefaults() {
  NOC_FIRE_REPAIR_INTENSITY_DECAY = NOC_FIRE_REPAIR_INTENSITY_DECAY_DEFAULT;
  NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL = NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL_DEFAULT;
  NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT =
    NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT_DEFAULT;
  renderFireTuneLabels(true);
}
function renderFireTuneLabels(showToast = false) {
  const valN = document.getElementById('fire-tune-normal-val');
  const valM = document.getElementById('fire-tune-manual-val');
  const valC = document.getElementById('fire-tune-critical-val');
  const inpN = document.getElementById('fire-tune-normal');
  const inpM = document.getElementById('fire-tune-manual');
  const inpC = document.getElementById('fire-tune-critical');
  const t = fireTuneSnapshot();
  if (valN) valN.textContent = t.normal.toFixed(4);
  if (valM) valM.textContent = t.manual.toFixed(4);
  if (valC) valC.textContent = t.critical.toFixed(2);
  if (inpN) inpN.value = String(t.normal);
  if (inpM) inpM.value = String(t.manual);
  if (inpC) inpC.value = String(t.critical);
  if (showToast) notify('🧪 Fire-Tuning auf Defaults zurückgesetzt', '');
}
function currentTechSimStepMs() {
  let incidents = 0,
    fires = 0;
  for (const b of g.buildings) {
    if (!b.status || b.status === 'ok' || b.status === 'destroyed') continue;
    incidents++;
    if (b.status === 'fire') fires++;
  }
  const pressure = Math.min(TECH_SIM_INCIDENTS_TO_PEAK, incidents + fires * 2);
  const t = pressure / TECH_SIM_INCIDENTS_TO_PEAK;
  return Math.round(TECH_SIM_STEP_BASE_MS + (TECH_SIM_STEP_PEAK_MS - TECH_SIM_STEP_BASE_MS) * t);
}
function updateTechInterpolatedPos(alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  for (const tc of g.tech) {
    if (tc._px == null || tc._py == null) {
      tc._px = tc.x;
      tc._py = tc.y;
    }
    tc._rx = tc._px + (tc.x - tc._px) * a;
    tc._ry = tc._py + (tc.y - tc._py) * a;
  }
}
function updateTechs(dt) {
  if (g.paused) {
    _techTimer = 0;
    updateTechInterpolatedPos(1);
    return;
  }
  _techSimStepCurMs = currentTechSimStepMs();
  _techTimer += dt;
  // Bewegungs-/Bob-Animation bleibt pro Frame fluessig
  for (const tc of g.tech) {
    tc.frame = (tc.frame + dt / 260) % 1;
  }
  // Nur wenn Simulationstakt faellig (oder beim Erstaufbau), die teure Logik ausfuehren.
  if (_techTimer < _techSimStepCurMs && g.tech.length > 0) {
    updateTechInterpolatedPos(_techTimer / _techSimStepCurMs);
    return;
  }
  _techTimer = _techTimer % _techSimStepCurMs;

  const nocs = g.buildings.filter((b) => b.type === 'noc');
  if (!nocs.length) {
    g.tech = [];
    return;
  }
  const floorN = Object.keys(g.floor).length;
  if (!floorN) {
    g.tech = [];
    return;
  }
  const bById = new Map();
  for (const b of g.buildings) bById.set(b.id, b);
  const byId = (id) => bById.get(id) || null;
  for (const b of g.buildings) {
    if (b._fireRepairLockMs > 0) {
      b._fireRepairLockMs = Math.max(0, b._fireRepairLockMs - _techSimStepCurMs);
      if (b._fireRepairLockMs <= 0) delete b._fireRepairLockMs;
    }
  }

  // Pro-NOC-Pool aufbauen
  const desired = [];
  for (const noc of nocs) {
    // Festes Team: 3 Einsatztechniker im Feld-Look + 2 Einsatztechniker im Notebook-Look
    desired.push({ type: 'field', nocId: noc.id, noc });
    desired.push({ type: 'field', nocId: noc.id, noc });
    desired.push({ type: 'field', nocId: noc.id, noc });
    desired.push({ type: 'admin', nocId: noc.id, noc });
  }

  while (g.tech.length < desired.length) {
    const slot = desired[g.tech.length];
    g.tech.push(makeTech(slot.type, slot.noc));
  }
  while (g.tech.length > desired.length) g.tech.pop();
  // Team-Slots strikt am Soll ausrichten (wichtig für Migration alter Saves ohne Security)
  for (let i = 0; i < desired.length; i++) {
    const slot = desired[i],
      cur = g.tech[i];
    if (!cur || cur.type !== slot.type || cur.nocId !== slot.nocId) {
      g.tech[i] = makeTech(slot.type, slot.noc);
    }
  }

  // Selbstheilung: pro Gebäude genau ein Ops-Task (repair/maint), auch für alte Savegames.
  const clearOpsTask = (tc, reason = 'dedupe') => {
    const prev = {
      repairTarget: tc.repairTarget ?? null,
      maintaining: tc._maintaining ?? null,
      state: tc.state,
    };
    delete tc.repairTarget;
    delete tc._maintaining;
    delete tc._maintTimer;
    delete tc._manualJob;
    delete tc._overtime;
    if (tc.state === 'repair') {
      tc.state = 'idle';
      tc.timer = Math.max(tc.timer || 0, 6);
    }
    techDbg('clearOpsTask', { tech: techLabel(tc), reason, prev });
  };
  const taskOwnerByBuilding = new Map();
  for (const tc of g.tech) {
    if (!isOpsTech(tc)) continue;
    if (tc.repairTarget != null && tc._maintaining != null) {
      delete tc._maintaining;
      delete tc._maintTimer;
    }
    if (tc.repairTarget == null && tc._maintaining == null) continue;
    const kind = tc.repairTarget != null ? 'repair' : 'maint';
    const bId = kind === 'repair' ? tc.repairTarget : tc._maintaining;
    if (bId == null) continue;
    const owner = taskOwnerByBuilding.get(bId);
    if (!owner) {
      taskOwnerByBuilding.set(bId, { tc, kind });
      continue;
    }
    // Reparatur hat Vorrang vor Wartung; ansonsten erste Zuordnung behalten.
    if (owner.kind === 'repair' && kind === 'maint') {
      clearOpsTask(tc, 'owner_repair_kept');
      continue;
    }
    if (owner.kind === 'maint' && kind === 'repair') {
      clearOpsTask(owner.tc, 'incoming_repair_wins');
      taskOwnerByBuilding.set(bId, { tc, kind });
      continue;
    }
    clearOpsTask(tc, 'duplicate_same_kind');
  }

  // Startposition fuer Interpolation je Simulationsschritt merken
  for (const tc of g.tech) {
    tc._px = tc.x;
    tc._py = tc.y;
  }
  for (const tc of g.tech) {
    if (isOpsTech(tc) && tc.state !== 'repair' && !tc._refueling && !tc._maintaining && !tc._manualJob) {
      // Priorität im NOC:
      // 1) Feuer löschen
      // 2) NEA leer / manuell angefordert auftanken
      // 3) sonstige Ausfälle
      const firePrio = pickFireRepairForNoc(tc.nocId, tc);
      if (firePrio) {
        const pd = B[firePrio.type];
        delete tc._maintaining;
        delete tc._maintTimer;
        delete tc._overtime;
        delete tc._refueling;
        tc.repairTarget = firePrio.id;
        tc.tx = firePrio.x + Math.floor(pd.w / 2);
        tc.ty = firePrio.y + Math.floor(pd.h / 2);
        tc.state = 'repair';
        delete tc._returnHome;
      } else {
        const fuelEmergency = pickEmergencyRefuelForNoc(tc.nocId, tc);
        if (fuelEmergency) {
          const fd = B[fuelEmergency.type];
          delete tc._maintaining;
          delete tc._maintTimer;
          delete tc._overtime;
          tc._refueling = fuelEmergency.id;
          tc.tx = fuelEmergency.x + Math.floor(fd.w / 2);
          tc.ty = fuelEmergency.y + Math.floor(fd.h / 2);
          tc.state = 'walk';
          notify(`⛽ NOC priorisiert Auftanken (${bldRefText(fuelEmergency)})`, '');
        } else {
          const prio = pickCriticalRepairForNoc(tc.nocId, tc);
          if (prio) {
            const pd = B[prio.type];
            delete tc._maintaining;
            delete tc._maintTimer;
            delete tc._overtime;
            delete tc._refueling;
            tc.repairTarget = prio.id;
            tc.tx = prio.x + Math.floor(pd.w / 2);
            tc.ty = prio.y + Math.floor(pd.h / 2);
            tc.state = 'repair';
            delete tc._returnHome;
          } else {
            const fuelTask = pickRefuelTaskForNoc(tc.nocId, tc);
            if (fuelTask) {
              const fd = B[fuelTask.type];
              delete tc._maintaining;
              delete tc._maintTimer;
              delete tc._overtime;
              tc._refueling = fuelTask.id;
              tc.tx = fuelTask.x + Math.floor(fd.w / 2);
              tc.ty = fuelTask.y + Math.floor(fd.h / 2);
              tc.state = 'walk';
              notify(`⛽ NOC schickt Techniker zum Auftanken (${bldRefText(fuelTask)})`, '');
            }
          }
        }
      }
    }
    if (tc.state === 'repair') {
      // Bewegen zum Ziel
      const dx = tc.tx - tc.x,
        dy = tc.ty - tc.y;
      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
        tc.x = tc.tx;
        tc.y = tc.ty;
        const bld = byId(tc.repairTarget);
        if (bld && bld.status && bld.status !== 'ok' && bld.status !== 'destroyed') {
          if (bld.status === 'fire') {
            // ── FEUER LÖSCHEN ──
            if (bld.fireIntensity == null) bld.fireIntensity = 0.5;
            // Manuell priorisierte Feuer werden durch das NOC spuerbar entschlossener abgearbeitet.
            const manualFireBoostBase =
              tc._manualJob === 'repair'
                ? NOC_FIRE_REPAIR_INTENSITY_DECAY_MANUAL
                : NOC_FIRE_REPAIR_INTENSITY_DECAY;
            const manualFireBoost = isPowerCriticalFireTarget(bld)
              ? manualFireBoostBase * NOC_FIRE_REPAIR_INTENSITY_DECAY_POWER_CRITICAL_MULT
              : manualFireBoostBase;
            bld.fireIntensity = Math.max(0, bld.fireIntensity - manualFireBoost);
            // Wasser-Partikel (blau, Richtung Feuer)
            const fcx = (bld.x + B[bld.type].w / 2) * TILE,
              fcy = (bld.y + B[bld.type].h / 2) * TILE;
            const tcx = tc.x * TILE + TILE / 2,
              tcy = tc.y * TILE + TILE / 2;
            for (let i = 0; i < 2; i++) {
              const ang = Math.atan2(fcy - tcy, fcx - tcx) + (Math.random() - 0.5) * 0.7;
              const sp = 2.5 + Math.random() * 1.5;
              spawnParticle({
                x: tcx,
                y: tcy,
                vx: Math.cos(ang) * sp,
                vy: Math.sin(ang) * sp,
                col: '#4fc3f7',
                size: 1.5 + Math.random(),
                life: 12 + Math.random() * 10,
                alpha: 0.8,
                noGravity: true,
              });
            }
            if (bld.fireIntensity <= 0) {
              // Feuer gelöscht — je nach Gebäude bleibt schwerer Schaden oder Totalschaden.
              const isPowerCritical = isPowerCriticalFireTarget(bld);
              if (isPowerCritical) {
                bld.status = 'destroyed';
                bld.hp = 0;
                delete bld.repairProgress;
              } else {
                bld.status = 'broken';
                bld.repairProgress = 0.02;
                bld.hp = Math.max(0, (bld.hp ?? 100) - 45);
                bld._fireRepairLockMs = FIRE_REPAIR_LOCK_MS;
              }
              delete bld.fireIntensity;
              delete bld._fireAge;
              delete bld._sprinkChecked;
              spawnBurst(fcx, fcy, '#4fc3f7', 10);
              notify(
                isPowerCritical
                  ? `💥 ${bldRefText(bld)} — Feuer gelöscht, aber kritische Energieanlage ist Totalschaden (nicht reparierbar).`
                  : `🚒 ${bldRefText(bld)} — Feuer gelöscht, aber schwerer Brandschaden.`,
                'bad',
              );
              sfxEventGood();
              tc.repairTarget = null;
              delete tc._manualJob;
              tc.state = 'idle';
              tc.timer = 8;
            }
          } else {
            // ── NORMALE REPARATUR ──
            const isInfraBlocked =
              (B[bld.type].cat === 'it' || B[bld.type].cat === 'network') &&
              (!isPowered(bld) || !isCooled(bld));
            if (isInfraBlocked) {
              if (!bld._repairBlockedNotified) {
                const why =
                  !isPowered(bld) && !isCooled(bld)
                    ? 'Strom und Kühlung fehlen'
                    : !isPowered(bld)
                      ? 'Strom fehlt'
                      : 'Kühlung fehlt';
                notify(`🛠 Reparatur pausiert: ${bldRefText(bld)} (${why})`, '');
                bld._repairBlockedNotified = true;
              }
              continue;
            }
            delete bld._repairBlockedNotified;
            const step = repairStepForBuilding(bld, !!tc._overtime);
            bld.repairProgress = (bld.repairProgress || 0) + step;
            if (bld.repairProgress >= 1) {
              bld.status = 'ok';
              delete bld.repairProgress;
              delete bld.slaTimer;
              delete tc._overtime;
              delete bld._repairBlockedNotified;
              tc.repairTarget = null;
              delete tc._manualJob;
              spawnBurst(
                (bld.x + B[bld.type].w / 2) * TILE,
                (bld.y + B[bld.type].h / 2) * TILE,
                '#3fb950',
                8,
              );
              notify(`✅ ${bldRefText(bld)} repariert`, 'good');
              sfxEventGood();
              // Heimkehren wenn außerhalb NOC-Radius dispatched
              if (tc._returnHome) {
                const sp = nocSpawn(byId(tc.nocId));
                tc.tx = sp.x;
                tc.ty = sp.y;
                tc.state = 'walk';
                delete tc._returnHome;
              } else {
                tc.state = 'idle';
                tc.timer = 8;
              }
            }
          }
        } else {
          tc.repairTarget = null;
          delete tc._manualJob;
          // Heimkehren wenn außerhalb NOC-Radius dispatched (Ziel verschwunden/ok)
          if (tc._returnHome) {
            const sp = nocSpawn(byId(tc.nocId));
            if (sp) {
              tc.tx = sp.x;
              tc.ty = sp.y;
              tc.state = 'walk';
            } else {
              tc.state = 'idle';
              tc.timer = 5;
            }
            delete tc._returnHome;
          } else {
            tc.state = 'idle';
            tc.timer = 5;
          }
        }
      } else {
        const tgt = byId(tc.repairTarget);
        const spd =
          tgt && tgt.status === 'fire'
            ? tc._manualJob === 'repair'
              ? NOC_FIRE_REPAIR_WALK_SPEED_MANUAL
              : NOC_FIRE_REPAIR_WALK_SPEED
            : 0.22;
        if (Math.abs(dx) > Math.abs(dy)) {
          tc.x += Math.sign(dx) * spd;
          tc.dir = dx > 0 ? 1 : -1;
        } else {
          tc.y += Math.sign(dy) * spd;
          tc.dir = dy > 0 ? 1 : -1;
        }
      }
    } else if (tc.state === 'idle') {
      tc.timer--;
      if (tc.timer <= 0) {
        const tgt = pickTarget(tc);
        if (tgt) {
          tc.tx = tgt.x;
          tc.ty = tgt.y;
          tc.state = 'walk';
        }
      }
    } else if (tc.state === 'walk') {
      // Sprinkler aktiv am Ziel → Sicherheitsabstand
      const tgtBid = g.bCell[`${tc.tx},${tc.ty}`];
      const tgtBld = tgtBid != null ? byId(tgtBid) : null;
      if (tgtBld && tgtBld._supp) {
        // _maintaining löschen damit Tech nach Abkühlen neu dispatched wird
        delete tc._maintaining;
        delete tc._returnHome;
        delete tc._manualJob;
        tc.state = 'idle';
        tc.timer = 4 + Math.floor(Math.random() * 8);
      } else {
        const dx = tc.tx - tc.x,
          dy = tc.ty - tc.y;
        if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
          tc.x = tc.tx;
          tc.y = tc.ty;
          if (tc._refueling) {
            tc.state = 'work';
            tc.timer = NEA_REFUEL_WORK_TICKS;
            continue;
          }
          if (tc.type === 'admin' && tc._assistTarget) {
            tc.state = 'work';
            tc.timer = 10;
            continue;
          }
          // Wenn Wartungsauftrag → work-State mit festem Wartungs-Timer
          if (tc._maintaining) {
            tc.state = 'work';
            tc.timer = tc._maintTimer || 36;
            delete tc._maintTimer;
          } else if (tc._returnHome) {
            // Heimkehr-Walk abgeschlossen → idle im NOC
            delete tc._returnHome;
            tc.state = 'idle';
            tc.timer = 8;
          } else {
            // Patrol-Ankunft: ist das Gebäude kaputt? → sofort Reparatur starten
            const bid = g.bCell[`${Math.round(tc.x)},${Math.round(tc.y)}`];
            const arrived = bid != null ? byId(bid) : null;
            if (
              arrived &&
              arrived.status &&
              arrived.status !== 'ok' &&
              arrived.status !== 'destroyed' &&
              arrived.status !== 'fire' &&
              isOpsTech(tc)
            ) {
              // Kaputtes Gebäude am Patrol-Ziel → nahtlos reparieren
              if (!hasOpsTaskOnBuilding(arrived.id, tc)) {
                tc.repairTarget = arrived.id;
                tc.state = 'repair';
              } else {
                tc.state = 'idle';
                tc.timer = 4 + Math.floor(Math.random() * 12);
              }
            } else {
              tc.state = 'work';
              tc.timer = (tc.type === 'admin' ? 12 : 6) + Math.floor(Math.random() * 20);
            }
          }
        } else {
          const spd = tc.type === 'admin' ? 0.22 : 0.16;
          if (Math.abs(dx) > Math.abs(dy)) {
            tc.x += Math.sign(dx) * spd;
            tc.dir = dx > 0 ? 1 : -1;
          } else {
            tc.y += Math.sign(dy) * spd;
            tc.dir = dy > 0 ? 1 : -1;
          }
        }
      }
    } else {
      // work
      if (tc._refueling) {
        const gb = byId(tc._refueling);
        if (!gb || gb.type !== 'generator' || gb.status === 'destroyed' || gb.status === 'fire') {
          delete tc._refueling;
          delete tc._manualJob;
          tc.state = 'idle';
          tc.timer = 6;
          continue;
        }
        tc.timer--;
        if (tc.timer <= 0) {
          if (g.money < NEA_REFUEL_COST) {
            notify(`⛽ Auftanken fehlgeschlagen: ${fm(NEA_REFUEL_COST)} fehlen`, 'bad');
            tc.state = 'idle';
            tc.timer = 10;
            delete tc._manualJob;
          } else {
            g.money -= NEA_REFUEL_COST;
            gb.fuel = 1;
            gb._refuelCooldownMo = NEA_REFUEL_COOLDOWN_MONTHS;
            delete gb._needsRefuel;
            delete gb._fuelEmptyNotified;
            delete gb._manualRefuelRequested;
            notify(`⛽ ${bldRefText(gb)} aufgetankt (${fm(NEA_REFUEL_COST)})`, 'good');
            spawnBurst((gb.x + B[gb.type].w / 2) * TILE, (gb.y + B[gb.type].h / 2) * TILE, '#f1c40f', 8);
            recompute();
            updateUI();
            tc.state = 'idle';
            tc.timer = 8;
            delete tc._manualJob;
          }
          delete tc._refueling;
        }
        continue;
      }
      if (tc.type === 'admin' && tc._assistTarget) {
        const ab = byId(tc._assistTarget);
        if (ab) {
          const activeBreach = !!(ab.status && ab.status !== 'ok') || !isPowered(ab) || !isCooled(ab);
          if (activeBreach && ab.contractId && !ab._adminSlaUsed) {
            const slaBase = difficultyCfg().slaBase;
            ab.slaTimer = Math.min(slaBase + 2, (ab.slaTimer ?? slaBase) + 2);
            ab._adminSlaUsed = true; // pro aktivem Vertrag nur einmal
            const ad = B[ab.type];
            spawnBurst((ab.x + ad.w / 2) * TILE, (ab.y + ad.h / 2) * TILE, '#58a6ff', 8);
            notify(`🧑‍💻 Admin stabilisiert SLA bei ${bldRefText(ab)} (+2 Mo, einmalig)`, 'good');
          }
        }
        delete tc._assistTarget;
        if (tc._returnHome) {
          const sp = nocSpawn(byId(tc.nocId));
          if (sp) {
            tc.tx = sp.x;
            tc.ty = sp.y;
            tc.state = 'walk';
            delete tc._returnHome;
          } else {
            tc.state = 'idle';
            tc.timer = 8;
          }
        } else {
          tc.state = 'idle';
          tc.timer = 8;
        }
        continue;
      }
      if (tc._maintaining) {
        // Wartungsauftrag läuft
        const mb = byId(tc._maintaining);
        if (mb) {
          // Falls Gebäude inzwischen kaputt → zuerst reparieren, dann Alter zurücksetzen
          if (mb.status && mb.status !== 'ok' && mb.status !== 'destroyed' && mb.status !== 'fire') {
            mb.repairProgress = (mb.repairProgress || 0) + repairStepForBuilding(mb, false);
            if (mb.repairProgress >= 1) {
              mb.status = 'ok';
              delete mb.repairProgress;
              delete mb.slaTimer;
            }
          } else {
            tc.timer--;
            if (tc.timer <= 0) {
              mb.age = 0;
              delete tc._maintaining;
              // Heimkehren wenn außerhalb NOC-Radius (Einsatz-Dispatch)
              if (tc._returnHome) {
                const sp = nocSpawn(byId(tc.nocId));
                tc.tx = sp.x;
                tc.ty = sp.y;
                tc.state = 'walk';
                delete tc._returnHome;
              } else {
                tc.state = 'idle';
                tc.timer = 8;
              }
              notify(`🔧 ${bldRefText(mb)} gewartet — Alter zurückgesetzt`, 'good');
            }
          }
        } else {
          delete tc._maintaining;
          tc.state = 'idle';
        }
      } else {
        // Sprinkler aktiv → Platz machen
        const curBid = g.bCell[`${Math.round(tc.x)},${Math.round(tc.y)}`];
        const curBld = curBid != null ? byId(curBid) : null;
        if (curBld && curBld._supp) {
          tc.state = 'idle';
          tc.timer = 3 + Math.floor(Math.random() * 6);
        } else if (isOpsTech(tc) && curBld && !curBld._supp) {
          // Einsatztechniker steht an einem Gebäude — sofort sinnvoll handeln
          if (
            curBld.status &&
            curBld.status !== 'ok' &&
            curBld.status !== 'destroyed' &&
            curBld.status !== 'fire'
          ) {
            // Gebäude kaputt → Reparatur starten
            if (!hasOpsTaskOnBuilding(curBld.id, tc)) {
              tc.repairTarget = curBld.id;
              tc.state = 'repair';
            } else {
              tc.state = 'idle';
              tc.timer = 4 + Math.floor(Math.random() * 12);
            }
          } else if (!hasOpsTaskOnBuilding(curBld.id, tc)) {
            const mc = maintConfig(curBld.type);
            if ((curBld.age || 0) >= mc.warn * 0.8) {
              // Wartung überfällig → direkt hier anfangen
              tc._maintaining = curBld.id;
              tc.timer = 36;
            } else {
              tc.timer--;
              if (tc.timer <= 0) {
                tc.state = 'idle';
                tc.timer = 4 + Math.floor(Math.random() * 12);
              }
            }
          } else {
            tc.timer--;
            if (tc.timer <= 0) {
              tc.state = 'idle';
              tc.timer = 4 + Math.floor(Math.random() * 12);
            }
          }
        } else {
          tc.timer--;
          if (tc.timer <= 0) {
            tc.state = 'idle';
            tc.timer = 4 + Math.floor(Math.random() * 12);
          }
        }
      }
    }
  }
  updateTechInterpolatedPos(_techTimer / _techSimStepCurMs);
}

// Hilfsfunktion: nächstes NOC mit freiem Techniker (field/admin gleichwertig, für Außer-Radius-Dispatch)
function nearestNocWithFreeFieldEngineer(bld) {
  const d = B[bld.type];
  const bx = bld.x + d.w / 2,
    by = bld.y + d.h / 2;
  const nocs = g.buildings.filter((b) => b.type === 'noc' && b.status !== 'destroyed');
  if (!nocs.length) return null;
  // Sortieren nach Entfernung
  nocs.sort(
    (a, b) =>
      Math.hypot(a.x + B.noc.w / 2 - bx, a.y + B.noc.h / 2 - by) -
      Math.hypot(b.x + B.noc.w / 2 - bx, b.y + B.noc.h / 2 - by),
  );
  for (const noc of nocs) {
    const tech = g.tech.find(
      (t) => t.nocId === noc.id && isOpsTech(t) && !t.repairTarget && !t._maintaining && t.state === 'idle',
    );
    if (tech) return { noc, tech };
  }
  return null;
}

function nearestNocWithFreeAdmin(bld) {
  const d = B[bld.type];
  const bx = bld.x + d.w / 2,
    by = bld.y + d.h / 2;
  const nocs = g.buildings.filter((b) => b.type === 'noc' && b.status !== 'destroyed');
  if (!nocs.length) return null;
  nocs.sort(
    (a, b) =>
      Math.hypot(a.x + B.noc.w / 2 - bx, a.y + B.noc.h / 2 - by) -
      Math.hypot(b.x + B.noc.w / 2 - bx, b.y + B.noc.h / 2 - by),
  );
  for (const noc of nocs) {
    const tech = g.tech.find(
      (t) => t.nocId === noc.id && t.type === 'admin' && t.state === 'idle' && !t._assistTarget,
    );
    if (tech) return { noc, tech };
  }
  return null;
}

// Nächsten freien Techniker des passenden NOC zum Reparieren schicken
function dispatchRepair(bldId) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld) return;
  if (bld.status === 'destroyed') {
    notify(`🧱 ${bldRefText(bld)} ist Totalschaden und nicht reparierbar. Bitte neu bauen.`, 'bad');
    return;
  }
  const isFire = bld.status === 'fire';
  const isInfraBlocked =
    !isFire &&
    (B[bld.type].cat === 'it' || B[bld.type].cat === 'network') &&
    (!isPowered(bld) || !isCooled(bld));
  if (isInfraBlocked) {
    const why =
      !isPowered(bld) && !isCooled(bld)
        ? 'Strom und Kühlung fehlen'
        : !isPowered(bld)
          ? 'Strom fehlt'
          : 'Kühlung fehlt';
    notify(`🛠 Einsatz nicht gestartet: ${bldRefText(bld)} (${why})`, 'bad');
    return;
  }
  // Bereits zugewiesen? -> als manuelle Priorität markieren.
  const already = g.tech.find((t) => isOpsTech(t) && t.repairTarget === bldId);
  if (already) {
    already._manualJob = 'repair';
    notify('Techniker bereits unterwegs (manuelle Priorität aktiv)', '');
    return;
  }
  const maintTech = g.tech.find((t) => isOpsTech(t) && t._maintaining === bldId);
  if (maintTech) {
    const d = B[bld.type];
    maintTech._manualJob = 'repair';
    delete maintTech._maintaining;
    delete maintTech._maintTimer;
    delete maintTech._overtime;
    delete bld._fireRepairLockMs;
    maintTech.state = 'repair';
    maintTech.tx = bld.x + Math.floor(d.w / 2);
    maintTech.ty = bld.y + Math.floor(d.h / 2);
    maintTech.repairTarget = bldId;
    notify('Bestehender Wartungsauftrag auf Reparatur umgestellt', '');
    return;
  }
  const d = B[bld.type];
  const tx = bld.x + Math.floor(d.w / 2),
    ty = bld.y + Math.floor(d.h / 2);
  const noc = nocForBld(bld);
  let tc,
    returnHome = false,
    overridden = false;
  if (noc) {
    const candidates = g.tech.filter((t) => t.nocId === noc.id && isOpsTech(t));
    if (!candidates.length) {
      notify(`⚠ Kein ${isFire ? 'Löschtrupp' : 'Einsatztechniker'} im NOC verfügbar`, 'bad');
      return;
    }
    if (isFire) {
      const freeCandidates = candidates.filter(
        (t) => !t.repairTarget && !t._maintaining && !t._refueling && t.state !== 'repair',
      );
      if (!freeCandidates.length) {
        notify(
          '🚒 Kein freier Löschtrupp verfügbar — laufende Brand-Einsätze werden nicht überschrieben',
          'bad',
        );
        return;
      }
      tc = freeCandidates.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
    } else {
      // Freie Techs bevorzugen (field/admin gleichwertig), erst dann busy übersteuern.
      const dist = (t) => Math.hypot(t.x - tx, t.y - ty);
      const isFree = (t) => !t.repairTarget && !t._maintaining && !t._refueling && t.state !== 'repair';
      const free = candidates.filter((t) => isFree(t)).sort((a, b) => dist(a) - dist(b));
      const busy = candidates.filter((t) => !isFree(t)).sort((a, b) => dist(a) - dist(b));
      tc = free[0] || busy[0];
    }
  } else {
    const pool = g.tech.filter((t) => isOpsTech(t));
    if (!pool.length) {
      notify(`⚠ Kein ${isFire ? 'Löschtrupp' : 'Techniker'} verfügbar!`, 'bad');
      return;
    }
    const found = nearestNocWithFreeFieldEngineer(bld);
    if (found) {
      tc = found.tech;
    } else if (isFire) {
      const freePool = pool.filter(
        (t) => !t.repairTarget && !t._maintaining && !t._refueling && t.state !== 'repair',
      );
      if (!freePool.length) {
        notify(
          '🚒 Kein freier Löschtrupp verfügbar — laufende Brand-Einsätze werden nicht überschrieben',
          'bad',
        );
        return;
      }
      tc = freePool.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
    } else {
      // Fallback: nur wenn kein freier Tech existiert, manuelle Uebersteuerung des naechsten Einsatztechnikers erlauben.
      tc = pool.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
    }
    returnHome = true;
  }
  if (tc.repairTarget && tc.repairTarget !== bldId) overridden = true;
  if (tc._refueling) {
    const gb = g.buildings.find((b) => b.id === tc._refueling);
    if (gb) gb._manualRefuelRequested = true; // Auftrag bleibt offen
  }
  delete tc._refueling;
  delete tc._maintaining;
  delete tc._maintTimer;
  delete tc._overtime;
  delete bld._fireRepairLockMs; // manueller Einsatz darf Brand-Sperre bewusst übersteuern
  tc.state = 'repair';
  tc.tx = tx;
  tc.ty = ty;
  tc.repairTarget = bldId;
  tc._manualJob = 'repair';
  if (returnHome) tc._returnHome = true;
  bld.repairProgress = 0;
  notify(
    `${isFire ? '🚒 Löschtrupp' : '🔧 Techniker'} auf dem Weg zu ${bldRefText(bld)}…${overridden ? ' (Auftrag überschrieben)' : ''}${returnHome ? ' (kehrt danach zurück)' : ''}`,
    '',
  );
}

function dispatchAdminIncident(bldId, silent = false) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld) return false;
  if (g.tech.some((t) => t.type === 'admin' && t._assistTarget === bldId)) return false;
  const d = B[bld.type];
  const tx = bld.x + Math.floor(d.w / 2),
    ty = bld.y + Math.floor(d.h / 2);
  const noc = nocForBld(bld);
  let tc,
    returnHome = false;
  if (noc) {
    tc = g.tech.find(
      (t) => t.nocId === noc.id && t.type === 'admin' && t.state === 'idle' && !t._assistTarget,
    );
    if (!tc) return false;
  } else {
    const found = nearestNocWithFreeAdmin(bld);
    if (!found) return false;
    tc = found.tech;
    returnHome = true;
  }
  tc._assistTarget = bldId;
  tc.tx = tx;
  tc.ty = ty;
  tc.state = 'walk';
  if (returnHome) tc._returnHome = true;
  if (!silent) notify(`🧑‍💻 Admin incident response zu ${bldRefText(bld)} unterwegs`, '');
  return true;
}

// Automatisch Techniker schicken — kein Duplikat-Check-Spam, Warnung wenn kein NOC
function autoDispatch(bld) {
  if (!bld || !bld.status || bld.status === 'ok' || bld.status === 'destroyed') return;
  if (bld._fireRepairLockMs > 0 && bld.status !== 'fire') return;
  if (hasOpsTaskOnBuilding(bld.id)) return; // schon zugewiesen
  const noc = nocForBld(bld);
  if (!noc) {
    notify(`⚠ Kein NOC in Reichweite — ${bldRefText(bld)} ohne Betreuung! Schaden eskaliert!`, 'bad');
    return;
  }
  const d = B[bld.type];
  const tx = bld.x + Math.floor(d.w / 2),
    ty = bld.y + Math.floor(d.h / 2);
  const candidates = g.tech.filter((t) => t.nocId === noc.id && isOpsTech(t) && t.state !== 'repair');
  if (!candidates.length) {
    techDbg('autoDispatch no candidates', { bldId: bld.id, ref: bldRefText(bld), nocId: noc.id });
    return; // still no spam — techs werden später frei
  }
  const isFree = (t) => !t.repairTarget && !t._maintaining && !t._refueling && t.state !== 'repair';
  const freeCandidates = candidates.filter((t) => isFree(t));
  const pool = (freeCandidates.length ? freeCandidates : candidates).sort(
    (a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty),
  );
  const tc = pool[0];
  if (tc._refueling) {
    const gb = g.buildings.find((b) => b.id === tc._refueling);
    if (gb) gb._manualRefuelRequested = true; // Refuel-Auftrag nicht verlieren
  }
  delete tc._refueling;
  delete tc._maintaining;
  delete tc._maintTimer;
  delete tc._overtime;
  delete tc._manualJob;
  delete tc._returnHome;
  techDbg('autoDispatch assigned', {
    bldId: bld.id,
    ref: bldRefText(bld),
    tech: techLabel(tc),
    nocId: noc.id,
  });
  tc.state = 'repair';
  tc.tx = tx;
  tc.ty = ty;
  tc.repairTarget = bld.id;
  notify(`🔧 NOC schickt Techniker zu ${bldRefText(bld)}…`, '');
  // Bei IT-/Netzwerk-Incidents zusätzlich Admin zur SLA-Stabilisierung schicken
  if ((bld.contractId || bld.type === 'mmr' || bld.xcEnabled) && bld.status && bld.status !== 'ok') {
    dispatchAdminIncident(bld.id, true);
  }
}

function expandArea() {
  const next = EXPAND_TIERS.find((t) => t.w > g.unlockedW || t.h > g.unlockedH);
  if (!next) return;
  if (g.money < next.cost) {
    notifyInsufficientFunds(next.cost, next.label);
    return;
  }
  const nextW = Math.max(g.unlockedW, next.w);
  const nextH = Math.max(g.unlockedH, next.h);
  g.money -= next.cost;
  g.unlockedW = nextW;
  g.unlockedH = nextH;
  notify(`📐 ${next.label} freigeschaltet — ${nextW}×${nextH} Kacheln verfügbar!`, 'good');
  showBanner(`📐 ${next.label}!`, '#f1c40f', 100);
  sfxEventGood();
  updateUI();
}

function activateOvertime(bldId, cost) {
  if (g.money < cost) {
    notify('Nicht genug Kapital für Überstunden', 'bad');
    return;
  }
  const tech = g.tech.find((t) => t.repairTarget === bldId);
  if (!tech) {
    notify('Kein Techniker zugewiesen', 'bad');
    return;
  }
  if (tech._overtime) return;
  g.money -= cost;
  tech._overtime = true;
  notify(`⚡ Überstunden aktiviert — Reparatur 3× schneller`, 'good');
  sfxEventGood();
  updateUI();
  document.getElementById('info-modal') && (document.getElementById('info-modal').style.display = 'none');
  document.getElementById('modal-bg').classList.remove('open');
}

// Wartungsintervalle pro Gebäudetyp — realistisch gestaffelt
// warn: Monate bis Warnanzeige · rate: Ausfallwahrscheinlichkeit/Monat über warn · cap: Maximum
function maintConfig(type) {
  if (type === 'generator') return { warn: 12, rate: 0.02, cap: 0.18 }; // NEA: Ölwechsel etc., jährlich
  if (type === 'ups') return { warn: 18, rate: 0.012, cap: 0.15 }; // USV: Batterien alle 1,5 Jahre
  if (type === 'upsfly') return { warn: 30, rate: 0.008, cap: 0.12 }; // Schwungrad: robust, weniger Wartung
  if (type === 'utility') return { warn: 24, rate: 0.01, cap: 0.15 }; // Trafo: alle 2 Jahre
  if (type === 'crac' || type === 'wcrac') return { warn: 18, rate: 0.015, cap: 0.18 }; // CRAC: Filter, Kältemittel 1,5 Jahre
  if (type === 'ctower') return { warn: 12, rate: 0.018, cap: 0.18 }; // Kühlturm: saisonal, jährlich
  if (type === 'sprinkler') return { warn: 24, rate: 0.008, cap: 0.1 }; // Sprinkler: alle 2 Jahre prüfen
  if (type === 'noc') return { warn: 48, rate: 0.003, cap: 0.06 }; // NOC-Raum: robust
  if (type === 'mmr') return { warn: 36, rate: 0.006, cap: 0.1 }; // MMR: alle 3 Jahre
  // IT (rack, cage): 4-5 Jahre problemlos, sehr geringe Ausfallrate
  return { warn: 48, rate: 0.004, cap: 0.1 };
}

function dispatchMaintenance(bldId) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld) return;
  const d = B[bld.type];
  const mc = maintConfig(bld.type);
  const noc = nocForBld(bld);
  const techState = (t) => ({
    tech: techLabel(t),
    state: t.state,
    repairTarget: t.repairTarget ?? null,
    maintaining: t._maintaining ?? null,
    refueling: t._refueling ?? null,
    manualJob: !!t._manualJob,
  });
  techDbg('dispatchMaintenance request', {
    bldId: bld.id,
    ref: bldRefText(bld),
    type: bld.type,
    status: bld.status || 'ok',
    age: bld.age || 0,
    warn: mc.warn,
    minAgeForUI: mc.warn * 0.6,
    hasOpsTask: hasOpsTaskOnBuilding(bldId),
    nocId: noc?.id ?? null,
  });
  if (hasOpsTaskOnBuilding(bldId)) {
    notify('Reparatur/Wartung bereits in Auftrag…', '');
    return;
  }
  if (noc && criticalBacklogForNoc(noc.id)) {
    techDbg('dispatchMaintenance blocked by critical backlog', { bldId: bld.id, nocId: noc.id });
    notify('⛔ Reparaturen haben Priorität — Wartung wird zurückgestellt', 'bad');
    return;
  }
  let tech,
    returnHome = false;
  if (noc) {
    const opsInNoc = g.tech.filter((t) => t.nocId === noc.id && isOpsTech(t));
    const isFreeForManualMaint = (t) =>
      !t.repairTarget && !t._maintaining && !t._refueling && t.state !== 'repair';
    const freeInNoc = opsInNoc
      .filter((t) => isFreeForManualMaint(t))
      .sort(
        (a, b) =>
          Math.hypot(a.x - (bld.x + Math.floor(d.w / 2)), a.y - (bld.y + Math.floor(d.h / 2))) -
          Math.hypot(b.x - (bld.x + Math.floor(d.w / 2)), b.y - (bld.y + Math.floor(d.h / 2))),
      );
    tech = freeInNoc[0];
    if (!tech) {
      const globalFree = g.tech
        .filter((t) => isOpsTech(t) && isFreeForManualMaint(t))
        .sort(
          (a, b) =>
            Math.hypot(a.x - (bld.x + Math.floor(d.w / 2)), a.y - (bld.y + Math.floor(d.h / 2))) -
            Math.hypot(b.x - (bld.x + Math.floor(d.w / 2)), b.y - (bld.y + Math.floor(d.h / 2))),
        );
      techDbg('dispatchMaintenance no free tech in noc', {
        bldId: bld.id,
        nocId: noc.id,
        nocOpsCount: opsInNoc.length,
        nocFreeCount: freeInNoc.length,
        globalFreeCount: globalFree.length,
        nocTechs: opsInNoc.map(techState),
      });
      if (globalFree.length) {
        const tx = bld.x + Math.floor(d.w / 2),
          ty = bld.y + Math.floor(d.h / 2);
        tech = globalFree.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
        returnHome = true;
        techDbg('dispatchMaintenance fallback cross-noc', {
          bldId: bld.id,
          tech: techLabel(tech),
          fromNoc: tech.nocId,
          targetNoc: noc.id,
        });
      } else {
        notify('Kein freier Einsatztechniker verfügbar', 'bad');
        return;
      }
    }
  } else {
    // Außerhalb aller NOC-Radien → nächstes NOC mit freiem Tech
    const found = nearestNocWithFreeFieldEngineer(bld);
    if (!found) {
      techDbg('dispatchMaintenance no free tech in any noc', { bldId: bld.id });
      notify('⚠ Kein freier Techniker verfügbar!', 'bad');
      return;
    }
    tech = found.tech;
    returnHome = true;
  }
  tech.tx = bld.x + Math.floor(d.w / 2);
  tech.ty = bld.y + Math.floor(d.h / 2);
  const wasPatrolRedirect = tech.state === 'walk' || tech.state === 'work';
  tech.state = 'walk';
  tech._maintaining = bld.id;
  tech._maintTimer = 36; // 3 Monate Wartungszeit
  techDbg('dispatchMaintenance assigned', { bldId: bld.id, tech: techLabel(tech), returnHome });
  if (returnHome) tech._returnHome = true;
  notify(
    `🔧 Wartung beauftragt: ${bldRefText(bld)}${returnHome ? ' (Techniker aus nächstem NOC)' : ''}`,
    'good',
  );
  if (wasPatrolRedirect) {
    notify(`↪ Einsatztechniker aus Patrouille umgeleitet (${techLabel(tech)})`, '');
  }
}

window.setTechDebug = function (on = true) {
  const enabled = !!on;
  window.__techDebug = enabled;
  try {
    localStorage.setItem('dc_debug_tech', enabled ? '1' : '0');
  } catch (_) {}
  console.log('[TECHDBG]', `debug ${enabled ? 'ON' : 'OFF'}`);
  return enabled;
};

window.debugMaintenanceAt = function (x, y) {
  const bld = g.buildings.find((b) => x >= b.x && x < b.x + B[b.type].w && y >= b.y && y < b.y + B[b.type].h);
  if (!bld) {
    console.log('[TECHDBG] debugMaintenanceAt: kein Gebäude bei', { x, y });
    return null;
  }
  const mc = maintConfig(bld.type);
  const noc = nocForBld(bld);
  const data = {
    bldId: bld.id,
    ref: bldRefText(bld),
    type: bld.type,
    status: bld.status || 'ok',
    age: bld.age || 0,
    warn: mc.warn,
    minAgeForUI: mc.warn * 0.6,
    hasOpsTask: hasOpsTaskOnBuilding(bld.id),
    nocId: noc?.id ?? null,
    blockedByCriticalBacklog: !!(noc && criticalBacklogForNoc(noc.id)),
    candidatesInNoc: noc
      ? g.tech
          .filter((t) => t.nocId === noc.id && isOpsTech(t))
          .map((t) => ({
            tech: techLabel(t),
            state: t.state,
            repairTarget: t.repairTarget ?? null,
            maintaining: t._maintaining ?? null,
            refueling: t._refueling ?? null,
          }))
      : [],
  };
  console.log('[TECHDBG] maintenance probe', data);
  return data;
};

window.debugTechPool = function (nocId = null) {
  const list = g.tech
    .filter((t) => isOpsTech(t) && (nocId == null || t.nocId === nocId))
    .map((t) => ({
      tech: techLabel(t),
      nocId: t.nocId,
      state: t.state,
      repairTarget: t.repairTarget ?? null,
      maintaining: t._maintaining ?? null,
      refueling: t._refueling ?? null,
      manualJob: !!t._manualJob,
    }));
  console.log('[TECHDBG] tech pool', { nocId, count: list.length, list });
  return list;
};

function dispatchRefuel(bldId, silent = false) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld || bld.type !== 'generator') {
    if (!silent) notify('Nur für NEA verfügbar', 'bad');
    return false;
  }
  if ((bld._refuelCooldownMo || 0) > 0) {
    if (!silent) notify(`⛽ Auftanken noch im Cooldown (${bld._refuelCooldownMo} Mo)`, 'bad');
    return false;
  }
  if (g.tech.some((t) => t._refueling === bldId)) {
    bld._manualRefuelRequested = true;
    if (!silent) notify('Auftanken bereits beauftragt (manuelle Priorität aktiv)', '');
    return true;
  }
  const d = B[bld.type];
  const noc = nocForBld(bld);
  let tech,
    returnHome = false,
    overridden = false;
  if (noc) {
    // Manuell überschreibt immer: nächster Einsatztechniker des NOC
    const cands = g.tech.filter((t) => t.nocId === noc.id && isOpsTech(t));
    if (!cands.length) {
      if (!silent) notify('Kein Einsatztechniker verfügbar', 'bad');
      return false;
    }
    const tx = bld.x + Math.floor(d.w / 2),
      ty = bld.y + Math.floor(d.h / 2);
    tech = cands.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
  } else {
    const cands = g.tech.filter((t) => isOpsTech(t));
    if (!cands.length) {
      if (!silent) notify('⚠ Kein Techniker verfügbar!', 'bad');
      return false;
    }
    const tx = bld.x + Math.floor(d.w / 2),
      ty = bld.y + Math.floor(d.h / 2);
    tech = cands.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))[0];
    returnHome = true;
  }
  if (tech.repairTarget || tech._maintaining || tech._refueling) overridden = true;
  delete tech.repairTarget;
  delete tech._maintaining;
  delete tech._maintTimer;
  delete tech._overtime;
  tech._refueling = bld.id;
  tech._manualJob = 'refuel';
  tech.tx = bld.x + Math.floor(d.w / 2);
  tech.ty = bld.y + Math.floor(d.h / 2);
  tech.state = 'walk';
  if (returnHome) tech._returnHome = true;
  bld._needsRefuel = true;
  bld._manualRefuelRequested = true;
  if (!silent)
    notify(
      `⛽ Auftanken beauftragt: ${bldRefText(bld)}${overridden ? ' (Auftrag überschrieben)' : ''}${returnHome ? ' (Techniker aus nächstem NOC)' : ''}`,
      'good',
    );
  return true;
}

function debugSetGeneratorFuel(bldId, pct) {
  const bld = g.buildings.find((b) => b.id === bldId);
  if (!bld || bld.type !== 'generator') {
    notify('Nur für NEA verfügbar', 'bad');
    return;
  }
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  bld.fuel = p / 100;
  if (bld.fuel > NEA_REFUEL_LOW) {
    delete bld._needsRefuel;
    delete bld._manualRefuelRequested;
  } else bld._needsRefuel = true;
  if (bld.fuel > 0) delete bld._fuelEmptyNotified;
  recompute();
  updateUI();
  notify(`⛽ ${bldRefText(bld)}: Tank auf ${p}% gesetzt`, 'good');
}

// ═══════════════════════════════════════════════════════
//  ZUFALLSEREIGNISSE
// ═══════════════════════════════════════════════════════
function tripRandomPowerVictim(cause) {
  const victims = g.buildings.filter((b) => {
    if (B[b.type].cat !== 'it' || !b.contractId) return false;
    if (b.status && b.status !== 'ok') return false;
    return true;
  });
  if (!victims.length) return false;
  const v = victims[Math.floor(Math.random() * victims.length)];
  v.status = 'broken';
  v.repairProgress = Math.max(0.15, Math.min(0.55, v.repairProgress ?? 0.35));
  autoDispatch(v);
  const d = B[v.type],
    cx = (v.x + d.w / 2) * TILE,
    cy = (v.y + d.h / 2) * TILE;
  spawnBurst(cx, cy, '#e74c3c', 12);
  notify(`⚡ ${bldRefText(v)} ausgefallen (${cause})`, 'bad');
  return true;
}

function triggerCoolingUnitFailure() {
  const coolUnits = g.buildings.filter((b) => {
    const d = B[b.type];
    if (!d || !d.cooling) return false;
    if (b.status && b.status !== 'ok') return false;
    return isCoolingUnitActiveWithPower(b, g.pExt);
  });
  if (!coolUnits.length) return false;

  const beforeNoCool = new Set(
    g.buildings.filter((b) => b.contractId && B[b.type].cat === 'it' && !isCooled(b)).map((b) => b.id),
  );

  const target = coolUnits[Math.floor(Math.random() * coolUnits.length)];
  target.status = 'broken';
  target.repairProgress = 0.05;
  recompute();

  const newlyAffected = g.buildings.filter(
    (b) => b.contractId && B[b.type].cat === 'it' && !isCooled(b) && !beforeNoCool.has(b.id),
  );
  const rackCnt = newlyAffected.filter((b) => b.type === 'rack').length;
  const cageCnt = newlyAffected.filter((b) => b.type === 'cage').length;
  const d = B[target.type];
  const cx = (target.x + d.w / 2) * TILE,
    cy = (target.y + d.h / 2) * TILE;
  spawnBurst(cx, cy, '#42c8ff', 14);
  showBanner('❄ Klima-Ausfall', '#42c8ff', 100);
  notify(`❄ Klimagerät ausgefallen: ${bldRefText(target)}`, 'bad');
  if (newlyAffected.length) {
    notify(
      `🌡 Kühlung fehlt jetzt bei ${newlyAffected.length} Kundenflächen (Racks ${rackCnt} · Cages ${cageCnt})`,
      'bad',
    );
  } else {
    notify('✅ Kühl-Redundanz greift: keine direkte Kundenfläche ohne Kühlung', 'good');
  }
  sfxWarning();
  autoDispatch(target);
  return true;
}

function monthsToRealtimeMs(months) {
  const monthMs = Math.max(1000, g.tickMs || 30000);
  return Math.max(1000, Math.round(Math.max(0.05, months) * monthMs));
}

function startPowerOutage(months) {
  const duration = Math.max(2000, monthsToRealtimeMs(months));
  const hasNea = pCap('nea-online') > 0;
  const ups = upsBridgeSnapshot();
  const hasUps = ups.cap > 0;
  const upsOk = ups.covered;
  const syncMs = monthsToRealtimeMs(NEA_SYNC_MONTHS);
  const monthsLbl = (duration / Math.max(1000, g.tickMs || 30000)).toFixed(1);
  g.gridOutageMs = Math.max(g.gridOutageMs || 0, duration);
  g.generatorSyncMs = hasNea || hasUps ? Math.max(g.generatorSyncMs || 0, syncMs) : 0;
  g.powerOutageDamageAccMs = 0;
  g.gridStressMs = 0;
  g._upsShortWarned = false;
  g._upsBridgeFailed = !!(hasUps && !upsOk);
  recompute();

  if (hasNea && hasUps && upsOk) {
    showBanner('⚡ Netzausfall — USV überbrückt, NEA synchronisiert', '#f1c40f', 100);
    notify(
      `⚡ Netzausfall (${monthsLbl} Mo): USV überbrückt ${Math.round(ups.load)} kW, NEA übernimmt nach ${NEA_SYNC_MONTHS.toFixed(1)} Mo`,
      'bad',
    );
  } else if (hasNea && hasUps && !upsOk) {
    showBanner('⚠ USV-Leistung zu niedrig — Last fällt ab', '#e67e22', 120);
    notify(
      `⚠ Netzausfall (${monthsLbl} Mo): USV-Leistung zu niedrig (${Math.round(ups.cap)} / ${Math.round(ups.load)} kW), Last fällt trotz USV aus bis NEA übernimmt`,
      'bad',
    );
  } else if (hasNea && !hasUps) {
    showBanner('⚡ Netzausfall — keine USV, NEA synchronisiert', '#e67e22', 110);
    notify(
      `⚡ Netzausfall (${monthsLbl} Mo): keine USV, NEA übernimmt erst nach ${NEA_SYNC_MONTHS.toFixed(1)} Mo`,
      'bad',
    );
  } else if (!hasNea && hasUps && upsOk) {
    showBanner('⚡ Netzausfall — nur USV-Puffer aktiv', '#f1c40f', 100);
    notify(
      `⚡ Netzausfall (${monthsLbl} Mo): nur USV-Puffer aktiv (${Math.round(ups.load)} kW), kein NEA vorhanden`,
      'bad',
    );
  } else if (!hasNea && hasUps && !upsOk) {
    showBanner('⚠ USV-Leistung zu niedrig — Strom fällt aus', '#e74c3c', 120);
    notify(
      `⚠ Netzausfall (${monthsLbl} Mo): USV-Leistung zu niedrig (${Math.round(ups.cap)} / ${Math.round(ups.load)} kW), Strom fällt trotz USV aus`,
      'bad',
    );
  } else {
    showBanner('⚡ Netzausfall — kein NEA aktiv', '#e74c3c', 120);
    notify(`⚡ Netzausfall (${monthsLbl} Mo): weder USV noch NEA verfügbar`, 'bad');
  }
  sfxWarning();
}

function updatePowerOutage(dt) {
  if (g.paused) return;
  const gridCap = pCap('grid');
  const loadNow = pUsed();
  // Trafo-Unterdeckung: wie gefordert ebenfalls als Netzausfall behandeln.
  if (!isGridOutageActive()) {
    if (loadNow > gridCap + 0.01) {
      g.gridStressMs = (g.gridStressMs || 0) + dt;
      if (g.gridStressMs >= 1200) {
        const missing = Math.max(1, Math.round(loadNow - gridCap));
        notify(`⚡ Trafo-Unterdeckung: ${missing} kW fehlen — Netzausfall startet`, 'bad');
        startPowerOutage(1.0 + Math.random() * 0.8);
        g.gridStressMs = 0;
      }
    } else {
      g.gridStressMs = 0;
    }
  }
  if ((g.gridOutageMs || 0) <= 0) return;

  const prevMode = currentPowerMode();
  g.gridOutageMs = Math.max(0, (g.gridOutageMs || 0) - dt);
  g.generatorSyncMs = Math.max(0, (g.generatorSyncMs || 0) - dt);
  if ((g.gridOutageMs || 0) <= 0) {
    g.gridOutageMs = 0;
    g.generatorSyncMs = 0;
    g._upsBridgeFailed = false;
  }
  const curMode = currentPowerMode();
  if (curMode === 'nea-online' || curMode === 'grid') g._upsBridgeFailed = false;
  if (curMode === 'nea-online') {
    const capNea = Math.max(1, pCap('nea-online'));
    const load = Math.max(0, pUsed());
    const loadFrac = Math.max(0, Math.min(1, load / capNea));
    const monthMs = Math.max(1000, g.tickMs || 30000);
    const dFuel = (dt / monthMs) * (loadFrac / NEA_FULL_LOAD_MONTHS);
    let changed = false;
    for (const gen of g.buildings) {
      if (gen.type !== 'generator') continue;
      if (gen.status === 'destroyed' || gen.status === 'fire' || gen.status === 'broken') continue;
      const prev = generatorFuel(gen);
      if (prev <= 0) continue;
      gen.fuel = Math.max(0, prev - dFuel);
      if (gen.fuel <= 0) {
        gen.fuel = 0;
        if (!gen._fuelEmptyNotified) {
          notify('⛽ NEA leer — Notstromleistung fällt weg!', 'bad');
          gen._fuelEmptyNotified = true;
        }
        gen._needsRefuel = true;
      } else if (gen.fuel <= NEA_REFUEL_LOW) {
        gen._needsRefuel = true;
      }
      if (prev > 0 && gen.fuel === 0) changed = true;
    }
    if (changed) recompute();
  }

  if (prevMode !== curMode) {
    recompute();
    if (curMode === 'nea-online' && pCap('nea-online') <= 0) {
      notify('USV erschöpft · keine Notstromleistung', 'bad');
    } else if (curMode === 'nea-online') {
      showBanner('⛽ NEA online — Notstrom stabil', '#f1c40f', 90);
      notify('⛽ NEA synchronisiert: Notstromversorgung aktiv', 'good');
    } else if (curMode === 'grid') {
      showBanner('⚡ Netzversorgung stabil', '#3fb950', 70);
      notify('⚡ Netzversorgung wieder stabil', 'good');
    }
  }

  if (curMode === 'grid') return;
  const cap = pCap(curMode),
    load = pUsed();
  if (curMode === 'ups-bridge' && load > cap + 0.01 && !g._upsShortWarned) {
    g._upsShortWarned = true;
    notify(
      `⚠ USV-Unterdeckung: ${Math.round(cap)} / ${Math.round(load)} kW — Strom fällt trotz USV teilweise aus`,
      'bad',
    );
  }
  if (load <= cap + 0.01) {
    g.powerOutageDamageAccMs = 0;
    return;
  }
  g.powerOutageDamageAccMs = (g.powerOutageDamageAccMs || 0) + dt;
  if (g.powerOutageDamageAccMs < POWER_OUTAGE_DAMAGE_STEP_MS) return;
  g.powerOutageDamageAccMs = 0;

  // Unterdeckung waehrend Ausfall: zuerst nicht-USV-geschuetzte IT, sonst zufaellig.
  const _upsP = upsProtectedSet();
  const unprotected = g.buildings.filter(
    (b) => B[b.type].cat === 'it' && b.contractId && (!b.status || b.status === 'ok') && !_upsP.has(b.id),
  );
  if (unprotected.length) {
    const v = unprotected[Math.floor(Math.random() * unprotected.length)];
    v.status = 'broken';
    v.repairProgress = 0.25;
    autoDispatch(v);
    const d = B[v.type],
      cx = (v.x + d.w / 2) * TILE,
      cy = (v.y + d.h / 2) * TILE;
    spawnBurst(cx, cy, '#e74c3c', 12);
    notify(`⚡ ${bldRefText(v)} ohne USV-Puffer ausgefallen`, 'bad');
  } else {
    tripRandomPowerVictim('Unterdeckung im Netzausfall');
  }
}

function incidentTypeCooldown(type) {
  const map = g.incidentTypeCooldownMo || {};
  return Math.max(0, map[type] || 0);
}
function pushEventHistory(entry) {
  if (!g.eventHistory || !Array.isArray(g.eventHistory)) g.eventHistory = [];
  g.eventHistory.push(entry);
  if (g.eventHistory.length > EVENT_HISTORY_MAX) {
    g.eventHistory = g.eventHistory.slice(-EVENT_HISTORY_MAX);
  }
}
function eventEligibleList() {
  return ['fire', 'powerBlip', 'cyberAttack', 'coolingFail'].filter(incidentTypeEligible);
}
function curMonthAbs() {
  return (g.year - 2025) * 12 + g.month;
}
function incidentTypeHasTarget(type) {
  if (type === 'fire') {
    return g.buildings.some(
      (b) => !['noc', 'sprinkler'].includes(b.type) && (!b.status || b.status === 'ok'),
    );
  }
  if (type === 'powerBlip') {
    return g.buildings.some(
      (b) => B[b.type].cat === 'it' && b.contractId && (!b.status || b.status === 'ok'),
    );
  }
  if (type === 'cyberAttack') {
    return g.buildings.some(
      (b) =>
        b.type === 'mmr' && (!b.status || b.status === 'ok') && !g.cyberRaids.some((r) => r.mmrId === b.id),
    );
  }
  if (type === 'coolingFail') {
    return g.buildings.some(
      (b) =>
        (b.type === 'crac' || b.type === 'wcrac' || b.type === 'ctower') && (!b.status || b.status === 'ok'),
    );
  }
  return false;
}
function markIncidentTypeTriggered(type) {
  if (!g.lastIncidentTypeMonthAbs || typeof g.lastIncidentTypeMonthAbs !== 'object') {
    g.lastIncidentTypeMonthAbs = { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 };
  }
  g.lastIncidentTypeMonthAbs[type] = curMonthAbs();
}
function incidentTypeAllowedByGrace(type) {
  const mAbs = curMonthAbs();
  if (type === 'fire') return mAbs > FIRE_GRACE_MONTHS;
  if (type === 'powerBlip') return mAbs > POWER_BLIP_GRACE_MONTHS;
  if (type === 'cyberAttack') return mAbs > CYBER_GRACE_MONTHS && !kidsNoCyber();
  if (type === 'coolingFail') return mAbs > COOLING_FAIL_GRACE_MONTHS;
  return false;
}
function incidentTypeWeight(type) {
  if (type === 'fire') return 1.0;
  if (type === 'powerBlip') return 1.4 * tariffCfg().eventRiskMult;
  if (type === 'cyberAttack') return 1.0;
  if (type === 'coolingFail') return 0.9;
  return 0;
}
function incidentTypeEligible(type) {
  if (!incidentTypeAllowedByGrace(type)) return false;
  if ((g.incidentGlobalCooldownMo || 0) > 0) return false;
  if (incidentTypeCooldown(type) > 0) return false;
  if (!incidentTypeHasTarget(type)) return false;
  return true;
}
function pickOverdueIncidentType() {
  const eligible = ['fire', 'powerBlip', 'cyberAttack', 'coolingFail'].filter(incidentTypeEligible);
  if (!eligible.length) return null;
  const now = curMonthAbs();
  const lm = g.lastIncidentTypeMonthAbs || {};
  let lastAny = 0;
  for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
    lastAny = Math.max(lastAny, lm[t] || 0);
  }
  const monthsSinceAny = Math.max(0, now - lastAny);
  if (monthsSinceAny < INCIDENT_OVERDUE_FORCE_MONTHS) return null;

  // Konservatives Safety-Net: wählt nur aus aktuell zulässigen Typen.
  // Leichter Bias auf länger nicht ausgelöste Typen, aber weiterhin gewichtet.
  const sum = eligible.reduce((s, t) => {
    const typeAge = Math.max(0, now - (lm[t] || 0));
    const ageBoost = 1 + Math.min(1.0, typeAge / INCIDENT_OVERDUE_FORCE_MONTHS);
    return s + incidentTypeWeight(t) * ageBoost;
  }, 0);
  if (sum <= 0) return null;
  let r = Math.random() * sum;
  for (const t of eligible) {
    const typeAge = Math.max(0, now - (lm[t] || 0));
    const w = incidentTypeWeight(t) * (1 + Math.min(1.0, typeAge / INCIDENT_OVERDUE_FORCE_MONTHS));
    r -= w;
    if (r <= 0) return t;
  }
  return eligible[eligible.length - 1];
}
function pickRandomIncidentType() {
  const types = ['fire', 'powerBlip', 'cyberAttack', 'coolingFail'].filter(incidentTypeEligible);
  if (!types.length) return null;
  const sum = types.reduce((s, t) => s + incidentTypeWeight(t), 0);
  if (sum <= 0) return null;
  let r = Math.random() * sum;
  for (const t of types) {
    r -= incidentTypeWeight(t);
    if (r <= 0) return t;
  }
  return types[types.length - 1];
}
function armIncidentCooldown(type) {
  g.incidentGlobalCooldownMo = Math.max(g.incidentGlobalCooldownMo || 0, INCIDENT_GLOBAL_COOLDOWN_MONTHS);
  if (!g.incidentTypeCooldownMo || typeof g.incidentTypeCooldownMo !== 'object')
    g.incidentTypeCooldownMo = { fire: 0, powerBlip: 0, cyberAttack: 0, coolingFail: 0 };
  const cd = Math.max(0, INCIDENT_TYPE_COOLDOWNS[type] || 0);
  g.incidentTypeCooldownMo[type] = Math.max(g.incidentTypeCooldownMo[type] || 0, cd);
}
function triggerEvent(forcedType, source = 'auto', ctx = null) {
  let type = forcedType || pickRandomIncidentType();
  if (!type) return false;
  if (ctx && typeof ctx === 'object') ctx.triggeredType = type;

  if (type === 'coolingFail') {
    if (!triggerCoolingUnitFailure()) return false;
    if (!forcedType) armIncidentCooldown(type);
    markIncidentTypeTriggered(type);
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'event',
      source,
      type,
      forced: !!forcedType,
      roll: ctx?.roll ?? null,
      eligible: ctx?.eligible ?? null,
      reason: ctx?.reason || 'event_triggered',
    });
    return true;
  }

  // Wähle ein zufälliges Gebäude als Ziel (nicht NOC/Sprinkler)
  const cands = g.buildings.filter(
    (b) => !['noc', 'sprinkler'].includes(b.type) && (!b.status || b.status === 'ok'),
  );
  if (!cands.length) return false;
  const bld = cands[Math.floor(Math.random() * cands.length)];
  const d = B[bld.type];
  const cx = (bld.x + d.w / 2) * TILE,
    cy = (bld.y + d.h / 2) * TILE;

  if (type === 'fire') {
    const sprinkBld = sprinklerForBld(bld);
    if (sprinkBld) {
      activateSprinkler(sprinkBld, bld);
    } else {
      bld.status = 'fire';
      delete bld.fireIntensity;
      spawnBurst(cx, cy, '#ff4400', 18);
      showBanner('🔥 FEUER!', '#ff4400', 120);
      notify(`🔥 Feuer bei ${d.name} ${bldPosText(bld)}!`, 'bad');
      sfxWarning();
      sfxWarning();
      autoDispatch(bld);
      if (isKidsDifficulty()) {
        g.fireBrigadeCooldown = 0;
        dispatchFireBrigade();
        notify('🧯 Keine Panik/Angst: Im Kids-Modus breitet sich Feuer nicht aus.', '');
        notify('🧯 Kids-Hilfe: Feuerwehr wurde direkt alarmiert.', '');
      }
    }
    if (!forcedType) armIncidentCooldown(type);
    markIncidentTypeTriggered(type);
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'event',
      source,
      type,
      forced: !!forcedType,
      roll: ctx?.roll ?? null,
      eligible: ctx?.eligible ?? null,
      reason: ctx?.reason || 'event_triggered',
    });
    return true;
  } else if (type === 'powerBlip') {
    // Realistischer Ablauf: Netz weg -> USV ueberbrueckt -> NEA nach Sync-Zeit online.
    const durMonths = POWER_BLIP_MIN_MONTHS + Math.random() * (POWER_BLIP_MAX_MONTHS - POWER_BLIP_MIN_MONTHS);
    startPowerOutage(durMonths);
    if (!forcedType) armIncidentCooldown(type);
    markIncidentTypeTriggered(type);
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'event',
      source,
      type,
      forced: !!forcedType,
      roll: ctx?.roll ?? null,
      eligible: ctx?.eligible ?? null,
      reason: ctx?.reason || 'event_triggered',
    });
    return true;
  } else if (type === 'cyberAttack') {
    if (kidsNoCyber()) return false;
    // Cyberangriff zielt auf MMR; XC-Verbindungen am MMR sind der Jackpot.
    const targets = g.buildings.filter(
      (b) =>
        b.type === 'mmr' && (!b.status || b.status === 'ok') && !g.cyberRaids.some((r) => r.mmrId === b.id),
    );
    if (!targets.length) return false;
    const tb = targets[Math.floor(Math.random() * targets.length)];
    if (!startCyberRaid(tb)) return false;
    if (!forcedType) armIncidentCooldown(type);
    markIncidentTypeTriggered(type);
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'event',
      source,
      type,
      forced: !!forcedType,
      roll: ctx?.roll ?? null,
      eligible: ctx?.eligible ?? null,
      reason: ctx?.reason || 'event_triggered',
    });
    return true;
  }
  return false;
}

let _eventTimer = 0;
function updateEvents(dt) {
  if (g.paused) return;
  if (introModeActive()) return; // Intro: keine Echtzeit-Störereignisse
  if (isKidsDifficulty()) return; // Kids: keine harten Echtzeit-Störereignisse
  if (!g.buildings.length) return;
  if ((g.incidentGlobalCooldownMo || 0) > 0) return;
  _eventTimer += dt;
  // Event alle 25-45 Sekunden Echtzeit (skaliert mit Spielgeschwindigkeit)
  const interval = Math.max(8000, (30000 * (g.tickMs / 12000)) / tariffCfg().eventRiskMult);
  if (_eventTimer < interval) return;
  _eventTimer = 0 + Math.random() * 5000; // leichte Zufallsstreuung
  const eligible = eventEligibleList();
  _eventDiag.lastCheckMonthAbs = curMonthAbs();
  _eventDiag.lastEligible = eligible.length ? eligible.join(',') : '-';
  const overdueType = pickOverdueIncidentType();
  _eventDiag.lastOverdue = overdueType || '-';
  if (
    overdueType &&
    triggerEvent(overdueType, 'auto', { roll: null, eligible: [...eligible], reason: 'forced_overdue' })
  ) {
    _eventDiag.lastResult = 'forciert (Lang-kein-Event-Boost)';
    _eventDiag.lastType = overdueType;
    _eventDiag.lastRoll = null;
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'check',
      source: 'auto',
      result: 'event',
      type: overdueType,
      roll: null,
      eligible: [...eligible],
      overdue: overdueType,
      reason: 'forced_overdue',
    });
    return;
  }
  // 25% Chance dass überhaupt etwas passiert
  const roll = Math.random();
  _eventDiag.lastRoll = roll;
  if (roll >= EVENT_CHECK_TRIGGER_CHANCE) {
    _eventDiag.lastResult = 'kein Event (Chance nicht getroffen)';
    _eventDiag.lastType = '-';
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'check',
      source: 'auto',
      result: 'none',
      type: null,
      roll: +roll.toFixed(4),
      eligible: [...eligible],
      overdue: overdueType || null,
      reason: 'chance_miss',
    });
    return;
  }
  const evCtx = { roll: +roll.toFixed(4), eligible: [...eligible], reason: 'random_roll_hit' };
  const ok = triggerEvent(null, 'auto', evCtx);
  if (ok) {
    const lm = g.lastIncidentTypeMonthAbs || {};
    let picked = evCtx.triggeredType || '-';
    if (picked === '-') {
      for (const t of ['fire', 'powerBlip', 'cyberAttack', 'coolingFail']) {
        if ((lm[t] || 0) === _eventDiag.lastCheckMonthAbs) {
          picked = t;
          break;
        }
      }
    }
    _eventDiag.lastResult = 'Event ausgelöst';
    _eventDiag.lastType = picked;
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'check',
      source: 'auto',
      result: 'event',
      type: picked === '-' ? null : picked,
      roll: +roll.toFixed(4),
      eligible: [...eligible],
      overdue: overdueType || null,
      reason: 'random_roll_hit',
    });
  } else {
    _eventDiag.lastResult = 'kein Event (kein gültiger Kandidat)';
    _eventDiag.lastType = '-';
    pushEventHistory({
      monthAbs: curMonthAbs(),
      kind: 'check',
      source: 'auto',
      result: 'none',
      type: null,
      roll: +roll.toFixed(4),
      eligible: [...eligible],
      overdue: overdueType || null,
      reason: 'no_valid_candidate',
    });
  }
}

// ═══════════════════════════════════════════════════════
//  CYBERANGRIFF AUF MMR (NOC-Upgrade-Modell)
// ═══════════════════════════════════════════════════════
const CYBER_ATTACK_BREACH_GOAL = 100;
const CYBER_ATTACK_BASE_RATE = 0.0052; // Breach pro ms
const CYBER_ATTACK_NOC_REDUCTION = 0.09; // pro verteidigendem Cyber-NOC
const CYBER_ATTACK_MAX_REDUCTION = 0.6;
const CYBER_ATTACK_DEFENSE_PER_NOC = 0.0032; // aktive Gegenwehr pro NOC-Level (pro ms)
const CYBER_ACTIVE_TEAM_DEFENSE = 0.0022; // zusätzl. Live-Abwehr pro aktiv hackendem Team
const CYBER_ATTACK_STALL_ABORT_MS = 40000; // hängt nicht ewig: nach 40s evtl. abbrechen
const CYBER_ATTACK_DEFENSE_RESOLVE_MS = 3000; // bei klarer Abwehr schnell beenden
const CYBER_EMERGENCY_BASE_COST = 45000;
const CYBER_EMERGENCY_DEFENSE_BOOST = 0.0035; // zusätzl. Defense/ms
const CYBER_EMERGENCY_DURATION_MS = 10000;
const CYBER_NOC_STRIKE_TRAVEL_MS_PER_TILE = 220;
const CYBER_NOC_STRIKE_MIN_TRAVEL_MS = 1200;
const CYBER_NOC_STRIKE_HACK_MS = 7000; // aktive Gegenhack-Zeit am MMR (vor Rückweg)

const NOC_CYBER_TIERS = [
  { name: 'Basisbetrieb', upgradeCost: 0, defenseMult: 0.0, breachReduce: 0, cooldownMs: 0 },
  { name: 'Cyber-Upgrade I', upgradeCost: 45000, defenseMult: 1.0, breachReduce: 22, cooldownMs: 0 },
];
function nocCyberLevel(noc) {
  return Math.max(0, Math.min(NOC_CYBER_TIERS.length - 1, noc?.nocCyberLevel || 0));
}
function nocCyberTier(noc) {
  return NOC_CYBER_TIERS[nocCyberLevel(noc)] || NOC_CYBER_TIERS[0];
}
function nocCyberUpgradeCost(noc) {
  const lv = nocCyberLevel(noc);
  return lv >= NOC_CYBER_TIERS.length - 1 ? 0 : NOC_CYBER_TIERS[lv + 1].upgradeCost || 0;
}
function nocCyberStatusLabel(noc) {
  const go = Math.ceil((noc._cyberDeployMs || 0) / 1000);
  if (go > 0) return `Einsatz läuft (${go}s)`;
  if ((noc._cyberHackMs || 0) > 0) return 'Einsatz aktiv';
  if ((noc._cyberReturnMs || 0) > 0) return 'Einsatz aktiv';
  return 'Bereit';
}
function cyberReadyNocsDefendingMmr(mmr) {
  const cx = Math.floor(mmr.x + B.mmr.w / 2),
    cy = Math.floor(mmr.y + B.mmr.h / 2);
  return g.buildings.filter(
    (n) => n.type === 'noc' && n.status !== 'destroyed' && nocCyberLevel(n) > 0 && nocCoversTile(n, cx, cy),
  );
}
function nocCyberDefensePower(nocs) {
  return nocs.reduce((s, n) => s + CYBER_ATTACK_DEFENSE_PER_NOC * nocCyberTier(n).defenseMult, 0);
}
function nocCyberIsBusy(n) {
  return (n._cyberDeployMs || 0) > 0 || (n._cyberHackMs || 0) > 0 || (n._cyberReturnMs || 0) > 0;
}
function raidHasAssignedCyberTeam(raidId) {
  return g.buildings.some(
    (n) => n.type === 'noc' && n.status !== 'destroyed' && n._cyberTargetRaid === raidId && nocCyberIsBusy(n),
  );
}
function assignedCyberNocsForRaid(raidId) {
  return g.buildings.filter(
    (n) => n.type === 'noc' && n.status !== 'destroyed' && n._cyberTargetRaid === raidId && nocCyberIsBusy(n),
  );
}
function clearNocCyberMission(noc) {
  delete noc._cyberTargetRaid;
  delete noc._cyberMissionMmrId;
  delete noc._cyberTargetX;
  delete noc._cyberTargetY;
  delete noc._cyberDeployTotalMs;
  delete noc._cyberHackTotalMs;
  delete noc._cyberReturnTotalMs;
  noc._cyberDeployMs = 0;
  noc._cyberHackMs = 0;
  noc._cyberReturnMs = 0;
}
function upgradeNocCyber(bid) {
  const noc = g.buildings.find((b) => b.id === bid && b.type === 'noc');
  if (!noc) {
    notify('NOC nicht gefunden', 'bad');
    return;
  }
  const lv = nocCyberLevel(noc);
  if (lv >= NOC_CYBER_TIERS.length - 1) {
    notify('NOC ist bereits max. aufgerüstet', '');
    return;
  }
  const cost = nocCyberUpgradeCost(noc);
  if (g.money < cost) {
    notifyInsufficientFunds(cost, 'NOC Cyber-Upgrade');
    return;
  }
  g.money -= cost;
  noc.nocCyberLevel = lv + 1;
  const tier = nocCyberTier(noc);
  spawnMoneyPop((noc.x + B.noc.w / 2) * TILE, (noc.y + B.noc.h / 2) * TILE, `-${fm(cost)}`, '#f85149');
  spawnBurst((noc.x + B.noc.w / 2) * TILE, (noc.y + B.noc.h / 2) * TILE, '#58a6ff', 14);
  showBanner(`🛡 ${tier.name} aktiv`, '#58a6ff', 90);
  notify(`🛡 ${bldRefText(noc)} auf ${tier.name} aufgerüstet`, 'good');
  sfxEventGood();
  updateUI();
}
function dispatchNocCyberTeam(
  raidId = null,
  preferredNocId = null,
  allowOutsideRadius = true,
  silent = false,
) {
  if (!g.cyberRaids || !g.cyberRaids.length) {
    notify('Kein aktiver Cyberangriff', '');
    return false;
  }
  const raid = raidId
    ? cyberRaidById(raidId)
    : [...g.cyberRaids].sort((a, b) => (b.breach || 0) - (a.breach || 0))[0];
  if (!raid) {
    notify('Cyberziel nicht gefunden', 'bad');
    return false;
  }
  const mmr = g.buildings.find((b) => b.id === raid.mmrId);
  if (!mmr) {
    notify('Cyberziel nicht mehr vorhanden', 'bad');
    return false;
  }
  if (raidHasAssignedCyberTeam(raid.id)) return false;
  if (!silent) raid._manualCyberAssist = true;
  const mx = mmr.x + Math.floor(B.mmr.w / 2),
    my = mmr.y + Math.floor(B.mmr.h / 2);
  const allReady = g.buildings.filter(
    (n) =>
      n.type === 'noc' &&
      n.status !== 'destroyed' &&
      nocCyberLevel(n) > 0 &&
      !nocCyberIsBusy(n) &&
      (!preferredNocId || n.id === preferredNocId),
  );
  const inRadius = allReady.filter((n) => nocCoversTile(n, Math.floor(mx), Math.floor(my)));
  const cands = inRadius.length ? inRadius : allowOutsideRadius ? allReady : [];
  if (!cands.length) {
    if (!silent)
      notify(
        preferredNocId ? 'NOC nicht bereit / nicht in Reichweite' : 'Kein freies Cyber-NOC verfügbar',
        'bad',
      );
    return false;
  }
  const noc = cands.sort(
    (a, b) =>
      Math.hypot(a.x + Math.floor(B.noc.w / 2) - mx, a.y + Math.floor(B.noc.h / 2) - my) -
      Math.hypot(b.x + Math.floor(B.noc.w / 2) - mx, b.y + Math.floor(B.noc.h / 2) - my),
  )[0];
  const dist = Math.hypot(noc.x + Math.floor(B.noc.w / 2) - mx, noc.y + Math.floor(B.noc.h / 2) - my);
  const travelMs = Math.max(
    CYBER_NOC_STRIKE_MIN_TRAVEL_MS,
    Math.round(dist * CYBER_NOC_STRIKE_TRAVEL_MS_PER_TILE),
  );
  const remoteDispatch = !nocCoversTile(noc, Math.floor(mx), Math.floor(my));
  noc._cyberTargetRaid = raid.id;
  noc._cyberMissionMmrId = raid.mmrId;
  noc._cyberTargetX = mx;
  noc._cyberTargetY = my;
  noc._cyberDeployTotalMs = travelMs;
  noc._cyberDeployMs = travelMs;
  noc._cyberHackMs = 0;
  noc._cyberReturnMs = 0;
  if (!silent) {
    notify(
      `🛡 NOC-Cyberteam rückt aus (${Math.ceil(travelMs / 1000)}s) → ${bldRefText(mmr)}${remoteDispatch ? ' (Fern-Einsatz)' : ''}`,
      'good',
    );
  }
  return true;
}
function updateNocCyberTeams(dt) {
  const nocs = g.buildings.filter(
    (n) => n.type === 'noc' && n.status !== 'destroyed' && nocCyberLevel(n) > 0,
  );
  if (!nocs.length) return;
  for (const noc of nocs) {
    if ((noc._cyberReturnMs || 0) > 0) {
      noc._cyberReturnMs = Math.max(0, noc._cyberReturnMs - dt);
      if (noc._cyberReturnMs <= 0) {
        clearNocCyberMission(noc);
      }
      continue;
    }

    if ((noc._cyberDeployMs || 0) > 0) {
      noc._cyberDeployMs = Math.max(0, noc._cyberDeployMs - dt);
      if (noc._cyberDeployMs <= 0) {
        noc._cyberHackTotalMs = CYBER_NOC_STRIKE_HACK_MS;
        noc._cyberHackMs = CYBER_NOC_STRIKE_HACK_MS;
      }
      continue;
    }

    if ((noc._cyberHackMs || 0) > 0) {
      noc._cyberHackMs = Math.max(0, noc._cyberHackMs - dt);
      if (noc._cyberHackMs <= 0) {
        const raid = cyberRaidById(noc._cyberTargetRaid);
        const tier = nocCyberTier(noc);
        if (raid) {
          const mmr = g.buildings.find((b) => b.id === raid.mmrId);
          raid.breach = Math.max(0, (raid.breach || 0) - tier.breachReduce);
          raid.breachFlash = 140;
          if (mmr) {
            spawnBurst((mmr.x + B.mmr.w / 2) * TILE, (mmr.y + B.mmr.h / 2) * TILE, '#58a6ff', 12);
          }
          if (raid.breach <= 0.5) {
            g.cyberRaids = g.cyberRaids.filter((r) => r.id !== raid.id);
            notify(`✅ NOC-Cyberteam neutralisiert Angriff bei ${mmr ? bldRefText(mmr) : 'MMR'}`, 'good');
          } else {
            notify(`🛡 NOC dämpft Angriff: Breach jetzt ${Math.round(raid.breach)}%`, 'good', {
              dedupeKey: `noc-hit-${raid.id}`,
            });
          }
        } else {
          notify('🛡 NOC-Cyberteam: Ziel nicht mehr aktiv, Rückkehr zum NOC', '');
        }
        noc._cyberReturnTotalMs = Math.max(1200, noc._cyberDeployTotalMs || 2200);
        noc._cyberReturnMs = noc._cyberReturnTotalMs;
      }
      continue;
    }
  }
}
function dispatchSocCyberTeam(raidId = null, preferredNocId = null) {
  return dispatchNocCyberTeam(raidId, preferredNocId);
}
function cyberEmergencyCost(raid) {
  const n = (raid && raid.emergencyUses) || 0;
  return Math.round(CYBER_EMERGENCY_BASE_COST * Math.pow(1.6, n));
}
function buyCyberEmergency() {
  if (!g.cyberRaids || !g.cyberRaids.length) {
    notify('Kein aktiver Cyberangriff', '');
    return;
  }
  // relevantester Angriff: höchster Breach
  const raid = [...g.cyberRaids].sort((a, b) => (b.breach || 0) - (a.breach || 0))[0];
  const mmr = g.buildings.find((b) => b.id === raid.mmrId);
  if (!mmr) {
    notify('Cyberangriff-Ziel nicht mehr vorhanden', 'bad');
    return;
  }
  const cost = cyberEmergencyCost(raid);
  if (g.money < cost) {
    notifyInsufficientFunds(cost, 'Cyber-Notfallteam');
    return;
  }
  g.money -= cost;
  raid.emergencyBoost = (raid.emergencyBoost || 0) + CYBER_EMERGENCY_DEFENSE_BOOST;
  raid.emergencyMs = Math.max(raid.emergencyMs || 0, CYBER_EMERGENCY_DURATION_MS);
  raid.emergencyUses = (raid.emergencyUses || 0) + 1;
  spawnMoneyPop((mmr.x + B.mmr.w / 2) * TILE, (mmr.y + B.mmr.h / 2) * TILE, `-${fm(cost)}`, '#f85149');
  notify(
    `🛡 Cyber-Notfallteam aktiv bei ${bldRefText(mmr)} (${Math.round(raid.emergencyMs / 1000)}s)`,
    'good',
  );
  sfxEventGood();
  updateUI();
}
function cyberRaidById(id) {
  return (g.cyberRaids || []).find((r) => r.id === id) || null;
}
function startCyberRaid(targetMmr) {
  if (!targetMmr || targetMmr.type !== 'mmr') return false;
  if (targetMmr.status && targetMmr.status !== 'ok') return false;
  if (g.cyberRaids.some((r) => r.mmrId === targetMmr.id)) return false;
  const defenseNocs = cyberReadyNocsDefendingMmr(targetMmr);
  const nocCount = defenseNocs.length;
  const reduction = Math.min(CYBER_ATTACK_MAX_REDUCTION, nocCount * CYBER_ATTACK_NOC_REDUCTION);
  const mmrCenterX = targetMmr.x + B.mmr.w / 2;
  const mmrCenterY = targetMmr.y + B.mmr.h / 2;
  const startX = Math.max(
    0,
    Math.min(g.unlockedW - 1, mmrCenterX + (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8)),
  );
  const startY = Math.max(
    0,
    Math.min(g.unlockedH - 1, mmrCenterY + (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 7)),
  );
  const raid = {
    id: Date.now() + Math.floor(Math.random() * 99999),
    mmrId: targetMmr.id,
    breach: 0,
    peakBreach: 0,
    ageMs: 0,
    zeroHoldMs: 0,
    breachFlash: 0,
    rate: CYBER_ATTACK_BASE_RATE * (1 - reduction),
    nocCount,
    defenseSkill: 0.9 + Math.random() * 0.3, // variiert, aber ohne extreme Ausreißer
    stableMs: 0,
    attackRate: CYBER_ATTACK_BASE_RATE * (1 - reduction),
    defenseRate: nocCyberDefensePower(defenseNocs),
    emergencyBoost: 0,
    emergencyMs: 0,
    emergencyUses: 0,
    attackerStartX: startX,
    attackerStartY: startY,
    attackerProgress: 0,
    attackerAtMmr: false,
  };
  g.cyberRaids.push(raid);
  showBanner(`💀 CYBERANGRIFF auf MMR ${bldPosText(targetMmr)}!`, '#ef4444', 120);
  notify(
    `💻 Cyberangriff gestartet: ${bldRefText(targetMmr)}${nocCount ? ` · Cyber-NOC ${nocCount}` : ''}`,
    'bad',
  );
  sfxWarning();
  return true;
}
function cyberRaidMmrDestroyed(raid) {
  const mmr = g.buildings.find((b) => b.id === raid.mmrId);
  if (!mmr) return true;
  const affected = g.buildings.filter(
    (b) => (b.type === 'rack' || b.type === 'cage') && b.xcEnabled && isBldInRangeOfMmr(mmr, b),
  );
  mmr.status = 'destroyed';
  mmr.hp = 0;
  const canceled = new Set();
  for (const b of affected) {
    b.xcEnabled = false;
    if (b.contractId) {
      const c = g.contracts.find((x) => x.id === b.contractId);
      if (c && c.requiresXC && !canceled.has(c.id)) {
        terminateContract(c.id, { reason: 'failure' });
        canceled.add(c.id);
      }
    }
  }
  const cx = (mmr.x + B.mmr.w / 2) * TILE,
    cy = (mmr.y + B.mmr.h / 2) * TILE;
  spawnBurst(cx, cy, '#ef4444', 20);
  showBanner('💥 MMR DURCH CYBERANGRIFF ZERSTÖRT', '#ef4444', 130);
  sfxWarning();
  notify(
    `💥 Cyber-Raid erfolgreich: ${bldRefText(mmr)} zerstört · ${affected.length} XC-Port(s) getrennt`,
    'bad',
  );
  if (canceled.size > 0) notify(`❌ ${canceled.size} XC-Vertrag/Verträge gekündigt`, 'bad');
  return true;
}
function updateCyberRaids(dt) {
  updateNocCyberTeams(dt);
  if (kidsNoCyber()) {
    if (g.cyberRaids && g.cyberRaids.length) g.cyberRaids.length = 0;
    return;
  }
  if (!g.cyberRaids || !g.cyberRaids.length) {
    return;
  }
  for (let i = g.cyberRaids.length - 1; i >= 0; i--) {
    const raid = g.cyberRaids[i];
    const mmr = g.buildings.find((b) => b.id === raid.mmrId);
    if (!mmr || mmr.status === 'destroyed') {
      g.cyberRaids.splice(i, 1);
      continue;
    }
    const defenseNocs = cyberReadyNocsDefendingMmr(mmr);
    const nocCount = defenseNocs.length;
    const assigned = assignedCyberNocsForRaid(raid.id);
    const hasAssigned = assigned.length > 0;
    if (nocCount > 0 && !hasAssigned) {
      // Auto: nächstes verfügbares NOC aus dem Radius reagiert sofort.
      dispatchNocCyberTeam(raid.id, null, false, true);
    } else if (raid._manualCyberAssist && !hasAssigned) {
      // Manuell angefordert: halte Assist auch außerhalb Radius am Leben.
      dispatchNocCyberTeam(raid.id, null, true, true);
    }
    const reduction = Math.min(CYBER_ATTACK_MAX_REDUCTION, nocCount * CYBER_ATTACK_NOC_REDUCTION);
    const attackRate = CYBER_ATTACK_BASE_RATE * (1 - reduction);
    if ((raid.emergencyMs || 0) > 0) raid.emergencyMs = Math.max(0, raid.emergencyMs - dt);
    const emergencyRate = (raid.emergencyMs || 0) > 0 ? raid.emergencyBoost || 0 : 0;
    const skill = raid.defenseSkill || 1;
    const activeHackTeams = assigned.filter((n) => (n._cyberHackMs || 0) > 0).length;
    const liveTeamDefense = activeHackTeams * CYBER_ACTIVE_TEAM_DEFENSE;
    const defenseRate = nocCyberDefensePower(defenseNocs) * skill + emergencyRate + liveTeamDefense;
    raid.nocCount = nocCount;
    raid.rate = attackRate;
    raid.attackRate = attackRate;
    raid.defenseRate = defenseRate;
    raid.attackerProgress = Math.min(1, (raid.attackerProgress || 0) + dt / 5200);
    raid.attackerAtMmr = raid.attackerProgress >= 0.98;
    raid.ageMs = (raid.ageMs || 0) + dt;
    raid.breach = Math.max(
      0,
      Math.min(CYBER_ATTACK_BREACH_GOAL, raid.breach + dt * (attackRate - defenseRate)),
    );
    raid.peakBreach = Math.max(raid.peakBreach || 0, raid.breach);
    raid.breachFlash = raid.breachFlash > 0 ? Math.max(0, raid.breachFlash - dt) : 0;
    const net = attackRate - defenseRate;
    if (nocCount > 0 && raid.ageMs > 1200 && raid.breach <= 0.8 && net <= -0.00025) {
      raid.zeroHoldMs = (raid.zeroHoldMs || 0) + dt;
      if (raid.zeroHoldMs >= CYBER_ATTACK_DEFENSE_RESOLVE_MS) {
        notify(`🛡 Cyberangriff abgewehrt: ${bldRefText(mmr)} gesichert`, 'good');
        g.cyberRaids.splice(i, 1);
        continue;
      }
    } else {
      raid.zeroHoldMs = 0;
    }
    // Edge-Case: Angriff kommt trotz Zeit kaum voran -> sauber beendet statt zu hängen.
    if (nocCount > 0 && (raid.ageMs || 0) >= CYBER_ATTACK_STALL_ABORT_MS && (raid.peakBreach || 0) < 6) {
      notify(`🛡 Cyberangriff abgewehrt: ${bldRefText(mmr)} (abgebrochen, kein Durchbruch)`, 'good');
      g.cyberRaids.splice(i, 1);
      continue;
    }
    if (raid.breach >= CYBER_ATTACK_BREACH_GOAL) {
      cyberRaidMmrDestroyed(raid);
      g.cyberRaids.splice(i, 1);
      continue;
    }
    if (Math.random() < 0.035) {
      raid.breachFlash = 220;
    }
  }
}

// ═══════════════════════════════════════════════════════
//  FEUER-PHYSIK (Intensität, Ausbreitung, Zerstörung)
// ═══════════════════════════════════════════════════════
function fireTileCount() {
  return g.buildings.reduce((s, b) => {
    if (b.status !== 'fire') return s;
    const d = B[b.type];
    return s + d.w * d.h;
  }, 0);
}

function spawnFireCrewUnit(anchor) {
  return {
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    targetId: null,
    state: 'seek',
    returnHome: false,
    frame: Math.random(),
  };
}

function dispatchFireBrigade(manual = false) {
  const burning = g.buildings.filter((b) => b.status === 'fire');
  if (!burning.length) return;
  const crewN = manual ? 5 : 3 + Math.floor(Math.random() * 2); // manuell etwas staerker
  const anchor = burning[Math.floor(Math.random() * burning.length)];
  g.fireCrew = Array.from({ length: crewN }, () => spawnFireCrewUnit(anchor));
  g.fireBrigadeCooldown = 180000;
  g.fireCrewNoFireMs = 0;
  g.fireCrewEndNotified = false;
  notify(
    `${manual ? '🚒 Externe Feuerwehr alarmiert' : '🚒 Großbrand! Feuerwehr rückt'} mit ${crewN} Kräften an.`,
    'bad',
  );
  showBanner('🚒 FEUERWEHR EINSATZ', '#ff6b3d', 120);
  sfxWarning();
}

function dispatchManualFireBrigade(bldId, silent = false) {
  const hasFire =
    bldId != null
      ? !!g.buildings.find((b) => b.id === bldId && b.status === 'fire')
      : g.buildings.some((b) => b.status === 'fire');
  if (!hasFire) {
    if (!silent) notify('Kein aktiver Brand für einen Feuerwehr-Einsatz', 'bad');
    return false;
  }
  if ((g.fireCrew && g.fireCrew.length) > 0) {
    if (!silent) notify('🚒 Feuerwehr ist bereits im Einsatz', '');
    return false;
  }
  if (g.money < FIRE_BRIGADE_MANUAL_COST) {
    if (!silent) notify(`Nicht genug Kapital für die Feuerwehr (${fm(FIRE_BRIGADE_MANUAL_COST)})`, 'bad');
    return false;
  }
  g.money -= FIRE_BRIGADE_MANUAL_COST;
  dispatchFireBrigade(true);
  updateUI();
  return true;
}

function fireCrewStandPoint(u, target) {
  const d = B[target.type];
  const x0 = target.x,
    y0 = target.y,
    x1 = target.x + d.w - 1,
    y1 = target.y + d.h - 1;
  const pad = 0.55; // knapp neben der Brandflaeche stehen
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Bereits ausserhalb: auf der naechsten Seite andocken.
  if (u.x < x0) return { x: x0 - pad, y: clamp(u.y, y0, y1) };
  if (u.x > x1) return { x: x1 + pad, y: clamp(u.y, y0, y1) };
  if (u.y < y0) return { x: clamp(u.x, x0, x1), y: y0 - pad };
  if (u.y > y1) return { x: clamp(u.x, x0, x1), y: y1 + pad };

  // Falls innerhalb der Flaeche (z.B. Zielwechsel mitten im Brand): naechste Kante raus.
  const dl = u.x - x0,
    dr = x1 - u.x,
    dt = u.y - y0,
    db = y1 - u.y;
  const m = Math.min(dl, dr, dt, db);
  if (m === dl) return { x: x0 - pad, y: clamp(u.y, y0, y1) };
  if (m === dr) return { x: x1 + pad, y: clamp(u.y, y0, y1) };
  if (m === dt) return { x: clamp(u.x, x0, x1), y: y0 - pad };
  return { x: clamp(u.x, x0, x1), y: y1 + pad };
}

function updateFireBrigade(dt) {
  if (!g.fireCrew.length) return;
  const fires = g.buildings.filter((b) => b.status === 'fire');
  const hasFires = fires.length > 0;
  if (!hasFires) {
    g.fireCrewNoFireMs = (g.fireCrewNoFireMs || 0) + dt;
    if (!g.fireCrewEndNotified) {
      notify('🚒 Feuerwehr-Einsatz beendet — Kräfte rücken ab', 'good');
      showBanner('🚒 Einsatz beendet', '#7dd3fc', 70);
      g.fireCrewEndNotified = true;
    }
    for (const u of g.fireCrew) {
      u.targetId = null;
      u.returnHome = true;
    }
  } else {
    g.fireCrewNoFireMs = 0;
    g.fireCrewEndNotified = false;
  }

  const assigned = new Set(g.fireCrew.map((u) => u.targetId).filter(Boolean));
  const speed = 0.2; // zügig, aber noch glaubwürdig

  for (const u of g.fireCrew) {
    if (hasFires) u.returnHome = false;
    let target = g.buildings.find((b) => b.id === u.targetId && b.status === 'fire');
    if (!u.returnHome && !target) {
      u.targetId = null;
      let best = null,
        bestDist = 1e9;
      for (const b of fires) {
        if (assigned.has(b.id)) continue;
        const d = B[b.type];
        const tx = b.x + d.w / 2,
          ty = b.y + d.h / 2;
        const dist = Math.hypot(tx - u.x, ty - u.y);
        if (dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
      if (best) {
        u.targetId = best.id;
        assigned.add(best.id);
        target = best;
      }
    }

    if (u.returnHome || !target) {
      u.tx = 0;
      u.ty = 0;
    } else {
      const p = fireCrewStandPoint(u, target);
      u.tx = p.x;
      u.ty = p.y;
    }

    const dx = u.tx - u.x,
      dy = u.ty - u.y;
    if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
      u.x = u.tx;
      u.y = u.ty;
      if (target && target.status === 'fire') {
        if (target.fireIntensity == null) target.fireIntensity = 0.35;
        const td = B[target.type];
        const area = Math.max(1, td.w * td.h);
        const sizeMult = Math.sqrt(area); // >1x1 braucht spuerbar laenger
        target.fireIntensity = Math.max(0, target.fireIntensity - (dt * 0.00035) / sizeMult);
        target._ffTime = (target._ffTime || 0) + dt;
        const cx = (target.x + td.w / 2) * TILE,
          cy = (target.y + td.h / 2) * TILE;
        for (let i = 0; i < 2; i++) {
          const ang = Math.atan2(cy - u.y * TILE, cx - u.x * TILE) + (Math.random() - 0.5) * 0.6;
          const sp = 2.3 + Math.random() * 1.2;
          spawnParticle({
            x: u.x * TILE + TILE / 2,
            y: u.y * TILE + TILE / 2,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            col: '#9be8ff',
            size: 1.8 + Math.random() * 1.2,
            life: 12 + Math.random() * 10,
            alpha: 0.9,
            noGravity: true,
          });
        }
        // Nachteil: aggressive Brandbekämpfung => Totalschaden
        if (target._ffTime > 4200 * sizeMult || target.fireIntensity <= 0.02) {
          if (isKidsDifficulty()) {
            target.status = 'broken';
            target.hp = Math.max(35, target.hp || 35);
            target.repairProgress = 0.35;
          } else {
            target.status = 'destroyed';
            target.hp = 0;
          }
          delete target.fireIntensity;
          delete target._fireAge;
          delete target._sprinkChecked;
          delete target._supp;
          delete target._preFireRepair;
          delete target._ffTime;
          spawnBurst(cx, cy, '#9be8ff', 14);
          notify(
            isKidsDifficulty()
              ? `🚒 ${bldRefText(target)} gelöscht — im Kids-Modus nur Ausfall (kein Totalschaden).`
              : `🚒 ${bldRefText(target)} gelöscht, aber Totalschaden — Abriss nötig`,
            'bad',
          );
          if (!isKidsDifficulty() && target.contractId) {
            terminateContract(target.contractId, { reason: 'failure' });
          }
          u.targetId = null;
        }
      } else {
        u.state = 'seek';
      }
    } else {
      if (Math.abs(dx) > Math.abs(dy)) u.x += Math.sign(dx) * speed;
      else u.y += Math.sign(dy) * speed;
    }
    u.frame = (u.frame + 0.08) % 1;
  }

  if (!hasFires) {
    const allHome = g.fireCrew.every((u) => Math.abs(u.x) <= 0.2 && Math.abs(u.y) <= 0.2);
    if (allHome || g.fireCrewNoFireMs > 15000) {
      g.fireCrew = [];
      g.fireBrigadeCooldown = 0; // Einsatz beendet -> beim nächsten Großbrand wieder sofort alarmierbar
      g.fireCrewNoFireMs = 0;
      g.fireCrewEndNotified = false;
    }
  }
}

let _fireParticleTimer = 0;
function updateFire(dt) {
  if (g.paused) return;
  const fireTiles = fireTileCount();
  if (g.fireBrigadeCooldown > 0) g.fireBrigadeCooldown = Math.max(0, g.fireBrigadeCooldown - dt);
  if (!g.fireCrew.length && fireTiles >= FIRE_BRIGADE_TRIGGER_TILES && g.fireBrigadeCooldown <= 0)
    dispatchFireBrigade();
  _fireParticleTimer += dt;
  const doParticles = _fireParticleTimer > 180;
  if (doParticles) _fireParticleTimer = 0;

  // Sprinkler-Aktiv-Timer herunterzählen
  for (const b of g.buildings) if (b._spkActive > 0) b._spkActive = Math.max(0, b._spkActive - dt);

  // ── PHASE 1: SUPPRESSION (Löschanlage aktiv — Feuer nimmt ab) ──
  for (const bld of g.buildings.filter((b) => b._supp)) {
    const supp = bld._supp;
    const sprinkBld = g.buildings.find((b) => b.id === supp.sprinkId);
    if (!sprinkBld || !sprinklerOperationalForFire(sprinkBld, true)) {
      delete bld._supp;
      continue;
    }

    supp.timer = Math.min(supp.total, supp.timer + dt);
    const progress = supp.timer / supp.total;
    const sd = SPRINK[supp.lv];
    const d = B[bld.type];
    const fcx = (bld.x + d.w / 2) * TILE,
      fcy = (bld.y + d.h / 2) * TILE;
    const scx = (sprinkBld.x + 0.5) * TILE,
      scy = (sprinkBld.y + 0.5) * TILE;

    // Intensität sinkt linear
    bld.fireIntensity = Math.max(0, (bld.fireIntensity ?? 0.3) * (1 - progress));

    if (doParticles) {
      // Restfeuer noch sichtbar (nimmt ab)
      if (bld.fireIntensity > 0.04) {
        const n = Math.ceil(bld.fireIntensity * 3);
        for (let i = 0; i < n; i++) {
          spawnParticle({
            x: fcx + (Math.random() - 0.5) * d.w * TILE * 0.5,
            y: fcy + (Math.random() - 0.5) * d.h * TILE * 0.35,
            vx: (Math.random() - 0.5) * 0.7,
            vy: -(1 + Math.random() * 1.4),
            col: Math.random() < 0.5 ? '#ff6600' : '#ffaa00',
            size: 1 + Math.random() * 1.5,
            life: 12 + Math.random() * 10,
            alpha: 0.65,
          });
        }
      }
      // Löschstrahl vom Sprinkler
      const wCol = supp.lv === 0 ? '#4fc3f7' : supp.lv === 1 ? '#b3e5fc' : '#eceff1';
      const nStr = supp.lv === 0 ? 3 : supp.lv === 1 ? 2 : 1;
      for (let s = 0; s < nStr; s++) {
        const steps = Math.max(5, Math.ceil(Math.hypot(fcx - scx, fcy - scy) / 10));
        for (let i = 0; i < steps; i++) {
          const t = i / steps,
            w = (Math.random() - 0.5) * (supp.lv === 0 ? 11 : 6);
          spawnParticle({
            x: scx + (fcx - scx) * t + w,
            y: scy + (fcy - scy) * t + w,
            vx: (Math.random() - 0.5) * 0.6,
            vy: (Math.random() - 0.5) * 0.6,
            col: wCol,
            size: supp.lv === 0 ? 2 + Math.random() * 2 : 1.5 + Math.random() * 1.5,
            life: 22 + Math.random() * 14,
            alpha: 0.85,
            noGravity: true,
          });
        }
      }
      if (supp.lv === 0)
        for (let i = 0; i < 3; i++)
          spawnParticle({
            x: fcx + (Math.random() - 0.5) * d.w * TILE * 0.8,
            y: fcy,
            vx: (Math.random() - 0.5) * 0.4,
            vy: 0.7 + Math.random() * 0.5,
            col: '#81d4fa',
            size: 1.5 + Math.random(),
            life: 14,
            alpha: 0.7,
          });
      if (supp.lv === 2)
        for (let i = 0; i < 2; i++)
          spawnParticle({
            x: fcx + (Math.random() - 0.5) * d.w * TILE * 0.6,
            y: fcy + (Math.random() - 0.5) * d.h * TILE * 0.5,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(0.3 + Math.random() * 0.4),
            col: '#cfd8dc',
            size: 4 + Math.random() * 5,
            life: 40,
            alpha: 0.4,
            noGravity: true,
          });
    }

    // Lösch-Fortschrittsbalken (Sprinkler-Farbe)
    {
      const bw = d.w * TILE - 4,
        bh = 4,
        bx = bld.x * TILE + 2,
        by = bld.y * TILE + d.h * TILE - 7;
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = sd.col;
      ctx.fillRect(bx, by, bw * progress, bh);
    }

    if (supp.timer >= supp.total) {
      delete bld._supp;
      delete bld.fireIntensity;
      delete bld._fireAge;
      delete bld._sprinkChecked;
      const preRepair = bld._preFireRepair;
      delete bld._preFireRepair;
      spawnBurst(fcx, fcy, sd.col, 18);
      if (supp.lv === 0) {
        // Wasser: schwerster Schaden — nimmt das Schlechtere von Vorschaden und neuem Schaden
        bld.status = 'broken';
        bld.repairProgress = Math.min(0.05, preRepair ?? 1);
        if (bld.hp != null) bld.hp = Math.max(10, bld.hp - 30);
        notify(`💧 ${bldRefText(bld)} gelöscht — Wasserschaden, lange Reparatur nötig!`, '');
        sfxEventGood();
        autoDispatch(bld);
      } else if (supp.lv === 1) {
        // Nebel: kurze Downtime — aber Vorschaden bleibt wenn schlimmer
        bld.status = 'broken';
        bld.repairProgress = Math.min(0.65, preRepair ?? 1);
        notify(`🌫 ${bldRefText(bld)} gelöscht — kurze Downtime.`, 'good');
        sfxEventGood();
        autoDispatch(bld);
      } else {
        // Inert-Löschgas: geringster, aber nicht null Schaden.
        // Vorhandener Vorschaden bleibt maßgeblich, wenn er schlimmer ist.
        const gasRepairProgress = 0.9;
        bld.status = 'broken';
        bld.repairProgress =
          preRepair == null || preRepair >= 1 ? gasRepairProgress : Math.min(gasRepairProgress, preRepair);
        if (bld.hp != null) bld.hp = Math.max(20, bld.hp - 4);
        notify(`☁ ${bldRefText(bld)} — Feuer gelöscht, geringer Folgeschaden (kurze Nachreparatur).`, 'good');
        sfxEventGood();
        autoDispatch(bld);
      }
    }
  }

  // ── PHASE 2+3: BRENNENDE GEBÄUDE (Onset → Vollbrand) ──
  const ONSET = 2500; // ms sichtbares Feuer, bevor Sprinkler reagiert
  const burning = g.buildings.filter((b) => b.status === 'fire' && !b._supp);
  if (isKidsDifficulty() && burning.length && !g.fireCrew.length) {
    g.fireBrigadeCooldown = 0;
    dispatchFireBrigade();
  }

  // Externer Großbrand-Einsatz parallel zur regulären Logik
  updateFireBrigade(dt);

  for (const bld of burning) {
    if (bld.status !== 'fire') continue;
    const d = B[bld.type];
    // Initialisieren
    if (bld._fireAge == null) {
      bld._fireAge = 0;
      bld.fireIntensity = 0.08;
      bld.hp = bld.hp ?? 100;
      bld._preFireRepair = bld.repairProgress;
    } // Reparatur-Stand vor Feuer merken
    bld._fireAge += dt;
    const onset = bld._fireAge < ONSET;

    if (onset) {
      // ONSET: Feuer sichtbar, baut sich auf — kein HP-Schaden, kein Spread
      bld.fireIntensity = Math.min(0.45, bld.fireIntensity + dt / 12000);
    } else {
      // ONSET vorbei: jeden Tick freien Sprinkler suchen (auch wenn vorher besetzt war)
      const spk = sprinklerForBld(bld);
      if (spk) {
        activateSprinkler(spk, bld);
        continue;
      }

      bld.fireIntensity = Math.min(1, bld.fireIntensity + dt / 35000);

      // Gibt es einen funktionsfähigen (aber gerade besetzten) Sprinkler in Reichweite?
      // → reduzierter HP-Schaden: Anlage wird gleich frei und löscht
      const busySpkNearby = g.buildings.some((b) => {
        if (!sprinklerOperationalForFire(b, true)) return false; // defekt/ungültig → hilft nicht
        if (!sprinklerCanCoverTarget(b, bld)) return false;
        if (!g.buildings.some((o) => o._supp && o._supp.sprinkId === b.id)) return false; // nicht besetzt
        const r = sprinkData(b).radius;
        const sx = b.x + 0.5,
          sy = b.y + 0.5;
        const dx = Math.max(0, bld.x - sx, sx - (bld.x + d.w));
        const dy = Math.max(0, bld.y - sy, sy - (bld.y + d.h));
        return Math.max(dx, dy) <= r;
      });
      // HP-Rate: Vollbrand ohne Sprinkler, stark reduziert wenn Sprinkler bald frei
      bld.hp -= bld.fireIntensity * dt * (busySpkNearby ? 0.0004 : 0.0018);
    }

    // Feuer-Partikel (immer, skaliert mit Intensität)
    if (doParticles) {
      const cx = (bld.x + d.w / 2) * TILE,
        cy = (bld.y + d.h / 2) * TILE;
      const n = 1 + Math.ceil(bld.fireIntensity * 4);
      for (let i = 0; i < n; i++) {
        spawnParticle({
          x: cx + (Math.random() - 0.5) * d.w * TILE * 0.65,
          y: cy + (Math.random() - 0.5) * d.h * TILE * 0.4,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -(1.8 + Math.random() * 2.2),
          col: Math.random() < 0.55 ? '#ff6600' : '#ffaa00',
          size: 1.5 + Math.random() * 2,
          life: 18 + Math.random() * 18,
          alpha: 0.95,
        });
      }
      for (let i = 0; i < Math.ceil(bld.fireIntensity * 3); i++) {
        spawnParticle({
          x: cx + (Math.random() - 0.5) * d.w * TILE * 0.5,
          y: cy - d.h * TILE * 0.5,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(0.8 + Math.random() * 0.8),
          col: '#555',
          size: 3 + Math.random() * 4,
          life: 50 + Math.random() * 35,
          alpha: 0.45,
          noGravity: true,
        });
      }
    }

    // Zerstörung
    if (!onset && bld.hp <= 0) {
      if (isKidsDifficulty()) {
        bld.hp = Math.max(30, bld.hp || 30);
        bld.status = 'broken';
        bld.repairProgress = 0.4;
      } else {
        bld.hp = 0;
        bld.status = 'destroyed';
      }
      bld.fireIntensity = 0;
      delete bld._fireAge;
      delete bld._sprinkChecked;
      delete bld._preFireRepair;
      if (!isKidsDifficulty() && bld.contractId) {
        // Vertragsweit kündigen (nicht nur das zerstörte Rack): alle zugehörigen Flächen freigeben.
        terminateContract(bld.contractId, { reason: 'failure' });
      }
      const cx = (bld.x + d.w / 2) * TILE,
        cy = (bld.y + d.h / 2) * TILE;
      spawnBurst(cx, cy, '#888', 24);
      if (isKidsDifficulty()) {
        showBanner('🧯 FEUER EINGEDÄMMT', '#58a6ff', 90);
        notify(`🧯 ${bldRefText(bld)} ist ausgefallen, aber bleibt erhalten (Kids-Modus).`, '');
      } else {
        showBanner('🚧 VERNICHTET!', '#888', 120);
        notify(`🚧 ${bldRefText(bld)} durch Feuer vernichtet — Abriss nötig!`, 'bad');
      }
      sfxWarning();
    }
  }

  // Feuer-Ausbreitung (ab 50% Intensität, nur nach Onset)
  // Kids-Modus: kein Überspringen auf andere Gebäude.
  if (!isKidsDifficulty()) {
    const spreadSources = g.buildings.filter((b) => b.status === 'fire');
    for (const src of spreadSources) {
      if (src.status !== 'fire') continue;
      if (!src.fireIntensity || src.fireIntensity < 0.5) continue;
      if ((src._fireAge ?? 0) < ONSET) continue;
      // Während aktiver Löschung: seltene Flare-ups erlaubt, sonst kein Spread-Tick.
      if (src._supp) {
        if (src.fireIntensity < 0.75) continue;
        if (Math.random() > FIRE_SUPP_SPREAD_TICK_CHANCE) continue;
      }
      // Aktive NOC-Bekämpfung auf der Quelle dämpft Übersprung deutlich.
      const nocResponseActive = hasActiveNocFireResponse(src);
      if (nocResponseActive) {
        if (src.fireIntensity < 0.9) continue;
        if (Math.random() < 0.7) continue;
      }
      // Feuerwehr vor Ort reduziert Ausbreitung signifikant.
      if (g.fireCrew.length && Math.random() < 0.45) continue;
      const sd = B[src.type],
        scx = src.x + sd.w / 2,
        scy = src.y + sd.h / 2;
      for (const tgt of g.buildings) {
        if (tgt === src || tgt.status === 'fire' || tgt.status === 'destroyed') continue;
        if (tgt.type === 'noc' || tgt.type === 'sprinkler') continue;
        const td = B[tgt.type],
          tcx = tgt.x + td.w / 2,
          tcy = tgt.y + td.h / 2;
        const distX = Math.max(0, Math.abs(scx - tcx) - (sd.w + td.w) / 2);
        const distY = Math.max(0, Math.abs(scy - tcy) - (sd.h + td.h) / 2);
        const dist = Math.max(distX, distY);
        if (dist > 3) continue;
        // Nur echte Brandabschnitte (mit Brandwaenden) blockieren Feuer.
        // Bauinseln ohne Brandwand gelten als gleicher Raum -> Feuer kann ueberspringen.
        const enforceComp = !!(src._fireIsReal || tgt._fireIsReal);
        if (
          enforceComp &&
          (src._fireComp == null || tgt._fireComp == null || src._fireComp !== tgt._fireComp)
        )
          continue;
        let spreadMult = g.fireCrew.length ? 0.28 : 1;
        if (src._supp) spreadMult *= FIRE_SUPP_SPREAD_MULT;
        if (nocResponseActive) spreadMult *= 0.22;
        if (Math.random() < (src.fireIntensity * 0.000045 * dt * spreadMult) / Math.max(1, dist * 1.8 + 1)) {
          tgt.status = 'fire';
          tgt._fireAge = null;
          tgt.fireIntensity = null;
          tgt.hp = tgt.hp ?? 100;
          const px = (tgt.x + td.w / 2) * TILE,
            py = (tgt.y + td.h / 2) * TILE;
          spawnBurst(px, py, '#ff4400', 12);
          notify(`🔥 Feuer springt auf ${bldRefText(tgt)} über!`, 'bad');
          sfxWarning();
          autoDispatch(tgt);
        }
      }
    }
  }
}

// SLA-Timer pro Tick dekrementieren (wird in tick() aufgerufen)
function updateSLATimers() {
  const canceled = new Set();
  const slaBase = difficultyCfg().slaBase;
  for (const bld of g.buildings) {
    if (!bld.contractId) continue; // nur bei aktiven Verträgen
    if (canceled.has(bld.contractId)) continue;
    const badStatus = !!(bld.status && bld.status !== 'ok');
    const noPower = !isPowered(bld);
    const noCool = !isCooled(bld);
    const breached = badStatus || noPower || noCool;
    if (!breached) {
      // Service wieder stabil: SLA-Druck langsam abbauen
      if (bld.slaTimer != null) {
        bld.slaTimer = Math.min(slaBase, bld.slaTimer + 1);
        if (bld.slaTimer >= slaBase) {
          delete bld.slaTimer;
          delete bld._slaWarned;
        }
      }
      continue;
    }

    if (!bld._slaWarned) {
      const why = badStatus
        ? 'Ausfall'
        : noPower && noCool
          ? 'Strom und Kühlung fehlen'
          : noPower
            ? 'Strom fehlt'
            : 'Kühlung fehlt';
      notify(`⏱ SLA startet: ${bldRefText(bld)} (${why})`, 'bad');
      bld._slaWarned = true;
      // Narrative Kundenmeldung beim ersten Ausfall des Vertrags
      const oc = g.contracts.find((x) => x.id === bld.contractId);
      if (oc && !oc._incOutage) {
        oc._incOutage = true;
        addIncident(oc.name, 'outage');
      }
    }

    // SLA-Druck je Ursache:
    // Ohne Strom geht faktisch nichts -> deutlich härter als reine Kühlung.
    const decay = badStatus ? 2 : noPower && noCool ? 4 : noPower ? 3 : 1;
    bld.slaTimer = (bld.slaTimer ?? slaBase) - decay;
    if (bld.slaTimer <= 0) {
      if (isBeginnerDifficulty()) {
        bld.slaTimer = 1;
        notify(`🛟 Einsteiger-Schutz: ${bldRefText(bld)} bleibt aktiv, bitte Service stabilisieren.`, '');
        continue;
      }
      // Vertrag kündigt sich
      const c = g.contracts.find((x) => x.id === bld.contractId);
      if (c) {
        notify(`❌ ${c.name} kündigt wegen SLA-Verletzung (${bldRefText(bld)})!`, 'bad');
        sfxEventBad();
        showBanner(`${c.name} kündigt!`, '#f85149', 120);
        terminateContract(c.id, {
          penalty: Math.round((c.perMonth || 5000) * (c.slaPenaltyMult || 1.7)),
          reason: 'failure',
        });
        canceled.add(c.id);
      }
    }
  }
}

function drawSecurityGuard(tc) {
  const rx = tc._rx ?? tc.x,
    ry = tc._ry ?? tc.y;
  const px = rx * TILE + TILE / 2,
    py = ry * TILE + TILE - 3;
  const bob = tc.state === 'walk' ? Math.sin(tc.frame * Math.PI * 2) * 2 : 0;
  const t = performance.now();
  ctx.save();
  // Schatten
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + 1, 4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Beine — dunkle Hose
  const leg = tc.state === 'walk' ? Math.sin(tc.frame * Math.PI * 2) * 3 : 0;
  ctx.fillStyle = '#101828';
  ctx.fillRect(px - 3, py - 6 + bob, 2, 6 + leg * 0.5);
  ctx.fillRect(px + 1, py - 6 + bob, 2, 6 - leg * 0.5);
  // Stiefel
  ctx.fillStyle = '#080e18';
  ctx.fillRect(px - 4, py + bob, 3, 2);
  ctx.fillRect(px + 1, py + bob, 3, 2);
  // Körper — dunkle Uniform
  ctx.fillStyle = '#0e1e34';
  ctx.fillRect(px - 4, py - 13 + bob, 8, 7);
  // Schulterstreifen
  ctx.fillStyle = 'rgba(180,180,220,.5)';
  ctx.fillRect(px - 4, py - 13 + bob, 8, 1.5);
  // Polizei-Badge (golden)
  ctx.fillStyle = '#c8a800';
  ctx.beginPath();
  ctx.arc(px, py - 10 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a88000';
  ctx.beginPath();
  ctx.arc(px, py - 10 + bob, 1, 0, Math.PI * 2);
  ctx.fill();
  // Arme
  const arm = tc.state === 'walk' ? Math.sin(tc.frame * Math.PI * 2 + Math.PI) * 2 : 0;
  ctx.fillStyle = '#0e1e34';
  ctx.fillRect(px - 6, py - 13 + bob + arm, 2, 5);
  ctx.fillRect(px + 4, py - 13 + bob - arm, 2, 5);
  // Cap
  ctx.fillStyle = '#080e18';
  ctx.fillRect(px - 5, py - 17 + bob, 10, 3); // Schirm
  ctx.fillRect(px - 3, py - 20 + bob, 6, 3); // Kopfteil
  // Gesicht
  ctx.fillStyle = '#c8906a';
  ctx.fillRect(px - 3, py - 18 + bob, 6, 4);
  ctx.fillStyle = '#222'; // Augen (streng)
  ctx.fillRect(px - 2, py - 17 + bob, 2, 1);
  ctx.fillRect(px + 1, py - 17 + bob, 2, 1);
  // Walkie-Talkie
  if (tc.state !== 'walk') {
    const wr = Math.sin(t / 400) * 1.2;
    ctx.fillStyle = '#1a2a3a';
    ctx.fillRect(px + 5, py - 14 + bob + wr, 3, 7);
    ctx.strokeStyle = '#3a4a5a';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(px + 6.5, py - 14 + bob + wr);
    ctx.lineTo(px + 6.5, py - 18 + bob + wr);
    ctx.stroke();
    // Walkie-LED
    ctx.fillStyle = Math.sin(t / 600) > 0 ? '#00ff80' : '#006030';
    ctx.fillRect(px + 5, py - 14 + bob + wr, 2, 1);
  }
  // Wenn "work": Rundum-Scan-Geste
  if (tc.state === 'work') {
    const scan = (t / 800) % 1;
    ctx.strokeStyle = `rgba(100,180,255,${0.3 - scan * 0.3})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py - 10 + bob, scan * 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  // NOC-Badge auf Schulter
  const nocColS = nocColorForTech(tc);
  if (nocColS) {
    ctx.fillStyle = nocColS;
    ctx.beginPath();
    ctx.arc(px + 4, py - 18 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOneTech(tc) {
  if (tc.type === 'security') {
    drawSecurityGuard(tc);
    return;
  }
  if (!tc.look) tc.look = createTechLook(tc.type);
  const look = tc.look;
  const skin = look.skin || '#c8906a';
  const hair = look.hair || '#2a1a0a';

  const rx = tc._rx ?? tc.x,
    ry = tc._ry ?? tc.y;
  const px = rx * TILE + TILE / 2;
  const py = ry * TILE + TILE - 3;
  const hasMoveTarget = tc.tx != null && tc.ty != null;
  const movingToTarget =
    hasMoveTarget && (Math.abs((tc.tx ?? tc.x) - tc.x) > 0.15 || Math.abs((tc.ty ?? tc.y) - tc.y) > 0.15);
  // Wichtig: Bei Reparatur-Aufträgen bewegen sich Techs oft im State "repair".
  // Für die Optik soll das trotzdem als Laufanimation gelten (kein "Schweben").
  const isWalkingAnim = tc.state === 'walk' || (tc.state === 'repair' && movingToTarget);
  const bob = isWalkingAnim ? Math.sin(tc.frame * Math.PI * 2) * 2 : 0;
  const t = performance.now();

  ctx.save();
  // Schatten
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + 1, 4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tc.type === 'field') {
    const outfit = look.outfit || TECH_FIELD_OUTFITS[0];
    // ── Feldtechniker (Helm + Weste) ──
    const legSwing = isWalkingAnim ? Math.sin(tc.frame * Math.PI * 2) * 3 : 0;
    // Beine
    ctx.fillStyle = outfit.pants;
    ctx.fillRect(px - 3, py - 6 + bob, 2, 6 + legSwing * 0.5);
    ctx.fillRect(px + 1, py - 6 + bob, 2, 6 - legSwing * 0.5);
    // Stiefel
    ctx.fillStyle = outfit.boots;
    ctx.fillRect(px - 4, py + bob, 3, 2);
    ctx.fillRect(px + 1, py + bob, 3, 2);
    // Körper — Sicherheitsweste orange
    ctx.fillStyle = outfit.vest;
    ctx.fillRect(px - 4, py - 13 + bob, 8, 7);
    // Warnstreifen
    ctx.fillStyle = outfit.stripe;
    ctx.fillRect(px - 4, py - 10 + bob, 8, 2);
    // Arme
    const armSwing = isWalkingAnim ? Math.sin(tc.frame * Math.PI * 2 + Math.PI) * 2 : 0;
    ctx.fillStyle = outfit.pants;
    ctx.fillRect(px - 6, py - 13 + bob + armSwing, 2, 5);
    ctx.fillRect(px + 4, py - 13 + bob - armSwing, 2, 5);
    // Helm
    ctx.fillStyle = outfit.helmet;
    ctx.beginPath();
    ctx.arc(px, py - 15 + bob, 4.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = outfit.helmetShade;
    ctx.fillRect(px - 4.5, py - 15 + bob, 9, 2);
    if (look.visor) {
      ctx.fillStyle = 'rgba(180,230,255,.45)';
      ctx.fillRect(px - 3, py - 15 + bob, 6, 2);
    }
    // Gesicht
    ctx.fillStyle = skin;
    ctx.fillRect(px - 3, py - 16 + bob, 6, 4);
    // Augen
    ctx.fillStyle = '#222';
    ctx.fillRect(px - 2, py - 15 + bob, 1, 1);
    ctx.fillRect(px + 1, py - 15 + bob, 1, 1);
    // Werkzeug bei 'work': Walkie-Talkie / Tablet hoch
    if (tc.state === 'work') {
      const wr = Math.sin(t / 180) * 1.5;
      ctx.fillStyle = '#1a2a3a';
      ctx.fillRect(px + 5, py - 16 + wr, 5, 7);
      ctx.fillStyle = 'rgba(0,200,255,.8)';
      ctx.fillRect(px + 6, py - 15 + wr, 3, 4);
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.font = '4px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('||', px + 7.5, py - 12 + wr);
    }
  } else {
    const outfit = look.outfit || TECH_ADMIN_OUTFITS[0];
    // ── IT-Admin (Laptop) ──
    const legSwing = isWalkingAnim ? Math.sin(tc.frame * Math.PI * 2) * 3 : 0;
    // Beine
    ctx.fillStyle = outfit.pants;
    ctx.fillRect(px - 3, py - 6 + bob, 2, 6 + legSwing * 0.5);
    ctx.fillRect(px + 1, py - 6 + bob, 2, 6 - legSwing * 0.5);
    // Schuhe
    ctx.fillStyle = outfit.shoes;
    ctx.fillRect(px - 4, py + bob, 3, 2);
    ctx.fillRect(px + 1, py + bob, 3, 2);
    // Körper — dunkles Hoodie/Jacke
    ctx.fillStyle = outfit.jacket;
    ctx.fillRect(px - 4, py - 13 + bob, 8, 7);
    // Kragen / Logo
    ctx.fillStyle = outfit.accent;
    ctx.fillRect(px - 1, py - 13 + bob, 3, 2);
    // Arme
    const armSwing = isWalkingAnim ? Math.sin(tc.frame * Math.PI * 2 + Math.PI) * 2 : 0;
    ctx.fillStyle = outfit.jacket;
    ctx.fillRect(px - 6, py - 13 + bob + armSwing, 2, 5);
    ctx.fillRect(px + 4, py - 13 + bob - armSwing, 2, 5);
    // Kopf
    ctx.fillStyle = skin;
    ctx.fillRect(px - 3, py - 18 + bob, 6, 5);
    // Haare
    ctx.fillStyle = hair;
    if (look.hairStyle === 'long') {
      ctx.fillRect(px - 3, py - 19 + bob, 6, 2);
      ctx.fillRect(px - 3, py - 17 + bob, 1, 2);
      ctx.fillRect(px + 2, py - 17 + bob, 1, 2);
    } else if (look.hairStyle === 'bun') {
      ctx.fillRect(px - 3, py - 19 + bob, 6, 2);
      ctx.beginPath();
      ctx.arc(px, py - 20.5 + bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(px - 3, py - 19 + bob, 6, 2);
    }
    // Augen
    ctx.fillStyle = '#333';
    ctx.fillRect(px - 2, py - 17 + bob, 1, 1);
    ctx.fillRect(px + 1, py - 17 + bob, 1, 1);
    // Laptop immer dabei
    const lapAng = tc.state === 'work' ? Math.sin(t / 220) * 1.5 : 0;
    // Laptop-Base
    ctx.fillStyle = '#c0c8d8';
    ctx.fillRect(px + 4, py - 12 + bob, 7, 5);
    // Screen (aufgeklappt bei work, halb bei walk)
    const screenH = tc.state === 'work' ? 5 : 2;
    ctx.fillStyle = '#1a2840';
    ctx.fillRect(px + 4, py - 12 + bob - screenH + lapAng, 7, screenH);
    if (tc.state === 'work') {
      // Leuchtender Screen
      ctx.fillStyle = 'rgba(0,160,255,.55)';
      ctx.fillRect(px + 5, py - 16 + bob + lapAng, 5, 3);
      // Tipp-Animation: kleiner Cursor-Blink
      if (Math.floor(t / 400) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.fillRect(px + 5 + Math.floor((t / 300) % 5), py - 15 + bob + lapAng, 1, 2);
      }
    }
  }
  // ── NOC-Zugehörigkeits-Badge (kleiner farbiger Punkt auf der Schulter) ──
  const nocCol = nocColorForTech(tc);
  if (nocCol) {
    ctx.fillStyle = nocCol;
    ctx.beginPath();
    ctx.arc(px + 5, py - 16 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ctx.restore();
}

// NOC-Farben für Mitarbeiter-Badges (max 4 NOCs)
const NOC_COLORS = ['#00e5ff', '#ff9100', '#e040fb', '#69f0ae'];
// Cache: nocId → Farbe; wird nach Gebäudeänderungen invalidiert
let _nocColorCache = null;
function invalidateNocColorCache() {
  _nocColorCache = null;
}
function nocColorForTech(tc) {
  if (!_nocColorCache) {
    _nocColorCache = new Map();
    const nocs = g.buildings.filter((b) => b.type === 'noc');
    nocs.forEach((n, i) => _nocColorCache.set(n.id, NOC_COLORS[i % NOC_COLORS.length]));
  }
  return _nocColorCache.get(tc.nocId) ?? null;
}

function techIntentInfo(tc) {
  const round = (v) => Math.round(v);
  const hasTarget = tc.tx != null && tc.ty != null && Number.isFinite(tc.tx) && Number.isFinite(tc.ty);
  const bldById = (id) => g.buildings.find((b) => b.id === id) || null;
  const bldShort = (id) => {
    const b = bldById(id);
    if (!b) return `#${id}`;
    return `${b.type}#${b.id}`;
  };
  if (tc._refueling) {
    return {
      tag: 'REFUEL',
      target: bldShort(tc._refueling),
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: hasTarget,
    };
  }
  if (tc._maintaining) {
    return {
      tag: 'MAINT',
      target: bldShort(tc._maintaining),
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: hasTarget,
    };
  }
  if (tc._assistTarget) {
    return {
      tag: 'ADMIN',
      target: bldShort(tc._assistTarget),
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: hasTarget,
    };
  }
  if (tc.repairTarget) {
    const rb = bldById(tc.repairTarget);
    const mode = rb && rb.status === 'fire' ? 'FIRE' : 'REPAIR';
    return {
      tag: mode,
      target: bldShort(tc.repairTarget),
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: hasTarget,
    };
  }
  if (tc.state === 'walk') {
    return {
      tag: 'WALK',
      target: 'PATROL',
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: hasTarget,
    };
  }
  if (tc.state === 'work') {
    return {
      tag: 'WORK',
      target: 'TASK',
      tx: hasTarget ? round(tc.tx) : null,
      ty: hasTarget ? round(tc.ty) : null,
      drawLine: false,
    };
  }
  return {
    tag: 'IDLE',
    target: '-',
    tx: hasTarget ? round(tc.tx) : null,
    ty: hasTarget ? round(tc.ty) : null,
    drawLine: false,
  };
}

function hexToRgba(col, alpha = 1) {
  const a = Math.max(0, Math.min(1, alpha));
  const s = String(col || '').trim();
  if (/^#([0-9a-f]{3})$/i.test(s)) {
    const h = s.slice(1);
    const r = parseInt(h[0] + h[0], 16),
      g = parseInt(h[1] + h[1], 16),
      b = parseInt(h[2] + h[2], 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  if (/^#([0-9a-f]{6})$/i.test(s)) {
    const h = s.slice(1);
    const r = parseInt(h.slice(0, 2), 16),
      g = parseInt(h.slice(2, 4), 16),
      b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  return `rgba(88,166,255,${a})`;
}

function drawTechIntentOverlay(tc) {
  const info = techIntentInfo(tc);
  const rx = tc._rx ?? tc.x,
    ry = tc._ry ?? tc.y;
  const px = rx * TILE + TILE / 2,
    py = ry * TILE + TILE - 3;
  const nocCol = nocColorForTech(tc) || '#58a6ff';
  if (info.drawLine && info.tx != null && info.ty != null) {
    const tx = (info.tx + 0.5) * TILE,
      ty = (info.ty + 0.5) * TILE;
    ctx.save();
    ctx.strokeStyle = hexToRgba(nocCol, 0.42);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py - 8);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = hexToRgba(nocCol, 0.62);
    ctx.beginPath();
    ctx.arc(tx, ty, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const nocTag = `N${tc.nocId ?? '?'}`;
  const roleTag = tc.type === 'admin' ? 'A' : 'F';
  const pos = info.tx != null && info.ty != null ? ` ${info.tx},${info.ty}` : '';
  const txt = `${nocTag}/${roleTag} ${info.tag} ${info.target}${pos}`;
  ctx.save();
  ctx.font = '10px ui-monospace,monospace';
  const tw = ctx.measureText(txt).width;
  const bw = Math.ceil(tw + 8),
    bh = 12;
  const bx = Math.round(px - bw / 2),
    by = Math.round(py - 29);
  ctx.fillStyle = 'rgba(3,8,17,.72)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = hexToRgba(nocCol, 0.75);
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  ctx.fillStyle = '#e6edf3';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, bx + 4, by + bh / 2 + 0.5);
  ctx.restore();
}

function drawTechs() {
  if (!g.tech || g.tech.length === 0) return;
  // Nach y-Position sortieren (Tiefensortierung)
  const sorted = [...g.tech].sort((a, b) => (a._ry ?? a.y) - (b._ry ?? b.y));
  for (const tc of sorted) {
    drawOneTech(tc);
    if (g.debugShowTechIntent) drawTechIntentOverlay(tc);
  }
}

function drawFireCrew() {
  if (!g.fireCrew || !g.fireCrew.length) return;
  const sorted = [...g.fireCrew].sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    // Leicht links in der Kachel platzieren und in Zielrichtung spiegeln.
    const px = u.x * TILE + TILE / 2 - 7,
      py = u.y * TILE + TILE - 3;
    const bob = Math.sin((u.frame || 0) * Math.PI * 2) * 1.5;
    const target = g.buildings.find((b) => b.id === u.targetId && b.status === 'fire');
    const tx = target ? target.x + B[target.type].w / 2 : (u.tx ?? u.x);
    if (Math.abs(tx - u.x) > 0.05) u._face = tx < u.x ? -1 : 1;
    const face = u._face || -1; // Standard: nach links
    ctx.save();
    ctx.translate(px, 0);
    ctx.scale(face, 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath();
    ctx.ellipse(0, py + 1, 4.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Beine + Stiefel
    ctx.fillStyle = '#2a303a';
    ctx.fillRect(-3, py - 6 + bob, 2, 6);
    ctx.fillRect(1, py - 6 + bob, 2, 6);
    ctx.fillStyle = '#12171f';
    ctx.fillRect(-4, py + bob, 3, 2);
    ctx.fillRect(1, py + bob, 3, 2);
    // Jacke (Feuerwehr rot)
    ctx.fillStyle = '#d52323';
    ctx.fillRect(-4, py - 13 + bob, 8, 7);
    ctx.fillStyle = 'rgba(255,230,120,.75)';
    ctx.fillRect(-4, py - 10 + bob, 8, 2);
    // Helm
    ctx.fillStyle = '#d01818';
    ctx.beginPath();
    ctx.arc(0, py - 15 + bob, 4.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#9c1010';
    ctx.fillRect(-4.5, py - 15 + bob, 9, 2);
    // Kopf
    ctx.fillStyle = '#d4956a';
    ctx.fillRect(-3, py - 18 + bob, 6, 4);
    // Wasserstrahl-Düse
    ctx.fillStyle = '#99dfff';
    ctx.fillRect(3, py - 12 + bob, 4, 2);
    // Einsatz-Badge
    ctx.fillStyle = 'rgba(255,120,80,.95)';
    ctx.beginPath();
    ctx.arc(3, py - 16 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCyberRaids() {
  if (!g.cyberRaids || !g.cyberRaids.length) return;
  for (const raid of g.cyberRaids) {
    const mmr = g.buildings.find((b) => b.id === raid.mmrId);
    if (!mmr) continue;
    const md = B.mmr;
    const mx = mmr.x * TILE,
      my = mmr.y * TILE,
      mw = md.w * TILE,
      mh = md.h * TILE;
    // Fokusrahmen um MMR
    ctx.save();
    const pulse = 0.45 + 0.55 * Math.sin(performance.now() / 140);
    ctx.strokeStyle = `rgba(239,68,68,${0.45 + 0.35 * pulse})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(mx + 1.5, my + 1.5, mw - 3, mh - 3);
    if (raid.breachFlash > 0) {
      ctx.fillStyle = 'rgba(239,68,68,0.16)';
      ctx.fillRect(mx + 2, my + 2, mw - 4, mh - 4);
    }
    // Breach-Balken
    const bw = Math.max(40, mw),
      bh = 5,
      bx = mx,
      by = Math.max(2, my - 9);
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, raid.breach / CYBER_ATTACK_BREACH_GOAL)), bh);
    const net = (raid.defenseRate || 0) - (raid.attackRate || 0);
    const topText = `Cyber ${Math.round(Math.max(0, Math.min(100, raid.breach)))}% · Cyber-NOC ${raid.nocCount || 0}`;
    const botText = net >= 0 ? 'Abwehr gewinnt' : 'Abwehr verliert';
    const hasEmergency = (raid.emergencyMs || 0) > 0;
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(0,0,0,.75)';
    ctx.fillRect(bx, Math.max(0, by - (hasEmergency ? 33 : 22)), Math.max(120, bw), hasEmergency ? 31 : 20);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(topText, bx + 3, Math.max(10, by - 12));
    ctx.fillStyle = net >= 0 ? '#22c55e' : '#f97316';
    ctx.fillText(botText, bx + 3, Math.max(20, by - 2));
    if (hasEmergency) {
      const emSec = Math.max(0, Math.ceil((raid.emergencyMs || 0) / 1000));
      ctx.fillStyle = '#7ee787';
      ctx.fillText(`Notfallteam aktiv ${emSec}s`, bx + 3, Math.max(30, by + 9));
    }
    // Hacker deutlich sichtbar: läuft zum MMR und hackt dort.
    const sx = (raid.attackerStartX ?? mmr.x - 6) * TILE + TILE / 2;
    const sy = (raid.attackerStartY ?? mmr.y - 5) * TILE + TILE / 2;
    const tx = mx + mw / 2,
      ty = my + mh / 2;
    const runT = Math.max(0, Math.min(1, raid.attackerProgress || 0));
    const hx = sx + (tx - sx) * runT,
      hy = sy + (ty - sy) * runT;

    ctx.strokeStyle = 'rgba(244,63,94,.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 6, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(hx - 5, hy - 9, 10, 12); // body
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(hx - 3, hy - 14, 6, 5); // face
    ctx.fillStyle = '#111827';
    ctx.fillRect(hx - 5, hy - 14, 10, 2); // hood
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(hx + 5, hy - 7, 6, 3); // "device"

    if (raid.attackerAtMmr) {
      const pulseHack = 0.45 + 0.55 * Math.sin(performance.now() / 90);
      ctx.strokeStyle = `rgba(168,85,247,${pulseHack})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 12 + Math.sin(performance.now() / 120) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244,63,94,.92)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('HACKT', tx, ty - 14);
    } else {
      ctx.fillStyle = 'rgba(244,63,94,.92)';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('NINJA', hx, hy - 14);
    }

    ctx.restore();
  }
}

function drawNocCyberTeams() {
  const responders = g.buildings.filter(
    (n) => n.type === 'noc' && n.status !== 'destroyed' && nocCyberLevel(n) > 0 && nocCyberIsBusy(n),
  );
  if (!responders.length) return;
  ctx.save();
  for (const n of responders) {
    const home = nocSpawn(n);
    const nx = home.x,
      ny = home.y;
    let tx = n._cyberTargetX != null ? n._cyberTargetX : home.x;
    let ty = n._cyberTargetY != null ? n._cyberTargetY : home.y;
    if (n._cyberMissionMmrId) {
      const mmr = g.buildings.find((b) => b.id === n._cyberMissionMmrId);
      if (mmr) {
        tx = mmr.x + Math.floor(B.mmr.w / 2);
        ty = mmr.y + Math.floor(B.mmr.h / 2);
      }
    }

    let ex = nx,
      ey = ny;
    let moving = false;
    if ((n._cyberDeployMs || 0) > 0) {
      const total = Math.max(1, n._cyberDeployTotalMs || n._cyberDeployMs || 1);
      const prog = 1 - Math.max(0, Math.min(1, (n._cyberDeployMs || 0) / total));
      ex = nx + (tx - nx) * prog;
      ey = ny + (ty - ny) * prog;
      moving = true;
    } else if ((n._cyberHackMs || 0) > 0) {
      // Auf dem Ziel-Tile stehen (kein seitlich "schwebender" Offset).
      ex = tx;
      ey = ty;
      const cp = 0.45 + 0.55 * Math.sin(performance.now() / 70);
      ctx.strokeStyle = `rgba(34,211,238,${cp})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx * TILE, ty * TILE, 9 + Math.sin(performance.now() / 130) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if ((n._cyberReturnMs || 0) > 0) {
      const total = Math.max(1, n._cyberReturnTotalMs || n._cyberReturnMs || 1);
      const prog = 1 - Math.max(0, Math.min(1, (n._cyberReturnMs || 0) / total));
      ex = tx + (nx - tx) * prog;
      ey = ty + (ny - ty) * prog;
      moving = true;
    }

    // Keine Routen-Hilfslinie zeichnen (wirkt visuell störend).

    // Exakt dieselbe Animation wie Field-Engineer (drawOneTech), nur blaues Outfit.
    const phase = (performance.now() / 950 + n.id * 0.17) % 1;
    drawOneTech({
      type: 'field',
      nocId: n.id,
      _rx: ex,
      _ry: ey,
      x: ex,
      y: ey,
      state: moving ? 'walk' : 'work',
      frame: phase,
      look: {
        skin: '#d4956a',
        hair: '#1c120b',
        hairStyle: 'short',
        visor: true,
        outfit: CYBER_FIELD_OUTFIT,
      },
    });
  }
  ctx.restore();
}

// ── Partikel updaten + zeichnen ──
function updateAndDrawParticles(dt) {
  ctx.save();
  const glowAllowed = !PERF_PARTICLE_BUDGET_ENABLED || g.particles.length < PERF_PARTICLE_MAX * 0.7;
  for (let i = g.particles.length - 1; i >= 0; i--) {
    const p = g.particles[i];
    p.life -= dt / 16.7; // life in frames @60fps
    if (p.life <= 0) {
      g.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx;
    p.y += p.vy;
    if (p.type === 'text' || p.type === 'money') {
      p.vy *= 0.96;
      p.vx *= 0.92;
    } else {
      if (!p.noGravity) p.vy += 0.04; // gravity for dots
      p.vx *= 0.94;
    }
    const alpha = p.life / p.maxLife;
    if (p.type === 'text') {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.col;
      ctx.font = `bold ${p.size || 10}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, p.x, p.y);
    } else {
      ctx.globalAlpha = alpha * (p.alpha || 1);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size || 2, 0, Math.PI * 2);
      ctx.fill();
      // Glow
      if (glowAllowed) {
        ctx.shadowColor = p.col;
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (p.size || 2) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function tileInRectRadius(tx, ty, rx, ry, rw, rh, rad) {
  const x0 = rx,
    y0 = ry,
    x1 = rx + rw - 1,
    y1 = ry + rh - 1;
  const dx = tx < x0 ? x0 - tx : tx > x1 ? tx - x1 : 0;
  const dy = ty < y0 ? y0 - ty : ty > y1 ? ty - y1 : 0;
  return Math.max(dx, dy) <= rad;
}
function drawNocRadiusOverlay() {
  if (g.overlay !== 'noc' && g.overlay !== 'sprink') return;
  const isNoc = g.overlay === 'noc';
  const nocs = g.buildings.filter((b) => b.type === 'noc');
  const sprinks = g.buildings.filter((b) => b.type === 'sprinkler');

  // Bodenkacheln einfärben
  for (const k of Object.keys(g.floor)) {
    const ci = k.indexOf(','),
      x = +k.slice(0, ci),
      y = +k.slice(ci + 1);
    if (isNoc) {
      const covered = nocs.some((n) => nocCoversTile(n, x, y));
      ctx.fillStyle = covered ? 'rgba(0,180,100,.25)' : 'rgba(200,30,30,.22)';
    } else {
      const covered = sprinks.some((s) => {
        const sd = sprinkData(s);
        return tileInRectRadius(x, y, s.x, s.y, 1, 1, sd.radius);
      });
      ctx.fillStyle = covered ? 'rgba(40,190,120,.24)' : 'rgba(190,60,60,.2)';
    }
    ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
  }

  if (isNoc) {
    // Rechteck-Radius der NOCs
    for (const noc of nocs) {
      const cx = (noc.x + B.noc.w / 2) * TILE,
        cy = (noc.y + B.noc.h / 2) * TILE;
      const r = B.noc.serviceRadius * TILE;
      ctx.save();
      ctx.strokeStyle = 'rgba(0,220,120,.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = 'rgba(0,180,100,.06)';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(4, 4, 292, 22);
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('NOC [N] · grün=versorgt · rot=unversorgt', 8, 10);
    return;
  }

  // Rechteck-Radius der Sprinkler (level-abhängig)
  for (const s of sprinks) {
    const cx = (s.x + 0.5) * TILE,
      cy = (s.y + 0.5) * TILE;
    const sd = sprinkData(s);
    const r = sd.radius * TILE;
    ctx.save();
    ctx.strokeStyle = sd.col + 'cc';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = sd.col + '18';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Legende Löschradius
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fillRect(4, 4, 292, 22);
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('LÖSCHRADIUS [🚿] · grün=im Radius · rot=ohne Schutz', 8, 10);
}

function drawUpsOverlay() {
  if (g.overlay !== 'ups') return;
  const cap = totalUPSBridgeKW();
  const protectedIds = upsProtectedSet();
  const totalLoad = g.buildings
    .filter((b) => B[b.type].cat === 'it' && b.contractId && b.status !== 'destroyed')
    .reduce((s, b) => s + effPowerDraw(b), 0);

  // Bodenkacheln: gelb wenn Rack geschützt, rot wenn ungeschützt (mit Vertrag)
  for (const k of Object.keys(g.floor)) {
    const ci = k.indexOf(','),
      tx = +k.slice(0, ci),
      ty = +k.slice(ci + 1);
    const bid = g.bCell[k];
    if (bid === undefined) {
      ctx.fillStyle = 'rgba(0,0,0,0)';
      continue;
    }
    const bld = g.buildings.find((b) => b.id === bid);
    if (!bld || B[bld.type].cat !== 'it') continue;
    if (bld.contractId) {
      ctx.fillStyle = protectedIds.has(bld.id) ? 'rgba(241,196,15,.22)' : 'rgba(248,81,73,.25)';
    } else {
      ctx.fillStyle = 'rgba(100,100,100,.1)';
    }
    ctx.fillRect(tx * TILE + 1, ty * TILE + 1, TILE - 2, TILE - 2);
  }

  // Gebuchte Racks ohne Schutz: roter Rahmen
  for (const b of g.buildings) {
    if (B[b.type].cat !== 'it') continue;
    if (!b.contractId || b.status === 'destroyed') continue;
    if (!protectedIds.has(b.id)) {
      const bd = B[b.type];
      ctx.save();
      ctx.strokeStyle = 'rgba(248,81,73,.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x * TILE + 1, b.y * TILE + 1, bd.w * TILE - 2, bd.h * TILE - 2);
      ctx.restore();
    }
  }

  // USV-Gebäude markieren
  for (const b of g.buildings.filter((b) => B[b.type].bridgeKW && b.status !== 'destroyed')) {
    const bd = B[b.type];
    const active = isBuildingPoweredByReach(b, g.pReachGrid);
    ctx.save();
    ctx.strokeStyle = active ? 'rgba(241,196,15,.9)' : 'rgba(150,150,150,.5)';
    ctx.lineWidth = active ? 2 : 1;
    ctx.setLineDash(active ? [] : [4, 4]);
    ctx.strokeRect(b.x * TILE, b.y * TILE, bd.w * TILE, bd.h * TILE);
    ctx.fillStyle = active ? 'rgba(241,196,15,.12)' : 'rgba(100,100,100,.08)';
    ctx.fillRect(b.x * TILE, b.y * TILE, bd.w * TILE, bd.h * TILE);
    ctx.setLineDash([]);
    // kW-Label
    ctx.fillStyle = active ? '#f1c40f' : '#888';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${bd.bridgeKW} kW`, (b.x + bd.w / 2) * TILE, (b.y + bd.h / 2) * TILE);
    ctx.restore();
  }

  // Legende oben
  const pct = totalLoad > 0 ? Math.min(100, Math.round((cap / totalLoad) * 100)) : 100;
  const ok = cap >= totalLoad;
  const barW = 200,
    barH = 8;
  const lx = 4,
    ly = 4;
  ctx.fillStyle = 'rgba(0,0,0,.65)';
  ctx.fillRect(lx, ly, 420, 36);
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`USV-KAPAZITÄT [U]  ${cap} kW verfügbar · ${totalLoad} kW Last · ${pct}%`, lx + 6, ly + 4);
  ctx.fillStyle = '#333';
  ctx.fillRect(lx + 6, ly + 18, barW, barH);
  ctx.fillStyle = ok ? '#f1c40f' : '#f85149';
  ctx.fillRect(lx + 6, ly + 18, Math.round(barW * Math.min(1, cap / Math.max(1, totalLoad))), barH);
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 1;
  ctx.strokeRect(lx + 6, ly + 18, barW, barH);
  if (!ok) {
    ctx.fillStyle = '#f85149';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`⚠ ${totalLoad - cap} kW ungesichert`, lx + barW + 14, ly + 18);
  }
}

function drawLockedAreaOverlay() {
  if (g.unlockedW >= GW && g.unlockedH >= GH) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  if (g.unlockedW < GW) ctx.fillRect(g.unlockedW * TILE, 0, (GW - g.unlockedW) * TILE, GH * TILE);
  if (g.unlockedH < GH) ctx.fillRect(0, g.unlockedH * TILE, GW * TILE, (GH - g.unlockedH) * TILE);
  // Überschneidung (Ecke) zurückfärben — sie wurde doppelt gezählt
  if (g.unlockedW < GW && g.unlockedH < GH)
    ctx.fillRect(
      g.unlockedW * TILE,
      g.unlockedH * TILE,
      (GW - g.unlockedW) * TILE,
      (GH - g.unlockedH) * TILE,
    );
  // Grenze
  ctx.strokeStyle = 'rgba(255,200,0,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(g.unlockedW * TILE, 0);
  ctx.lineTo(g.unlockedW * TILE, g.unlockedH * TILE);
  ctx.lineTo(0, g.unlockedH * TILE);
  ctx.stroke();
  ctx.setLineDash([]);
  // Schloss-Hinweis
  const lx = Math.min(g.unlockedW * TILE + 8, canvas.width - 80),
    ly = 8;
  ctx.fillStyle = 'rgba(255,200,0,0.7)';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('🔒 Gesperrt', lx, ly);
  ctx.restore();
}

function drawJumpFlash() {
  const left = _jumpFlash.until - performance.now();
  if (left <= 0) return;
  const blinkOn = Math.floor(performance.now() / 120) % 2 === 0;
  if (!blinkOn) return;

  let x = _jumpFlash.x,
    y = _jumpFlash.y,
    w = 1,
    h = 1;
  if (_jumpFlash.id != null) {
    const bld = g.buildings.find((b) => b.id === _jumpFlash.id);
    if (bld) {
      const d = B[bld.type];
      x = bld.x;
      y = bld.y;
      w = d.w;
      h = d.h;
    }
  }

  const px = x * TILE,
    py = y * TILE,
    pw = w * TILE,
    ph = h * TILE;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,40,.98)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ffd400';
  ctx.shadowBlur = 12;
  ctx.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3);
  ctx.fillStyle = 'rgba(255,220,40,.14)';
  ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
  ctx.restore();
}

let _netDirty = true;
let _perfAvgMs = 16.7;
let _perfFps = 60;
let _scrollSpeedPx = 0;
let _lastScrollX = 0;
let _lastScrollY = 0;
function updateRenderQuality(rawDt) {
  const sl = canvasWrap ? canvasWrap.scrollLeft : 0;
  const st = canvasWrap ? canvasWrap.scrollTop : 0;
  const dtSec = Math.max(0.001, rawDt / 1000);
  const inst = Math.hypot(sl - _lastScrollX, st - _lastScrollY) / dtSec;
  _scrollSpeedPx = _scrollSpeedPx * 0.8 + inst * 0.2;
  _lastScrollX = sl;
  _lastScrollY = st;
}
function isLowDetailRender() {
  return g.buildings.length > 420 || _perfFps < 25;
}

/** Rohbeton / noch kein UF — kühles Blaugrau, Raster darüber gut sichtbar */
function drawTerrainBase() {
  const b = visibleTileBounds(1);
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      const k = `${x},${y}`;
      if (g.floor[k]) continue;
      const px = x * TILE,
        py = y * TILE;
      ctx.fillStyle = (x + y) % 2 === 0 ? '#0d121a' : '#101620';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = 'rgba(255,255,255,.02)';
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
    }
}

/** Doppelboden: typisches graues Fliesenfeld (HPL/Stahl), Nut für Trassen */
function drawFloor() {
  const b = visibleTileBounds(1);
  const pStress = pCap() > 0 ? pUsed() / pCap() : 0;
  const lowDetail = isLowDetailRender();
  const nowTs = performance.now();
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      const k = `${x},${y}`;
      if (!g.floor[k]) continue;
      const px = x * TILE,
        py = y * TILE;
      const toneKey = (g.floorTone && g.floorTone[k]) || 'neutral';
      const pal = FLOOR_PALETTES[toneKey] || FLOOR_PALETTES.neutral;
      const u = (x + y) % 2 === 0;
      ctx.fillStyle = u ? pal.a : pal.b;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = pal.spec;
      ctx.fillRect(px, py, TILE, 1);
      ctx.fillRect(px, py, 1, TILE);
      ctx.fillStyle = pal.shade;
      ctx.fillRect(px, py + TILE - 1, TILE, 1);
      ctx.fillRect(px + TILE - 1, py, 1, TILE);
      if (!lowDetail) {
        ctx.fillStyle = pal.dot;
        for (let dy = 6; dy <= TILE - 8; dy += 6)
          for (let dx = 6; dx <= TILE - 8; dx += 6) ctx.fillRect(px + dx, py + dy, 1.2, 1.2);
      }

      // Starter-Entrance (rein visuell): links auf Kachel 0,0.
      if (x === 0 && y === 0) {
        const ex = px + 2,
          ey = py + 6,
          ew = 9,
          eh = 20;
        ctx.fillStyle = 'rgba(28,37,48,.92)';
        ctx.fillRect(ex, ey, ew, eh);
        ctx.strokeStyle = 'rgba(210,225,240,.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(ex + 0.5, ey + 0.5, ew - 1, eh - 1);
        ctx.beginPath();
        ctx.moveTo(ex + ew / 2 + 0.5, ey + 2);
        ctx.lineTo(ex + ew / 2 + 0.5, ey + eh - 2);
        ctx.stroke();
        ctx.fillStyle = '#c4a037';
        ctx.beginPath();
        ctx.arc(ex + ew - 3, ey + eh / 2, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (g.bCell[k] !== undefined) continue;

      const hasPW = !!g.pWire[k],
        hasCW = !!g.cWire[k],
        hasBW = !!g.bWall[k],
        hasBD = !!g.bDuct[k];
      const mx = px + TILE / 2,
        my = py + TILE / 2;

      // Kühlung: als Klimaplatte/Lochblech (normal/high-airflow)
      if (hasCW) {
        const coolLive = g.cExt.has(k);
        const flowTier = !lowDetail && coolLive ? coolingAirflowTierAt(x, y) : 1;
        const bx = px + 7,
          by = py + 7,
          bw = TILE - 14,
          bh = TILE - 14;
        const baseCol = !coolLive
          ? 'rgba(35,90,145,.26)'
          : flowTier === 2
            ? 'rgba(85,200,255,.42)'
            : 'rgba(70,170,255,.32)';
        ctx.fillStyle = baseCol;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = !coolLive
          ? 'rgba(80,130,170,.62)'
          : flowTier === 2
            ? 'rgba(175,240,255,.95)'
            : 'rgba(140,220,255,.78)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        // Vent-Lamellen
        ctx.strokeStyle = !coolLive
          ? 'rgba(120,160,190,.33)'
          : flowTier === 2
            ? 'rgba(220,250,255,.6)'
            : 'rgba(190,240,255,.5)';
        ctx.lineWidth = 1;
        const step = lowDetail ? 4.5 : flowTier === 2 ? 2.5 : 3;
        for (let gy = by + 2; gy < by + bh - 1; gy += step) {
          ctx.beginPath();
          ctx.moveTo(bx + 2, gy);
          ctx.lineTo(bx + bw - 3, gy);
          ctx.stroke();
        }
        if (!lowDetail && flowTier === 2 && coolLive) {
          ctx.strokeStyle = 'rgba(170,245,255,.45)';
          ctx.setLineDash([2, 2]);
          ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
          ctx.setLineDash([]);
        }
        ctx.fillStyle = coolLive ? '#7bd7ff' : '#4f89b0';
        ctx.beginPath();
        ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Strom: als klarer farbiger Rahmen mit Zuständen aktiv/kritisch/tot
      if (hasPW) {
        const pLive = g.pExt.has(k);
        const critical = pLive && pStress >= 0.9;
        const pulse = 0.55 + 0.45 * Math.sin((nowTs + x * 37 + y * 23) / 220);
        const strokeOuter = !pLive
          ? 'rgba(160,70,40,.78)'
          : critical
            ? `rgba(255,95,45,${0.82 + 0.12 * pulse})`
            : 'rgba(245,145,20,.9)';
        const strokeInner = !pLive
          ? 'rgba(170,105,75,.38)'
          : critical
            ? `rgba(255,170,120,${0.42 + 0.18 * pulse})`
            : 'rgba(255,210,130,.55)';
        ctx.strokeStyle = strokeOuter;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = strokeInner;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        ctx.fillStyle = !pLive
          ? 'rgba(170,90,50,.7)'
          : critical
            ? `rgba(255,105,55,${0.82 + 0.12 * pulse})`
            : 'rgba(255,180,60,.88)';
        ctx.fillRect(px + TILE - 7, py + 3, 3, 3);
      }

      if (hasPW && hasCW) {
        ctx.strokeStyle = 'rgba(255,255,255,.2)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 6.5, py + 6.5, TILE - 13, TILE - 13);
      }

      if (hasBW && !hasBD) {
        // Vollflaechige 1-Tile-Brandwand mit Mauerverband.
        const bx = px + 3,
          by = py + 3,
          bw = TILE - 6,
          bh = TILE - 6;
        ctx.fillStyle = 'rgba(244,246,248,.94)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = 'rgba(170,178,188,.95)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

        const rowH = 5;
        for (let ry = by + 2, row = 0; ry < by + bh - 2; ry += rowH, row++) {
          const off = (row % 2) * 3;
          for (let rx = bx + 2 + off; rx < bx + bw - 2; rx += 6) {
            ctx.fillStyle = 'rgba(208,70,62,.92)';
            ctx.fillRect(rx, ry, 4, 3);
          }
        }
        // leichte Innenkontur, damit die Kachel als "Wandfeld" lesbar bleibt
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
      }

      if (hasBW && hasBD) {
        // Brandwand-Durchführung: Wandrahmen bleibt, Mitte bleibt frei für Trassen.
        const bx = px + 3,
          by = py + 3,
          bw = TILE - 6,
          bh = TILE - 6;
        const chW = 10,
          chH = 10;
        const cx = mx - chW / 2,
          cy = my - chH / 2;
        ctx.fillStyle = 'rgba(244,246,248,.92)';
        // Rahmen oben/unten/links/rechts
        ctx.fillRect(bx, by, bw, 4);
        ctx.fillRect(bx, by + bh - 4, bw, 4);
        ctx.fillRect(bx, by + 4, 4, bh - 8);
        ctx.fillRect(bx + bw - 4, by + 4, 4, bh - 8);
        ctx.strokeStyle = 'rgba(170,178,188,.95)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        // Durchführungsöffnung
        ctx.fillStyle = 'rgba(110,35,30,.65)';
        ctx.fillRect(cx, cy, chW, chH);
        ctx.strokeStyle = 'rgba(255,210,190,.65)';
        ctx.strokeRect(cx + 0.5, cy + 0.5, chW - 1, chH - 1);
        // Nieten
        ctx.fillStyle = 'rgba(230,236,242,.85)';
        ctx.fillRect(bx + 2, by + 2, 1.5, 1.5);
        ctx.fillRect(bx + bw - 3.5, by + 2, 1.5, 1.5);
        ctx.fillRect(bx + 2, by + bh - 3.5, 1.5, 1.5);
        ctx.fillRect(bx + bw - 3.5, by + bh - 3.5, 1.5, 1.5);
      }

      if (!hasPW && !hasCW && !hasBW) {
        ctx.fillStyle = 'rgba(255,255,255,.07)';
        ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      }
    }
}

// ─── 3D Building Graphics ──────────────────────────────────────────────────

/** Deterministic pseudo-random [0,1) from integer seed (no frame flicker). */
function seededR(n) {
  const x = Math.sin(n + 1) * 99999;
  return x - Math.floor(x);
}

/**
 * Draw a pseudo-3D box: shadow + front face + top strip + right side strip
 * + subtle highlight/shadow edges.
 */
function draw3DBox(px, py, pw, ph, front, top, side) {
  const TH = Math.max(3, Math.ceil(ph * 0.09)); // top-face height
  const SW = Math.max(2, Math.ceil(pw * 0.09)); // side-face width
  // drop shadow
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.fillRect(px + 3, py + 3, pw, ph);
  // front face
  ctx.fillStyle = front;
  ctx.fillRect(px, py + TH, pw - SW, ph - TH);
  // top strip
  ctx.fillStyle = top;
  ctx.fillRect(px, py, pw - SW, TH);
  // right side strip
  ctx.fillStyle = side;
  ctx.fillRect(px + pw - SW, py, SW, ph);
  // highlight on left+top edges
  ctx.strokeStyle = 'rgba(255,255,255,.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 0.5, py + ph - 0.5);
  ctx.lineTo(px + 0.5, py + 0.5);
  ctx.lineTo(px + pw - SW - 0.5, py + 0.5);
  ctx.stroke();
  // shadow on bottom edge
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.moveTo(px + 0.5, py + ph - 0.5);
  ctx.lineTo(px + pw - SW - 0.5, py + ph - 0.5);
  ctx.stroke();
}

/** Simple directional airflow arrow (line + triangular head). */
function drawFlowArrow(x1, y1, x2, y2, color, alpha = 0.8, width = 1.5) {
  const dx = x2 - x1,
    dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len,
    uy = dy / len;
  const head = Math.max(3, Math.min(7, len * 0.35));
  const bx = x2 - ux * head,
    by = y2 - uy * head;
  const px = -uy,
    py = ux;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx + px * 2.3, by + py * 2.3);
  ctx.lineTo(bx - px * 2.3, by - py * 2.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const _rackSpriteCache = new Map();
function getRackSprite(active) {
  const key = active ? 'a' : 'i';
  const hit = _rackSpriteCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = TILE;
  c.height = TILE;
  const cctx = c.getContext('2d');
  // Rack-Körper (statisch, ohne Blinken/zeitabhängige Effekte)
  cctx.fillStyle = '#46515c';
  cctx.fillRect(0, 0, TILE, TILE);
  cctx.fillStyle = '#5b6875';
  cctx.fillRect(0, 0, TILE, 4);
  cctx.fillStyle = '#343e48';
  cctx.fillRect(TILE - 3, 4, 3, TILE - 4);
  cctx.fillStyle = 'rgba(0,0,0,.35)';
  cctx.fillRect(TILE, 3, 2, TILE);
  cctx.fillRect(3, TILE, TILE - 3, 2);
  cctx.fillStyle = '#90a0af';
  cctx.fillRect(1, 4, 4, TILE - 6);
  cctx.fillStyle = '#3b4652';
  for (let ry = 7; ry < TILE - 4; ry += 7) cctx.fillRect(2, ry, 2, 3);
  cctx.fillStyle = '#90a0af';
  cctx.fillRect(TILE - 8, 4, 4, TILE - 6);
  cctx.fillStyle = '#3b4652';
  for (let ry = 7; ry < TILE - 4; ry += 7) cctx.fillRect(TILE - 7, ry, 2, 3);
  for (let sy = 5; sy < TILE - 4; sy += 7) {
    cctx.fillStyle = active ? '#5c6a78' : '#4a5662';
    cctx.fillRect(6, sy, TILE - 17, 6);
    cctx.fillStyle = 'rgba(255,255,255,.04)';
    cctx.fillRect(6, sy, TILE - 17, 1);
    cctx.fillStyle = active ? '#00e676' : '#061206';
    cctx.beginPath();
    cctx.arc(TILE - 11, sy + 3, 2, 0, Math.PI * 2);
    cctx.fill();
  }
  // Airflow cue: cold intake (blue) at front, warm exhaust (red) at rear.
  cctx.fillStyle = 'rgba(80,190,255,.7)';
  cctx.fillRect(7, TILE - 3, TILE - 14, 2);
  cctx.fillStyle = 'rgba(255,110,80,.62)';
  cctx.fillRect(7, 1, TILE - 14, 2);
  cctx.strokeStyle = active ? 'rgba(63,185,80,.35)' : 'rgba(190,205,220,.45)';
  cctx.lineWidth = 1;
  cctx.strokeRect(0.5, 0.5, TILE - 3.5, TILE - 0.5);
  _rackSpriteCache.set(key, c);
  return c;
}

// ── Rack (1×1 = 32×32) ──
function drawBldRack(bld, px, py, pw, ph, active, tier = 'full') {
  if (tier === 'low' || tier === 'flat' || tier === 'medium') {
    const booked = !!active;
    const xcOn = !!bld.xcEnabled;
    // Deutlichere Trennung: gebucht = kuehler/blauer, frei = waermer/grauer
    ctx.fillStyle = booked ? '#4a5666' : '#5a5853';
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = booked ? 'rgba(86,130,180,.16)' : 'rgba(214,166,84,.15)';
    ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(px, py, pw, 2);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillRect(px, py + ph - 2, pw, 2);
    ctx.fillStyle = booked ? '#93a5ba' : '#a99d8f';
    ctx.fillRect(px + 1, py + 3, 2, ph - 5);
    ctx.fillRect(px + pw - 3, py + 3, 2, ph - 5);
    const slotX = px + 4,
      slotW = pw - 8;
    for (let i = 0; i < 3; i++) {
      const sy = py + 4 + i * 8;
      ctx.fillStyle = booked ? '#637488' : '#6c675e';
      ctx.fillRect(slotX, sy, slotW, 6);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fillRect(slotX, sy, slotW, 1);
      ctx.fillStyle = booked ? '#00df7a' : '#ffbf4d';
      ctx.fillRect(px + pw - 6, sy + 2, 1.5, 1.5);
    }
    // Airflow cue: cold intake (blue) at front, warm exhaust (red) at rear.
    ctx.fillStyle = 'rgba(80,190,255,.72)';
    ctx.fillRect(px + 4, py + ph - 3, pw - 8, 2);
    ctx.fillStyle = 'rgba(255,110,80,.58)';
    ctx.fillRect(px + 4, py + 1, pw - 8, 2);
    // Status-Chips oben links: Belegung + XC
    ctx.fillStyle = booked ? '#3fb950' : '#d29922';
    ctx.fillRect(px + 2, py + 2, 4, 3);
    if (xcOn) {
      ctx.fillStyle = booked ? '#35c9ff' : '#7fdfff';
      ctx.fillRect(px + 7, py + 2, 4, 3);
    }
    ctx.strokeStyle = booked ? 'rgba(188,202,216,.64)' : 'rgba(210,196,170,.66)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    return;
  }
  const t = performance.now() / 1200;
  // Cabinet body
  ctx.fillStyle = '#46515c';
  ctx.fillRect(px, py, pw, ph);
  // 3D top cap
  ctx.fillStyle = '#5b6875';
  ctx.fillRect(px, py, pw, 4);
  // 3D right side
  ctx.fillStyle = '#343e48';
  ctx.fillRect(px + pw - 3, py + 4, 3, ph - 4);
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(px + pw, py + 3, 2, ph);
  ctx.fillRect(px + 3, py + ph, pw - 3, 2);
  // Left rail — silver uprights with square holes
  ctx.fillStyle = '#90a0af';
  ctx.fillRect(px + 1, py + 4, 4, ph - 6);
  ctx.fillStyle = '#3b4652';
  for (let ry = py + 7; ry < py + ph - 4; ry += 7) ctx.fillRect(px + 2, ry, 2, 3);
  // Right rail
  ctx.fillStyle = '#90a0af';
  ctx.fillRect(px + pw - 8, py + 4, 4, ph - 6);
  ctx.fillStyle = '#3b4652';
  for (let ry = py + 7; ry < py + ph - 4; ry += 7) ctx.fillRect(px + pw - 7, ry, 2, 3);
  // 1U server slots
  for (let i = 0, sy = py + 5; sy < py + ph - 4; sy += 7, i++) {
    ctx.fillStyle = active ? '#5c6a78' : '#4a5662';
    ctx.fillRect(px + 6, sy, pw - 17, 6);
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    ctx.fillRect(px + 6, sy, pw - 17, 1);
    // LED indicator
    const on = active && seededR(bld.id * 71 + i) < 0.78;
    const blink = on && seededR(bld.id * 13 + i) < 0.12 && Math.sin(t + i * 1.3) > 0;
    ctx.fillStyle = blink ? '#ffcc00' : on ? '#00e676' : '#061206';
    ctx.beginPath();
    ctx.arc(px + pw - 11, sy + 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle label
  if (pw >= 28) {
    ctx.fillStyle = 'rgba(220,230,240,.38)';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('RK', px + (pw - 3) / 2, py + ph - 1);
  }
  // Airflow cue: cold intake (blue) at front, warm exhaust (red) at rear.
  ctx.fillStyle = 'rgba(80,190,255,.72)';
  ctx.fillRect(px + 6, py + ph - 3, pw - 16, 2);
  ctx.fillStyle = 'rgba(255,110,80,.56)';
  ctx.fillRect(px + 6, py + 1, pw - 16, 2);
  // Outer bezel
  ctx.strokeStyle = active ? 'rgba(63,185,80,.35)' : 'rgba(190,205,220,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 3.5, ph - 0.5);
}

// ── Half-Rack (1×1 = 32×32) — lighter gray variant ──

// ── CRAC-Unit (1×2 = 32×64) ──
function drawBldCRAC(bld, px, py, pw, ph) {
  const hasPower = isCoolingUnitActiveWithPower(bld, g.pExt);
  const TH = Math.max(3, Math.ceil(ph * 0.07)),
    SW = Math.max(2, Math.ceil(pw * 0.09));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#1440a8', '#1a54cc', '#082060');
  // shimmer gradient
  const grad = ctx.createLinearGradient(px, py + TH, px + fw, py + ph);
  grad.addColorStop(0, 'rgba(120,180,255,.12)');
  grad.addColorStop(1, 'rgba(0,60,180,.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(px, py + TH, fw, fh);
  // louver slats
  for (let sy = py + TH + 3; sy < py + ph - 13; sy += 6) {
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.fillRect(px + 4, sy, fw - 8, 3);
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.fillRect(px + 4, sy + 3, fw - 8, 1);
  }
  // control panel
  ctx.fillStyle = '#0c2060';
  ctx.fillRect(px + 3, py + ph - 12, fw - 6, 9);
  const t = performance.now() / 800;
  ctx.fillStyle = hasPower ? `rgba(0,${170 + Math.round(Math.sin(t) * 40)},255,.9)` : 'rgba(130,145,170,.85)';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(hasPower ? `${17 + Math.round(Math.sin(t * 0.3))}°` : 'OFF', px + 5, py + ph - 7);
  ctx.fillStyle = hasPower ? '#00e5ff' : '#5c6f86';
  ctx.beginPath();
  ctx.arc(px + fw - 7, py + ph - 7, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

// ── Water CRAC (2×2 = 64×64) ──
function drawBldWCRAC(bld, px, py, pw, ph) {
  const hasPower = isCoolingUnitActiveWithPower(bld, g.pExt);
  const TH = Math.max(4, Math.ceil(ph * 0.08)),
    SW = Math.max(3, Math.ceil(pw * 0.08));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#185a6a', '#207880', '#0c3840');
  const t = performance.now() / 1000;
  // inlet/outlet pipes
  ctx.strokeStyle = '#30a0b8';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 8, py + TH);
  ctx.lineTo(px + 8, py + ph - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + fw - 8, py + TH);
  ctx.lineTo(px + fw - 8, py + ph - 8);
  ctx.stroke();
  ctx.lineWidth = 1;
  // pipe flanges
  ctx.fillStyle = '#50c8de';
  [0.25, 0.65].forEach((f) => {
    ctx.beginPath();
    ctx.arc(px + 8, py + TH + fh * f, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  [0.25, 0.65].forEach((f) => {
    ctx.beginPath();
    ctx.arc(px + fw - 8, py + TH + fh * f, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  // pump ring
  const cx = px + fw / 2,
    cy = py + TH + fh * 0.44;
  const pr = Math.min(fw, fh) * 0.2;
  ctx.strokeStyle = 'rgba(50,180,210,.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, pr * 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#3ab8d0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, pr, 0, Math.PI * 2);
  ctx.stroke();
  // spinning blades
  for (let a = 0; a < 3; a++) {
    const ang = (hasPower ? t * 2 : 0) + (a * Math.PI * 2) / 3;
    ctx.fillStyle = hasPower ? 'rgba(58,184,208,.85)' : 'rgba(110,130,145,.72)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * pr * 0.65, cy + Math.sin(ang) * pr * 0.65, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = hasPower ? 'rgba(255,255,255,.55)' : 'rgba(190,205,218,.58)';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(hasPower ? 'WCRAC' : 'WCRAC OFF', px + fw / 2, py + ph - 3);
}

// ── Cooling Tower (2×3 = 64×96) ──
function drawBldCTower(bld, px, py, pw, ph) {
  const hasPower = isCoolingUnitActiveWithPower(bld, g.pExt);
  const TH = Math.max(5, Math.ceil(ph * 0.06)),
    SW = Math.max(4, Math.ceil(pw * 0.07));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#58646e', '#687480', '#343c44');
  // concrete banding
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
    ctx.fillRect(px + 3, py + TH + i * (fh / 5), fw - 6, fh / 5);
  }
  // fan grille box
  const gx = px + fw * 0.15,
    gy = py + TH + 4,
    gw = fw * 0.7,
    gh = fh * 0.38;
  ctx.fillStyle = 'rgba(0,0,0,.32)';
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = 'rgba(100,120,140,.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx, gy, gw, gh);
  // spinning fan
  const gcx = gx + gw / 2,
    gcy = gy + gh / 2;
  const t = performance.now() / 550;
  ctx.strokeStyle = hasPower ? 'rgba(180,205,225,.55)' : 'rgba(120,135,150,.55)';
  ctx.lineWidth = 1.5;
  for (let a = 0; a < 6; a++) {
    const ang = (hasPower ? t : 0) + (a * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(gcx, gcy);
    ctx.lineTo(gcx + Math.cos(ang) * gw * 0.38, gcy + Math.sin(ang) * gh * 0.42);
    ctx.stroke();
  }
  ctx.fillStyle = '#445055';
  ctx.beginPath();
  ctx.arc(gcx, gcy, 3, 0, Math.PI * 2);
  ctx.fill();
  // rising vapour wisps
  const vt = performance.now() / 2000;
  if (hasPower) {
    for (let v = 0; v < 3; v++) {
      const vx = px + fw * 0.22 + v * fw * 0.27;
      const vy = py + TH - 7 - ((vt * 28 + v * 18) % 22);
      ctx.fillStyle = `rgba(220,240,255,${0.12 + 0.08 * Math.sin(vt + v)})`;
      ctx.beginPath();
      ctx.arc(vx, vy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = hasPower ? 'rgba(255,255,255,.5)' : 'rgba(185,190,200,.6)';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(hasPower ? 'KT' : 'KT OFF', px + fw / 2, py + ph - 3);
}

// ── Netzanschluss / Utility (1×2 = 32×64) ──
function drawBldUtility(bld, px, py, pw, ph) {
  const TH = Math.max(3, Math.ceil(ph * 0.07)),
    SW = Math.max(2, Math.ceil(pw * 0.09));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#3a2800', '#503a00', '#1e1400');
  // hazard stripe header
  const sW = 7;
  for (let xi = px + 3; xi < px + fw - 3; xi += sW * 2) {
    ctx.fillStyle = 'rgba(255,190,0,.48)';
    ctx.fillRect(xi, py + TH + 2, sW, 8);
  }
  // breaker panel housing
  ctx.fillStyle = '#1c1006';
  ctx.fillRect(px + 4, py + TH + 13, fw - 8, fh - 20);
  // circuit breakers
  const bW = Math.max(4, Math.round((fw - 14) / 4));
  for (let bi = 0; bi < 4; bi++) {
    ctx.fillStyle = bi === 0 ? '#cc1a00' : '#162208';
    ctx.fillRect(px + 7 + bi * (bW + 2), py + TH + 16, bW, 9);
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(px + 7 + bi * (bW + 2), py + TH + 16, bW, 9);
  }
  ctx.fillStyle = 'rgba(255,200,0,.88)';
  ctx.font = `bold ${Math.max(7, Math.round(fw * 0.26))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('TRF', px + fw / 2, py + ph - 3);
}

// ── Generator (2×2 = 64×64) ──
function drawBldGenerator(bld, px, py, pw, ph) {
  const TH = Math.max(4, Math.ceil(ph * 0.08)),
    SW = Math.max(3, Math.ceil(pw * 0.09));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#283820', '#344a28', '#141e10');
  // louver vents
  for (let vy = py + TH + 3; vy < py + ph - 18; vy += 7) {
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.fillRect(px + 6, vy, fw - 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.fillRect(px + 6, vy + 4, fw - 12, 1);
  }
  // exhaust stack
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(px + fw - 12, py + TH, 8, 16);
  ctx.strokeStyle = '#2a2a2a';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + fw - 12, py + TH, 8, 16);
  // smoke puff
  const st = performance.now() / 1800;
  const sa = 0.1 + 0.07 * Math.sin(st * 3);
  ctx.fillStyle = `rgba(160,160,160,${sa})`;
  ctx.beginPath();
  ctx.arc(px + fw - 8, py + TH - 5 + Math.sin(st) * 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // control panel
  const fuel = generatorFuel(bld);
  const ledCol = fuel <= 0 ? '#555' : fuel < 0.2 ? '#f85149' : fuel < 0.4 ? '#d29922' : '#00e676';
  ctx.fillStyle = '#101e08';
  ctx.fillRect(px + 4, py + ph - 15, fw - 8, 12);
  ctx.fillStyle = ledCol;
  ctx.beginPath();
  ctx.arc(px + fw / 2, py + ph - 9, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fuel <= 0 ? 'rgba(150,150,150,.6)' : 'rgba(190,240,150,.75)';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('NEA', px + 8, py + ph - 9);
}

// ── USV-Anlage (1×2 = 32×64) ──
function upsVisualState(bld) {
  const connected = isBuildingPoweredByReach(bld, g.pReachGrid);
  const active = activePowerKwForBuilding(bld, 'ups-bridge') > 0 && currentPowerMode() === 'ups-bridge';
  if (active) return { label: 'AKTIV', color: '#ffd24d' };
  if (connected) return { label: 'BEREIT', color: '#4dff91' };
  return { label: 'OFFLINE', color: '#ff7b72' };
}
function upsConnectionLabel(bld) {
  return isBuildingPoweredByReach(bld, g.pReachGrid) ? 'ja' : 'nein';
}
function upsBridgeLabel(bld) {
  const kw = activePowerKwForBuilding(bld, 'ups-bridge');
  if (kw > 0) return `+${kw} kW (bei Netzausfall)`;
  return upsConnectionLabel(bld) === 'ja'
    ? 'keine Bridge-Leistung im aktuellen Zustand'
    : 'keine Bridge-Leistung (kein Netzanschluss)';
}
function drawBldUPS(bld, px, py, pw, ph) {
  const TH = Math.max(3, Math.ceil(ph * 0.08)),
    SW = Math.max(2, Math.ceil(pw * 0.09));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#18183a', '#20205a', '#0c0c20');
  // battery charge bars
  const nBars = 4,
    bH = Math.max(5, Math.round((fh - 16) / nBars - 2));
  for (let bi = 0; bi < nBars; bi++) {
    const by = py + TH + 6 + bi * (bH + 3),
      bw = fw - 12;
    ctx.fillStyle = '#06061a';
    ctx.fillRect(px + 6, by, bw, bH);
    const fill = bi < 3 ? 0.96 : 0.68;
    const gr = ctx.createLinearGradient(px + 6, by, px + 6 + bw, by);
    gr.addColorStop(0, '#0088c8');
    gr.addColorStop(1, '#4dffb4');
    ctx.fillStyle = gr;
    ctx.fillRect(px + 7, by + 1, Math.round((bw - 2) * fill), bH - 2);
  }
  // status display
  const st = upsVisualState(bld);
  ctx.fillStyle = '#060820';
  ctx.fillRect(px + 3, py + ph - 13, fw - 6, 10);
  ctx.fillStyle = st.color;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(st.label, px + fw / 2, py + ph - 8);
  // UPS-Emblem (Batteriesymbol) für schnelle visuelle Erkennung
  const ex = px + fw - 15,
    ey = py + TH + 3;
  ctx.fillStyle = 'rgba(10,18,36,.88)';
  ctx.fillRect(ex, ey, 11, 7);
  ctx.strokeStyle = 'rgba(110,220,255,.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ex + 0.5, ey + 0.5, 10, 6);
  ctx.fillStyle = 'rgba(110,220,255,.85)';
  ctx.fillRect(ex + 11, ey + 2, 1, 3);
  ctx.fillStyle = 'rgba(80,210,255,.95)';
  ctx.fillRect(ex + 2, ey + 2, 7, 3);
}

// ── Meet-Me-Room (3×2 = 96×64) ──
function drawBldMMR(bld, px, py, pw, ph) {
  const TH = Math.max(4, Math.ceil(ph * 0.07)),
    SW = Math.max(3, Math.ceil(pw * 0.08));
  const fw = pw - SW,
    fh = ph - TH;
  draw3DBox(px, py, pw, ph, '#6b4f10', '#826214', '#463406');
  // patch panel rows
  const rows = 5;
  const rH = Math.max(7, Math.round((fh - 8) / rows - 2));
  const t = performance.now() / 600;
  for (let r = 0; r < rows; r++) {
    const ry = py + TH + 4 + r * (rH + 2);
    ctx.fillStyle = '#3b2d08';
    ctx.fillRect(px + 5, ry, fw - 10, rH);
    const portCt = Math.floor((fw - 12) / 8);
    for (let p = 0; p < portCt; p++) {
      const on = seededR(bld.id * 41 + r * 20 + p) < 0.5;
      const blink = on && seededR(bld.id * 7 + r + p) < 0.25 && Math.sin(t + r + p * 0.7) > 0;
      ctx.fillStyle = blink ? '#ffe072' : on ? '#ffc73a' : '#5c430c';
      ctx.beginPath();
      ctx.arc(px + 9 + p * 8, ry + rH / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Label-Schild für bessere Lesbarkeit über den Port-LEDs
  const lx = px + fw / 2,
    ly = py + ph - 3;
  ctx.fillStyle = 'rgba(18,12,2,.88)';
  ctx.fillRect(lx - 16, ly - 11, 32, 10);
  ctx.strokeStyle = 'rgba(255,214,120,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(lx - 15.5, ly - 10.5, 31, 9);
  ctx.fillStyle = 'rgba(255,232,165,.98)';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('MMR', lx, ly - 1);
  // MMR-Emblem (Peering/Interconnect): drei Knoten mit Verbindungen
  const nx = px + fw - 18,
    ny = py + TH + 5;
  ctx.strokeStyle = 'rgba(255,210,110,.78)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(nx + 2, ny + 7);
  ctx.lineTo(nx + 8, ny + 2);
  ctx.lineTo(nx + 13, ny + 7);
  ctx.lineTo(nx + 8, ny + 11);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,130,.92)';
  ctx.beginPath();
  ctx.arc(nx + 2, ny + 7, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx + 8, ny + 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx + 13, ny + 7, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx + 8, ny + 11, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

// ── Private Cage / Suite (6×4 = 192×128) — Kaltgang-Einhausung ──
function drawBldCage(bld, px, py, pw, ph, active) {
  const t = performance.now() / 1200;
  const brd = 3; // cage wall thickness
  const haH = 14; // hot aisle height
  const rkH = 32; // rack row height (leicht größer für bessere Lesbarkeit)
  const iX = px + brd,
    iW = pw - brd * 2;
  const caH = ph - brd * 2 - haH * 2 - rkH * 2; // remaining = cold aisle
  // row/aisle top-y positions
  const ha1Y = py + brd;
  const rk1Y = ha1Y + haH;
  const caY = rk1Y + rkH;
  const rk2Y = caY + caH;
  const ha2Y = rk2Y + rkH;

  // ── Base floor ── (helleres Grau für bessere Lesbarkeit)
  ctx.fillStyle = '#3f4851';
  ctx.fillRect(px, py, pw, ph);

  // ── Hot aisles ──
  const hotC1 = ctx.createLinearGradient(iX, ha1Y, iX, ha1Y + haH);
  hotC1.addColorStop(0, '#8f3a12');
  hotC1.addColorStop(1, '#4d1907');
  ctx.fillStyle = hotC1;
  ctx.fillRect(iX, ha1Y, iW, haH);
  const hotC2 = ctx.createLinearGradient(iX, ha2Y, iX, ha2Y + haH);
  hotC2.addColorStop(0, '#4d1907');
  hotC2.addColorStop(1, '#8f3a12');
  ctx.fillStyle = hotC2;
  ctx.fillRect(iX, ha2Y, iW, haH);
  // heat shimmer lines
  ctx.strokeStyle = 'rgba(255,120,32,.22)';
  ctx.lineWidth = 1;
  for (let hx = iX + 14; hx < iX + iW - 4; hx += 16) {
    for (let row = 0; row < 2; row++) {
      const baseY = row === 0 ? ha1Y + 1 : ha2Y + 1;
      ctx.beginPath();
      for (let hy = baseY; hy < baseY + haH - 1; hy += 2) {
        const wx = hx + Math.sin(hy * 0.6 + t) * 1.5;
        hy === baseY ? ctx.moveTo(wx, hy) : ctx.lineTo(wx, hy);
      }
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,150,74,.55)';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOT', iX + 3, ha1Y + haH / 2);
  ctx.fillText('HOT', iX + 3, ha2Y + haH / 2);
  // Hot airflow direction (away from racks): top aisle up, bottom aisle down.
  const hotStep = Math.max(18, Math.floor(iW / 7));
  for (let ax = iX + 16; ax < iX + iW - 8; ax += hotStep) {
    drawFlowArrow(ax, ha1Y + haH - 2, ax, ha1Y + 3, '#ff6a2b', 0.84, 1.5);
    drawFlowArrow(ax, ha2Y + 2, ax, ha2Y + haH - 3, '#ff6a2b', 0.84, 1.5);
  }

  // ── Cold aisle (Kaltgang) ──
  const coldG = ctx.createLinearGradient(iX, caY, iX, caY + caH);
  coldG.addColorStop(0, '#102840');
  coldG.addColorStop(1, '#0a1d32');
  ctx.fillStyle = coldG;
  ctx.fillRect(iX, caY, iW, caH);
  // perforated raised-floor tiles
  const tW = 15,
    tH = 9;
  for (let tx = iX + 3; tx < iX + iW - 3; tx += tW + 1) {
    for (let ty = caY + 2; ty < caY + caH - 2; ty += tH + 1) {
      ctx.fillStyle = '#1a2e44';
      ctx.fillRect(tx, ty, tW, tH);
      ctx.fillStyle = 'rgba(0,180,255,.18)';
      for (let dx = 3; dx < tW - 1; dx += 4)
        for (let dy = 2; dy < tH - 1; dy += 3) ctx.fillRect(tx + dx, ty + dy, 1, 1);
    }
  }
  // Containment panels left + right
  ctx.fillStyle = 'rgba(80,180,255,.10)';
  ctx.fillRect(iX, caY, 4, caH);
  ctx.fillRect(iX + iW - 4, caY, 4, caH);
  ctx.strokeStyle = 'rgba(80,180,255,.32)';
  ctx.lineWidth = 1;
  ctx.strokeRect(iX + 0.5, caY + 0.5, 3, caH - 1);
  ctx.strokeRect(iX + iW - 4 + 0.5, caY + 0.5, 3, caH - 1);
  // Containment ceiling (dashed lines at rack tops bordering cold aisle)
  ctx.strokeStyle = 'rgba(80,180,255,.22)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(iX + 5, rk1Y + rkH);
  ctx.lineTo(iX + iW - 5, rk1Y + rkH);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(iX + 5, rk2Y);
  ctx.lineTo(iX + iW - 5, rk2Y);
  ctx.stroke();
  ctx.setLineDash([]);
  // KALTGANG label
  const coldLabel = active ? 'rgba(60,200,255,.7)' : 'rgba(60,180,255,.35)';
  ctx.fillStyle = coldLabel;
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KALTGANG', iX + iW / 2, caY + caH / 2);
  // Cold airflow direction toward rack fronts (up + down from aisle center).
  const cyMid = caY + caH / 2;
  const coldStep = Math.max(18, Math.floor(iW / 7));
  for (let ax = iX + 16; ax < iX + iW - 8; ax += coldStep) {
    drawFlowArrow(ax, cyMid, ax, caY + 2, '#4ac8ff', 0.82, 1.6);
    drawFlowArrow(ax, cyMid, ax, caY + caH - 2, '#4ac8ff', 0.82, 1.6);
  }

  // ── Rack rows ──
  const rW = 20,
    rSp = 2; // breitere Rack-Fronten in Cage/Suite
  const nRacks = Math.floor((iW - 10) / (rW + rSp));
  const startX = iX + Math.round((iW - nRacks * (rW + rSp) + rSp) / 2);

  for (let ri = 0; ri < nRacks; ri++) {
    const rx = startX + ri * (rW + rSp);

    // Top rack row — rear at top, front (door face) at bottom toward cold aisle
    const ry1 = rk1Y;
    ctx.fillStyle = '#4e5a67';
    ctx.fillRect(rx, ry1, rW, rkH - 1);
    // Rails
    ctx.fillStyle = '#9bacbb';
    ctx.fillRect(rx, ry1, 2, rkH - 1);
    ctx.fillRect(rx + rW - 2, ry1, 2, rkH - 1);
    // 1U slots + LEDs
    for (let si = 0, sy = ry1 + 1; sy < ry1 + rkH - 6; sy += 5, si++) {
      ctx.fillStyle = '#556475';
      ctx.fillRect(rx + 2, sy, rW - 4, 4);
      const on = active && seededR(bld.id * 71 + ri * 20 + si) < 0.75;
      const blink = on && seededR(bld.id * 17 + ri + si) < 0.12 && Math.sin(t + ri + si) > 0;
      ctx.fillStyle = blink ? '#ffcc00' : on ? '#00e676' : '#041008';
      ctx.fillRect(rx + rW - 5, sy + 1, 2, 2);
    }
    // Front door bezel (bottom edge = faces cold aisle)
    ctx.fillStyle = '#6d7f91';
    ctx.fillRect(rx, ry1 + rkH - 5, rW, 5);
    ctx.fillStyle = 'rgba(80,180,255,.36)';
    ctx.fillRect(rx + 3, ry1 + rkH - 4, rW - 6, 3);
    ctx.fillStyle = 'rgba(255,95,64,.42)';
    ctx.fillRect(rx + 3, ry1 + 1, rW - 6, 2);
    ctx.strokeStyle = 'rgba(60,140,200,.2)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(rx + 0.5, ry1 + 0.5, rW - 1, rkH - 2);

    // Bottom rack row — front at top toward cold aisle, rear at bottom
    const ry2 = rk2Y;
    // Front door bezel (top edge = faces cold aisle)
    ctx.fillStyle = '#6d7f91';
    ctx.fillRect(rx, ry2, rW, 5);
    ctx.fillStyle = 'rgba(80,180,255,.36)';
    ctx.fillRect(rx + 3, ry2 + 1, rW - 6, 3);
    // Cabinet
    ctx.fillStyle = '#4e5a67';
    ctx.fillRect(rx, ry2 + 5, rW, rkH - 5);
    ctx.fillStyle = '#9bacbb';
    ctx.fillRect(rx, ry2 + 5, 2, rkH - 5);
    ctx.fillRect(rx + rW - 2, ry2 + 5, 2, rkH - 5);
    for (let si = 0, sy = ry2 + 6; sy < ry2 + rkH - 2; sy += 5, si++) {
      ctx.fillStyle = '#556475';
      ctx.fillRect(rx + 2, sy, rW - 4, 4);
      const on = active && seededR(bld.id * 83 + ri * 20 + si) < 0.75;
      const blink = on && seededR(bld.id * 19 + ri + si) < 0.12 && Math.sin(t * 1.1 + ri + si) > 0;
      ctx.fillStyle = blink ? '#ffcc00' : on ? '#00e676' : '#041008';
      ctx.fillRect(rx + rW - 5, sy + 1, 2, 2);
    }
    ctx.fillStyle = 'rgba(255,95,64,.42)';
    ctx.fillRect(rx + 3, ry2 + rkH - 2, rW - 6, 2);
    ctx.strokeStyle = 'rgba(60,140,200,.2)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(rx + 0.5, ry2 + 0.5, rW - 1, rkH - 1);
  }

  // ── Cage fence perimeter ──
  const fenceCol = active ? 'rgba(80,210,100,.65)' : 'rgba(100,170,100,.38)';
  ctx.strokeStyle = fenceCol;
  ctx.lineWidth = brd;
  ctx.strokeRect(px + brd / 2, py + brd / 2, pw - brd, ph - brd);
  // Fence diamond weave
  ctx.strokeStyle = active ? 'rgba(80,210,100,.18)' : 'rgba(100,170,100,.14)';
  ctx.lineWidth = 0.5;
  const ms = 9;
  for (let mx = px; mx < px + pw; mx += ms) {
    ctx.beginPath();
    ctx.moveTo(mx, py);
    ctx.lineTo(mx, py + brd + 1);
    ctx.stroke();
  }
  for (let mx = px; mx < px + pw; mx += ms) {
    ctx.beginPath();
    ctx.moveTo(mx, py + ph - brd - 1);
    ctx.lineTo(mx, py + ph);
    ctx.stroke();
  }
  for (let my = py; my < py + ph; my += ms) {
    ctx.beginPath();
    ctx.moveTo(px, my);
    ctx.lineTo(px + brd + 1, my);
    ctx.stroke();
  }
  for (let my = py; my < py + ph; my += ms) {
    ctx.beginPath();
    ctx.moveTo(px + pw - brd - 1, my);
    ctx.lineTo(px + pw, my);
    ctx.stroke();
  }
}

// ── Buildings (main render) ──
let _buildingsRenderList = [];
let _buildingsRenderDirty = true;
function markBuildingsRenderDirty() {
  _buildingsRenderDirty = true;
}
function getBuildingsRenderList() {
  if (!PERF_BUILDING_SORT_CACHE_ENABLED) return g.buildings;
  if (!_buildingsRenderDirty) return _buildingsRenderList;
  const order = { power: 0, cooling: 1, network: 2, it: 3 };
  _buildingsRenderList = [...g.buildings].sort(
    (a, b) => (order[B[a.type].cat] || 0) - (order[B[b.type].cat] || 0),
  );
  _buildingsRenderDirty = false;
  return _buildingsRenderList;
}
const BLD_25D_BEVEL = 5;
function bld25dTone(cat) {
  if (cat === 'power') return { side: 'rgba(181,102,22,0.54)', front: 'rgba(135,76,16,0.48)' };
  if (cat === 'cooling') return { side: 'rgba(35,118,170,0.54)', front: 'rgba(25,86,130,0.48)' };
  if (cat === 'network') return { side: 'rgba(124,96,26,0.52)', front: 'rgba(94,72,19,0.46)' };
  if (cat === 'it') return { side: 'rgba(86,98,116,0.54)', front: 'rgba(66,76,92,0.48)' };
  if (cat === 'support') return { side: 'rgba(70,86,118,0.52)', front: 'rgba(54,66,92,0.46)' };
  return { side: 'rgba(92,102,120,0.52)', front: 'rgba(70,78,92,0.46)' };
}
function drawBld25dShell(bld, px, py, pw, ph) {
  if (!g.view25d || bld.status === 'destroyed') return;
  const b = Math.max(2, Math.min(BLD_25D_BEVEL, Math.floor(Math.min(pw, ph) / 4.5)));
  if (pw < 6 || ph < 6) return;
  const tone = bld25dTone(B[bld.type].cat);
  ctx.save();
  // Inset-Bevel innerhalb der Kachelfläche: keine Überdeckung von Nachbarn.
  // 1) Ambient shading über die Fläche (unten/rechts dunkler)
  const shade = ctx.createLinearGradient(px, py, px + pw, py + ph);
  shade.addColorStop(0, 'rgba(255,255,255,0)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = shade;
  ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
  // 2) Subtiles Top-Highlight (Licht von oben)
  const topHi = ctx.createLinearGradient(px, py, px, py + Math.max(6, ph * 0.45));
  topHi.addColorStop(0, 'rgba(255,255,255,0.18)');
  topHi.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topHi;
  ctx.fillRect(px + 1, py + 1, pw - 2, Math.max(4, ph * 0.45));
  // 3) Grundkante
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(px + 1, py + ph - 2, pw - 2, 1);
  ctx.fillRect(px + pw - 2, py + 1, 1, ph - 2);
  ctx.fillStyle = tone.side;
  ctx.fillRect(px + pw - b, py + 1, b - 1, ph - 2);
  ctx.fillStyle = tone.front;
  ctx.fillRect(px + 1, py + ph - b, pw - 2, b - 1);
  // 4) Kantenkontur für klarere Tiefe
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 0.5, py + 0.5);
  ctx.lineTo(px + pw - 1.5, py + 0.5);
  ctx.moveTo(px + 0.5, py + 0.5);
  ctx.lineTo(px + 0.5, py + ph - 1.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(px + pw - 1.5, py + 1.5);
  ctx.lineTo(px + pw - 1.5, py + ph - 1.5);
  ctx.moveTo(px + 1.5, py + ph - 1.5);
  ctx.lineTo(px + pw - 1.5, py + ph - 1.5);
  ctx.stroke();
  // 5) Kleine Glanzmarke oben links
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(px + 2, py + 2, Math.max(3, Math.floor(pw * 0.18)), 1);
  ctx.restore();
}
let _rackLodTier = 'full';
function updateRackLodTier(lowDetail) {
  if (!RACK_LOD_DESIGN_ENABLED) {
    _rackLodTier = 'full';
    return;
  }
  _rackLodTier = lowDetail ? 'low' : 'full';
}
function drawBuildings() {
  const vb = visibleTileBounds(2);
  const lowDetail = isLowDetailRender();
  updateRackLodTier(lowDetail);
  const nowTs = performance.now();
  const sorted = getBuildingsRenderList();
  for (const bld of sorted) {
    const d = B[bld.type];
    if (vb) {
      const bx0 = bld.x,
        by0 = bld.y,
        bx1 = bx0 + d.w - 1,
        by1 = by0 + d.h - 1;
      if (bx1 < vb.x0 || bx0 > vb.x1 || by1 < vb.y0 || by0 > vb.y1) continue;
    }
    const px = bld.x * TILE,
      py = bld.y * TILE,
      pw = d.w * TILE,
      ph = d.h * TILE;
    const isIT = d.cat === 'it' || d.cat === 'network';
    const powered = isIT ? isPowered(bld) : true;
    const cooled = isIT ? isCooled(bld) : true;
    const active = !!bld.contractId;

    // ── Type-specific 3D render ──
    ctx.save();
    switch (bld.type) {
      case 'rack':
        if (PERF_BUILDING_SPRITE_CACHE_ENABLED && _rackLodTier === 'full') {
          ctx.drawImage(getRackSprite(active), px, py);
        } else {
          drawBldRack(bld, px, py, pw, ph, active, _rackLodTier);
        }
        break;
      case 'crac':
        drawBldCRAC(bld, px, py, pw, ph);
        break;
      case 'wcrac':
        drawBldWCRAC(bld, px, py, pw, ph);
        break;
      case 'ctower':
        drawBldCTower(bld, px, py, pw, ph);
        break;
      case 'utility':
        drawBldUtility(bld, px, py, pw, ph);
        break;
      case 'generator':
        drawBldGenerator(bld, px, py, pw, ph);
        break;
      case 'ups':
      case 'upsfly':
        drawBldUPS(bld, px, py, pw, ph);
        break;
      case 'mmr':
        drawBldMMR(bld, px, py, pw, ph);
        break;
      case 'cage':
        drawBldCage(bld, px, py, pw, ph, active);
        break;
      case 'noc':
        drawBldNOC(bld, px, py);
        break;
      case 'sales_office':
        drawBldSalesOffice(bld, px, py);
        break;
      case 'sprinkler':
        drawBldSprinkler(bld, px, py, pw, ph);
        break;
      default: {
        ctx.fillStyle = active ? lighten(d.col, 12) : d.col;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = d.brd;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.lbl, px + pw / 2, py + ph / 2);
      }
    }
    ctx.restore();
    drawBld25dShell(bld, px, py, pw, ph);

    // ── Status-Overlay: kaputt / Überhitzung / Feuer / Zerstört ──
    if (bld.status && bld.status !== 'ok') {
      const t2 = nowTs / 400;
      if (bld.status === 'destroyed') {
        // Schutt-Overlay
        ctx.fillStyle = 'rgba(30,30,30,.82)';
        ctx.fillRect(px, py, pw, ph);
        ctx.font = `bold ${Math.min(pw, ph) * 0.45}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🚧', px + pw / 2, py + ph / 2);
        ctx.fillStyle = 'rgba(120,120,120,.6)';
        for (let rx = px + 2; rx < px + pw - 4; rx += 6)
          for (let ry = py + 2; ry < py + ph - 4; ry += 6)
            if ((rx + ry) % 12 === 0) ctx.fillRect(rx, ry, 4, 4);
        ctx.fillStyle = '#ff4444';
        ctx.font = 'bold 8px monospace';
        ctx.textBaseline = 'top';
        ctx.textAlign = 'center';
        ctx.fillText('ZERSTÖRT', px + pw / 2, py + 2);
      } else {
        const pulse = 0.35 + 0.25 * Math.sin(t2);
        const col =
          bld.status === 'fire'
            ? `rgba(255,80,0,${pulse})`
            : bld.status === 'overheating'
              ? `rgba(255,160,0,${pulse})`
              : `rgba(220,30,30,${pulse})`;
        ctx.fillStyle = col;
        ctx.fillRect(px, py, pw, ph);
        const icon = bld.status === 'fire' ? '🔥' : bld.status === 'overheating' ? '♨' : '⚠';
        ctx.font = `bold ${Math.min(pw, ph) * 0.45}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, px + pw / 2, py + ph / 2);
        // SLA-Timer
        if (bld.slaTimer != null && bld.contractId) {
          ctx.fillStyle = '#ff4444';
          ctx.font = 'bold 9px monospace';
          ctx.textBaseline = 'top';
          ctx.fillText(`SLA: ${bld.slaTimer}Mo`, px + pw / 2, py + 2);
        }
        // HP-Balken bei Feuer (rot)
        if (bld.status === 'fire' && bld.hp != null) {
          const bw = pw - 4,
            bh = 4,
            bx = px + 2,
            by = py + ph - 12;
          ctx.fillStyle = 'rgba(0,0,0,.6)';
          ctx.fillRect(bx, by, bw, bh);
          const hpCol = bld.hp > 50 ? '#ff6600' : bld.hp > 25 ? '#ff2200' : '#cc0000';
          ctx.fillStyle = hpCol;
          ctx.fillRect(bx, by, bw * (bld.hp / 100), bh);
          ctx.fillStyle = '#fff';
          ctx.font = '7px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`HP ${Math.ceil(bld.hp)}`, bx + bw / 2, by + 2);
        }
        // Reparatur-Fortschrittsbalken
        if (bld.repairProgress > 0) {
          const bw = pw - 4,
            bh = 4,
            bx = px + 2,
            by = py + ph - 7;
          ctx.fillStyle = 'rgba(0,0,0,.6)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = '#00e676';
          ctx.fillRect(bx, by, bw * bld.repairProgress, bh);
        }
      }
    }

    // ── Wartungswarnung (ab 80% des typ-spezifischen Schwellenwerts) ──
    if (bld.status === 'ok' && (bld.age || 0) > 0) {
      const mc = maintConfig(bld.type),
        threshold = mc.warn * 0.8;
      if (bld.age >= threshold) {
        const t = nowTs / 1000;
        const over = Math.min(1, (bld.age - threshold) / (mc.warn * 0.4));
        const alpha = over * (0.55 + 0.35 * Math.sin(t * (bld.age >= mc.warn ? 5 : 2.5)));
        ctx.fillStyle = `rgba(255,${bld.age >= mc.warn ? 100 : 165},0,${alpha})`;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('🔧', px + pw - 2, py + 2);
      }
    }

    // ── Active contract glow border ──
    if (active && !lowDetail) {
      ctx.strokeStyle = 'rgba(63,185,80,.75)';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#3fb950';
      ctx.shadowBlur = 8;
      ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
      ctx.shadowBlur = 0;
    }
    // ── XC visual identity: bewusst dezent (kein Blinken), um nicht mit Alarmfarben zu kollidieren ──
    if ((bld.type === 'rack' || bld.type === 'cage') && bld.xcEnabled) {
      const xcC = contractById(bld.contractId);
      const xcContract = !!(xcC && xcC.requiresXC);
      const xcBooked = !!bld.contractId;
      const isRackLod = bld.type === 'rack' && _rackLodTier !== 'full';
      // Badge rechts oben
      const bw = Math.min(24, pw - 4),
        bh = 10,
        bx = px + pw - bw - 2,
        by = py + 2;
      if (isRackLod) {
        // Für medium/flat: maximal klarer Unterschied frei vs gebucht.
        ctx.fillStyle = xcBooked ? 'rgba(18,96,52,.94)' : 'rgba(96,72,18,.94)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = xcBooked ? 'rgba(120,255,170,.98)' : 'rgba(255,220,120,.98)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        ctx.fillStyle = xcBooked ? '#9dffc7' : '#ffe3a0';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(xcBooked ? 'XC●' : 'XC○', bx + bw / 2, by + bh / 2 + 0.2);
      } else {
        ctx.fillStyle = xcContract ? 'rgba(74,61,20,.92)' : 'rgba(66,60,28,.88)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = xcContract ? 'rgba(244,206,96,.95)' : 'rgba(210,186,96,.78)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        // Einheitlich gelbe Schrift + kleines Fiber-Cue statt pulsierendem Glow.
        ctx.fillStyle = xcContract ? '#ffd86a' : '#f2cc62';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(xcContract ? 'XC★' : 'XC', bx + bw / 2, by + bh / 2 + 0.2);
        // Mini-Fiber-Markierung (dezente Leitung + Lichtpunkt)
        ctx.strokeStyle = 'rgba(255,220,110,.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + 2, by + bh - 2.5);
        ctx.lineTo(bx + bw - 5, by + bh - 2.5);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,235,150,.9)';
        ctx.beginPath();
        ctx.arc(bx + bw - 3.5, by + bh - 2.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (active && g.focusContractId === bld.contractId && nowTs < g.focusContractUntil) {
      ctx.strokeStyle = 'rgba(255,220,70,.75)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);
      ctx.lineWidth = 1;
    }

    // ── UF status icons (power ⚡ / cooling ❄ / XC 🔌) ──
    if (isIT && pw >= 28) {
      // Status-Icons unten platzieren: oben bleibt die Rack-/Cage-Front besser lesbar.
      ctx.font = '8px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const iy = active && ph >= 44 ? py + ph - 16 : py + ph - 2;
      ctx.fillStyle = powered ? '#cc7700' : '#3a1500';
      ctx.fillText('⚡', px + 2, iy);
      ctx.fillStyle = cooled ? '#0066cc' : '#001530';
      ctx.fillText('❄', px + 13, iy);
    }

    // ── Active customer name overlay ──
    if (active && ph >= 44) {
      const c = contractById(bld.contractId);
      if (c) {
        const maxCh = Math.max(4, Math.floor((pw - 6) / 6));
        ctx.fillStyle = 'rgba(0,0,0,.52)';
        ctx.fillRect(px + 1, py + ph - 14, pw - 2, 13);
        ctx.fillStyle = '#3fb950';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(c.name.slice(0, maxCh), px + pw / 2, py + ph - 2);
      }
    }

    // ── SimCity-style blink: Strom fehlt (rot) / Kühlung fehlt (blau) ──
    if (isIT && (!powered || !cooled)) {
      const pulse = lowDetail ? 0.5 : 0.5 + 0.5 * Math.sin(nowTs / 280);
      if (!powered) {
        ctx.fillStyle = `rgba(248,81,73,${0.18 + 0.32 * pulse})`;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = `rgba(255,200,100,${0.35 + 0.4 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
      } else {
        ctx.fillStyle = `rgba(52,152,219,${0.15 + 0.28 * pulse})`;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = `rgba(150,220,255,${0.3 + 0.35 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
      }
    }
  }
}

// ── Overlay (erweiterte Reichweite = Trasse + Nachbar-Geräte, wie SimCity) ──
function drawOverlay() {
  const map = {
    power: [g.pExt, g.pReach, 'rgba(230,126,34,.28)', 'rgba(230,180,80,.14)'],
    cool: [g.cExt, g.cReach, 'rgba(52,152,219,.28)', 'rgba(120,190,255,.12)'],
  };
  const M = map[g.overlay];
  if (!M) return;
  const vb = visibleTileBounds(1);
  const [reach, base, hitCol, edgeCol] = M;
  const powerNoWire = new Set();
  const coolNoPlate = new Set();
  if (g.overlay === 'power') {
    for (const b of g.buildings) {
      const d = B[b.type];
      if (d.cat !== 'it' && d.cat !== 'network') continue;
      for (let dy = 0; dy < d.h; dy++)
        for (let dx = 0; dx < d.w; dx++) {
          const k = `${b.x + dx},${b.y + dy}`;
          if (g.floor[k] && !g.pWire[k]) powerNoWire.add(k);
        }
    }
  }
  if (g.overlay === 'cool') {
    for (const b of g.buildings) {
      const d = B[b.type];
      if (d.cat !== 'it' && d.cat !== 'network') continue;
      for (let dy = 0; dy < d.h; dy++)
        for (let dx = 0; dx < d.w; dx++) {
          const k = `${b.x + dx},${b.y + dy}`;
          if (g.floor[k] && !g.cWire[k]) coolNoPlate.add(k);
        }
    }
  }
  for (let y = vb.y0; y <= vb.y1; y++)
    for (let x = vb.x0; x <= vb.x1; x++) {
      const k = `${x},${y}`;
      if (!g.floor[k]) continue;
      if (reach.has(k)) {
        ctx.fillStyle = base.has(k) ? hitCol : edgeCol;
      } else {
        ctx.fillStyle = 'rgba(180,20,20,.22)';
      }
      ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
      if (coolNoPlate.has(k) || powerNoWire.has(k)) {
        const px = x * TILE,
          py = y * TILE;
        ctx.strokeStyle = 'rgba(255,240,160,.9)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(px + 8.5, py + 8.5, TILE - 17, TILE - 17);
      }
    }
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const boxW = g.overlay === 'cool' || g.overlay === 'power' ? 470 : 300;
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(4, 4, boxW, 38);
  ctx.fillStyle = '#eee';
  ctx.font = 'bold 10px monospace';
  const key = g.overlay === 'power' ? 'P' : g.overlay === 'cool' ? 'C' : 'N';
  const tit = g.overlay === 'power' ? 'STROM' : g.overlay === 'cool' ? 'KÜHLUNG' : 'NOC-RADIUS';
  const legend =
    g.overlay === 'cool'
      ? `${tit}  [${key} schließen]  ·  hell=Trasse  ·  dunkel=Nachbar-IT  ·  □=IT ohne Klimaplatte`
      : g.overlay === 'power'
        ? `${tit}  [${key} schließen]  ·  hell=Trasse  ·  dunkel=Nachbar-IT  ·  □=IT ohne Stromtrasse`
        : `${tit}  [${key} schließen]  ·  hell=Trasse  ·  dunkel=Nachbar-IT  ·  rot=tot`;
  ctx.fillText(legend, 8, 16);
  ctx.fillStyle = '#bbb';
  ctx.font = '9px monospace';
  ctx.fillText(
    g.overlay === 'cool'
      ? 'Kühlung kann via Nachbar-IT kommen; □ markiert IT-Kacheln ohne eigene Klimaplatte.'
      : g.overlay === 'power'
        ? 'Strom kann via Nachbar-IT kommen; □ markiert IT-Kacheln ohne eigene Stromtrasse.'
        : 'Erweiterte Zone wie SimCity: Nachbar-IT übernimmt Versorgung.',
    8,
    30,
  );
}

// ── Hover-Radius für NOC und Löschanlage (Rechteck) ──
function drawHoverRadius() {
  if (g.hx < 0 || g.hy < 0) return;
  const k = `${g.hx},${g.hy}`;
  const bid = g.bCell[k];
  if (bid === undefined) return;
  const bld = g.buildings.find((b) => b.id === bid);
  if (!bld) return;
  ctx.save();
  ctx.setLineDash([6, 4]);
  if (bld.type === 'noc') {
    const cx = (bld.x + B.noc.w / 2) * TILE,
      cy = (bld.y + B.noc.h / 2) * TILE;
    const r = B.noc.serviceRadius * TILE;
    ctx.strokeStyle = 'rgba(0,220,120,.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(0,180,100,.08)';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0,220,120,.9)';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      `NOC · Service ${B.noc.serviceRadius} · ${nocCyberTier(bld).name} · ${nocCyberStatusLabel(bld)}`,
      cx,
      cy - r - 2,
    );
  } else if (bld.type === 'mmr') {
    const cx = (bld.x + B.mmr.w / 2) * TILE,
      cy = (bld.y + B.mmr.h / 2) * TILE;
    const r = B.mmr.connectivityRadius * TILE;
    ctx.strokeStyle = 'rgba(180,100,255,.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(130,50,220,.07)';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(200,140,255,.9)';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`🔀 MMR · XC-Radius: ${B.mmr.connectivityRadius}`, cx, cy - r - 2);
  } else if (bld.type === 'sprinkler') {
    const sd = sprinkData(bld);
    const cx = (bld.x + 0.5) * TILE,
      cy = (bld.y + 0.5) * TILE;
    const r = sd.radius * TILE;
    ctx.strokeStyle = sd.col + 'dd';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = sd.col + '16';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = sd.col;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${sd.icon} ${sd.name} · ${(r / TILE) * 2}×${(r / TILE) * 2} Kacheln`, cx, cy - r - 2);
  } else if (bld.type === 'ups' || bld.type === 'upsfly') {
    const bd = B[bld.type];
    const cx = (bld.x + bd.w / 2) * TILE,
      cy = (bld.y + bd.h / 2) * TILE;
    const active = isBuildingPoweredByReach(bld, g.pReachGrid);
    const cap = totalUPSBridgeKW();
    const totalLoad = g.buildings
      .filter((b) => B[b.type].cat === 'it' && b.contractId && b.status !== 'destroyed')
      .reduce((s, b) => s + effPowerDraw(b), 0);
    const col = active
      ? cap >= totalLoad
        ? 'rgba(241,196,15,.9)'
        : 'rgba(248,130,60,.9)'
      : 'rgba(150,150,150,.6)';
    ctx.setLineDash([]);
    ctx.fillStyle = col;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const label = bld.type === 'upsfly' ? 'USV Schwungrad' : 'USV Batterie';
    const status = active ? `${cap} kW / ${totalLoad} kW Last` : 'kein Strom';
    const textY = Math.max(14, cy - 14);
    const boxY = textY - 12;
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(cx - 90, boxY, 180, 16);
    ctx.fillStyle = col;
    ctx.fillText(`🔋 ${label} · ${bd.bridgeKW} kW · ${status}`, cx, textY);
  }
  ctx.restore();
}

function drawPlacementRadius(tool, x, y, ok) {
  if (!B[tool]) return;
  let r = 0,
    strokeCol = '',
    fillCol = '',
    textCol = '',
    label = '';
  if (tool === 'noc') {
    r = B.noc.serviceRadius;
    strokeCol = 'rgba(0,220,120,.72)';
    fillCol = 'rgba(0,220,120,.05)';
    textCol = 'rgba(0,220,120,.95)';
    label = `NOC Radius ${r}`;
  } else if (tool === 'mmr') {
    r = B.mmr.connectivityRadius;
    strokeCol = 'rgba(180,100,255,.78)';
    fillCol = 'rgba(180,100,255,.05)';
    textCol = 'rgba(200,140,255,.95)';
    label = `MMR XC ${r}`;
  } else if (tool === 'sprinkler') {
    r = SPRINK[g.sprinkPlaceLv || 0].radius;
    const sd = SPRINK[g.sprinkPlaceLv || 0];
    const tint = sd.col || '#4fc3f7';
    strokeCol = tint + 'cc';
    fillCol = tint + '12';
    textCol = tint;
    label = `${SPRINK[g.sprinkPlaceLv || 0].icon} ${r}`;
  } else {
    return;
  }
  const d = B[tool];
  const cx = (x + d.w / 2) * TILE,
    cy = (y + d.h / 2) * TILE;
  const rr = r * TILE;
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = ok ? strokeCol : 'rgba(248,81,73,.78)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - rr, cy - rr, rr * 2, rr * 2);
  ctx.fillStyle = ok ? fillCol : 'rgba(248,81,73,.06)';
  ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  ctx.setLineDash([]);
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = ok ? textCol : '#f85149';
  ctx.fillText(label, cx, cy - rr - 2);
  ctx.restore();
}

// ── Preview ──
function drawPreview() {
  if (g.hx < 0 || g.hy < 0 || !g.tool || g.tool === '__info') return;
  const sx = g.dragOn ? g.dragSX : g.hx,
    sy = g.dragOn ? g.dragSY : g.hy;
  const ex = g.hx,
    ey = g.hy;

  if (g.tool === '__demo') {
    const k = `${g.hx},${g.hy}`;
    const bid = g.bCell[k];
    if (bid !== undefined) {
      const bld = g.buildings.find((b) => b.id === bid);
      if (bld) {
        const d = B[bld.type];
        ctx.fillStyle = 'rgba(248,81,73,.3)';
        ctx.fillRect(bld.x * TILE, bld.y * TILE, d.w * TILE, d.h * TILE);
        ctx.strokeStyle = '#f85149';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(bld.x * TILE + 1, bld.y * TILE + 1, d.w * TILE - 2, d.h * TILE - 2);
        ctx.setLineDash([]);
      }
    } else {
      ctx.fillStyle = 'rgba(248,81,73,.15)';
      ctx.fillRect(g.hx * TILE, g.hy * TILE, TILE, TILE);
    }
    // Abriss-Symbol statt neutralem Fadenkreuz
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillText('🔨', g.hx * TILE + TILE / 2, g.hy * TILE + TILE / 2);
    if (g.dragOn) {
      const x0 = Math.min(sx, ex),
        x1 = Math.max(sx, ex),
        y0 = Math.min(sy, ey),
        y1 = Math.max(sy, ey);
      ctx.fillStyle = 'rgba(248,81,73,.12)';
      ctx.fillRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
      ctx.strokeStyle = '#f85149';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(x0 * TILE + 0.5, y0 * TILE + 0.5, (x1 - x0 + 1) * TILE - 1, (y1 - y0 + 1) * TILE - 1);
      ctx.setLineDash([]);
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255,220,220,.95)';
      ctx.fillText('🔨 Abriss', x0 * TILE + 4, Math.max(2, y0 * TILE - 14));
    }
    return;
  }

  const plan = getDragPlan(g.tool, sx, sy, ex, ey);
  for (let i = 0; i < plan.length; i++) {
    const { x, y } = plan[i];
    const ok = canPlaceInPlan(g.tool, x, y);
    const bd = B[g.tool];
    const w = bd ? bd.w * TILE : TILE,
      h = bd ? bd.h * TILE : TILE;
    ctx.fillStyle = ok ? 'rgba(63,185,80,.2)' : 'rgba(248,81,73,.2)';
    ctx.fillRect(x * TILE, y * TILE, w, h);
    ctx.strokeStyle = ok ? '#3fb950' : '#f85149';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x * TILE + 0.5, y * TILE + 0.5, w - 1, h - 1);
    ctx.setLineDash([]);
    const showRad = !g.dragOn || plan.length <= 8 || i === plan.length - 1;
    if (showRad) drawPlacementRadius(g.tool, x, y, ok);
  }
  if (g.dragOn && plan.length > 1) {
    const x0 = Math.min(sx, ex),
      x1 = Math.max(sx, ex),
      y0 = Math.min(sy, ey),
      y1 = Math.max(sy, ey);
    ctx.strokeStyle = 'rgba(255,255,255,.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.strokeRect(x0 * TILE, y0 * TILE, (x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE);
    ctx.setLineDash([]);
  }
  if (g.dragOn && (TT[g.tool] || B[g.tool] || g.tool === '__xcmass') && g.hx >= 0) {
    const meta = placementPreviewMeta(g.tool, sx, sy, ex, ey);
    const bx = Math.min(sx, ex) * TILE,
      by = Math.min(sy, ey) * TILE;
    const lab = `${fm(meta.total)} · ${meta.okCount}×`;
    ctx.font = 'bold 11px monospace';
    ctx.textBaseline = 'top';
    const tw = ctx.measureText(lab).width + 12;
    const ty = Math.max(4, by - 22);
    ctx.fillStyle = 'rgba(0,0,0,.58)';
    ctx.fillRect(bx + 2, ty, tw, 18);
    ctx.fillStyle = meta.okCount === 0 ? '#8b949e' : meta.affordable ? '#3fb950' : '#f85149';
    ctx.fillText(lab, bx + 8, ty + 4);
  }
}

function drawGridLines() {
  const b = PERF_GRID_VIEW_CULL_ENABLED ? visibleTileBounds(1) : { x0: 0, y0: 0, x1: GW - 1, y1: GH - 1 };
  const xFrom = Math.max(0, b.x0),
    xTo = Math.min(GW, b.x1 + 1);
  const yFrom = Math.max(0, b.y0),
    yTo = Math.min(GH, b.y1 + 1);
  const py0 = b.y0 * TILE,
    py1 = (b.y1 + 1) * TILE;
  const px0 = b.x0 * TILE,
    px1 = (b.x1 + 1) * TILE;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(130,150,175,0.38)';
  for (let x = xFrom; x <= xTo; x++) {
    ctx.beginPath();
    ctx.moveTo(x * TILE + 0.5, py0);
    ctx.lineTo(x * TILE + 0.5, py1);
    ctx.stroke();
  }
  for (let y = yFrom; y <= yTo; y++) {
    ctx.beginPath();
    ctx.moveTo(px0, y * TILE + 0.5);
    ctx.lineTo(px1, y * TILE + 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function lighten(hex, amt) {
  const r = parseInt(hex.slice(1, 3), 16) + amt,
    gg = parseInt(hex.slice(3, 5), 16) + amt,
    b = parseInt(hex.slice(5, 7), 16) + amt;
  return `rgb(${Math.min(r, 255)},${Math.min(gg, 255)},${Math.min(b, 255)})`;
}

// ═══════════════════════════════════════════════════════
//  INPUT
// ═══════════════════════════════════════════════════════
function getTile(e) {
  const r = canvas.getBoundingClientRect();
  return {
    tx: Math.max(0, Math.min(GW - 1, Math.floor((e.clientX - r.left) / TILE))),
    ty: Math.max(0, Math.min(GH - 1, Math.floor((e.clientY - r.top) / TILE))),
  };
}

// ── Debug-Kontextmenü (Rechtsklick) ──
let _dbgTargetBid = null;
let _dbgTargetTile = null;

function openDebugMenuAt(tx, ty, clientX, clientY) {
  const isDev = allowDebugCheats();
  selectTool(null);
  _dbgTargetTile = { tx, ty };
  _dbgTargetBid = g.bCell[`${tx},${ty}`] ?? null;
  const menu = document.getElementById('dbg-menu');
  const bld = g.buildings.find((b) => b.id === _dbgTargetBid);
  const k = `${tx},${ty}`;
  const hasInfra = !!(g.floor[k] || g.pWire[k] || g.cWire[k]);
  document.getElementById('dbg-pos').textContent = bld
    ? `${B[bld.type].name} · Z:${ty} S:${tx}`
    : `Z:${ty} S:${tx}`;
  document.querySelectorAll('.dbg-dev-only').forEach((el) => {
    el.style.display = isDev ? '' : 'none';
  });
  document.getElementById('dbg-bld-section').style.display = bld || hasInfra ? '' : 'none';
  // Dynamische Aktionen je Gebäudezustand
  const acts = [];
  const activeRaid =
    g.cyberRaids && g.cyberRaids.length
      ? [...g.cyberRaids].sort((a, b) => (b.breach || 0) - (a.breach || 0))[0]
      : null;
  if (activeRaid) {
    const cost = cyberEmergencyCost(activeRaid);
    const disabled = g.money < cost;
    const irAttr = disabled
      ? ''
      : " onclick=\"buyCyberEmergency();document.getElementById('dbg-menu').style.display='none'\"";
    acts.push(
      '<div class="dbg-item' +
        (disabled ? ' disabled' : '') +
        '"' +
        irAttr +
        '>' +
        '🛡 Incident Response Team (' +
        fm(cost) +
        ')' +
        (disabled ? ' · zu teuer' : '') +
        '</div>',
    );
    acts.push(
      `<div class="dbg-item" onclick="dispatchNocCyberTeam(${activeRaid.id});document.getElementById('dbg-menu').style.display='none'">🛡 NOC-Cyberteam entsenden</div>`,
    );
  }
  if (bld) {
    // Techniker schicken
    if (bld.status && bld.status !== 'ok' && bld.status !== 'destroyed' && !hasOpsTaskOnBuilding(bld.id))
      acts.push(
        `<div class="dbg-item" onclick="dispatchRepair(${bld.id});document.getElementById('dbg-menu').style.display='none'">${bld.status === 'fire' ? '🚒 NOC-Techniker fürs Löschen senden' : '🔧 Techniker schicken'}</div>`,
      );
    if (bld.status === 'fire')
      acts.push(
        `<div class="dbg-item" onclick="dispatchManualFireBrigade(${bld.id});document.getElementById('dbg-menu').style.display='none'">🚒 Feuerwehr-Löschtrupp senden (${fm(FIRE_BRIGADE_MANUAL_COST)})</div>`,
      );
    // Wartung beauftragen
    const mc = maintConfig(bld.type);
    if (
      (bld.age || 0) >= mc.warn * 0.6 &&
      bld.status !== 'destroyed' &&
      bld.status !== 'fire' &&
      !hasOpsTaskOnBuilding(bld.id)
    )
      acts.push(
        `<div class="dbg-item" onclick="dispatchMaintenance(${bld.id});document.getElementById('dbg-menu').style.display='none'">🔧 Wartung beauftragen</div>`,
      );
    // Überstunden
    const assignedTech = g.tech.find((t) => t.repairTarget === bld.id && isOpsTech(t));
    if (assignedTech && bld.status && bld.status !== 'ok' && !assignedTech._overtime)
      acts.push(
        `<div class="dbg-item" onclick="activateOvertime(${bld.id},${Math.max(2000, Math.round(B[bld.type].cost * 0.05))});document.getElementById('dbg-menu').style.display='none'">⚡ Überstunden (${fm(Math.max(2000, B[bld.type].cost * 0.05))})</div>`,
      );
    // XC-Port
    if (B[bld.type].cat === 'it' && !bld.xcEnabled && mmrInRange(bld))
      acts.push(
        `<div class="dbg-item" onclick="xcActivate(${bld.id})">🔌 XC-Port aktivieren (${fm(xcCost(bld))})</div>`,
      );
    if (bld.xcEnabled)
      acts.push(`<div class="dbg-item" onclick="xcDeactivate(${bld.id})">🔌 XC-Port trennen</div>`);
    // Löschanlage upgraden
    if (bld.type === 'sprinkler' && sprinkLevel(bld) < 2) {
      const lv = sprinkLevel(bld),
        next = SPRINK[lv + 1];
      acts.push(
        `<div class="dbg-item" onclick="upgradeSprinkler(${bld.id});document.getElementById('dbg-menu').style.display='none'">${next.icon} Upgrade → ${next.name} (${fm(sprinkUpgradeCost(lv))})</div>`,
      );
    }
    if (bld.type === 'noc' && nocCyberUpgradeCost(bld) > 0) {
      const lv = nocCyberLevel(bld),
        next = NOC_CYBER_TIERS[lv + 1],
        cost = nocCyberUpgradeCost(bld);
      acts.push(
        `<div class="dbg-item" onclick="upgradeNocCyber(${bld.id});document.getElementById('dbg-menu').style.display='none'">🛡 Upgrade → ${next.name} (${fm(cost)})</div>`,
      );
    }
    if (bld.type === 'noc' && activeRaid && nocCyberLevel(bld) > 0) {
      acts.push(
        `<div class="dbg-item" onclick="dispatchNocCyberTeam(${activeRaid.id},${bld.id});document.getElementById('dbg-menu').style.display='none'">🛡 NOC-Cyberteam entsenden</div>`,
      );
    }
    // NEA: Tank-Debug + Auftanken-Dispatch
    if (bld.type === 'generator') {
      const cd = bld._refuelCooldownMo || 0;
      acts.push(
        `<div class="dbg-item" onclick="dispatchRefuel(${bld.id});document.getElementById('dbg-menu').style.display='none'">⛽ Techniker zum Auftanken schicken${cd > 0 ? ` (Cooldown ${cd} Mo)` : ''}</div>`,
      );
      if (isDev) {
        acts.push(
          `<div class="dbg-item" onclick="debugSetGeneratorFuel(${bld.id},10);document.getElementById('dbg-menu').style.display='none'">🧪 Tank auf 10% (Debug)</div>`,
        );
        acts.push(
          `<div class="dbg-item" onclick="debugSetGeneratorFuel(${bld.id},0);document.getElementById('dbg-menu').style.display='none'">🧪 Tank auf 0% (Debug)</div>`,
        );
      }
    }
  }
  document.getElementById('dbg-actions').innerHTML = acts.join('');
  menu.style.display = 'block';
  menu.style.left = '0px';
  const width = menu.offsetWidth;
  menu.style.left = Math.max(0, clientX + width + 8 <= window.innerWidth ? clientX + 8 : clientX - width - 8) + 'px';
  menu.style.top = Math.max(5, Math.min(clientY, window.innerHeight - menu.offsetHeight - 8)) + 'px';
}

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const { tx, ty } = getTile(e);
  openDebugMenuAt(tx, ty, e.clientX, e.clientY);
});

document.addEventListener('click', () => {
  document.getElementById('dbg-menu').style.display = 'none';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.getElementById('dbg-menu').style.display = 'none';
});

function debugIgniteBuilding(bld, opts = {}) {
  if (!bld || bld.status === 'destroyed' || bld.status === 'fire') return false;
  const d = B[bld.type];
  bld.status = 'fire';
  delete bld.fireIntensity;
  bld._fireAge = null;
  bld.hp = bld.hp ?? 100;
  if (opts.fx !== false) {
    spawnBurst((bld.x + d.w / 2) * TILE, (bld.y + d.h / 2) * TILE, '#ff4400', 18);
  }
  if (opts.autoDispatch) autoDispatch(bld);
  return true;
}

function debugTriggerBigFire(centerX, centerY) {
  const base = fireTileCount();
  let tiles = base;
  let ignited = 0;
  const targetTiles = Math.max(FIRE_BRIGADE_TRIGGER_TILES, DEBUG_BIGFIRE_MIN_TILES);
  const candidates = g.buildings
    .filter((b) => b.status !== 'destroyed' && b.status !== 'fire')
    .sort((a, b) => {
      const acx = a.x + B[a.type].w / 2,
        acy = a.y + B[a.type].h / 2;
      const bcx = b.x + B[b.type].w / 2,
        bcy = b.y + B[b.type].h / 2;
      const da = Math.hypot(acx - centerX, acy - centerY);
      const db = Math.hypot(bcx - centerX, bcy - centerY);
      return da - db;
    });
  for (const cand of candidates) {
    if (tiles >= targetTiles) break;
    if (!debugIgniteBuilding(cand, { fx: true, autoDispatch: false })) continue;
    tiles += B[cand.type].w * B[cand.type].h;
    ignited++;
  }
  if (ignited === 0) {
    notify('Kein geeignetes Gebäude für Großfeuer-Test gefunden', 'bad');
    return;
  }
  showBanner('🔥🔥 GROSSFEUER (DEBUG)', '#ff3b30', 120);
  notify(`🔥🔥 Großfeuer-Test: ${ignited} Gebäude entzündet (${tiles}/${targetTiles} Kacheln Feuer)`, 'bad');
  if (!g.fireCrew.length && tiles >= FIRE_BRIGADE_TRIGGER_TILES) {
    g.fireBrigadeCooldown = 0;
    dispatchFireBrigade();
  }
}

function debugTriggerMegaFire() {
  const candidates = g.buildings.filter((b) => b.status !== 'destroyed' && b.status !== 'fire');
  if (!candidates.length) {
    notify('Kein geeignetes Gebäude für MEGA FEUER gefunden', 'bad');
    return;
  }
  let ignited = 0;
  let tiles = fireTileCount();
  for (const b of candidates) {
    if (!debugIgniteBuilding(b, { fx: false, autoDispatch: false })) continue;
    ignited++;
    tiles += B[b.type].w * B[b.type].h;
  }
  showBanner('🔥🔥🔥 MEGA FEUER (DEBUG)', '#ff1f1f', 140);
  spawnBurst(canvas.width / 2, canvas.height / 2, '#ff4400', 36);
  notify(`🔥🔥🔥 MEGA FEUER: ${ignited} Gebäude entzündet (${tiles} Kacheln Feuer)`, 'bad');
  if (!g.fireCrew.length && tiles >= FIRE_BRIGADE_TRIGGER_TILES) {
    g.fireBrigadeCooldown = 0;
    dispatchFireBrigade();
  }
}

let _supplyTestRunning = false;
function _waitMs(ms) {
  return new Promise((res) => setTimeout(res, ms));
}
function debugSimulateEventChecks(n = 100) {
  const checks = Math.max(1, Math.min(5000, n | 0));
  const out = {
    fire: 0,
    powerBlip: 0,
    cyberAttack: 0,
    coolingFail: 0,
    noneChance: 0,
    noneEligible: 0,
    blockedGlobal: 0,
  };
  const globalCd = g.incidentGlobalCooldownMo || 0;
  const overdue = pickOverdueIncidentType();
  const eligibleNow = ['fire', 'powerBlip', 'cyberAttack', 'coolingFail'].filter(incidentTypeEligible);
  if (globalCd > 0) out.blockedGlobal = checks;
  else if (!eligibleNow.length) out.noneEligible = checks;
  else if (overdue) {
    out[overdue] = checks;
  } else {
    for (let i = 0; i < checks; i++) {
      if (Math.random() >= EVENT_CHECK_TRIGGER_CHANCE) {
        out.noneChance++;
        continue;
      }
      const t = pickRandomIncidentType();
      if (!t) {
        out.noneEligible++;
        continue;
      }
      out[t] = (out[t] || 0) + 1;
    }
  }
  const lines = [
    `🧪 Event-Sim (${checks} Checks, ohne Seiteneffekte):`,
    `🔥 ${out.fire} · ⚡ ${out.powerBlip} · 💻 ${out.cyberAttack} · ❄ ${out.coolingFail}`,
    `∅ Chance verfehlt: ${out.noneChance} · ∅ keine Kandidaten: ${out.noneEligible}${out.blockedGlobal ? ` · ⏳ Global-Cooldown blockiert: ${out.blockedGlobal}` : ''}`,
    `Eligible jetzt: ${eligibleNow.length ? eligibleNow.join(', ') : '-'}${overdue ? ` · Overdue: ${overdue}` : ''}`,
  ];
  notify(lines.join(' '), '');
}
function findWireCellsNearBuilding(bld, wireMap) {
  const d = B[bld.type];
  const cells = [];
  // Fläche + 1-Tile-Ring um das Gebäude (robuster bei versetzten Trassen)
  for (let y = bld.y - 1; y <= bld.y + d.h; y++) {
    for (let x = bld.x - 1; x <= bld.x + d.w; x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      const k = `${x},${y}`;
      if (wireMap[k]) cells.push(k);
    }
  }
  return cells;
}
async function debugRunSupplyTest() {
  if (_supplyTestRunning) {
    notify('🧪 Versorgungstest läuft bereits', '');
    return;
  }
  _supplyTestRunning = true;
  const removedP = [];
  const removedC = [];
  try {
    const it = g.buildings.find(
      (b) => (B[b.type].cat === 'it' || B[b.type].cat === 'network') && (!b.status || b.status === 'ok'),
    );
    if (!it) {
      notify('🧪 Versorgungstest: kein geeignetes IT-Objekt gefunden', 'bad');
      return;
    }
    const pCells = findWireCellsNearBuilding(it, g.pWire);
    const cCells = findWireCellsNearBuilding(it, g.cWire);

    notify(`🧪 Versorgungstest startet bei ${bldRefText(it)}`, '');
    const baseP = isPowered(it),
      baseC = isCooled(it);
    notify(`🧪 Basis: Strom ${baseP ? 'OK' : 'FEHLT'} · Kühlung ${baseC ? 'OK' : 'FEHLT'}`, '');

    // 1) Strom kurz trennen
    if (pCells.length) {
      for (const k of pCells) {
        delete g.pWire[k];
        removedP.push(k);
      }
      markStaticLayerDirty();
      _netDirty = true;
      recompute();
      updateUI();
      await _waitMs(220);
      const pDown = !isPowered(it);
      notify(pDown ? '✅ Stromtest: Trennung erkannt' : '⚠ Stromtest: keine erkennbare Änderung', '');
    } else {
      notify('⚠ Stromtest übersprungen: keine Stromtrasse in Objekt-Nähe gefunden', '');
    }

    // 2) Strom wiederherstellen
    if (removedP.length) {
      for (const k of removedP) g.pWire[k] = true;
      markStaticLayerDirty();
      _netDirty = true;
      recompute();
      updateUI();
      await _waitMs(220);
      const pBack = isPowered(it);
      notify(pBack ? '✅ Stromtest: Wiederherstellung OK' : '⚠ Stromtest: Wiederherstellung unklar', '');
    }

    // 3) Kühlung kurz trennen
    if (cCells.length) {
      for (const k of cCells) {
        delete g.cWire[k];
        removedC.push(k);
      }
      markStaticLayerDirty();
      _netDirty = true;
      recompute();
      updateUI();
      await _waitMs(220);
      const cDown = !isCooled(it);
      notify(cDown ? '✅ Kühltest: Trennung erkannt' : '⚠ Kühltest: keine erkennbare Änderung', '');
    } else {
      notify('⚠ Kühltest übersprungen: keine Klimatrasse in Objekt-Nähe gefunden', '');
    }

    // 4) Kühlung wiederherstellen
    if (removedC.length) {
      for (const k of removedC) g.cWire[k] = true;
      markStaticLayerDirty();
      _netDirty = true;
      recompute();
      updateUI();
      await _waitMs(220);
      const cBack = isCooled(it);
      notify(cBack ? '✅ Kühltest: Wiederherstellung OK' : '⚠ Kühltest: Wiederherstellung unklar', '');
    }

    notify('🧪 Versorgungstest abgeschlossen', 'good');
  } catch (err) {
    notify('🧪 Versorgungstest abgebrochen (Fehler)', 'bad');
  } finally {
    // Sicherheits-Restore (falls Zwischenschritt fehlschlägt)
    for (const k of removedP) g.pWire[k] = true;
    for (const k of removedC) g.cWire[k] = true;
    markStaticLayerDirty();
    _netDirty = true;
    recompute();
    updateUI();
    _supplyTestRunning = false;
  }
}

function dbgAction(action) {
  const isDev = allowDebugCheats();
  const publicActions = new Set(['info', 'demo_single', 'demo']);
  if (!isDev && !publicActions.has(action)) return;
  document.getElementById('dbg-menu').style.display = 'none';
  const bld = g.buildings.find((b) => b.id === _dbgTargetBid);
  const tx = _dbgTargetTile?.tx,
    ty = _dbgTargetTile?.ty;
  switch (action) {
    case 'blocker':
      g.debugShowBlocker = !g.debugShowBlocker;
      notify(`🧭 Blocker-Hinweis ${g.debugShowBlocker ? 'aktiv' : 'aus'}`, '');
      updateUI();
      return;
    case 'info':
      if (bld) showBuildingInfo(bld.id);
      else if (tx != null && ty != null) showTileInfo(tx, ty);
      return; // kein menu-close nötig, modal übernimmt
    case 'demo_single':
      if (bld) {
        demolish(bld.x, bld.y);
        updateUI();
        return;
      }
      if (tx != null && ty != null) {
        demolish(tx, ty);
        updateUI();
        return;
      }
      notify('Kein Objekt unter dem Cursor', '');
      return;
    case 'demo':
      selectTool('__demo');
      return;
    case 'fire':
      if (!bld) {
        notify('Kein Gebäude ausgewählt', 'bad');
        return;
      }
      {
        const sprinkBld = sprinklerForBld(bld);
        if (sprinkBld) {
          activateSprinkler(sprinkBld, bld);
        } else {
          debugIgniteBuilding(bld, { fx: true, autoDispatch: true });
          showBanner('🔥 FEUER!', '#ff4400', 120);
          sfxWarning();
        }
      }
      break;
    case 'bigfire':
      {
        const cx = bld ? bld.x + B[bld.type].w / 2 : tx != null ? tx + 0.5 : Math.floor(g.unlockedW / 2);
        const cy = bld ? bld.y + B[bld.type].h / 2 : ty != null ? ty + 0.5 : Math.floor(g.unlockedH / 2);
        debugTriggerBigFire(cx, cy);
      }
      break;
    case 'megafire':
      debugTriggerMegaFire();
      break;
    case 'overheat':
      if (!bld) {
        notify('Kein Gebäude ausgewählt', 'bad');
        return;
      }
      bld.status = 'overheating';
      bld.repairProgress = 0;
      spawnBurst((bld.x + B[bld.type].w / 2) * TILE, (bld.y + B[bld.type].h / 2) * TILE, '#ff8800', 12);
      sfxWarning();
      autoDispatch(bld);
      break;
    case 'broken':
      if (!bld) {
        notify('Kein Gebäude ausgewählt', 'bad');
        return;
      }
      bld.status = 'broken';
      bld.repairProgress = 0;
      sfxWarning();
      autoDispatch(bld);
      break;
    case 'repair':
      if (!bld) {
        notify('Kein Gebäude ausgewählt', 'bad');
        return;
      }
      bld.status = 'ok';
      delete bld.repairProgress;
      delete bld.slaTimer;
      spawnBurst((bld.x + B[bld.type].w / 2) * TILE, (bld.y + B[bld.type].h / 2) * TILE, '#3fb950', 10);
      sfxEventGood();
      break;
    case 'ok':
      if (!bld) return;
      bld.status = 'ok';
      delete bld.repairProgress;
      delete bld.slaTimer;
      break;
    case 'sprinkupg':
      if (bld && bld.type === 'sprinkler') upgradeSprinkler(bld.id);
      break;
    case 'powerblip':
      triggerEvent('powerBlip', 'debug', { reason: 'debug_manual' });
      break;
    case 'coolingfail':
      triggerEvent('coolingFail', 'debug', { reason: 'debug_manual' });
      break;
    case 'cyber':
      triggerEvent('cyberAttack', 'debug', { reason: 'debug_manual' });
      break;
    case 'offer_rack':
      debugSpawnOfferByProfile('rack');
      break;
    case 'offer_cage':
      debugSpawnOfferByProfile('cage');
      break;
    case 'offer_ai':
      debugSpawnOfferByProfile('ai');
      break;
    case 'offer_hyper':
      debugSpawnOfferByProfile('hyper');
      break;
    case 'offer_xc':
      debugSpawnOfferByProfile('xc');
      break;
    case 'offer_split':
      debugSpawnOfferByProfile('split');
      break;
    case 'randomevent':
      triggerEvent(null, 'debug', { reason: 'debug_random' });
      break;
    case 'eventsim100':
      debugSimulateEventChecks(100);
      break;
    case 'supplytest':
      debugRunSupplyTest();
      break;
    case 'money1m':
      g.money += 1000000;
      spawnMoneyPop(canvas.width / 2, canvas.height / 2, '+$1.000.000', '#3fb950');
      updateUI();
      break;
    case 'money10m':
      g.money += 10000000;
      spawnMoneyPop(canvas.width / 2, canvas.height / 2, '+$10.000.000', '#3fb950');
      updateUI();
      break;
    case 'nexttick':
      g.lastTick = 0;
      break;
  }
}

// ═══════════════════════════════════════════════════════
//  TOOL + OVERLAY
// ═══════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════
//  KEYBOARD
// ═══════════════════════════════════════════════════════
const PAN_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'w',
  'a',
  's',
  'd',
  'W',
  'A',
  'S',
  'D',
]);
const _panHeld = { up: false, down: false, left: false, right: false };
let _lastPanNow = 0;

function setPanKeyState(key, down) {
  if (key === 'ArrowUp' || key === 'w' || key === 'W') _panHeld.up = down;
  else if (key === 'ArrowDown' || key === 's' || key === 'S') _panHeld.down = down;
  else if (key === 'ArrowLeft' || key === 'a' || key === 'A') _panHeld.left = down;
  else if (key === 'ArrowRight' || key === 'd' || key === 'D') _panHeld.right = down;
}

function updateKeyboardPan(now) {
  if (!_panHeld.up && !_panHeld.down && !_panHeld.left && !_panHeld.right) {
    _lastPanNow = now;
    return;
  }
  const dt = Math.min(0.05, Math.max(0, (now - _lastPanNow) / 1000));
  _lastPanNow = now;
  const speed = 780; // px/s
  let dx = (_panHeld.right ? 1 : 0) - (_panHeld.left ? 1 : 0);
  let dy = (_panHeld.down ? 1 : 0) - (_panHeld.up ? 1 : 0);
  if (dx && dy) {
    const n = Math.SQRT1_2;
    dx *= n;
    dy *= n;
  }
  if (!canvasWrap) return;
  moveCamera(-dx * speed * dt, -dy * speed * dt);
}

// ═══════════════════════════════════════════════════════
//  TOOLTIP
// ═══════════════════════════════════════════════════════
function buildingHasAnyPowerTileConnected(bld) {
  const d = B[bld.type];
  for (let dy = 0; dy < d.h; dy++)
    for (let dx = 0; dx < d.w; dx++) {
      const k = `${bld.x + dx},${bld.y + dy}`;
      if (g.pExt.has(k)) return true;
    }
  return false;
}
function buildingHasAnyCoolingTileConnected(bld) {
  const d = B[bld.type];
  for (let dy = 0; dy < d.h; dy++)
    for (let dx = 0; dx < d.w; dx++) {
      const k = `${bld.x + dx},${bld.y + dy}`;
      if (g.cExt.has(k)) return true;
    }
  return false;
}
function coolingInfraReady() {
  return g.buildings.some((b) => B[b.type].cooling && b.status !== 'destroyed' && isPowered(b));
}
function supplyDiagnosis(bld) {
  const d = B[bld.type];
  const pw = isPowered(bld),
    cl = isCooled(bld);
  const isIT = d.cat === 'it' || d.cat === 'network';
  if (!isIT && d.cat !== 'cooling' && d.cat !== 'power') return null;
  const lines = [];
  let action = '';
  if (!pw) {
    if (!g.buildings.some((b) => b.type === 'utility' && b.status !== 'destroyed')) {
      lines.push('Ursache: Kein aktiver Trafo vorhanden');
      action = 'Nächster Schritt: Trafo bauen (⚡ Strom)';
    } else if (supplyBlockedByBrandwall(bld, 'power')) {
      lines.push('Ursache: Strom durch Brandwand getrennt');
      action = 'Nächster Schritt: Stromtrasse bis zur Wand und hinter der Durchführung weiterführen';
    } else if (!buildingHasAnyPowerTileConnected(bld)) {
      lines.push('Ursache: Keine aktive Stromtrasse am Objekt');
      action = 'Nächster Schritt: Stromtrasse vom Trafo bis zum Objekt legen';
    } else {
      lines.push('Ursache: Stromnetz instabil/unterversorgt');
      action = 'Nächster Schritt: Stromkapazität (Trafo/NEA/USV) erhöhen';
    }
  }
  if (isIT && !cl) {
    if (!coolingInfraReady()) {
      lines.push('Ursache: Keine aktive Kühlanlage mit Strom');
      action = 'Nächster Schritt: CRAC/Water-CRAC/Kühlturm bauen und mit Strom versorgen';
    } else if (supplyBlockedByBrandwall(bld, 'cool')) {
      lines.push('Ursache: Kühlung durch Brandwand getrennt');
      action = 'Nächster Schritt: Klimaplatte bis zur Wand und hinter der Durchführung weiterführen';
    } else if (!buildingHasAnyCoolingTileConnected(bld)) {
      lines.push('Ursache: Keine aktive Klimaplatte am Objekt');
      action = 'Nächster Schritt: Klimaplatte von der Kühlanlage zum Objekt legen';
    } else {
      lines.push('Ursache: Kühlkapazität aktuell zu niedrig');
      action = 'Nächster Schritt: Kühlleistung erhöhen oder Last verteilen';
    }
  }
  if (!lines.length) return null;
  return { lines, action };
}

function applyTheme(theme) {
  g.uiTheme = normTheme(theme);
  document.body.classList.toggle('theme-dark', g.uiTheme === 'dark');
}
function toggleTheme() {
  applyTheme(g.uiTheme === 'dark' ? 'light' : 'dark');
  writeThemePref(g.uiTheme);
}

const INCIDENT_TEXTS = {
  warning60: [
    'beobachtet die Situation genau.',
    'meldet erste Bedenken wegen der Servicequalität.',
    'fragt nach dem aktuellen Status seiner Systeme.',
    'bittet um einen Statusbericht bis Ende des Monats.',
  ],
  warning40: [
    'droht mit Vertragskündigung wenn sich die Situation nicht bessert.',
    'ist sehr unzufrieden — bittet dringend um Maßnahmen.',
    'hat bereits Alternativen geprüft.',
    'erwartet sofortige Verbesserungen oder eskaliert intern.',
  ],
  outage: [
    'meldet einen Ausfall und fordert sofortige Entstörung.',
    'hat den Vorfall intern eskaliert.',
    'fragt nach der Root-Cause-Analyse.',
    'ist wegen des ungeplanten Ausfalls besorgt.',
  ],
  cancel: [
    'hat entschieden, den Vertrag nicht zu verlängern.',
    'zieht zum Wettbewerb um.',
    'bedankt sich, entscheidet sich aber für einen anderen Anbieter.',
    'kündigt den Vertrag aufgrund mangelhafter Servicequalität.',
  ],
};
function addIncident(name, type) {
  if (!g.incidents) g.incidents = [];
  const pool = INCIDENT_TEXTS[type] || INCIDENT_TEXTS.outage;
  const text = pool[Math.floor(Math.random() * pool.length)];
  g.incidents.unshift({ monthAbs: (g.year - 2025) * 12 + g.month, name, text, type });
  if (g.incidents.length > 8) g.incidents.length = 8;
  updateIncidentsUI();
}
const INCIDENT_TYPE_COL = {
  warning60: '#d29922',
  warning40: '#f85149',
  outage: '#f85149',
  cancel: '#8b949e',
};
const INCIDENT_TYPE_LABEL = {
  warning60: 'Beschwerde',
  warning40: 'Warnung',
  outage: 'Ausfall',
  cancel: 'Kündigung',
};
function renderIncidentHTML(i) {
  const col = INCIDENT_TYPE_COL[i.type] || '#8b949e';
  const mn = `Monat ${i.monthAbs ?? (i.year - 2025) * 12 + (i.month || 1)}`;
  const name = normalizeCustomerName(i.name);
  const label = INCIDENT_TYPE_LABEL[i.type] || i.type || '';
  return `<div style="padding:8px 12px;margin-bottom:6px;border-left:3px solid ${col};background:${col}18;border-radius:0 6px 6px 0">
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px">
      <span style="color:${col};font-weight:700;font-size:11px">${label}</span>
      <span style="color:var(--text-muted);font-size:10px">${mn}</span>
    </div>
    <div style="color:var(--text);font-size:11px;line-height:1.5">${name} ${i.text}</div>
  </div>`;
}
function _incidentsBodyHtml() {
  if (!g.incidents || !g.incidents.length) {
    return '<div class="empty-hint">Keine Meldungen</div>';
  }
  return `<div style="max-height:320px;overflow:auto;padding-right:4px">${g.incidents.map(renderIncidentHTML).join('')}</div>`;
}
function updateIncidentsUI() {
  // Badge im Topbar aktualisieren
  const badge = document.getElementById('incidents-badge');
  const count = (g.incidents || []).length;
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? '' : 'none';
  }
  // Falls Kundenmeldungen im Standard-Modal offen sind: neu rendern
  const modalOpen = document.getElementById('modal-bg')?.classList.contains('open');
  const title = document.getElementById('modal-title')?.textContent || '';
  if (modalOpen && title.includes('Kundenmeldungen')) {
    document.getElementById('modal-body').innerHTML =
      `<div style="font-size:11px;color:var(--text-muted);margin-bottom:8px">Neueste Meldung oben · direkte Kundenreaktionen bei SLA/Service-Problemen.</div>${_incidentsBodyHtml()}`;
  }
}
function _renderIncidentsModal() {
  const list = document.getElementById('incidents-modal-list');
  if (!list) return;
  if (!g.incidents || !g.incidents.length) {
    list.innerHTML = '<div style="color:#6e7681;font-size:12px;padding:8px 0">Keine Meldungen</div>';
    return;
  }
  list.innerHTML = g.incidents.map(renderIncidentHTML).join('');
}
function showIncidentsModal() {
  document.getElementById('modal-title').textContent = '📬 Kundenmeldungen';
  document.getElementById('modal-body').innerHTML =
    `<div style="font-size:11px;color:var(--text-muted);margin-bottom:8px">Neueste Meldung oben · direkte Kundenreaktionen bei SLA/Service-Problemen.</div>${_incidentsBodyHtml()}`;
  document.getElementById('modal-bg').classList.add('open');
}
function closeIncidentsModal() {
  closeModal();
}
function toggleContractSort() {
  const modes = ['status', 'name', 'revenue'];
  const cur = g.contractSortMode || 'status';
  g.contractSortMode = modes[(modes.indexOf(cur) + 1) % modes.length];
  updateContractsUI();
}
function hasRedundancyForMission() {
  const hasNea = g.buildings.some(
    (b) => b.type === 'generator' && b.status !== 'destroyed' && (b.fuel ?? 0) > 0,
  );
  const hasUps = g.buildings.some(
    (b) => (b.type === 'ups' || b.type === 'upsfly') && b.status !== 'destroyed' && b.status !== 'broken',
  );
  return hasNea && hasUps;
}

function contractIssueText(c) {
  const blds = (c.buildings || []).map((id) => g.buildings.find((b) => b.id === id)).filter(Boolean);
  if (!blds.length) return 'Zuordnung fehlt';
  if (blds.some((b) => b.status === 'fire')) return 'Brand im Vertragsbereich';
  if (blds.some((b) => b.status && b.status !== 'ok')) return 'Ausfall / Reparatur laeuft';
  if (blds.some((b) => !isPowered(b))) return 'Strom fehlt';
  if (blds.some((b) => !isCooled(b))) return 'Kühlung fehlt';
  const minSla = Math.min(...blds.map((b) => b.slaTimer ?? 999));
  if (minSla < 999) return `SLA unter Druck (${minSla} Mo)`;
  return 'Service stabil';
}
function offerRiskBadge(o) {
  const sla = o?.slaPenaltyMult || 1.7;
  const persona = (o && o.persona) || 'steady';
  let risk = 0;
  if (sla >= 3) risk += 2;
  else if (sla >= 2.2) risk += 1;
  if (persona === 'strict') risk += 1;
  if (o && o.requiresXC) risk += 1;
  if (o && o.requiresSplitFireComp) risk += 1;
  if (risk >= 3) return '<div class="od" style="color:#f85149">🔺 Risiko hoch (SLA/Anforderungen)</div>';
  if (risk >= 2) return '<div class="od" style="color:#d29922">🔸 Risiko mittel</div>';
  return '<div class="od" style="color:#3fb950">🟢 Risiko niedrig</div>';
}
function primaryActionHint() {
  const block = computePrimaryBlocker();
  if (block && block.action) {
    const col = block.severity === 'bad' ? '#f85149' : '#d29922';
    return `<span style="color:${col}">➡ Nächster Schritt: ${block.action}</span>`;
  }
  if (block && block.label) {
    return `<span style="color:#58a6ff">➡ ${block.label}</span>`;
  }
  return '';
}
function computePrimaryBlocker() {
  const fire = g.buildings.find((b) => b.status === 'fire');
  if (fire) {
    return {
      severity: 'bad',
      label: `Brand aktiv bei ${bldRefText(fire)}`,
      action: 'Feuer bekämpfen (Löschanlage / Feuerwehr)',
      target: { x: fire.x, y: fire.y, id: fire.id },
    };
  }
  const down = g.buildings.find((b) => {
    const d = B[b.type];
    if (d.cat !== 'it' && d.cat !== 'network') return false;
    return (b.status && b.status !== 'ok') || !isPowered(b) || !isCooled(b);
  });
  if (down) {
    const d = supplyDiagnosis(down);
    if (d && d.action)
      return {
        severity: 'warn',
        label: `${d.lines?.[0] || 'Versorgung fehlt'} bei ${bldRefText(down)}`,
        action: d.action,
        target: { x: down.x, y: down.y, id: down.id },
      };
    return {
      severity: 'bad',
      label: `IT gestört bei ${bldRefText(down)}`,
      action: 'Defektes IT-Objekt prüfen (Rechtsklick)',
      target: { x: down.x, y: down.y, id: down.id },
    };
  }
  const fireWatchMissing = criticalFireWatchMissing(true);
  if (fireWatchMissing.length) {
    const first = fireWatchMissing[0];
    return {
      severity: 'warn',
      label: `Löschradius fehlt (${fireWatchMissing.length})`,
      action: 'Löschanlage näher an kritische Objekte setzen',
      target: first ? { x: first.x, y: first.y, id: first.id } : null,
    };
  }
  if (!g.contracts.length && g.offers.length) {
    return {
      severity: 'info',
      label: 'Keine aktiven Verträge',
      action: 'Rechts Angebote prüfen und passenden Vertrag annehmen',
    };
  }
  return { severity: 'ok', label: 'Kein Blocker', action: 'Weiter ausbauen oder neue Verträge annehmen' };
}
function focusPrimaryBlocker() {
  const b = computePrimaryBlocker();
  const t = b && b.target;
  if (!t || !Number.isFinite(t.x) || !Number.isFinite(t.y)) return false;
  centerViewOnTile(t.x, t.y);
  startJumpFlash(t.x, t.y);
  g.hx = t.x;
  g.hy = t.y;
  updateUI();
  return true;
}

function economyCoachLine() {
  if (!g.contracts.length) return '';
  const rev = mRev();
  const expB = mExpBreakdown();
  const profit = rev - expB.total;
  if (profit < 0) {
    const blocks = [
      ['⚡ Energie', expB.energy],
      ['❄ Kühlung', expB.cooling],
      ['🛠 Betrieb', expB.upkeep],
      ['🏙 Netz', expB.utility],
      ['🔌 XC', expB.xc],
    ].sort((a, b) => b[1] - a[1]);
    return `<span style="color:#f85149">💸 Minus ${fm(Math.abs(profit))}/Mo · größter Kostenblock: ${blocks[0][0]}</span>`;
  }
  const margin = rev > 0 ? profit / rev : 0;
  if (margin < 0.12) {
    return `<span style="color:#d29922">💡 Knappe Marge (+${fm(profit)}/Mo) · mehr Auslastung oder Kostenstruktur prüfen</span>`;
  }
  return `<span style="color:#3fb950">✅ Wirtschaft stabil (+${fm(profit)}/Mo)</span>`;
}

function contractResilience(c) {
  const blds = (c.buildings || []).map((id) => g.buildings.find((b) => b.id === id)).filter(Boolean);
  if (!blds.length) return false;
  const hasGen = pCap('nea-online') > 0;
  return blds.every((b) => {
    const ok = (!b.status || b.status === 'ok') && isPowered(b) && isCooled(b);
    if (!ok) return false;
    const powerBackup = hasGen || upsCoversIT(b);
    const fireCover = !!sprinklerForBld(b);
    const nocCover = !!nocForBld(b);
    return powerBackup && fireCover && nocCover;
  });
}

function contractSeverity(c) {
  const blds = (c.buildings || []).map((id) => g.buildings.find((b) => b.id === id)).filter(Boolean);
  if (!blds.length) return 6;
  if (blds.some((b) => b.status === 'fire')) return 5;
  if (blds.some((b) => b.status && b.status !== 'ok')) return 4;
  if (blds.some((b) => !isPowered(b) || !isCooled(b))) return 3;
  const minSla = Math.min(...blds.map((b) => b.slaTimer ?? 999));
  if (minSla <= 2) return 4;
  if (minSla <= 4) return 3;
  const sat = c.satisfaction ?? 100;
  if (sat < 35) return 3;
  if (sat < 60) return 2;
  return 1;
}

function focusContract(cid) {
  if (g.focusContractId === cid && performance.now() < g.focusContractUntil) {
    g.focusContractId = null;
    g.focusContractUntil = 0;
    updateContractsUI();
    return;
  }
  g.focusContractId = cid;
  g.focusContractUntil = performance.now() + 9000;
  updateContractsUI();
  setTimeout(() => {
    if (g.focusContractId === cid && performance.now() >= g.focusContractUntil) {
      g.focusContractId = null;
      g.focusContractUntil = 0;
      updateContractsUI();
    }
  }, 9200);
}

// ═══════════════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════════════
function upgradeSprinkler(bid) {
  const bld = g.buildings.find((b) => b.id === bid);
  if (!bld || bld.type !== 'sprinkler') return;
  const lv = sprinkLevel(bld);
  if (lv >= 2) return;
  // Upgrade auf Inert-Löschgas nur in Inseln mit Brandwand (echter Brandabschnitt).
  if (lv + 1 === 2) {
    const k = `${bld.x},${bld.y}`;
    const islandId = g.floorIsland?.[k];
    if (!islandId || !g.islandHasWall?.[islandId]) {
      notify('☁ Inert-Löschgas benötigt einen Brandabschnitt mit Brandwand in der Bauinsel.', 'bad');
      return;
    }
  }
  const cost = sprinkUpgradeCost(lv);
  if (g.money < cost) {
    notify(`Zu wenig Kapital! Brauche ${fm(cost)}`, 'bad');
    return;
  }
  g.money -= cost;
  bld.sprinkLevel = lv + 1;
  const next = SPRINK[lv + 1];
  spawnMoneyPop((bld.x + 0.5) * TILE, (bld.y + 0.5) * TILE, `-${fm(cost)}`, '#f85149');
  spawnBurst((bld.x + 0.5) * TILE, (bld.y + 0.5) * TILE, next.col, 12);
  showBanner(`${next.icon} ${next.name} aktiviert!`, next.col, 80);
  notify(`${next.icon} Löschanlage aufgerüstet auf ${next.name} (Radius ${next.radius})`, 'good');
  sfxEventGood();
  updateUI();
}

function showBuildingInfo(bid) {
  const bld = g.buildings.find((b) => b.id === bid);
  if (!bld) return;
  const d = B[bld.type],
    isIT = d.cat === 'it' || d.cat === 'network';
  const pMode = currentPowerMode();
  const pw = isPowered(bld),
    cl = isCooled(bld);
  const pwWallBlock = !pw && supplyBlockedByBrandwall(bld, 'power');
  const clWallBlock = !cl && supplyBlockedByBrandwall(bld, 'cool');
  const airflowBonus = hasHighAirflowBonus(bld);
  let rows = [
    ['Typ', d.name],
    ['Größe', `${d.w}×${d.h}`],
    ['Bauwert', fm(d.cost)],
    ['Rückerstattung', fm(d.cost * 0.3)],
  ];
  if (d.powerGen) rows.push(['Stromleistung', `+${d.powerGen} kW`]);
  if (bld.type === 'generator') {
    rows.push(['Tankfüllung', `${Math.round(generatorFuel(bld) * 100)} %`]);
    if (bld._needsRefuel) rows.push(['Service', 'Nachfüllen angefordert (NOC)']);
    if ((bld._refuelCooldownMo || 0) > 0) rows.push(['Refuel-Cooldown', `${bld._refuelCooldownMo} Monat(e)`]);
  }
  if (d.bridgeKW) rows.push(['USV-Bridge', upsBridgeLabel(bld)]);
  if (bld.type === 'utility' || bld.type === 'generator' || d.bridgeKW) {
    rows.push(['Strommodus', activePowerKwForBuilding(bld, pMode) > 0 ? 'Aktiv' : 'Standby']);
  }
  if (d.bridgeKW) {
    const ups = upsVisualState(bld);
    rows.push(['Netzanschluss', upsConnectionLabel(bld) === 'ja' ? 'Ja' : 'Nein']);
    rows.push(['USV-Status', ups.label]);
  }
  if (bld.type === 'utility') rows.push(['Netzgebühr', '$1.500/Mo (laufend)']);
  if (d.cooling) rows.push(['Kühlleistung', `+${d.cooling} T`]);
  if (d.powerDraw) {
    const ep = bld.contractId || reserved(bld) ? effPowerDraw(bld) : d.powerDraw;
    const ec = bld.contractId || reserved(bld) ? effCoolingDraw(bld) : d.coolingDraw || 0;
    rows.push([
      'Stromverbrauch (Mieter)',
      `${ep} kW` + (bld.type === 'cage' && bld.contractId ? ' (laut Vertrag)' : ''),
    ]);
    if (d.coolingDraw || bld.contractCool != null)
      rows.push([
        'Kühlbedarf (Mieter)',
        `${ec} T` + (bld.type === 'cage' && bld.contractId ? ' (laut Vertrag)' : ''),
      ]);
  }
  if (d.rent) {
    const rc = bld.contractId ? g.contracts.find((c) => c.id === bld.contractId) : null;
    rows.push(
      rc ? ['Mieteinnahme', `${fm(rc.perMonth)}/Mo (Vertrag)`] : ['Basis-Mietertrag', `${fm(d.rent)}/Mo`],
    );
  }
  if (isIT) {
    rows.push(['UF Strom', pw ? '✓ verbunden' : '✗ FEHLT – Stromtrasse verlegen!']);
    if (d.cat === 'it') rows.push(['UF Kühlung', cl ? '✓ verbunden' : '✗ FEHLT – Klimaplatten verlegen!']);
    const diag = supplyDiagnosis(bld);
    if (diag) {
      rows.push(['Diagnose', diag.lines.join(' · ')]);
      if (diag.action) rows.push(['Empfehlung', `➡ ${diag.action}`]);
    }
    if (pwWallBlock || clWallBlock) {
      rows.push([
        'Hinweis',
        '🧱 Brandwand-Übergang unvollständig: Trasse/Klimaplatte lückenlos bis zur Wand und hinter der Durchführung weiterführen (auch unter Rack/Cage möglich).',
      ]);
    }
    if (airflowBonus)
      rows.push([
        'Kühlbonus',
        cl
          ? `✓ High-Airflow aktiv (−${Math.round((1 - COOL_OVERHEAT_RISK_MULT) * 100)}% Überhitzungsrisiko)`
          : '◦ High-Airflow-Zone (aktiv bei vorhandener Kühlung)',
      ]);
  }
  if (bld.type === 'mmr')
    rows.push([
      'Konnektivität',
      `Radius ${B.mmr.connectivityRadius} · ${g.buildings.filter((b) => b.type === 'rack' && isBldInRangeOfMmr(bld, b)).length} Racks in Reichweite`,
    ]);
  if (bld.type === 'noc') {
    const lv = nocCyberLevel(bld),
      tier = nocCyberTier(bld);
    const upCost = nocCyberUpgradeCost(bld);
    rows.push(['Cyberabwehr', `${tier.name} (Level ${lv}/${NOC_CYBER_TIERS.length - 1})`]);
    rows.push(['Cyberstatus', nocCyberStatusLabel(bld)]);
    if (upCost > 0) rows.push(['Upgrade', `${fm(upCost)} auf ${NOC_CYBER_TIERS[lv + 1].name}`]);
  }
  if (bld.contractId) {
    const c = g.contracts.find((x) => x.id === bld.contractId);
    if (c) rows.push(['Mieter', `${escHtml(c.name)} (${c.remaining} Mo)`]);
  } else if (reserved(bld)) rows.push(['Lastpfad', escHtml(g.campus.active.name)]);
  else if (d.cat === 'it' && healthy(bld))
    rows.push(['Status', isDistribOk(bld) ? 'Frei, bereit zur Vermietung' : 'Nicht vermietbar (UF fehlt)']);
  if (bld.type === 'sprinkler' && sprinkLevel(bld) === 2 && !inertGasCompartmentReady(bld)) {
    rows.push([
      'Inert-Löschgas-Status',
      '<span style="color:#f85149">✗ Inaktiv – kein Brandabschnitt (Brandwand fehlt)</span>',
    ]);
  }
  if (bld._fireComp != null) {
    if (bld._fireIsReal) rows.push(['Brandabschnitt', String(bld._fireComp)]);
    else if (bld._islandComp != null) rows.push(['Bauinsel', String(bld._islandComp)]);
  }
  if (isCriticalFireWatchBld(bld)) {
    rows.push([
      'Löschradius',
      sprinklerCoversBld(bld, true) ? '✓ im aktiven Bereich' : '✗ keine aktive Löschanlage in Reichweite',
    ]);
  }
  // Status-Zeile
  if (bld.status && bld.status !== 'ok') {
    const sIcon =
      bld.status === 'fire'
        ? '🔥'
        : bld.status === 'overheating'
          ? '♨'
          : bld.status === 'destroyed'
            ? '🚧'
            : '⚠';
    const sLabel =
      bld.status === 'fire'
        ? 'FEUER'
        : bld.status === 'overheating'
          ? 'ÜBERHITZUNG'
          : bld.status === 'destroyed'
            ? 'ZERSTÖRT'
            : 'AUSGEFALLEN';
    rows.push(['Status', `${sIcon} ${sLabel}`]);
    if (bld.status === 'fire' && bld.hp != null) rows.push(['HP', `${Math.ceil(bld.hp)} / 100`]);
    if (bld.status === 'fire' && bld.fireIntensity != null)
      rows.push(['Brandstärke', `${Math.round(bld.fireIntensity * 100)}%`]);
    if (bld.status === 'fire') rows.push(['Abriss', '🔥 Erst löschen!']);
    else rows.push(['Abriss', demolishRefundLabel(bld)]);
    if (bld.slaTimer != null) rows.push(['SLA-Frist', `${bld.slaTimer} Monat(e) bis Kündigung`]);
    if (bld.repairProgress != null) rows.push(['Reparatur', `${Math.round(bld.repairProgress * 100)}%`]);
    // Überstunden-Button
    if (bld.status === 'broken' || bld.status === 'overheating') {
      const repairTech = g.tech.find((t) => t.repairTarget === bld.id);
      if (repairTech && !repairTech._overtime) {
        const overtimeCost = Math.max(2000, Math.round(B[bld.type].cost * 0.05));
        rows.push([
          'Überstunden',
          `<button onclick="activateOvertime(${bld.id},${overtimeCost})" style="background:#c05800;color:#fff;border:none;padding:2px 8px;border-radius:3px;cursor:pointer">⚡ ${fm(overtimeCost)} — 3× schneller</button>`,
        ]);
      } else if (repairTech && repairTech._overtime) {
        rows.push(['Überstunden', '⚡ Aktiv — beschleunigte Reparatur']);
      }
    }
  }
  // Gebäudealter (alle Typen außer Boden/Trassen)
  if (B[bld.type].cat) {
    const mc = maintConfig(bld.type),
      age = bld.age || 0;
    const ageLabel =
      age === 0
        ? 'Neu / gerade gewartet'
        : age < mc.warn * 0.8
          ? `${age} Mo — OK (fällig bei ${mc.warn} Mo)`
          : age < mc.warn
            ? `${age} Mo — ⚠ bald fällig (Schwelle: ${mc.warn} Mo)`
            : `${age} Mo — 🔴 überfällig! (seit ${age - mc.warn} Mo)`;
    rows.push(['Wartung', ageLabel]);
  }
  // Sales Office: Modus-Wahl
  if (bld.type === 'sales_office') {
    const mode = bld.salesMode || 'off';
    const bs = (active) =>
      `padding:4px 9px;border-radius:3px;cursor:pointer;margin:2px;font-size:10px;background:${active ? '#1a3a6e' : '#161b22'};border:1px solid ${active ? '#388bfd' : '#30363d'};color:${active ? '#e6edf3' : '#8b949e'}`;
    rows.push([
      'Modus',
      `<button onclick="setSalesMode(${bld.id},'off')" style="${bs(mode === 'off')}">Manuell</button>` +
        `<button onclick="setSalesMode(${bld.id},'renewals')" style="${bs(mode === 'renewals')}">Nur Verlängerungen</button>` +
        `<button onclick="setSalesMode(${bld.id},'all')" style="${bs(mode === 'all')}">Alles auto</button>`,
    ]);
    const modeDesc = {
      off: 'Keine automatischen Aktionen.',
      renewals: 'Verlängerungsangebote werden automatisch angenommen (wenn Zufriedenheit ≥ 40%).',
      all: 'Verlängerungen + neue Angebote werden automatisch angenommen (wenn Kapazität verfügbar).',
    };
    rows.push(['Info', modeDesc[mode] || '']);
    if (!isPowered(bld)) rows.push(['⚠ Strom', 'Sales Office braucht Strom für Automatik!']);
  }
  // Löschanlage: Upgrade-Info + Button
  if (bld.type === 'sprinkler') {
    const lv = sprinkLevel(bld),
      sd = SPRINK[lv];
    rows.push(['Stufe', `${sd.icon} ${sd.name} (Level ${lv + 1}/3)`]);
    rows.push(['Radius', `${sd.radius} Kacheln`]);
    rows.push(['Wirkung', sd.desc]);
    if (lv < 2) {
      const next = SPRINK[lv + 1];
      rows.push(['Upgrade auf', `${next.icon} ${next.name} — ${fm(sprinkUpgradeCost(lv))}`]);
    }
  }
  const upgradeBtn =
    bld.type === 'sprinkler' && sprinkLevel(bld) < 2
      ? (() => {
          const lv = sprinkLevel(bld),
            next = SPRINK[lv + 1];
          return `<br><button onclick="upgradeSprinkler(${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#0a2a18;border:1px solid ${next.col};color:${next.col};cursor:pointer;border-radius:4px;">${next.icon} Upgrade → ${next.name} (${fm(sprinkUpgradeCost(lv))})</button>`;
        })()
      : bld.type === 'noc' && nocCyberUpgradeCost(bld) > 0
        ? (() => {
            const lv = nocCyberLevel(bld),
              next = NOC_CYBER_TIERS[lv + 1],
              cost = nocCyberUpgradeCost(bld);
            return `<br><button onclick="upgradeNocCyber(${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#0b2a4e;border:1px solid #58a6ff;color:#b9d8ff;cursor:pointer;border-radius:4px;">🛡 Upgrade → ${next.name} (${fm(cost)})</button>`;
          })()
        : '';
  const _bldInRadius = !!nocForBld(bld);
  const _anyNoc = g.buildings.some((b) => b.type === 'noc' && b.status !== 'destroyed');
  const _activeRaidByMmr = bld.type === 'mmr' ? g.cyberRaids.find((r) => r.mmrId === bld.id) : null;
  const _activeRaidAny =
    g.cyberRaids && g.cyberRaids.length
      ? [...g.cyberRaids].sort((a, b) => (b.breach || 0) - (a.breach || 0))[0]
      : null;
  const repairBtn =
    bld.status && bld.status !== 'ok' && bld.status !== 'destroyed' && !hasOpsTaskOnBuilding(bld.id)
      ? `<br><button onclick="dispatchRepair(${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:${bld.status === 'fire' ? '#5a2200' : '#1a5a3a'};border:1px solid ${bld.status === 'fire' ? '#ff7b3a' : '#3fb950'};color:${bld.status === 'fire' ? '#ffb387' : '#3fb950'};cursor:pointer;border-radius:4px;">${bld.status === 'fire' ? '🚒 NOC-Techniker fürs Löschen senden' : '🔧 Techniker schicken'}${_bldInRadius ? '' : ' <small style="opacity:.7">(aus nächstem NOC)</small>'}</button>`
      : '';
  const fireBrigadeBtn =
    bld.status === 'fire'
      ? `<br><button onclick="dispatchManualFireBrigade(${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#6b160f;border:1px solid #ff5a3d;color:#ffd0c6;cursor:pointer;border-radius:4px;">🚒 Feuerwehr-Löschtrupp senden (${fm(FIRE_BRIGADE_MANUAL_COST)})</button>`
      : '';
  const maintBtn =
    B[bld.type].cat &&
    (bld.age || 0) >= maintConfig(bld.type).warn * 0.6 &&
    bld.status !== 'destroyed' &&
    bld.status !== 'fire' &&
    !hasOpsTaskOnBuilding(bld.id)
      ? `<br><button onclick="dispatchMaintenance(${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#2a1a00;border:1px solid #ffa500;color:#ffa500;cursor:pointer;border-radius:4px;">🔧 Wartung beauftragen${_bldInRadius ? '' : ' <small style="opacity:.7">(aus nächstem NOC)</small>'}</button>`
      : !_anyNoc && (bld.age || 0) >= maintConfig(bld.type).warn * 0.6
        ? `<br><small style="color:#f85149;opacity:.8">⚠ Kein NOC gebaut</small>`
        : '';
  const nocCyberBtn =
    bld.type === 'noc' && _activeRaidAny && nocCyberLevel(bld) > 0
      ? `<br><button onclick="dispatchNocCyberTeam(${_activeRaidAny.id},${bld.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;cursor:pointer;border-radius:4px;">🛡 NOC-Cyberteam entsenden</button>`
      : '';
  const mmrCyberBtn =
    bld.type === 'mmr' && _activeRaidByMmr
      ? `<br><button onclick="dispatchNocCyberTeam(${_activeRaidByMmr.id});closeModal()" style="margin-top:8px;padding:6px 14px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;cursor:pointer;border-radius:4px;">🛡 NOC-Cyberteam zu diesem Angriff senden</button>`
      : '';
  // XC-Port Button für IT-Gebäude
  const isITBld = d.cat === 'it';
  let xcBtn = '';
  if (isITBld) {
    if (bld.xcEnabled) {
      rows.push(['XC-Port', '🔌 Aktiv — Premium-Verträge verfügbar']);
      const hasXcContract = bld.contractId && g.contracts.find((c) => c.id === bld.contractId)?.requiresXC;
      xcBtn = hasXcContract
        ? `<br><small style="color:#b8860b;opacity:.85">🔌 XC-Vertrag aktiv — erst Vertrag beenden</small>`
        : `<br><button onclick="xcDeactivate(${bld.id})" style="margin-top:8px;padding:6px 14px;background:#2a1b00;border:1px solid #b8860b;color:#ffd36b;cursor:pointer;border-radius:4px;">🔌 XC-Port trennen</button>`;
    } else {
      const inRange = mmrInRange(bld);
      const hasMmr = g.buildings.some((b) => b.type === 'mmr' && b.status !== 'destroyed');
      if (inRange) {
        const xcPrice = fm(xcCost(bld));
        xcBtn = `<br><button onclick="xcActivate(${bld.id})" style="margin-top:8px;padding:6px 14px;background:#1a0030;border:1px solid #9c27b0;color:#ce93d8;cursor:pointer;border-radius:4px;">🔌 XC-Port aktivieren (${xcPrice})</button>`;
      } else if (hasMmr) {
        xcBtn = `<br><small style="color:#b8860b;opacity:.85">🔌 MMR außer Reichweite — Rack näher an MMR bauen</small>`;
      }
    }
  }
  document.getElementById('modal-title').textContent = d.name;
  document.getElementById('modal-body').innerHTML =
    '<table>' +
    rows.map(([k, v]) => `<tr><td>${k}:</td><td>${v}</td></tr>`).join('') +
    '</table>' +
    upgradeBtn +
    repairBtn +
    fireBrigadeBtn +
    maintBtn +
    nocCyberBtn +
    mmrCyberBtn +
    xcBtn;
  document.getElementById('modal-bg').classList.add('open');
}

function showProgress() {
  const goalsDone = GOALS.filter((goal) => !!g.goalDone[goal.id]).length;
  const midDone = MID_GOALS.filter((goal) => !!g.midGoalDone[goal.id]).length;
  const campDone = CAMPAIGNS.filter((c) => !!g.campaignDone[c.id]).length;
  const goalsHtml = GOALS.map((goal) => {
    const done = !!g.goalDone[goal.id];
    return `<div class="goal-row${done ? ' done' : ''}"><div class="gt">${done ? '✓ ' : '○ '}${goal.label}</div><div class="gr">${done ? 'Erledigt' : 'Belohnung'} · ${fm(goal.reward)}</div></div>`;
  }).join('');
  const midHtml = MID_GOALS.map((goal) => {
    const done = !!g.midGoalDone[goal.id];
    return `<div class="goal-row${done ? ' done' : ''}"><div class="gt">${done ? '✓ ' : '○ '}${goal.label}</div><div class="gr">${done ? 'Erledigt' : 'Belohnung'} · ${fm(goal.reward)}</div></div>`;
  }).join('');
  const campHtml = CAMPAIGNS.map((c) => {
    const done = !!g.campaignDone[c.id];
    return `<div class="campaign-row${done ? ' done' : ''}"><div class="gt">${done ? '✓ ' : '○ '}${c.label}</div><div class="gr">${done ? 'Abgeschlossen' : 'Belohnung'} · ${fm(c.reward)}</div></div>`;
  }).join('');
  document.getElementById('modal-title').textContent = '🎯 Fortschritt';
  document.getElementById('modal-body').innerHTML =
    `<div style="font-size:11px;color:#6e7681;margin-bottom:8px">Kleine Ziele ${goalsDone}/${GOALS.length} · Mittlere Ziele ${midDone}/${MID_GOALS.length} · Kampagne ${campDone}/${CAMPAIGNS.length}</div>
<div style="font-size:12px;font-weight:700;color:#0e2040;margin:6px 0 2px">Kleine Ziele</div>
<div style="max-height:180px;overflow:auto;padding-right:4px">${goalsHtml || '<div class="empty-hint">Keine Ziele</div>'}</div>
<div style="font-size:12px;font-weight:700;color:#0e2040;margin:10px 0 2px">Mittlere Ziele</div>
<div style="max-height:180px;overflow:auto;padding-right:4px">${midHtml || '<div class="empty-hint">Keine mittleren Ziele</div>'}</div>
<div style="font-size:12px;font-weight:700;color:#0e2040;margin:10px 0 2px">Kampagne</div>
<div style="max-height:180px;overflow:auto;padding-right:4px">${campHtml || '<div class="empty-hint">Keine Kampagne</div>'}</div>`;
  document.getElementById('modal-bg').classList.add('open');
}

function renameDcFromInput() {
  const inp = document.getElementById('dcname-input');
  if (!inp) return;
  const oldName = sanitizeDcName(g.dcName);
  const nextName = sanitizeDcName(inp.value);
  g.dcName = nextName;
  setCompany(nextName);
  updateUI();
  closeModal();
  if (nextName !== oldName) {
    notify(`🏷 Datacenter heißt jetzt: ${nextName}`, 'good');
  } else {
    notify(`🏷 Datacenter-Name unverändert: ${nextName}`, '');
  }
}
function showRenameDcModal() {
  document.getElementById('modal-title').textContent = '🏷 Datacenter umbenennen';
  const cur = sanitizeDcName(g.dcName);
  document.getElementById('modal-body').innerHTML =
    `<div style="font-size:11px;color:#6e7681;margin-bottom:8px">Gib deinem Datacenter einen Namen (max. 28 Zeichen).</div>
     <input id="dcname-input" type="text" value="${escHtml(cur)}" maxlength="28"
       style="width:100%;padding:8px 10px;background:#0f1624;border:1px solid #3b82f6;color:#dbe7f3;border-radius:5px;font:12px monospace;box-sizing:border-box"
       placeholder="z. B. North-IX DC">
     <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px">
       <button onclick="renameDcFromInput()" style="padding:6px 10px;background:#10321f;border:1px solid #2ea043;color:#b7f7c7;border-radius:5px;cursor:pointer">💾 Übernehmen</button>
     </div>`;
  document.getElementById('modal-bg').classList.add('open');
  setTimeout(() => {
    const e = document.getElementById('dcname-input');
    if (e) {
      e.focus();
      e.select();
    }
  }, 20);
}

function showDeveloperOptions() {
  const perfLabel = g.perfOverlay ? 'aus' : 'an';
  const blockerLabel = g.debugShowBlocker ? 'aus' : 'an';
  const techIntentLabel = g.debugShowTechIntent ? 'aus' : 'an';
  const fireTune = fireTuneSnapshot();
  document.getElementById('modal-title').textContent = '🛠 Entwickler-Optionen';
  document.getElementById('modal-body').innerHTML =
    `<div style="font-size:11px;color:#8b949e;margin-bottom:8px">
      Werkzeuge für Debug, Analyse und Import/Export. Für normales Spielen nicht nötig.
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button onclick="copyStateDump()" style="padding:6px 10px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;border-radius:5px;cursor:pointer">📋 State-Dump kopieren</button>
      <button onclick="showJsonImportModal()" style="padding:6px 10px;background:#0b2a4e;border:1px solid #3b82f6;color:#b9d8ff;border-radius:5px;cursor:pointer">🧪 JSON laden</button>
      <button onclick="g.perfOverlay=!g.perfOverlay;showDeveloperOptions();notify('Performance-Overlay '+(g.perfOverlay?'aktiv':'aus'),'')" style="padding:6px 10px;background:#111d2a;border:1px solid #3d6080;color:#c5d9ef;border-radius:5px;cursor:pointer">📊 Perf-Overlay ${perfLabel}</button>
      <button onclick="g.debugShowBlocker=!g.debugShowBlocker;showDeveloperOptions();notify('🧭 Blocker-Hinweis '+(g.debugShowBlocker?'an':'aus'),'')" style="padding:6px 10px;background:#111d2a;border:1px solid #3d6080;color:#c5d9ef;border-radius:5px;cursor:pointer">🧭 Blocker-Hinweis ${blockerLabel}</button>
      <button onclick="g.debugShowTechIntent=!g.debugShowTechIntent;showDeveloperOptions();notify('🧪 NOC-Tech-Overlay '+(g.debugShowTechIntent?'an':'aus'),'')" style="padding:6px 10px;background:#111d2a;border:1px solid #3d6080;color:#c5d9ef;border-radius:5px;cursor:pointer">🧪 NOC-Tech-Overlay ${techIntentLabel}</button>
      <button onclick="showSaveSlots('both')" style="padding:6px 10px;background:#173250;border:1px solid #3b82f6;color:#b9d8ff;border-radius:5px;cursor:pointer">💾 Speicherstände</button>
    </div>
    <div style="margin-top:12px;padding:10px;border:1px solid rgba(63,185,80,.28);background:#0d1712;border-radius:6px">
      <div style="font-size:11px;color:#b7e6c0;margin-bottom:8px"><b>🔥 Fire Tuning (Live)</b> · wirkt sofort auf NOC-Löschung</div>
      <label style="display:block;font-size:10px;color:#9ec6a6;margin:0 0 4px">Normal <span id="fire-tune-normal-val">${fireTune.normal.toFixed(4)}</span></label>
      <input id="fire-tune-normal" type="range" min="0.0015" max="0.0200" step="0.0001" value="${fireTune.normal}" oninput="applyFireTune('normal',this.value)" style="width:100%">
      <label style="display:block;font-size:10px;color:#9ec6a6;margin:8px 0 4px">Manuell priorisiert <span id="fire-tune-manual-val">${fireTune.manual.toFixed(4)}</span></label>
      <input id="fire-tune-manual" type="range" min="0.0020" max="0.0300" step="0.0001" value="${fireTune.manual}" oninput="applyFireTune('manual',this.value)" style="width:100%">
      <label style="display:block;font-size:10px;color:#9ec6a6;margin:8px 0 4px">Kritische Energieanlage Multiplikator <span id="fire-tune-critical-val">${fireTune.critical.toFixed(2)}</span></label>
      <input id="fire-tune-critical" type="range" min="0.20" max="1.40" step="0.01" value="${fireTune.critical}" oninput="applyFireTune('critical',this.value)" style="width:100%">
      <div style="display:flex;justify-content:flex-end;margin-top:8px">
        <button onclick="resetFireTuneDefaults()" style="padding:5px 9px;background:#15241a;border:1px solid #2b6a3f;color:#9dd9aa;border-radius:5px;cursor:pointer">Defaultwerte laden</button>
      </div>
    </div>
    <div style="margin-top:10px;font-size:10px;color:#6e7681">
      Dev-Shortcuts: F6 2.5D · F7 Perf · F8 NOC-Tech-Overlay · F9 Debugmenü · F10 Messmodus · F11/Shift+F11 Cache · F12 SpriteCache · Strg+Shift+D Dump
    </div>`;
  renderFireTuneLabels();
  document.getElementById('modal-bg').classList.add('open');
}

function showBank() {
  const loans = g.bankLoans || 0;
  const perLoan = bankRepayPerLoan();
  const debt = bankDebtTotal();
  const canTakeLoan = loans < BANK_MAX_LOANS;
  const canRepayOne = loans > 0 && g.money >= perLoan;
  const body = `<table>
  <tr><td>Kreditpaket:</td><td>${fm(BANK_LOAN_AMOUNT)}</td></tr>
  <tr><td>Max. offene Kredite:</td><td>${BANK_MAX_LOANS}</td></tr>
  <tr><td>Zins:</td><td>${Math.round(BANK_LOAN_INTEREST * 100)}% (fix)</td></tr>
  <tr><td>Rueckzahlung je Paket:</td><td>${fm(perLoan)}</td></tr>
  <tr><td>Offene Kredite:</td><td>${loans}</td></tr>
  <tr><td>Restschuld gesamt:</td><td>${fm(debt)}</td></tr>
  <tr><td>Kapital:</td><td>${fm(g.money)}</td></tr>
</table>
<div style="margin-top:10px;color:#6e7681;font-size:11px">Kredit ist sofort verfuegbar. Zins wird einmalig bei Rueckzahlung berechnet.</div>
<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
  <button class="ba" style="padding:6px 10px" onclick="takeBankLoan()" ${canTakeLoan ? '' : 'disabled'}>${canTakeLoan ? '+ ' + fm(BANK_LOAN_AMOUNT) + ' aufnehmen' : 'Bereits Kredit aktiv'}</button>
  <button class="bank-btn" onclick="repayBankLoan(1)" ${canRepayOne ? '' : 'disabled'}>${canRepayOne ? '' : '⛔ '}1 Kredit tilgen (${fm(perLoan)})</button>
</div>`;
  document.getElementById('modal-title').textContent = '🏦 Bank';
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-bg').classList.add('open');
}

function takeBankLoan() {
  if ((g.bankLoans || 0) >= BANK_MAX_LOANS) {
    notify(`🏦 Maximal ${BANK_MAX_LOANS} Kredit gleichzeitig erlaubt`, 'bad');
    showBank();
    return;
  }
  g.money += BANK_LOAN_AMOUNT;
  g.bankLoans = (g.bankLoans || 0) + 1;
  notify(`🏦 Kredit aufgenommen: +${fm(BANK_LOAN_AMOUNT)} · Rueckzahlung ${fm(bankRepayPerLoan())}`, 'good');
  updateUI();
  showBank();
}

function repayBankLoan(count = 1) {
  const loans = g.bankLoans || 0;
  const n = Math.max(1, Math.min(count, loans));
  if (n <= 0) {
    notify('Keine offenen Kredite', '');
    return;
  }
  const need = bankRepayPerLoan() * n;
  if (g.money < need) {
    notifyInsufficientFunds(need, 'Kreditrueckzahlung');
    return;
  }
  g.money -= need;
  g.bankLoans = loans - n;
  notify(`🏦 ${n} Kredit${pl(n > 1, 'e')} getilgt · −${fm(need)}`, 'good');
  updateUI();
  showBank();
}

function setIntroAuto(v) {
  g.introAuto = !!v;
  writeIntroAutoPref(g.introAuto);
  notify(g.introAuto ? 'ℹ Intro wird beim Start angezeigt' : 'ℹ Intro-Autostart deaktiviert', '');
}

function setBeginnerHints(v) {
  g.beginnerHints = !!v;
  writeBeginnerHintsPref(g.beginnerHints);
  notify(g.beginnerHints ? '💡 Einsteiger-Hinweise aktiv' : '💡 Einsteiger-Hinweise aus', '');
  updateUI();
}
function setKidsNoCyber(v) {
  g.kidsNoCyber = !!v;
  if (g.kidsNoCyber && g.cyberRaids && g.cyberRaids.length) g.cyberRaids.length = 0;
  notify(g.kidsNoCyber ? '🛡 Kids: Cyberangriffe aus' : '💻 Kids: Cyberangriffe an', '');
  updateUI();
}
function setKidsNoMaintFailures(v) {
  g.kidsNoMaintFailures = !!v;
  notify(g.kidsNoMaintFailures ? '🛠 Kids: Wartungs-Ausfälle aus' : '🛠 Kids: Wartungs-Ausfälle an', '');
  updateUI();
}
function setKidsFunMoments(v) {
  g.kidsFunMoments = !!v;
  notify(g.kidsFunMoments ? '🎉 Kids-Momente an' : '🎉 Kids-Momente aus', '');
  updateUI();
}

function updateKidsMilestones() {
  if (!isKidsDifficulty()) return;
  if (!g.kidsMilestonesDone) g.kidsMilestonesDone = {};
  const done = g.kidsMilestonesDone;
  const grant = (id, label, reward) => {
    if (done[id]) return;
    done[id] = true;
    g.money += reward;
    notify(`🌟 Kids-Mission: ${label} · +${fm(reward)}`, 'good');
    showBanner(`🌟 ${label}`, '#58a6ff', 80);
  };
  if (Object.keys(g.floor).length >= 12) grant('floor12', 'Baumeister: 12 UF-Kacheln', 1200);
  if (g.buildings.some((b) => B[b.type].powerGen)) grant('power', 'Strom steht', 1500);
  if (g.buildings.some((b) => B[b.type].cooling)) grant('cool', 'Kühlung aktiv', 1500);
  if (g.buildings.some((b) => b.type === 'noc')) grant('noc', 'NOC gebaut', 2200);
  if (g.buildings.some((b) => b.type === 'mmr')) grant('mmr', 'MMR gebaut', 2800);
  if (g.contracts.length >= 1) grant('contract1', 'Erster Kunde', 2600);
  if (g.contracts.length >= 3) grant('contract3', 'Drei Kunden', 3200);
}

function closeModal() {
  if (g.introRequireNewGame) {
    notify('🎓 Intro abgeschlossen: Bitte „Neues Spiel jetzt starten“ wählen.', '');
    return;
  }
  const showNewGameNow = _showNewGameAfterIntroClose === true;
  _showNewGameAfterIntroClose = false;
  document.getElementById('modal-bg').classList.remove('open');
  _modalConfirmOnYes = null;
  resetModalChrome();
  resumeMenu();
  if (showNewGameNow) {
    newGameConfirm();
  }
}

function showTileInfo(tx, ty) {
  const k = `${tx},${ty}`;
  const hasFloor = !!g.floor[k],
    hasP = !!g.pWire[k],
    hasC = !!g.cWire[k],
    hasB = !!g.bWall[k],
    hasD = !!g.bDuct[k];
  const toneMap = { light: 'Hellgrau', neutral: 'Grau', blue: 'Blau', green: 'Grün', pink: 'Pink' };
  const floorTone = toneMap[normalizeFloorToneKey((g.floorTone && g.floorTone[k]) || 'neutral')] || 'Neutral';
  const rows = [
    ['Kachel', `${tx}, ${ty}`],
    ['Doppelboden', hasFloor ? 'Ja' : 'Nein'],
    ['Bodenfarbe', hasFloor ? floorTone : '—'],
    ['Stromtrasse', hasP ? (g.pExt.has(k) ? 'Aktiv verbunden' : 'Verlegt, aber ohne Versorgung') : 'Nein'],
    ['Klimaplatte', hasC ? (g.cExt.has(k) ? 'Aktiv verbunden' : 'Verlegt, aber ohne Versorgung') : 'Nein'],
    ['Brandwand', hasB ? 'Ja' : 'Nein'],
    ['Durchführung', hasD ? 'Ja' : 'Nein'],
  ];
  document.getElementById('modal-title').textContent = 'Kachel-Info';
  document.getElementById('modal-body').innerHTML =
    '<table>' + rows.map(([a, b]) => `<tr><td>${a}:</td><td>${b}</td></tr>`).join('') + '</table>';
  document.getElementById('modal-bg').classList.add('open');
}

// ═══════════════════════════════════════════════════════
//  SPEED + NOTIFY
// ═══════════════════════════════════════════════════════
function cycleDifficulty() {
  if (introModeActive()) {
    notify('🎓 Intro läuft: Schwierigkeit bleibt vorübergehend auf Kids.', '');
    return;
  }
  const order = ['kids', 'standard'];
  const i = order.indexOf(g.difficulty);
  const baseIdx = i >= 0 ? i : 1; // unbekannte alte Schwierigkeit -> Standard
  g.difficulty = order[(baseIdx + 1) % order.length];
  if (isKidsDifficulty()) {
    g.powerEventMult = 1;
    g.powerEventMonths = 0;
    g.macroEventCooldown = 0;
    updateKidsMilestones();
  }
  if (isBeginnerDifficulty() && !g.beginnerHints) {
    g.beginnerHints = true;
    writeBeginnerHintsPref(true);
  }
  const d = difficultyCfg();
  notify(
    `🎚 Schwierigkeit: ${d.name} (SLA ${d.slaBase} Mo · Event x${d.eventMult.toFixed(2)})${isBeginnerDifficulty() ? ' · entspannt / Einsteiger' : ''}`,
    'good',
  );
  updateUI();
}

const notifQ = [];
let _msgLogView = [];
let _jumpFlash = { id: null, x: -1, y: -1, until: 0 };
const NOTIFY_DEDUPE_MS = 4500;
const _notifyLastAt = new Map();
function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
function bldAtTile(x, y) {
  return (
    g.buildings.find((b) => {
      const d = B[b.type];
      return x >= b.x && x < b.x + d.w && y >= b.y && y < b.y + d.h;
    }) || null
  );
}
function startJumpFlash(x, y) {
  const bld = bldAtTile(x, y);
  _jumpFlash = {
    id: bld ? bld.id : null,
    x,
    y,
    until: performance.now() + 1200,
  };
}
function extractMessageCoord(msg) {
  const s = String(msg || '');
  // Neues Koordinatenschema: Z:<y> S:<x>
  let m = s.match(/Z:\s*(-?\d+)\s*S:\s*(-?\d+)/i);
  if (m) return { x: +m[2], y: +m[1] };
  // Fallback: x:/y:
  m = s.match(/x:\s*(-?\d+)\s*y:\s*(-?\d+)/i);
  if (m) return { x: +m[1], y: +m[2] };
  // Legacy-Fallback "(x,y)"
  m = s.match(/\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/);
  if (m) return { x: +m[1], y: +m[2] };
  return null;
}
function centerViewOnTile(x, y) {
  if (studio.iso) {
    centerIso(x + 0.5, y + 0.5);
    return;
  }
  const cx = (x + 0.5) * TILE;
  const cy = (y + 0.5) * TILE;
  const maxL = Math.max(0, canvas.width - canvasWrap.clientWidth);
  const maxT = Math.max(0, canvas.height - canvasWrap.clientHeight);
  canvasWrap.scrollLeft = clamp(Math.round(cx - canvasWrap.clientWidth / 2), 0, maxL);
  canvasWrap.scrollTop = clamp(Math.round(cy - canvasWrap.clientHeight / 2), 0, maxT);
}
function jumpToMessageCoord(msg) {
  const pos = extractMessageCoord(msg);
  if (!pos) return false;
  if (pos.x < 0 || pos.y < 0 || pos.x >= GW || pos.y >= GH) return false;
  centerViewOnTile(pos.x, pos.y);
  startJumpFlash(pos.x, pos.y);
  g.hx = pos.x;
  g.hy = pos.y;
  updateUI();
  return true;
}
function jumpToLogMsg(i) {
  const it = _msgLogView[i];
  if (!it) return;
  if (it.jump && Number.isFinite(it.jump.x) && Number.isFinite(it.jump.y)) {
    centerViewOnTile(it.jump.x, it.jump.y);
    startJumpFlash(it.jump.x, it.jump.y);
    g.hx = it.jump.x;
    g.hy = it.jump.y;
    updateUI();
  } else {
    jumpToMessageCoord(it.msg);
  }
  closeModal();
}
function clearMessageLog() {
  g.msgLog = [];
  closeModal();
  notify('🧹 Nachrichten-Log geleert', '', { log: false });
}
function showMessageLog() {
  const items = (g.msgLog || []).slice().reverse();
  _msgLogView = items;
  const rows = items
    .map((it, idx) => {
      const col = it.type === 'bad' ? 'var(--bad)' : it.type === 'good' ? 'var(--accent)' : 'var(--text)';
      const canJump =
        !!(it.jump && Number.isFinite(it.jump.x) && Number.isFinite(it.jump.y)) ||
        !!extractMessageCoord(it.msg);
      const jumpAttr = canJump ? `onclick="jumpToLogMsg(${idx})" title="Zu Position springen"` : '';
      const rowStyle = canJump
        ? 'padding:6px 0;border-bottom:1px solid #d7e0eb;cursor:pointer'
        : 'padding:6px 0;border-bottom:1px solid #d7e0eb';
      return `<div ${jumpAttr} style="${rowStyle}">
      <div style="font-size:10px;color:#6e7681">${escHtml(it.date || '')}</div>
      <div style="font-size:11px;color:${col};line-height:1.35">${escHtml(it.msg)}</div>
    </div>`;
    })
    .join('');
  document.getElementById('modal-title').textContent = '✉ Nachrichten';
  document.getElementById('modal-body').innerHTML =
    `<div style="font-size:11px;color:#6e7681;margin-bottom:8px">Neueste Meldung oben · Meldungen mit Koordinaten zeigen den Ort auf der Karte.</div>
     <div style="max-height:320px;overflow:auto;padding-right:4px">${rows || '<div class="empty-hint">Noch keine Nachrichten</div>'}</div>
     <div style="display:flex;gap:8px;margin-top:10px">
       <button onclick="clearMessageLog()" style="padding:6px 10px;background:#2a1b00;border:1px solid #b8860b;color:#ffd36b;border-radius:5px;cursor:pointer">Log leeren</button>
     </div>`;
  document.getElementById('modal-bg').classList.add('open');
}
function notify(msg, type = '', opts = {}) {
  const msgStr = String(msg);
  const dedupeKey = String(opts.dedupeKey || msgStr);
  const nowTs = Date.now();
  if (!opts.force) {
    const last = _notifyLastAt.get(dedupeKey) || 0;
    if (nowTs - last < NOTIFY_DEDUPE_MS) return;
  }
  if (_notifyLastAt.size > 128)
    for (const [k, t] of _notifyLastAt) if (nowTs - t > NOTIFY_DEDUPE_MS) _notifyLastAt.delete(k);
  _notifyLastAt.set(dedupeKey, nowTs);

  if (opts.log !== false) {
    const entry = {
      msg: msgStr,
      type: type || '',
      date: `${fDate()} · ${new Date().toLocaleTimeString(numLocale(), { hour: '2-digit', minute: '2-digit' })}`,
    };
    if (opts.jump && Number.isFinite(opts.jump.x) && Number.isFinite(opts.jump.y)) {
      entry.jump = { x: opts.jump.x | 0, y: opts.jump.y | 0 };
    }
    g.msgLog.push(entry);
    if (g.msgLog.length > MSG_LOG_MAX) g.msgLog.splice(0, g.msgLog.length - MSG_LOG_MAX);
  }
  if (!studio.ready || silentMessage(msgStr, type)) return;
  const area = document.getElementById('notif-area');
  const d = document.createElement('div');
  d.className = 'notif' + (type ? ' ' + type : '');
  d.textContent = cleanText(msgStr);
  const hasJump = opts.jump && Number.isFinite(opts.jump.x) && Number.isFinite(opts.jump.y);
  const canJump = hasJump || !!extractMessageCoord(msgStr);
  if (canJump) {
    d.style.cursor = 'pointer';
    d.title = 'Zu Position springen';
    d.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (hasJump) {
        centerViewOnTile(opts.jump.x, opts.jump.y);
        startJumpFlash(opts.jump.x, opts.jump.y);
        g.hx = opts.jump.x;
        g.hy = opts.jump.y;
        updateUI();
      } else {
        jumpToMessageCoord(msgStr);
      }
    });
  }
  area.appendChild(d);
  notifQ.push(d);
  while (notifQ.length > 3) {
    const old = notifQ.shift();
    if (old.parentNode) old.parentNode.removeChild(old);
  }
  setTimeout(() => {
    if (d.parentNode) d.parentNode.removeChild(d);
  }, 4500);
}

// ═══════════════════════════════════════════════════════
//  RANDOM EVENTS
// ═══════════════════════════════════════════════════════
function spawnEmergencyOffer() {
  if (g.offers.length >= 3) return;
  const base = _buildOffer(_rc(CTEMPLATES));
  const eo = {
    ...base,
    id: g.idCtr++,
    name: `🚨 ${base.name} (DRINGEND)`,
    months: Math.min(base.months, 12),
    perMonth: Math.round((base.perMonth * 1.6) / 100) * 100,
    expiresIn: 1,
  };
  g.offers.push(eo);
  g.lastOfferSpawnAt = Date.now();
  updateOffersUI();
  notify(`🚨 Notfall-Anfrage: ${eo.name} · ${fm(eo.perMonth)}/Mo · läuft in 1 Mo ab!`, 'good');
}

function maybeRandomEvent() {
  if (introModeActive()) return; // Intro: keine Makro-Schocks
  if (isKidsDifficulty()) return; // Kids: keine Makro-Schocks (z.B. Strompreis-Hikes)
  if (g.macroEventCooldown > 0) return;
  // Keine Makro-Ereignisse ohne operatives Geschaeft
  if (!g.buildings.some((b) => B[b.type].cat === 'it' && b.contractId)) return;

  const t = tariffCfg();
  const pStress = Math.min(1, pCap() > 0 ? pUsed() / pCap() : 0);
  const cStress = Math.min(1, cCap() > 0 ? cUsed() / cCap() : 0);
  const downRatio = Math.min(
    1,
    g.buildings.filter((b) => b.contractId && b.status && b.status !== 'ok').length /
      Math.max(1, g.contracts.length),
  );
  const satAvg = g.contracts.length
    ? g.contracts.reduce((s, c) => s + (c.satisfaction ?? 100), 0) / g.contracts.length
    : 100;
  const satStress = Math.max(0, (75 - satAvg) / 75);
  const rev = mRev(),
    exp = mExp(),
    prof = rev - exp;
  const runway = runwayMonths(prof);
  const reserveStress = Math.max(0, 1 - Math.min(1, runway / 6));
  const avgAge = g.buildings.length
    ? g.buildings.reduce((s, b) => s + (b.age || 0), 0) / g.buildings.length
    : 0;
  const ageStress = Math.min(1, avgAge / 24);
  // Ereigniswahrscheinlichkeit an operative Qualität koppeln:
  // hohe Last + viele Störungen + geringe Reserve + alte Flotte => mehr Markt-/Betriebsstress.
  const stress = Math.min(
    1,
    0.3 * Math.max(pStress, cStress) +
      0.25 * downRatio +
      0.2 * satStress +
      0.15 * reserveStress +
      0.1 * ageStress,
  );
  const chance =
    (0.06 + stress * 0.12) * t.eventRiskMult * difficultyCfg().eventMult * (g.testingMode ? 0.45 : 1);
  if (Math.random() > chance) return;

  const pue = pueVal();
  const negWeight = 0.35 + stress * 0.5;
  const posWeight = 0.25 + (pue && pue < 1.75 ? 0.2 : 0);
  const marketWeight = 0.4;
  const total = negWeight + posWeight + marketWeight;
  const roll = Math.random() * total;

  if (roll < negWeight) {
    const badRoll = Math.random();
    if (badRoll < 0.45) {
      const months = Math.random() < 0.5 ? 1 : 2;
      const mult = 1.12 + Math.random() * 0.16;
      g.powerEventMult = Math.max(g.powerEventMult, parseFloat(mult.toFixed(2)));
      g.powerEventMonths = Math.max(g.powerEventMonths, months);
      notify(
        `⚡ Strommarktkrise: Preis +${Math.round((mult - 1) * 100)}% für ${months} Monat(e) — effiziente Anlagen leiden weniger.`,
        'bad',
      );
      sfxEventBad();
      showBanner(`⚡ Strompreis steigt (+${Math.round((mult - 1) * 100)}%)`, '#f85149', 90);
      spawnBurst(canvas.width / 2, canvas.height / 2, '#f85149', 20);
    } else {
      const months = Math.random() < 0.55 ? 2 : 3;
      const severity = parseFloat((0.12 + Math.random() * 0.14).toFixed(2));
      g.heatWaveMonths = Math.max(g.heatWaveMonths, months);
      g.heatWaveSeverity = Math.max(g.heatWaveSeverity, severity);
      notify(`🌡 Hitzewelle: Kühlkosten steigen für ${months} Monat(e) — gute PUE federt das ab.`, 'bad');
      sfxEventBad();
      showBanner('🌡 Hitzewelle — Energiekosten steigen', '#e67e22', 80);
      spawnBurst(canvas.width / 2, canvas.height / 2, '#e67e22', 16);
    }
  } else if (roll < negWeight + marketWeight) {
    if (Math.random() < 0.55) {
      spawnEmergencyOffer();
      showBanner('🚨 Notfall-Anfrage eingetroffen!', '#ffd700', 80);
    } else {
      notify('📰 Großkunde prüft euren Standort — freie Kapazität wirkt positiv.', '');
      showBanner('📰 Standort im Fokus', '#ffd700', 80);
    }
  } else {
    if (pue && pue < 1.8 && Math.random() < 0.65) {
      const bonus = Math.round(7000 + Math.random() * 10000);
      g.money += bonus;
      notify(`🌱 PUE-Bonus! Effizienz ${pue.toFixed(2)} — +${fm(bonus)}`, 'good');
      sfxEventGood();
      showBanner(`🌱 PUE-Bonus +${fm(bonus)}`, '#3fb950', 90);
      spawnBurst(canvas.width / 2, canvas.height / 2, '#3fb950', 18);
      updateUI();
    } else {
      const discount = Math.round(4500 + Math.random() * 9000);
      g.money += discount;
      notify(`🔧 Wartungsrabatt gutgeschrieben: +${fm(discount)}`, 'good');
      sfxEventGood();
      showBanner(`🔧 Rabatt +${fm(discount)}`, '#58a6ff', 80);
      spawnBurst(canvas.width / 2, canvas.height / 2, '#58a6ff', 14);
      updateUI();
    }
  }
  g.macroEventCooldown = 2 + Math.floor(Math.random() * 3);
}

// ═══════════════════════════════════════════════════════
//  MAIN LOOP + INIT
// ═══════════════════════════════════════════════════════
function init() {
  buildUI();
  const mode = nextStart();
  const loaded = !mode && tryAutoLoadGame();
  if (!loaded) startCampus(mode || { site: 'alpine', layout: 'ready', difficulty: 'standard' });
  applyTheme(g.uiTheme);
  studio.ready = true;
  resetView();
  updateUI();
  if (!welcomed()) showWelcome();
  setTimeout(() => {
    setInterval(() => {
      if (stopped()) return;
      if (g.offers.length >= demandOfferCap()) return;
      const now = Date.now();
      if (now - g.lastOfferSpawnAt < Math.min(g.offers.length ? Infinity : 8000, effectiveOfferInterval()))
        return;
      spawnOffer();
      g.lastOfferSpawnAt = now;
    }, 2000);
    // Sales-Office Countdown-Tick: 500ms — Countdowns aktualisieren + verpasste Angebote nachholen
    setInterval(() => {
      if (stopped()) return;
      const now = Date.now();
      let needFullRender = false;
      const so = activeSalesOffice();
      for (const o of [...g.offers]) {
        if (o.renewal) continue;
        if (o.autoAcceptAt) {
          if (now >= o.autoAcceptAt) {
            delete o.autoAcceptAt;
            if (so?.salesMode === 'all' && isOfferAcceptableNow(o)) {
              notify(`📋 Sales Office: ${normalizeCustomerName(o.name)} automatisch angenommen`, 'good');
              acceptOffer(o.id);
            }
            needFullRender = true;
          } else {
            // Nur Countdown-Anzeige in-place aktualisieren
            const sec = Math.max(0, Math.ceil((o.autoAcceptAt - now) / 1000));
            const pct = Math.round((1 - sec / 10) * 100);
            const secEl = document.getElementById(`auto-sec-${o.id}`);
            const barEl = document.getElementById(`auto-bar-fill-${o.id}`);
            if (secEl) secEl.textContent = sec + 's';
            if (barEl) barEl.style.width = pct + '%';
          }
        } else if (so && so.salesMode === 'all' && isOfferAcceptableNow(o)) {
          // Angebot ohne Countdown das jetzt annehmbar ist (z.B. nach Load oder Kapazität frei)
          o.autoAcceptAt = now + 10000;
          needFullRender = true;
        }
      }
      if (needFullRender) updateOffersUI();
    }, 500);
  }, 3000);
  requestAnimationFrame(frame);
}
