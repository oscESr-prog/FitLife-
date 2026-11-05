// Pruebas unitarias para el Catálogo y Adaptador de Alimentos Verificados (FitLife+)
const ts = require('typescript');
const fs = require('fs');
const path = require('path');

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Test failed: ${message}`);
    process.exit(1);
  }
}

console.log('--- Corriendo Pruebas del Catálogo y Búsqueda de Alimentos Verificados ---');

// 1. Cargar archivo TypeScript del catálogo
const verifiedFoodsPath = path.join(__dirname, '../src/api/nutrition/data/verifiedFoods.ts');
const fileContent = fs.readFileSync(verifiedFoodsPath, 'utf8');
const transpileResult = ts.transpileModule(fileContent, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});

const moduleObj = { exports: {} };
new Function('exports', 'module', transpileResult.outputText)(moduleObj.exports, moduleObj);
const { VERIFIED_FOODS } = moduleObj.exports;

// Test 1: Cantidad e integridad de datos
assert(Array.isArray(VERIFIED_FOODS), 'VERIFIED_FOODS debe ser un arreglo');
assert(VERIFIED_FOODS.length >= 60, `El catálogo debe tener al menos 60 alimentos verificados (tiene ${VERIFIED_FOODS.length})`);

const ids = new Set();
for (const food of VERIFIED_FOODS) {
  assert(Boolean(food.id && food.id.trim()), `Alimento con ID inválido: ${JSON.stringify(food)}`);
  assert(!ids.has(food.id), `ID duplicado en el catálogo: ${food.id}`);
  ids.add(food.id);

  assert(Boolean(food.name && food.name.trim()), `Nombre vacío en ID ${food.id}`);
  assert(Boolean(food.category && food.category.trim()), `Categoría vacía en ID ${food.id}`);
  assert(food.servingSizeG > 0, `servingSizeG debe ser > 0 en ID ${food.id}`);

  assert(typeof food.calories === 'number' && !isNaN(food.calories) && food.calories >= 0, `Calorías inválidas en ${food.id}`);
  assert(typeof food.proteinG === 'number' && !isNaN(food.proteinG) && food.proteinG >= 0, `Proteína inválida en ${food.id}`);
  assert(typeof food.carbsG === 'number' && !isNaN(food.carbsG) && food.carbsG >= 0, `Carbohidratos inválidos en ${food.id}`);
  assert(typeof food.fatG === 'number' && !isNaN(food.fatG) && food.fatG >= 0, `Grasa inválida en ${food.id}`);

  assert(Array.isArray(food.keywords) && food.keywords.length > 0, `Keywords faltantes en ID ${food.id}`);
}
console.log(`✅ Integridad validada en los ${VERIFIED_FOODS.length} alimentos.`);

// 2. Normalización de texto y diacríticos
function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

assert(normalizeText('Plátano') === 'platano', 'Normalización de Plátano falló');
assert(normalizeText('Jamón') === 'jamon', 'Normalización de Jamón falló');
assert(normalizeText('Proteína WHEY') === 'proteina whey', 'Normalización de mayúsculas/tildes falló');
console.log('✅ Normalización de tildes y diacríticos validada.');

// 3. Algoritmo de búsqueda y scoring
function searchVerified(query, category) {
  const trimmed = (query || '').trim();
  let items = VERIFIED_FOODS;

  if (category && category !== 'Todos') {
    items = items.filter((f) => f.category === category);
  }

  if (!trimmed || trimmed.length < 2) {
    return items.slice(0, 25);
  }

  const normalizedQuery = normalizeText(trimmed);
  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean);
  const scored = [];

  for (const food of items) {
    const normalizedName = normalizeText(food.name);
    const normalizedCategory = normalizeText(food.category);
    const normalizedKeywords = food.keywords.map(normalizeText);

    let score = 0;
    if (normalizedName === normalizedQuery) {
      score += 100;
    } else if (normalizedName.startsWith(normalizedQuery)) {
      score += 80;
    }

    let allWordsMatch = true;
    for (const word of queryWords) {
      const inName = normalizedName.includes(word);
      const inKeywords = normalizedKeywords.some((k) => k.includes(word) || word.includes(k));
      const inCategory = normalizedCategory.includes(word);

      if (inName || inKeywords || inCategory) {
        if (inName) score += 40;
        if (inKeywords) score += 30;
        if (inCategory) score += 15;

        const nameWords = normalizedName.split(/\s+/);
        if (nameWords.some((nw) => nw.startsWith(word))) {
          score += 25;
        }
      } else {
        allWordsMatch = false;
      }
    }

    if (score > 0 && allWordsMatch) {
      scored.push({ item: food, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}

// Búsqueda "pollo"
const polloResults = searchVerified('pollo');
assert(polloResults.length > 0, 'Búsqueda "pollo" debe retornar resultados');
assert(polloResults[0].name.toLowerCase().includes('pollo'), `El primer resultado de "pollo" debe ser pollo, se obtuvo: ${polloResults[0].name}`);

// Búsqueda con tildes cruzadas ("platano" vs "plátano")
const sinTilde = searchVerified('platano');
const conTilde = searchVerified('plátano');
assert(sinTilde.length > 0 && conTilde.length > 0, 'Ambas búsquedas con/sin tilde deben retornar');
assert(sinTilde[0].id === conTilde[0].id, 'La búsqueda con y sin tilde debe coincidir en el primer resultado');
assert(sinTilde[0].id === 'vf-platano-banana', `Debe encontrar vf-platano-banana, encontró: ${sinTilde[0].id}`);

// Búsqueda de "jamon"
const jamonRes = searchVerified('jamon');
assert(jamonRes.length >= 2, 'Debe encontrar múltiples tipos de jamón');

// Búsqueda de dos palabras "arroz blanco"
const arrozRes = searchVerified('arroz blanco');
assert(arrozRes.length > 0 && arrozRes[0].id === 'vf-arroz-blanco-cocido', 'Debe encontrar arroz blanco cocido');

// Búsqueda de suplementos "creatina"
const creatinaRes = searchVerified('creatina');
assert(creatinaRes.length > 0 && creatinaRes[0].id === 'vf-creatina-monohidrato', 'Debe encontrar creatina monohidrato');

console.log('✅ Búsqueda inteligente, relevancia y matching insensible a tildes validados.');

// 4. Categorías
const expectedCategories = [
  'Aves y Carnes',
  'Pescados y Mariscos',
  'Huevos',
  'Lácteos',
  'Cereales y Tubérculos',
  'Legumbres',
  'Frutas',
  'Verduras',
  'Grasas Saludables',
  'Suplementos',
];

const foundCategories = new Set(VERIFIED_FOODS.map((f) => f.category));
for (const cat of expectedCategories) {
  assert(foundCategories.has(cat), `Falta la categoría esperada: ${cat}`);
}

// Filtro por categoría
const lacteosOnly = searchVerified('', 'Lácteos');
assert(lacteosOnly.length > 0, 'Deben existir alimentos en Lácteos');
assert(lacteosOnly.every((f) => f.category === 'Lácteos'), 'Todos los elementos filtrados deben ser de Lácteos');

// 5. Recálculo nutricional exacto
function roundToDecimals(value, decimals = 1) {
  if (isNaN(value) || !isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function calculateMacrosForServing(macrosPer100g, grams) {
  const safeGrams = Math.max(0, isNaN(grams) ? 0 : grams);
  const ratio = safeGrams / 100;

  return {
    calories: roundToDecimals(macrosPer100g.calories * ratio, 0),
    proteinG: roundToDecimals(macrosPer100g.proteinG * ratio, 1),
    carbsG: roundToDecimals(macrosPer100g.carbsG * ratio, 1),
    fatG: roundToDecimals(macrosPer100g.fatG * ratio, 1),
  };
}

const pechuga100g = { calories: 165, proteinG: 31.0, carbsG: 0.0, fatG: 3.6 };
const pechuga150g = calculateMacrosForServing(pechuga100g, 150);
assert(pechuga150g.calories === 248, `Calorías para 150g deben ser 248, se obtuvo ${pechuga150g.calories}`);
assert(pechuga150g.proteinG === 46.5, `Proteína para 150g debe ser 46.5g, se obtuvo ${pechuga150g.proteinG}`);
assert(pechuga150g.carbsG === 0.0, `Carbohidratos para 150g deben ser 0g`);
assert(pechuga150g.fatG === 5.4, `Grasa para 150g debe ser 5.4g, se obtuvo ${pechuga150g.fatG}`);

console.log('🎉 ¡Todas las pruebas del catálogo de alimentos verificados pasaron exitosamente!');
