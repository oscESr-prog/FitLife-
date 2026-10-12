// src/services/exerciseApi.ts
import { ApiExercise, ApiMuscleInfo } from '../types/exercise';

const API_BASE_URL = 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/api/es';

export const EXERCISE_MUSCLES: ApiMuscleInfo[] = [
  { muscle: 'pectorals', nameEs: 'Pectorales (Pecho)', category: 'Upper Body', icon: '' },
  { muscle: 'delts', nameEs: 'Hombros (Deltoides)', category: 'Upper Body', icon: '' },
  { muscle: 'biceps', nameEs: 'Bíceps', category: 'Upper Body', icon: '' },
  { muscle: 'triceps', nameEs: 'Tríceps', category: 'Upper Body', icon: '' },
  { muscle: 'lats', nameEs: 'Dorsales (Espalda)', category: 'Upper Body', icon: '' },
  { muscle: 'upper-back', nameEs: 'Espalda Superior', category: 'Upper Body', icon: '' },
  { muscle: 'traps', nameEs: 'Trapecios', category: 'Upper Body', icon: '' },
  { muscle: 'forearms', nameEs: 'Antebrazos', category: 'Upper Body', icon: '' },
  { muscle: 'quads', nameEs: 'Cuádriceps', category: 'Lower Body', icon: '' },
  { muscle: 'hamstrings', nameEs: 'Isquios / Femoral', category: 'Lower Body', icon: '' },
  { muscle: 'glutes', nameEs: 'Glúteos', category: 'Lower Body', icon: '' },
  { muscle: 'calves', nameEs: 'Pantorrillas', category: 'Lower Body', icon: '' },
  { muscle: 'abs', nameEs: 'Abdominales / Core', category: 'Core & Other', icon: '' },
  { muscle: 'cardio', nameEs: 'Cardio', category: 'Core & Other', icon: '' },
];

// Catálogo curado offline/fallback con GIFs animados reales de técnica
export const CURATED_EXERCISES: ApiExercise[] = [
  // PECTORALES
  {
    id: 'pectorals/barbell-bench-press',
    slug: 'barbell-bench-press',
    name: 'Press de Banca con Barra',
    muscle: 'pectorals',
    bodyPart: 'chest',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['triceps', 'delts'],
    instructions: [
      'Acuéstate en el banco plano con los ojos directamente debajo de la barra.',
      'Agarra la barra a un ancho ligeramente superior al de los hombros con muñecas rectas.',
      'Retrae las escápulas y apoya firmemente los pies en el suelo.',
      'Baja la barra de forma controlada hasta rozar la parte media del pecho (esternón).',
      'Empuja la barra con fuerza hacia arriba exhalando, sin despegar los hombros del banco.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/pectorals/barbell-bench-press.gif',
  },
  {
    id: 'pectorals/incline-dumbbell-press',
    slug: 'incline-dumbbell-press',
    name: 'Press Inclinado con Mancuernas',
    muscle: 'pectorals',
    bodyPart: 'chest',
    equipment: 'dumbbell',
    category: 'strength',
    secondaryMuscles: ['delts', 'triceps'],
    instructions: [
      'Ajusta el banco a una inclinación de 30º a 45º.',
      'Apoya las mancuernas en los muslos e impúlsalas para posicionarlas a los lados del pecho.',
      'Empuja las mancuernas verticalmente hacia arriba juntándolas sin chocarlas.',
      'Baja de manera lenta y controlada sintiendo el estiramiento en la porción clavicular.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/pectorals/incline-dumbbell-press.gif',
  },
  {
    id: 'pectorals/cable-fly',
    slug: 'cable-fly',
    name: 'Aperturas en Polea (Cruce de Cables)',
    muscle: 'pectorals',
    bodyPart: 'chest',
    equipment: 'cable',
    category: 'strength',
    secondaryMuscles: ['delts'],
    instructions: [
      'Coloca las poleas a la altura de los hombros o superior.',
      'Da un paso al frente con una ligera flexión de codos constante durante el movimiento.',
      'Junta las manos hacia el centro apretando el pecho en el punto de máxima contracción.',
      'Regresa lentamente abriendo los brazos hasta sentir un estiramiento pectoral seguro.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/pectorals/cable-middle-fly.gif',
  },
  {
    id: 'pectorals/chest-dips',
    slug: 'chest-dips',
    name: 'Fondos en Paralelas para Pecho',
    muscle: 'pectorals',
    bodyPart: 'chest',
    equipment: 'bodyweight',
    category: 'strength',
    secondaryMuscles: ['triceps', 'delts'],
    instructions: [
      'Sujétate en las barras paralelas con brazos extendidos.',
      'Inclina el torso ligeramente hacia adelante (aproximadamente 30 grados).',
      'Desciende flexionando los codos hasta que los brazos formen un ángulo de 90 grados.',
      'Empuja con fuerza activando los pectorales hasta regresar a la posición inicial.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/pectorals/chest-dip.gif',
  },

  // ESPALDA / DORSALES
  {
    id: 'lats/pull-up',
    slug: 'pull-up',
    name: 'Dominadas Pronas (Pull-ups)',
    muscle: 'lats',
    bodyPart: 'back',
    equipment: 'bodyweight',
    category: 'strength',
    secondaryMuscles: ['biceps', 'upper-back'],
    instructions: [
      'Agarra la barra fija con las palmas mirando hacia afuera a una anchura superior a los hombros.',
      'Inicia el movimiento deprimiendo las escápulas y traccionando con los dorsales.',
      'Eleva el cuerpo hasta que la barbilla supere limpiamente la barra.',
      'Desciende de forma controlada hasta la extensión completa de brazos sin balanceo.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/lats/archer-pull-up.gif',
  },
  {
    id: 'lats/lat-pulldown',
    slug: 'lat-pulldown',
    name: 'Jalón al Pecho en Polea',
    muscle: 'lats',
    bodyPart: 'back',
    equipment: 'cable',
    category: 'strength',
    secondaryMuscles: ['biceps', 'upper-back'],
    instructions: [
      'Siéntate con las piernas firmemente ajustadas bajo las almohadillas.',
      'Sujeta la barra con agarre amplio pronado.',
      'Tracciona la barra hacia la parte superior del esternón llevando los codos hacia abajo y atrás.',
      'Haz una pausa de 1 segundo en la contracción y sube de forma pausada.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/lats/alternate-lateral-pulldown.gif',
  },
  {
    id: 'upper-back/barbell-row',
    slug: 'barbell-row',
    name: 'Remo con Barra Inclinado (Pendlay / 45°)',
    muscle: 'upper-back',
    bodyPart: 'back',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['lats', 'biceps', 'forearms'],
    instructions: [
      'Colócate de pie con los pies a la anchura de los hombros e inclina la cadera con la espalda recta.',
      'Sujeta la barra y mantén el abdomen activo protegiendo la zona lumbar.',
      'Tira de la barra hacia la parte baja del pecho o ombligo guiando con los codos.',
      'Aprieta la musculatura de la espalda en la cima y desciende suavemente.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/upper-back/bent-over-row.gif',
  },

  // BÍCEPS
  {
    id: 'biceps/barbell-curl',
    slug: 'barbell-curl',
    name: 'Curl de Bíceps con Barra',
    muscle: 'biceps',
    bodyPart: 'arms',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['forearms'],
    instructions: [
      'De pie con la espalda erguida y los codos pegados a los costados.',
      'Sujeta la barra con agarre supino a la anchura de los hombros.',
      'Flexiona los codos contrayendo los bíceps hasta la altura del pecho sin balancear el torso.',
      'Baja la barra de forma controlada resistiendo la gravedad.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/biceps/band-alternating-biceps-curl.gif',
  },
  {
    id: 'biceps/incline-dumbbell-curl',
    slug: 'incline-dumbbell-curl',
    name: 'Curl en Banco Inclinado con Mancuernas',
    muscle: 'biceps',
    bodyPart: 'arms',
    equipment: 'dumbbell',
    category: 'strength',
    secondaryMuscles: ['forearms'],
    instructions: [
      'Ajusta el banco a unos 45-60 grados y apoya la espalda completamente.',
      'Deja colgar los brazos perpendicularmente al suelo sintiendo el estiramiento de la cabeza larga.',
      'Flexiona los antebrazos supinando las muñecas en la subida.',
      'Desciende de forma estricta y controlada.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/biceps/cross-body-hammer-curl.gif',
  },

  // TRÍCEPS
  {
    id: 'triceps/cable-pushdown',
    slug: 'cable-pushdown',
    name: 'Extensión de Tríceps en Polea Alta',
    muscle: 'triceps',
    bodyPart: 'arms',
    equipment: 'cable',
    category: 'strength',
    secondaryMuscles: ['forearms'],
    instructions: [
      'Fija una barra recta o cuerda en la polea alta.',
      'Mantén los codos pegados a la caja torácica y el torso levemente inclinado.',
      'Extiende los brazos hacia abajo hasta bloquear los codos y contraer los tríceps.',
      'Regresa lentamente hasta que los antebrazos queden paralelos al suelo.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/triceps/cable-rope-pushdown.gif',
  },
  {
    id: 'triceps/skull-crushers',
    slug: 'skull-crushers',
    name: 'Press Francés / Rompecráneos',
    muscle: 'triceps',
    bodyPart: 'arms',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['forearms'],
    instructions: [
      'Acuéstate en un banco plano sosteniendo una barra Z con los brazos verticales.',
      'Manteniendo los brazos fijos, flexiona solo los antebrazos llevando la barra hacia la frente.',
      'Extiende los antebrazos empujando con los tríceps hasta la posición inicial.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/triceps/cable-overhead-triceps-extension.gif',
  },

  // HOMBROS / DELTOIDES
  {
    id: 'delts/overhead-press',
    slug: 'overhead-press',
    name: 'Press Militar con Barra',
    muscle: 'delts',
    bodyPart: 'shoulders',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['triceps', 'traps'],
    instructions: [
      'De pie con pies firmes a la anchura de caderas y barra descansando en las clavículas.',
      'Aprieta glúteos y abdomen fuertemente para proteger la columna.',
      'Empuja la barra verticalmente hacia el techo pasando la cabeza hacia adelante al bloquear.',
      'Baja con control hasta la altura de las clavículas.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/delts/barbell-standing-overhead-press.gif',
  },
  {
    id: 'delts/lateral-raise',
    slug: 'lateral-raise',
    name: 'Elevaciones Laterales con Mancuernas',
    muscle: 'delts',
    bodyPart: 'shoulders',
    equipment: 'dumbbell',
    category: 'strength',
    secondaryMuscles: ['traps'],
    instructions: [
      'De pie con una mancuerna en cada mano a los costados y codos con una sutil flexión.',
      'Eleva los brazos lateralmente en el plano escapular hasta la altura de los hombros.',
      'Imagina verter agua de una jarra en el tope del movimiento.',
      'Desciende despacio resistiendo la bajada en 2 segundos.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/delts/cable-lateral-raise.gif',
  },

  // CUÁDRICEPS / PIERNAS
  {
    id: 'quads/barbell-squat',
    slug: 'barbell-squat',
    name: 'Sentadilla Trasera con Barra (Squat)',
    muscle: 'quads',
    bodyPart: 'legs',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['glutes', 'hamstrings', 'calves'],
    instructions: [
      'Coloca la barra apoyada sobre la zona de los trapecios y retrae las escápulas.',
      'Pies separados al ancho de hombros con puntas ligeramente rotadas hacia afuera.',
      'Inicia la bajada flexionando rodillas y cadera simultáneamente manteniendo el pecho erguido.',
      'Baja al menos hasta que los muslos queden paralelos al suelo.',
      'Empuja contra el suelo con toda la planta del pie para subir explosivamente.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/quads/backward-jump.gif',
  },
  {
    id: 'quads/leg-press',
    slug: 'leg-press',
    name: 'Prensa de Piernas a 45º (Leg Press)',
    muscle: 'quads',
    bodyPart: 'legs',
    equipment: 'machine',
    category: 'strength',
    secondaryMuscles: ['glutes', 'hamstrings'],
    instructions: [
      'Siéntate con la espalda y cadera completamente pegadas al respaldo de la máquina.',
      'Coloca los pies a la anchura de hombros en el centro de la plataforma.',
      'Quita los seguros y desciende la plataforma de forma controlada hasta un ángulo de 90° en rodillas.',
      'Empuja la plataforma con fuerza sin bloquear bruscamente las rodillas al final.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/quads/all-fours-squad-stretch.gif',
  },
  {
    id: 'quads/leg-extension',
    slug: 'leg-extension',
    name: 'Extensión de Cuádriceps en Máquina',
    muscle: 'quads',
    bodyPart: 'legs',
    equipment: 'machine',
    category: 'strength',
    secondaryMuscles: [],
    instructions: [
      'Ajusta la máquina de modo que el eje de rotación coincida con tus rodillas.',
      'Almohadilla sobre la espinilla baja, justo encima de los tobillos.',
      'Extiende las piernas hacia arriba contrayendo al máximo los cuádriceps arriba.',
      'Baja despacio sin que los pesos choquen.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/quads/assisted-prone-lying-quads-stretch.gif',
  },

  // ISQUIOTIBIALES / FEMORAL
  {
    id: 'hamstrings/romanian-deadlift',
    slug: 'romanian-deadlift',
    name: 'Peso Muerto Rumano (RDL)',
    muscle: 'hamstrings',
    bodyPart: 'legs',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['glutes', 'forearms'],
    instructions: [
      'Sostén la barra al frente con agarre prono y pies al ancho de cadera.',
      'Mantén las rodillas con una flexión leve y fija.',
      'Lleva la cadera hacia atrás en bisagra sintiendo una fuerte tensión en los isquiotibiales.',
      'Baja la barra rozando los muslos hasta justo debajo de las rodillas.',
      'Empuja la cadera hacia adelante contrayendo glúteos e isquios para regresar erguido.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/hamstrings/barbell-straight-leg-deadlift.gif',
  },
  {
    id: 'hamstrings/good-morning',
    slug: 'good-morning',
    name: 'Buenos Días con Barra (Good Morning)',
    muscle: 'hamstrings',
    bodyPart: 'legs',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['glutes', 'upper-back'],
    instructions: [
      'Apoya la barra sobre los trapecios similar a una sentadilla.',
      'Flexiona la cadera enviando los glúteos hacia atrás con el torso recto.',
      'Baja hasta que el torso quede casi paralelo al suelo.',
      'Extiende la cadera con potencia para volver al inicio.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/hamstrings/barbell-good-morning.gif',
  },

  // GLÚTEOS
  {
    id: 'glutes/hip-thrust',
    slug: 'hip-thrust',
    name: 'Hip Thrust con Barra / Máquina',
    muscle: 'glutes',
    bodyPart: 'legs',
    equipment: 'barbell',
    category: 'strength',
    secondaryMuscles: ['hamstrings', 'quads'],
    instructions: [
      'Apoya la parte inferior de las escápulas en el borde de un banco estable.',
      'Coloca la barra con almohadilla protectora justo sobre el pliegue de la cadera.',
      'Pies separados al ancho de hombros con rodillas a 90 grados en la extensión máxima.',
      'Empuja con los talones elevando la pelvis hasta alinear rodillas, cadera y hombros.',
      'Aprieta los glúteos durante 1 segundo arriba antes de descender con control.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/glutes/assisted-lying-glutes-stretch.gif',
  },

  // ABDOMINALES / CORE
  {
    id: 'abs/cable-crunch',
    slug: 'cable-crunch',
    name: 'Crunch Abdominal en Polea Alta',
    muscle: 'abs',
    bodyPart: 'waist',
    equipment: 'cable',
    category: 'strength',
    secondaryMuscles: [],
    instructions: [
      'Arrodíllate frente a la polea alta sujetando la cuerda a ambos lados del cuello.',
      'Fija la cadera en su lugar para aislar el abdomen.',
      'Flexiona la columna enrollando el torso y llevando los codos hacia las rodillas.',
      'Exhala al contraer el abdomen y regresa controlando el movimiento.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/abs/3-4-sit-up.gif',
  },
  {
    id: 'abs/air-bike',
    slug: 'air-bike',
    name: 'Bicicleta Aérea (Bicycle Crunch)',
    muscle: 'abs',
    bodyPart: 'waist',
    equipment: 'bodyweight',
    category: 'strength',
    secondaryMuscles: [],
    instructions: [
      'Túmbate bocarriba con las manos tras la nuca y piernas elevadas a 90º.',
      'Lleva el codo derecho hacia la rodilla izquierda mientras extiendes la pierna derecha.',
      'Alterna suavemente con el lado opuesto coordinando la respiración y sin tirar del cuello.'
    ],
    gifUrl: 'https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/abs/air-bike.gif',
  },
];

// Caché en memoria para optimizar llamadas y persistir datos traídos de la API
const exerciseCache: Record<string, ApiExercise[]> = {
  curated: CURATED_EXERCISES,
};

export const getAvailableMuscles = (): ApiMuscleInfo[] => {
  return EXERCISE_MUSCLES;
};

export const fetchExercisesByMuscle = async (muscle: string): Promise<ApiExercise[]> => {
  if (exerciseCache[muscle] && exerciseCache[muscle].length > 0) {
    return exerciseCache[muscle];
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${API_BASE_URL}/muscles/${muscle}.json`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.exercises) && data.exercises.length > 0) {
        const mapped: ApiExercise[] = data.exercises.map((e: any) => ({
          id: e.id || `${muscle}/${e.slug}`,
          slug: e.slug || '',
          name: e.name || 'Ejercicio',
          muscle: e.muscle || muscle,
          bodyPart: e.bodyPart,
          equipment: e.equipment,
          category: e.category,
          secondaryMuscles: e.secondaryMuscles || [],
          instructions: e.instructions || [
            'Adopta la postura inicial con buena alineación.',
            'Ejecuta el movimiento de forma controlada.',
            'Regresa a la posición inicial controlando la fase excéntrica.'
          ],
          gifUrl: e.gifUrl || `https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/${e.file || ''}`,
        }));

        exerciseCache[muscle] = mapped;
        return mapped;
      }
    }
  } catch (_err) {
    // Si falla la red o timeout, usamos los ejercicios locales curados
  }

  // Fallback con los ejercicios curados del músculo
  const fallback = CURATED_EXERCISES.filter((ex) => ex.muscle === muscle);
  return fallback.length > 0 ? fallback : CURATED_EXERCISES.slice(0, 5);
};

export const searchExercises = async (
  query: string,
  muscleFilter?: string
): Promise<ApiExercise[]> => {
  let pool: ApiExercise[] = [];

  if (muscleFilter) {
    pool = await fetchExercisesByMuscle(muscleFilter);
  } else {
    // Tomar todos los ejercicios curados y lo que esté en caché
    const allCached = Object.values(exerciseCache).flat();
    pool = allCached.length > 0 ? allCached : CURATED_EXERCISES;
  }

  // Eliminar duplicados por ID
  const uniquePool = Array.from(new Map(pool.map((item) => [item.id, item])).values());

  const q = query.trim().toLowerCase();
  if (!q) {
    return uniquePool;
  }

  return uniquePool.filter(
    (ex) =>
      ex.name.toLowerCase().includes(q) ||
      ex.muscle.toLowerCase().includes(q) ||
      (ex.equipment && ex.equipment.toLowerCase().includes(q))
  );
};

export const getAllExercises = async (): Promise<ApiExercise[]> => {
  return CURATED_EXERCISES;
};
