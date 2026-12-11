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

const split=s=>s.toLowerCase().trim().split(/[,;\n]+|\s+и\s+/).map(x=>x.trim()).filter(Boolean).map(x=>aliases[x]??x);
const known=new Set(['молоко',...catalog.flatMap(r=>r[1])]);
let saved;
try{saved=JSON.parse(localStorage.getItem('family.profile'));}catch{}
function choose(products,p){
const banned=p.exclude.trim().toLowerCase()==='нет'?[]:split(p.exclude);
if(p.age<12||p.age>35)return [[], 'В каталоге пока есть карточки только для возраста 12–35 месяцев.'];
if(p.allergy.trim().toLowerCase()!=='нет')return [[], 'Для блюд ещё не подтверждён состав конкретных упаковок с учётом указанной аллергии.'];
if(banned.some(x=>!known.has(x)))return [[], 'В профиле есть исключение, которое каталог пока не распознаёт.'];
if(banned.includes('молоко'))banned.push('сыр','творог');
return [catalog.filter(r=>r[1].every(x=>products.includes(x)&&!banned.includes(x))).sort((a,b)=>b[1].length-a[1].length).slice(0,5), 'У остальных блюд отсутствует или исключён ингредиент.'];}

const categories = {
  all: 'Все',
  pasta: 'Макароны',
  eggs: 'Омлеты',
  fruit: 'С фруктами',
  vegetables: 'С овощами',
};

const views = ['home', 'profile', 'pantry', 'results', 'card'];
const trail = [];
let current = 'home';
let activeCategory = 'all';
let matches = [];
let matchReason = '';
let telegramBack;

function show(view, { remember = true, focus = true } = {}) {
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
  const ingredients = recipe[1];
  if (ingredients.includes('яйцо')) return 'eggs';
  if (ingredients.includes('макароны')) return 'pasta';
  if (ingredients.some(ingredient => ['банан', 'груша', 'яблоко', 'авокадо'].includes(ingredient))) return 'fruit';
  return 'vegetables';
}

function photoFor(category) {
  return 'assets/' + category + '.jpg';
}

function createCard(recipe) {
  const card = byId('meal-template').content.firstElementChild.cloneNode(true);
  const [name, ingredients, , minutes] = recipe;
  const category = getCategory(recipe);
  card.querySelector('img').src = photoFor(category);
  card.querySelector('.meal-category').textContent = categories[category];
  card.querySelector('.meal-title').textContent = name;
  card.querySelector('.meal-ingredients').textContent = ingredients.join(' · ');
  card.querySelector('.meal-time').textContent = minutes + ' мин';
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
  byId('result-count').textContent = shown.length ? 'Найдено: ' + shown.length : 'Подходящих рецептов нет';
  const notice = byId('result-note');
  notice.textContent = matchReason;
  notice.hidden = matches.length >= 5 || activeCategory !== 'all';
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
  const [name, , quantities, minutes, instructions] = recipe;
  const category = getCategory(recipe);
  const figure = document.createElement('figure');
  figure.className = 'recipe-media';
  const photo = document.createElement('img');
  photo.src = photoFor(category);
  photo.alt = '';
  figure.append(photo);
  addText(figure, 'figcaption', 'Иллюстрация к категории');

  const body = document.createElement('div');
  body.className = 'recipe-body';
  addText(body, 'p', categories[category] + ' · ' + minutes + ' мин', 'eyebrow');
  const title = addText(body, 'h1', name);
  title.id = 'card-title';
  title.tabIndex = -1;
  addRecipeSection(body, 'Ингредиенты', quantities + '; вода для варки.', 'ingredient-panel');
  addRecipeSection(body, 'Приготовление', instructions);
  addRecipeSection(body, 'Подача', 'Подайте мягкими кусочками с учётом навыков ребёнка. Во время еды посадите ребёнка прямо и оставайтесь рядом.');
  addText(body, 'a', 'Рекомендации NHS по безопасной подаче').href =
    'https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/preparing-food-safely/';
  byId('recipe').replaceChildren(figure, body);
  show('card');
}

byId('pantry-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!saved) {
    go('profile');
    return;
  }
  [matches, matchReason] = choose(split(byId('foods').value), saved);
  activeCategory = 'all';
  renderCategories();
  renderMeals();
  show('results');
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
