export interface DailyStat {
  date: string;
  steps: number;
  calories: number;
}

export interface WorkoutRecord {
  id: string;
  name: string;
  type: 'cardio' | 'strength' | 'flexibility' | 'other';
  duration: number;
  calories: number;
  timestamp: string;
}

export interface UserStats {
  name: string;
  steps: number;
  calories: number;
  activeMinutes: number;
  weight: number;
  height: number;
  age: number;
  gender: string;
  waterIntake: number;
}

export interface WorkoutExercise {
  name: string;
  sets: number;
  reps: string;
}

export interface WorkoutDay {
  day: string;
  focus: string;
  exercises: WorkoutExercise[];
}
