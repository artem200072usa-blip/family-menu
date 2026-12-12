'use strict';

// Optional integration checks with Playwright and a local Chrome installation.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const base = process.argv[2] || pathToFileURL(path.resolve(__dirname,'..') + path.sep).href;

async function testApp(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors = [];
  const uploads = [];
  const inputServer = 'https://family-menu-input.artem-family-menu.workers.dev/';
  page.on('pageerror',error => errors.push(error.message));
  page.on('response',response => { if (response.status() >= 400) errors.push(response.url()); });
  page.on('request',req => {
    if (!req.url().startsWith(base) && !req.url().startsWith('blob:') && !req.url().startsWith(inputServer)
      && !req.url().startsWith('https://telegram.org/js/')) errors.push(req.url());
  });
  // Simulate the Mini App API without a Telegram account. No real user data.
  await page.route('https://telegram.org/js/**',route => route.fulfill({
    contentType:'text/javascript',
    body:`window.Telegram={WebApp:{initData:'test', ready(){window.ready=true},isVersionAtLeast(){return true},
      BackButton:{show(){},hide(){},onClick(callback){window.testBack=callback}}}};`,
  }));
  await page.route(inputServer+'**',async route=>{
    const req = route.request();
    const data=req.postDataBuffer();
    uploads.push([req.headers()['content-type'],data.subarray(0,2).toString('hex')]);
    await route.fulfill({json:{text:'Морковка, рис'},headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await page.addInitScript(() => {
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { throw new Error('test denial'); };
  });
  page.setDefaultTimeout(7500);
  const click = css => page.locator(css).first().click();
  const fill = (id,value) => page.fill('#'+id,value);
  const visible = id => page.locator('#'+id).waitFor({state:'visible'});
  const meals = () => page.locator('.meal-ingredients').allTextContents();
  const favorites = 'nav [data-go=favorites]';
  const submit = '#pantry-form .primary';
  const home = 'nav [data-go=home]';

  await page.goto(base + 'launch.html?check=1#test-fragment',{waitUntil:'commit'});
  await page.waitForURL(/index\.html.*launch=.*#test-fragment/);
  await page.waitForFunction(() => window.ready && window.testBack);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320,360,390,430,560,740,768,960,1280]) {
    await page.setViewportSize({width,height:820});
    assert.ok(await page.evaluate(() => {
      const img = document.querySelector('.hero img').getBoundingClientRect();
      return document.body.scrollWidth <= innerWidth && document.querySelector('em').getBoundingClientRect().right < img.x + 0.085 * img.width;
    }), 'Главная не помещается на ' + width);
  }
  await page.setViewportSize({width:390,height:800});
  await click('#quick button');
  assert.equal(await page.inputValue('#foods'),'курица');
  await click('#example');
  await fill('foods','200 г творга, банан, яйцо, курица и картошка, неизвестно');
  await click(submit);
  await visible('profile');
  await fill('age','18');
  await fill('allergy','молко');
  await click('#save-profile');
  await visible('statusText');
  assert.match(await page.textContent('#statusText'),/молко/);
  await click('#no-allergy');
  await fill('likes','творог');
  await fill('exclude','яйца');
  await click('#save-profile');
  await visible('results');
  const found = await meals();
  assert.ok(found.length>=3);
  assert.match(found[0],/творог/);
  assert.ok(found.every(text => !text.includes('яйцо')));
  assert.match(await page.textContent('#search-status'), /неизвестно/);
  await click('.meal-open');
  await visible('card');
  assert.ok(await page.locator('#recipe ol li').count() >= 2);
  await click('#save-card');
  await page.evaluate(() => window.testBack());
  await visible('results');
  await click('#categories button:nth-child(2)');
  assert.ok((await meals()).length < found.length);
  await page.reload();
  await click(favorites);
  assert.equal((await meals()).length,1);
  await click('.profile-link');
  await click('#no-allergy');
  await fill('allergy','БКМ');
  await page.selectOption('#age-unit','12');
  await fill('age','4');
  await click('#save-profile');
  await click(favorites);
  await visible('result-note');
  assert.equal((await meals()).length,0);
  assert.match(await page.textContent('#profile-label'),/4 года/);
  await click(home);
  await click('#random-recipes');
  for (let i=0;i<3;i++) {
    const ideas = await meals();
    assert.equal(ideas.length,5);
    assert.ok(ideas.every(text => !/яйцо|сыр|молоко|йогурт|творог|кефир/.test(text)));
    await click('#random-again');
  }
  await click(home);
  await fill('foods','рыба, перец, морквоь, мороженое');
  await click(submit);
  await click('#search-status .choices button');
  assert.ok((await meals()).some(text => text.includes('минтай')));
  await click(home);
  await fill('foods','лук');
  await click(submit);
  await visible('result-note');
  await click('#result-note .choices button');
  assert.ok((await meals()).some(text => text.includes('лук')));
  await page.evaluate(() => localStorage.setItem('family.profile',JSON.stringify({age:20,allergy:'нет',exclude:'нет'})));
  await page.reload();
  await fill('foods','куринный фарш картофель сыр болгарский перец');
  await click(submit);
  assert.ok((await meals()).length >= 3);
  await click('.meal .save');
  await click(favorites);
  assert.equal((await meals()).length,2);
  await click('.meal .save');
  assert.equal((await meals()).length,1);
  await click(home);
  await fill('foods','индeйка');
  await click('#photo');
  await page.setInputFiles('#media-file',path.join(__dirname,'..','assets','hero.jpg'));
  await visible('recognize');
  assert.equal(uploads.length,0);
  await click('#recognize');
  await visible('transcript');
  await fill('transcript','морковь, курица, рис, овсянка, яблоко, яйцо, творог');
  await click('#add-items');
  assert.equal(await page.inputValue('#foods'),'индeйка\nморковь, курица, рис, овсянка, яблоко, яйцо, творог');
  assert.deepEqual(uploads,[['image/jpeg','ffd8']]);
  await click('#voice');
  await click('#record');
  await visible('media-status');
  assert.match(await page.textContent('#media-status'),/Нет доступа/);
  await page.evaluate(()=>window.testBack());
  await click(submit);
  await page.selectOption('#meal-type','breakfast');
  await page.selectOption('#max-time','20');
  assert.ok((await meals()).length>0);
  assert.ok((await page.locator('.meal-time').allTextContents()).every(t=>parseInt(t)<=20));
  await click('#clear-filters');
  await click('nav [data-go=week]');
  assert.equal(await page.locator('#days button').count(),7);
  await click('#days button:nth-child(3)');
  const title = () => page.locator('#day-meals strong').first().textContent();
  const before=await title();
  await click('.slot .text-btn');
  const after=await title();
  assert.notEqual(after,before);
  await click('#day-meals .meal-open');
  await page.evaluate(()=>window.testBack());
  await visible('week');
  assert.equal(await title(),after);
  await page.reload();
  await click('nav [data-go=week]');
  assert.equal(await title(),after);
  assert.equal(await page.getAttribute('#days button:nth-child(3)','aria-pressed'),'true');
  await click('#week-common');
  await click('#new-week');
  assert.equal(await page.locator('#day-meals .meal').count(),3);
  assert.deepEqual(errors,[]);
  console.log('Mini App OK',base);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try { await testApp(browser); }
  finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
