import { create } from 'zustand';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface DialogButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface NotificationState {
  visible: boolean;
  title: string;
  message: string;
  type: NotificationType;
  buttons: DialogButton[];
  autoDismissMs?: number | null;

  showToast: (
    title: string,
    message?: string,
    type?: NotificationType,
    autoDismissMs?: number
  ) => void;
  showDialog: (
    title: string,
    message?: string,
    buttons?: DialogButton[],
    type?: NotificationType
  ) => void;
  hide: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  visible: false,
  title: '',
  message: '',
  type: 'info',
  buttons: [],
  autoDismissMs: null,

  showToast: (title, message = '', type = 'success', autoDismissMs = 3200) => {
    set({
      visible: true,
      title,
      message,
      type,
      buttons: [],
      autoDismissMs,
    });
  },

  showDialog: (
    title,
    message = '',
    buttons = [{ text: 'Entendido', style: 'default' }],
    type = 'info'
  ) => {
    set({
      visible: true,
      title,
      message,
      type,
      buttons,
      autoDismissMs: null,
    });
  },

  hide: () => set({ visible: false }),
}));

// Helpers globales para llamadas directas
export const showCustomAlert = (
  title: string,
  message?: string,
  buttons?: DialogButton[],
  type: NotificationType = 'info'
) => {
  useNotificationStore.getState().showDialog(title, message, buttons, type);
};

export const showToastNotification = (
  title: string,
  message?: string,
  type: NotificationType = 'success'
) => {
  useNotificationStore.getState().showToast(title, message, type);
};
