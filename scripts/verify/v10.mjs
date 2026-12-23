// Runs against an isolated preview with built-in check data. DB_NAME must
// match its VITE_MOMENTUM_DB. No account, camera or third-party requests.
import { launch, onboard, setLanguage, clipped, smallTargets, wordsPastButton, textContrast, DB } from './lib.mjs';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const url=process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const widths=(process.env.WIDTHS ?? '320,360,393,430,768').split(',').map(Number);
const out=process.env.SHOTS;
if(out) mkdirSync(out,{recursive:true});
const browser=await launch({args:['--disable-webgl']});
let errors=0, checks=0;
async function probe(width,lang) {
  const height=({320:568,360:740,393:852,430:932,768:1024})[width] ?? 852;
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,timezoneId:'Europe/Zurich',locale:'de-CH',reducedMotion:width===360?'reduce':'no-preference'});
  await ctx.clock.setSystemTime(new Date('2026-12-22T12:00:00+01:00'));
  const page=await ctx.newPage();
  const name=width+'-'+lang;
  page.setDefaultTimeout(10000);
  const wait=(n=480)=>page.waitForTimeout(n);
  const select=s=>page.locator(s).first();
  const tap=async s=>{await select(s).tap();await wait()};
  const field=async (el,value)=>{await el.tap();await el.fill(String(value));await el.blur();await wait(160)};
  const shot=async n=>out && await page.screenshot({path:out+'/'+name+'-'+n+'.png'});
  const test=(n,ok,details='')=>{checks++;if(!ok){errors++;console.log('FAIL',name,n,JSON.stringify(details).slice(0,400))}else console.log('PASS',name,n)};
  const wipe=async()=>{await page.reload();await select('.home .areas').waitFor();await wait(800)};
  page.on('pageerror',e=>test('runtime',false,e.message));
  if(process.env.TRACE){
    page.on('console',m=>{if(m.text().startsWith('gesture:'))console.log(m.text())});
    await page.addInitScript(()=>{
      for (const event of ['popstate','hashchange','touchstart','touchend','click'])
        addEventListener(event,e=>console.log('gesture:',event,location.hash,e.touches?.[0]?.clientX,e.target.className,history.length),true);
    });
  }
  const dev=await ctx.newCDPSession(page);
  const drag=async(x,y,x2,y2)=>{
    for(let i=0;i<=14;i++){
      await dev.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+i*(x2-x)/14,y:y+i*(y2-y)/14,id:1}]});
      await wait(24);
    }
    await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await wait(850);
  };
  async function look(key){
    await wait(400);
    await shot(key);
    const cut=await clipped(page);
    const small=await smallTargets(page,{width:44,height:44});
    const words=await wordsPastButton(page);
    const wide=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
    test(key+' layout',!wide&&!cut.length&&!words.length,{cut,words,wide});
    test(key+' touch',!small.length,small);
    if(process.env.PIXELS==='1'){
      const text=await textContrast(page);
      const below=text.filter(r=>r.ratio<(r.large?3:4.5)).map(r=>[r.text,r.ratio,r.className]);
      test(key+' contrast',!below.length&&text.length,below);
    }
  }
  try{
    await page.goto(url,{waitUntil:'networkidle'});
    await onboard(page);
    await page.getByRole('button',{name:'Einstellungen',exact:true}).tap();
    await page.getByText('Prüfdaten laden').tap();
    await page.getByRole('button',{name:'Ersetzen',exact:true}).tap();
    await page.getByText('Prüfdaten geladen.').waitFor({timeout:18000});
    await tap('.settings-place .stage-header .stage-button');
    await select('.home .areas').waitFor();
    if(lang==='en')await setLanguage(page,'en');
    await page.goto(url+'?test=home',{waitUntil:'networkidle'});
    await select('.home .areas').waitFor();await wait();
    await look('home');
    await drag(width-2,145,60,145);
    test('edge stays',await select('.home .areas').isVisible());
    await drag(width*.70,216,65,216);
    test('body stays',await select('.home .areas').isVisible());
    await drag(Math.min(width*.38,168),166,26,166);
    await select('.food-ring').waitFor();
    await look('food');
    await drag(78,173,width-45,174);
    await select('.home .areas').waitFor();
    test('swipe returns',await select('.home .areas').isVisible());
    // A short, cancelled touch swipe must not swallow a subsequent mouse
    // or trackpad click on a hybrid device.
    await drag(Math.min(width*.38,168),166,Math.min(width*.38,168)-34,166);
    test('short swipe returns',await select('.home .areas').isVisible());
    await page.getByRole('button',{name:'PR',exact:true}).click();
    await select('.pr-track').waitFor();
    await look('portal');
    const old=await select('.pr-slide[aria-current] .pr-label__name').textContent();
    await drag(width*.80,216,width*.08,220);
    test('gallery',old!==await select('.pr-slide[aria-current] .pr-label__name').textContent());
    await tap('.pr-slide[aria-current] .pr-piece');
    await look('history');
    await tap('.pr-layer .pr-head button');
    await tap('.pr-primary');
    await tap('.pr-dial > button:last-child');
    await look('attempt');
    await tap('.pr-attempt .pr-primary');
    await select('.pr-won').waitFor();
    await look('success');
    await tap('.pr-won .pr-second');
    await select('.pr-won').waitFor({state:'detached'});
    await wipe();
    await tap('.home .areas button:last-child');
    await tap('.food-ring');
    await select('.goal-own').waitFor();
    await look('goals');
    const macros=()=>page.locator('.goal-macro input').evaluateAll(es=>es.map(e=>Number(e.value)));
    const move=async i=>{
      const box=await page.locator('.goal-drag button').nth(i).boundingBox();
      assert.ok(box);
      await drag(box.x+22,box.y+22,box.x+52,box.y+22);
    };
    const initial=await macros();
    await move(0);
    const after=await macros();
    test('drag',after[0]>initial[0]&&after[1]<initial[1]&&after[2]===initial[2],after);
    await field(page.locator('.goal-macro input').nth(0),160);
    await move(0);
    const pinned=await macros();
    test('fixed value',pinned[0]===160&&pinned[2]!==after[2],pinned);
    await look('pinned');
    await tap('.goal-unlock');
    test('release',await page.locator('.goal-drag button').count()===2);
    const bar = await select('.goal-drag').boundingBox();
    const thumb = async i => page.locator('.goal-drag button').nth(i).boundingBox();
    // Force both boundaries together, then pull the protein boundary back.
    const first = await thumb(0);
    await drag(first.x+22,first.y+22,bar.x+bar.width-3,first.y+22);
    const together = await macros();
    const merged = await thumb(0);
    await drag(merged.x+22,merged.y+22,bar.x+bar.width*.33,merged.y+22);
    const separated = await macros();
    test('separate handles',separated[0]<together[0] && separated[1]>together[1] && separated[2]===together[2],{together,separated});
    await field(page.locator('.goal-macro input').nth(1),200);
    await move(0);
    const carbLock=await macros();
    test('fixed carbs',carbLock[1]===200 && Math.abs(4*(carbLock[0]+carbLock[1])+9*carbLock[2]-2500)<=5,carbLock);
    await tap('.goal-unlock');
    await field(page.locator('.goal-macro input').nth(2),70);
    await move(0);
    const fatLock=await macros();
    test('fixed fat',fatLock[2]===70 && Math.abs(4*(fatLock[0]+fatLock[1])+9*fatLock[2]-2500)<=5,fatLock);
    await tap('.goal-unlock');
    await tap('.goal-own .goal-tinted');
    await select('.goal-date').fill('2026-12-23');
    await wait(450);
    await select('.goal-ask [role=alert] .goal-tinted').scrollIntoViewIfNeeded();
    await look('too-soon');
    await tap('.goal-override');
    test('keeps early date',await select('.goal-date').inputValue()==='2026-12-23');
    await look('overridden');
    await tap('.goal-override');
    test('revokes override',await select('.goal-ask [role=alert]').isVisible());
    await tap('.goal-ask [role=alert] .goal-tinted');
    test('earliest',await select('.goal-date').inputValue()==='2027-01-21');
    await select('.goal-date').fill('2027-03-02');
    await look('date');
    await tap('.goal-foot button');
    await select('.goal-sum__figure').waitFor();
    test('ten weeks',(await select('.goal-sum__figure').textContent()).replace(/\D/g,'')==='2440');
    await look('estimate');
    await wipe();
    await tap('.home .areas button:last-child');
    await select('.food-ring').waitFor();
    test('original goal remains',(await select('.food-ring__of').textContent()).replace(/\D/g,'').includes('2500'));
    await tap('.food .dock__start');
    await select('.food-query').fill('Whey');
    await look('powder');
    await select('.food-query').fill(lang==='de'?'150g Hüttenkäse':'150g banana');
    await wait(480);
    await look('search');
  }catch(e){
    test('flow',false,e.message);
    await shot('halt');
  }finally{await ctx.close()}
}
try{
  assert.match(DB,/^momentum-gym-.+/);
  for(const lang of (process.env.LANGUAGES??'de,en').split(','))for(const width of widths)await probe(width,lang);
}finally{await browser.close()}
console.log(checks,'checks,',errors,'issues');
if(errors)process.exitCode=1;
