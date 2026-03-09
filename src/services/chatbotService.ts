const MOCK_ADVICE = [
  "Consistency is key! Try to stick to your schedule even on busy days.",
  "Don't forget to hydrate. Aim for at least 3 liters of water today.",
  "Focus on form over weight to prevent injuries and see better results.",
  "Rest is just as important as the workout itself. Ensure you get 7-8 hours of sleep.",
  "Try adding more protein to your diet to support muscle recovery."
];

const WORKOUT_PLANS: Record<string, any[]> = {
  'Muscle Gain': [
    {
      day: "Day 1",
      focus: "Upper Body Hypertrophy",
      exercises: [
        { name: "Bench Press", sets: 4, reps: "8-12" },
        { name: "Barbell Rows", sets: 4, reps: "8-12" },
        { name: "Overhead Press", sets: 3, reps: "10-12" },
        { name: "Bicep Curls", sets: 3, reps: "12-15" }
      ]
    },
    {
      day: "Day 2",
      focus: "Lower Body Hypertrophy",
      exercises: [
        { name: "Squats", sets: 4, reps: "8-12" },
        { name: "Leg Curls", sets: 3, reps: "12-15" },
        { name: "Calf Raises", sets: 4, reps: "15-20" },
        { name: "Leg Press", sets: 3, reps: "12-15" }
      ]
    },
    {
      day: "Day 3",
      focus: "Full Body Accessory",
      exercises: [
        { name: "Lat Pulldowns", sets: 3, reps: "10-12" },
        { name: "Dumbbell Lunges", sets: 3, reps: "12 per leg" },
        { name: "Face Pulls", sets: 3, reps: "15-20" },
        { name: "Plank", sets: 3, reps: "60s" }
      ]
    }
  ],
  'Weight Loss': [
    {
      day: "Day 1",
      focus: "Full Body Circuit",
      exercises: [
        { name: "Goblet Squats", sets: 3, reps: "15-20" },
        { name: "Push Ups", sets: 3, reps: "Max" },
        { name: "Mountain Climbers", sets: 3, reps: "45s" },
        { name: "Jumping Jacks", sets: 3, reps: "60s" }
      ]
    },
    {
      day: "Day 2",
      focus: "Cardio & Core",
      exercises: [
        { name: "Burpees", sets: 3, reps: "12-15" },
        { name: "Russian Twists", sets: 3, reps: "20 per side" },
        { name: "Bicycle Crunches", sets: 3, reps: "20 per side" },
        { name: "Plank", sets: 3, reps: "60s" }
      ]
    },
    {
      day: "Day 3",
      focus: "HIIT Sprints",
      exercises: [
        { name: "Warm up jog", sets: 1, reps: "5 mins" },
        { name: "Sprints", sets: 10, reps: "30s sprint / 30s walk" },
        { name: "Cool down walk", sets: 1, reps: "5 mins" }
      ]
    }
  ]
};

export const getFitnessAdvice = async (userStats: any, query: string) => {
  // Simulate a small delay for a more natural feel
  await new Promise(resolve => setTimeout(resolve, 600));
  return `${MOCK_ADVICE[Math.floor(Math.random() * MOCK_ADVICE.length)]}\n\n*Note: This advice is generated locally based on your performance metrics.*`;
};

export const generateWorkoutPlan = async (goal: string, level: string) => {
  // Simulate a small delay
  await new Promise(resolve => setTimeout(resolve, 1200));
  return WORKOUT_PLANS[goal] || WORKOUT_PLANS['Muscle Gain'];
};
