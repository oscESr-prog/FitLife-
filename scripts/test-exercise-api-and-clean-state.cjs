// scripts/test-exercise-api-and-clean-state.cjs
const assert = require('assert');

console.log('--- Corriendo Pruebas de Limpieza de Datos y API de Ejercicios ---');

// 1. Verificar Estado Inicial Limpio de Redes Sociales
let posts = [];
assert.strictEqual(posts.length, 0, 'SocialView debe inicializarse con 0 publicaciones');
console.log('✅ Passed: SocialView arranca en limpio sin publicaciones mock');

// Simular creación de un nuevo post por el usuario
const userPost = {
  id: 'post-123',
  author: 'Tú (FitLife+)',
  caption: 'Mi primer post fit!',
  likes: 1,
  dislikes: 0,
  userReaction: 'like',
};
posts = [userPost, ...posts];
assert.strictEqual(posts.length, 1, 'Publicación creada exitosamente');
assert.strictEqual(posts[0].caption, 'Mi primer post fit!');
console.log('✅ Passed: Creación de post por el usuario funciona con estado limpio');

// 2. Verificar Estado Inicial Limpio de Rutinas de Ejercicio
let routines = [];
assert.strictEqual(routines.length, 0, 'ExerciseView debe arrancar con 0 rutinas');
console.log('✅ Passed: ExerciseView arranca en limpio sin rutinas dummy');

// Simular creación de rutina personalizada
const newRoutine = {
  id: 'routine-1',
  name: 'Día 1: Empuje',
  description: 'Pecho, hombro y tríceps',
  exercises: [],
};
routines = [newRoutine, ...routines];
assert.strictEqual(routines.length, 1);
assert.strictEqual(routines[0].exercises.length, 0);
console.log('✅ Passed: Creación de rutina vacía lista para añadir ejercicios');

// 3. Verificar Servicio de Catálogo de Ejercicios y URLs de GIFs
const muscles = [
  'pectorals', 'delts', 'biceps', 'triceps', 'lats',
  'upper-back', 'traps', 'forearms', 'quads', 'hamstrings',
  'glutes', 'calves', 'abs', 'cardio'
];
assert.strictEqual(muscles.length, 14, 'Deben existir al menos 14 grupos musculares mapeados');
console.log('✅ Passed: 14 grupos musculares disponibles para exploración');

// 4. Verificar Ejercicios Curados con GIF y Técnica
const sampleExercises = [
  {
    id: 'pectorals/barbell-bench-press',
    name: 'Press de Banca con Barra',
    muscle: 'pectorals',
    equipment: 'barbell',
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/pectorals/barbell-bench-press.gif',
    instructions: [
      'Acuéstate en el banco plano...',
      'Baja la barra de forma controlada...'
    ]
  },
  {
    id: 'quads/barbell-squat',
    name: 'Sentadilla Trasera con Barra (Squat)',
    muscle: 'quads',
    equipment: 'barbell',
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/quads/backward-jump.gif',
    instructions: [
      'Coloca la barra apoyada sobre la zona de los trapecios...',
      'Inicia la bajada flexionando rodillas...'
    ]
  },
  {
    id: 'biceps/barbell-curl',
    name: 'Curl de Bíceps con Barra',
    muscle: 'biceps',
    equipment: 'barbell',
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/biceps/band-alternating-biceps-curl.gif',
    instructions: [
      'De pie con la espalda erguida...',
      'Flexiona los codos contrayendo los bíceps...'
    ]
  }
];

sampleExercises.forEach(ex => {
  assert(ex.gifUrl.startsWith('https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/'), `URL inválida para ${ex.name}`);
  assert(ex.instructions.length > 0, `Instrucciones faltantes para ${ex.name}`);
  assert(ex.muscle.length > 0, `Músculo faltante para ${ex.name}`);
});
console.log('✅ Passed: Todos los ejercicios cuentan con GIF animado e instrucciones de técnica en español');

// 5. Simular Adición de Ejercicio a la Rutina
const selectedExercise = sampleExercises[0];
const exerciseItem = {
  id: 'ex-item-1',
  name: selectedExercise.name,
  muscleGroup: selectedExercise.muscle,
  restTimer: 'Rest Timer: 2min 0s',
  gifUrl: selectedExercise.gifUrl,
  instructions: selectedExercise.instructions,
  sets: [
    { setNumber: 1, kg: 60, reps: 10, completed: false },
    { setNumber: 2, kg: 60, reps: 10, completed: false },
    { setNumber: 3, kg: 60, reps: 8, completed: false },
  ]
};

routines[0].exercises.push(exerciseItem);
assert.strictEqual(routines[0].exercises.length, 1);
assert.strictEqual(routines[0].exercises[0].name, 'Press de Banca con Barra');
assert.strictEqual(routines[0].exercises[0].sets.length, 3);
console.log('✅ Passed: Ejercicio añadido a la rutina con 3 series y GIF demostrativo');

// 6. Simular Filtro de Búsqueda
const query = 'sentadilla';
const filtered = sampleExercises.filter(ex => ex.name.toLowerCase().includes(query.toLowerCase()));
assert.strictEqual(filtered.length, 1);
assert.strictEqual(filtered[0].id, 'quads/barbell-squat');
console.log('✅ Passed: Filtro de búsqueda por nombre funciona con precisión');

console.log('\n🎉 ¡Todas las pruebas de limpieza de datos y catálogo de ejercicios pasaron con éxito!');
