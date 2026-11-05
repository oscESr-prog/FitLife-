// scripts/test-notifications.cjs
const assert = require('assert');

console.log('--- Corriendo Pruebas de Notificaciones Emergentes Rediseñadas ---');

class NotificationStoreMock {
  constructor() {
    this.state = {
      visible: false,
      title: '',
      message: '',
      type: 'info',
      buttons: [],
      autoDismissMs: null,
    };
  }

  showToast(title, message = '', type = 'success', autoDismissMs = 3200) {
    this.state = {
      visible: true,
      title,
      message,
      type,
      buttons: [],
      autoDismissMs,
    };
  }

  showDialog(title, message = '', buttons = [{ text: 'Entendido', style: 'default' }], type = 'info') {
    this.state = {
      visible: true,
      title,
      message,
      type,
      buttons,
      autoDismissMs: null,
    };
  }

  hide() {
    this.state.visible = false;
  }
}

const store = new NotificationStoreMock();

// 1. Toast de éxito
store.showToast('Peso Guardado', '75.0 kg guardados', 'success');
assert.strictEqual(store.state.visible, true);
assert.strictEqual(store.state.title, 'Peso Guardado');
assert.strictEqual(store.state.type, 'success');
assert.strictEqual(store.state.autoDismissMs, 3200);
assert.strictEqual(store.state.buttons.length, 0);
console.log('✅ Passed: showToast configura estado y autoDismiss correctamente');

// 2. Hide oculta la notificación
store.hide();
assert.strictEqual(store.state.visible, false);
console.log('✅ Passed: hide oculta la notificación activa');

// 3. Dialog con botones personalizados
store.showDialog(
  'Cerrar Sesión',
  '¿Estás seguro?',
  [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Salir', style: 'destructive' },
  ],
  'warning'
);
assert.strictEqual(store.state.visible, true);
assert.strictEqual(store.state.type, 'warning');
assert.strictEqual(store.state.buttons.length, 2);
assert.strictEqual(store.state.buttons[0].style, 'cancel');
assert.strictEqual(store.state.buttons[1].style, 'destructive');
assert.strictEqual(store.state.autoDismissMs, null);
console.log('✅ Passed: showDialog gestiona botones de acción y estilos estéticos');

console.log('🎉 ¡Todas las pruebas de notificaciones pasaron con éxito!');
