'use strict';

const byId = id => document.getElementById(id);
function addText(parent, tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  parent.append(element);
  return element;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + name);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}
function message(id, text) {
  const area = byId(id);
  area.textContent = text;
  area.hidden = !text;
}
function loadLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem('family.' + key)) ?? fallback; }
  catch { return fallback; }
}
function saveLocal(key, value) {
  try { localStorage.setItem('family.' + key, JSON.stringify(value)); }
  catch { message('storage-warning', 'Хранилище недоступно. Изменения будут действовать до закрытия приложения.'); }
}

const favoritesData = loadLocal('favorites', []);
const favorites = new Map((Array.isArray(favoritesData) ? favoritesData : [])
  .filter(entry => typeof entry?.id === 'string' && Array.isArray(entry.ingredients) && Array.isArray(entry.products) && Array.isArray(entry.likes))
  .map(entry => [entry.id, entry]));
let saved = loadLocal('profile', null);
let profile = readProfile(saved);
let current = 'home';
let pending = '';
let mode = 'pantry';
let matches = [];
let previousRandom = new Set();
let products = [];
let selectedRecipe;
let activeCategory = 'all';
let resultsScroll = 0;
let telegram;
const form = byId('pantry-form');
const input = byId('foods');

function ageLabel(age) {
  if (age < 24) return age + ' мес.';
  const years = Math.floor(age / 12);
  return years + (years < 5 ? ' года' : ' лет') + (age % 12 ? ' ' + age % 12 + ' мес.' : '');
}
function refreshProfile() {
  byId('profile-label').textContent = profile.error ? 'Профиль ребёнка' : ageLabel(profile.age);
}
function show(view, scrollTop = 0) {
  current = view;
  for (const section of document.querySelectorAll('.view')) section.hidden = section.id !== view;
  const tab = ['profile','home'].includes(view) ? view : ['favorites','week'].includes(mode) ? mode : 'home';
  for (const control of document.querySelectorAll('nav button')) {
    if (control.dataset.go === tab) control.setAttribute('aria-current','page');
    else control.removeAttribute('aria-current');
  }
  if (telegram?.isVersionAtLeast?.('6.1')) {
    if (view === 'home') telegram.BackButton?.hide();
    else telegram.BackButton?.show();
  }
  byId(view + '-title').focus({ preventScroll: true });
  window.scrollTo(0,scrollTop);
}
function back() {
  if (byId('media-dialog').open) { byId('media-dialog').close(); return; }
  if (current === 'card') {
    if (mode === 'week') { renderDay(); show('week', resultsScroll); }
    else if (mode === 'favorites') displayResults('favorites', resultsScroll);
    else {
      renderMeals();
      show('results',resultsScroll);
    }
  } else {
    pending = '';
    show('home');
  }
}
function go(destination) {
  if (destination === 'profile') {
    if (current !== 'profile') editProfile('');
  } else if (['favorites','week'].includes(destination)) start(destination);
  else { pending = ''; show('home'); }
}
for (const el of document.querySelectorAll('[data-go]')) el.addEventListener('click', () => go(el.dataset.go));
for (const el of document.querySelectorAll('[data-back]')) el.addEventListener('click',back);

const allergy = byId('allergy');
const none = byId('no-allergy');
const ageInput = byId('age');
const ageUnit = byId('age-unit');
const ageMonths = () => Number(ageInput.value) * Number(ageUnit.value);
function setAgeUnit(years, months) {
  ageUnit.value = years ? '12' : '1';
  ageInput.min = years ? 1 : 6;
  ageInput.max = years ? 17 : 215;
  ageInput.placeholder = years ? 'Например, 3' : 'Например, 18';
  ageInput.value = months ? Math.floor(months / Number(ageUnit.value)) || '' : '';
  hintAge();
}
ageUnit.addEventListener('change',() => {
  const years = ageUnit.value === '12';
  const age = Number(ageInput.value);
  setAgeUnit(years, age * (years && age >= 6 || !years && age > 17 ? 1 : 12));
});
function toggleAllergy() {
  if (none.checked) allergy.value = '';
  allergy.disabled = none.checked;
}
none.addEventListener('change',toggleAllergy);
function hintAge() {
  const age = ageMonths();
  byId('age-hint').textContent = age >= 6 && age <= 215 && Number.isInteger(age)
    ? (ageUnit.value === '12' ? age + ' мес.' : ageLabel(age)) + (age < 12 ? ' · Только если ребёнок готов к прикорму. Выбирайте знакомые продукты.' : '')
    : 'От 6 месяцев до 17 лет включительно';
}
byId('age').addEventListener('input',hintAge);
function hintLikes() {
  const { products, unknown } = normalizePantryFoods(byId('likes').value,known);
  byId('likes-hint').textContent = [
    products.length ? 'В первую очередь — ' + products.join(', ') + '.' : '',
    unknown.length ? 'Не распознано — ' + unknown.join(', ') + '.' : '',
  ].join(' ').trim() || 'Покажем блюда с ними в первую очередь.';
}
byId('likes').addEventListener('input',hintLikes);
function editProfile(next) {
  pending = next;
  for (const key of ['exclude','likes','allergy']) byId(key).value = saved?.[key] ?? '';
  setAgeUnit(false, saved?.age);
  if (/^нет$/i.test(byId('exclude').value)) byId('exclude').value = '';
  none.checked = /^нет[.!]?$/i.test(allergy.value.trim());
  toggleAllergy();
  hintLikes();
  byId('profile-hint').textContent = next ?
    'Сначала уточним возраст и ограничения. Профиль сохранится на этом устройстве.' :
    'Профиль сохранится в этом браузере на вашем устройстве.';
  message('statusText', saved && profile.error ? profile.error : '');
  if (profile.field) byId(profile.field).closest('.field').append(byId('statusText'));
  byId('save-profile').textContent = next === 'week' ? 'Сохранить и составить меню' : next === 'favorites' ? 'Сохранить и открыть избранное' :
    next ? 'Сохранить и подобрать блюда' : 'Сохранить профиль';
  show('profile');
}
byId('profile-form').addEventListener('submit',event => {
  event.preventDefault();
  const data = {
    age:ageMonths(), allergy:none.checked ? 'нет' : allergy.value.trim(),
    exclude:byId('exclude').value.trim() || 'нет', likes:byId('likes').value.trim(),
  };
  const validated = readProfile(data);
  if (validated.error) {
    message('statusText',validated.error);
    const field = byId(validated.field || 'age');
    field.closest('.field').append(byId('statusText'));
    field.focus();
    return;
  }
  saved = data;
  profile = validated;
  try {
    for (const key of ['own','common','source']) localStorage.removeItem('family.week.' + key);
  } catch {}
  saveLocal('profile',saved);
  refreshProfile();
  preview();
  const next = pending;
  pending = '';
  matches = [];
  if (next) start(next);
  else show('home');
});

const suggestions = ['курица','картофель','морковь','яйцо','творог','рис','кабачок'];
const choices = new Map([
  ['рыба', ['минтай','хек','треска','лосось','форель','горбуша','судак']],
  ['мясо', ['курица','индейка','говядина','телятина','свинина','кролик','баранина']],
  ['птица', ['курица','индейка']], ['ягоды',['клубника','голубика','малина','черника','смородина']],
  ['перец', ['болгарский перец']], ['масло', ['сливочное масло','растительное масло']],
  ['лапша',['яичная лапша','макароны']],
  ['крупа', ['рис','гречка','овсянка','пшено','манка']], ['крахмал', ['кукурузный крахмал']],
]);
function showChoices(area,parsed,restart = false) {
  for (const word of [...parsed.products,...parsed.unknown]) {
    const key = pantryFold(word);
    if (!choices.has(key)) continue;
    const options = choices.get(key).filter(name => profile.error || allowedFood(name,profile));
    if (!options.length) continue;
    const phrase = parsed.corrections.find(item => item.to === word)?.from || word;
    // Replace a complete, unambiguous word or phrase. Never rewrite a substring.
    const pattern = new RegExp('(^|[^а-яё])(' + phrase + ')(?=$|[^а-яё])','giu');
    if ([...input.value.matchAll(pattern)].length !== 1) continue;
    const group = addText(area,'div','','choices');
    addText(group, 'span', capitalize(word) + '?');
    for (const name of options) {
      const button = addText(group,'button',name);
      button.type = 'button';
      button.addEventListener('click',() => {
        input.value = input.value.replace(pattern,'$1' + name);
        if (restart) start('pantry');
        else preview();
      });
    }
  }
}
for (const name of suggestions) {
  const button = addText(byId('quick'),'button',capitalize(name));
  button.type = 'button';
  button.dataset.name = name;
  button.addEventListener('click',() => {
    const list = input.value.trim().replace(/[,;]+$/,'');
    input.value = list ? list + (/без |кроме |нет /i.test(list) ? '\n' : ', ') + name : name;
    preview();
  });
}
function describeInput(parsed, child) {
  const { corrections, unknown, products } = parsed;
  const messages = [];
  const describe = (label, names) => { if (names.length) messages.push(label + ' — ' + names.join(', ') + '.'); };
  describe('Распознали', corrections.map(({from,to}) => from + ' → ' + to));
  describe('Уточните название',unknown);
  const generic = products.filter(name => !foods.has(name) && Object.hasOwn(groups,name));
  const other = products.filter(name => name !== 'вода' && !foods.has(name) && !generic.includes(name));
  describe('Уточните вид продукта', generic);
  describe('Не используем в рецептах', other);
  if (child) {
    describe('Исключили по профилю', products.filter(name => foods.has(name) && child.banned.has(name)));
    describe('Нет рецептов для этого возраста', products.filter(name =>
      foods.has(name) && !child.banned.has(name) && foods.get(name).age > child.age));
  }
  return messages;
}
let previewTimer;
function preview() {
  clearTimeout(previewTimer);
  input.setCustomValidity('');
  const parsed = normalizePantryFoods(input.value,known);
  byId('example').textContent = input.value ? 'Очистить' : 'Вставить пример';
  for (const button of byId('quick').children) {
    const included = parsed.products.includes(button.dataset.name);
    button.disabled = included;
    button.replaceChildren(icon(included ? 'check' : 'plus'), capitalize(button.dataset.name));
  }
  const lines = describeInput(parsed);
  const area = byId('recognized');
  area.replaceChildren();
  area.hidden = !lines.length;
  for (const line of lines) addText(area,'p',line,line.startsWith('Распознали') ? '' : 'review');
  showChoices(area,parsed);
  return parsed;
}
input.addEventListener('input',() => {
  input.setCustomValidity('');
  byId('example').textContent = input.value ? 'Очистить' : 'Вставить пример';
  clearTimeout(previewTimer);
  previewTimer = setTimeout(preview,180);
});
byId('example').addEventListener('click',() => {
  input.value = input.value ? '' : 'Курица, картошка, морковь, рис, кабачок';
  preview();
  if (!input.value) input.focus();
});
form.addEventListener('submit',event => {
  event.preventDefault();
  if (!input.value.trim()) {
    input.setCustomValidity('Введите хотя бы один продукт.');
    input.reportValidity();
    return;
  }
  start('pantry');
});
byId('random-recipes').addEventListener('click',() => start('random'));
byId('random-again').addEventListener('click',() => start('random'));

function shuffle(items) {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const common = ['картофель','рис','гречка','тыква','куриный фарш','треска','индейка','кабачок','морковь','болгарский перец',
  'брокколи','лук','молоко','творог','кефир','яйцо','овсянка','макароны','йогурт','яблоко','груша','мука','банан','сыр','чечевица','помидор'];
function pickRandom() {
  products = shuffle([...new Set([...common,...profile.likes])]);
  const pool = generateRecipes(products,profile,55);
  const shuffled = shuffle(pool).sort((a,b) => Number(previousRandom.has(a.id)) - Number(previousRandom.has(b.id)) ||
    Number(b.ingredients.some(n => profile.likes.has(n))) - Number(a.ingredients.some(n => profile.likes.has(n))));
  const different = [];
  for (const recipe of shuffled) {
    if (!previousRandom.has(recipe.id) && !different.some(r => r.kind === recipe.kind)) different.push(recipe);
  }
  matches = [...different,...shuffled.filter(r => !different.includes(r))].slice(0,5);
  previousRandom = new Set(matches.map(r => r.id));
}

// Store references and their pantry context, never a trusted copy of recipe text.
// Rebuild under today's profile even if the child has changed age or exclusions.
function loadFavorites() {
  const cache = new Map();
  const visible = [];
  for (const entry of [...favorites.values()].reverse()) {
    if (!entry.ingredients.every(name => allowedFood(name,profile))) continue;
    const context = JSON.stringify([entry.products,entry.likes]);
    if (!cache.has(context)) {
      const recipes = generateRecipes(entry.products, {...profile, likes:new Set(entry.likes)}, Infinity);
      cache.set(context,new Map(recipes.map(recipe => [recipe.id,recipe])));
    }
    const match = cache.get(context).get(entry.id) ||
      generateRecipes(entry.ingredients,profile,Infinity).find(recipe => recipe.id === entry.id);
    if (match) visible.push(match);
  }
  return visible;
}
function updateSaveButton(button, recipe) {
  const saved = favorites.has(recipe.id);
  button.setAttribute('aria-pressed',String(saved));
  button.setAttribute('aria-label',(saved ? 'Убрать из избранного. ' : 'В избранное. ') + recipe.title);
  if (button.id === 'save-card') button.querySelector('span').textContent = saved ? 'В избранном' : 'В избранное';
}
function toggleFavorite(button, recipe) {
  if (favorites.has(recipe.id)) favorites.delete(recipe.id);
  else favorites.set(recipe.id,{id:recipe.id,ingredients:recipe.ingredients,products,likes:[...profile.likes]});
  saveLocal('favorites',[...favorites.values()]);
  updateSaveButton(button,recipe);
  telegram?.HapticFeedback?.selectionChanged?.();
  if (mode === 'favorites' && current === 'results') displayResults('favorites',window.scrollY);
}
byId('save-card').addEventListener('click',() => toggleFavorite(byId('save-card'),selectedRecipe));
function start(next) {
  if (profile.error) { editProfile(next); return; }
  if (next === 'week') { openWeek(); return; }
  activeCategory = 'all';
  if (next !== mode || current !== 'results') {
    byId('meal-type').value = '';
    byId('max-time').value = '';
  }
  displayResults(next);
}
const allergyNotice = 'Фильтр учитывает известные ингредиенты. Проверьте состав упаковок и возможные следы аллергенов. При сомнениях не используйте продукт.';
const titles = {pantry:'Подходящие блюда',random:'Случайные блюда',favorites:'Избранное'};
function displayResults(next,scrollTop=0) {
  mode = next;
  const lines = [];
  let parsed;
  if (mode === 'pantry') {
    parsed = preview();
    products = parsed.products;
    matches = generateRecipes(products,profile,Infinity);
    lines.push(...describeInput(parsed,profile));
  } else if (mode === 'random') {
    pickRandom();
    lines.push('Идеи с учётом профиля. Проверьте, все ли продукты есть дома.');
  } else {
    matches = loadFavorites();
    if (matches.length < favorites.size) lines.push('Часть сохранённых блюд скрыта с учётом текущего профиля или изменений рецептов.');
  }
  if (profile.hasAllergy) lines.push(allergyNotice);
  if (profile.age < 12) lines.push('Только для детей, готовых к прикорму. Выбирайте уже знакомые ребёнку продукты.');
  const status = byId('search-status');
  status.replaceChildren();
  for (const line of lines) addText(status,'p',line);
  if (parsed) showChoices(status,parsed,true);
  status.hidden = !lines.length;
  byId('results-title').textContent = titles[mode];
  byId('random-again').hidden = mode !== 'random';
  byId('meal-type').querySelector('[value=snack]').disabled = profile.age < 12;
  applyFilters();
  show('results',scrollTop);
}
let filtered = [];
function applyFilters() {
  const type = byId('meal-type').value;
  const minutes = Number(byId('max-time').value);
  filtered = matchingMeals(matches,type,minutes);
  byId('filters').hidden = !matches.length;
  byId('clear-filters').hidden = !type && !minutes;
  renderCategories();
  renderMeals();
}
for (const id of ['meal-type','max-time']) byId(id).addEventListener('change',() => {
  activeCategory = 'all';
  applyFilters();
});
byId('clear-filters').addEventListener('click',() => {
  activeCategory = 'all';
  byId('meal-type').value = byId('max-time').value = '';
  applyFilters();
});
function renderCategories() {
  const available = new Set(filtered.map(r => r.kind));
  if (!available.has(activeCategory)) activeCategory = 'all';
  const controls = byId('categories');
  controls.hidden = available.size < 2;
  controls.replaceChildren();
  for (const name of ['all',...available]) {
    const button = addText(controls,'button',name === 'all' ? 'Все' : kinds[name]);
    button.type = 'button';
    button.setAttribute('aria-pressed',String(activeCategory === name));
    button.addEventListener('click',() => {
      activeCategory = name;
      for (const item of controls.children) item.setAttribute('aria-pressed',String(item === button));
      renderMeals();
    });
  }
}
function createMeal(recipe,index) {
  const card = byId('meal-template').content.firstElementChild.cloneNode(true);
  card.dataset.kind = recipe.kind;
  card.style.setProperty('--delay',Math.min(index,5) * 32 + 'ms');
  card.querySelector('img').src = 'assets/dishes/' + recipe.kind + '.svg';
  card.querySelector('.meal-time').textContent = recipe.minutes + ' мин';
  card.querySelector('strong').textContent = recipe.title;
  card.querySelector('.meal-ingredients').textContent = recipe.ingredients.join(' · ');
  card.querySelector('.meal-open').addEventListener('click',() => openRecipe(recipe));
  const save = card.querySelector('.save');
  updateSaveButton(save,recipe);
  save.addEventListener('click',() => toggleFavorite(save,recipe));
  return card;
}
function renderMeals() {
  const shown = filtered.filter(recipe => activeCategory === 'all' || recipe.kind === activeCategory)
    .slice(0,mode === 'pantry' ? 24 : Infinity);
  const n = shown.length;
  const form = n % 10, plural = n % 100 >= 11 && n % 100 <= 14;
  const word = !plural && form === 1 ? 'рецепт' : !plural && form >= 2 && form <= 4 ? 'рецепта' : 'рецептов';
  byId('result-count').textContent = (n ? n + ' ' + word + ' · ' : '') + 'Возраст ' + ageLabel(profile.age);
  byId('meals').replaceChildren(...shown.map(createMeal));
  const note = byId('result-note');
  note.hidden = n > 0;
  if (!n && matches.length) {
    note.querySelector('.choices')?.remove();
    note.querySelector('h2').textContent = 'По этим фильтрам блюд нет';
    note.querySelector('p').textContent = 'Увеличьте время готовки или сбросьте фильтры выше.';
    return;
  }
  if (!n) {
    note.querySelector('h2').textContent = mode === 'favorites' ? 'Здесь будут любимые блюда' : 'Пока нет подходящего блюда';
    const suggestions = mode === 'pantry' ? missingOptions() : [];
    note.querySelector('p').textContent = mode === 'favorites' ?
      'Нажмите на сердечко у рецепта, чтобы сохранить его на этом устройстве.' :
      suggestions.length ? 'Если дома есть ещё один из этих продуктов, добавьте его для подбора.' :
      'Уточните названия или добавьте ещё один знакомый продукт, например овощ или крупу. Мы учтём ограничения ребёнка.';
    note.querySelector('.choices')?.remove();
    if (suggestions.length) {
      const group = addText(note,'div','','choices');
      note.querySelector('p').after(group);
      for (const name of suggestions) {
        const button = addText(group,'button','+ ' + name);
        button.type = 'button';
        button.addEventListener('click',() => {
          input.value += '\n' + name;
          start('pantry');
        });
      }
    }
  }
}
function missingOptions() {
  const available = products.filter(name => allowedFood(name,profile));
  if (!available.length) return [];
  const options = [];
  for (const name of common) {
    if (available.includes(name) || !allowedFood(name,profile)) continue;
    const recipes = generateRecipes([...available,name],profile);
    if (recipes.some(r => r.ingredients.includes(name) && r.ingredients.some(food => available.includes(food)))) options.push(name);
    if (options.length === 3) break;
  }
  return options;
}
function openRecipe(recipe) {
  byId('card').querySelector('[data-back]').lastChild.textContent = mode === 'week' ? 'К меню' : 'К блюдам';
  selectedRecipe = recipe;
  resultsScroll = window.scrollY;
  if (mode === 'favorites') products = favorites.get(recipe.id).products;
  updateSaveButton(byId('save-card'),recipe);
  const box = byId('recipe');
  box.replaceChildren();
  const meta = addText(box,'div',recipe.minutes + ' мин · ' + ageLabel(profile.age),'meal-meta');
  meta.prepend(icon('clock'));
  const heading = addText(box,'h1',recipe.title);
  heading.id = 'card-title';
  heading.tabIndex = -1;
  if (profile.hasAllergy) addText(box,'p',allergyNotice,'notice');
  addText(box,'h2','Что понадобится');
  const list = addText(box,'ul','');
  for (const line of recipe.amounts) addText(list,'li',line);
  if (recipe.ingredients.some(name => dairyFoods.includes(name))) {
    addText(box,'p','Используйте продукты из пастеризованного молока без добавленного сахара. Выбирайте сыр с низким содержанием соли.');
  }
  addText(box,'h2','Как приготовить');
  const steps = addText(box,'ol','');
  for (const line of recipe.steps) addText(steps,'li',line);
  const serving = addText(box,'div','','serving');
  addText(serving,'h2','Как подать');
  addText(serving,'p',servingAdvice(profile.age));
  addText(serving,'p','Не добавляйте соль и сахар. Проверьте температуру перед подачей. Количество указано для приготовления, размер порции зависит от аппетита.');
  if (profile.age < 60) addText(serving,'p','Посадите ребёнка прямо и оставайтесь рядом во время еды.');
  const sources = [['О безопасной подаче · NHS','https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/preparing-food-safely/']];
  if (recipe.source) sources.push(['Источник идеи',recipe.source]);
  for (const [label,url] of sources) {
    const link = addText(box,'a',label + ' ↗');
    link.href = url;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
  }
  show('card');
}

function connectTelegram() {
  const webApp = window.Telegram?.WebApp;
  if (!webApp?.initData && !webApp?.initDataUnsafe?.user) return;
  webApp.ready();
  webApp.expand?.();
  if (!webApp.isVersionAtLeast?.('6.1')) return;
  telegram = webApp;
  telegram.BackButton?.onClick(back);
  if (current === 'home') telegram.BackButton?.hide();
  else telegram.BackButton?.show();
  telegram.setBackgroundColor?.('#fff8f2');
  if (telegram.isVersionAtLeast('6.9')) telegram.setHeaderColor?.('#fff8f2');
  if (telegram.isVersionAtLeast('7.10')) telegram.setBottomBarColor?.('#fffdfb');
}
refreshProfile();
preview();
if (window.Telegram?.WebApp) connectTelegram();
else byId('telegram-sdk').addEventListener('load',connectTelegram,{once:true});

let week;
function saveWeek() {
  const {start,source,days,day} = week;
  const ids = days.map(day => Object.fromEntries(Object.entries(day).map(([slot,r]) => [slot,r?.id || null])));
  saveLocal('week.' + source,{start,source,ids,products,day});
  saveLocal('week.source',source);
}
function openWeek(requested) {
  mode = 'week';
  const parsed = normalizePantryFoods(input.value,known);
  const own = Boolean(input.value.trim());
  const source = requested || (own ? 'own' : loadLocal('week.source','common') === 'own' ? 'own' : 'common');
  const stored = loadLocal('week.' + source,{});
  if (source === 'own' && !own && !(Array.isArray(stored.products) && stored.products.length)) {
    show('home');
    input.focus();
    return;
  }
  products = source === 'common' ? [...new Set([...common,...profile.likes].filter(name => foods.has(name)))] :
    own ? parsed.products : stored.products.filter(name => known.has(name));
  const pool = generateRecipes(products,profile,Infinity);
  const today = new Date();
  today.setHours(0,0,0,0);
  const reuse = stored.source === source && JSON.stringify(products) === JSON.stringify(stored.products)
    && stored.start <= today.getTime() && dayAt(stored.start,7) > today;
  const restored = reuse && restoreDays(stored.ids,pool,profile);
  const start = restored ? stored.start : today.getTime();
  const todayIndex = Math.max(0,Array.from({length:7},(_,i) => dayAt(start,i)).findIndex(date => date.toDateString() === today.toDateString()));
  const day = restored && Number.isInteger(stored.day) && stored.day >= todayIndex && stored.day < 7 ? stored.day : todayIndex;
  const days = restored || buildWeek(pool,profile);
  week = {source,pool,days,start,day};
  if (days.some(row => Object.values(row).some(Boolean))) saveWeek();
  const ownMode = source === 'own';
  byId('week-own').setAttribute('aria-pressed',String(ownMode));
  byId('week-common').setAttribute('aria-pressed',String(!ownMode));
  byId('week-info').textContent = ageLabel(profile.age) + ' · ' + (profile.age < 12 ?
    'Идеи для прикорма. Используйте только уже знакомые продукты, если ребёнок готов к прикорму.' :
    'Завтраки, обеды и ужины на семь дней');
  const summary = ownMode ? (own ? describeInput(parsed,profile) : []) : ['Для этого меню могут понадобиться дополнительные продукты.'];
  if (ownMode && !own) {
    summary.push('Используем сохранённый список. Изменить его можно на вкладке «Подбор».');
    input.value = products.join(', ');
    preview();
  }
  if (days.some(row => Object.values(row).some(r => !r))) summary.push('Для части блюд не хватает продуктов. Можно перейти к обычному набору.');
  if (profile.hasAllergy) summary.push(allergyNotice);
  message('week-notice',summary.join(' '));
  renderDay();
  show('week');
}
byId('week-own').addEventListener('click',() => openWeek('own'));
byId('week-common').addEventListener('click',() => openWeek('common'));
byId('new-week').addEventListener('click',() => {
  week.days = buildWeek(week.pool,profile,week.days);
  saveWeek();
  renderDay();
  message('swap-status','Меню обновлено. При коротком списке блюда могут повторяться.');
});
function renderDay() {
  const {start,days,day,pool} = week;
  const bar = byId('days');
  bar.replaceChildren();
  days.forEach((row,index) => {
    const date = dayAt(start,index);
    const button = addText(bar,'button',date.toLocaleDateString('ru-RU',{weekday:'short'}));
    addText(button,'strong',date.getDate());
    button.setAttribute('aria-pressed',String(index === day));
    button.setAttribute('aria-label',date.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'}));
    button.onclick = () => { week.day=index; saveWeek(); renderDay(); bar.children[index].focus({preventScroll:true}); };
  });
  const date = dayAt(start,day);
  byId('day-title').textContent = date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const area = byId('day-meals');
  area.replaceChildren();
  message('swap-status','');
  byId('new-week').disabled = !pool.length;
  for (const [slot,recipe] of Object.entries(days[day])) {
    const section = addText(area,'section','','slot');
    const header = addText(section,'div','','row');
    addText(header,'h3',mealLabels[slot]);
    if (recipe) {
      const replace = addText(header,'button','Заменить','text-btn');
      replace.prepend(icon('refresh'));
      replace.onclick = () => {
        const options = planChoices(pool,slot,profile.age);
        const next = chooseSlot(options,days,day,slot,profile.likes);
        if (!next) {
          message('swap-status','Других подходящих вариантов пока нет. Попробуйте расширить список продуктов.');
          replace.textContent = 'Нет замены';
          return;
        }
        days[day][slot] = next;
        saveWeek();
        renderDay();
        message('swap-status','Блюдо заменено. Изменения сохранены в меню.');
      };
      section.append(createMeal(recipe,0));
    } else {
      const add = addText(section,'button','Добавьте продукты для подбора','text-btn');
      add.append(icon('forward'));
      add.onclick = () => { show('home'); input.focus(); };
    }
  }
}
