import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  CheckCircle2,
  ChefHat,
  Compass,
  ExternalLink,
  FolderOpen,
  Info,
  Loader2,
  Lock,
  MapPin,
  Minus,
  PackagePlus,
  Plus,
  Save,
  ScanBarcode,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { StoreChainId } from '../../api/database.types';
import { useAuthStore } from '../../stores/useAuthStore';
import { useShoppingDraftStore } from '../../stores/useShoppingDraftStore';
import { LiveCameraModal } from '../../components/device/LiveCameraModal';
import {
  buildNearbyStoreMapsUrl,
  getCurrentGpsLocation,
  requestScreenWakeLock,
  shareOrCopyText,
  vibrateDevice,
  type GpsFixResult,
} from '../../services/deviceHardwareService';
import {
  calculateCartCoverage,
  calculateNom051Seals,
} from '../../utils/nom051Calculator';
import {
  fetchSavedShoppingLists,
  MEXICO_CITIES,
  MEXICO_STORES,
  saveShoppingList,
  searchMexicoProducts,
  STORE_MAP,
  type LiveMxProduct,
  type MxSearchResponse,
} from './mxProductSearchService';
import { addPantryItem } from '../pantry/pantryService';
import {
  optimizeShoppingCartWithAi,
  type CartOptimizationResult,
} from '../analytics/aiCoachService';
import { NutritionFactsLabel } from '../../components/nutrition/NutritionFactsLabel';
import { ModalDialog } from '../../components/ui/ModalDialog';

const QUICK_SEARCH_TERMS = [
  'Cacahuates',
  'Pechuga de pollo',
  'Yogurt griego',
  'Atún en agua',
  'Avena',
  'Queso panela',
  'Leche deslactosada',
];

export const ShoppingSimulatorPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const profile = useAuthStore((s) => s.profile)!;
  const isDemo = useAuthStore((s) => s.isDemo);

  const items = useShoppingDraftStore((s) => s.items);
  const listName = useShoppingDraftStore((s) => s.listName);
  const setListName = useShoppingDraftStore((s) => s.setListName);
  const addOrIncrement = useShoppingDraftStore((s) => s.addOrIncrement);
  const setUnits = useShoppingDraftStore((s) => s.setUnits);
  const toggleChecked = useShoppingDraftStore((s) => s.toggleChecked);
  const removeItem = useShoppingDraftStore((s) => s.removeItem);
  const clearCart = useShoppingDraftStore((s) => s.clearCart);
  const replaceItems = useShoppingDraftStore((s) => s.replaceItems);

  const [selectedStore, setSelectedStore] = useState<'all' | StoreChainId>('all');
  const [city, setCity] = useState<string>('Ciudad de México');
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [submittedQuery, setSubmittedQuery] = useState(searchParams.get('q') || '');
  const [searching, setSearching] = useState(false);
  const [searchResponse, setSearchResponse] = useState<MxSearchResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'search' | 'saved'>('search');
  const [inspectedProduct, setInspectedProduct] = useState<LiveMxProduct | null>(null);
  const [customPrices, setCustomPrices] = useState<Record<string, string>>({});
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualStore, setManualStore] = useState<StoreChainId>('walmart');
  const [manualWeight, setManualWeight] = useState('500');
  const [manualPrice, setManualPrice] = useState('');
  const [manualKcal, setManualKcal] = useState('150');
  const [manualProt, setManualProt] = useState('10');
  const [manualCarbs, setManualCarbs] = useState('15');
  const [manualFat, setManualFat] = useState('5');
  const [statusMessage, setStatusMessage] = useState('');
  const [savingList, setSavingList] = useState(false);
  const [aiOptimization, setAiOptimization] = useState<CartOptimizationResult | null>(null);
  const [optimizingAi, setOptimizingAi] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsFix, setGpsFix] = useState<GpsFixResult | null>(null);
  const [aisleWakeLock, setAisleWakeLock] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
      }
    };
  }, []);

  const searchFieldId = useId();
  const cityFieldId = useId();

  useEffect(() => {
    document.title = 'Compras MX y Etiquetas NOM-051 | FitLife+';
  }, []);

  const executeSearch = async (term: string, store: 'all' | StoreChainId = selectedStore, selectedCity = city) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setSubmittedQuery(clean);
    setSearchInput(clean);
    setSearching(true);
    setStatusMessage('');
    try {
      const res = await searchMexicoProducts({
        query: clean,
        storeChain: store,
        city: selectedCity,
      });
      setSearchResponse(res);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q.trim().length >= 2) {
      setSearchParams({}, { replace: true });
      void executeSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: savedLists = [] } = useQuery({
    queryKey: ['saved-shopping-lists', profile.id, isDemo],
    queryFn: () => fetchSavedShoppingLists(profile.id, isDemo),
  });

  const cartSummary = useMemo(
    () => calculateCartCoverage(items, profile.calorie_goal, profile.protein_goal),
    [items, profile.calorie_goal, profile.protein_goal]
  );

  const handleAddLiveProduct = (p: LiveMxProduct) => {
    const overrideStr = customPrices[p.id];
    const parsedOverride = overrideStr ? parseFloat(overrideStr) : NaN;
    const effectivePrice = Number.isFinite(parsedOverride) && parsedOverride >= 0
      ? parsedOverride
      : p.priceMxn ?? 0;

    addOrIncrement({
      productId: p.id,
      name: p.name,
      storeChain: p.storeChain,
      brand: p.brand,
      category: p.category,
      packageLabel: p.packageLabel,
      packageWeightG: p.packageWeightG,
      isLiquid: p.isLiquid,
      estimatedPriceMxn: effectivePrice,
      calories100g: p.calories100g,
      protein100g: p.protein100g,
      carbs100g: p.carbs100g,
      sugars100g: p.sugars100g,
      fat100g: p.fat100g,
      satFat100g: p.satFat100g,
      fiber100g: p.fiber100g,
      sodiumMg100g: p.sodiumMg100g,
    });
    vibrateDevice('tap');
    setStatusMessage(`"${p.name}" agregado a tu lista de compras.`);
  };

  const handleUseGps = async () => {
    setGpsLoading(true);
    setStatusMessage('');
    try {
      const fix = await getCurrentGpsLocation();
      setGpsFix(fix);
      setCity(fix.nearestCity);
      vibrateDevice('success');
      setStatusMessage(
        `GPS detectado (${fix.latitude}, ${fix.longitude} · ±${fix.accuracyMeters} m). Ciudad ajustada a ${fix.nearestCity}.`
      );
      if (submittedQuery) {
        void executeSearch(submittedQuery, selectedStore, fix.nearestCity);
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo obtener la ubicación GPS del dispositivo.'
      );
    } finally {
      setGpsLoading(false);
    }
  };

  const handleToggleAisleWakeLock = async () => {
    if (aisleWakeLock && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setAisleWakeLock(false);
      return;
    }
    const sentinel = await requestScreenWakeLock();
    if (sentinel) {
      wakeLockRef.current = sentinel;
      setAisleWakeLock(true);
      vibrateDevice('tap');
      sentinel.addEventListener('release', () => setAisleWakeLock(false));
    } else {
      setStatusMessage('Screen Wake Lock no disponible en este navegador.');
    }
  };

  const handleShareList = async () => {
    const summaryLines = items
      .slice(0, 12)
      .map((i) => `• ${i.name} (${i.units} × ${i.packageLabel})`)
      .join('\n');
    const res = await shareOrCopyText({
      title: listName || 'Lista FitLife+ MX',
      text: `${summaryLines}\nTotal estimado: $${cartSummary.totalPriceMxn.toFixed(2)} MXN`,
      url: window.location.href,
    });
    setStatusMessage(
      res === 'shared'
        ? 'Lista compartida mediante el selector nativo del dispositivo.'
        : res === 'copied'
          ? 'Lista copiada al portapapeles.'
          : 'No se pudo compartir la lista.'
    );
  };

  const handleAddManualProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    const weight = Math.max(10, parseFloat(manualWeight) || 500);
    const price = Math.max(0, parseFloat(manualPrice) || 0);
    addOrIncrement({
      productId: `manual-${Date.now()}`,
      name: manualName.trim(),
      storeChain: manualStore,
      brand: 'Tienda / Mercado local',
      category: 'Manual',
      packageLabel: `${weight} g`,
      packageWeightG: weight,
      isLiquid: false,
      estimatedPriceMxn: price,
      calories100g: Math.max(0, parseFloat(manualKcal) || 0),
      protein100g: Math.max(0, parseFloat(manualProt) || 0),
      carbs100g: Math.max(0, parseFloat(manualCarbs) || 0),
      sugars100g: 0,
      fat100g: Math.max(0, parseFloat(manualFat) || 0),
      satFat100g: 0,
      fiber100g: 0,
      sodiumMg100g: 0,
    });
    setManualName('');
    setManualPrice('');
    setShowManualModal(false);
    setStatusMessage('Producto manual añadido a tu lista.');
  };

  const handleSaveList = async () => {
    if (items.length === 0) return;
    setSavingList(true);
    setStatusMessage('');
    try {
      const { queuedOffline } = await saveShoppingList(
        profile.id,
        listName.trim() || 'Mi Lista FitLife+',
        items,
        cartSummary.totalPriceMxn,
        isDemo
      );
      await queryClient.invalidateQueries({ queryKey: ['saved-shopping-lists'] });
      setStatusMessage(
        queuedOffline
          ? 'Lista guardada localmente (se sincronizará automáticamente al reconectar).'
          : 'Lista de compras guardada en FitLife+.'
      );
    } finally {
      setSavingList(false);
    }
  };

  const handleSendCheckedToPantry = async () => {
    const selected = items.some((i) => i.checked)
      ? items.filter((i) => i.checked)
      : items;
    if (selected.length === 0) return;

    for (const it of selected) {
      await addPantryItem(
        profile.id,
        {
          name: it.name,
          brand: it.brand,
          quantity_g: it.packageWeightG * it.units,
          unit_label: `${it.units} × ${it.packageLabel}`,
          category: it.category || 'Compras MX',
          status: 'available',
          source: 'shopping_list',
          nutrition_per_100g: {
            calories: it.calories100g,
            protein: it.protein100g,
            carbs: it.carbs100g,
            sugars: it.sugars100g,
            fat: it.fat100g,
            satFat: it.satFat100g,
            fiber: it.fiber100g,
            sodiumMg: it.sodiumMg100g,
          },
        },
        isDemo
      );
    }
    await queryClient.invalidateQueries({ queryKey: ['user-pantry'] });
    setStatusMessage(
      `${selected.length} producto${selected.length > 1 ? 's' : ''} enviado${selected.length > 1 ? 's' : ''} a Mi Despensa.`
    );
  };

  const handleOptimizeCart = async () => {
    if (items.length === 0) return;
    setOptimizingAi(true);
    try {
      const payload = items.map((i) => ({
        name: i.name,
        storeName: STORE_MAP[i.storeChain].name,
        priceMxn: i.estimatedPriceMxn,
        packageWeightG: i.packageWeightG,
        units: i.units,
        protein100g: i.protein100g,
        calories100g: i.calories100g,
        sealsCount: calculateNom051Seals({
          calories: i.calories100g,
          protein: i.protein100g,
          carbs: i.carbs100g,
          sugars: i.sugars100g,
          fat: i.fat100g,
          satFat: i.satFat100g,
          fiber: i.fiber100g,
          sodiumMg: i.sodiumMg100g,
          isLiquid: i.isLiquid,
        }).length,
      }));
      const res = await optimizeShoppingCartWithAi(payload, profile, isDemo);
      setAiOptimization(res);
    } finally {
      setOptimizingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight m-0">
            Compras MX en Tiempo Real
          </h1>
          <p className="text-sm text-[var(--fl-text-secondary)] mt-1 mb-0">
            Busca <strong>cualquier producto</strong> (cacahuates, atún, pollo, marcas específicas) en
            las <strong>8 cadenas de México</strong> con etiqueta <strong>NOM-051 real</strong> — sin
            listas cerradas ni precios inventados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] p-1 gap-1">
            <button
              type="button"
              aria-pressed={activeTab === 'search'}
              onClick={() => setActiveTab('search')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
                  : 'text-[var(--fl-text-secondary)]'
              }`}
            >
              Buscador MX
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'saved'}
              onClick={() => setActiveTab('saved')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === 'saved'
                  ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)]'
                  : 'text-[var(--fl-text-secondary)]'
              }`}
            >
              Mis Listas ({savedLists.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            className="fl-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Producto manual</span>
          </button>
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Buscador abierto MX + resultados */}
        <div className="xl:col-span-8 space-y-5">
          {activeTab === 'search' && (
            <>
              <div className="fl-card p-5 space-y-4">
                <search>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void executeSearch(searchInput);
                    }}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <div className="relative flex-1 flex items-center">
                      <label htmlFor={searchFieldId} className="visually-hidden">
                        Buscar cualquier alimento en tiendas de México
                      </label>
                      <Search
                        size={17}
                        aria-hidden="true"
                        className="absolute start-3.5 text-[var(--fl-text-muted)] pointer-events-none"
                      />
                      <input
                        id={searchFieldId}
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Busca cualquier alimento: cacahuates, pechuga de pollo, leche Lala, avena..."
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        className="w-full ps-10 pe-4 py-3 min-h-12 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-sm"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <label htmlFor={cityFieldId} className="visually-hidden">
                        Ciudad en México
                      </label>
                      <div className="relative flex items-center">
                        <MapPin
                          size={14}
                          aria-hidden="true"
                          className="absolute start-2.5 text-[var(--fl-text-muted)] pointer-events-none"
                        />
                        <select
                          id={cityFieldId}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="ps-8 pe-3 py-3 min-h-12 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-xs font-semibold"
                        >
                          {MEXICO_CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleUseGps()}
                        disabled={gpsLoading}
                        title="Detectar ciudad mediante GPS del dispositivo"
                        className="fl-btn-secondary px-3 py-3 min-h-12 text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Compass size={15} className={gpsLoading ? 'animate-spin' : ''} aria-hidden="true" />
                        <span className="hidden sm:inline">{gpsLoading ? 'GPS...' : 'Mi GPS'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowBarcodeModal(true)}
                        title="Escanear código de barras con la cámara"
                        className="fl-btn-secondary px-3 py-3 min-h-12 text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ScanBarcode size={15} aria-hidden="true" />
                        <span className="hidden sm:inline">Código</span>
                      </button>

                      <button
                        type="submit"
                        disabled={searching || searchInput.trim().length < 2}
                        className="fl-btn-primary px-5 py-3 min-h-12 text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {searching ? (
                          <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Search size={16} aria-hidden="true" />
                        )}
                        <span>Buscar</span>
                      </button>
                    </div>
                  </form>
                </search>

                {gpsFix && (
                  <div className="p-2.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--fl-text-secondary)]">
                      GPS activo: <strong>{gpsFix.latitude}, {gpsFix.longitude}</strong> (±{gpsFix.accuracyMeters} m · {gpsFix.nearestCity})
                    </span>
                    <a
                      href={buildNearbyStoreMapsUrl(
                        selectedStore === 'all' ? 'supermercado' : STORE_MAP[selectedStore].name,
                        gpsFix.latitude,
                        gpsFix.longitude
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[var(--fl-carbs)] no-underline hover:underline inline-flex items-center gap-1"
                    >
                      <span>Tiendas cercanas en mapa</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                )}

                {/* Filtro de las 8 cadenas de México */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--fl-text-secondary)]">
                      Filtrar por tienda en México:
                    </span>
                    {selectedStore !== 'all' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStore('all');
                          if (submittedQuery) void executeSearch(submittedQuery, 'all');
                        }}
                        className="text-[var(--fl-fat)] font-semibold bg-transparent border-0 cursor-pointer hover:underline"
                      >
                        Ver las 8 tiendas
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MEXICO_STORES.map((store) => {
                      const active = selectedStore === store.id;
                      return (
                        <button
                          key={store.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const next = active ? 'all' : store.id;
                            setSelectedStore(next);
                            if (submittedQuery) void executeSearch(submittedQuery, next);
                          }}
                          className={`p-2 rounded-xl border text-start transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--fl-accent)] text-[var(--fl-text-inverse)] border-[var(--fl-accent)]'
                              : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-primary)] border-[var(--fl-border)] hover:border-[var(--fl-text-muted)]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-extrabold">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: store.accentColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{store.name}</span>
                          </div>
                          <div
                            className={`text-[10px] truncate ${
                              active ? 'opacity-80' : 'text-[var(--fl-text-muted)]'
                            }`}
                          >
                            {store.formatLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sugerencias rápidas de búsqueda abierta */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-[var(--fl-text-muted)]">
                    Búsquedas rápidas:
                  </span>
                  {QUICK_SEARCH_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => void executeSearch(term)}
                      className="px-2.5 py-1 rounded-full border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] hover:bg-[var(--fl-surface-secondary)] text-xs font-semibold text-[var(--fl-text-primary)] cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aviso de fuente de datos */}
              {searchResponse?.notice && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-[var(--fl-surface)] border border-[var(--fl-border)] text-xs text-[var(--fl-text-secondary)] flex items-start gap-2"
                >
                  <Info size={15} className="text-[var(--fl-fat)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{searchResponse.notice}</span>
                </div>
              )}

              {/* Precios en vivo detectados en otras cadenas cuando la cadena filtrada no expone catálogo abierto */}
              {searchResponse?.referenceOffers && searchResponse.referenceOffers.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[var(--fl-text-primary)]">
                      Precios en vivo disponibles ahora:
                    </span>
                    {searchResponse.referenceOffers.slice(0, 3).map((offer) => (
                      <span
                        key={offer.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--fl-surface)] border border-[var(--fl-border)] text-[11px]"
                      >
                        <strong>{offer.storeName}:</strong>{' '}
                        <span className="truncate max-w-36">{offer.name}</span>{' '}
                        <strong className="text-[var(--fl-carbs)]">
                          ${offer.priceMxn?.toFixed(2)}
                        </strong>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStore('all');
                      void executeSearch(submittedQuery, 'all');
                    }}
                    className="fl-btn-secondary px-3 py-1.5 text-xs cursor-pointer shrink-0"
                  >
                    Ver en las 8 tiendas
                  </button>
                </div>
              )}

              {/* Estado inicial / resultados */}
              {searching ? (
                <div className="fl-card p-12 text-center space-y-3">
                  <Loader2 size={28} className="animate-spin mx-auto text-[var(--fl-carbs)]" aria-hidden="true" />
                  <p className="text-sm font-semibold m-0">
                    Consultando &ldquo;{submittedQuery}&rdquo; en tiendas de México y Open Food Facts MX...
                  </p>
                </div>
              ) : !searchResponse ? (
                <div className="fl-card p-10 text-center space-y-3">
                  <Store size={36} className="mx-auto text-[var(--fl-carbs)]" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold m-0">
                    Busca cualquier alimento real en México
                  </h2>
                  <p className="text-sm text-[var(--fl-text-secondary)] max-w-lg mx-auto m-0">
                    Escribe cualquier producto arriba (como <strong>cacahuates</strong>,{' '}
                    <strong>pan integral</strong>, <strong>yogur griego</strong> o{' '}
                    <strong>pechuga de pollo</strong>) para consultar su ficha nutricional NOM-051
                    real y sus ofertas disponibles.
                  </p>
                </div>
              ) : searchResponse.results.length === 0 ? (
                <div className="fl-card p-10 text-center space-y-3">
                  <p className="font-bold m-0">
                    No encontramos resultados para &ldquo;{submittedQuery}&rdquo;
                  </p>
                  <p className="text-xs text-[var(--fl-text-secondary)] m-0">
                    Prueba con un nombre más general o agrega el producto manualmente con su precio de anaquel.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setManualName(submittedQuery);
                      setShowManualModal(true);
                    }}
                    className="fl-btn-primary px-4 py-2 text-xs cursor-pointer"
                  >
                    + Agregar &ldquo;{submittedQuery}&rdquo; manualmente
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {searchResponse.results.map((product) => {
                    const store = STORE_MAP[product.storeChain] || MEXICO_STORES[0];
                    const seals = calculateNom051Seals({
                      calories: product.calories100g,
                      protein: product.protein100g,
                      carbs: product.carbs100g,
                      sugars: product.sugars100g,
                      fat: product.fat100g,
                      satFat: product.satFat100g,
                      fiber: product.fiber100g,
                      sodiumMg: product.sodiumMg100g,
                      isLiquid: product.isLiquid,
                    });
                    const inCart = items.find((i) => i.productId === product.id);

                    return (
                      <article
                        key={product.id}
                        className="fl-card p-4 flex flex-col justify-between gap-3.5 hover:border-[var(--fl-text-muted)] transition-colors"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)]">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: store.accentColor }}
                                aria-hidden="true"
                              />
                              {product.storeName}
                            </span>

                            {product.priceMxn !== null ? (
                              <span className="text-base font-black tabular-nums">
                                ${product.priceMxn.toFixed(2)}{' '}
                                <span className="text-[10px] font-semibold text-[var(--fl-text-muted)]">
                                  MXN
                                </span>
                              </span>
                            ) : (
                              <div className="flex items-center gap-1">
                                <label
                                  htmlFor={`price-${product.id}`}
                                  className="text-[10px] text-[var(--fl-text-muted)]"
                                >
                                  $ MXN
                                </label>
                                <input
                                  id={`price-${product.id}`}
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  placeholder="Precio"
                                  value={customPrices[product.id] ?? ''}
                                  onChange={(e) =>
                                    setCustomPrices((prev) => ({
                                      ...prev,
                                      [product.id]: e.target.value,
                                    }))
                                  }
                                  className="w-20 px-2 py-1 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-xs font-bold text-end"
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex items-start gap-3">
                            {product.imageUrl && (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                className="w-14 h-14 rounded-xl object-contain bg-white p-1 border border-[var(--fl-border)] shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <h3 className="text-sm font-extrabold m-0 leading-snug line-clamp-2">
                                {product.name}
                              </h3>
                              <p className="text-xs text-[var(--fl-text-secondary)] m-0 mt-0.5 truncate">
                                {product.brand} · <strong>{product.packageLabel}</strong>
                              </p>
                              {product.productUrl && (
                                <a
                                  href={product.productUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fl-fat)] mt-1 no-underline hover:underline"
                                >
                                  <span>Ver ficha / tienda</span>
                                  <ExternalLink size={11} aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
                            <div className="p-1.5 rounded-lg bg-[var(--fl-surface-elevated)]">
                              <span className="block font-extrabold">
                                {product.nutritionSource === 'unverified' ? '—' : product.calories100g}
                              </span>
                              <span className="text-[10px] text-[var(--fl-text-muted)]">kcal</span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[var(--fl-surface-elevated)]">
                              <span className="block font-extrabold text-[var(--fl-protein)]">
                                {product.nutritionSource === 'unverified' ? '—' : `${product.protein100g}g`}
                              </span>
                              <span className="text-[10px] text-[var(--fl-text-muted)]">Prot</span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[var(--fl-surface-elevated)]">
                              <span className="block font-extrabold text-[var(--fl-carbs)]">
                                {product.nutritionSource === 'unverified' ? '—' : `${product.carbs100g}g`}
                              </span>
                              <span className="text-[10px] text-[var(--fl-text-muted)]">Carbs</span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[var(--fl-surface-elevated)]">
                              <span className="block font-extrabold text-[var(--fl-fat)]">
                                {product.nutritionSource === 'unverified' ? '—' : `${product.fat100g}g`}
                              </span>
                              <span className="text-[10px] text-[var(--fl-text-muted)]">Grasas</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {product.nutritionSource === 'unverified' ||
                            (product.calories100g === 0 &&
                              product.protein100g === 0 &&
                              product.carbs100g === 0 &&
                              product.fat100g === 0) ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fl-text-muted)]">
                                <Info size={13} aria-hidden="true" />
                                Ficha NOM-051 pendiente (precio verificado en tienda)
                              </span>
                            ) : seals.length === 0 ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--fl-carbs)]">
                                <CheckCircle2 size={13} aria-hidden="true" />0 Sellos · Base FitLife+
                              </span>
                            ) : (
                              seals.map((s) => (
                                <span
                                  key={s.id}
                                  className="text-[10px] font-black px-2 py-0.5 rounded bg-[#09090b] text-white border border-white/40"
                                >
                                  {s.line1} {s.line2}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-[var(--fl-border)]">
                          <button
                            type="button"
                            onClick={() => setInspectedProduct(product)}
                            className="fl-btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs cursor-pointer"
                          >
                            <Info size={14} aria-hidden="true" />
                            <span>Etiqueta NOM-051</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleAddLiveProduct(product)}
                            className="fl-btn-primary inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs cursor-pointer"
                          >
                            <Plus size={14} aria-hidden="true" />
                            <span>{inCart ? `En lista (${inCart.units})` : 'Agregar'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'saved' && (
            <section aria-labelledby="saved-lists-heading" className="fl-card p-6 space-y-4">
              <h2 id="saved-lists-heading" className="text-lg font-extrabold m-0 flex items-center gap-2">
                <FolderOpen size={18} className="text-[var(--fl-fat)]" aria-hidden="true" />
                Listas guardadas
              </h2>
              {savedLists.length === 0 ? (
                <p className="text-sm text-[var(--fl-text-secondary)] m-0">
                  Aún no guardas ninguna lista de compras.
                </p>
              ) : (
                <div className="space-y-3">
                  {savedLists.map((list) => (
                    <div
                      key={list.id}
                      className="p-4 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <h3 className="text-sm font-bold m-0">{list.name}</h3>
                        <p className="text-xs text-[var(--fl-text-secondary)] m-0 mt-0.5">
                          {list.items.length} productos · ${list.totalEstimatedMxn.toFixed(2)} MXN
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          replaceItems(list.name, list.items);
                          setActiveTab('search');
                        }}
                        className="fl-btn-primary px-3.5 py-2 text-xs cursor-pointer"
                      >
                        Cargar en Carrito
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Columna derecha: Carrito Inteligente + Optimizador IA + Envío a Mi Despensa */}
        <aside className="xl:col-span-4 fl-card p-5 space-y-4 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold m-0 flex items-center gap-2">
              <ShoppingBag size={18} className="text-[var(--fl-carbs)]" aria-hidden="true" />
              Mi Lista ({items.reduce((a, i) => a + i.units, 0)})
            </h2>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-[var(--fl-danger)] bg-transparent border-0 cursor-pointer hover:underline"
              >
                Vaciar
              </button>
            )}
          </div>

          <div>
            <label htmlFor="list-name-input" className="visually-hidden">
              Nombre de tu lista
            </label>
            <input
              id="list-name-input"
              type="text"
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-xs font-bold"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-[var(--fl-text-secondary)]">Total capturado</span>
              <span className="text-2xl font-black tabular-nums">
                ${cartSummary.totalPriceMxn.toLocaleString('es-MX', { minimumFractionDigits: 2 })}{' '}
                <span className="text-xs font-semibold text-[var(--fl-text-muted)]">MXN</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-xl bg-[var(--fl-surface)]">
                <span className="text-[11px] text-[var(--fl-text-muted)] block">
                  Costo / 100g Prot.
                </span>
                <strong className="text-sm tabular-nums text-[var(--fl-carbs)]">
                  {cartSummary.costPer100gProteinMxn !== null && cartSummary.totalPriceMxn > 0
                    ? `$${cartSummary.costPer100gProteinMxn.toFixed(2)} MXN`
                    : '—'}
                </strong>
              </div>
              <div className="p-2 rounded-xl bg-[var(--fl-surface)]">
                <span className="text-[11px] text-[var(--fl-text-muted)] block">Proteína total</span>
                <strong className="text-sm tabular-nums text-[var(--fl-protein)]">
                  {cartSummary.totalProteinG.toLocaleString('es-MX')} g
                </strong>
              </div>
            </div>

            {items.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--fl-carbs)]/10 border border-[var(--fl-carbs)]/30 text-xs leading-relaxed text-[var(--fl-text-primary)]">
                Esta compra cubre aproximadamente{' '}
                <strong>{cartSummary.calorieCoverageDays} días</strong> de tu meta calórica y{' '}
                <strong>{cartSummary.proteinCoverageDays} días</strong> de tu meta proteica.
              </div>
            )}
          </div>

          {items.length === 0 ? (
            <div className="p-6 text-center rounded-2xl border border-dashed border-[var(--fl-border)] text-xs text-[var(--fl-text-secondary)]">
              Busca productos a la izquierda para armar tu lista y revisar sus sellos NOM-051.
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
              {items.map((item) => {
                const store = STORE_MAP[item.storeChain] || MEXICO_STORES[0];
                const checkId = `cart-check-${item.productId}`;
                return (
                  <div
                    key={item.productId}
                    className={`p-3 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] space-y-2 ${
                      item.checked ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          id={checkId}
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => {
                            toggleChecked(item.productId);
                            vibrateDevice('tap');
                          }}
                          className="mt-1 w-4 h-4 shrink-0"
                        />
                        <label
                          htmlFor={checkId}
                          className={`text-xs font-bold leading-snug cursor-pointer ${
                            item.checked ? 'line-through' : ''
                          }`}
                        >
                          {item.name}
                          <span className="block font-normal text-[11px] text-[var(--fl-text-muted)]">
                            {store.name} · {item.packageLabel}
                          </span>
                        </label>
                      </div>
                      <button
                        type="button"
                        aria-label={`Quitar ${item.name}`}
                        onClick={() => removeItem(item.productId)}
                        className="text-[var(--fl-text-muted)] hover:text-[var(--fl-danger)] bg-transparent border-0 cursor-pointer p-1"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Disminuir unidades de ${item.name}`}
                          onClick={() => setUnits(item.productId, item.units - 1)}
                          className="w-7 h-7 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Minus size={12} aria-hidden="true" />
                        </button>
                        <span className="font-extrabold w-6 text-center tabular-nums">
                          {item.units}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar unidades de ${item.name}`}
                          onClick={() => setUnits(item.productId, item.units + 1)}
                          className="w-7 h-7 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Plus size={12} aria-hidden="true" />
                        </button>
                      </div>
                      <strong className="tabular-nums">
                        {item.estimatedPriceMxn > 0
                          ? `$${(item.estimatedPriceMxn * item.units).toFixed(2)}`
                          : 'Sin precio'}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Optimizador IA de Carrito */}
          {aiOptimization && (
            <div className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-carbs)]/40 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="inline-flex items-center gap-1.5 text-[var(--fl-carbs)]">
                  <Bot size={14} aria-hidden="true" />
                  Optimizador IA (Grado {aiOptimization.healthGrade})
                </span>
              </div>
              <p className="m-0 text-[var(--fl-text-secondary)]">{aiOptimization.summary}</p>
              <ul className="list-disc pl-4 m-0 space-y-1 text-[var(--fl-text-primary)]">
                {aiOptimization.suggestions.map((s, i) => (
                  <li key={i}>
                    <strong>{s.targetProduct}:</strong> {s.swapIdea}{' '}
                    <span className="text-[var(--fl-carbs)]">({s.benefit})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Acciones */}
          <div className="space-y-2 pt-2 border-t border-[var(--fl-border)]">
            <button
              type="button"
              disabled={savingList || items.length === 0}
              onClick={() => void handleSaveList()}
              className="fl-btn-primary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save size={15} aria-hidden="true" />
              <span>{savingList ? 'Guardando...' : 'Guardar Lista'}</span>
            </button>

            {items.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => void handleSendCheckedToPantry()}
                  className="fl-btn-secondary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PackagePlus size={15} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                  <span>Pasar marcados a Mi Despensa</span>
                </button>

                <button
                  type="button"
                  disabled={optimizingAi}
                  onClick={() => void handleOptimizeCart()}
                  className="fl-btn-secondary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {optimizingAi ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles size={14} className="text-[var(--fl-warning)]" aria-hidden="true" />
                  )}
                  <span>Optimizar carrito con IA</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/app/recetas')}
                  className="fl-btn-secondary w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ChefHat size={14} aria-hidden="true" />
                  <span>Ir a Chef IA &amp; Recetas</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={aisleWakeLock}
                    onClick={() => void handleToggleAisleWakeLock()}
                    className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                      aisleWakeLock
                        ? 'bg-[var(--fl-carbs)]/20 text-[var(--fl-carbs)] border-[var(--fl-carbs)]'
                        : 'bg-[var(--fl-surface-elevated)] text-[var(--fl-text-secondary)] border-[var(--fl-border)]'
                    }`}
                  >
                    {aisleWakeLock ? <Lock size={12} aria-hidden="true" /> : <Unlock size={12} aria-hidden="true" />}
                    <span>{aisleWakeLock ? 'Pantalla ON' : 'Modo Súper'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareList()}
                    className="fl-btn-secondary py-2 px-2.5 text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Share2 size={12} aria-hidden="true" />
                    <span>Compartir</span>
                  </button>
                </div>
              </>
            )}

            {statusMessage && (
              <p role="status" aria-live="polite" className="text-xs font-semibold text-[var(--fl-carbs)] m-0">
                {statusMessage}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Modal nativo <dialog> NOM-051 */}
      <ModalDialog
        open={Boolean(inspectedProduct)}
        onClose={() => setInspectedProduct(null)}
        title="Etiqueta Nutrimental NOM-051"
        subtitle={
          inspectedProduct?.nutritionSource === 'verified_foods'
            ? 'Datos nutrimentales verificados FitLife+ con recálculo por porción'
            : 'Datos nutrimentales reales (Open Food Facts MX) con recálculo por porción'
        }
      >
        {inspectedProduct && (
          <div className="space-y-4">
            <NutritionFactsLabel
              productName={inspectedProduct.name}
              brand={inspectedProduct.brand}
              storeName={inspectedProduct.storeName}
              packageLabel={inspectedProduct.packageLabel}
              packageWeightG={inspectedProduct.packageWeightG}
              estimatedPriceMxn={inspectedProduct.priceMxn ?? undefined}
              nutrientsPer100={{
                calories: inspectedProduct.calories100g,
                protein: inspectedProduct.protein100g,
                carbs: inspectedProduct.carbs100g,
                sugars: inspectedProduct.sugars100g,
                fat: inspectedProduct.fat100g,
                satFat: inspectedProduct.satFat100g,
                fiber: inspectedProduct.fiber100g,
                sodiumMg: inspectedProduct.sodiumMg100g,
                isLiquid: inspectedProduct.isLiquid,
              }}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  handleAddLiveProduct(inspectedProduct);
                  setInspectedProduct(null);
                }}
                className="fl-btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Añadir a mi Lista</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Modal nativo <dialog> para Producto Manual / Mercado Local */}
      <ModalDialog
        open={showManualModal}
        onClose={() => setShowManualModal(false)}
        title="Agregar producto manual o de mercado"
        subtitle="Registra el precio exacto de anaquel y sus nutrimentos por 100 g"
      >
        <form onSubmit={handleAddManualProduct} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="m-name" className="block text-xs font-bold">
              Nombre del alimento *
            </label>
            <input
              id="m-name"
              required
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Ej: Cacahuates naturales a granel"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="m-store" className="block text-xs font-bold mb-1">
                Tienda
              </label>
              <select
                id="m-store"
                value={manualStore}
                onChange={(e) => setManualStore(e.target.value as StoreChainId)}
                className="w-full px-2.5 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
              >
                {MEXICO_STORES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-weight" className="block text-xs font-bold mb-1">
                Peso (g)
              </label>
              <input
                id="m-weight"
                type="number"
                min="10"
                value={manualWeight}
                onChange={(e) => setManualWeight(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-sm"
              />
            </div>
            <div>
              <label htmlFor="m-price" className="block text-xs font-bold mb-1">
                Precio ($ MXN)
              </label>
              <input
                id="m-price"
                type="number"
                step="0.5"
                min="0"
                value={manualPrice}
                onChange={(e) => setManualPrice(e.target.value)}
                placeholder="45.00"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label htmlFor="m-kcal" className="block text-[11px] font-bold mb-1">
                Kcal / 100g
              </label>
              <input
                id="m-kcal"
                type="number"
                min="0"
                value={manualKcal}
                onChange={(e) => setManualKcal(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
              />
            </div>
            <div>
              <label htmlFor="m-prot" className="block text-[11px] font-bold mb-1">
                Prot (g)
              </label>
              <input
                id="m-prot"
                type="number"
                step="0.1"
                min="0"
                value={manualProt}
                onChange={(e) => setManualProt(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
              />
            </div>
            <div>
              <label htmlFor="m-carbs" className="block text-[11px] font-bold mb-1">
                Carbs (g)
              </label>
              <input
                id="m-carbs"
                type="number"
                step="0.1"
                min="0"
                value={manualCarbs}
                onChange={(e) => setManualCarbs(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
              />
            </div>
            <div>
              <label htmlFor="m-fat" className="block text-[11px] font-bold mb-1">
                Grasas (g)
              </label>
              <input
                id="m-fat"
                type="number"
                step="0.1"
                min="0"
                value={manualFat}
                onChange={(e) => setManualFat(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-[var(--fl-border)] bg-[var(--fl-surface)] text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowManualModal(false)}
              className="fl-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" className="fl-btn-primary px-5 py-2 text-xs cursor-pointer">
              Añadir a mi Lista
            </button>
          </div>
        </form>
      </ModalDialog>

      <LiveCameraModal
        open={showBarcodeModal}
        mode="barcode"
        title="Escáner de Código de Barras MX"
        onClose={() => setShowBarcodeModal(false)}
        onBarcodeDetected={(code) => {
          void executeSearch(code);
        }}
      />
    </div>
  );
};
