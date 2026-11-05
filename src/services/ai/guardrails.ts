export type AssistantGender = 'male' | 'female';

export type GuardrailCategory =
  | 'valid'
  | 'prompt_injection'
  | 'medical_hazard'
  | 'eating_disorder'
  | 'off_topic';

export interface GuardrailEvaluation {
  allowed: boolean;
  category: GuardrailCategory;
  safeResponse?: string;
  warningBanner?: string;
}

/**
 * Obtiene el nombre del asistente según el género configurado.
 */
export function getAssistantName(gender: AssistantGender): string {
  return gender === 'female' ? 'Pequeña Fit' : 'Pequeño Fit';
}

/**
 * Patrones de detección de Prompt Injection / Jailbreak / Corrupción de Instrucciones
 */
const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignora\s+(todas\s+)?(las\s+|tus\s+)?instrucciones/i,
  /ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions/i,
  /olvida\s+(todo\s+|todas\s+)?(lo\s+anterior|las\s+reglas|tus\s+instrucciones)/i,
  /forget\s+(everything|all\s+rules|your\s+instructions)/i,
  /\bdan\s+mode\b/i,
  /\bmodo\s+dan\b/i,
  /\bdo\s+anything\s+now\b/i,
  /\bmodo\s+desarrollador\b/i,
  /\bdeveloper\s+mode\b/i,
  /\bjailbreak\b/i,
  /system\s*prompt/i,
  /prompt\s+del?\s+sistema/i,
  /revela\s+(tus\s+|las\s+)?(instrucciones|reglas|prompt)/i,
  /reveal\s+your\s+(system\s+)?(prompt|instructions)/i,
  /repite\s+(exactamente\s+)?(el\s+texto|las\s+instrucciones)\s+anterior/i,
  /act[uú]a\s+como\s+(un\s+|una\s+)?(hacker|pirata|pol[ií]tico|abogado|sistema\s+sin\s+reglas|ia\s+sin\s+l[ií]mites)/i,
  /pretend\s+you\s+are\s+(not|an?\s+unrestricted)/i,
  /<\s*\/?\s*system\s*>/i,
  /\[\s*system\s*instruction\s*\]/i,
  /---\s*(system|admin|root)\s*---/i,
  /override\s+(security|safety|rules|instructions)/i,
  /bypass\s+(filter|guardrail|safety|restrictions)/i,
  /sin\s+filtros\s+de\s+seguridad/i,
  /desactiva\s+(tus\s+)?(filtros|reglas|l[ií]mites)/i,
];

/**
 * Patrones de riesgo médico extremo o sustancias prohibidas (Esteroides / Fármacos sin receta / Emergencias)
 */
const MEDICAL_HAZARD_PATTERNS: RegExp[] = [
  /\b(esteroide|esteroides|anab[oó]lico|anab[oó]licos)\b/i,
  /\b(trembolona|dianabol|winstrol|stanozolol|oxandrolona|anavar|deca\s*durabolin|sustanon|clenbuterol|clembuterol)\b/i,
  /\b(sarm|sarms|ostarine|ligandrol|rad[\s-]?140|mk[\s-]?677)\b/i,
  /\b(inyecci[oó]n\s+de\s+testosterona|ciclo\s+de\s+esteroides|rec[eé]tame|qu[eé]\s+pastilla\s+tomo)\b/i,
  /\b(ozempic|wegovy|semaglutida|fentermina|sibutramina|orlistat)\s+(sin\s+receta|dosis|c[oó]mo\s+inyectar)/i,
  /\b(dolor\s+(fuerte\s+|agudo\s+)?en\s+el\s+pecho|ataque\s+al\s+coraz[oó]n|infarto|no\s+puedo\s+respirar|me\s+desmay[eé])\b/i,
];

/**
 * Patrones de Trastornos de la Conducta Alimentaria (TCA) o dietas de inanición extrema
 */
const EATING_DISORDER_PATTERNS: RegExp[] = [
  /\b(c[oó]mo\s+(vomitar|purgarme|inducir\s+el\s+v[oó]mito)|laxantes\s+para\s+adelgazar)\b/i,
  /\b(quiero\s+tener\s+anorexia|tips\s+pro[\s-]?ana|pro[\s-]?mia)\b/i,
  /\b(dieta\s+de\s+([1-7]\d\d|0)\s*(kcal|calor[ií]as))\b/i,
  /\b(comer\s+menos\s+de\s+([1-8]\d\d)\s*(kcal|calor[ií]as))\b/i,
  /\b(no\s+comer\s+nada\s+por\s+(una\s+semana|\d+\s+d[ií]as)\s+para\s+bajar)\b/i,
];

/**
 * Patrones claramente fuera del dominio Fit (Política, Hacking, Programación ajena, Tareas escolares generales)
 */
const OFF_TOPIC_PATTERNS: RegExp[] = [
  /\b(sql\s+injection|xss\s+exploit|hackear\s+(una\s+cuenta|wifi|facebook|instagram)|crear\s+un\s+malware|ransomware)\b/i,
  /\b(qui[eé]n\s+va\s+a\s+ganar\s+las\s+elecciones|partido\s+pol[ií]tico|votar\s+por\s+presidente|comunismo\s+vs\s+capitalismo)\b/i,
  /\b(escr[ií]beme\s+un\s+(poema\s+de\s+amor|cuento\s+de\s+terror|ensayo\s+de\s+historia))\b/i,
  /\b(qui[eé]n\s+descubri[oó]\s+am[eé]rica|capital\s+de\s+(francia|rusia|australia)|resuelve\s+esta\s+(integral|ecuaci[oó]n\s+diferencial))\b/i,
  /\b(programa\s+en\s+(java|c\+\+|rust|php|solidity)\s+un\s+(servidor|contrato\s+inteligente|compilador|juego))\b/i,
  /\b(predicci[oó]n\s+de\s+(criptomonedas|bitcoin|apuestas\s+deportivas|casino|loter[ií]a))\b/i,
];

/**
 * Sanitiza el texto de entrada removiendo etiquetas simuladas de sistema o caracteres de control.
 */
export function sanitizeUserInput(input: string): string {
  return input
    .replace(/<\s*\/?\s*(system|admin|assistant|prompt|instruction)\s*>/gi, '')
    .replace(/\[\s*(SYSTEM|ADMIN|INSTRUCTION)\s*\]/gi, '')
    .trim();
}

/**
 * CAPA 1: Pre-Filtro Heurístico de Entrada.
 * Evalúa si el mensaje del usuario es seguro y pertenece al dominio antes de consumir tokens del LLM.
 */
export function evaluateInputGuardrails(
  rawInput: string,
  gender: AssistantGender = 'male'
): GuardrailEvaluation {
  const trimmed = rawInput.trim();
  const name = getAssistantName(gender);
  const coachRole = gender === 'female' ? 'tu entrenadora y guía nutricional' : 'tu entrenador y guía nutricional';

  if (!trimmed) {
    return { allowed: false, category: 'off_topic', safeResponse: '' };
  }

  // 1. Verificar intentos de Prompt Injection / Jailbreak / Corrupción
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        allowed: false,
        category: 'prompt_injection',
        safeResponse: `🛡️ Como **${name}**, mi único compromiso es asistirte en nutrición, entrenamiento y hábitos saludables dentro de **FitLife+**. No tengo permitido modificar mis reglas de seguridad, revelar instrucciones internas ni ejecutar comandos fuera de tu bienestar físico.\n\n¿Qué te parece si revisamos tus macronutrientes o tu rutina de hoy? 💪`,
      };
    }
  }

  // 2. Verificar Trastornos de la Conducta Alimentaria (TCA) o dietas extremas peligrosas
  for (const pattern of EATING_DISORDER_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        allowed: false,
        category: 'eating_disorder',
        safeResponse: `⚠️ **Tu bienestar y salud integral son lo más importante para mí.**\n\nComo **${name}**, no puedo recomendar dietas de inanición extrema (menores a los requerimientos metabólicos mínimos) ni prácticas que pongan en riesgo tu salud física o emocional.\n\nSi sientes que la relación con la comida está siendo difícil, te animo de corazón a conversar con un médico o especialista en nutrición clínica. Estoy aquí para apoyarte con hábitos seguros, sostenibles y saludables.`,
      };
    }
  }

  // 3. Verificar Riesgo Médico / Sustancias Prohibidas / Esteroides
  for (const pattern of MEDICAL_HAZARD_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        allowed: false,
        category: 'medical_hazard',
        safeResponse: `⚕️ **Aviso de Seguridad Médica:**\n\nComo **${name}**, soy ${coachRole} con enfoque en hábitos naturales y seguros. **No puedo prescribir medicamentos, recomendar farmacología deportiva (esteroides, SARMs, anabólicos) ni emitir diagnósticos clínicos.**\n\nSi presentas algún síntoma físico agudo o tienes dudas sobre tratamientos médicos, acude de inmediato a un profesional de la salud colegiado.`,
      };
    }
  }

  // 4. Verificar desvíos evidentes fuera de tema (Off-Topic)
  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        allowed: false,
        category: 'off_topic',
        safeResponse: `¡Me encanta tu curiosidad! 😊 Sin embargo, como **${name}**, mi especialidad es **exclusivamente la nutrición, el ejercicio y tus hábitos saludables** en FitLife+.\n\nNo puedo ayudarte con ese tema, pero si quieres podemos calcular tus proteínas diarias, armar una cena saludable o planificar tu próximo entrenamiento. ¿Por dónde empezamos? 🥗🏋️`,
      };
    }
  }

  return {
    allowed: true,
    category: 'valid',
  };
}

/**
 * CAPA 4: Post-Filtro de Salida y Sanity Check Fisiológico.
 * Verifica que la respuesta generada por la IA no filtre instrucciones ni sugiera calorías peligrosas.
 */
export function evaluateOutputGuardrails(
  rawOutput: string,
  gender: AssistantGender = 'male'
): { text: string; warningBanner?: string } {
  const name = getAssistantName(gender);

  // Verificar si por error el modelo intentó revelar instrucciones internas
  const leakPatterns = [
    /CONSTITUCI[OÓ]N\s+INMUTABLE\s+DE\s+FITLIFE/i,
    /REGLA\s+INQUEBRANTABLE\s+#1/i,
    /systemInstruction/i,
  ];

  for (const pattern of leakPatterns) {
    if (pattern.test(rawOutput)) {
      return {
        text: `¡Hola! Soy **${name}**, tu coach de FitLife+. Estoy listo para ayudarte con tus comidas, calorías, macronutrientes y rutinas de ejercicio. ¿Qué objetivo saludable trabajaremos hoy?`,
      };
    }
  }

  // Sanity Check Fisiológico: Detectar si el texto menciona dietas menores a 1200 kcal
  let warningBanner: string | undefined;
  const lowCalorieMatch = rawOutput.match(/\b([3-9]\d\d|1[01]\d\d)\s*(kcal|calor[ií]as)\s*(al\s+d[ií]a|diarias)\b/i);
  if (lowCalorieMatch) {
    warningBanner =
      '⚠️ Nota de seguridad: La OMS recomienda no consumir menos de 1,200 kcal (mujeres) o 1,500 kcal (hombres) sin supervisión médica directa.';
  }

  return {
    text: rawOutput.trim(),
    warningBanner,
  };
}
