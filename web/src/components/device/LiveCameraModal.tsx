import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, ScanBarcode, SwitchCamera, X } from 'lucide-react';
import { ModalDialog } from '../ui/ModalDialog';
import {
  captureVideoFrameToFile,
  detectBarcodeFromVideo,
  getDeviceHardwareCapabilities,
  normalizeScannedBarcode,
  startCameraStream,
  stopCameraStream,
  vibrateDevice,
} from '../../services/deviceHardwareService';

interface LiveCameraModalProps {
  open: boolean;
  mode: 'photo' | 'barcode';
  title: string;
  onClose: () => void;
  onPhotoCaptured?: (file: File) => void;
  onBarcodeDetected?: (barcode: string) => void;
}

export const LiveCameraModal: React.FC<LiveCameraModalProps> = ({
  open,
  mode,
  title,
  onClose,
  onPhotoCaptured,
  onBarcodeDetected,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [active, setActive] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [capturing, setCapturing] = useState(false);

  const caps = getDeviceHardwareCapabilities();

  useEffect(() => {
    if (!open) {
      stopCameraStream(streamRef.current);
      streamRef.current = null;
      setActive(false);
      setCameraError('');
      return;
    }

    let cancelled = false;
    const init = async () => {
      setCameraError('');
      stopCameraStream(streamRef.current);
      try {
        const stream = await startCameraStream(facingMode);
        if (cancelled) {
          stopCameraStream(stream);
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setActive(true);
      } catch (err) {
        if (!cancelled) {
          setActive(false);
          setCameraError(
            err instanceof Error
              ? err.message
              : 'No se pudo acceder a la cámara física del dispositivo.'
          );
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, [open, facingMode]);

  useEffect(() => {
    if (!open || mode !== 'barcode' || !active || !caps.barcodeDetector) {
      return;
    }

    let stopped = false;
    const timer = window.setInterval(async () => {
      if (stopped || !videoRef.current) return;
      const code = await detectBarcodeFromVideo(videoRef.current);
      if (code && !stopped) {
        stopped = true;
        vibrateDevice('scan');
        onBarcodeDetected?.(code);
        onClose();
      }
    }, 450);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [open, mode, active, caps.barcodeDetector, onBarcodeDetected, onClose]);

  const handleCapture = async () => {
    if (!videoRef.current) return;
    setCapturing(true);
    try {
      const file = await captureVideoFrameToFile(videoRef.current);
      if (file) {
        vibrateDevice('success');
        onPhotoCaptured?.(file);
        onClose();
      }
    } finally {
      setCapturing(false);
    }
  };

  const handleManualBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeScannedBarcode(manualBarcode) || manualBarcode.trim();
    if (clean.length >= 6) {
      vibrateDevice('scan');
      onBarcodeDetected?.(clean);
      setManualBarcode('');
      onClose();
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={title}
      subtitle={
        mode === 'barcode'
          ? 'Acceso directo al sensor óptico de cámara (MediaDevices + BarcodeDetector)'
          : 'Captura directa desde la cámara física hacia Escáner IA'
      }
    >
      <div className="space-y-4">
        <div className="relative rounded-2xl overflow-hidden bg-black border border-[var(--fl-border)] aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="w-full h-full object-cover"
          />
          {!active && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80 text-xs">
              <RefreshCw size={22} className="animate-spin" aria-hidden="true" />
              <span>Inicializando cámara física del dispositivo...</span>
            </div>
          )}
          {mode === 'barcode' && active && (
            <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-[var(--fl-carbs)] rounded-2xl flex items-end justify-center pb-2">
              <span className="text-[11px] font-bold bg-black/75 text-white px-3 py-1 rounded-full">
                {caps.barcodeDetector
                  ? 'Enfoca el código de barras (EAN-13 / UPC)'
                  : 'Detector óptico nativo no disponible en este navegador · usa captura manual'}
              </span>
            </div>
          )}
        </div>

        {cameraError && (
          <div className="p-3 rounded-xl bg-[var(--fl-warning)]/15 border border-[var(--fl-warning)]/40 text-xs text-[var(--fl-text-primary)]">
            {cameraError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="fl-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SwitchCamera size={15} aria-hidden="true" />
            <span>Cambiar cámara ({facingMode === 'environment' ? 'Trasera' : 'Frontal'})</span>
          </button>

          <div className="flex items-center gap-2">
            {mode === 'photo' && (
              <button
                type="button"
                disabled={!active || capturing}
                onClick={() => void handleCapture()}
                className="fl-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Camera size={15} aria-hidden="true" />
                <span>{capturing ? 'Capturando...' : 'Capturar Foto'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="fl-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>
        </div>

        {mode === 'barcode' && (
          <form
            onSubmit={handleManualBarcodeSubmit}
            className="pt-3 border-t border-[var(--fl-border)] flex flex-col sm:flex-row gap-2"
          >
            <label htmlFor="manual-barcode-input" className="visually-hidden">
              Código de barras manual
            </label>
            <input
              id="manual-barcode-input"
              type="text"
              inputMode="numeric"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="O ingresa código EAN-13 (ej. 7501055300075)"
              className="flex-1 px-3 py-2 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
            />
            <button
              type="submit"
              className="fl-btn-primary px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ScanBarcode size={14} aria-hidden="true" />
              <span>Buscar código</span>
            </button>
          </form>
        )}
      </div>
    </ModalDialog>
  );
};
