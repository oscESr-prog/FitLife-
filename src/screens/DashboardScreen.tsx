import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { MainStackParamList } from '../types/navigation';
import { MealItem, MealType } from '../types/food';
import { Colors, Spacing, Typography, BorderRadius, useThemeColors } from '../constants/theme';
import { useThemeStore } from '../stores/useThemeStore';
import { MEAL_TYPES } from '../constants/meals';
import { getTodayDateString, formatDateToISO } from '../utils/date';
import {
  useDailyLog,
  useDeleteItemMutation,
  useUpdateItemMutation,
} from '../hooks/useMeals';
import { WeekCalendarStrip } from '../components/WeekCalendarStrip';
import { CaloriesHeroCard } from '../components/CaloriesHeroCard';
import { BottomNavBar, NavTab } from '../components/BottomNavBar';
import { SocialView } from '../components/social/SocialView';
import { ProgressView } from '../components/progress/ProgressView';
import { ExerciseView } from '../components/exercise/ExerciseView';
import { SettingsView } from '../components/settings/SettingsView';
import { showCustomAlert, showToastNotification } from '../stores/useNotificationStore';
import { FloatingAssistantButton } from '../components/ai/FloatingAssistantButton';
import { AssistantBottomSheet } from '../components/ai/AssistantBottomSheet';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/feedback/Skeleton';
import { ErrorBanner } from '../components/feedback/ErrorBanner';
import { Icon } from '../components/ui/Icon';
import { useSessionStore } from '../stores/useSessionStore';
import { ExpoSecureStoreAdapter } from '../api/supabase/storage';

export const DashboardScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const safeTopPadding =
    Platform.OS === 'android'
      ? Math.max(insets.top, RNStatusBar.currentHeight || 28)
      : insets.top;

  const colors = useThemeColors();
  const { themeMode, toggleTheme } = useThemeStore();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [activeTab, setActiveTab] = useState<NavTab>('plan');
  const [waterGlasses, setWaterGlasses] = useState<number>(0);
  const [profileModalVisible, setProfileModalVisible] = useState<boolean>(false);

  const user = useSessionStore((state) => state.user);
  const signOut = useSessionStore((state) => state.signOut);

  // Cargar registro de agua para la fecha seleccionada
  useEffect(() => {
    let isMounted = true;
    const key = `water_glasses_${user?.id || 'guest'}_${selectedDate}`;
    ExpoSecureStoreAdapter.getItem(key).then((val) => {
      if (isMounted) {
        setWaterGlasses(val ? parseInt(val, 10) || 0 : 0);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [selectedDate, user?.id]);

  const handleUpdateWater = useCallback(
    (delta: number) => {
      setWaterGlasses((prev) => {
        const next = Math.max(0, prev + delta);
        const key = `water_glasses_${user?.id || 'guest'}_${selectedDate}`;
        ExpoSecureStoreAdapter.setItem(key, String(next)).catch(() => {});
        return next;
      });
    },
    [selectedDate, user?.id]
  );

  // Consultas y Mutaciones de Meals
  const {
    data: summary,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch,
  } = useDailyLog(selectedDate);

  const deleteMealItemMutation = useDeleteItemMutation(selectedDate);
  const updateMealItemMutation = useUpdateItemMutation(selectedDate);

  // Estado para el modal de edición de porción
  const [editingItem, setEditingItem] = useState<MealItem | null>(null);
  const [editGramsText, setEditGramsText] = useState<string>('');

  const openEditModal = (item: MealItem) => {
    setEditingItem(item);
    setEditGramsText(String(item.quantity));
  };

  const closeEditModal = () => {
    setEditingItem(null);
    setEditGramsText('');
  };

  const editGramsNumber = useMemo(() => {
    const parsed = parseFloat(editGramsText.replace(',', '.'));
    return isNaN(parsed) || parsed <= 0 ? 0 : parsed;
  }, [editGramsText]);

  // Recálculo proyectado para el modal de edición
  const projectedMacros = useMemo(() => {
    if (!editingItem || editGramsNumber <= 0 || editingItem.quantity <= 0) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    }
    const ratio = editGramsNumber / editingItem.quantity;
    return {
      calories: Math.max(0, Math.round(editingItem.calories * ratio)),
      protein: Math.max(0, Math.round(editingItem.protein * ratio * 10) / 10),
      carbs: Math.max(0, Math.round(editingItem.carbs * ratio * 10) / 10),
      fat: Math.max(0, Math.round(editingItem.fat * ratio * 10) / 10),
    };
  }, [editingItem, editGramsNumber]);

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (editGramsNumber <= 0) {
      showCustomAlert('Porción inválida', 'La cantidad debe ser mayor a 0 gramos.', undefined, 'warning');
      return;
    }

    try {
      await updateMealItemMutation.mutateAsync({
        itemId: editingItem.id,
        newQty: editGramsNumber,
      });
      closeEditModal();
      showToastNotification('Actualizado', 'Porción actualizada correctamente.', 'success');
    } catch (err: any) {
      showCustomAlert(
        'Error al actualizar',
        err?.message || 'No se pudo actualizar la porción del alimento.',
        undefined,
        'error'
      );
    }
  };

  const handleDeleteItem = (item: MealItem) => {
    showCustomAlert(
      'Eliminar Alimento',
      `¿Deseas eliminar "${item.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMealItemMutation.mutateAsync(item.id);
              showToastNotification('Eliminado', `"${item.name}" ha sido eliminado.`, 'info');
            } catch (err: any) {
              showCustomAlert(
                'Error',
                err?.message || 'No se pudo eliminar el alimento.',
                undefined,
                'error'
              );
            }
          },
        },
      ],
      'warning'
    );
  };

  const handleAddFood = (mealType: MealType) => {
    navigation.navigate('SearchFood', {
      mealType,
      date: selectedDate,
    });
  };

  const handleSignOut = () => {
    setProfileModalVisible(false);
    showCustomAlert('Cerrar Sesión', '¿Estás seguro de que deseas salir de FitLife+?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cerrar Sesión',
        style: 'destructive',
        onPress: () => signOut(),
      },
    ], 'warning');
  };

  const isToday = selectedDate === formatDateToISO(new Date());

  const renderLoadingSkeletons = () => (
    <View style={styles.skeletonContainer}>
      <Skeleton height={200} borderRadius={22} style={{ marginBottom: 16 }} />
      {[1, 2, 3, 4].map((i) => (
        <Skeleton
          key={i}
          height={110}
          borderRadius={20}
          style={{ marginBottom: 12 }}
        />
      ))}
    </View>
  );

  return (
    <View
      style={[
        styles.safeArea,
        {
          backgroundColor: colors.background,
          paddingTop: safeTopPadding,
        },
      ]}
    >
      {/* 1. SECCIÓN PRINCIPAL SEGÚN TAB ACTIVO */}
      {activeTab === 'plan' && (
        <>
          {/* CABECERA SUPERIOR (Hoy ⌄, Selector de Tema, Racha, Avatar) */}
          <View style={[styles.topBar, { backgroundColor: colors.background }]}>
            <TouchableOpacity
              style={styles.dateSelectorButton}
              onPress={() => setSelectedDate(getTodayDateString())}
              activeOpacity={0.7}
            >
              <Text style={[styles.dateSelectorText, { color: colors.textPrimary }]}>
                {isToday ? 'Hoy' : selectedDate}
              </Text>
              <Text style={[styles.dateChevron, { color: colors.textSecondary }]}>⌄</Text>
            </TouchableOpacity>

            <View style={styles.topRightActions}>
              {/* Botón selector de tema rápido (Claro / Oscuro) */}
              <TouchableOpacity
                style={[
                  styles.themeToggleBtn,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
                onPress={toggleTheme}
                activeOpacity={0.7}
                accessibilityLabel="Cambiar tema claro / oscuro"
              >
                <Icon
                  name={themeMode === 'dark' ? 'sun' : 'moon'}
                  size={16}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>

              {/* Contador de Racha */}
              <View
                style={[
                  styles.streakBadge,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Icon name="flame" size={13} color={colors.warning} />
                <Text style={[styles.streakCount, { color: colors.textPrimary }]}>
                  {summary && summary.totalItems > 0 ? 1 : 0}
                </Text>
              </View>

              {/* Avatar del Usuario */}
              <TouchableOpacity
                style={styles.avatarButton}
                onPress={() => setProfileModalVisible(true)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.avatarCircle,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.avatarInitial, { color: colors.primary }]}>
                    {user?.email ? user.email.slice(0, 1).toUpperCase() : 'F'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* TIRA DE DÍAS DE LA SEMANA (L M M J V S D) */}
          <WeekCalendarStrip
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />

          {/* CONTENIDO SCROLLEABLE DE NUTRICIÓN */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {isError && (
              <ErrorBanner
                message={error?.message || 'Error al consultar datos de la fecha.'}
                onRetry={() => refetch()}
              />
            )}

            {isLoading ? (
              renderLoadingSkeletons()
            ) : summary ? (
              <>
                {/* Tarjeta Hero: Calorías Restantes y Barras de Macros */}
                <CaloriesHeroCard
                  totals={summary.totals}
                  profileGoals={summary.profileGoals}
                  onEditGoals={() => navigation.navigate('Onboarding')}
                  onFinishDay={() =>
                    showToastNotification(
                      'Día Finalizado',
                      '¡Tus metas diarias han sido guardadas con éxito!',
                      'success'
                    )
                  }
                />

                {/* Listado de Comidas (Desayuno, Comida, Cena, Snack 1) */}
                <View style={styles.mealsContainer}>
                  {MEAL_TYPES.map((meal) => {
                    const items = summary.meals[meal.type] || [];
                    const mealCalories = items.reduce(
                      (sum, it) => sum + it.calories,
                      0
                    );
                    const mealProtein = Math.round(
                      items.reduce((sum, it) => sum + it.protein, 0)
                    );
                    const mealCarbs = Math.round(
                      items.reduce((sum, it) => sum + it.carbs, 0)
                    );
                    const mealFat = Math.round(
                      items.reduce((sum, it) => sum + it.fat, 0)
                    );

                    return (
                      <View
                        key={meal.type}
                        style={[
                          styles.mealCard,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        {/* Cabecera de la Comida */}
                        <View style={styles.mealHeader}>
                          <View style={styles.mealTitleInfo}>
                            <Text style={[styles.mealTitle, { color: colors.textPrimary }]}>
                              {meal.label}
                            </Text>
                            <Text style={[styles.mealSubtitle, { color: colors.textSecondary }]}>
                              {mealCalories} kcal • {mealProtein}g P | {mealCarbs}g C | {mealFat}g G
                            </Text>
                          </View>

                          <TouchableOpacity
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                          >
                            <Text style={[styles.threeDots, { color: colors.textSecondary }]}>•••</Text>
                          </TouchableOpacity>
                        </View>

                        {/* Lista de Alimentos Registrados (si existen) */}
                        {items.length > 0 && (
                          <View style={styles.itemsList}>
                            {items.map((item) => (
                              <TouchableOpacity
                                key={item.id}
                                style={[styles.itemRow, { borderBottomColor: colors.border }]}
                                onPress={() => openEditModal(item)}
                                activeOpacity={0.7}
                              >
                                <View style={styles.itemInfo}>
                                  <Text style={[styles.itemName, { color: colors.textPrimary }]} numberOfLines={1}>
                                    {item.name}
                                  </Text>
                                  <Text style={[styles.itemQuantity, { color: colors.textSecondary }]}>
                                    {item.quantity}g{' '}
                                    {Boolean(item.brand) && `• ${item.brand}`}{' '}
                                    <Text style={[styles.tapToEditText, { color: colors.primary }]}>
                                      (Toca para editar)
                                    </Text>
                                  </Text>
                                </View>

                                <View style={styles.itemMacroBadges}>
                                  <Text style={[styles.itemCalories, { color: colors.textPrimary }]}>
                                    {item.calories} kcal
                                  </Text>
                                  <View style={styles.badgesRow}>
                                    <Badge
                                      label="P"
                                      value={`${item.protein}g`}
                                      color={colors.protein}
                                    />
                                    <Badge
                                      label="C"
                                      value={`${item.carbs}g`}
                                      color={colors.carbs}
                                    />
                                    <Badge
                                      label="G"
                                      value={`${item.fat}g`}
                                      color={colors.fat}
                                    />
                                  </View>
                                </View>

                                {/* Botón de Borrado */}
                                <TouchableOpacity
                                  style={styles.deleteButton}
                                  onPress={() => handleDeleteItem(item)}
                                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                  <Text style={[styles.deleteButtonText, { color: colors.textMuted }]}>✕</Text>
                                </TouchableOpacity>
                              </TouchableOpacity>
                            ))}
                          </View>
                        )}

                        {/* Botón central "+" para añadir alimentos a la comida */}
                        <TouchableOpacity
                          style={[
                            styles.addFoodPillButton,
                            { backgroundColor: colors.surfaceSecondary },
                          ]}
                          onPress={() => handleAddFood(meal.type)}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.addFoodPlusChar, { color: colors.textSecondary }]}>+</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>

                {/* MÓDULO 1: ACTIVIDAD & ENTRENAMIENTO */}
                <TouchableOpacity
                  style={[
                    styles.widgetCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setActiveTab('ejercicio')}
                  activeOpacity={0.8}
                >
                  <View style={styles.widgetHeader}>
                    <View style={styles.widgetTitleGroup}>
                      <Icon name="activity" size={15} color={colors.textPrimary} style={{ marginRight: 6 }} />
                      <Text style={[styles.widgetTitle, { color: colors.textPrimary }]}>Entrenamiento & Rutinas</Text>
                      <Text style={[styles.widgetChevron, { color: colors.textSecondary }]}>›</Text>
                    </View>
                    <Text style={[styles.widgetTotal, { color: colors.textSecondary }]}>Explorar</Text>
                  </View>

                  <View style={styles.activityItemRow}>
                    <View style={styles.activityDesc}>
                      <Text style={[styles.activityItemName, { color: colors.textPrimary }]}>Catálogo y Rutinas</Text>
                      <Text style={[styles.activitySubtext, { color: colors.textSecondary }]}>
                        Entrena con demostraciones técnicas y registro de series
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.widgetAddButton, { backgroundColor: colors.surfaceSecondary }]}
                      onPress={() => setActiveTab('ejercicio')}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.widgetPlusChar, { color: colors.textSecondary }]}>+</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>

                {/* MÓDULO 2: AGUA */}
                <View
                  style={[
                    styles.widgetCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.widgetHeader}>
                    <View style={styles.widgetTitleGroup}>
                      <Icon name="water" size={15} color={colors.info} style={{ marginRight: 6 }} />
                      <Text style={[styles.widgetTitle, { color: colors.textPrimary }]}>Agua</Text>
                      <Text style={[styles.widgetChevron, { color: colors.textSecondary }]}>›</Text>
                    </View>
                  </View>

                  <View style={styles.waterInfoRow}>
                    <Text style={[styles.waterVolume, { color: colors.textPrimary }]}>
                      {(waterGlasses * 0.25).toFixed(2)} / 3.75 L
                    </Text>
                    <Text style={[styles.waterCupsCount, { color: colors.textSecondary }]}>
                      {waterGlasses} de 15 vasos
                    </Text>
                  </View>

                  {/* Botones de incremento y decremento de agua persistidos */}
                  <View style={styles.waterStepperRow}>
                    <TouchableOpacity
                      style={[styles.waterStepperButton, { backgroundColor: colors.surfaceSecondary }]}
                      onPress={() => handleUpdateWater(-1)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.waterStepperMinus, { color: colors.textPrimary }]}>—</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.waterStepperButton, { backgroundColor: colors.surfaceSecondary }]}
                      onPress={() => handleUpdateWater(1)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.waterStepperPlus, { color: colors.textPrimary }]}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* MÓDULO EXTRA 4: PERSONALIZAR VISTA */}
                <TouchableOpacity
                  style={[
                    styles.customizeViewCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => navigation.navigate('Onboarding')}
                  activeOpacity={0.8}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Icon name="pencil" size={13} color={colors.textPrimary} />
                    <Text style={[styles.customizeTitle, { color: colors.textPrimary }]}>Personalizar vista</Text>
                  </View>
                  <Text style={[styles.customizeSubtitle, { color: colors.textSecondary }]}>
                    Comidas, agua, actividad, notas y más
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </ScrollView>
        </>
      )}

      {/* VISTA SOCIAL */}
      {activeTab === 'social' && <SocialView />}

      {/* VISTA PROGRESO */}
      {activeTab === 'progreso' && (
        <ProgressView
          summary={summary || null}
          onNavigateOnboarding={() => navigation.navigate('Onboarding')}
        />
      )}

      {/* VISTA EJERCICIO */}
      {activeTab === 'ejercicio' && <ExerciseView />}

      {/* VISTA COACH & AJUSTES */}
      {activeTab === 'coach' && (
        <SettingsView
          userEmail={user?.email}
          onNavigateOnboarding={() => navigation.navigate('Onboarding')}
          onSignOut={handleSignOut}
        />
      )}

      {/* ASISTENTE VIRTUAL FLOTANTE (PEQUEÑO FIT / PEQUEÑA FIT) + HOJA GOOGLE ASSISTANT */}
      <FloatingAssistantButton />
      <AssistantBottomSheet />

      {/* 2. BARRA DE NAVEGACIÓN INFERIOR (PLAN, EJERCICIO, SOCIAL, PROGRESO, COACH) */}
      <BottomNavBar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* MODAL DE EDICIÓN DE PORCIÓN */}
      <Modal
        visible={Boolean(editingItem)}
        transparent
        animationType="fade"
        onRequestClose={closeEditModal}
      >
        <KeyboardAvoidingView
          style={[
            styles.modalOverlay,
            {
              backgroundColor:
                themeMode === 'dark' ? 'rgba(0, 0, 0, 0.75)' : 'rgba(0, 0, 0, 0.5)',
            },
          ]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Ajustar Porción</Text>
            {editingItem && (
              <Text style={[styles.modalFoodName, { color: colors.textSecondary }]} numberOfLines={2}>
                {editingItem.name}
              </Text>
            )}

            <Input
              label="Cantidad consumida (gramos / ml)"
              placeholder="Ej. 150"
              value={editGramsText}
              onChangeText={setEditGramsText}
              keyboardType="numeric"
              style={styles.modalGramsInput}
              autoFocus
            />

            {/* Vista previa en vivo de los nuevos macros calculados */}
            <View style={[styles.projectedMacrosBox, { backgroundColor: colors.surfaceSecondary }]}>
              <Text style={[styles.projectedTitle, { color: colors.textSecondary }]}>
                Macros Calculados Proporcionalmente:
              </Text>
              <View style={styles.projectedGrid}>
                <Text
                  style={[
                    styles.projectedMacro,
                    { color: colors.calories },
                  ]}
                >
                  {projectedMacros.calories} kcal
                </Text>
                <Text
                  style={[styles.projectedMacro, { color: colors.protein }]}
                >
                  P: {projectedMacros.protein}g
                </Text>
                <Text
                  style={[styles.projectedMacro, { color: colors.carbs }]}
                >
                  C: {projectedMacros.carbs}g
                </Text>
                <Text style={[styles.projectedMacro, { color: colors.fat }]}>
                  G: {projectedMacros.fat}g
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancelar"
                variant="secondary"
                onPress={closeEditModal}
                style={styles.modalButton}
              />
              <Button
                title="Guardar"
                variant="primary"
                onPress={handleSaveEdit}
                loading={updateMealItemMutation.isPending}
                style={styles.modalButton}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* MODAL DE PERFIL Y CUENTA (Al tocar el Avatar superior) */}
      <Modal
        visible={profileModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProfileModalVisible(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              backgroundColor:
                themeMode === 'dark' ? 'rgba(0, 0, 0, 0.75)' : 'rgba(0, 0, 0, 0.5)',
            },
          ]}
        >
          <View
            style={[
              styles.profileModalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.profileModalAvatar,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.primary,
                },
              ]}
            >
              <Text style={[styles.profileModalAvatarText, { color: colors.primary }]}>
                {user?.email ? user.email.slice(0, 2).toUpperCase() : 'FL'}
              </Text>
            </View>
            <Text style={[styles.profileModalTitle, { color: colors.textPrimary }]}>FitLife+ Perfil</Text>
            <Text style={[styles.profileModalEmail, { color: colors.textSecondary }]}>{user?.email}</Text>

            <View style={styles.profileModalActions}>
              <TouchableOpacity
                style={[styles.profileActionButton, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setProfileModalVisible(false);
                  navigation.navigate('Onboarding');
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.profileActionText, { color: colors.textInverse }]}>
                  Ajustar Perfil Biométrico y Metas
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.signOutActionButton,
                  {
                    backgroundColor: themeMode === 'dark' ? '#2D1214' : '#FEE2E2',
                    borderColor: colors.danger,
                  },
                ]}
                onPress={handleSignOut}
                activeOpacity={0.8}
              >
                <Text style={[styles.signOutActionText, { color: colors.danger }]}>Cerrar Sesión</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.closeModalButton,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderWidth: 1,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => setProfileModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={[styles.closeModalText, { color: colors.textPrimary }]}>Cerrar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  // Cabecera superior
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: '#000000',
  },
  dateSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateSelectorText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateChevron: {
    fontSize: 16,
    color: '#8E8E93',
    fontWeight: '600',
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  themeToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeToggleIcon: {
    fontSize: 14,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  streakIcon: {
    fontSize: 14,
  },
  streakCount: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  avatarButton: {
    padding: 2,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3A2E12',
    borderWidth: 1.5,
    borderColor: '#F5BA13',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F5BA13',
  },

  scrollContent: {
    paddingBottom: 24,
  },
  skeletonContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  // Sección de Comidas
  mealsContainer: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  mealCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262629',
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  mealTitleInfo: {
    flex: 1,
  },
  mealTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 3,
  },
  mealSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
  },
  threeDots: {
    fontSize: 14,
    color: '#8E8E93',
    letterSpacing: -1,
  },

  // Botón central "+" de añadir alimento
  addFoodPillButton: {
    backgroundColor: '#2C2C2E',
    borderRadius: 20,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  addFoodPlusChar: {
    fontSize: 22,
    fontWeight: '500',
    color: '#8E8E93',
    lineHeight: 24,
  },

  // Lista de Alimentos Registrados
  itemsList: {
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
    gap: 8,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  itemQuantity: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  tapToEditText: {
    color: '#F5BA13',
    fontSize: 11,
    fontWeight: '500',
  },
  itemMacroBadges: {
    alignItems: 'flex-end',
  },
  itemCalories: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 3,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 4,
  },
  deleteButton: {
    padding: 6,
  },
  deleteButtonText: {
    fontSize: 14,
    color: '#636366',
    fontWeight: '700',
  },

  // Tarjetas de Widgets Extra (Actividad, Agua, Meds)
  widgetCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262629',
  },
  widgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  widgetTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  widgetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  widgetChevron: {
    fontSize: 16,
    color: '#8E8E93',
  },
  widgetTotal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  activityItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  activityDesc: {
    flex: 1,
  },
  activityItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  activitySubtext: {
    fontSize: 11,
    color: '#8E8E93',
  },
  activityKcalBox: {
    alignItems: 'flex-end',
  },
  activityKcal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  activityKcalLabel: {
    fontSize: 10,
    color: '#8E8E93',
  },
  widgetAddButton: {
    backgroundColor: '#2C2C2E',
    borderRadius: 20,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  widgetPlusChar: {
    fontSize: 20,
    color: '#8E8E93',
    fontWeight: '500',
  },

  // Widget Agua
  waterInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  waterVolume: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  waterCupsCount: {
    fontSize: 12,
    color: '#8E8E93',
  },
  waterStepperRow: {
    flexDirection: 'row',
    gap: 12,
  },
  waterStepperButton: {
    flex: 1,
    backgroundColor: '#2C2C2E',
    borderRadius: 20,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterStepperMinus: {
    fontSize: 18,
    fontWeight: '700',
    color: '#8E8E93',
  },
  waterStepperPlus: {
    fontSize: 20,
    fontWeight: '700',
    color: '#8E8E93',
  },

  // Personalizar Vista
  customizeViewCard: {
    marginHorizontal: 16,
    marginBottom: 20,
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#262629',
  },
  customizeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  customizeSubtitle: {
    fontSize: 12,
    color: '#8E8E93',
  },

  // Modales
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#1C1C1E',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  modalFoodName: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 16,
  },
  modalGramsInput: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  projectedMacrosBox: {
    backgroundColor: '#2C2C2E',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  projectedTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 6,
  },
  projectedGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  projectedMacro: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  modalButton: {
    flex: 1,
  },

  // Modal Perfil y Cuenta
  profileModalCard: {
    width: '100%',
    backgroundColor: '#1C1C1E',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  profileModalAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3A2E12',
    borderWidth: 2,
    borderColor: '#F5BA13',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  profileModalAvatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F5BA13',
  },
  profileModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  profileModalEmail: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 20,
  },
  profileModalActions: {
    width: '100%',
    gap: 10,
  },
  profileActionButton: {
    backgroundColor: '#F5BA13',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  profileActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
  },
  signOutActionButton: {
    backgroundColor: '#2D1214',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF453A',
  },
  signOutActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF453A',
  },
  closeModalButton: {
    backgroundColor: '#2C2C2E',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeModalText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
