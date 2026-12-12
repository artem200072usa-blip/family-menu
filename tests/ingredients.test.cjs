'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const app = vm.createContext({});
for (const filename of ['ingredients.js', 'foods.js', 'profile.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', filename), 'utf8'), app, { filename });
}
const known = vm.runInContext('known', app);
const restrictions = vm.runInContext('restrictionAliases', app);
const parse = (input, strict = false) => structuredClone(
  app.normalizePantryFoods(input, known, strict ? restrictions : {}, { strict }),
);

test('Названия и падежные формы из рецептов распознаются в обоих режимах', () => {
  for (const [name, { of, withName }] of vm.runInContext('foods', app)) {
    for (const input of [name, of, withName]) {
      for (const strict of [false, true]) {
        const result = parse(input, strict);
        assert.deepEqual(result.products, [name], input);
        assert.deepEqual(result.unknown, [], input);
      }
    }
  }
});

test('Разговорный ввод, количество, единицы, дробные значения и переносы строк', () => {
  const result = parse('У меня есть 2 яйца, 300г картошки, молоко 2,5%, сыр.\n• 1/2 кг филе курицы и морковка');
  assert.deepEqual(result.products, ['яйцо', 'картофель', 'молоко', 'сыр', 'куриная грудка', 'морковь']);
  assert.deepEqual(result.unknown, []);
});

test('Составные продукты в списке без запятых распознаются целиком', () => {
  const result = parse('фарш из индейки красная чечевица рисовая мука зелёный лук цветная капуста кус-кус');
  assert.deepEqual(result.products, ['фарш индейки', 'красная чечевица', 'рисовая мука', 'зелёный лук', 'цветная капуста', 'кус-кус']);
  assert.deepEqual(result.unknown, []);
});

test('Типичные ошибки, пропуск, удвоение, перестановка букв и латиница внутри слова', () => {
  const result = parse('картофиль, брoколи, мoлоко, куринный фраш, яблко, йогрут, рси, цетная капута');
  assert.deepEqual(result.products, ['картофель', 'брокколи', 'молоко', 'куриный фарш', 'яблоко', 'йогурт', 'рис', 'цветная капуста']);
  assert.deepEqual(result.unknown, []);
  assert.deepEqual(result.corrections[0], { from: 'картофиль', to: 'картофель' });
  assert.deepEqual(result.corrections[2], { from: 'мoлоко', to: 'молоко' });
});

test('Повторные продукты, исправления и неизвестные слова не дублируются', () => {
  const result = parse('ГРЕЧКА гречка гречки гречки СВЕКЛА свёкла киноа киноа мангостин мангостин');
  assert.deepEqual(result.products, ['гречка', 'свёкла', 'киноа']);
  assert.deepEqual(result.corrections, [{ from: 'гречки', to: 'гречка' }]);
  assert.deepEqual(result.unknown, ['мангостин']);
});

test('Неоднозначные названия, короткие и неизвестные слова не подменяются', () => {
  assert.deepEqual(parse('сок, сода, сыо, перец, масло, мангостин').products, []);
  const tie = app.normalizePantryFoods('карпа', ['карта', 'карма']);
  assert.deepEqual([...tie.unknown], ['карпа']);
  const conflict = app.normalizePantryFoods('мёд', ['сыр', 'рис'], { 'мед': 'сыр', 'мёд': 'рис' });
  assert.deepEqual([...conflict.unknown], ['мёд']);
});

test('Сложные названия и заменители не разбиваются на отдельные продукты', () => {
  const terms = ['кокосовое молоко', 'овсяное молоко', 'соевое молоко', 'миндальное молоко', 'арахисовое масло',
    'томатная паста', 'яичная скорлупа', 'паста томатная', 'сгущённое молоко', 'сырок', 'квашеная капуста',
    'овсянное молоко', 'томатнная паста', 'соивое молоко', 'овсяное малако'];
  const result = parse(terms.join(', '));
  assert.deepEqual(result.products, []);
  assert.deepEqual(result.unknown, terms);
  assert.deepEqual(parse('сырой картофель, куриные сосиски, сырое яйцо').products, ['картофель', 'сосиски', 'яйцо']);
  assert.deepEqual(parse('куриные ножки, йогурт без сахара, банан').products, ['курица', 'йогурт', 'банан']);
});

test('Отрицания в списке продуктов не превращаются в ингредиенты', () => {
  const result = parse('Курица и рис без лука, моркови и яиц. Нет творога. Сыра нет. Есть гречка');
  assert.deepEqual(result.products, ['курица', 'рис', 'гречка']);
  assert.ok(result.unknown.includes('без лука'));
  assert.deepEqual(parse('рис без сахара, молока и яиц').products, ['рис']);
});

test('Для ограничений действуют только точные названия и явные синонимы', () => {
  assert.deepEqual(parse('без молока и яиц, БКМ, фундук, рыбы', true).products, ['молоко', 'яйцо', 'орехи', 'рыба']);
  const result = parse('малако, мoлоко, картофиль, глютен, не знаю', true);
  assert.deepEqual(result.products, ['глютен']);
  assert.deepEqual(result.unknown, ['малако', 'мoлоко', 'картофиль', 'не', 'знаю']);
  assert.deepEqual(parse('Нет', true), { products: [], corrections: [], unknown: [] });
  assert.deepEqual(parse('и', true).unknown, ['и']);
  assert.deepEqual(parse('молако').products, ['молоко']);
  assert.deepEqual(parse('молако', true).unknown, ['молако']);
});

test('Внешний словарь не меняет распознавание в соседних вызовах', () => {
  const names = new Set(['груша']);
  const aliases = { 'дюшес': 'груша' };
  assert.deepEqual([...app.normalizePantryFoods('дюшес', names, aliases).products], ['груша']);
  assert.deepEqual([...app.normalizePantryFoods('дюшес', names).products], []);
  names.clear();
  assert.deepEqual([...app.normalizePantryFoods('груша дюшес', names, aliases).products], []);
});

test('Сокращения и альтернативные виды муки не превращаются в другие продукты', () => {
  const result = parse('слив. масло, раст. масло, куритса с морквой, мука без глютена');
  assert.deepEqual(result.products, ['сливочное масло', 'растительное масло', 'курица', 'морковь']);
  assert.ok(result.unknown.includes('безглютеновая мука'));
});
