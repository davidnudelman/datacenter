const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('path'),
  url = require('url');
(async () => {
  const browser = await chromium.launch({ channel: process.env.EDGE ? 'msedge' : 'chrome', headless: true }),
    p = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true });
  p.setDefaultTimeout(3000);
  let errors = [];
  const ev = (s) => p.evaluate(s);
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.stack);
  });
  p.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 200));
  });
  // Skip the first-launch prompt. Selectors below use the German UI text.
  await p.addInitScript(() => {
    if (localStorage.getItem('campusWelcomed')) return;
    localStorage.setItem('campusWelcomed', '1');
    localStorage.setItem('campusLang', 'de');
  });
  await p.goto(url.pathToFileURL(path.resolve(__dirname, '../index.html')).href);
  await p.waitForTimeout(360);
  const test = async (s, msg) => {
    const a = await ev(s);
    assert.ok(a, msg + ' ' + s);
    console.log('PASS', msg);
  };
  await p.locator('#s0').tap();
  await test('g.paused&&!!mixer&&_ac.state==="running"', 'touch pause & audio context');
  await ev('speed(3000);saveGame(2);sign(39);sign(40);startPath(0);suggestPath();runPath()');
  await test("g.campus.active?.ids.length===3&&freeIT('rack',false).length===1", 'reservation blocks sale');
  await ev(`(()=>{let b=byId(g.campus.active.ids[0]);demolish(b.x,b.y);})()`);
  await test('g.campus.active.ids.every(id=>!!byId(id))', 'reserved demolition blocked');
  await ev('g.lastTick=0;tick(performance.now()+5000);speed(0);');
  console.log(
    await ev(
      "[g.campus.done,freeIT('rack',false).length,g.contracts.every(contractResilience),mRev()-mExp(),g.reliabilityStreak]",
    ),
  );
  await ev(
    `execPlan('rack',getDragPlan('rack',6,12,12,12));speed(3000);for(let i=0;i<2;i++){startPath(0);suggestPath();runPath();g.lastTick=0;tick(performance.now()+5000)}`,
  );
  console.log(await ev('[g.campus.done,g.campus.won,g.reliabilityStreak,g.lastReport.profit]'));
  await ev('sign(g.offers.find(o=>o.special).id);g.lastTick=0;tick(performance.now()+5000)');
  await test('g.campus.won&&studio.menuFrozen', 'natural site victory via research repeat contract');
  await ev('closeModal();loadGame(2);startPowerOutage(1)');
  await test("currentPowerMode()==='ups-bridge'&&pCap()===120&&pUsed()<pCap()", 'UPS bridge');
  await ev('updatePowerOutage(g.generatorSyncMs+1)');
  await test("currentPowerMode()==='nea-online'&&pCap()===300", 'generator pickup');
  await ev('updatePowerOutage(g.gridOutageMs+1);triggerCoolingUnitFailure();');
  await test(
    "currentPowerMode()==='grid'&&g.buildings.some(b=>b.status==='broken')",
    'grid recovery and cooling fault',
  );
  await ev(
    "loadGame(2);debugIgniteBuilding(g.buildings.find(o=>o.type==='rack'),{autoDispatch:true});updateFire(50);speed(0);saveGame(3)",
  );
  await test("g.buildings.some(b=>b.status==='fire')&&validSave(serializeState())", 'fire snapshot');
  await ev('loadGame(2);loadGame(3)');
  await test("g.buildings.some(b=>b.status==='fire')", 'fire reload');
  await ev('speed(30000);for(let i=0;i<400;i++){updateFire(50);updateTechs(50)}speed(0)');
  await test("!g.buildings.some(b=>b.status==='fire')", 'fire cleared');
  await ev(
    "loadGame(2);speed(0);g.unlockedW=72;g.unlockedH=44;g.money=2e7;execPlan('floor',getDragPlan('floor',0,0,71,43));resetView();",
  );
  console.log(
    '1200 rack placement ms',
    await ev(
      "(()=>{let t=performance.now();execPlan('rack',getDragPlan('rack',21,1,60,30));return Math.floor(performance.now()-t)})()",
    ),
  );
  await p.waitForTimeout(600);
  await test('g.buildings.length>=1236&&scene.cache.width>0', 'large site');
  await ev('speed(30000)');
  await p.waitForTimeout(900);
  console.log('large site fps', await ev('_perfFps'));
  await ev('saveGame(5);loadGame(2);loadGame(5);');
  await test('g.buildings.length>=1236', 'large site roundtrip');
  await ev('loadGame(2);speed(0);');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('#mob-market').tap();
  await p.locator('.card .primary').first().tap();
  await test('g.contracts.length===2', 'touch contract');
  await p.locator('#mob-build').tap();
  await p.locator('[data-t="rack"]').tap();
  const xy = await ev(
    '[scene.tx+scene.zoom*vx(14.5,12.5),world.getBoundingClientRect().top+scene.ty+scene.zoom*vy(14.5,12.5)]',
  );
  await p.touchscreen.tap(...xy);
  await test('g.buildings.length===37', 'touch placement');
  await p.locator('#menu-button').tap();
  await p.locator('#modal-body button:has-text("Neues Spiel")').tap();
  assert.equal(await p.locator('#start-type').inputValue(), 'blank');
  const reloaded = p.waitForEvent('load');
  await p.locator('#modal-body button.primary').tap();
  await reloaded;
  await p.waitForFunction('studio.ready');
  await test('g.buildings.length===0&&!!getRawSaveForSlot(2)', 'restart retains saves');
  await ev("setLang('en');showTopMenu()");
  await test("$('modal-body').innerText.includes('New game')&&$('modal-title').textContent==='Datacenter Manager'", 'english menu');
  await ev("setLang('de');showTopMenu()");
  await test("$('modal-body').innerText.includes('Neues Spiel')", 'german menu restored');
  console.log('ERRORS', errors);
  await browser.close();
  process.exitCode = errors.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
