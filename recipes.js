'use strict';

const kinds = {
  stew: 'Горячее', soup: 'Супы', puree: 'Пюре', pasta: 'Паста', fish: 'Рыба',
  porridge: 'Каши', omelet: 'Омлеты', bake: 'Запеканки', pancakes: 'Оладьи', fruit: 'Перекусы',
};
const capitalize = text => text[0].toUpperCase() + text.slice(1);
const listNames = names => names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' и ' + names.at(-1);
const ofFoods = names => listNames(names.map(name => foods.get(name).of));
function withFoods(names) {
  if (!names.length) return '';
  const text = listNames(names.map(name => foods.get(name).withName));
  return (/^(?:с[бвгджзклмнпрстфхцчшщ]|шп|сл|ль|рж)/.test(text) ? ' со ' : ' с ') + text;
}
const isMince = name => name.includes('фарш');
const isLentil = name => name.includes('чечевица');
const isGrain = name => foods.get(name).group === 'grain';
const liquidDairy = ['молоко','ряженка','кефир','сливки'];
const foodLabels = {
  'мука': 'Пшеничная мука', 'овсянка': 'Овсяные хлопья', 'зелёный горошек': 'Зелёный горошек без соли',
  'кукуруза': 'Зёрна сладкой кукурузы без соли', 'нут': 'Уже отваренный нут без соли',
  'фасоль': 'Полностью сваренная фасоль без соли', 'горох': 'Колотый горох',
  'йогурт': 'Натуральный йогурт без добавок', 'сыр': 'Сыр с низким содержанием соли',
  'молоко': 'Пастеризованное молоко', 'манка': 'Манная крупа',
  'хлеб': 'Хлеб без семян и орехов', 'лаваш': 'Тонкий лаваш без добавок',
  'растительное масло': 'Растительное масло без добавок', 'фарш': 'Мясной фарш известного состава без добавок',
};
function amountsFor(items, sizes) {
  return items.map(name => {
    const food = foods.get(name);
    let label = foodLabels[name] || capitalize(name);
    if (food.group === 'fish') label = 'Филе ' + food.of + ' без костей';
    if (food.group === 'meat' && !isMince(name)) label = 'Мякоть ' + food.of;
    if (food.group === 'meat' && isMince(name) && name !== 'фарш') label += ' без добавок';
    if (isGrain(name) || food.group === 'pasta' || isLentil(name) || name === 'горох') label += ' (сухой вес)';
    const unit = name === 'яйцо' ? 'шт.' : liquidDairy.includes(name) ? 'мл' : 'г';
    return label + ' — ' + (sizes[name] ?? food.size) + ' ' + unit;
  });
}

// Preparation instructions are picked only from the actual ingredients.
const vegObject = {
  'тыква':'тыкву', 'капуста':'капусту', 'пекинская капуста':'пекинскую капусту',
  'брюссельская капуста':'брюссельскую капусту', 'цветная капуста':'цветную капусту',
  'свёкла':'свёклу', 'стручковая фасоль':'стручковую фасоль', 'кукуруза':'зёрна кукурузы',
};
function prepareVeg(items) {
  const has = name => items.includes(name);
  const vegetables = items.filter(name => foods.get(name).group === 'veg');
  const greens = items.find(name => ['петрушка','укроп','зелёный лук'].includes(name));
  const steps = [];
  if (vegetables.length) {
    const names = listNames(vegetables.map(name => vegObject[name] || name));
    let prep = 'Вымойте ' + names + '.';
    if (has('сельдерей') || has('стручковая фасоль')) prep += ' Уберите жёсткие волокна.';
    if (has('тыква') || has('кабачок') || has('болгарский перец')) prep += ' Удалите семена.';
    if (vegetables.some(name => ['картофель','батат','морковь','тыква','кабачок','баклажан','свёкла'].includes(name))) prep += ' Срежьте плотную кожуру.';
    if (!vegetables.every(name => ['кукуруза','зелёный горошек'].includes(name))) prep += ' Удалите жёсткие части и мелко нарежьте.';
    steps.push(prep);
  }
  if (has('лук') || has('чеснок')) steps.push('Очистите и мелко нарежьте ' + (has('лук') ? 'лук.' : 'чеснок.'));
  if (vegetables.length || has('лук') || has('чеснок')) {
    steps.push('Тушите под крышкой с небольшим количеством воды до мягкости.' +
      (vegetables.length > 1 ? ' Начните с самых плотных овощей, нежные добавьте ближе к концу.' : ''));
  }
  if (has('помидор') || has('болгарский перец')) steps.push('Удалите остатки кожицы и разомните мякоть.');
  if (has('кукуруза') || has('зелёный горошек')) steps.push('Измельчите блендером и протрите через сито, чтобы не осталось целых зёрен и оболочек.');
  if (greens) steps.push('Промойте ' + (greens === 'петрушка' ? 'петрушку' : greens) + ', удалите грубые стебли. Мелко порубите и припустите в ложке воды до мягкости.');
  return steps;
}
function prepareFruit(items) {
  const has = name => items.includes(name);
  const steps = [];
  const fruit = items.filter(name => ['fruit','fresh'].includes(foods.get(name).group));
  if (fruit.length) {
    let prep = 'Вымойте и очистите ' + (fruit.length === 1 ? 'плод.' : 'плоды.');
    if (has('яблоко') || has('груша')) prep += ' Удалите сердцевину.';
    if (fruit.some(name => ['авокадо','абрикос','слива','персик','манго','арбуз','дыня'].includes(name))) prep += ' Уберите все косточки.';
    if (has('апельсин') || has('мандарин')) prep += ' Снимите плёнки с долек и удалите косточки.';
    steps.push(prep);
    if (fruit.some(name => foods.get(name).time > 5)) {
      steps.push('Нарежьте плотную мякоть, потушите с двумя ложками воды до мягкости и разомните.');
    }
    if (fruit.some(name => foods.get(name).time === 5)) steps.push('Спелую мягкую мякоть разомните вилкой.');
  }
  if (items.some(name => foods.get(name).group === 'dried')) steps.push('Промойте сухофрукты, проверьте, что нет косточек. Мелко нарежьте, проварите до мягкости и измельчите в однородное пюре.');
  if (items.some(name => foods.get(name).group === 'berry')) {
    let prep = 'Переберите и промойте ягоды.';
    if (has('виноград') || has('вишня') || has('черешня')) prep += ' Удалите все косточки.';
    if (has('виноград')) prep += ' Каждую виноградину разрежьте вдоль на четыре части.';
    steps.push(prep + ' Прокипятите ягоды в небольшом количестве воды не менее минуты, разомните и протрите через сито.');
  }
  return steps;
}
function prepareProtein(name) {
  const { group, of } = foods.get(name);
  if (group === 'fish') return ['Уберите кожу и кости. Приготовьте филе на пару до 63 °C в центре. Разберите на мелкие хлопья и ещё раз проверьте, нет ли костей.'];
  if (group === 'pulse') {
    if (name === 'тофу') return ['Раскрошите натуральный тофу, прогрейте в воде по инструкции на упаковке и разомните.'];
    if (['нут','фасоль'].includes(name)) return ['Промойте готовые бобовые, прогрейте в чистой воде и разомните до однородности. Удалите грубые оболочки.'];
    return ['Промойте бобовые и сварите в воде по инструкции до разваривания. Разомните, чтобы не осталось целых зёрен.'];
  }
  if (isMince(name)) return ['Потушите фарш с небольшим количеством воды, разбивая комочки лопаткой. Доведите до 74 °C внутри и проверьте термометром.'];
  return ['Удалите кости, кожу и лишний жир. Мякоть ' + of + ' нарежьте поперёк волокон и тушите с водой до мягкости. Убедитесь с помощью термометра, что мясо прогрелось внутри до 74 °C. Мелко нарежьте.'];
}
function prepareBase(name) {
  if (name === 'манка') return 'Всыпьте манную крупу тонкой струйкой в кипящую воду, непрерывно помешивая. Варите на слабом огне по инструкции на упаковке, пока каша не загустеет.';
  if (name === 'овсянка') return 'Сварите овсяные хлопья на воде по инструкции на упаковке до мягкости.';
  if (isGrain(name)) return 'Приготовьте крупу на воде по инструкции на упаковке. Разварите до мягкости, при необходимости подливая воду. Разомните крупные зёрна.';
  return 'Отварите ' + (name === 'яичная лапша' ? 'лапшу' : 'макароны') + ' до мягкости. Оставьте пару ложек отвара. Укоротите длинные полоски, разрежьте крупные кусочки.';
}
const dairyObject = name => ({'сметана':'сметану','ряженка':'ряженку'}[name] || name);
function finish(name) {
  if (!name) return '';
  if (name === 'сыр') return 'Мелко натрите сыр и вмешайте в горячее блюдо, чтобы он расплавился.';
  if (name === 'сливки') return 'Влейте сливки, размешайте и ещё раз прогрейте.';
  if (name.includes('масло')) return 'Добавьте масло в тёплое блюдо и размешайте.';
  return 'Немного остудите блюдо, добавьте ' + dairyObject(name) + ' и перемешайте до однородности.';
}
function catalogKind([title, items]) {
  if (/суп/i.test(title)) return 'soup';
  if (/запекан/i.test(title)) return 'bake';
  if (/омлет|скрэмбл/i.test(title)) return 'omelet';
  if (/макароны/i.test(title)) return 'pasta';
  if (/каш[аи]|овсян|молочный рис/i.test(title)) return 'porridge';
  if (/пюре/i.test(title)) return 'puree';
  if (items.some(name => fishFoods.includes(name))) return 'fish';
  if (items.some(name => ['fruit','berry'].includes(foods.get(name).group))) return 'fruit';
  return 'stew';
}

const readyRecipes = catalog.map(row => {
  const [title, ingredients, amounts, minutes, instructions, info] = row;
  const steps = instructions.replace(/([.!])\s+(?=[А-ЯЁ])/g,'$1\n').split('\n');
  return { id: 'book/' + title, title, ingredients, amounts: amounts.replace(/\.$/,'').split(/; |, /),
    minutes, steps, kind: catalogKind(row), source: info.sourceUrl, min: info.minAge, max: info.maxAge };
});

// Every candidate, including saved and hand-written recipes, goes through the same gate.
function generateRecipes(products, profile, limit = 24) {
  if (profile.error) return [];
  const allowed = new Set(products.filter(name => allowedFood(name, profile)));
  const { age, likes } = profile;
  const likedFirst = (a,b) => Number(likes.has(b)) - Number(likes.has(a));
  const preferred = [...allowed].sort(likedFirst);
  const group = (...keys) => preferred.filter(name => keys.includes(foods.get(name).group));
  const take = (...names) => names.filter(name => allowed.has(name)).sort(likedFirst);
  const veg = group('veg'), fruits = group('fruit','berry','dried'), fresh = group('fresh');
  const bases = group('grain','pasta'), proteins = group('meat','fish','pulse');
  const accent = group('accent')[0];
  const creamy = take('сыр','сливочный сыр','сливки','сметана','йогурт','сливочное масло','растительное масло')[0];
  const coldDairy = take('творог','йогурт','кефир','ряженка','сметана','сливочный сыр');
  const flour = take('мука','рисовая мука')[0];
  const egg = allowed.has('яйцо'), milk = allowed.has('молоко');
  const candidates = new Map();
  const titles = new Set();
  function offer(recipe, technique = recipe.kind) {
    if (age < recipe.min || age > recipe.max || !recipe.ingredients.every(name => allowed.has(name))) return;
    if (age < 9 && recipe.ingredients.length > 2) return;
    if (age < 12 && recipe.ingredients.length > 3) return;
    const key = technique + '/' + recipe.ingredients.slice().sort().join('/');
    if (candidates.has(key) || titles.has(recipe.title)) return;
    titles.add(recipe.title);
    candidates.set(key, recipe);
  }
  for (const recipe of readyRecipes) offer(recipe);
  function add(kind, title, items, steps, extra = 0, sizes = {}, min = 6, technique = kind) {
    const ingredients = [...new Set(items.filter(Boolean))];
    const minutes = Math.max(...ingredients.map(name => foods.get(name).time), 5) + extra;
    const minAge = Math.max(min, ...ingredients.map(name => foods.get(name).age),
      ingredients.length > 3 ? 12 : ingredients.length > 2 ? 9 : 6);
    offer({ id: kind + '/' + title + '/' + ingredients.join('/'), title, ingredients, steps: steps.filter(Boolean),
      kind, minutes, amounts: amountsFor(ingredients, sizes), min: minAge, max: 215 }, technique);
  }

  // Recipes with their own techniques get first choice over the general variations.
  if (age >= 12) {
    const root = take('картофель','батат')[0];
    if (root && milk) {
      const butter = take('сливочное масло')[0];
      add('puree', 'Молочное пюре из ' + ofFoods([root]), [root,'молоко',butter],
        ['Очистите клубень, нарежьте и залейте водой. Сварите до мягкости, слейте воду.',
          'Разомните горячую мякоть толкушкой. Понемногу влейте подогретое молоко и перемешайте до гладкости.',finish(butter)],
        5,{[root]:120,молоко:35});
    }
    if (allowed.has('творог') && egg && allowed.has('мука')) {
      add('stew','Ленивые вареники',['творог','яйцо','мука'],[
        'Разотрите творог с яйцом. Всыпьте муку и замесите мягкое тесто.',
        'На силиконовом коврике раскатайте тесто слоем в полсантиметра. Нарежьте короткими узкими полосками.',
        'Опускайте полоски по одной в кипящую воду. После всплытия варите ещё 3–4 минуты. Проверьте, что внутри нет сырого теста и температура достигла 74 °C.',
        'Слегка остудите. Разрежьте на мелкие кусочки, для малышей разомните с ложкой отвара.',
      ],10,{творог:180,мука:60},12,'dumplings');
    }
    const fillet = group('fish')[0];
    if (fillet && root) {
      const cream = take('сливки','молоко')[0];
      const extra = take('брокколи','морковь','кабачок')[0];
      const vegs = [root,extra].filter(Boolean);
      add('soup', (cream ? 'Сливочный суп из ' : 'Рыбный суп из ') + ofFoods([fillet]) + withFoods(vegs),
        [fillet,...vegs,cream],[...prepareVeg(vegs),
          'Добавьте 100 мл воды и разомните овощи в густое пюре.' + (cream ? ' Влейте ' + cream + '.' : '') + ' Доведите до кипения.',
          ...prepareProtein(fillet),'Добавьте мелкие хлопья рыбы в суп и прогрейте ещё минуту.'],
        10,{молоко:35},12,'fishSoup');
    }
    const mince = group('meat').find(isMince);
    if (mince && (root || allowed.has('рис'))) {
      const base = root || 'рис';
      const vegs = [root,...take('морковь','лук')].filter(Boolean);
      add('soup','Суп с фрикадельками из ' + ofFoods([mince]),[mince,base,...vegs],
        [...prepareVeg(vegs), !root && prepareBase('рис'),
          'Хорошо вымешайте фарш с чайной ложкой воды. Слепите маленькие плоские фрикадельки.',
          'Вскипятите в сотейнике 200 мл воды. По одной опустите фрикадельки и варите до 74 °C в центре по термометру.',
          'Добавьте остальные готовые ингредиенты и проварите вместе ещё 3 минуты. Перед подачей полностью разомните каждую фрикадельку вилкой.'],
        15,{},12,'meatballSoup');
    }
    if (allowed.has('банан') && milk) {
      add('fruit','Банановый крем на молоке',['банан','молоко'],
        ['Вымойте и очистите спелый банан. Разомните мякоть вилкой.',
          'Добавьте немного тёплого пастеризованного молока и взбейте до консистенции густого крема. Подавайте ложкой.'],
        0,{банан:80,молоко:20});
    }
  }

  // Use bounded combinations so that a very full fridge stays responsive.
  for (const [i, main] of veg.entries()) {
    const other = veg[i+1] || veg[0];
    const pair = veg.length > 1 ? [main, other] : [main];
    const blended = age < 9 || pair.length === 1 ? [main] : pair;
    add('puree', 'Пюре из ' + ofFoods(blended), blended, [...prepareVeg(blended),
      'Разомните вилкой или измельчите с ложкой отвара до однородности.']);
    const soupVeg = age >= 12 ? [...pair, ...veg.filter(v => !pair.includes(v)).slice(0,1)] : pair;
    const topping = age >= 12 ? take('сливки','сметана','сливочный сыр')[0] : null;
    add('soup', 'Крем-суп из ' + ofFoods(soupVeg) + withFoods([topping].filter(Boolean)),
      [...soupVeg, topping], [...prepareVeg(soupVeg),
        'Влейте около 100 мл горячей воды, измельчите до гладкости и снова доведите до кипения.', finish(topping)], 5);
    if (pair.length > 1 || creamy || accent) {
      const extras = [accent, creamy].filter(Boolean);
      add('stew', 'Рагу из ' + ofFoods(pair) + withFoods(extras), [...pair, ...extras],
        [...prepareVeg([...pair, ...take(accent)]), 'Перемешайте и слегка разомните овощи, оставив немного отвара.', finish(creamy)], 5, {}, 9);
    }
    if (age >= 12 && allowed.has('творог')) {
      add('puree', 'Творожный крем' + withFoods([main]), ['творог',main],
        [...prepareVeg([main]), 'Слегка остудите и взбейте с творогом. Если крем получился слишком густым, добавьте ложку воды.']);
    }
  }

  for (const base of bases) {
    const pasta = !isGrain(base);
    const kind = pasta ? 'pasta' : 'stew';
    const name = base === 'манка' ? 'Манная каша' : capitalize(base);
    const baseStep = prepareBase(base);
    const additions = take(creamy, accent);
    if (additions.length || pasta) {
      add(kind, name + (additions.length ? withFoods(additions) : ' без добавок'), [base,...additions],
        [baseStep, ...prepareVeg(take(accent)), accent && 'Смешайте с готовым гарниром.', finish(creamy)]);
    }
    for (const main of veg.slice(0, 5)) {
      const part = [main, ...veg.filter(v => v !== main).slice(0, age < 9 ? 0 : 1)];
      const extras = age < 12 ? [] : additions.slice(0,1);
      const flavor = [...part,...extras];
      const title = pasta ? name + ' с соусом из ' + ofFoods(flavor) : name + withFoods(flavor);
      add(kind, title, [base,...flavor], [baseStep, ...prepareVeg(flavor),
        pasta ? 'Измельчите овощи с ложкой отвара в соус и смешайте с пастой.' :
        'Смешайте крупу с овощами и потомите под крышкой ещё пару минут.', finish(extras.includes(creamy) ? creamy : null)], 5);
      if (age >= 12 && egg) add('bake', 'Запеканка из ' + ofFoods([base]) + withFoods([main]),
        [base, main, 'яйцо', ...take('сыр')], [baseStep, ...prepareVeg([main]),
          'Слегка остудите, соедините со взбитым яйцом и выложите в силиконовую форму тонким слоем.' + (allowed.has('сыр') ? ' Присыпьте мелко натёртым сыром.' : ''),
          'Выпекайте при 180 °C около 20 минут, до 74 °C в центре запеканки.'], 25);
    }
    if (!pasta) {
      const porridge = ({рис:'Рисовая каша',гречка:'Гречневая каша',овсянка:'Овсяная каша',манка:'Манная каша',
        пшено:'Пшённая каша',перловка:'Перловая каша','кукурузная крупа':'Кукурузная каша','пшеничная крупа':'Пшеничная каша'})[base] || 'Каша из ' + ofFoods([base]);
      const dairy = take('молоко','сливочное масло','йогурт')[0];
      const withMilk = dairy === 'молоко';
      for (const fruit of [null, ...fruits.slice(0,6)]) {
        const flavor = [fruit, !withMilk && dairy].filter(Boolean);
        const name = porridge + (withMilk ? ' на молоке' : flavor.length ? '' : ' на воде') + withFoods(flavor);
        add('porridge', name, [base,fruit,dairy],
          [baseStep, withMilk && 'Влейте молоко и варите на слабом огне ещё 5 минут, помешивая до загустения.',
            ...(fruit ? prepareFruit([fruit]) : []), fruit && 'Смешайте фруктовое пюре с тёплой кашей.', !withMilk && finish(dairy)],
          withMilk ? 5 : 0, { молоко: 60, йогурт: 25 });
      }
    }
  }

  for (const protein of proteins) {
    const type = foods.get(protein).group;
    const prep = prepareProtein(protein);
    const side = veg.slice(0,age < 9 ? 1 : 2);
    const herb = age >= 12 ? accent : null;
    const vegetables = [...side, herb].filter(Boolean);
    const title = type === 'fish' ? capitalize(protein) + ' на пару' :
      type === 'pulse' ? 'Пюре из ' + ofFoods([protein]) :
      isMince(protein) ? 'Тушёный ' + protein : capitalize(protein) + (vegetables.length ? '' : ' в собственном соку');
    add(type === 'fish' ? 'fish' : type === 'pulse' ? 'puree' : 'stew',
      title + withFoods(vegetables), [protein,...vegetables], [...prepareVeg(vegetables), ...prep,
        vegetables.length ? 'Соедините все ингредиенты и разомните с ложкой отвара.' : 'Разомните с небольшим количеством тёплой воды для мягкости.'], 5);
    const savoryBases = bases.filter(name => !['манка','овсянка'].includes(name));
    const base = savoryBases[0];
    const soupExtras = [side[0], base || side[1], herb].filter(Boolean).slice(0, age < 9 ? 1 : age < 12 ? 2 : 3);
    if (soupExtras.length || type === 'pulse') {
      add('soup', (type === 'pulse' ? 'Суп-пюре из ' : 'Суп из ') + ofFoods([protein]) + withFoods(soupExtras),
        [protein,...soupExtras], [...prep, ...prepareVeg(soupExtras.filter(name => name !== base)),
          soupExtras.includes(base) && prepareBase(base),
          'Переложите всё в сотейник, влейте около 150 мл воды и доведите до кипения. Томите 5 минут.',
          type === 'pulse' ? 'Взбейте блендером до однородности.' : 'Разомните крупные кусочки и проверьте температуру перед подачей.'], 10);
    }
    for (const grain of savoryBases.slice(0,4)) {
      const pasta = !isGrain(grain);
      const extras = [...veg.filter(v => !['картофель','батат'].includes(v)).slice(0,2),herb].filter(Boolean)
        .slice(0,age < 9 ? 0 : age < 12 ? 1 : 3);
      add(pasta ? 'pasta' : type === 'fish' ? 'fish' : 'stew',
        capitalize(grain) + withFoods([protein, ...extras.slice(0,2)]), [grain,protein,...extras],
        [prepareBase(grain), ...prep, ...prepareVeg(extras),
          pasta ? 'Разомните с небольшим количеством отвара до густого соуса и перемешайте с пастой.' :
            'Соедините с крупой, добавьте пару ложек горячей воды и прогрейте под крышкой. Разомните крупные кусочки.'], 5);
    }
    if (age >= 12 && type === 'meat') {
      const filling = take('кабачок','тыква','морковь','картофель')[0];
      add('stew', 'Паровые котлетки из ' + ofFoods([protein]) + withFoods(filling ? [filling] : []),
        [protein,filling], [filling && 'Очищенный овощ мелко натрите и слегка отожмите.',
          (isMince(protein) ? 'Вымешайте фарш' : 'Удалите кости, жир и кожу, дважды пропустите мясо через мясорубку. Вымешайте фарш') +
          (filling ? ' с тёртым овощем.' : ' с ложкой холодной воды.'),
          'Сформируйте тонкие плоские котлетки. Готовьте на пару около 20 минут, до 74 °C внутри по термометру.',
          'Разломите на небольшие кусочки. Если котлетки суховаты, добавьте ложку тёплой воды.'], 5, {[protein]: 90, [filling]: 25}, 12, 'cutlets');
    }
    if (age >= 12 && allowed.has('картофель')) {
      const extra = take('сыр')[0];
      add('bake','Картофельная запеканка' + withFoods([protein]), ['картофель',protein,extra],
        ['Очистите картофель, нарежьте и сварите до мягкости. Разомните с ложкой отвара.', ...prep,
          'Выложите в форму половину пюре, затем начинку и оставшееся пюре.' + (extra ? ' Натрите сверху сыр.' : ''),
          'Выпекайте при 180 °C около 15 минут, пока центр не прогреется до 74 °C.'], 20, { картофель: 105 }, 12);
    }
  }

  if (egg) {
    const mix = [...take('молоко','сыр'), ...veg.slice(0,1),accent].filter(Boolean).slice(0,age < 12 ? 1 : 4);
    for (const filling of [mix, ...veg.slice(0,4).map(item => [item]), []]) {
      const plant = filling.filter(item => ['veg','accent'].includes(foods.get(item).group));
      add('omelet', 'Паровой омлет' + (filling.includes('молоко') ? ' на молоке' : '') +
          withFoods(filling.filter(n => n !== 'молоко')), ['яйцо',...filling],
        [...(plant.length ? prepareVeg(plant) : []),
          'Взбейте яйцо с ' + (filling.includes('молоко') ? 'молоком.' : 'ложкой воды.') +
          (filling.includes('сыр') ? ' Вмешайте мелко натёртый сыр.' : '') +
          (plant.length ? ' Добавьте подготовленную начинку.' : ''),
          'Вылейте смесь в небольшую жаропрочную форму. Готовьте на пару около 15 минут до полного схватывания и 71 °C в центре.'],
        plant.length ? 15 : 5, {молоко: 20});
    }
    if (age >= 12 && allowed.has('творог')) {
      const fruit = fruits.find(name => !['киви','мандарин','апельсин','арбуз','дыня'].includes(name));
      add('bake', 'Творожное суфле' + withFoods(fruit ? [fruit] : []), ['творог','яйцо',fruit],
        [...(fruit ? prepareFruit([fruit]) : []), 'Разотрите творог с яйцом до гладкости.' + (fruit ? ' Вмешайте фруктовое пюре.' : ''),
          'Переложите в небольшие силиконовые формы. Выпекайте при 175 °C около 25 минут до полного схватывания и 74 °C внутри.'], 20, {творог:100, [fruit]:25});
      if (flour) add('pancakes', 'Сырники в духовке', ['творог','яйцо',flour],
        ['Смешайте рассыпчатый творог с яйцом, затем вмешайте муку. Оставьте на 10 минут.',
          'Разложите по небольшим силиконовым формам тонким слоем. Выпекайте при 180 °C около 20 минут до 74 °C внутри, без сырого теста.',
          'Остудите. Удалите жёсткую корочку и разломите на небольшие кусочки.'], 20, {творог:180, [flour]:35});
    }
    const pancakeBase = flour ? take('банан','кабачок','тыква','яблоко','морковь','кефир','молоко')[0] : take('банан')[0];
    if (pancakeBase && (flour || pancakeBase === 'банан') && age >= 12) {
      const liquid = liquidDairy.includes(pancakeBase);
      const prep = liquid ? [] : veg.includes(pancakeBase) ?
        [...prepareVeg([pancakeBase]), 'Слейте лишнюю воду, разомните мякоть вилкой и остудите.'] : prepareFruit([pancakeBase]);
      add('pancakes', (liquid ? 'Оладьи на ' + (pancakeBase === 'кефир' ? 'кефире' : 'молоке') :
        'Оладьи из ' + ofFoods([pancakeBase])), ['яйцо',pancakeBase,flour], [...prep,
        'Взбейте яйцо и добавьте ' + (liquid ? pancakeBase : 'размятую мякоть') + '.' + (flour ? ' Всыпьте муку и перемешайте до однородности.' : ''),
        'Выкладывайте по столовой ложке на разогретую антипригарную сковороду. Готовьте под крышкой на слабом огне с двух сторон до 74 °C внутри. Проверьте, что нет сырого теста.',
        'Остудите и нарежьте мягкими полосками.'], 15, {[pancakeBase]:liquid ? 65 : 80, [flour]:liquid ? 60 : 25});
    }
    if (milk && age >= 12) add('bake','Яичное суфле на молоке', ['яйцо','молоко'],
      ['Взбейте яйцо до пены. Тонкой струёй влейте молоко, аккуратно перемешивая.',
        'Заполните жаропрочную форму на две трети. Выпекайте при 170 °C около 25 минут до 74 °C внутри и полного схватывания.'], 15, {молоко:50});
  }
  if (age >= 12 && flour && (egg || milk)) {
    if (egg || flour === 'мука') {
      const liquid = milk ? 'молоко' : '60 мл воды';
      const mix = egg ? 'Взбейте яйцо, добавьте ' + liquid + '. Постепенно всыпьте муку, помешивая венчиком.' :
        'Понемногу добавляйте молоко к муке, размешивая венчиком, чтобы не осталось комков.';
      add('pancakes', 'Мягкие блинчики на ' + (milk ? 'молоке' : 'воде'), [flour, ...take('молоко','яйцо')],
        [mix + ' Дайте тесту постоять 10 минут. Оно должно легко растекаться по сковороде. При необходимости добавьте ложку воды.',
          'Разогрейте антипригарную сковороду. Наливайте тесто тонким слоем, по одному небольшому блинчику за раз.',
          'Готовьте на среднем огне с двух сторон до полной готовности. Проверьте, что в середине нет сырого теста.',
          'Сложите блинчики стопкой под крышку, чтобы они остались мягкими. Остудите и нарежьте узкими короткими полосками.'],
        egg ? 15 : 25, { [flour]: egg ? 40 : 50, молоко: egg ? 60 : 100 }, 12, 'crepes');
    }
    if (milk && flour === 'рисовая мука') {
      add('porridge','Нежная каша из рисовой муки', [flour,'молоко'],
        ['Разведите рисовую муку в холодном молоке, тщательно размешайте венчиком.',
          'Помешивая, доведите до кипения. Варите на слабом огне до полной готовности муки по инструкции на упаковке. При необходимости подлейте воды.',
          'Разотрите оставшиеся комочки и слегка остудите.'], 10, { [flour]: 12, молоко: 120 });
    }
  }
  if (milk && allowed.has('кукурузный крахмал')) {
    const fruit = fruits[0];
    add('fruit', 'Молочный крем' + withFoods(fruit ? [fruit] : []), ['молоко','кукурузный крахмал',fruit],
      [...(fruit ? prepareFruit([fruit]) : []), 'Размешайте крахмал в холодном молоке и доведите до кипения, непрерывно помешивая.',
        'Проварите до загустения и остудите.' + (fruit ? ' Выложите сверху пюре.' : '')], 10);
  }
  for (const [i, fruit] of fruits.entries()) {
    const pair = [fruit,...fruits.slice(i+1,i+2)];
    if (fruit === 'банан' && fresh.includes('авокадо')) pair.splice(1,1,'авокадо');
    if (pair.length > 1 || foods.get(fruit).group !== 'dried') {
      add('fruit','Пюре из ' + ofFoods(pair), pair, [...prepareFruit(pair),
        pair.length > 1 ? 'Смешайте обе части пюре до однородности.' : 'Проверьте, что в пюре не осталось крупных кусочков.']);
    }
    for (const dairy of coldDairy.slice(0,3)) {
      const title = ['сметана','сливочный сыр'].includes(dairy) ? 'Пюре из ' + ofFoods(pair) + withFoods([dairy]) :
        capitalize(dairy) + withFoods(pair);
      add('fruit', title, [dairy,...pair],
        [...prepareFruit(pair), (pair.some(name => foods.get(name).time > 5) ? 'Дайте пюре остыть. ' : '') +
          'Добавьте ' + dairyObject(dairy) + ' и перемешайте до однородности.']);
    }
    if (fruit === 'яблоко' || fruit === 'груша') {
      const filling = take('творог','банан')[0];
      add('fruit', (fruit === 'яблоко' ? 'Печёное яблоко' : 'Запечённая груша') + withFoods(filling ? [filling] : []), [fruit,filling],
        ['Снимите кожуру, удалите сердцевину и нарежьте мякоть тонкими дольками.',
          'Выложите в форму, добавьте две ложки воды. Накройте и запекайте при 180 °C около 20 минут до мягкости.',
          'Разомните тёплые дольки вилкой.' + (filling === 'творог' ? ' Добавьте творог и перемешайте.' : filling ? ' Очистите и разомните банан, смешайте с пюре.' : '')], 10, {[fruit]:100}, 6, 'bakedFruit');
    }
  }
  if (age >= 12 && coldDairy.includes('творог')) {
    const dressing = take('йогурт','сметана','кефир','ряженка','молоко')[0];
    add('fruit','Нежный творожный крем' + withFoods(dressing ? [dressing] : []), ['творог',dressing],
      ['Протрите творог через сито.', 'Добавьте ' + (dressing ? dairyObject(dressing) : 'чайную ложку кипячёной воды') + ' и взбейте до гладкости.'], 0,
      {молоко:20, кефир:20, йогурт:20, ряженка:20});
  }
  const cookedEgg = 'Сварите яйцо вкрутую до плотного белка и желтка. Остудите, очистите и разомните с ложкой воды.';
  const salad = [...fresh, ...take('помидор')];
  if (salad.length && (fresh.length || (egg && age >= 12))) {
    const dressing = take('творог','йогурт','сметана','сливочный сыр','растительное масло')[0];
    const items = [...salad,dressing].filter(Boolean);
    const prep = ['Вымойте и очистите плоды.',
      salad.includes('огурец') && 'Уберите крупные семена и мелко натрите огурец.',
      salad.includes('авокадо') && 'Выньте косточку авокадо и разомните мякоть вилкой.',
      salad.includes('помидор') && 'Проверьте, что на помидоре не осталось кожицы, удалите жёсткую сердцевину и разомните мякоть.'].filter(Boolean).join(' ');
    if (fresh.length) {
      add('fruit', (items.length === 1 ? 'Пюре из ' : 'Мягкий салат из ') + ofFoods(salad) + withFoods(take(dressing)),
        items, [prep, dressing ? 'Добавьте ' + dairyObject(dressing) + ' и разотрите до мягкости.' : 'Разомните крупные кусочки.']);
    }
    if (egg && age >= 12) {
      add('fruit', 'Салат из ' + ofFoods(salad) + ' с яйцом', [...items, 'яйцо'],
        [cookedEgg, prep, 'Смешайте с яйцом' + (dressing ? ', добавьте ' + dairyObject(dressing) : '') + '. Разомните крупные кусочки.'], 5, {}, 12);
    }
  }
  if (age >= 12) for (const bread of group('bread')) {
    for (const spread of take('авокадо','творог','сливочный сыр','банан','сыр','яйцо')) {
      const topping = spread === 'яйцо' ? cookedEgg :
        spread === 'сыр' ? 'Натрите сыр как можно мельче.' :
        spread === 'авокадо' || spread === 'банан' ? prepareFruit([spread]).join(' ') :
        'Разотрите начинку до гладкости.';
      add('fruit', (bread === 'хлеб' ? 'Тост' : 'Лаваш') + withFoods([spread]), [bread,spread],
        [topping, 'Слегка подсушите ' + bread + ', не доводя до жёсткой корочки. Разложите начинку тонким слоем и нарежьте узкими короткими полосками.'], 5, {}, 12);
    }
  }
  return rankRecipes([...candidates.values()], likes, limit);
}

function rankRecipes(recipes, likes, limit) {
  // Reward preferences and coverage while reducing repeated variations of a single dish.
  const pool = recipes.map(recipe => ({
    recipe, score: 2 * Math.min(4, recipe.ingredients.length) + (recipe.source ? 1 : 0) +
      (recipe.ingredients.some(name => likes.has(name)) ? 7 : 0) - recipe.minutes / 100,
  }));
  const shown = [];
  while (pool.length && shown.length < limit) {
    let pick = 0;
    for (let i = 1; i < pool.length; i++) if (pool[i].score > pool[pick].score) pick = i;
    const [{ recipe }] = pool.splice(pick,1);
    shown.push(recipe);
    for (const item of pool) {
      if (recipe.kind === item.recipe.kind) item.score -= 3;
      if (recipe.ingredients[0] === item.recipe.ingredients[0]) item.score -= 1;
    }
  }
  return shown;
}
