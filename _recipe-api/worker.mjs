const dictionary = [
  ['ground chicken', 'куриный фарш', 'minced chicken', 'chicken mince'],
  ['potatoes', 'картофель', 'potato'],
  ['bell pepper', 'болгарский перец', 'bell peppers', 'sweet bell pepper'],
  ['cheese', 'сыр'],
  ['zucchini', 'кабачок', 'courgette'],
  ['pasta', 'макароны'],
  ['ground meat', 'фарш'],
  ['cottage cheese', 'творог'],
  ['egg', 'яйцо', 'eggs'],
  ['banana', 'банан', 'bananas'],
  ['avocado', 'авокадо', 'avocados'],
  ['pumpkin', 'тыква'],
  ['broccoli', 'брокколи'],
  ['carrot', 'морковь', 'carrots'],
  ['cauliflower', 'цветная капуста'],
  ['rice', 'рис'],
  ['buckwheat', 'гречка'],
  ['rolled oats', 'овсянка', 'oats'],
  ['apple', 'яблоко', 'apples'],
  ['pear', 'груша', 'pears'],
  ['milk', 'молоко'],
  ['blueberries', 'голубика', 'blueberry'],
  ['strawberries', 'клубника', 'strawberry'],
  ['greek yogurt', 'греческий йогурт', 'greek yoghurt'],
  ['yogurt', 'йогурт', 'yoghurt'],
  ['granola', 'гранола'],
  ['water', 'вода'],
];
const names = new Map(dictionary.flatMap(pair => pair.map(value => [value, pair])));
const metricUnits = new Map(Object.entries({
  g: 'г', grams: 'г', kg: 'кг', ml: 'мл', l: 'л',
  tsp: 'ч. л.', tsps: 'ч. л.', teaspoons: 'ч. л.', tbsp: 'ст. л.', tbsps: 'ст. л.', tablespoons: 'ст. л.',
}));
const russian = /[а-яё]/i;
const culinaryTerms = new Map([
  ['morning banana split', 'Банана-сплит на завтрак'],
  ['plain greek yogurt', 'греческий йогурт без добавок'],
  ['sliced strawberries', 'клубника, нарезанная ломтиками'],
  ['sliced banana', 'банан, нарезанный ломтиками'],
  ['ground chicken breast', 'фарш из куриной грудки'],
  ['peeled potatoes', 'очищенный картофель'],
  ['grated cheese', 'тёртый сыр'],
]);
const blocked = /\b(salt|salty|stock cubes?|bouillon|soy sauce|chil(?:i|li)(?:es)?|black pepper|alcohol|wine|beer|brandy|vodka|unpasteuri[sz]ed|deep[- ]fr(?:y|ied))\b/i;
const translator = '@cf/meta/m2m100-1.2b';

class RecipeError extends Error {
  constructor(code, status = 503) {
    super(code);
    this.status = status;
  }
}

function clean(value) {
  return typeof value === 'string' ? value.replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/gi, '&').replace(/&(?:nbsp|#160);/gi, ' ')
    .replace(/&(?:deg|#176);/gi, '°').replace(/&(?:quot|#34);/gi, '"')
    .replace(/&(?:apos|#39);/gi, "'").replace(/\s+/g, ' ').trim() : '';
}

function normalize(value) {
  return clean(value).normalize('NFKC').toLowerCase().replace(/ё/g, 'е');
}

function canonical(value) {
  const name = normalize(value);
  return names.get(name)?.[0] ?? name;
}

async function translate(ai, text, source, target) {
  if (target === 'ru' && culinaryTerms.has(normalize(text))) return culinaryTerms.get(normalize(text));
  if (!ai?.run) throw new RecipeError('translation');
  try {
    const reply = await ai.run(translator, { text, source_lang: source, target_lang: target });
    const output = clean(reply?.translated_text);
    if (!output || (target === 'ru' ? !russian.test(output) : russian.test(output))) throw Error();
    return output;
  } catch {
    throw new RecipeError('translation');
  }
}

async function spoonacular(path, params, env, fetcher) {
  const url = new URL(path, 'https://api.spoonacular.com');
  url.search = new URLSearchParams(params);
  let response;
  try {
    response = await fetcher(url, {
      headers: { 'x-api-key': env.SPOONACULAR_API_KEY.trim(), Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(8500),
    });
  } catch {
    throw new RecipeError('upstream_network');
  }
  if ([402, 429].includes(response.status)) throw new RecipeError('quota', 429);
  if ([401, 403].includes(response.status)) throw new RecipeError('upstream_auth');
  if (!response.ok) throw new RecipeError('upstream_response');
  const data = await response.json().catch(() => null);
  if (!Array.isArray(data)) throw new RecipeError('upstream_response');
  return data;
}

function httpsUrl(value, image = false) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password &&
        (!image || url.hostname === 'img.spoonacular.com')) return url.href;
  } catch {}
  return '';
}

function acceptsIngredient(ingredient, pantry) {
  const name = canonical(ingredient?.name);
  return pantry.has(name) && !blocked.test(clean(ingredient?.original));
}

function numericFacts(text) {
  return text.normalize('NFKC').replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g)?.join('|') ?? '';
}

function useCelsius(text) {
  return text.replace(/(\d+(?:\.\d+)?)\s*(?:°\s*F\b|degrees?\s*(?:Fahrenheit|F)\b)/gi,
    (_, value) => Math.round((Number(value) - 32) * 5 / 9) + ' °C');
}

function candidate(recipe, pantry) {
  const steps = recipe.analyzedInstructions?.flatMap(group => group.steps?.map(step => clean(step.step)) ?? []) ?? [];
  const sourceUrl = httpsUrl(recipe.sourceUrl);
  const sourceName = clean(recipe.sourceName);
  const title = clean(recipe.title);
  if (!sourceUrl || !sourceName || !title || blocked.test(title) ||
      !steps.length || steps.length > 10 || steps.some(step => !step || step.length > 700 || blocked.test(step))) return null;
  const ingredients = recipe.extendedIngredients;
  if (!ingredients?.length || ingredients.length + steps.length > 14 ||
      !ingredients.every(item => acceptsIngredient(item, pantry)) ||
      !ingredients.some(item => canonical(item.name) !== 'water')) return null;
  return { recipe, steps, sourceName, sourceUrl, title, ingredients };
}

const formatAmount = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

async function localize(match, ai) {
  const { recipe, sourceUrl, sourceName } = match;
  const title = await translate(ai, match.title, 'en', 'ru');
  const steps = [];
  for (const rawStep of match.steps) {
    const step = useCelsius(rawStep).replace(/([.!?])(?=[A-Z][a-z])/g, '$1 ');
    const translated = await translate(ai, step, 'en', 'ru');
    if (numericFacts(step) !== numericFacts(translated)) throw new RecipeError('translation');
    steps.push(translated);
  }
  const ingredients = [];
  for (const item of match.ingredients) {
    const amount = item.measures?.metric?.amount;
    const unit = metricUnits.get(normalize(item.measures?.metric?.unitShort));
    const metric = Number.isFinite(amount) && amount > 0 && unit ? formatAmount.format(amount) + ' ' + unit : '';
    const original = clean(item.original);
    // Machine translation receives the amount only when there is no structured metric equivalent.
    const phrase = (metric ? clean(item.originalName) || clean(item.name) : original) || clean(item.name);
    const translated = names.get(normalize(phrase))?.[1] ?? await translate(ai, phrase, 'en', 'ru');
    const name = names.get(normalize(item.name))?.[1] ?? translated;
    if (numericFacts(phrase) !== numericFacts(translated)) throw new RecipeError('translation');
    ingredients.push({ name, line: metric ? translated + ' — ' + metric : translated });
  }
  return {
    title, ingredients, steps, sourceUrl, sourceName,
    image: httpsUrl(recipe.image, true),
    minutes: Number.isInteger(recipe.readyInMinutes) && recipe.readyInMinutes > 0 ? recipe.readyInMinutes : null,
    servings: Number.isInteger(recipe.servings) && recipe.servings > 0 ? recipe.servings : null,
  };
}

async function readIngredients(request) {
  if (!request.body) throw new RecipeError('invalid', 400);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) {
      await reader.cancel();
      throw new RecipeError('invalid', 400);
    }
    raw += decoder.decode(value, { stream: true });
  }
  raw += decoder.decode();
  let ingredients;
  try { ({ ingredients } = JSON.parse(raw)); } catch {}
  if (!Array.isArray(ingredients) || !ingredients.length || ingredients.length > 16 ||
      ingredients.some(value => typeof value !== 'string' || !/^[а-яёa-z][а-яёa-z -]{0,59}$/i.test(value))) {
    throw new RecipeError('invalid', 400);
  }
  return [...new Set(ingredients.map(normalize))];
}

function respond(origin, status, data = null) {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (origin) Object.assign(headers, {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  return data === null ? new Response(null, { status, headers }) : Response.json(data, { status, headers });
}

export async function handleRequest(request, env, fetcher = fetch) {
  const origin = request.headers.get('Origin');
  if (new URL(request.url).pathname !== '/recipes') return respond(null, 404);
  if (!origin || origin !== env.APP_ORIGIN) return respond(null, 403);
  if (request.method === 'OPTIONS') return respond(origin, 204);
  if (request.method !== 'POST') return respond(origin, 405);
  if (!env.SPOONACULAR_API_KEY || !env.SEARCH_LIMIT) return respond(origin, 503, { error: 'configuration' });

  try {
    if (Number(request.headers.get('Content-Length')) > 4096) throw new RecipeError('invalid', 400);
    const products = await readIngredients(request);
    const limit = await env.SEARCH_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
    if (!limit.success) throw new RecipeError('quota', 429);
    const pantry = new Set(['water']);
    for (const product of products) {
      const known = names.get(product)?.[0];
      const english = known ?? (russian.test(product) ? await translate(env.AI, product, 'ru', 'en') : product);
      const item = canonical(english);
      if (!/^[a-z][a-z -]{0,59}$/.test(item)) throw new RecipeError('translation');
      if (!blocked.test(item)) pantry.add(item);
    }
    if (pantry.size === 1) return respond(origin, 200, { recipes: [] });
    const found = await spoonacular('/recipes/findByIngredients', {
      ingredients: [...pantry].join(','), number: '24', ranking: '2', ignorePantry: 'false',
    }, env, fetcher);
    const ids = [...new Set(found.filter(item =>
      Array.isArray(item.missedIngredients) && item.missedIngredients.every(ingredient => acceptsIngredient(ingredient, pantry))
    ).map(item => item.id).filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 5);
    if (!ids.length) return respond(origin, 200, { recipes: [] });

    // The Spoonacular Free plan allows one upstream request per second.
    await new Promise(resolve => setTimeout(resolve, 1050));
    const details = await spoonacular('/recipes/informationBulk', { ids: ids.join(','), includeNutrition: 'false' }, env, fetcher);
    const byId = new Map(details.map(recipe => [recipe.id, recipe]));
    const matching = ids.map(id => byId.get(id)).filter(Boolean).map(recipe => candidate(recipe, pantry)).filter(Boolean).slice(0, 2);
    const translated = await Promise.allSettled(matching.map(recipe => localize(recipe, env.AI)));
    const recipes = translated.filter(job => job.status === 'fulfilled').map(job => job.value);
    return respond(origin, 200, { recipes, ...(!recipes.length && matching.length ? { error: 'translation' } : {}) });
  } catch (error) {
    const failure = error instanceof RecipeError ? error : new RecipeError('unavailable');
    return respond(origin, failure.status, { error: failure.message });
  }
}

export default { fetch: (request, env) => handleRequest(request, env) };
