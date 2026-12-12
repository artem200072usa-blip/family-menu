'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// Run the actual browser scripts in their shared global scope, without DOM or network.
const context = vm.createContext({});
for (const filename of ['ingredients.js', 'toddler-recipes.js', 'catalog.js', 'foods.js', 'profile.js', 'recipes.js']) {
  vm.runInContext(readFileSync(join(__dirname, '..', filename), 'utf8'), context, { filename });
}
const { normalizePantryFoods, known, foods, readProfile, servingAdvice, generateRecipes, readyRecipes } =
  vm.runInContext('({ normalizePantryFoods, known, foods, readProfile, servingAdvice, generateRecipes, readyRecipes })', context);
const fullPantry = [...foods.keys()];
const profile = (options = {}) => readProfile({ age: 24, allergy: 'нет', ...options });

function checkMenu(menu, available, child) {
  const pantry = new Set(available);
  const ids = new Set();
  for (const recipe of menu) {
    const { id, title, ingredients, steps, amounts, minutes, min, max } = recipe;
    assert.ok(id && !ids.has(id), 'Повтор карточки ' + id);
    ids.add(id);
    assert.ok(min <= child.age && child.age <= max, title);
    assert.ok(ingredients.length && ingredients.length === new Set(ingredients).size, title);
    if (child.age < 12) assert.ok(ingredients.length <= (child.age < 9 ? 2 : 3), title);
    for (const food of ingredients) {
      const label = title + ' / ' + food;
      assert.ok(pantry.has(food), 'Нет в списке ' + label);
      assert.ok(!child.banned.has(food), 'Запрещено ' + label);
      assert.ok(foods.get(food)?.age <= child.age, 'Не подходит по возрасту ' + label);
    }
    assert.ok(Number.isFinite(minutes) && minutes > 0, title);
    assert.equal(amounts.length, ingredients.length, title);
    assert.ok(steps.length > 0, title);
    for (const text of [title, ...steps, ...amounts]) {
      assert.ok(typeof text === 'string' && text.trim(), id);
      assert.doesNotMatch(text, /undefined|null|NaN|\[object Object\]/);
    }
  }
}

test('Профиль старого формата и все допустимые возрасты от 6 до 215 полных месяцев', () => {
  const pantry = ['яблоко', 'тыква', 'яйцо', 'творог', 'перловка', 'судак'];
  for (let age = 6; age <= 215; age++) {
    const child = readProfile({ age: String(age), allergy: 'Нет', exclude: 'нет' });
    assert.equal(child.age, age);
    assert.equal(child.hasAllergy, false);
    assert.equal(child.likes.size, 0);
    const menu = generateRecipes(pantry, child);
    assert.ok(menu.length > 0, 'Нет меню в ' + age + ' мес.');
    checkMenu(menu, pantry, child);
  }
  assert.notEqual(servingAdvice(6), servingAdvice(12));
  assert.notEqual(servingAdvice(12), servingAdvice(60));
});

test('При недопустимом возрасте или непонятных ограничениях подбор закрыт', () => {
  for (const age of [undefined, null, '', '12 мес.', 0, 5, 6.5, 215.5, 216, Infinity]) {
    const child = profile({ age });
    assert.ok(child.error, String(age));
    assert.equal(generateRecipes(fullPantry, child).length, 0);
  }
  for (const [field, values] of Object.entries({
    allergy: ['', undefined, 'молко', 'молоко, неизвестный', 'вода', 'яйцо и нет'],
    exclude: ['мороквь', 'сыр и неизвестный', 'вода', 'не молоко'],
  })) {
    for (const value of values) {
      const child = profile({ [field]: value });
      assert.ok(child.error, field + ' / ' + value);
      assert.equal(child.field, field);
      assert.equal(generateRecipes(['рис', 'сыр', 'картофель'], child).length, 0);
    }
  }
});

test('Аллергены исключают производные продукты, включая составные', () => {
  const cases = [
    ['БКМ', ['молоко', 'кефир', 'ряженка', 'сливки', 'творог', 'сыр', 'сливочный сыр', 'сливочное масло', 'йогурт', 'сметана']],
    ['яичный белок', ['яйцо', 'яичная лапша', 'макароны', 'хлеб']],
    ['глютен', ['пшеничная крупа', 'мука', 'перловка', 'булгур', 'кус-кус', 'манка', 'овсянка', 'макароны', 'яичная лапша', 'лаваш']],
    ['лосось', ['треска', 'хек', 'лосось', 'минтай', 'форель', 'судак', 'горбуша']],
    ['курица', ['курица', 'куриная грудка', 'куриный фарш', 'фарш']],
    ['соя', ['тофу', 'растительное масло']],
    ['бобовые', ['красная чечевица', 'чечевица', 'стручковая фасоль', 'горох', 'зелёный горошек', 'фасоль', 'нут', 'тофу']],
    ['рис и кукуруза', ['рис', 'рисовая мука', 'кукуруза', 'кукурузный крахмал', 'кукурузная крупа']],
  ];
  for (const [allergy, blocked] of cases) {
    const child = profile({ allergy, age: 48, likes: blocked.join(', ') });
    assert.equal(child.hasAllergy, true, allergy);
    for (const food of blocked) {
      assert.ok(child.banned.has(food), allergy + ' / ' + food);
      assert.ok(!child.likes.has(food), food);
    }
    const menu = generateRecipes(fullPantry, child, Infinity);
    assert.ok(menu.length, allergy);
    checkMenu(menu, fullPantry, child);
  }
});

test('Исключения и возраст действуют и на готовые карточки, и на новые сочетания', () => {
  const { products } = normalizePantryFoods('Куриный фарш 200 г, картошка, сыр и болгарский перец', known);
  const bookIds = new Set(readyRecipes.map(r => r.id));
  for (const age of [11, 12, 35, 36]) {
    const child = profile({ age });
    const menu = generateRecipes(products, child, Infinity);
    checkMenu(menu, products, child);
    assert.equal(menu.some(r => bookIds.has(r.id)), age >= 12 && age <= 35);
    assert.ok(menu.some(r => !bookIds.has(r.id)));
  }
  const restricted = profile({ allergy: 'молоко', exclude: 'курица', likes: 'сыр, куриная грудка' });
  assert.ok(restricted.banned.has('сыр') && restricted.banned.has('куриный фарш'));
  const menu = generateRecipes(products, restricted);
  assert.ok(menu.length > 0);
  checkMenu(menu, ['картофель', 'болгарский перец'], restricted);
});

test('Новый рецепт из введённых продуктов, даже со склонениями и опечатками', () => {
  const { products, unknown } = normalizePantryFoods('Дома есть два кабачка, мороквь 2 шт, рис', known);
  assert.equal(unknown.length, 0);
  const pantry = ['кабачок', 'морковь', 'рис'];
  assert.deepEqual(new Set(products), new Set(pantry));
  const child = profile({ age: 40 });
  const menu = generateRecipes(products, child);
  assert.ok(menu.length > 1);
  assert.ok(menu.some(r => r.ingredients.length === pantry.length));
  checkMenu(menu, pantry, child);
});

test('Пустой список, неизвестные и недопустимые продукты не дополняются произвольно', () => {
  for (const pantry of [[], ['неведомый продукт'], ['соль', 'сахар', 'мёд', 'колбаса', 'сосиски', 'вода'],
    ['яйцо', 'перловка', 'молоко', 'сыр', 'виноград', 'треска']]) {
    assert.equal(generateRecipes(pantry, profile({ age: 6 })).length, 0);
  }
  assert.equal(generateRecipes(['рис', 'сыр'], profile({ allergy: 'молоко', exclude: 'рис' })).length, 0);
  for (const product of ['рис', 'банан', 'картофель', 'морковь']) {
    const child = profile({ age: 6 });
    const menu = generateRecipes([product, product, 'неизвестно'], child);
    assert.ok(menu.length, product);
    checkMenu(menu, [product], child);
  }
});

test('Любимые продукты повышают приоритет, но не отменяют запреты', () => {
  const pantry = ['курица', 'рис', 'морковь', 'банан'];
  const liked = profile({ likes: 'бананы, неизвестный' });
  assert.ok(liked.unknownLikes.includes('неизвестный'));
  assert.ok(!generateRecipes(pantry, profile(), 1)[0].ingredients.includes('банан'));
  assert.ok(generateRecipes(pantry, liked, 1)[0].ingredients.includes('банан'));
  const restricted = profile({ likes: 'банан', exclude: 'бананы' });
  assert.ok(!restricted.likes.has('банан'));
  assert.ok(generateRecipes(pantry, restricted).every(r => !r.ingredients.includes('банан')));
});

test('Большой список даёт стабильную и разнообразную выдачу с ограничением длины', () => {
  const child = profile({ likes: 'индейка' });
  const repeated = Object.freeze(Array.from({ length: 100 }, () => fullPantry).flat());
  const menu = generateRecipes(repeated, child);
  assert.equal(menu.length, 24);
  assert.ok(new Set(menu.slice(0, 8).map(r => r.kind)).size >= 3);
  assert.ok(menu[0].ingredients.some(name => child.likes.has(name)));
  checkMenu(menu, fullPantry, child);
  assert.equal(generateRecipes(fullPantry, child, 0).length, 0);
  assert.deepEqual(generateRecipes(fullPantry, child, 5).map(r => r.id), menu.slice(0, 5).map(r => r.id));
});

test('Каждый ингредиент можно явно запретить в профиле', () => {
  for (const food of fullPantry) {
    for (const field of ['allergy', 'exclude']) {
      const child = profile({ [field]: food, likes: food });
      assert.equal(child.error, undefined, field + ' / ' + food);
      assert.ok(child.banned.has(food), field + ' / ' + food);
      assert.ok(!child.likes.has(food), field + ' / ' + food);
    }
  }
});

test('Полная выдача с каждой возрастной границы содержит только подходящие продукты', () => {
  const cutoffs = [...new Set([...foods.values()].map(item => item.age))];
  for (const age of cutoffs) {
    const child = profile({ age });
    const menu = generateRecipes(fullPantry, child, Infinity);
    assert.ok(menu.length > 24, String(age));
    checkMenu(menu, fullPantry, child);
  }
});

test('Блюда с одинаковыми продуктами и разными способами приготовления сохраняются', () => {
  const menu = generateRecipes(['курица','кабачок'], profile());
  assert.ok(menu.some(r => r.title.includes('котлетки')));
  assert.ok(menu.some(r => r.kind === 'soup'));
  assert.ok(menu.some(r => r.title === 'Курица с кабачком'));
  const all = generateRecipes(fullPantry, profile({ age: 48 }), Infinity);
  assert.equal(new Set(all.map(r => r.title)).size, all.length);
  for (const recipe of [...readyRecipes,...all]) assert.ok(recipe.steps.length >= 2, recipe.title);
});

test('Любимые продукты не расширяются до возможных следов аллергенов', () => {
  const child = profile({ likes: 'яйца' });
  assert.deepEqual([...child.likes], ['яйцо']);
  for (const food of ['сливочное масло', 'рисовая мука', 'сметана', 'ряженка']) {
    const menu = generateRecipes(fullPantry, profile({ likes: food }), 5);
    assert.ok(menu.some(r => r.ingredients.includes(food)), food);
  }
});

test('Частые наборы дают осмысленный рецепт, включая варианты без яйца и молока', () => {
  for (const [pantry,expected] of [
    [['мука','молоко'], 'блинчики'], [['мука','яйцо'], 'блинчики'],
    [['картофель','молоко'], 'Молочное пюре'], [['хек','сливки','картофель'], 'Сливочный суп'],
    [['говяжий фарш','рис','морковь'], 'фрикадельками'], [['творог','яйцо','мука'], 'вареники'],
    [['огурец','помидор','яйцо'], 'Салат'], [['сыр','хлеб'], 'Тост'],
  ]) {
    const child = profile();
    const menu = generateRecipes(pantry,child);
    checkMenu(menu, pantry,child);
    assert.ok(menu.some(r => r.title.includes(expected)), expected);
  }
});
