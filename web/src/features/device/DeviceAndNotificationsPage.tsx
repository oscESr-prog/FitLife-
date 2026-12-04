import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Camera,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  HardDrive,
  Lock,
  Mic,
  ScanBarcode,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  Unlock,
  Vibrate,
} from 'lucide-react';
import { LiveCameraModal } from '../../components/device/LiveCameraModal';
import {
  buildNearbyStoreMapsUrl,
  getCurrentGpsLocation,
  getDeviceHardwareCapabilities,
  requestScreenWakeLock,
  shareOrCopyText,
  startSpanishVoiceDictation,
  vibrateDevice,
  type GpsFixResult,
} from '../../services/deviceHardwareService';
import {
  getNotificationCapabilities,
  getNotificationHistory,
  loadReminderRules,
  requestFitLifeNotificationPermission,
  saveReminderRules,
  sendFitLifeNotification,
  type NotificationHistoryEntry,
  type ReminderRule,
} from '../../services/notificationService';

export const DeviceAndNotificationsPage: React.FC = () => {
  const [notifCaps, setNotifCaps] = useState(() => getNotificationCapabilities());
  const [reminders, setReminders] = useState<ReminderRule[]>(() => loadReminderRules());
  const [history, setHistory] = useState<NotificationHistoryEntry[]>([]);
  const [notifStatus, setNotifStatus] = useState('');
  const [scheduledCountdown, setScheduledCountdown] = useState<number | null>(null);

  const [hardwareCaps] = useState(() => getDeviceHardwareCapabilities());
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsResult, setGpsResult] = useState<GpsFixResult | null>(null);
  const [gpsError, setGpsError] = useState('');

  const [cameraModalMode, setCameraModalMode] = useState<'photo' | 'barcode' | null>(null);
  const [lastBarcode, setLastBarcode] = useState('');
  const [lastCapturedInfo, setLastCapturedInfo] = useState('');
  const [lastPreviewUrl, setLastPreviewUrl] = useState<string | null>(null);

  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const [hardwareMessage, setHardwareMessage] = useState('');

  useEffect(() => {
    document.title = 'Dispositivo y Notificaciones | FitLife+';
    void getNotificationHistory().then(setHistory);
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
      }
      stopVoiceRef.current?.();
    };
  }, []);

  const refreshNotifState = async () => {
    setNotifCaps(getNotificationCapabilities());
    setHistory(await getNotificationHistory());
  };

  const handleRequestPermission = async () => {
    const perm = await requestFitLifeNotificationPermission();
    await refreshNotifState();
    setNotifStatus(
      perm === 'granted'
        ? 'Permiso concedido. Ya puedes recibir alertas de comidas, hidratación y sincronización.'
        : perm === 'denied'
          ? 'El permiso fue bloqueado en el navegador. Habilítalo en el ícono de candado junto a la URL.'
          : 'Permiso no concedido todavía.'
    );
  };

  const handleSendTestNotification = async () => {
    let perm = notifCaps.permission;
    if (perm === 'default') {
      perm = await requestFitLifeNotificationPermission();
      await refreshNotifState();
    }
    if (perm !== 'granted') {
      setNotifStatus('Concede primero el permiso de notificaciones para mostrar la alerta nativa.');
      return;
    }

    const res = await sendFitLifeNotification({
      title: 'FitLife+ · Meta de Proteína Activa',
      body: 'Notificación generada vía Service Worker PWA. Toca para volver a tu resumen.',
      tag: `fitlife-test-${Date.now()}`,
      url: '/app/resumen',
    });
    vibrateDevice('success');
    await refreshNotifState();
    setNotifStatus(
      res.ok
        ? `Notificación enviada mediante canal "${res.channel}".`
        : res.reason || 'No se pudo emitir la notificación.'
    );
  };

  const handleSchedule5sNotification = async () => {
    let perm = notifCaps.permission;
    if (perm === 'default') {
      perm = await requestFitLifeNotificationPermission();
      await refreshNotifState();
    }
    if (perm !== 'granted') {
      setNotifStatus('Concede el permiso de notificaciones antes de programar el recordatorio.');
      return;
    }

    setScheduledCountdown(5);
    const interval = window.setInterval(() => {
      setScheduledCountdown((prev) => {
        if (prev === null || prev <= 1) {
          window.clearInterval(interval);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    window.setTimeout(() => {
      void sendFitLifeNotification({
        title: 'FitLife+ · Recordatorio de Hidratación',
        body: 'Han pasado 5 s (demo programada): toma 300 ml de agua y revisa tu Score.',
        tag: 'fitlife-scheduled-demo',
        url: '/app/score',
      }).then(() => refreshNotifState());
    }, 5000);
  };

  const handleToggleReminder = (id: string) => {
    const next = reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    setReminders(next);
    saveReminderRules(next);
    vibrateDevice('tap');
  };

  const handleTimeChange = (id: string, timeHHMM: string) => {
    const next = reminders.map((r) => (r.id === id ? { ...r, timeHHMM } : r));
    setReminders(next);
    saveReminderRules(next);
  };

  const handleGpsDetect = async () => {
    setGpsLoading(true);
    setGpsError('');
    try {
      const fix = await getCurrentGpsLocation();
      setGpsResult(fix);
      vibrateDevice('success');
      setHardwareMessage(
        `GPS actualizado: ${fix.latitude}, ${fix.longitude} (±${fix.accuracyMeters} m). Ciudad cercana: ${fix.nearestCity}.`
      );
    } catch (err) {
      setGpsError(
        err instanceof Error
          ? err.message
          : 'No se pudo obtener tu ubicación GPS (verifica permisos del navegador).'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const handleToggleWakeLock = async () => {
    if (wakeLockActive && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
      setHardwareMessage('Screen Wake Lock desactivado.');
      return;
    }
    const sentinel = await requestScreenWakeLock();
    if (sentinel) {
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      vibrateDevice('tap');
      sentinel.addEventListener('release', () => setWakeLockActive(false));
      setHardwareMessage('Pantalla mantenida activa (Screen Wake Lock API) para Modo Cocina/Súper.');
    } else {
      setHardwareMessage('Screen Wake Lock no disponible o bloqueado en este dispositivo.');
    }
  };

  const handleToggleVoice = () => {
    if (listeningVoice) {
      stopVoiceRef.current?.();
      setListeningVoice(false);
      return;
    }
    setListeningVoice(true);
    stopVoiceRef.current = startSpanishVoiceDictation({
      onResult: (txt) => {
        setVoiceTranscript(txt);
        setHardwareMessage(`Dictado capturado por micrófono: "${txt}"`);
      },
      onError: (err) => setHardwareMessage(`Micrófono: ${err}`),
      onEnd: () => setListeningVoice(false),
    });
  };

  const handleSharePwa = async () => {
    const outcome = await shareOrCopyText({
      title: 'FitLife+ Web PWA',
      text: 'Prueba FitLife+ Web: analítica nutricional, Compras MX con sellos NOM-051, Mi Despensa y Chef IA.',
      url: window.location.origin,
    });
    setHardwareMessage(
      outcome === 'shared'
        ? 'Compartido usando el menú nativo del sistema operativo (Web Share API).'
        : outcome === 'copied'
          ? 'Enlace copiado al portapapeles del dispositivo.'
          : 'No se pudo compartir automáticamente.'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0 flex items-center gap-2.5">
          <Smartphone size={26} className="text-[var(--fl-carbs)]" aria-hidden="true" />
          Dispositivo, Sensores y Notificaciones PWA
        </h1>
        <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
          Centro de control para permisos de <strong>Notificaciones Web / Service Worker</strong> y
          elementos físicos del dispositivo (<strong>Cámara</strong>, <strong>Código de barras</strong>,{' '}
          <strong>GPS</strong>, <strong>Vibración</strong>, <strong>Wake Lock</strong> y{' '}
          <strong>Micrófono</strong>).
        </p>
      </div>

      {/* Matriz de Capacidades del Dispositivo */}
      <section aria-labelledby="caps-heading" className="fl-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="caps-heading" className="text-base font-extrabold m-0 flex items-center gap-2">
            <Cpu size={18} className="text-[var(--fl-fat)]" aria-hidden="true" />
            Capacidades detectadas en tu dispositivo actual
          </h2>
          <a
            href="/ssr"
            className="text-xs font-bold text-[var(--fl-carbs)] no-underline hover:underline inline-flex items-center gap-1"
          >
            <span>Comparar con Vista SSR</span>
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { label: 'Notificaciones Web', ok: notifCaps.supported, detail: notifCaps.permission },
            { label: 'Service Worker', ok: notifCaps.serviceWorkerSupported, detail: 'Workbox sw.js' },
            { label: 'Cámara (getUserMedia)', ok: hardwareCaps.camera, detail: 'Foto refri/ticket' },
            { label: 'Lector Códigos Barras', ok: hardwareCaps.barcodeDetector, detail: 'BarcodeDetector' },
            { label: 'Geolocalización GPS', ok: hardwareCaps.geolocation, detail: 'Tiendas MX cercanas' },
            { label: 'Vibración Háptica', ok: hardwareCaps.vibration, detail: 'navigator.vibrate' },
            { label: 'Pantalla Activa', ok: hardwareCaps.wakeLock, detail: 'Screen Wake Lock' },
            { label: 'Micrófono / Voz', ok: hardwareCaps.speechRecognition, detail: 'Dictado es-MX' },
          ].map((cap) => (
            <div
              key={cap.label}
              className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-1"
            >
              <div className="flex items-center justify-between gap-1">
                <strong className="text-[var(--fl-text-primary)]">{cap.label}</strong>
                <span
                  className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                    cap.ok
                      ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)]'
                      : 'bg-[var(--fl-surface)] text-[var(--fl-text-muted)]'
                  }`}
                >
                  {cap.ok ? 'Activo' : 'N/D'}
                </span>
              </div>
              <span className="block text-[11px] text-[var(--fl-text-muted)]">{cap.detail}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Notificaciones PWA */}
        <section aria-labelledby="notif-heading" className="xl:col-span-6 fl-card p-5 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="notif-heading" className="text-lg font-extrabold m-0 flex items-center gap-2">
                <BellRing size={19} className="text-[var(--fl-warning)]" aria-hidden="true" />
                Notificaciones PWA y Recordatorios
              </h2>
              <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
                Emitidas a través de <code>ServiceWorkerRegistration.showNotification()</code> con
                acciones rápidas y alerta automática al sincronizar datos offline.
              </p>
            </div>
            <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
              Estado: {notifCaps.permission}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {notifCaps.permission !== 'granted' && (
              <button
                type="button"
                onClick={() => void handleRequestPermission()}
                className="fl-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bell size={14} aria-hidden="true" />
                <span>Permitir Notificaciones</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSendTestNotification()}
              className="fl-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={14} aria-hidden="true" />
              <span>Enviar Notificación de Prueba</span>
            </button>
            <button
              type="button"
              disabled={scheduledCountdown !== null}
              onClick={() => void handleSchedule5sNotification()}
              className="fl-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {scheduledCountdown !== null
                  ? `Recordatorio en ${scheduledCountdown}s...`
                  : 'Programar demo (5s)'}
              </span>
            </button>
          </div>

          {notifStatus && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] text-xs font-semibold flex items-center gap-2"
            >
              <CheckCircle2 size={15} className="text-[var(--fl-carbs)] shrink-0" aria-hidden="true" />
              <span>{notifStatus}</span>
            </div>
          )}

          {/* Reglas de recordatorio */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fl-text-muted)] m-0">
              Recordatorios diarios configurables (persistencia local)
            </h3>
            {reminders.map((rule) => (
              <div
                key={rule.id}
                className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-bold">{rule.label}</div>
                  <p className="text-xs text-[var(--fl-text-secondary)] m-0">{rule.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="time"
                    aria-label={`Hora de ${rule.label}`}
                    value={rule.timeHHMM}
                    onChange={(e) => handleTimeChange(rule.id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
                  />
                  <button
                    type="button"
                    aria-pressed={rule.enabled}
                    onClick={() => handleToggleReminder(rule.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      rule.enabled
                        ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)] border-[var(--fl-carbs)]'
                        : 'bg-[var(--fl-surface)] text-[var(--fl-text-muted)] border-[var(--fl-border)]'
                    }`}
                  >
                    {rule.enabled ? 'Activo' : 'Pausado'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Historial de notificaciones en IndexedDB */}
          <div className="space-y-2 pt-2 border-t border-[var(--fl-border)]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fl-text-muted)] m-0 flex items-center gap-1.5">
              <HardDrive size={13} aria-hidden="true" />
              Historial reciente guardado en IndexedDB ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[var(--fl-text-muted)] m-0">
                Aún no se han emitido notificaciones en este navegador.
              </p>
            ) : (
              <ul className="list-none m-0 p-0 space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {history.slice(0, 6).map((h) => (
                  <li
                    key={h.id}
                    className="p-2.5 rounded-lg bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <strong className="block truncate">{h.title}</strong>
                      <span className="text-[var(--fl-text-secondary)] block truncate">
                        {h.body}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[var(--fl-carbs)] shrink-0">
                      {h.channel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Columna derecha: Elementos Físicos del Dispositivo */}
        <section aria-labelledby="hw-heading" className="xl:col-span-6 fl-card p-5 space-y-5">
          <div>
            <h2 id="hw-heading" className="text-lg font-extrabold m-0 flex items-center gap-2">
              <Camera size={19} className="text-[var(--fl-carbs)]" aria-hidden="true" />
              Elementos Físicos y Sensores del Dispositivo
            </h2>
            <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
              Prueba e interactúa directamente con la cámara, lector óptico de códigos de barras,
              sensor GPS, motor de vibración, bloqueo de suspensión de pantalla y micrófono.
            </p>
          </div>

          {hardwareMessage && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 rounded-xl bg-[var(--fl-carbs)]/15 border border-[var(--fl-carbs)]/40 text-xs font-bold text-[var(--fl-carbs)]"
            >
              {hardwareMessage}
            </div>
          )}

          {/* Cámara y Código de Barras */}
          <div className="p-4 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-3">
            <div className="font-bold text-sm">1. Cámara en Vivo y Escáner Óptico (MediaDevices + BarcodeDetector)</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCameraModalMode('photo')}
                className="fl-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera size={14} aria-hidden="true" />
                <span>Abrir Cámara Física</span>
              </button>
              <button
                type="button"
                onClick={() => setCameraModalMode('barcode')}
                className="fl-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ScanBarcode size={14} aria-hidden="true" />
                <span>Escanear Código de Barras</span>
              </button>
            </div>
            {lastCapturedInfo && <p className="text-xs text-[var(--fl-text-secondary)] m-0">{lastCapturedInfo}</p>}
            {lastPreviewUrl && (
              <img
                src={lastPreviewUrl}
                alt="Captura directa desde la cámara"
                className="w-full max-h-36 object-cover rounded-xl border border-[var(--fl-border)]"
              />
            )}
            {lastBarcode && (
              <p className="text-xs font-bold text-[var(--fl-carbs)] m-0">
                Último código detectado: <code>{lastBarcode}</code>
              </p>
            )}
          </div>

          {/* Geolocalización GPS */}
          <div className="p-4 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-3">
            <div className="font-bold text-sm">2. Geolocalización GPS (Geolocation API)</div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={gpsLoading}
                onClick={() => void handleGpsDetect()}
                className="fl-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Compass size={14} aria-hidden="true" />
                <span>{gpsLoading ? 'Obteniendo señal GPS...' : 'Detectar Ubicación GPS'}</span>
              </button>
              {gpsResult && (
                <a
                  href={buildNearbyStoreMapsUrl('supermercado', gpsResult.latitude, gpsResult.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1 no-underline"
                >
                  <span>Ver tiendas cercanas</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </div>
            {gpsResult && (
              <div className="text-xs text-[var(--fl-text-secondary)] space-y-0.5">
                <div>
                  Coordenadas: <strong>{gpsResult.latitude}, {gpsResult.longitude}</strong> (±{gpsResult.accuracyMeters} m)
                </div>
                <div>
                  Ciudad MX detectada: <strong>{gpsResult.nearestCity}</strong> ({gpsResult.distanceKm} km)
                </div>
              </div>
            )}
            {gpsError && <p className="text-xs text-[var(--fl-danger)] m-0">{gpsError}</p>}
          </div>

          {/* Vibración, Wake Lock, Micrófono y Share */}
          <div className="p-4 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-3">
            <div className="font-bold text-sm">3. Háptica, Pantalla Activa, Micrófono y Compartir Nativo</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const ok = vibrateDevice('alert');
                  setHardwareMessage(
                    ok
                      ? 'Vibración háptica ejecutada ([140, 60, 140] ms).'
                      : 'Vibración ejecutada (en desktop sin motor háptico el navegador ignora la señal de forma segura).'
                  );
                }}
                className="fl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Vibrate size={14} aria-hidden="true" />
                <span>Probar Vibración</span>
              </button>

              <button
                type="button"
                aria-pressed={wakeLockActive}
                onClick={() => void handleToggleWakeLock()}
                className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  wakeLockActive
                    ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)] border-[var(--fl-carbs)]'
                    : 'bg-[var(--fl-surface)] text-[var(--fl-text-primary)] border-[var(--fl-border)]'
                }`}
              >
                {wakeLockActive ? <Lock size={14} aria-hidden="true" /> : <Unlock size={14} aria-hidden="true" />}
                <span>{wakeLockActive ? 'Pantalla Activa (ON)' : 'Activar Wake Lock'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleVoice}
                className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  listeningVoice
                    ? 'bg-[var(--fl-danger)]/20 text-[var(--fl-danger)] border-[var(--fl-danger)]'
                    : 'bg-[var(--fl-surface)] text-[var(--fl-text-primary)] border-[var(--fl-border)]'
                }`}
              >
                <Mic size={14} aria-hidden="true" />
                <span>{listeningVoice ? 'Escuchando...' : 'Probar Micrófono'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleSharePwa()}
                className="fl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 size={14} aria-hidden="true" />
                <span>Compartir FitLife+</span>
              </button>
            </div>
            {voiceTranscript && (
              <p className="text-xs text-[var(--fl-carbs)] m-0">
                Voz detectada: <strong>&ldquo;{voiceTranscript}&rdquo;</strong>
              </p>
            )}
          </div>
        </section>
      </div>

      <LiveCameraModal
        open={cameraModalMode !== null}
        mode={cameraModalMode ?? 'photo'}
        title={
          cameraModalMode === 'barcode'
            ? 'Escáner de Código de Barras (Cámara)'
            : 'Cámara en Vivo del Dispositivo'
        }
        onClose={() => setCameraModalMode(null)}
        onPhotoCaptured={(file) => {
          setLastCapturedInfo(`Foto capturada: ${file.name} (${Math.round(file.size / 1024)} KB)`);
          setLastPreviewUrl(URL.createObjectURL(file));
          setHardwareMessage('Imagen capturada directamente desde el sensor de cámara.');
        }}
        onBarcodeDetected={(code) => {
          setLastBarcode(code);
          setHardwareMessage(`Código de barras detectado: ${code}`);
        }}
      />
    </div>
  );
};
