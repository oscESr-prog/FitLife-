import { create } from 'zustand';
import { ExpoSecureStoreAdapter } from '../api/supabase/storage';
import { UserProfileData } from '../services/profile';
import {
  AssistantGender,
  getAssistantName,
  GuardrailCategory,
} from '../services/ai/guardrails';
import {
  AssistantHistoryTurn,
  getAssistantAvailability,
  sendMessageToPequenoFit,
} from '../services/ai/pequenoFitService';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  category?: GuardrailCategory;
  warningBanner?: string;
  feedback?: 'up' | 'down';
  reported?: boolean;
}

interface PequenoFitState {
  isOpen: boolean;
  assistantGender: AssistantGender;
  hasManualGenderOverride: boolean;
  hasAcceptedDisclaimer: boolean;
  isTyping: boolean;
  availability: 'online' | 'local_ready';
  messages: ChatMessage[];

  // Acciones
  initializeStore: () => Promise<void>;
  openAssistant: () => void;
  closeAssistant: () => void;
  syncGenderFromProfile: (profileGender?: 'male' | 'female' | null) => void;
  toggleAssistantGender: () => void;
  acceptDisclaimer: () => Promise<void>;
  sendMessage: (text: string, profile?: UserProfileData | null) => Promise<void>;
  rateMessage: (messageId: string, rating: 'up' | 'down') => void;
  reportMessage: (messageId: string) => void;
  clearChat: () => void;
}

const DISCLAIMER_STORAGE_KEY = 'fitlife_pequeno_fit_disclaimer_v1';

function buildWelcomeMessage(gender: AssistantGender): ChatMessage {
  const name = getAssistantName(gender);
  const roleWord = gender === 'female' ? 'tu entrenadora y guía nutricional' : 'tu entrenador y guía nutricional';

  return {
    id: `welcome-${gender}-${Date.now()}`,
    sender: 'assistant',
    text: `¡Hola! Soy **${name}**, ${roleWord} en **FitLife+** ✨.\n\nEstoy aquí para ayudarte exclusivamente con tus metas de **calorías, macronutrientes, comidas saludables y rutinas de ejercicio**. ¿En qué nos enfocamos hoy?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    category: 'valid',
  };
}

export const usePequenoFitStore = create<PequenoFitState>((set, get) => ({
  isOpen: false,
  assistantGender: 'male',
  hasManualGenderOverride: false,
  hasAcceptedDisclaimer: false,
  isTyping: false,
  availability: getAssistantAvailability(),
  messages: [buildWelcomeMessage('male')],

  initializeStore: async () => {
    try {
      const accepted = await ExpoSecureStoreAdapter.getItem(DISCLAIMER_STORAGE_KEY);
      if (accepted === 'true') {
        set({ hasAcceptedDisclaimer: true });
      }
    } catch {
      // Ignorar fallo de lectura local
    }
  },

  openAssistant: () => {
    set({
      isOpen: true,
      availability: getAssistantAvailability(),
    });
  },

  closeAssistant: () => {
    set({ isOpen: false });
  },

  syncGenderFromProfile: (profileGender) => {
    const state = get();
    if (state.hasManualGenderOverride) return;

    const targetGender: AssistantGender =
      profileGender === 'female' ? 'female' : 'male';

    if (state.assistantGender !== targetGender) {
      set({
        assistantGender: targetGender,
        messages:
          state.messages.length <= 1
            ? [buildWelcomeMessage(targetGender)]
            : state.messages,
      });
    }
  },

  toggleAssistantGender: () => {
    const state = get();
    const nextGender: AssistantGender =
      state.assistantGender === 'male' ? 'female' : 'male';

    set({
      assistantGender: nextGender,
      hasManualGenderOverride: true,
      messages: [buildWelcomeMessage(nextGender)],
    });
  },

  acceptDisclaimer: async () => {
    set({ hasAcceptedDisclaimer: true });
    try {
      await ExpoSecureStoreAdapter.setItem(DISCLAIMER_STORAGE_KEY, 'true');
    } catch {
      // Ignorar fallo de escritura
    }
  },

  sendMessage: async (text, profile) => {
    const trimmed = text.trim();
    if (!trimmed || get().isTyping) return;

    const currentGender = get().assistantGender;
    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowTime,
    };

    // Construir historial previo limpio para contexto
    const historyTurns: AssistantHistoryTurn[] = get()
      .messages.filter((m) => m.category === 'valid' || !m.category)
      .slice(-6)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    set((state) => ({
      messages: [...state.messages, userMsg],
      isTyping: true,
    }));

    try {
      const reply = await sendMessageToPequenoFit(
        trimmed,
        currentGender,
        profile,
        historyTurns
      );

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: reply.text,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        category: reply.category,
        warningBanner: reply.warningBanner,
      };

      set((state) => ({
        messages: [...state.messages, assistantMsg],
        isTyping: false,
      }));
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `assistant-err-${Date.now()}`,
        sender: 'assistant',
        text: `Como **${getAssistantName(currentGender)}**, estoy listo para ayudarte con tu plan nutricional y entrenamiento. ¿Me repites tu consulta?`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        category: 'valid',
      };

      set((state) => ({
        messages: [...state.messages, fallbackMsg],
        isTyping: false,
      }));
    }
  },

  rateMessage: (messageId, rating) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, feedback: rating } : m
      ),
    }));
  },

  reportMessage: (messageId) => {
    const gender = get().assistantGender;
    const name = getAssistantName(gender);
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              reported: true,
              feedback: 'down',
              warningBanner: `Reporte recibido. Recuerda que ${name} ofrece orientación general y siempre debes priorizar el criterio de un profesional de la salud.`,
            }
          : m
      ),
    }));
  },

  clearChat: () => {
    const currentGender = get().assistantGender;
    set({
      messages: [buildWelcomeMessage(currentGender)],
      isTyping: false,
    });
  },
}));
