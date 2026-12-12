'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const context = vm.createContext({});
for (const name of ['ingredients','toddler-recipes','catalog','foods','profile','recipes','planner']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'),context);
}
const {generateRecipes,readProfile,matchingMeals,buildWeek,restoreDays,chooseSlot,planChoices,mealTypes} = context;
const list = ['гречка','рис','морковь','курица','индейка','лосось','капуста','сыр','яйцо','тыква','молоко','банан','яблоко','овсянка','творог','мука','персик','чечевица','нут'];
const profile = readProfile({age:22,allergy:'молоко',exclude:'индейка',likes:'банан'});
const pool = generateRecipes(list,profile,Infinity);
const rand = () => .5;

test('План на семь дней учитывает запреты, чередует блюда и ограничивает повтор рыбы',()=>{
  const days = buildWeek(pool,profile,[],rand);
  assert.equal(days.length,7);
  const items = days.flatMap(day => Object.values(day));
  assert.equal(new Set(items.map(r=>r.id)).size,21);
  assert.ok(items.filter(r=>r.ingredients.includes('лосось')).length<=2);
  for (const day of days) {
    for(const slot of ['breakfast','lunch','dinner']) {
      const r=day[slot];
      assert.ok(mealTypes(r).includes(slot));
      assert.ok(r.ingredients.every(n=>list.includes(n) && !profile.banned.has(n)));
    }
  }
});
test('Замена одного блюда и проверка сохранённых ссылок',()=>{
  const days=buildWeek(pool,profile,[],rand);
  const next=chooseSlot(planChoices(pool,'lunch',22),days,1,'lunch',profile.likes,null,rand);
  assert.ok(next && !Object.values(days[1]).includes(next));
  days[1].lunch=next;
  const ids = days.map(day=>Object.fromEntries(Object.entries(day).map(([k,v])=>[k,v.id])));
  assert.deepEqual(restoreDays(ids,pool,profile),days);
  assert.equal(restoreDays(ids,pool.filter(r=>r!==next),profile),null);
});
test('Нет скрытых покупок при неполном наборе. До года предлагаются идеи',()=>{
  const small=buildWeek(generateRecipes(['банан'],profile),profile);
  for (const day of small) {
    assert.ok(Object.values(day).every(r=>!r || r.ingredients.every(n=>n==='банан')));
    assert.equal(day.lunch,null);
  }
  const baby=readProfile({age:7,allergy:'нет'});
  for(const day of buildWeek(generateRecipes(list,baby),baby)) {
    assert.deepEqual(Object.keys(day),['idea']);
    assert.ok(day.idea.min<=7);
  }
});
test('Два фильтра действуют одновременно, в том числе за пределами первых 24 результатов',()=>{
  assert.equal(matchingMeals(pool,'',0).length,pool.length);
  for (const slot of ['breakfast','lunch','dinner','snack']) {
    const matches=matchingMeals(pool,slot,30);
    assert.ok(matches.length);
    assert.ok(matches.every(r=>mealTypes(r).includes(slot) && r.minutes<=30));
  }
  assert.ok(matchingMeals(pool,'snack',0).some(r=>!pool.slice(0,24).includes(r)));
});
