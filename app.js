const byId = id => document.getElementById(id);
const catalog=[
 ['Макароны с кабачковым соусом',['макароны','кабачок'],'30 г сухих макарон, 80 г кабачка',20,'Отварите кабачок до мягкости и разомните. Сварите макароны и перемешайте с кабачком.'],
 ['Кабачок с фаршем',['кабачок','фарш'],'80 г кабачка, 40 г фарша',30,'Измельчите кабачок. Тушите с фаршем и небольшим количеством воды, разбивая комочки, до полной готовности мяса и мягкости овощей.'],
 ['Макароны с сыром',['макароны','сыр'],'30 г сухих макарон, 10 г сыра',15,'Сварите макароны до мягкости. Мелко натрите сыр и перемешайте с горячими макаронами.'],
 ['Кабачковое пюре с творогом',['кабачок','творог'],'80 г кабачка, 30 г творога',15,'Отварите кабачок до мягкости. Разомните вместе с творогом.'],
 ['Макароны с мясным соусом',['макароны','фарш','кабачок'],'30 г сухих макарон, 40 г фарша, 60 г кабачка',30,'Тушите измельчённый кабачок и фарш в воде до полной готовности, разбивая комочки. Сварите макароны и добавьте соус.']
];

catalog.push(
 ['Нежный омлет с сыром',['яйцо','сыр'],'1 яйцо, 10 г пастеризованного сыра',20,'Взбейте яйцо с ложкой воды и вмешайте мелко натёртый сыр. Запекайте в силиконовой формочке при 180 °C до полного схватывания яйца в центре. Остудите и нарежьте полосками.'],
 ['Банан с авокадо',['банан','авокадо'],'половина небольшого банана, 30 г спелого авокадо',5,'Очистите плоды, удалите косточку авокадо. Разомните мякоть вилкой.'],
 ['Творог с бананом',['творог','банан'],'40 г пастеризованного творога, половина банана',5,'Очистите банан, разомните и смешайте с творогом до мягкой консистенции.']
);
const vegetables=[
 ['тыква','тыквой','тыквы'],['брокколи','брокколи','брокколи'],['морковь','морковью','моркови'],
 ['кабачок','кабачком','кабачка'],['цветная капуста','цветной капустой','цветной капусты']
];
for(const [veg,withVeg,amount] of vegetables){
 for(const [base,title,quantity] of [['рис','Рис','25 г риса'],['гречка','Гречка','25 г гречки'],['картофель','Картофельное пюре','60 г картофеля']]){
  catalog.push([title+' с '+withVeg,[base,veg],quantity+', 40 г '+amount,30,
    (base==='картофель'?'Очистите картофель, нарежьте и отварите.':'Промойте крупу и сварите на воде до мягкости.')+' Нарежьте овощ, отварите отдельно до мягкости. Разомните вилкой и смешайте.']);
 }
 catalog.push(['Омлет с '+withVeg,['яйцо',veg],'1 яйцо, 30 г '+amount,30,'Отварите овощ до мягкости и разомните. Смешайте со взбитым яйцом. Запекайте в силиконовой форме при 180 °C до полного схватывания яйца. Остудите и нарежьте полосками.']);
}
for(const [fruit,withFruit,amount] of [['яблоко','яблоком','яблока'],['груша','грушей','груши'],['банан','бананом','банана']]){
 catalog.push(['Овсянка с '+withFruit,['овсянка',fruit],'20 г овсяных хлопьев, 40 г '+amount,20,
 'Сварите хлопья на воде по инструкции до мягкости. '+(fruit==='банан'?'Очистите и разомните банан.':'Очистите фрукт, удалите сердцевину и припустите мякоть в воде до мягкости. Разомните.')+' Смешайте с кашей.']);
}
const aliases={'яйца':'яйцо','яйца куриные':'яйцо','яйца куриные свежие':'яйцо','картошка':'картофель','кабачки':'кабачок','овсяные хлопья':'овсянка','яблоки':'яблоко','груши':'груша','бананы':'банан','сыра':'сыр','сыром':'сыр'};

Object.assign(aliases, {
  'картофиль': 'картофель', 'картофеля': 'картофель',
  'фарш куриный': 'куриный фарш', 'фарш из курицы': 'куриный фарш',
  'сладкий перец': 'болгарский перец', 'перец сладкий': 'болгарский перец',
  'перец болгарский': 'болгарский перец',
});

const chickenPantry = ['куриный фарш', 'картофель', 'сыр', 'болгарский перец'];
const chickenQuantities = 'Куриный фарш — 40 г, картофель — 70 г, болгарский перец — 30 г, сыр — 5 г';
catalog.push(
  ['Картофельная запеканка с курицей и перцем', chickenPantry, chickenQuantities, 35,
    'Отварите картофель и разомните с небольшим количеством воды. Перец без семян потушите до мягкости, снимите жёсткую кожицу и мелко нарежьте. Потушите фарш с водой, разбивая комочки, до 74 °C внутри. Выложите слоями фарш с перцем и картофель, добавьте мелко натёртый сыр из пастеризованного молока. Прогрейте в духовке при 180 °C до расплавления сыра. Остудите и разомните при подаче.'],
  ['Густое рагу с куриным фаршем', chickenPantry, chickenQuantities, 30,
    'Тушите мелко нарезанный картофель и перец без семян в воде до мягкости. Снимите жёсткую кожицу перца. Отдельно потушите фарш, разбивая комочки, до 74 °C внутри. Соедините с овощами и разомните вилкой. В тёплое рагу вмешайте мелко натёртый сыр из пастеризованного молока.'],
  ['Картофельное пюре с мягкой куриной подливкой', chickenPantry, chickenQuantities, 30,
    'Отварите картофель до полной мягкости, разомните с небольшим количеством воды. Потушите перец без семян, снимите жёсткую кожицу и измельчите. Потушите фарш с небольшим количеством воды и перцем, разбивая комочки, до 74 °C внутри. Вмешайте мелко натёртый сыр из пастеризованного молока и подайте поверх пюре.'],
);

const split=s=>s.toLowerCase().trim().split(/[,;\n]+|\s+и\s+/).map(x=>x.trim()).filter(Boolean).map(x=>aliases[x]??x);
const known=new Set(['молоко',...catalog.flatMap(r=>r[1])]);
let saved;
try{saved=JSON.parse(localStorage.getItem('family.profile'));}catch{}
function choose(products,p,limit=5){
const banned=p.exclude.trim().toLowerCase()==='нет'?[]:split(p.exclude);
if(p.age<12||p.age>35)return [[], 'В каталоге пока есть карточки только для возраста 12–35 месяцев.'];
if(p.allergy.trim().toLowerCase()!=='нет')return [[], 'Для блюд ещё не подтверждён состав конкретных упаковок с учётом указанной аллергии.'];
if(banned.some(x=>!known.has(x)))return [[], 'В профиле есть исключение, которое каталог пока не распознаёт.'];
if(banned.includes('молоко'))banned.push('сыр','творог');
if(banned.includes('фарш'))banned.push('куриный фарш');
return [catalog.filter(r=>r[1].every(x=>products.includes(x)&&!banned.includes(x))).sort((a,b)=>b[1].length-a[1].length).slice(0,limit), 'У остальных блюд отсутствует или исключён ингредиент.'];}

const commonProducts = [
  'куриный фарш', 'картофель', 'болгарский перец', 'кабачок', 'морковь', 'брокколи',
  'цветная капуста', 'тыква', 'яйцо', 'сыр', 'творог', 'макароны', 'рис', 'гречка',
  'овсянка', 'банан', 'яблоко', 'груша',
];

const categories = {
  all: 'Все',
  chicken: 'С курицей',
  pasta: 'Макароны',
  eggs: 'Омлеты',
  fruit: 'С фруктами',
  vegetables: 'С овощами',
  external: 'Spoonacular',
  family: 'Семейный каталог',
};

const views = ['home', 'profile', 'pantry', 'results', 'card'];
const trail = [];
let current = 'home';
let activeCategory = 'all';
let matches = [];
let matchReason = '';
let telegramBack;
let pendingSearch;
let loadingLabel = '';
let familyCatalog;
let lastRandomRecipes = [];
const recipeApi = document.querySelector('meta[name="recipe-api"]').content;

function show(view, { remember = true, focus = true } = {}) {
  if (current === 'results' && view !== current && pendingSearch) {
    pendingSearch.abort();
    pendingSearch = undefined;
    renderMeals();
  }
  if (remember && current !== view) trail.push(current);
  current = view;
  for (const id of views) byId(id).hidden = id !== view;
  const destination = ['pantry', 'results', 'card'].includes(view) ? 'planner' : view;
  for (const tab of document.querySelectorAll('.bottom-nav [data-go]')) {
    if (tab.dataset.go === destination) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  updateTelegramBack();
  if (focus) {
    byId(view + '-title')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function back() {
  const view = trail.pop() ?? 'home';
  show(view, { remember: false });
}

function updateTelegramBack() {
  if (trail.length) telegramBack?.show();
  else telegramBack?.hide();
}

function go(destination) {
  if (destination === 'home') {
    trail.length = 0;
    show('home', { remember: false });
    return;
  }
  if (destination === 'planner') destination = saved ? 'pantry' : 'profile';
  if (destination === 'profile' && current !== 'profile') {
    for (const key of ['age', 'allergy', 'exclude']) byId(key).value = saved?.[key] ?? '';
    profileStatus('');
  }
  show(destination);
}

function profileStatus(message) {
  const status = byId('statusText');
  status.textContent = message;
  status.hidden = !message;
}

for (const control of document.querySelectorAll('[data-go]')) {
  control.addEventListener('click', () => go(control.dataset.go));
}
for (const control of document.querySelectorAll('[data-back]')) {
  control.addEventListener('click', back);
}
byId('start').addEventListener('click', () => go('planner'));

byId('profile-form').addEventListener('submit', event => {
  event.preventDefault();
  const profile = {
    age: Number(byId('age').value),
    allergy: byId('allergy').value.trim(),
    exclude: byId('exclude').value.trim(),
  };
  if (!profile.allergy || !profile.exclude) {
    profileStatus('Заполните поля «Аллергии» и «Исключить продукты». Если ограничений нет, напишите «нет».');
    return;
  }
  try {
    localStorage.setItem('family.profile', JSON.stringify(profile));
  } catch {
    profileStatus('Не удалось сохранить профиль. Проверьте доступ к хранилищу и повторите.');
    return;
  }
  saved = profile;
  profileStatus('');
  show('pantry');
});

function getCategory(recipe) {
  if (recipe[5]) return recipe[5].category;
  const ingredients = recipe[1];
  if (ingredients.includes('куриный фарш')) return 'chicken';
  if (ingredients.includes('яйцо')) return 'eggs';
  if (ingredients.includes('макароны')) return 'pasta';
  if (ingredients.some(ingredient => ['банан', 'груша', 'яблоко', 'авокадо'].includes(ingredient))) return 'fruit';
  return 'vegetables';
}

function photoFor(category) {
  return ['chicken', 'external', 'family'].includes(category) ? 'assets/vegetables.jpg' : 'assets/' + category + '.jpg';
}

function createCard(recipe) {
  const card = byId('meal-template').content.firstElementChild.cloneNode(true);
  const [name, ingredients, , minutes] = recipe;
  const category = getCategory(recipe);
  setRecipePhoto(card.querySelector('img'), recipe, category);
  card.querySelector('.meal-category').textContent = categories[category];
  card.querySelector('.meal-title').textContent = name;
  card.querySelector('.meal-ingredients').textContent = ingredients.join(' · ');
  card.querySelector('.meal-time').textContent = minutes ? minutes + ' мин' : 'Рецепт';
  card.addEventListener('click', () => openRecipe(recipe));
  return card;
}

function renderCategories() {
  const available = new Set(matches.map(getCategory));
  const controls = byId('categories');
  controls.hidden = available.size < 2;
  controls.replaceChildren();
  for (const key of Object.keys(categories)) {
    if (key !== 'all' && !available.has(key)) continue;
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'control secondary';
    control.dataset.category = key;
    control.textContent = categories[key];
    control.setAttribute('aria-pressed', key === activeCategory);
    controls.append(control);
  }
}

byId('categories').addEventListener('click', event => {
  const control = event.target.closest('[data-category]');
  if (!control || control.dataset.category === activeCategory) return;
  activeCategory = control.dataset.category;
  for (const item of byId('categories').querySelectorAll('button')) {
    item.setAttribute('aria-pressed', item === control);
  }
  renderMeals();
});

function renderMeals() {
  const shown = activeCategory === 'all' ? matches : matches.filter(recipe => getCategory(recipe) === activeCategory);
  byId('meals').replaceChildren(...shown.map(createCard));
  byId('result-count').textContent = pendingSearch ? loadingLabel
    : shown.length ? 'Найдено: ' + shown.length : 'Подходящих рецептов нет';
  const notice = byId('result-note');
  notice.textContent = matchReason;
  notice.hidden = matches.length >= 5 || activeCategory !== 'all';
}

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[pick]] = [shuffled[pick], shuffled[index]];
  }
  return shuffled;
}

function randomRecipes() {
  if (!saved) {
    go('profile');
    return;
  }
  pendingSearch?.abort();
  pendingSearch = undefined;
  const [available, reason] = choose(commonProducts, saved, catalog.length);
  const shuffled = shuffle(available);
  const fresh = shuffled.filter(recipe => !lastRandomRecipes.includes(recipe));
  const priority = [...fresh, ...shuffled.filter(recipe => lastRandomRecipes.includes(recipe))];
  const byCategory = new Map();
  for (const recipe of priority) {
    const category = getCategory(recipe);
    if (!byCategory.has(category)) byCategory.set(category, recipe);
  }
  const varied = [...byCategory.values()];
  matches = [...varied, ...priority.filter(recipe => !varied.includes(recipe))].slice(0, 5);
  lastRandomRecipes = matches;
  matchReason = matches.length ? (matches.length < 5 ? 'С учётом профиля доступно меньше пяти идей.' : '') : reason;
  activeCategory = 'all';
  byId('results-title').textContent = 'Случайные рецепты';
  byId('results-kind').textContent = 'Идеи из обычных продуктов';
  byId('random-again').hidden = !matches.length;
  searchStatus(matches.length ? 'Проверьте список ингредиентов перед приготовлением.' : '');
  renderCategories();
  renderMeals();
  show('results');
}

byId('random-recipes').addEventListener('click', randomRecipes);
byId('random-again').addEventListener('click', randomRecipes);

function setRecipePhoto(photo, recipe, category) {
  const fallback = photoFor(category);
  const remotePhoto = recipe[5]?.image;
  if (remotePhoto) photo.addEventListener('error', () => { photo.src = fallback; }, { once: true });
  photo.src = remotePhoto || fallback;
}

function addText(parent, tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function addRecipeSection(parent, heading, content, className) {
  const section = document.createElement('section');
  if (className) section.className = className;
  addText(section, 'h2', heading);
  addText(section, 'p', content);
  parent.append(section);
}

function openRecipe(recipe) {
  const [name, , quantities, minutes, instructions, original] = recipe;
  const category = getCategory(recipe);
  const figure = document.createElement('figure');
  figure.className = 'recipe-media';
  const photo = document.createElement('img');
  setRecipePhoto(photo, recipe, category);
  photo.alt = '';
  figure.append(photo);
  if (!original?.image) addText(figure, 'figcaption', 'Иллюстрация к категории');

  const body = document.createElement('div');
  body.className = 'recipe-body';
  addText(body, 'p', categories[category] + (minutes ? ' · ' + minutes + ' мин' : ''), 'eyebrow');
  const title = addText(body, 'h1', name);
  title.id = 'card-title';
  title.tabIndex = -1;
  const portions = original?.servings ? 'На ' + original.servings + ' порц. по оригиналу\n' : '';
  addRecipeSection(body, 'Ингредиенты', original ? portions + quantities : quantities + '; вода для варки.', 'ingredient-panel');
  addRecipeSection(body, 'Приготовление', instructions);
  if (original) {
    const note = original.category === 'external'
      ? 'Перевод автоматический. Сверьте продукты, потенциальные аллергены, количества, температуру и шаги с оригиналом.'
      : 'Это блюдо из общей базы для семейного стола. Рецепт и порции не адаптированы для детей.';
    addRecipeSection(body, 'Перед подачей ребёнку', note + ' Проверьте состав и пригодность блюда для ребёнка. Детскую порцию подавайте без добавленной соли, с мягкой текстурой по навыкам ребёнка. Во время еды посадите ребёнка прямо и оставайтесь рядом.');
    const source = addText(body, 'a', 'Оригинал: ' + original.sourceName, 'source-link');
    source.href = original.sourceUrl;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    const license = addText(body, 'a', original.category === 'family' ? 'Лицензия CC BY-SA 4.0' : 'Данные рецепта: Spoonacular', 'source-link');
    license.href = original.category === 'family' ? 'https://creativecommons.org/licenses/by-sa/4.0/' : 'https://spoonacular.com/food-api';
  } else {
    addRecipeSection(body, 'Подача', 'Подайте мягкими кусочками с учётом навыков ребёнка. Во время еды посадите ребёнка прямо и оставайтесь рядом.');
  }
  addText(body, 'a', 'Рекомендации NHS по безопасной подаче').href =
    'https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/preparing-food-safely/';
  byId('recipe').replaceChildren(figure, body);
  show('card');
}

const searchMessages = {
  quota: 'Достигнут лимит запросов Spoonacular.',
  unavailable: 'Spoonacular сейчас недоступен.',
  translation: 'Автоматический перевод сейчас недоступен.',
  invalid: 'Для поиска в Spoonacular укажите до 16 продуктов без описаний и количества.',
};

function searchStatus(message) {
  const status = byId('search-status');
  status.hidden = !message;
  status.textContent = message;
}

function safeHttpsUrl(value, image = false) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && (!image || url.hostname === 'img.spoonacular.com')) return url.href;
  } catch {}
  return '';
}

function fromFamilySource(recipe, category, sourceName, sourceUrl) {
  sourceUrl = safeHttpsUrl(sourceUrl);
  if (!sourceUrl || !sourceName || !recipe.title || !recipe.ingredients?.length || !recipe.steps?.length) return null;
  return [
    recipe.title, recipe.ingredients.map(item => item.name), recipe.ingredients.map(item => item.line).join('\n'),
    recipe.minutes, recipe.steps.map((step, index) => (index + 1) + '. ' + step).join('\n'),
    { sourceUrl, sourceName, category, servings: recipe.servings, image: safeHttpsUrl(recipe.image, true) },
  ];
}

function canonicalFamilyProduct(value) {
  const cleaned = value.toLowerCase().trim().replace(/ё/g, 'е');
  return aliases[cleaned] ?? cleaned;
}

async function findFamilyRecipes(products, slots, signal) {
  if (!slots) return [];
  if (!familyCatalog) {
    const response = await fetch('assets/recipes/unitools.ru.json', { signal });
    if (!response.ok) throw new Error('Family catalog unavailable');
    familyCatalog = await response.json();
  }
  const pantry = new Set(['вода', ...products.map(canonicalFamilyProduct)]);
  const recipes = familyCatalog.recipes.filter(recipe => recipe.ingredients.every(item =>
    pantry.has(canonicalFamilyProduct(item.name))
  ));
  recipes.sort((first, second) => second.ingredients.length - first.ingredients.length);
  return recipes.slice(0, slots).map(recipe =>
    fromFamilySource(recipe, 'family', familyCatalog.attribution, familyCatalog.sourceUrl)).filter(Boolean);
}

async function findSpoonRecipes(products, signal) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal.addEventListener('abort', stop, { once: true });
  const timeout = setTimeout(stop, 25000);
  try {
    const response = await fetch(recipeApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ingredients: products }),
      signal: controller.signal,
      credentials: 'omit',
    });
    const result = await response.json();
    if (!response.ok || result.error) return [[], searchMessages[result.error] || searchMessages.unavailable];
    return [result.recipes.map(recipe =>
      fromFamilySource(recipe, 'external', recipe.sourceName, recipe.sourceUrl)).filter(Boolean), ''];
  } catch {
    return [[], searchMessages.unavailable];
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', stop);
  }
}

byId('pantry-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!saved) {
    go('profile');
    return;
  }
  const products = [...new Set(split(byId('foods').value))];
  const [local, reason] = choose(products, saved);
  matches = local;
  matchReason = reason;
  activeCategory = 'all';
  byId('results-title').textContent = 'Подходящие блюда';
  byId('results-kind').textContent = 'Подбор по продуктам';
  byId('random-again').hidden = true;
  searchStatus('');
  const externalAllowed = saved.age >= 12 && saved.age <= 35 &&
    saved.allergy.toLowerCase() === 'нет' && saved.exclude.toLowerCase() === 'нет';
  const controller = externalAllowed && products.length && (recipeApi || local.length < 5) ? new AbortController() : null;
  loadingLabel = recipeApi ? 'Ищем рецепты в Spoonacular…' : 'Проверяем резервный каталог…';
  pendingSearch = controller;
  renderCategories();
  renderMeals();
  show('results');
  if (!controller) {
    if (recipeApi && !externalAllowed) searchStatus('Внешний поиск доступен только для профилей 12–35 месяцев без указанных аллергий и исключений.');
    return;
  }
  try {
    const [remote, error] = recipeApi ? await findSpoonRecipes(products, controller.signal) : [[], ''];
    if (pendingSearch !== controller) return;
    if (remote.length) {
      matches = [...remote, ...local].slice(0, 5);
      matchReason = '';
      searchStatus('Spoonacular подбирает рецепты для семейного стола. Перевод автоматический.');
    } else {
      loadingLabel = 'Проверяем резервный каталог…';
      renderMeals();
      const family = await findFamilyRecipes(products, 5 - local.length, controller.signal);
      if (pendingSearch !== controller) return;
      matches = [...local, ...family];
      if (family.length) matchReason = '';
      const sourceStatus = family.length ? 'Добавлены рецепты из семейного каталога UniTools. Они не адаптированы для детей.'
        : local.length ? 'Показаны рецепты из встроенного детского каталога.' : 'В резервном каталоге тоже нет блюд только из этих продуктов.';
      searchStatus([error || (recipeApi ? 'В Spoonacular нет подходящих рецептов.' : ''),
        error || recipeApi || family.length ? sourceStatus : ''].filter(Boolean).join(' '));
    }
  } catch {
    if (pendingSearch === controller) searchStatus('Семейный каталог не загрузился. Встроенный детский каталог доступен.');
  } finally {
    if (pendingSearch === controller) {
      pendingSearch = undefined;
      activeCategory = 'all';
      renderCategories();
      renderMeals();
    }
  }
});

function connectTelegram() {
  const webApp = window.Telegram?.WebApp;
  if (!webApp?.initData && !webApp?.initDataUnsafe?.user) return;
  webApp.ready();
  if (!webApp.isVersionAtLeast?.('6.1')) return;
  telegramBack = webApp.BackButton;
  telegramBack?.onClick(back);
  updateTelegramBack();
}

if (window.Telegram?.WebApp) connectTelegram();
else byId('telegram-sdk').addEventListener('load', connectTelegram, { once: true });
