import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useThemeColors } from '../../constants/theme';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import {
  ApiExercise,
  ApiMuscleInfo,
  ExerciseSet,
  ExerciseItem,
  WorkoutRoutine,
} from '../../types/exercise';
import {
  EXERCISE_MUSCLES,
  CURATED_EXERCISES,
  fetchExercisesByMuscle,
  searchExercises,
} from '../../services/exerciseApi';
import { exerciseRoutinesService } from '../../services/exerciseRoutinesService';


// Rutinas vacías por defecto según requerimiento del usuario
const DEFAULT_ROUTINES: WorkoutRoutine[] = [];

export const ExerciseView: React.FC = () => {
  const colors = useThemeColors();
  const queryClient = useQueryClient();

  // ── Rutinas desde Supabase ──
  const {
    data: routines = [],
    isLoading: isLoadingRoutines,
    refetch: refetchRoutines,
  } = useQuery({
    queryKey: ['workout_routines'],
    queryFn: () => exerciseRoutinesService.fetchRoutines(),
    staleTime: 60_000,
  });

  const createRoutineMutation = useMutation({
    mutationFn: (r: Omit<WorkoutRoutine, 'id'>) => exerciseRoutinesService.createRoutine(r),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workout_routines'] }),
    onError: (err: Error) => Alert.alert('Error al guardar', err.message),
  });

  const updateRoutineMutation = useMutation({
    mutationFn: (r: WorkoutRoutine) => exerciseRoutinesService.updateRoutine(r),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['workout_routines'] }),
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: (id: string) => exerciseRoutinesService.deleteRoutine(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workout_routines'] });
      setSelectedRoutine(null);
    },
    onError: (err: Error) => Alert.alert('Error', err.message),
  });

  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(null);


  // Modales
  const [isMuscleFilterModalOpen, setIsMuscleFilterModalOpen] = useState(false);
  const [selectedMuscleGroups, setSelectedMuscleGroups] = useState<string[]>([]);
  const [newRoutineModalOpen, setNewRoutineModalOpen] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineDesc, setNewRoutineDesc] = useState('');
  const [newRoutinePendingExercises, setNewRoutinePendingExercises] = useState<ExerciseItem[]>([]);

  // Modal Selector de Ejercicios (Catálogo con API)
  const [isExercisePickerOpen, setIsExercisePickerOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'active' | 'new' | 'explore'>('active');
  const [pickerSearchQuery, setPickerSearchQuery] = useState('');
  const [pickerSelectedMuscle, setPickerSelectedMuscle] = useState<string | null>(null);
  const [catalogExercises, setCatalogExercises] = useState<ApiExercise[]>(CURATED_EXERCISES);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  // Modal Detalle / Demostración en Video o GIF
  const [detailExercise, setDetailExercise] = useState<ApiExercise | null>(null);

  // Cargar ejercicios cuando cambie el filtro o búsqueda en el selector
  useEffect(() => {
    let isMounted = true;
    const loadExercises = async () => {
      setIsLoadingCatalog(true);
      try {
        if (pickerSelectedMuscle) {
          const results = await fetchExercisesByMuscle(pickerSelectedMuscle);
          if (isMounted) {
            if (pickerSearchQuery.trim()) {
              const q = pickerSearchQuery.toLowerCase();
              setCatalogExercises(
                results.filter(
                  (ex) =>
                    ex.name.toLowerCase().includes(q) ||
                    ex.muscle.toLowerCase().includes(q) ||
                    (ex.equipment && ex.equipment.toLowerCase().includes(q))
                )
              );
            } else {
              setCatalogExercises(results);
            }
          }
        } else {
          const results = await searchExercises(pickerSearchQuery);
          if (isMounted) {
            setCatalogExercises(results);
          }
        }
      } catch (_e) {
        if (isMounted) setCatalogExercises(CURATED_EXERCISES);
      } finally {
        if (isMounted) setIsLoadingCatalog(false);
      }
    };

    loadExercises();
    return () => {
      isMounted = false;
    };
  }, [pickerSelectedMuscle, pickerSearchQuery]);

  const openExercisePicker = (target: 'active' | 'new' | 'explore', initialMuscle?: string) => {
    setPickerTarget(target);
    setPickerSelectedMuscle(initialMuscle || null);
    setPickerSearchQuery('');
    setIsExercisePickerOpen(true);
  };

  const handleAddExerciseFromCatalog = (apiEx: ApiExercise) => {
    const newExItem: ExerciseItem = {
      id: `ex-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: apiEx.name,
      muscleGroup: apiEx.muscle,
      restTimer: 'Rest Timer: 2min 0s',
      gifUrl: apiEx.gifUrl,
      instructions: apiEx.instructions,
      equipment: apiEx.equipment,
      notes: apiEx.instructions?.[0] || 'Enfoque en técnica estricta y rango completo.',
      sets: [
        { setNumber: 1, kg: 20, reps: 10, completed: false },
        { setNumber: 2, kg: 20, reps: 10, completed: false },
        { setNumber: 3, kg: 20, reps: 10, completed: false },
      ],
    };

    if (pickerTarget === 'active' && selectedRoutine) {
      const updated: WorkoutRoutine = {
        ...selectedRoutine,
        exercises: [...selectedRoutine.exercises, newExItem],
      };
      setSelectedRoutine(updated);
      updateRoutineMutation.mutate(updated);
      Alert.alert('Ejercicio agregado', `"${apiEx.name}" añadido a tu sesión actual.`);
      setIsExercisePickerOpen(false);
    } else if (pickerTarget === 'new') {
      setNewRoutinePendingExercises((prev) => [...prev, newExItem]);
      Alert.alert('Ejercicio añadido', `"${apiEx.name}" agregado a la lista de la nueva rutina.`);
      setIsExercisePickerOpen(false);
    } else {
      // Modo explore: Preguntar si iniciar workout con este ejercicio
      Alert.alert(
        'Iniciar Entrenamiento',
        `¿Deseas iniciar una sesión libre con "${apiEx.name}"?`,
        [
          { text: 'Solo Explorar', style: 'cancel' },
          {
            text: 'Iniciar Sesión',
            onPress: async () => {
              setIsExercisePickerOpen(false);
              const freeSession: Omit<WorkoutRoutine, 'id'> = {
                name: `Sesión: ${apiEx.name}`,
                description: 'Entrenamiento iniciado desde el catálogo',
                exercises: [newExItem],
              };
              const created = await exerciseRoutinesService.createRoutine(freeSession).catch((e) => {
                Alert.alert('Error', e.message);
                return null;
              });
              if (created) {
                queryClient.invalidateQueries({ queryKey: ['workout_routines'] });
                setSelectedRoutine(created);
              }
            },
          },
        ]
      );
    }
  };


  const handleAddSet = (exerciseId: string) => {
    if (!selectedRoutine) return;
    const updated: WorkoutRoutine = {
      ...selectedRoutine,
      exercises: selectedRoutine.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        const newSet: ExerciseSet = {
          setNumber: ex.sets.length + 1,
          kg: lastSet ? lastSet.kg : 50,
          reps: lastSet ? lastSet.reps : 10,
          completed: false,
        };
        return { ...ex, sets: [...ex.sets, newSet] };
      }),
    };
    setSelectedRoutine(updated);
    updateRoutineMutation.mutate(updated);
  };

  const handleRemoveExercise = (exerciseId: string) => {
    if (!selectedRoutine) return;
    Alert.alert(
      'Eliminar ejercicio',
      '¿Estás seguro de eliminar este ejercicio de la rutina?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            const updated: WorkoutRoutine = {
              ...selectedRoutine,
              exercises: selectedRoutine.exercises.filter((ex) => ex.id !== exerciseId),
            };
            setSelectedRoutine(updated);
            updateRoutineMutation.mutate(updated);
          },
        },
      ]
    );
  };

  const handleUpdateSet = (
    exerciseId: string,
    setNum: number,
    field: 'kg' | 'reps',
    val: number
  ) => {
    if (!selectedRoutine) return;
    const updated: WorkoutRoutine = {
      ...selectedRoutine,
      exercises: selectedRoutine.exercises.map((ex) => {
        if (ex.id !== exerciseId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.setNumber === setNum ? { ...s, [field]: val } : s
          ),
        };
      }),
    };
    setSelectedRoutine(updated);
    // Guardamos de forma diferida para no spamear por cada tecla pulsada
    updateRoutineMutation.mutate(updated);
  };

  const handleCreateNewRoutine = async () => {
    if (!newRoutineName.trim()) {
      Alert.alert('Nombre requerido', 'Por favor ingresa un nombre para tu rutina.');
      return;
    }
    const newRoutine: Omit<WorkoutRoutine, 'id'> = {
      name: newRoutineName.trim(),
      description: newRoutineDesc.trim() || 'Rutina personalizada FitLife+',
      exercises: newRoutinePendingExercises,
    };

    const created = await exerciseRoutinesService.createRoutine(newRoutine).catch((e: Error) => {
      Alert.alert('Error al guardar', e.message);
      return null;
    });

    if (created) {
      queryClient.invalidateQueries({ queryKey: ['workout_routines'] });
      setNewRoutineName('');
      setNewRoutineDesc('');
      setNewRoutinePendingExercises([]);
      setNewRoutineModalOpen(false);
      setSelectedRoutine(created);
      Alert.alert('Rutina guardada', `"${created.name}" se ha guardado y estará disponible en tus próximas sesiones.`);
    }
  };

  const handleDeleteRoutine = (routine: WorkoutRoutine) => {
    Alert.alert(
      'Eliminar rutina',
      `¿Deseas eliminar "${routine.name}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteRoutineMutation.mutate(routine.id),
        },
      ]
    );
  };


  // VISTA 1: EJECUCIÓN/DETALLE DE RUTINA
  if (selectedRoutine) {
    return (
      <View style={[styles.routineDetailContainer, { backgroundColor: colors.background }]}>
        {/* Cabecera del Workout */}
        <View style={[styles.routineHeader, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.routineHeaderTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {selectedRoutine.name}
            </Text>
            <Text style={[styles.routineHeaderSubtitle, { color: colors.textSecondary }]}>
              {selectedRoutine.exercises.length} ejercicios registrados
            </Text>
          </View>
          <TouchableOpacity
            style={styles.closeDetailButton}
            onPress={() => setSelectedRoutine(null)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[styles.closeDetailText, { color: colors.textSecondary }]}>✕ Salir</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.routineDetailScroll}>
          {selectedRoutine.exercises.length === 0 ? (
            <View style={[styles.emptyWorkoutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ marginBottom: 12 }}>
                <Icon name="dumbbell" size={32} color={colors.primary} />
              </View>
              <Text style={[styles.emptyWorkoutTitle, { color: colors.textPrimary }]}>
                Rutina sin ejercicios todavía
              </Text>
              <Text style={[styles.emptyWorkoutDesc, { color: colors.textSecondary }]}>
                Toca el botón "+ Agregar Ejercicio" abajo para buscar en el catálogo con demostraciones en video y añadir tus movimientos favoritos.
              </Text>
              <TouchableOpacity
                style={[styles.addExerciseMainBtn, { backgroundColor: colors.primary }]}
                onPress={() => openExercisePicker('active')}
                activeOpacity={0.8}
              >
                <Text style={[styles.addExerciseMainBtnText, { color: colors.textInverse }]}>
                  + Buscar y Agregar Ejercicio
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            selectedRoutine.exercises.map((ex) => (
              <View
                key={ex.id}
                style={[styles.exerciseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.exerciseCardHeader}>
                  <View style={styles.exerciseNameRow}>
                    {ex.gifUrl ? (
                      <Image
                        source={{ uri: ex.gifUrl }}
                        style={styles.exerciseCardThumb}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.exerciseIconBadge, { backgroundColor: colors.surfaceSecondary }]}>
                        <Icon name="dumbbell" size={16} color={colors.textSecondary} />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.exerciseTitleName, { color: colors.textPrimary }]}>
                        {ex.name}
                      </Text>
                      <Text style={[styles.exerciseMuscleBadgeText, { color: colors.textSecondary }]}>
                        {ex.muscleGroup.toUpperCase()} • {ex.equipment || 'Libre'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.headerExerciseActions}>
                    {Boolean(ex.gifUrl) && (
                      <TouchableOpacity
                        style={[styles.videoBtnMini, { backgroundColor: colors.surfaceSecondary }]}
                        onPress={() => {
                          setDetailExercise({
                            id: ex.id,
                            slug: ex.id,
                            name: ex.name,
                            muscle: ex.muscleGroup,
                            equipment: ex.equipment,
                            instructions: ex.instructions || ['Ejecuta con técnica controlada.'],
                            gifUrl: ex.gifUrl || '',
                          });
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Icon name="play" size={10} color={colors.primary} />
                          <Text style={[styles.videoBtnMiniText, { color: colors.primary }]}>Técnica</Text>
                        </View>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => handleRemoveExercise(ex.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Icon name="trash" size={15} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                {Boolean(ex.notes) && (
                  <Text style={[styles.exerciseNotes, { color: colors.textSecondary }]}>
                    {ex.notes}
                  </Text>
                )}

                <View style={styles.restTimerRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Icon name="timer" size={13} color={colors.textSecondary} />
                    <Text style={[styles.restTimerText, { color: colors.textSecondary }]}>
                      {ex.restTimer}
                    </Text>
                  </View>
                </View>

                {/* Tabla de Series: SET | KG | REPS | ✓ */}
                <View style={styles.setsTable}>
                  <View style={styles.setsTableHeader}>
                    <Text style={[styles.setsTableColHeader, { width: 44, color: colors.textSecondary }]}>SET</Text>
                    <Text style={[styles.setsTableColHeader, { flex: 1, color: colors.textSecondary }]}>KG</Text>
                    <Text style={[styles.setsTableColHeader, { flex: 1, color: colors.textSecondary }]}>REPS</Text>
                    <Text style={[styles.setsTableColHeader, { width: 34, color: colors.textSecondary }]}>✓</Text>
                  </View>

                  {ex.sets.map((s) => (
                    <View key={s.setNumber} style={styles.setRow}>
                      <View style={[styles.setNumberBadge, { backgroundColor: colors.surfaceSecondary }]}>
                        <Text style={[styles.setNumberText, { color: colors.textPrimary }]}>{s.setNumber}</Text>
                      </View>

                      <TextInput
                        style={[
                          styles.setInputBox,
                          {
                            backgroundColor: colors.surfaceSecondary,
                            color: colors.textPrimary,
                            borderColor: colors.border,
                          },
                        ]}
                        value={String(s.kg)}
                        keyboardType="numeric"
                        onChangeText={(val) =>
                          handleUpdateSet(
                            ex.id,
                            s.setNumber,
                            'kg',
                            parseFloat(val) || 0
                          )
                        }
                      />

                      <TextInput
                        style={[
                          styles.setInputBox,
                          {
                            backgroundColor: colors.surfaceSecondary,
                            color: colors.textPrimary,
                            borderColor: colors.border,
                          },
                        ]}
                        value={String(s.reps)}
                        keyboardType="numeric"
                        onChangeText={(val) =>
                          handleUpdateSet(
                            ex.id,
                            s.setNumber,
                            'reps',
                            parseInt(val, 10) || 0
                          )
                        }
                      />

                      <TouchableOpacity
                        style={[
                          styles.checkSetButton,
                          { backgroundColor: colors.surfaceSecondary },
                          s.completed && [styles.checkSetButtonActive, { backgroundColor: colors.primary }],
                        ]}
                        onPress={() => {
                          const updated = {
                            ...selectedRoutine,
                            exercises: selectedRoutine.exercises.map((item) =>
                              item.id === ex.id
                               ? {
                                    ...item,
                                    sets: item.sets.map((setObj) =>
                                      setObj.setNumber === s.setNumber
                                        ? { ...setObj, completed: !setObj.completed }
                                        : setObj
                                    ),
                                  }
                                : item
                            ),
                          };
                          setSelectedRoutine(updated);
                        }}
                      >
                        <Text
                          style={[
                            styles.checkSetText,
                            { color: colors.textSecondary },
                            s.completed && [styles.checkSetTextActive, { color: colors.textInverse }],
                          ]}
                        >
                          ✓
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                {/* Botón "+ Add Set" */}
                <TouchableOpacity
                  style={[styles.addSetButton, { backgroundColor: colors.surfaceSecondary }]}
                  onPress={() => handleAddSet(ex.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.addSetButtonText, { color: colors.textPrimary }]}>+ Add Set</Text>
                </TouchableOpacity>
              </View>
            ))
          )}

          {/* Botón "+ Agregar Ejercicio a la Rutina" */}
          {selectedRoutine.exercises.length > 0 && (
            <TouchableOpacity
              style={[
                styles.addExerciseToWorkoutBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                },
              ]}
              onPress={() => openExercisePicker('active')}
              activeOpacity={0.8}
            >
              <Text style={[styles.addExerciseToWorkoutText, { color: colors.primary }]}>
                + Agregar Ejercicio a la Sesión
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.finishWorkoutButton, { backgroundColor: colors.primary }]}
            onPress={() => {
              Alert.alert(
                '¡Entrenamiento Finalizado!',
                `Has completado tu sesión de ${selectedRoutine.name}.\n¡Excelente trabajo!`
              );
              setSelectedRoutine(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.finishWorkoutText, { color: colors.textInverse }]}>
              Terminar Entrenamiento
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Renderizado de Modales auxiliares */}
        {renderExercisePickerModal()}
        {renderExerciseDetailModal()}
      </View>
    );
  }

  // VISTA 2: HUB PRINCIPAL DE ENTRENAMIENTO
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Cabecera */}
      <View style={[styles.topWorkoutBar, { borderBottomColor: colors.border }]}>
        <Text style={[styles.workoutMainTitle, { color: colors.textPrimary }]}>Ejercicio</Text>
        <TouchableOpacity
          onPress={() => refetchRoutines()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.syncHistoryIcon, { color: colors.textMuted }]}>↻</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Botón sesión libre */}
        <TouchableOpacity
          style={[
            styles.startEmptyButton,
            {
              backgroundColor: colors.surfaceSecondary,
              borderColor: colors.border,
            },
          ]}
          onPress={async () => {
            const freeWorkout: Omit<WorkoutRoutine, 'id'> = {
              name: 'Entrenamiento Libre',
              description: `Sesión iniciada el ${new Date().toLocaleDateString('es-MX')}`,
              exercises: [],
            };
            const created = await exerciseRoutinesService.createRoutine(freeWorkout).catch(() => null);
            if (created) {
              queryClient.invalidateQueries({ queryKey: ['workout_routines'] });
              setSelectedRoutine(created);
            }
          }}
          activeOpacity={0.8}

        >
          <Text style={[styles.startEmptyPlus, { color: colors.primary }]}>+ </Text>
          <Text style={[styles.startEmptyText, { color: colors.textPrimary }]}>Start Empty Workout</Text>
        </TouchableOpacity>

        {/* Sección Mis Rutinas */}
        <View style={styles.routinesSectionHeader}>
          <Text style={[styles.routinesHeading, { color: colors.textPrimary }]}>Mis Rutinas</Text>
          <TouchableOpacity
            onPress={() => {
              setNewRoutinePendingExercises([]);
              setNewRoutineModalOpen(true);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={[{ fontSize: 24, fontWeight: '300' }, { color: colors.textSecondary }]}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Botones Nueva Rutina y Explorar */}
        <View style={styles.routineActionsRow}>
          <TouchableOpacity
            style={[
              styles.routineActionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {
              setNewRoutinePendingExercises([]);
              setNewRoutineModalOpen(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.routineActionText, { color: colors.textPrimary }]}>Nueva Rutina</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.routineActionBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            onPress={() => openExercisePicker('explore')}
            activeOpacity={0.8}
          >
            <Text style={[styles.routineActionText, { color: colors.textPrimary }]}>Explorar Ejercicios</Text>
          </TouchableOpacity>
        </View>

        {/* Listado de Rutinas */}
        {isLoadingRoutines ? (
          <View style={{ alignItems: 'center', paddingTop: 32 }}>
            <ActivityIndicator color={colors.textMuted} />
            <Text style={[{ marginTop: 10, fontSize: 13 }, { color: colors.textMuted }]}>Cargando rutinas...</Text>
          </View>
        ) : routines.length === 0 ? (
          <View style={[styles.emptyRoutinesContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.emptyIconBadge, { backgroundColor: colors.surfaceSecondary }]}>
              <Text style={{ fontSize: 28 }}>◈</Text>
            </View>
            <Text style={[styles.emptyRoutinesTitle, { color: colors.textPrimary }]}>
              Sin rutinas guardadas
            </Text>
            <Text style={[styles.emptyRoutinesSubtitle, { color: colors.textSecondary }]}>
              Crea tu primera rutina o inicia un entrenamiento libre. Todo quedará guardado para reutilizarlo cuando quieras.
            </Text>

            <View style={styles.emptyRoutinesButtons}>
              <TouchableOpacity
                style={[styles.emptyCreateBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setNewRoutinePendingExercises([]);
                  setNewRoutineModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.emptyCreateBtnText, { color: colors.textInverse }]}>+ Crear Rutina</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.emptyExploreBtn, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
                onPress={() => openExercisePicker('explore')}
                activeOpacity={0.8}
              >
                <Text style={[styles.emptyExploreBtnText, { color: colors.textPrimary }]}>
                  Ver Catálogo
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.routinesList}>
            {routines.map((routine) => (
              <View
                key={routine.id}
                style={[
                  styles.routineCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => setSelectedRoutine(routine)}
                  activeOpacity={0.8}
                >
                  <View style={styles.routineCardTop}>
                    <Text style={[styles.routineCardTitle, { color: colors.textPrimary }]}>{routine.name}</Text>
                    <Text style={[styles.routineExerciseCount, { color: colors.textSecondary }]}>
                      {routine.exercises.length} ejercicios
                    </Text>
                  </View>
                  {Boolean(routine.description) && (
                    <Text style={[styles.routineCardDesc, { color: colors.textSecondary }]} numberOfLines={1}>
                      {routine.description}
                    </Text>
                  )}

                  <View style={[styles.routineCardFooter, { borderTopColor: colors.border }]}>
                    <Text style={[styles.startRoutinePrompt, { color: colors.textSecondary }]}>
                      Toca para iniciar ›
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleDeleteRoutine(routine)}
                      hitSlop={{ top: 8, bottom: 8, left: 16, right: 8 }}
                    >
                      <Text style={{ fontSize: 13, color: colors.danger }}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modales */}
      {renderExercisePickerModal()}
      {renderExerciseDetailModal()}
      {renderNewRoutineModal()}
    </View>
  );


  // --- SUB-COMPONENTES MODALES ---

  // 1. MODAL SELECTOR / CATÁLOGO DE EJERCICIOS (Búsqueda + Filtros por Músculo + Mini-GIFs)
  function renderExercisePickerModal() {
    return (
      <Modal
        visible={isExercisePickerOpen}
        animationType="slide"
        onRequestClose={() => setIsExercisePickerOpen(false)}
      >
        <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.pickerHeader, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pickerTitle, { color: colors.textPrimary }]}>Catálogo de Ejercicios</Text>
              <Text style={[styles.pickerSubtitle, { color: colors.textSecondary }]}>
                {pickerTarget === 'active'
                  ? 'Selecciona para agregar a tu rutina activa'
                  : pickerTarget === 'new'
                  ? 'Selecciona para agregar a la nueva rutina'
                  : 'Explora técnica y videos de ejercicios'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setIsExercisePickerOpen(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={[styles.pickerCloseText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Barra de Búsqueda */}
          <View style={styles.pickerSearchBox}>
            <TextInput
              style={[
                styles.pickerSearchInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              placeholder="Buscar ejercicio (press, curl, sentadilla...)"
              placeholderTextColor={colors.textMuted}
              value={pickerSearchQuery}
              onChangeText={setPickerSearchQuery}
            />
            {Boolean(pickerSearchQuery) && (
              <TouchableOpacity
                style={styles.pickerSearchClear}
                onPress={() => setPickerSearchQuery('')}
              >
                <Text style={{ color: colors.textMuted }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Chips de Selección por Grupo Muscular */}
          <View style={styles.musclesChipsContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.musclesChipsScroll}>
              <TouchableOpacity
                style={[
                  styles.muscleChip,
                  { backgroundColor: colors.surfaceSecondary },
                  pickerSelectedMuscle === null && [styles.muscleChipActive, { backgroundColor: colors.primary }],
                ]}
                onPress={() => setPickerSelectedMuscle(null)}
              >
                <Text
                  style={[
                    styles.muscleChipText,
                    { color: colors.textSecondary },
                    pickerSelectedMuscle === null && [styles.muscleChipTextActive, { color: colors.textInverse }],
                  ]}
                >
                  Todos
                </Text>
              </TouchableOpacity>

              {EXERCISE_MUSCLES.map((m) => {
                const isSelected = pickerSelectedMuscle === m.muscle;
                return (
                  <TouchableOpacity
                    key={m.muscle}
                    style={[
                      styles.muscleChip,
                      { backgroundColor: colors.surfaceSecondary },
                      isSelected && [styles.muscleChipActive, { backgroundColor: colors.primary }],
                    ]}
                    onPress={() => setPickerSelectedMuscle(isSelected ? null : m.muscle)}
                  >
                    <Text
                      style={[
                        styles.muscleChipText,
                        { color: colors.textSecondary },
                        isSelected && [styles.muscleChipTextActive, { color: colors.textInverse }],
                      ]}
                    >
                      {m.nameEs}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Listado de Ejercicios */}
          {isLoadingCatalog ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                Cargando ejercicios...
              </Text>
            </View>
          ) : catalogExercises.length === 0 ? (
            <View style={styles.emptySearchResults}>
              <View style={{ marginBottom: 12 }}>
                <Icon name="search" size={32} color={colors.textSecondary} />
              </View>
              <Text style={[styles.emptySearchTitle, { color: colors.textPrimary }]}>
                No se encontraron ejercicios
              </Text>
              <Text style={[styles.emptySearchSubtitle, { color: colors.textSecondary }]}>
                Intenta con otro término de búsqueda o selecciona otro grupo muscular.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.catalogList}>
              {catalogExercises.map((ex) => (
                <View
                  key={ex.id}
                  style={[
                    styles.catalogItemCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.catalogItemThumbWrapper}
                    onPress={() => setDetailExercise(ex)}
                    activeOpacity={0.8}
                  >
                    <Image
                      source={{ uri: ex.gifUrl }}
                      style={styles.catalogItemThumb}
                      resizeMode="cover"
                    />
                    <View style={styles.playOverlayBadge}>
                      <Icon name="play" size={10} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>

                  <View style={styles.catalogItemInfo}>
                    <Text style={[styles.catalogItemName, { color: colors.textPrimary }]} numberOfLines={2}>
                      {ex.name}
                    </Text>
                    <View style={styles.catalogItemBadges}>
                      <View style={[styles.badgeTag, { backgroundColor: colors.surfaceSecondary }]}>
                        <Text style={[styles.badgeTagText, { color: colors.textSecondary }]}>
                          {ex.muscle}
                        </Text>
                      </View>
                      {Boolean(ex.equipment) && (
                        <View style={[styles.badgeTag, { backgroundColor: colors.surfaceSecondary }]}>
                          <Text style={[styles.badgeTagText, { color: colors.textSecondary }]}>
                            {ex.equipment}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.catalogCardActions}>
                      <TouchableOpacity
                        style={[styles.previewBtn, { backgroundColor: colors.surfaceSecondary }]}
                        onPress={() => setDetailExercise(ex)}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Icon name="play" size={10} color={colors.textPrimary} />
                          <Text style={[styles.previewBtnText, { color: colors.textPrimary }]}>
                            Ver Técnica
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.addExBtn, { backgroundColor: colors.primary }]}
                        onPress={() => handleAddExerciseFromCatalog(ex)}
                      >
                        <Text style={[styles.addExBtnText, { color: colors.textInverse }]}>
                          + Agregar
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    );
  }

  // 2. MODAL DE VIDEO / GIF INTRODUCTORIO Y TÉCNICA PASO A PASO
  function renderExerciseDetailModal() {
    if (!detailExercise) return null;

    return (
      <Modal
        visible={Boolean(detailExercise)}
        animationType="slide"
        onRequestClose={() => setDetailExercise(null)}
      >
        <View style={[styles.detailModalContainer, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View style={[styles.detailHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailHeaderTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {detailExercise.name}
            </Text>
            <TouchableOpacity
              onPress={() => setDetailExercise(null)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={[styles.detailCloseText, { color: colors.textSecondary }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.detailScroll}>
            {/* Reproductor de Video / GIF Demostrativo en Bucle */}
            <View style={[styles.gifPlayerBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Image
                source={{ uri: detailExercise.gifUrl }}
                style={styles.gifPlayerImage}
                resizeMode="contain"
              />
              <View style={[styles.videoBadgeTag, { backgroundColor: colors.primary }]}>
                <Text style={[styles.videoBadgeTagText, { color: colors.textInverse }]}>
                  DEMOSTRACIÓN EN VIVO
                </Text>
              </View>
            </View>

            {/* Badges de Anatomía y Equipamiento */}
            <View style={styles.detailMetaRow}>
              <View style={[styles.detailBadge, { backgroundColor: colors.surfaceSecondary }]}>
                <Text style={[styles.detailBadgeLabel, { color: colors.textSecondary }]}>Músculo Objetivo:</Text>
                <Text style={[styles.detailBadgeValue, { color: colors.textPrimary }]}>
                  {detailExercise.muscle.toUpperCase()}
                </Text>
              </View>
              {Boolean(detailExercise.equipment) && (
                <View style={[styles.detailBadge, { backgroundColor: colors.surfaceSecondary }]}>
                  <Text style={[styles.detailBadgeLabel, { color: colors.textSecondary }]}>Equipamiento:</Text>
                  <Text style={[styles.detailBadgeValue, { color: colors.textPrimary }]}>
                    {detailExercise.equipment}
                  </Text>
                </View>
              )}
            </View>

            {/* Instrucciones paso a paso */}
            <View style={[styles.instructionsBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                <Icon name="activity" size={14} color={colors.textPrimary} />
                <Text style={[styles.instructionsHeading, { color: colors.textPrimary, marginBottom: 0 }]}>
                  Técnica e Instrucciones
                </Text>
              </View>

              {detailExercise.instructions && detailExercise.instructions.length > 0 ? (
                detailExercise.instructions.map((step, idx) => (
                  <View key={idx} style={styles.instructionStepRow}>
                    <View style={[styles.instructionStepBadge, { backgroundColor: colors.surfaceSecondary }]}>
                      <Text style={[styles.instructionStepNum, { color: colors.primary }]}>{idx + 1}</Text>
                    </View>
                    <Text style={[styles.instructionStepText, { color: colors.textPrimary }]}>
                      {step}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.noInstructionsText, { color: colors.textSecondary }]}>
                  Mantén una postura firme, contrae el abdomen y ejecuta el rango completo de movimiento controlando la fase excéntrica.
                </Text>
              )}
            </View>
          </ScrollView>

          {/* Barra inferior para agregar el ejercicio */}
          <View style={[styles.detailBottomBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <TouchableOpacity
              style={[styles.detailAddBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                const exToAdd = detailExercise;
                setDetailExercise(null);
                handleAddExerciseFromCatalog(exToAdd);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.detailAddBtnText, { color: colors.textInverse }]}>
                + Agregar este Ejercicio a mi Rutina
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  // 3. MODAL CREAR NUEVA RUTINA (Permite agregar ejercicios desde el catálogo)
  function renderNewRoutineModal() {
    return (
      <Modal
        visible={newRoutineModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNewRoutineModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>+ Nueva Rutina</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Crea tu bloque de entrenamiento personalizado
            </Text>

            <TextInput
              style={[
                styles.routineInput,
                {
                  backgroundColor: colors.surfaceSecondary,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              placeholder="Ej. Día 1: Pecho y Tríceps"
              placeholderTextColor={colors.textMuted}
              value={newRoutineName}
              onChangeText={setNewRoutineName}
            />

            <TextInput
              style={[
                styles.routineInput,
                {
                  height: 60,
                  backgroundColor: colors.surfaceSecondary,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              placeholder="Descripción o enfoque (opcional)"
              placeholderTextColor={colors.textMuted}
              multiline
              value={newRoutineDesc}
              onChangeText={setNewRoutineDesc}
            />

            {/* Ejercicios seleccionados para la nueva rutina */}
            <View style={styles.pendingExercisesHeader}>
              <Text style={[styles.pendingExercisesTitle, { color: colors.textPrimary }]}>
                Ejercicios ({newRoutinePendingExercises.length})
              </Text>
              <TouchableOpacity
                onPress={() => openExercisePicker('new')}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text style={[styles.addExLink, { color: colors.primary }]}>+ Buscar en catálogo</Text>
              </TouchableOpacity>
            </View>

            {newRoutinePendingExercises.length > 0 && (
              <ScrollView style={styles.pendingList}>
                {newRoutinePendingExercises.map((p, idx) => (
                  <View key={p.id} style={[styles.pendingItemRow, { borderBottomColor: colors.border }]}>
                    <Text style={[styles.pendingItemName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {idx + 1}. {p.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setNewRoutinePendingExercises((prev) => prev.filter((item) => item.id !== p.id));
                      }}
                    >
                      <Text style={{ color: colors.textMuted }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancelar"
                variant="secondary"
                onPress={() => setNewRoutineModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Guardar Rutina"
                variant="primary"
                onPress={handleCreateNewRoutine}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    );
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topWorkoutBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1C1C1E',
  },
  workoutTitleWithChevron: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workoutMainTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  workoutChevron: {
    fontSize: 18,
    color: '#8E8E93',
  },
  topWorkoutRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  syncHistoryIcon: {
    fontSize: 18,
  },
  proBadge: {
    backgroundColor: '#F5BA13',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#000000',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },

  // Start Empty Workout Button
  startEmptyButton: {
    backgroundColor: '#1C1C1E',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  startEmptyPlus: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  startEmptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Routines Header
  routinesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  routinesHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  folderPlusIcon: {
    fontSize: 18,
  },
  routineActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  routineActionBtn: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  routineActionIcon: {
    fontSize: 16,
  },
  routineActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Estado vacío para rutinas
  emptyRoutinesContainer: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 24,
  },
  emptyIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyBadgeIcon: {
    fontSize: 30,
  },
  emptyRoutinesTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyRoutinesSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyRoutinesButtons: {
    width: '100%',
    gap: 10,
  },
  emptyCreateBtn: {
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  emptyCreateBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptyExploreBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyExploreBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Rutinas Cards
  routinesList: {
    gap: 12,
  },
  routineCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262629',
  },
  routineCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  routineCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  routineExerciseCount: {
    fontSize: 12,
    color: '#F5BA13',
    fontWeight: '600',
  },
  routineCardDesc: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 10,
  },
  routineCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
    paddingTop: 8,
  },
  startRoutinePrompt: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8E8E93',
  },

  // DETALLE DE RUTINA / WORKOUT ACTIVO
  routineDetailContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  routineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1C1C1E',
  },
  routineHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  routineHeaderSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeDetailButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  closeDetailText: {
    fontSize: 14,
    fontWeight: '700',
  },
  routineDetailScroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 16,
  },
  emptyWorkoutCard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyWorkoutIcon: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyWorkoutTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  emptyWorkoutDesc: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 18,
  },
  addExerciseMainBtn: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 14,
  },
  addExerciseMainBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  exerciseCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262629',
  },
  exerciseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  exerciseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  exerciseCardThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  exerciseIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseIconText: {
    fontSize: 16,
  },
  exerciseTitleName: {
    fontSize: 15,
    fontWeight: '700',
  },
  exerciseMuscleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  headerExerciseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  videoBtnMini: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  videoBtnMiniText: {
    fontSize: 11,
    fontWeight: '700',
  },
  removeExText: {
    fontSize: 14,
  },
  exerciseNotes: {
    fontSize: 12,
    marginBottom: 6,
  },
  restTimerRow: {
    marginBottom: 10,
  },
  restTimerText: {
    fontSize: 12,
    fontWeight: '500',
  },
  setsTable: {
    marginBottom: 10,
  },
  setsTableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  setsTableColHeader: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 8,
  },
  setNumberBadge: {
    width: 44,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumberText: {
    fontSize: 13,
    fontWeight: '700',
  },
  setInputBox: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    borderWidth: 1,
  },
  checkSetButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkSetButtonActive: {},
  checkSetText: {
    fontSize: 14,
    fontWeight: '900',
  },
  checkSetTextActive: {},
  addSetButton: {
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addSetButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  addExerciseToWorkoutBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginTop: 6,
  },
  addExerciseToWorkoutText: {
    fontSize: 14,
    fontWeight: '700',
  },
  finishWorkoutButton: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  finishWorkoutText: {
    fontSize: 15,
    fontWeight: '700',
  },

  // MODAL SELECTOR DE EJERCICIOS
  pickerContainer: {
    flex: 1,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  pickerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  pickerCloseText: {
    fontSize: 20,
    fontWeight: '700',
  },
  pickerSearchBox: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    position: 'relative',
  },
  pickerSearchInput: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    borderWidth: 1,
  },
  pickerSearchClear: {
    position: 'absolute',
    right: 28,
    top: 22,
  },
  musclesChipsContainer: {
    paddingVertical: 8,
  },
  musclesChipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  muscleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  muscleChipActive: {},
  muscleChipIcon: {
    fontSize: 14,
  },
  muscleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  muscleChipTextActive: {
    fontWeight: '700',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
  },
  emptySearchResults: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 10,
  },
  emptySearchTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySearchSubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  catalogList: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 12,
  },
  catalogItemCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    alignItems: 'center',
  },
  catalogItemThumbWrapper: {
    position: 'relative',
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
  },
  catalogItemThumb: {
    width: '100%',
    height: '100%',
  },
  playOverlayBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 8,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlayText: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  catalogItemInfo: {
    flex: 1,
  },
  catalogItemName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  catalogItemBadges: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  badgeTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeTagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  catalogCardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  previewBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  previewBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  addExBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addExBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // MODAL DEMOSTRACIÓN DETALLE / GIF PLAYER
  detailModalContainer: {
    flex: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  detailHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
    marginRight: 12,
  },
  detailCloseText: {
    fontSize: 20,
    fontWeight: '700',
  },
  detailScroll: {
    padding: 16,
    paddingBottom: 100,
    gap: 16,
  },
  gifPlayerBox: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    height: 270,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gifPlayerImage: {
    width: '100%',
    height: '100%',
  },
  videoBadgeTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  videoBadgeTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  detailMetaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailBadge: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
  },
  detailBadgeLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  detailBadgeValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  instructionsBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  instructionsHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  instructionStepRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  instructionStepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  instructionStepNum: {
    fontSize: 12,
    fontWeight: '800',
  },
  instructionStepText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  noInstructionsText: {
    fontSize: 13,
    lineHeight: 18,
  },
  detailBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    borderTopWidth: 1,
  },
  detailAddBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  detailAddBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },

  // MODAL NUEVA RUTINA
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    marginBottom: 16,
  },
  routineInput: {
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  pendingExercisesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    marginTop: 4,
  },
  pendingExercisesTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  addExLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  pendingList: {
    maxHeight: 110,
    marginBottom: 14,
  },
  pendingItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  pendingItemName: {
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
});
