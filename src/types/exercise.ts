// src/types/exercise.ts

export interface ApiExercise {
  id: string;
  slug: string;
  name: string;
  muscle: string;
  bodyPart?: string;
  equipment?: string;
  category?: string;
  secondaryMuscles?: string[];
  instructions?: string[];
  gifUrl: string;
}

export interface ApiMuscleInfo {
  muscle: string;
  nameEs: string;
  category: 'Upper Body' | 'Lower Body' | 'Core & Other';
  icon: string;
  count?: number;
  endpoint?: string;
}

export interface ExerciseSet {
  setNumber: number;
  kg: number;
  reps: number;
  completed?: boolean;
}

export interface ExerciseItem {
  id: string;
  name: string;
  muscleGroup: string;
  notes?: string;
  restTimer: string;
  sets: ExerciseSet[];
  gifUrl?: string;
  instructions?: string[];
  equipment?: string;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  description: string;
  exercises: ExerciseItem[];
}
