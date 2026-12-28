const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const translations = require('../scripts/report-freshness-locales.json');
const readme = fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
const root = 'https://ziontechgroup.com/report-scheduler-ai/';
const file = l => 'report-freshness'+l[0]+'.html';
const guide = l => root+file(l);
const discovery = lang => 'https://ziontechgroup.com/'+(lang==='pt-BR'?'pt':lang)+'/discovery/#dq';
const urls = Object.fromEntries([[root, 'index.html'], ...Object.values(translations).map(l => [guide(l), file(l)])]);
const fixtures = Object.fromEntries(Object.entries(urls).map(([u,f])=>[u,fs.readFileSync(path.join(__dirname,'..',f),'utf8')]));
for(const lang of Object.keys(translations)){
 fixtures[discovery(lang).split('#')[0]]='<html lang="'+lang+'"><main id="dq">Discovery fixture</main></html>';
}
(async()=>{
 const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE ? {executablePath:process.env.BROWSER_EXECUTABLE,args:['--disable-dev-shm-usage']} : {});
 try {
  for (const width of [390,1366]) {
   const page=await browser.newPage({viewport:{width,height:844}});
   const bad=[];
   await page.route('**/*', r=>{
    const req = r.request(), u = req.url();
    if(req.method()==='GET'&&Object.hasOwn(fixtures,u))
     return r.fulfill({contentType:'text/html; charset=utf-8',body:fixtures[u]});
    bad.push([req.method(),u]);
    return r.abort();
   });
   await page.goto(root);
   assert.equal(await page.locator('meta[name="description"]').getAttribute('content'),"A fictional report freshness planning example for human review. No live report access, engagement tracking, job scheduling or message delivery. Part of the Zion App Network.");
   assert.equal((await page.locator('p').filter({hasText:'Review report freshness before distribution.'}).innerText()).replace(/\s+/g,' '),"Review report freshness before distribution. This static planning example compares timestamps against a fictional cutoff. It does not access live reports, track engagement, schedule jobs, generate digests or send messages.");
   assert.equal(await page.locator('form, script, input, iframe, textarea, button, select').count(),0);
   assert.doesNotMatch(await page.locator('body').innerText(),/AI learns|delivers personalized report digests|never send stale data|Works with the Zion App Network/i);
   assert.match(readme,/planning material only/i);
   assert.match(readme,/does not access live reports, measure engagement, schedule jobs, generate personalized digests, send messages via any channel, or transfer data/i);
   assert.doesNotMatch(readme,/learns when each stakeholder|delivery optimized per recipient|multi-channel delivery|engagement analytics/i);
   assert.ok(readme.includes(discovery('en')));
   for(const copy of Object.values(translations)){assert.ok(readme.includes(guide(copy)+'#freshness-example'));}
   const cta=page.locator('a.cta.alt');
   assert.equal(await cta.getAttribute('href'),discovery('en'));
   assert.equal(await cta.getAttribute('lang'),'en');
   assert.equal(await cta.getAttribute('hreflang'),'en');
   await cta.press('Enter');
   await page.waitForURL(discovery('en'));
   assert.equal(await page.locator('html').getAttribute('lang'),'en');
   assert.equal(await page.locator('#dq').isVisible(),true);
   await page.goBack();
   await page.waitForURL(root);
   for(const [lang, copy] of Object.entries(translations)){
    const expected=guide(copy)+'#freshness-example';
    await page.goto(expected);
    const link=page.locator('#free-discovery');
    assert.equal(await link.getAttribute('href'),discovery(lang));
    assert.equal(await link.getAttribute('lang'),lang);
    assert.equal(await link.getAttribute('hreflang'),lang);
    await page.locator('#return-app').press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'),'free-discovery');
    await page.keyboard.press('Enter');
    await page.waitForURL(discovery(lang));
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('#dq').isVisible(),true);
    await page.goBack();
    await page.waitForURL(expected);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['09:00','08:20','40','09:10','09:05','5']);
    console.log(lang+' '+width+' px: native Discovery keyboard roundtrip and fictional freshness table preserved');
   }
   await page.goto(root);
   await cta.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('id'),'report-freshness-guide');
   await page.keyboard.press('Enter');
   await page.waitForURL(guide(translations.en)+'#freshness-example');
   for (const [i,[lang, copy]] of Object.entries(translations).entries()) {
    const expected=guide(copy)+'#freshness-example';
    await page.waitForURL(expected);
    // Native fragment navigation focuses a target with tabindex="-1". Do not focus it in the test.
    assert.equal(await page.locator('#freshness-example').getAttribute('tabindex'),'-1');
    await page.waitForFunction(()=>document.activeElement?.id==='freshness-example');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),guide(copy));
    assert.equal(await page.locator('form, script, input, iframe, textarea, button, select').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),true);
    assert.deepEqual(await page.locator('tbody td').allTextContents(),['09:00','08:20','40','09:10','09:05','5']);
    assert.equal(await page.locator('#freshness-example').innerText(),copy[5]);
    assert.equal(await page.locator('#free-discovery').getAttribute('href'),discovery(lang));
    assert.equal(await page.locator('#free-discovery').getAttribute('lang'),lang);
    assert.equal(await page.locator('#free-discovery').getAttribute('hreflang'),lang);
    assert.equal(await page.locator('#return-app').getAttribute('href'),root);
    assert.equal(await page.locator('#return-app').getAttribute('hreflang'),'en');
    const nav=page.getByRole('navigation',{name:copy[19]});
    assert.equal(await nav.count(),1);
    assert.equal(await nav.locator('a[aria-current="page"]').getAttribute('hreflang'),lang);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('hreflang'),'en');
    for(const [key,l] of Object.entries(translations)){
     assert.equal(await nav.locator('a[hreflang="'+key+'"]').evaluate(a=>a.href),guide(l)+'#freshness-example');
    }
    const next=Object.entries(translations)[i+1];
    if(next){
     for (let step=0; step<=i; step++) await page.keyboard.press('Tab');
     assert.equal(await page.locator(':focus').getAttribute('hreflang'),next[0]);
     await page.keyboard.press('Enter');
    }else{
     for (let step=0; step<5; step++) await page.keyboard.press('Tab');
     assert.equal(await page.locator(':focus').getAttribute('id'),'return-app');
     await page.keyboard.press('Enter');
     await page.waitForURL(root);
     assert.equal(await page.locator('html').getAttribute('lang'),'en');
    }
    console.log(lang+' '+width+' px: static example, local links, keyboard focus and English app return contract');
   }
   assert.deepEqual(bad,[]);
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
