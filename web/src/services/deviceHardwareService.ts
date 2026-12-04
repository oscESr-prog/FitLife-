export interface DeviceHardwareCapabilities {
  camera: boolean;
  barcodeDetector: boolean;
  geolocation: boolean;
  vibration: boolean;
  wakeLock: boolean;
  speechRecognition: boolean;
  webShare: boolean;
}

export interface GpsFixResult {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  nearestCity: string;
  distanceKm: number;
  timestampIso: string;
}

export type HapticPatternName = 'tap' | 'scan' | 'success' | 'alert';

const HAPTIC_PATTERNS: Record<HapticPatternName, number[]> = {
  tap: [20],
  scan: [60, 40, 100],
  success: [45, 35, 80],
  alert: [140, 60, 140],
};

export const MEXICO_CITY_COORDS: { city: string; lat: number; lng: number }[] = [
  { city: 'Ciudad de México', lat: 19.4326, lng: -99.1332 },
  { city: 'Monterrey', lat: 25.6866, lng: -100.3161 },
  { city: 'Guadalajara', lat: 20.6597, lng: -103.3496 },
  { city: 'Puebla', lat: 19.0414, lng: -98.2063 },
  { city: 'Querétaro', lat: 20.5888, lng: -100.3899 },
  { city: 'Tijuana', lat: 32.5149, lng: -117.0382 },
  { city: 'Mérida', lat: 20.9674, lng: -89.5926 },
  { city: 'León', lat: 21.125, lng: -101.686 },
];

type BarcodeDetectorInstance = {
  detect: (source: CanvasImageSource) => Promise<{ rawValue?: string }[]>;
};

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

type SpeechRecognitionResultEvent = {
  results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof globalThis === 'undefined') return null;
  const g = globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor };
  return g.BarcodeDetector || null;
}

export function getDeviceHardwareCapabilities(): DeviceHardwareCapabilities {
  const hasNav = typeof navigator !== 'undefined';
  return {
    camera: hasNav && Boolean(navigator.mediaDevices?.getUserMedia),
    barcodeDetector: Boolean(getBarcodeDetectorCtor()),
    geolocation: hasNav && 'geolocation' in navigator,
    vibration: hasNav && typeof navigator.vibrate === 'function',
    wakeLock: hasNav && 'wakeLock' in navigator,
    speechRecognition: Boolean(getSpeechCtor()),
    webShare: hasNav && typeof navigator.share === 'function',
  };
}

export function vibrateDevice(pattern: HapticPatternName): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return navigator.vibrate(HAPTIC_PATTERNS[pattern]);
  } catch {
    return false;
  }
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

export function resolveNearestMexicoCity(
  latitude: number,
  longitude: number
): { city: string; distanceKm: number } {
  let best = MEXICO_CITY_COORDS[0];
  let bestDist = Infinity;

  for (const item of MEXICO_CITY_COORDS) {
    const d = haversineDistanceKm(latitude, longitude, item.lat, item.lng);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }

  return {
    city: best.city,
    distanceKm: Math.round(bestDist * 10) / 10,
  };
}

export async function getCurrentGpsLocation(timeoutMs = 10_000): Promise<GpsFixResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('Tu navegador o dispositivo no soporta Geolocalización GPS.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: timeoutMs,
      maximumAge: 60_000,
    });
  });

  const { latitude, longitude, accuracy } = position.coords;
  const nearest = resolveNearestMexicoCity(latitude, longitude);
  return {
    latitude: Math.round(latitude * 100_000) / 100_000,
    longitude: Math.round(longitude * 100_000) / 100_000,
    accuracyMeters: Math.round(accuracy),
    nearestCity: nearest.city,
    distanceKm: nearest.distanceKm,
    timestampIso: new Date(position.timestamp || Date.now()).toISOString(),
  };
}

export function buildNearbyStoreMapsUrl(
  storeName: string,
  latitude?: number,
  longitude?: number
): string {
  const q = encodeURIComponent(storeName === 'Todas las tiendas' ? 'supermercado' : storeName);
  if (latitude !== undefined && longitude !== undefined) {
    return `https://www.google.com/maps/search/${q}/@${latitude},${longitude},14z`;
  }
  return `https://www.google.com/maps/search/${q}+Mexico`;
}

export async function startCameraStream(
  facingMode: 'environment' | 'user' = 'environment'
): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('La API de Cámara (getUserMedia) no está disponible en este navegador.');
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
  } catch {
    return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
}

export function stopCameraStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export async function captureVideoFrameToFile(
  videoEl: HTMLVideoElement,
  filename = `fitlife-captura-${Date.now()}.jpg`
): Promise<File | null> {
  const width = videoEl.videoWidth;
  const height = videoEl.videoHeight;
  if (!width || !height) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(videoEl, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
  );
  if (!blob) return null;
  return new File([blob], filename, { type: 'image/jpeg' });
}

export function normalizeScannedBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 8 || digits.length === 12 || digits.length === 13 || digits.length === 14) {
    return digits;
  }
  return null;
}

export async function detectBarcodeFromVideo(
  videoEl: HTMLVideoElement
): Promise<string | null> {
  const Ctor = getBarcodeDetectorCtor();
  if (!Ctor || videoEl.readyState < 2) return null;
  try {
    const detector = new Ctor({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'],
    });
    const results = await detector.detect(videoEl);
    for (const r of results) {
      const normalized = normalizeScannedBarcode(r.rawValue || '');
      if (normalized) return normalized;
    }
    return null;
  } catch {
    return null;
  }
}

export async function requestScreenWakeLock(): Promise<WakeLockSentinel | null> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return null;
  }
  try {
    return await navigator.wakeLock.request('screen');
  } catch {
    return null;
  }
}

export function startSpanishVoiceDictation(callbacks: {
  onResult: (transcript: string) => void;
  onError?: (reason: string) => void;
  onEnd?: () => void;
}): () => void {
  const Ctor = getSpeechCtor();
  if (!Ctor) {
    callbacks.onError?.('El micrófono / reconocimiento de voz no es compatible en este navegador.');
    callbacks.onEnd?.();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = 'es-MX';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const text = event.results?.[0]?.[0]?.transcript?.trim() || '';
    if (text) {
      vibrateDevice('tap');
      callbacks.onResult(text);
    }
  };
  recognition.onerror = (ev) => {
    callbacks.onError?.(ev.error || 'No se pudo capturar audio del micrófono.');
  };
  recognition.onend = () => {
    callbacks.onEnd?.();
  };

  recognition.start();
  return () => {
    try {
      recognition.stop();
    } catch {
      // already stopped
    }
  };
}

export async function shareOrCopyText(input: {
  title: string;
  text: string;
  url?: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: input.title,
        text: input.text,
        url: input.url,
      });
      vibrateDevice('success');
      return 'shared';
    } catch {
      // Fall through to clipboard if cancelled/unsupported
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(`${input.title}\n${input.text}${input.url ? `\n${input.url}` : ''}`);
      vibrateDevice('tap');
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}
