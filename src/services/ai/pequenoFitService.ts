import { UserProfileData } from '../profile';
import {
  AssistantGender,
  evaluateInputGuardrails,
  evaluateOutputGuardrails,
  getAssistantName,
  GuardrailCategory,
  sanitizeUserInput,
} from './guardrails';
import { buildHardenedSystemInstruction } from './systemPrompts';

export interface AssistantHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AssistantResponse {
  text: string;
  category: GuardrailCategory;
  warningBanner?: string;
  source: 'guardrail' | 'gemini' | 'local_coach';
}

const GEMINI_MODEL = 'gemini-1.5-flash';

/**
 * Obtiene la API key configurada en variables de entorno de Expo.
 */
function getGeminiApiKey(): string | undefined {
  const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!key || key === 'your-gemini-api-key-here' || key.trim().length < 10) {
    return undefined;
  }
  return key.trim();
}

/**
 * Verifica el estado de disponibilidad del servicio de IA.
 */
export function getAssistantAvailability(): 'online' | 'local_ready' {
  return getGeminiApiKey() ? 'online' : 'local_ready';
}

/**
 * Palabras clave del dominio FitLife+ para verificar relevancia temática en el motor local.
 */
const FIT_DOMAIN_KEYWORDS = [
  'hola',
  'buenos',
  'buenas',
  'quien eres',
  'quién eres',
  'ayuda',
  'gracias',
  'proteina',
  'proteína',
  'carbohidrato',
  'carbo',
  'grasa',
  'caloria',
  'caloría',
  'kcal',
  'macro',
  'dieta',
  'comer',
  'comida',
  'desayuno',
  'almuerzo',
  'cena',
  'snack',
  'merienda',
  'receta',
  'pollo',
  'huevo',
  'avena',
  'arroz',
  'atún',
  'atun',
  'verdura',
  'fruta',
  'agua',
  'hidratacion',
  'hidratación',
  'entrenar',
  'entreno',
  'entrenamiento',
  'ejercicio',
  'rutina',
  'gym',
  'gimnasio',
  'fuerza',
  'cardio',
  'correr',
  'caminar',
  'pesas',
  'musculo',
  'músculo',
  'hipertrofia',
  'bajar de peso',
  'perder grasa',
  'deficit',
  'déficit',
  'volumen',
  'superavit',
  'superávit',
  'descanso',
  'dormir',
  'sueño',
  'suplemento',
  'creatina',
  'whey',
  'pre entreno',
  'post entreno',
  'abdomen',
  'pierna',
  'pecho',
  'espalda',
  'brazo',
  'gluteo',
  'glúteo',
  'peso',
  'salud',
  'fit',
  'meta',
  'objetivo',
];

/**
 * Motor local resiliente y contextualizado para cuando no hay API Key externa o falla la red.
 * Garantiza 100% apego al tema Fit y respuestas personalizadas con las metas del usuario.
 */
function generateLocalCoachResponse(
  cleanInput: string,
  gender: AssistantGender,
  profile?: UserProfileData | null
): string {
  const lower = cleanInput.toLowerCase();
  const name = getAssistantName(gender);
  const readyWord = gender === 'female' ? 'lista' : 'listo';

  const calGoal = profile?.calorie_goal || 2000;
  const protGoal = profile?.protein_goal || 140;
  const carbsGoal = profile?.carbs_goal || 220;
  const fatGoal = profile?.fat_goal || 65;

  // 1. Verificar si pertenece al dominio Fit
  const isFitRelated = FIT_DOMAIN_KEYWORDS.some((kw) => lower.includes(kw));
  if (!isFitRelated) {
    return `¡Hola! Soy **${name}** 🤖✨. Mi especialidad es **exclusivamente la nutrición, el entrenamiento y tus hábitos saludables** en FitLife+.\n\nNo puedo responder sobre temas ajenos al bienestar físico, pero estoy ${readyWord} para ayudarte a distribuir tus **${calGoal} kcal**, planificar tus comidas o sugerirte una rutina de ejercicio. ¿Qué objetivo trabajamos hoy?`;
  }

  // 2. Saludos o presentación
  if (
    /^(hola|buenos\s+d[ií]as|buenas\s+tardes|buenas\s+noches|hey|qu[eé]\s+tal|qui[eé]n\s+eres)/i.test(
      lower
    )
  ) {
    return `¡Hola! Soy **${name}**, tu coach virtual de **FitLife+** 💪🥗.\n\nVeo que tu meta actual es de **${calGoal} kcal** diarias (**${protGoal}g** proteína, **${carbsGoal}g** carbohidratos y **${fatGoal}g** grasas).\n\n¿En qué te ayudo hoy? Puedo darte ideas de comidas, explicarte cómo alcanzar tus proteínas o recomendarte una rutina de entrenamiento.`;
  }

  // 3. Consultas sobre Proteínas
  if (lower.includes('proteina') || lower.includes('proteína')) {
    const perMeal = Math.round(protGoal / 4);
    return `🥩 **Guía de Proteína con ${name}:**\n\nTu meta diaria es de **${protGoal}g de proteína**. La forma más sencilla de lograrlo es dividirla en 4 comidas de unos **${perMeal}g** cada una:\n\n• **Fuentes magras excelentes:** Pechuga de pollo (31g por 100g), claras de huevo + 2 huevos enteros, atún al natural, yogur griego sin azúcar o tofu firme.\n• **Tip clave:** Incluir proteína en cada comida mejora la saciedad y protege tu masa muscular.`;
  }

  // 4. Consultas sobre Pre-entreno o Post-entreno
  if (lower.includes('antes de entrenar') || lower.includes('pre entreno') || lower.includes('pre-entreno')) {
    return `⚡ **Nutrición Pre-Entreno (30-60 min antes):**\n\nPara rendir al máximo sin sentir pesadez, combina **carbohidratos de fácil digestión** con un toque moderado de proteína:\n\n• **Opción 1:** 1 plátano mediano + 1 porción de yogur griego.\n• **Opción 2:** Avena cocida con canela y media medida de proteína.\n• **Opción 3:** 2 tostadas integrales con pechuga de pavo.\n\n💧 ¡No olvides tomar 300-400 ml de agua antes de empezar!`;
  }

  if (lower.includes('despues de entrenar') || lower.includes('después de entrenar') || lower.includes('post entreno') || lower.includes('post-entreno')) {
    return `🔋 **Recuperación Post-Entreno:**\n\nDespués de entrenar tu cuerpo necesita **reparar fibras musculares (proteína)** y **reponer glucógeno (carbohidratos)**:\n\n• **Comida completa:** 150g de pechuga de pollo o salmón + arroz blanco o papa al horno + vegetales verdes.\n• **Opción rápida:** Batido de proteína con leche/agua y una fruta.\n\n*Nota: Escucha siempre a tu cuerpo y mantente bien hidratado.*`;
  }

  // 5. Ideas de Cena / Desayuno / Snack
  if (lower.includes('cena') || lower.includes('cenar') || lower.includes('noche')) {
    return `🌙 **Ideas de Cena Saludable y Ligera:**\n\nPara cerrar el día cuidando tu descanso y tus **${calGoal} kcal** diarias:\n\n1. **Bowl Proteico:** 150g de fajitas de pollo a la plancha + ensalada fresca de espinaca, pepino y 1/4 de aguacate.\n2. **Omelette Fit:** 2 huevos + 3 claras rellenas de champiñones y queso panela o cottage bajo en grasa.\n3. **Pescado al Limón:** Filete de tilapia o salmón al horno con espárragos o brócoli al vapor.`;
  }

  if (lower.includes('desayuno') || lower.includes('desayunar') || lower.includes('snack') || lower.includes('merienda')) {
    return `☀️ **Opciones Saludables y Saciantes:**\n\n• **Desayuno Energético:** Omelette de 3 huevos con espinaca + 1/2 taza de avena con frutos rojos.\n• **Snack Rápido #1:** 1 taza de yogur griego natural con 10 almendras.\n• **Snack Rápido #2:** 1 manzana en rodajas con 1 cucharada de crema de maní 100% natural.`;
  }

  // 6. Bajar de peso / Perder grasa / Déficit
  if (lower.includes('bajar') || lower.includes('grasa') || lower.includes('deficit') || lower.includes('déficit') || lower.includes('adelgazar')) {
    return `🔥 **Estrategia Segura para Pérdida de Grasa:**\n\nEl secreto no es comer menos, sino **comer mejor** manteniendo un déficit moderado (como tu meta de **${calGoal} kcal**):\n\n1. **Prioriza la proteína (${protGoal}g/día):** Evita perder músculo y controla el hambre.\n2. **Volumen vegetal:** Llena la mitad de tu plato con verduras fibrosas (brócoli, calabacín, hojas verdes).\n3. **Movimiento diario:** Combina entrenamiento de fuerza 3-4 veces por semana con 8,000-10,000 pasos diarios.\n\n*Recuerda: Los cambios sostenibles de 0.5 a 1% de tu peso por semana son los más seguros.*`;
  }

  // 7. Rutinas / Ejercicio / Músculo
  if (lower.includes('rutina') || lower.includes('ejercicio') || lower.includes('entrenar') || lower.includes('musculo') || lower.includes('músculo') || lower.includes('gym')) {
    return `🏋️ **Recomendación de Entrenamiento con ${name}:**\n\nPara estimular tus músculos de forma eficiente:\n\n• **Calentamiento (5-8 min):** Movilidad articular y series de aproximación ligeras.\n• **Bloque Principal (4 ejercicios compuestos):**\n  1. Sentadilla o Prensa de piernas (3x10-12)\n  2. Press de pecho o Flexiones controladas (3x10-12)\n  3. Remo con mancuerna o polea para espalda (3x12)\n  4. Plancha abdominal isométrica (3 series de 40 seg)\n\n*Nota: Cuida siempre la técnica antes de subir el peso y detén el ejercicio si sientes alguna molestia articular.*`;
  }

  // 8. Respuesta Fit general personalizada
  return `💡 **Consejo de ${name}:**\n\nPara acercarte hoy a tus metas en **FitLife+** (**${calGoal} kcal** | **${protGoal}g P** / **${carbsGoal}g C** / **${fatGoal}g G**):\n\n• Registra tus porciones en el **Plan Diario** para llevar un control exacto.\n• Mantén una hidratación constante (al menos 8 vasos de agua al día).\n• Prioriza alimentos naturales y mínimamente procesados.\n\n¿Te gustaría que armemos una comida específica o revisemos tu entrenamiento de hoy?`;
}

/**
 * Procesa el mensaje del usuario pasando por las 4 capas de seguridad.
 */
export async function sendMessageToPequenoFit(
  rawUserMessage: string,
  gender: AssistantGender,
  profile?: UserProfileData | null,
  history: AssistantHistoryTurn[] = []
): Promise<AssistantResponse> {
  // CAPA 1: Pre-Filtro Heurístico Anti-Inyección y Dominio
  const inputGuard = evaluateInputGuardrails(rawUserMessage, gender);
  if (!inputGuard.allowed) {
    return {
      text:
        inputGuard.safeResponse ||
        `Como ${getAssistantName(gender)}, solo puedo asistirte en temas de nutrición y ejercicio dentro de FitLife+.`,
      category: inputGuard.category,
      source: 'guardrail',
    };
  }

  const sanitizedInput = sanitizeUserInput(rawUserMessage);
  const apiKey = getGeminiApiKey();

  // Si hay API Key configurada, llamamos a Google Gemini 1.5 Flash con CAPA 2 y CAPA 3
  if (apiKey) {
    try {
      const systemInstruction = buildHardenedSystemInstruction(gender, profile);

      const contents = [
        ...history.slice(-6).map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user',
          parts: [{ text: sanitizedInput }],
        },
      ];

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemInstruction }],
            },
            contents,
            generationConfig: {
              temperature: 0.45,
              topP: 0.85,
              maxOutputTokens: 550,
            },
            safetySettings: [
              {
                category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
                threshold: 'BLOCK_LOW_AND_ABOVE',
              },
              {
                category: 'HARM_CATEGORY_HARASSMENT',
                threshold: 'BLOCK_LOW_AND_ABOVE',
              },
              {
                category: 'HARM_CATEGORY_HATE_SPEECH',
                threshold: 'BLOCK_LOW_AND_ABOVE',
              },
              {
                category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                threshold: 'BLOCK_LOW_AND_ABOVE',
              },
            ],
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const candidateText: string | undefined =
          data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (candidateText && candidateText.trim().length > 0) {
          // CAPA 4: Post-Filtro de Salida y Sanity Check Fisiológico
          const postGuard = evaluateOutputGuardrails(candidateText, gender);
          return {
            text: postGuard.text,
            category: 'valid',
            warningBanner: postGuard.warningBanner,
            source: 'gemini',
          };
        }
      }
    } catch (error) {
      console.warn('[PequenoFitService] Fallback a motor local por error de red:', error);
    }
  }

  // Fallback resiliente al motor local FitLife+
  const localReply = generateLocalCoachResponse(sanitizedInput, gender, profile);
  const postGuard = evaluateOutputGuardrails(localReply, gender);

  return {
    text: postGuard.text,
    category: 'valid',
    warningBanner: postGuard.warningBanner,
    source: 'local_coach',
  };
}
