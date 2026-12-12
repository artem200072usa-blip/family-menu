'use strict';

const productsIn = group => [...foods.keys()].filter(name => foods.get(name).group === group);
const dairyFoods = productsIn('dairy');
const wheatFoods = ['мука','пшеничная крупа','манка','кус-кус','булгур', ...productsIn('pasta'), ...productsIn('bread')];
const eggFoods = ['яйцо', ...productsIn('pasta'), ...productsIn('bread')];
const fishFoods = productsIn('fish');
const poultry = ['курица','куриная грудка','куриный фарш','индейка','фарш индейки'];
const chickenFoods = poultry.slice(0, 3);
const berries = [...productsIn('berry'), 'изюм'];
const groups = {
  'молочные продукты': dairyFoods, 'лактоза': dairyFoods, 'молоко': dairyFoods,
  'пшеница': wheatFoods, 'глютен': [...wheatFoods, 'перловка', 'овсянка'],
  'рыба': fishFoods, 'морепродукты': fishFoods, 'мясо': productsIn('meat'), 'птица': poultry,
  'курица': chickenFoods, 'индейка': ['индейка','фарш индейки'],
  'говядина': ['говядина','телятина','говяжий фарш'], 'свинина': ['свинина','свиной фарш'],
  'фарш': productsIn('meat').filter(name => name.includes('фарш')),
  'бобовые': [...productsIn('pulse'), 'зелёный горошек','стручковая фасоль','арахис','соя'],
  'ягоды': berries, 'цитрусовые': ['апельсин','мандарин'], 'соя': ['тофу'],
  'орехи': ['арахис'], 'чечевица': ['чечевица','красная чечевица'],
  'фасоль': ['фасоль','стручковая фасоль'], 'горох': ['горох','зелёный горошек'],
  'сыр': ['сыр','сливочный сыр'], 'лук': ['лук','зелёный лук'], 'кукуруза': ['кукуруза','кукурузная крупа','кукурузный крахмал'],
  'рис': ['рис','рисовая мука'], 'виноград': ['виноград','изюм'], 'абрикос': ['абрикос','курага'],
  'слива': ['слива','чернослив'], 'яйцо': eggFoods, 'мука': ['мука',...productsIn('pasta'),...productsIn('bread')],
  'макароны': productsIn('pasta'), 'хлеб': productsIn('bread'),
  'капуста': ['капуста', 'цветная капуста', 'брокколи', 'пекинская капуста', 'брюссельская капуста'],
};
const known = new Set([...foods.keys(), ...Object.keys(groups),
  'арахис','кунжут','мёд','соль','сахар','колбаса','сосиски','грибы','вода']);
const restrictionAliases = {
  'бкм':'молоко', 'абкм':'молоко', 'коровий белок':'молоко','молочный белок':'молоко',
  'белок коровьего молока':'молоко','белки коровьего молока':'молоко','казеин':'молоко',
  'яичный белок':'яйцо','белок яйца':'яйцо','желток':'яйцо','куриный белок':'яйцо',
  'миндаль':'орехи','фундук':'орехи','кешью':'орехи','грецкий орех':'орехи','грецкие орехи':'орехи',
  'фисташки':'орехи','пекан':'орехи','кедровые орехи':'орехи','бразильский орех':'орехи',
  'креветки':'морепродукты','креветка':'морепродукты','рожь':'глютен','ячмень':'глютен',
};

// A possible trace of egg in bread is relevant to allergies, but doesn't
// make bread a favourite when the child likes eggs.
const preferredGroups = new Set([
  'молочные продукты', 'рыба', 'мясо', 'птица', 'курица', 'индейка', 'говядина', 'свинина',
  'фарш', 'бобовые', 'ягоды', 'цитрусовые', 'чечевица', 'макароны',
]);

// Conservative families cover derivatives, generic mince and common composite foods.
// These rules cannot verify cross-contact or the contents of an individual package.
function expandTerms(terms, mode) {
  const result = new Set(terms);
  for (const term of terms) {
    if (mode === 'likes' && !preferredGroups.has(term)) continue;
    for (const name of groups[term] ?? []) result.add(name);
    if (mode === 'likes') continue;
    if (foods.get(term)?.group === 'meat' || ['птица','мясо'].includes(term)) result.add('фарш');
    for (const family of [chickenFoods, groups.индейка, groups.говядина, groups.свинина,
      groups.слива, groups.виноград, groups.абрикос, groups.чечевица, groups.горох]) {
      if (family.includes(term)) family.forEach(name => result.add(name));
    }
    if (mode !== 'allergy') continue;
    for (const family of [dairyFoods, fishFoods, wheatFoods, groups.фасоль, groups.кукуруза, groups.рис, groups.лук]) {
      if (family.includes(term)) family.forEach(name => result.add(name));
    }
    if (term === 'яичная лапша') eggFoods.forEach(name => result.add(name));
    if (['соя','кунжут','орехи','арахис','тофу'].includes(term)) result.add('растительное масло');
  }
  if (mode === 'allergy' && terms.length) {
    // Packaged breads and unspecified mince/oil may contain undisclosed ingredients.
    for (const name of ['хлеб','лаваш','фарш','растительное масло']) result.add(name);
    if (result.has('молоко') || result.has('соя')) productsIn('pasta').forEach(name => result.add(name));
  }
  return result;
}

function readProfile(profile) {
  const age = Number(profile?.age);
  if (!Number.isInteger(age) || age < 6 || age > 215) {
    return { error: 'Подбор доступен от 6 месяцев до 17 лет включительно. Укажите возраст в полных месяцах.' };
  }
  const banned = new Set();
  let hasAllergy = false;
  for (const key of ['allergy', 'exclude']) {
    const value = typeof profile[key] === 'string' ? profile[key].trim() : '';
    if (/^нет[.!]?$/i.test(value) || (!value && key === 'exclude')) continue;
    const { products, unknown } = normalizePantryFoods(value, known, restrictionAliases, { strict: true });
    if (!products.length || unknown.length || products.includes('вода')) {
      const field = key === 'allergy' ? 'Аллергии' : 'Исключить';
      const reason = value ? 'Не удалось учесть «' + (unknown.join(', ') || value) + '». Проверьте написание.' :
        'Укажите аллергены или подтвердите, что известных аллергий нет.';
      return { error: field + '. ' + reason, field: key };
    }
    if (key === 'allergy') hasAllergy = true;
    for (const name of expandTerms(products, key)) banned.add(name);
  }
  const liked = normalizePantryFoods(profile.likes || '', known);
  const likes = expandTerms(liked.products, 'likes');
  for (const name of banned) likes.delete(name);
  return { age, banned, likes, hasAllergy, unknownLikes: liked.unknown };
}

function allowedFood(name, profile) {
  return foods.has(name) && foods.get(name).age <= profile.age && !profile.banned.has(name);
}
function servingAdvice(age) {
  if (age < 9) return 'Если ребёнок готов к прикорму, начните с небольшого количества. Разомните или измельчите до знакомой консистенции без твёрдых частиц. Грудное молоко или смесь остаются основным питанием.';
  if (age < 12) return 'Разомните вилкой до мягкой влажной консистенции. Оставляйте небольшие мягкие комочки, только если ребёнок уже справляется с ними.';
  if (age < 24) return 'Разомните вилкой или мелко нарежьте по навыкам ребёнка. Проверьте, что нет жёстких кусочков и круглых зёрен.';
  if (age < 60) return 'Подавайте небольшими мягкими кусочками или узкими полосками. Раздавите всё круглое и уберите жёсткие части.';
  return 'Нарежьте на удобные кусочки и предложите порцию по аппетиту ребёнка.';
}
