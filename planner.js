'use strict';

const mealLabels = { breakfast:'Завтрак', lunch:'Обед', dinner:'Ужин', snack:'Перекус', idea:'Идея для прикорма' };
function mealTypes(recipe) {
  const {kind,ingredients} = recipe;
  const has = (...groups) => ingredients.some(name => groups.includes(foods.get(name).group));
  if (kind === 'soup') return ['lunch'];
  if (kind === 'porridge') return ['breakfast'];
  if (kind === 'omelet') return ['breakfast','dinner'];
  if (kind === 'pancakes') return ['breakfast','snack'];
  if (kind === 'fruit') {
    if (has('veg') && !has('fruit','berry')) return ['snack','dinner'];
    return has('bread','egg','dairy') ? ['breakfast','snack'] : ['snack'];
  }
  if (kind === 'bake' && !has('meat','fish','veg','pulse','pasta')) return ['breakfast','snack'];
  if (kind === 'puree' && !has('pulse','fish','meat')) return ['lunch','dinner','snack'];
  return ['lunch','dinner'];
}

function matchingMeals(recipes, type, minutes) {
  return recipes.filter(recipe => (!type || mealTypes(recipe).includes(type)) && (!minutes || recipe.minutes <= minutes));
}

function planSlots(age) {
  return age < 12 ? ['idea'] : ['breakfast','lunch','dinner'];
}
function planChoices(pool, slot, age) {
  return pool.filter(r => slot === 'idea' || mealTypes(r).includes(slot));
}

// Prefer different main ingredients, techniques and recipes throughout the week.
// Never add an out-of-pantry ingredient or duplicate a dish within a day.
function chooseSlot(options, days, day, slot, likes, previous, random = Math.random) {
  const other = days.flatMap((entries,i) => Object.entries(entries).flatMap(([key,r]) =>
    r && !(i === day && key === slot) ? [r] : []));
  const today = Object.values(days[day]).filter(Boolean);
  const yesterday = day ? Object.values(days[day-1]).filter(Boolean) : [];
  const fish = r => r.ingredients.some(x => foods.get(x).group === 'fish');
  const protein = r => r.ingredients.some(x => ['meat','fish','pulse'].includes(foods.get(x).group));
  const mainMeal = slot === 'lunch' || slot === 'dinner';
  const uses = new Map(), primary = new Map();
  for (const r of other) {
    uses.set(r.id,(uses.get(r.id) || 0)+1);
    primary.set(r.ingredients[0],(primary.get(r.ingredients[0]) || 0)+1);
  }
  const fishCount = other.filter(fish).length;
  let best = null, score = -Infinity;
  for (const r of options) {
    if (today.some(t => t.id === r.id) || (fish(r) && fishCount >= 2)) continue;
    const value = random()*4 + Math.min(3,r.ingredients.length)
      + (r.ingredients.some(x => likes.has(x)) ? 3 : 0)
      + (mainMeal && protein(r) && !today.some(protein) ? 5 : 0)
      + (slot === 'lunch' && r.kind === 'soup' ? 1.5 : 0)
      + (slot === 'breakfast' && r.kind === 'porridge' ? 1.5 : 0)
      - (mainMeal && !protein(r) && ['fruit','puree'].includes(r.kind) ? 3 : 0)
      - (mainMeal && r.ingredients.some(x => x === 'овсянка' || x === 'манка') ? 6 : 0)
      - (uses.get(r.id) || 0)*20 - (primary.get(r.ingredients[0]) || 0)*1.7
      - (yesterday.some(t => t.kind === r.kind) ? 3 : 0)
      - (today.some(t => t.kind === r.kind || t.ingredients[0] === r.ingredients[0]) ? 8 : 0)
      - (previous === r.id ? 40 : 0)
      - (r.ingredients.length === 1 ? 3 : 0);
    if (value > score) { best = r; score = value; }
  }
  return best;
}

function buildWeek(pool, profile, previous = [], random = Math.random) {
  const slots = planSlots(profile.age);
  const options = Object.fromEntries(slots.map(slot => [slot, planChoices(pool,slot,profile.age)]));
  const days = Array.from({length:7},() => ({}));
  for (let day=0;day<7;day++) for (const slot of slots) {
    days[day][slot] = chooseSlot(options[slot],days,day,slot,profile.likes,previous[day]?.[slot]?.id,random);
  }
  return days;
}

function dayAt(start,offset) {
  const date = new Date(start);
  date.setDate(date.getDate()+offset);
  return date;
}

function restoreDays(saved, pool, profile) {
  if (!Array.isArray(saved) || saved.length !== 7) return null;
  const byId = new Map(pool.map(r => [r.id,r]));
  const slots = planSlots(profile.age);
  const result = [];
  for (const row of saved) {
    const day = {};
    for (const slot of slots) {
      const id = row?.[slot];
      if (id === null) day[slot] = null;
      else {
        const recipe = byId.get(id);
        if (!recipe || !planChoices([recipe],slot,profile.age).length) return null;
        day[slot] = recipe;
      }
    }
    result.push(day);
  }
  return result;
}
