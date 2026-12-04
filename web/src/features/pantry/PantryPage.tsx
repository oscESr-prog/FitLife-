import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChefHat,
  Loader2,
  Mic,
  Package,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Video,
} from 'lucide-react';
import type { PantryStatus } from '../../api/database.types';
import { useAuthStore } from '../../stores/useAuthStore';
import { useShoppingDraftStore } from '../../stores/useShoppingDraftStore';
import { LiveCameraModal } from '../../components/device/LiveCameraModal';
import {
  startSpanishVoiceDictation,
  vibrateDevice,
} from '../../services/deviceHardwareService';
import { PANTRY_CATALOG } from '../recipes/pantryCatalog';
import {
  addPantryItem,
  deletePantryItem,
  fetchUserPantry,
  scanPantryOrReceiptImage,
  updatePantryItemStatus,
  type ScannedPantryCandidate,
} from './pantryService';

const STATUS_META: Record<PantryStatus, { label: string; colorVar: string }> = {
  available: { label: 'Disponible', colorVar: 'var(--fl-carbs)' },
  low: { label: 'Por terminarse', colorVar: 'var(--fl-warning)' },
  out: { label: 'Agotado', colorVar: 'var(--fl-danger)' },
};

const CATEGORIES = [
  'Proteínas',
  'Carbohidratos',
  'Verduras',
  'Frutas',
  'Lácteos',
  'Grasas Saludables',
  'General',
];

export const PantryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile)!;
  const isDemo = useAuthStore((s) => s.isDemo);
  const shoppingItems = useShoppingDraftStore((s) => s.items);

  const [statusFilter, setStatusFilter] = useState<'all' | PantryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newGrams, setNewGrams] = useState('250');
  const [newCategory, setNewCategory] = useState('Proteínas');
  const [feedback, setFeedback] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanMode, setScanMode] = useState<'fridge' | 'receipt'>('fridge');
  const [scanError, setScanError] = useState('');
  const [scanCandidates, setScanCandidates] = useState<ScannedPantryCandidate[]>([]);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const nameId = useId();
  const gramsId = useId();
  const catId = useId();
  const fileInputId = useId();

  useEffect(() => {
    document.title = 'Mi Despensa | FitLife+';
  }, []);

  const { data: pantryItems = [], isLoading } = useQuery({
    queryKey: ['user-pantry', profile.id, isDemo],
    queryFn: () => fetchUserPantry(profile.id, isDemo),
  });

  const filteredItems = useMemo(() => {
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    return pantryItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.brand || ''} ${item.category}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [pantryItems, statusFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      available: pantryItems.filter((i) => i.status === 'available').length,
      low: pantryItems.filter((i) => i.status === 'low').length,
      out: pantryItems.filter((i) => i.status === 'out').length,
    }),
    [pantryItems]
  );

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const grams = Math.max(10, parseInt(newGrams, 10) || 100);
    const { queuedOffline } = await addPantryItem(
      profile.id,
      {
        name: newName.trim(),
        quantity_g: grams,
        unit_label: `${grams} g`,
        category: newCategory,
        status: 'available',
        source: 'manual',
      },
      isDemo
    );
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setNewName('');
    setFeedback(
      queuedOffline
        ? `"${newName.trim()}" guardado localmente (se sincronizará al reconectar).`
        : `"${newName.trim()}" añadido a Mi Despensa.`
    );
  };

  const handleQuickAddCatalog = async (item: (typeof PANTRY_CATALOG)[number]) => {
    await addPantryItem(
      profile.id,
      {
        name: item.name,
        quantity_g: item.defaultPortionG * 2,
        unit_label: `${item.defaultPortionG * 2} g`,
        category: item.category,
        status: 'available',
        source: 'manual',
        nutrition_per_100g: {
          calories: item.calories100g,
          protein: item.protein100g,
          carbs: item.carbs100g,
          sugars: item.sugars100g,
          fat: item.fat100g,
          satFat: item.satFat100g,
          fiber: item.fiber100g,
          sodiumMg: item.sodiumMg100g,
        },
      },
      isDemo
    );
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setFeedback(`"${item.name}" añadido a Mi Despensa.`);
  };

  const handleImportFromShopping = async () => {
    if (shoppingItems.length === 0) {
      setFeedback('Tu carrito de Compras MX está vacío.');
      return;
    }
    const target = shoppingItems.some((i) => i.checked)
      ? shoppingItems.filter((i) => i.checked)
      : shoppingItems;

    for (const item of target) {
      await addPantryItem(
        profile.id,
        {
          name: item.name,
          brand: item.brand,
          quantity_g: item.packageWeightG * item.units,
          unit_label: `${item.units} × ${item.packageLabel}`,
          category: item.category || 'General',
          status: 'available',
          source: 'shopping_list',
          nutrition_per_100g: {
            calories: item.calories100g,
            protein: item.protein100g,
            carbs: item.carbs100g,
            sugars: item.sugars100g,
            fat: item.fat100g,
            satFat: item.satFat100g,
            fiber: item.fiber100g,
            sodiumMg: item.sodiumMg100g,
          },
        },
        isDemo
      );
    }
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setFeedback(`Se importaron ${target.length} alimentos desde tu Lista de Compras a Mi Despensa.`);
  };

  const handleStatusChange = async (id: string, status: PantryStatus) => {
    await updatePantryItemStatus(profile.id, id, status, isDemo);
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
  };

  const handleDelete = async (id: string) => {
    await deletePantryItem(profile.id, id, isDemo);
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
  };

  const processImageFile = async (file: File) => {
    setScanError('');
    setScanCandidates([]);
    setScanPreviewUrl(URL.createObjectURL(file));
    setScanning(true);
    try {
      const res = await scanPantryOrReceiptImage(file, scanMode);
      if (!res.ok) {
        setScanError(res.errorMessage || 'No se pudo procesar la imagen.');
      } else {
        vibrateDevice('success');
        setScanCandidates(res.items);
      }
    } finally {
      setScanning(false);
    }
  };

  const handleImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processImageFile(file);
  };

  const handleToggleVoice = () => {
    if (listeningVoice) {
      stopVoiceRef.current?.();
      setListeningVoice(false);
      return;
    }
    setListeningVoice(true);
    stopVoiceRef.current = startSpanishVoiceDictation({
      onResult: (transcript) => {
        setNewName(transcript);
        setFeedback(`Dictado por voz: "${transcript}". Pulsa Guardar para añadirlo.`);
      },
      onError: (msg) => setFeedback(msg),
      onEnd: () => setListeningVoice(false),
    });
  };

  const handleConfirmScannedItems = async () => {
    for (const cand of scanCandidates) {
      await addPantryItem(
        profile.id,
        {
          name: cand.name,
          brand: cand.brand || null,
          quantity_g: cand.quantity_g,
          unit_label: cand.unit_label,
          category: cand.category,
          status: 'available',
          source: 'ai_scan',
          nutrition_per_100g: {
            calories: cand.calories_100g,
            protein: cand.protein_100g,
            carbs: cand.carbs_100g,
            fat: cand.fat_100g,
          },
        },
        isDemo
      );
    }
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setFeedback(`Se agregaron ${scanCandidates.length} alimentos escaneados por IA a Mi Despensa.`);
    setScanCandidates([]);
    setScanPreviewUrl(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">Mi Despensa</h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Tu inventario real de alimentos disponibles en casa. <strong>Chef IA</strong> lee
            directamente esta despensa para proponerte recetas sanas sin ingredientes inventados.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleImportFromShopping()}
            className="fl-btn-secondary px-3.5 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart size={14} aria-hidden="true" />
            <span>Importar de Compras MX ({shoppingItems.length})</span>
          </button>
          <Link
            to="/app/recetas"
            className="fl-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 no-underline"
          >
            <ChefHat size={15} aria-hidden="true" />
            <span>Cocinar con Mi Despensa</span>
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--fl-carbs)]/15 border border-[var(--fl-carbs)]/40 text-xs font-bold text-[var(--fl-carbs)]"
        >
          {feedback}
        </div>
      )}

      {/* KPIs de estado */}
      <div className="grid grid-cols-3 gap-3">
        <div className="fl-card p-4">
          <span className="text-xs text-[var(--fl-text-muted)] block">Disponibles</span>
          <strong className="text-2xl font-black text-[var(--fl-carbs)] tabular-nums">
            {counts.available}
          </strong>
        </div>
        <div className="fl-card p-4">
          <span className="text-xs text-[var(--fl-text-muted)] block">Por terminarse</span>
          <strong className="text-2xl font-black text-[var(--fl-warning)] tabular-nums">
            {counts.low}
          </strong>
        </div>
        <div className="fl-card p-4">
          <span className="text-xs text-[var(--fl-text-muted)] block">Agotados</span>
          <strong className="text-2xl font-black text-[var(--fl-danger)] tabular-nums">
            {counts.out}
          </strong>
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Escáner IA + Agregar Manual + Catálogo Rápido */}
        <div className="xl:col-span-5 space-y-5">
          {/* Escáner IA Multimodal (Foto de Refri o Ticket de Súper) */}
          <section aria-labelledby="scanner-heading" className="fl-card p-5 space-y-4">
            <div>
              <h2 id="scanner-heading" className="text-base font-extrabold m-0 flex items-center gap-2">
                <Camera size={18} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                Escáner IA de Refri o Ticket del Súper
              </h2>
              <p className="text-xs text-[var(--fl-text-secondary)] mt-1 mb-0">
                Sube una foto de tu refrigerador, alacena o ticket (Walmart, H-E-B, Costco, Sam&apos;s,
                etc.) y Gemini Vision detectará los alimentos automáticamente.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={scanMode === 'fridge'}
                onClick={() => setScanMode('fridge')}
                className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  scanMode === 'fridge'
                    ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                    : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                }`}
              >
                <Camera size={14} aria-hidden="true" />
                <span>Foto de Refri</span>
              </button>
              <button
                type="button"
                aria-pressed={scanMode === 'receipt'}
                onClick={() => setScanMode('receipt')}
                className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  scanMode === 'receipt'
                    ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                    : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                }`}
              >
                <Receipt size={14} aria-hidden="true" />
                <span>Ticket de Súper</span>
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={scanning}
                onClick={() => setShowLiveCamera(true)}
                className="fl-btn-primary py-3 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Video size={15} aria-hidden="true" />
                <span>Cámara en vivo</span>
              </button>
              <label
                htmlFor={fileInputId}
                className="fl-btn-secondary py-3 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {scanning ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    <span>Analizando...</span>
                  </>
                ) : (
                  <>
                    <Camera size={15} aria-hidden="true" />
                    <span>
                      {scanMode === 'receipt' ? 'Subir foto ticket' : 'Subir foto'}
                    </span>
                  </>
                )}
              </label>
              <input
                id={fileInputId}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handleImageSelected(e)}
                className="visually-hidden"
              />
            </div>

            {scanPreviewUrl && (
              <img
                src={scanPreviewUrl}
                alt="Vista previa escaneada"
                className="w-full max-h-40 object-cover rounded-xl border border-[var(--fl-border)]"
              />
            )}

            {scanError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-[var(--fl-warning)]/40 bg-[var(--fl-warning)]/10 text-xs text-[var(--fl-text-primary)] flex items-start gap-2"
              >
                <AlertCircle size={15} className="text-[var(--fl-warning)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{scanError}</span>
              </div>
            )}

            {scanCandidates.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--fl-border)]">
                <p className="text-xs font-bold m-0">
                  Detectados ({scanCandidates.length} alimentos):
                </p>
                <ul className="list-none m-0 p-0 space-y-1.5 text-xs">
                  {scanCandidates.map((c, idx) => (
                    <li
                      key={idx}
                      className="p-2 rounded-lg bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex justify-between gap-2"
                    >
                      <span>
                        <strong>{c.name}</strong> ({c.unit_label})
                      </span>
                      {c.estimated_price_mxn ? (
                        <span className="font-bold text-[var(--fl-carbs)]">
                          ${c.estimated_price_mxn.toFixed(2)}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => void handleConfirmScannedItems()}
                  className="fl-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Guardar todos en Mi Despensa</span>
                </button>
              </div>
            )}
          </section>

          {/* Captura manual rápida */}
          <section aria-labelledby="manual-pantry-heading" className="fl-card p-5 space-y-4">
            <h2 id="manual-pantry-heading" className="text-base font-extrabold m-0">
              Agregar alimento manualmente
            </h2>
            <form onSubmit={(e) => void handleManualAdd(e)} className="space-y-3">
              <div>
                <label htmlFor={nameId} className="block text-xs font-semibold mb-1">
                  Nombre del alimento *
                </label>
                <div className="flex gap-2">
                  <input
                    id={nameId}
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej: Cacahuates naturales, Pechuga de pollo..."
                    className="flex-1 px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm"
                  />
                  <button
                    type="button"
                    aria-label="Dictar alimento por micrófono"
                    onClick={handleToggleVoice}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center cursor-pointer ${
                      listeningVoice
                        ? 'bg-[var(--fl-danger)]/20 text-[var(--fl-danger)] border-[var(--fl-danger)]'
                        : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-primary)] border-[var(--fl-border)]'
                    }`}
                  >
                    <Mic size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={gramsId} className="block text-xs font-semibold mb-1">
                    Cantidad aprox. (g/ml)
                  </label>
                  <input
                    id={gramsId}
                    type="number"
                    min="10"
                    max="20000"
                    value={newGrams}
                    onChange={(e) => setNewGrams(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor={catId} className="block text-xs font-semibold mb-1">
                    Categoría
                  </label>
                  <select
                    id={catId}
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="fl-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Guardar en Mi Despensa</span>
              </button>
            </form>

            {/* Atajos rápidos desde verified_foods */}
            <div className="pt-3 border-t border-[var(--fl-border)] space-y-2">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fl-text-muted)]">
                Añadir básicos en 1 clic (verified_foods)
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                {PANTRY_CATALOG.slice(0, 14).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleQuickAddCatalog(item)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] hover:bg-[var(--fl-surface-secondary)] text-xs font-semibold text-[var(--fl-text-primary)] cursor-pointer"
                  >
                    + {item.name}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Columna derecha: Inventario real del usuario */}
        <section aria-labelledby="inventory-heading" className="xl:col-span-7 fl-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 id="inventory-heading" className="text-lg font-extrabold m-0">
              Alimentos en tu casa ({filteredItems.length})
            </h2>

            <search className="w-full sm:w-60">
              <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
                <label htmlFor="pantry-search" className="visually-hidden">
                  Buscar en Mi Despensa
                </label>
                <Search
                  size={15}
                  aria-hidden="true"
                  className="absolute start-3 text-[var(--fl-text-muted)] pointer-events-none"
                />
                <input
                  id="pantry-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar tu despensa..."
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-xs"
                />
              </form>
            </search>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por disponibilidad">
            {(
              [
                { id: 'all', label: `Todos (${pantryItems.length})` },
                { id: 'available', label: `Disponibles (${counts.available})` },
                { id: 'low', label: `Por terminarse (${counts.low})` },
                { id: 'out', label: `Agotados (${counts.out})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={statusFilter === f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                    : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-[var(--fl-text-secondary)] animate-pulse">
              Cargando tu despensa...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border border-dashed border-[var(--fl-border)] space-y-3">
              <Package size={36} className="mx-auto text-[var(--fl-text-muted)]" aria-hidden="true" />
              <h3 className="text-base font-bold m-0">Tu despensa está vacía</h3>
              <p className="text-xs text-[var(--fl-text-secondary)] max-w-md mx-auto m-0">
                No precargamos alimentos inventados. Agrega los productos reales que tienes en casa
                con el formulario, el escáner de foto/ticket o importándolos desde{' '}
                <strong>Compras MX</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                const st = STATUS_META[item.status];
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--fl-text-primary)]">
                          {item.name}
                        </span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[var(--fl-surface)] border border-[var(--fl-border)]"
                          style={{ color: st.colorVar }}
                        >
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                        {item.category} · {item.unit_label}
                        {item.brand ? ` · ${item.brand}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {(['available', 'low', 'out'] as PantryStatus[]).map((targetStatus) => (
                        <button
                          key={targetStatus}
                          type="button"
                          aria-pressed={item.status === targetStatus}
                          onClick={() => void handleStatusChange(item.id, targetStatus)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            item.status === targetStatus
                              ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                              : 'bg-[var(--fl-surface)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                          }`}
                        >
                          {STATUS_META[targetStatus].label}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label={`Eliminar ${item.name}`}
                        onClick={() => void handleDelete(item.id)}
                        className="p-2 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-[var(--fl-text-muted)] hover:text-[var(--fl-danger)] cursor-pointer"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <LiveCameraModal
        open={showLiveCamera}
        mode="photo"
        title={
          scanMode === 'receipt'
            ? 'Cámara en Vivo · Foto de Ticket de Súper'
            : 'Cámara en Vivo · Escáner de Refri / Despensa'
        }
        onClose={() => setShowLiveCamera(false)}
        onPhotoCaptured={(file) => void processImageFile(file)}
      />
    </div>
  );
};
