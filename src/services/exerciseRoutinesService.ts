import { supabase } from '../api/supabase/client';
import { WorkoutRoutine } from '../types/exercise';

// ============================================================
// Servicio de Rutinas de Ejercicio — Supabase
// ============================================================

export const exerciseRoutinesService = {
  /**
   * Carga todas las rutinas del usuario autenticado.
   */
  async fetchRoutines(): Promise<WorkoutRoutine[]> {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) throw new Error('Usuario no autenticado.');

    const { data, error } = await supabase
      .from('workout_routines')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description ?? '',
      exercises: (row.exercises as WorkoutRoutine['exercises']) ?? [],
    }));
  },

  /**
   * Guarda una nueva rutina en Supabase.
   * Devuelve la rutina con el ID generado por la BD.
   */
  async createRoutine(
    routine: Omit<WorkoutRoutine, 'id'>
  ): Promise<WorkoutRoutine> {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) throw new Error('Usuario no autenticado.');

    const { data, error } = await supabase
      .from('workout_routines')
      .insert({
        user_id: user.id,
        name: routine.name,
        description: routine.description ?? '',
        exercises: routine.exercises,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      description: data.description ?? '',
      exercises: (data.exercises as WorkoutRoutine['exercises']) ?? [],
    };
  },

  /**
   * Actualiza una rutina existente (nombre, descripción y/o ejercicios).
   */
  async updateRoutine(routine: WorkoutRoutine): Promise<void> {
    const { error } = await supabase
      .from('workout_routines')
      .update({
        name: routine.name,
        description: routine.description,
        exercises: routine.exercises,
      })
      .eq('id', routine.id);

    if (error) throw new Error(error.message);
  },

  /**
   * Elimina una rutina por ID.
   */
  async deleteRoutine(routineId: string): Promise<void> {
    const { error } = await supabase
      .from('workout_routines')
      .delete()
      .eq('id', routineId);

    if (error) throw new Error(error.message);
  },
};
