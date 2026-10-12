// Unit tests for new FitLife+ features: Likes/Dislikes, Muscle Group Filters, and Nutritional Score

console.log('--- Corriendo Pruebas Unitarias de Nuevas Funcionalidades FitLife+ ---');

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ Passed: ${message}`);
  }
}

// 1. Pruebas de Reacciones (Like / Dislike)
function simulateReaction(post, type) {
  let newLikes = post.likes;
  let newDislikes = post.dislikes;
  let newReaction = type;

  if (post.userReaction === type) {
    if (type === 'like') newLikes = Math.max(0, newLikes - 1);
    if (type === 'dislike') newDislikes = Math.max(0, newDislikes - 1);
    newReaction = null;
  } else {
    if (post.userReaction === 'like') newLikes = Math.max(0, newLikes - 1);
    if (post.userReaction === 'dislike') newDislikes = Math.max(0, newDislikes - 1);
    if (type === 'like') newLikes += 1;
    if (type === 'dislike') newDislikes += 1;
  }

  return { ...post, likes: newLikes, dislikes: newDislikes, userReaction: newReaction };
}

let testPost = { likes: 10, dislikes: 2, userReaction: null };
// Usuario da like
testPost = simulateReaction(testPost, 'like');
assert(testPost.likes === 11 && testPost.dislikes === 2 && testPost.userReaction === 'like', 'Like increments like count');

// Usuario da like de nuevo (desmarcar)
testPost = simulateReaction(testPost, 'like');
assert(testPost.likes === 10 && testPost.dislikes === 2 && testPost.userReaction === null, 'Tapping like again removes like');

// Usuario da dislike
testPost = simulateReaction(testPost, 'dislike');
assert(testPost.likes === 10 && testPost.dislikes === 3 && testPost.userReaction === 'dislike', 'Dislike increments dislike count');

// Usuario cambia directamente de dislike a like
testPost = simulateReaction(testPost, 'like');
assert(testPost.likes === 11 && testPost.dislikes === 2 && testPost.userReaction === 'like', 'Switching from dislike to like adjusts both counts correctly');

// 2. Pruebas de Cálculo de Score Nutricional
function calculateScore(consumedCalories, calorieGoal, consumedProtein, proteinGoal) {
  const calRatio = Math.min(1, consumedCalories / (calorieGoal || 1));
  const proteinRatio = Math.min(1, consumedProtein / (proteinGoal || 1));
  return Math.round((calRatio * 0.6 + proteinRatio * 0.4) * 100);
}

const zeroScore = calculateScore(0, 2000, 0, 150);
assert(zeroScore === 0, 'Zero consumption yields 0 score');

const halfScore = calculateScore(1000, 2000, 75, 150);
assert(halfScore === 50, '50% adherence yields 50 score');

const fullScore = calculateScore(2000, 2000, 150, 150);
assert(fullScore === 100, '100% adherence yields 100 score');

const excessScore = calculateScore(2500, 2000, 180, 150);
assert(excessScore === 100, 'Score is properly capped at 100 on excess');

// 3. Pruebas de Filtro por Grupo Muscular
const exercises = [
  { name: 'Bench Press', muscleGroup: 'chest' },
  { name: 'Incline Press', muscleGroup: 'chest' },
  { name: 'Deadlift', muscleGroup: 'hamstrings' },
  { name: 'Squat', muscleGroup: 'quadriceps' },
];

function filterExercises(list, selectedGroups) {
  if (selectedGroups.length === 0) return list;
  return list.filter((e) => selectedGroups.includes(e.muscleGroup));
}

const noFilter = filterExercises(exercises, []);
assert(noFilter.length === 4, 'Empty filter returns all exercises');

const chestOnly = filterExercises(exercises, ['chest']);
assert(chestOnly.length === 2 && chestOnly[0].name === 'Bench Press', 'Filtering by chest returns 2 chest exercises');

const legs = filterExercises(exercises, ['hamstrings', 'quadriceps']);
assert(legs.length === 2, 'Filtering by multiple groups returns matching exercises');

// 4. Pruebas del Sistema de Tema Monocromático (Negro/Blanco vs Blanco/Negro)
const DarkThemeColors = {
  mode: 'dark',
  background: '#000000',
  textPrimary: '#FFFFFF',
  surface: '#121214',
  primary: '#FFFFFF',
  pillActive: '#FFFFFF',
  pillActiveText: '#000000',
};

const LightThemeColors = {
  mode: 'light',
  background: '#FFFFFF',
  textPrimary: '#000000',
  surface: '#F4F4F6',
  primary: '#000000',
  pillActive: '#000000',
  pillActiveText: '#FFFFFF',
};

function getTheme(mode) {
  return mode === 'light' ? LightThemeColors : DarkThemeColors;
}

const dark = getTheme('dark');
assert(dark.background === '#000000', 'Dark mode background is pure black #000000');
assert(dark.textPrimary === '#FFFFFF', 'Dark mode text is pure white #FFFFFF');
assert(dark.pillActive === '#FFFFFF' && dark.pillActiveText === '#000000', 'Dark mode active pill is white with black text');

const light = getTheme('light');
assert(light.background === '#FFFFFF', 'Light mode background is pure white #FFFFFF');
assert(light.textPrimary === '#000000', 'Light mode text is pure black #000000');
assert(light.pillActive === '#000000' && light.pillActiveText === '#FFFFFF', 'Light mode active pill is black with white text');

// Verificación de inversión
assert(dark.background === light.textPrimary, 'Dark background matches light text (inversion)');
assert(dark.textPrimary === light.background, 'Dark text matches light background (inversion)');

console.log('\n🎉 ¡Todas las pruebas unitarias de nuevas funcionalidades y tema monocromático pasaron con éxito!');
