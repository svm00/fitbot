/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';
import { getFitnessAdvice, generateWorkoutPlan } from './services/chatbotService';
import { UserStats, WorkoutDay, WorkoutRecord, DailyStat } from './types';

// Helper to get last 7 days names
const getLast7Days = () => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push({
      name: days[d.getDay()],
      date: d.toISOString().split('T')[0],
      steps: 0,
      calories: 0
    });
  }
  return result;
};

const StatCard = ({ label, value, unit, color }: any) => (
  <motion.div 
    whileHover={{ y: -4 }}
    className="glass-card p-6 flex flex-col gap-4"
  >
    <div className={cn("h-1 w-12 rounded-full", color)} />
    <div>
      <p className="text-zinc-400 text-sm font-medium">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold">{value}</span>
        <span className="text-zinc-500 text-sm">{unit}</span>
      </div>
    </div>
  </motion.div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workouts' | 'coach' | 'profile'>('dashboard');
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('fitpulse_stats');
    return saved ? JSON.parse(saved) : {
      name: 'Alex',
      steps: 8432,
      calories: 2140,
      activeMinutes: 45,
      weight: 72.5,
      height: 175,
      age: 28,
      gender: 'Male',
      waterIntake: 1.5
    };
  });

  useEffect(() => {
    localStorage.setItem('fitpulse_stats', JSON.stringify(stats));
  }, [stats]);
  
  const [coachQuery, setCoachQuery] = useState('');
  const [coachResponse, setCoachResponse] = useState('');
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutDay[] | null>(null);
  const [isWorkoutLoading, setIsWorkoutLoading] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [logModalTab, setLogModalTab] = useState<'stats' | 'workout'>('stats');
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>(() => {
    const saved = localStorage.getItem('fitpulse_workouts');
    return saved ? JSON.parse(saved) : [];
  });
  const [dailyHistory, setDailyHistory] = useState<DailyStat[]>(() => {
    const saved = localStorage.getItem('fitpulse_history');
    return saved ? JSON.parse(saved) : getLast7Days();
  });

  const [logData, setLogData] = useState({
    steps: stats.steps,
    calories: stats.calories,
    activeMinutes: stats.activeMinutes,
    waterIntake: stats.waterIntake
  });

  const [newWorkout, setNewWorkout] = useState({
    name: '',
    type: 'strength' as WorkoutRecord['type'],
    duration: 30,
    calories: 200
  });

  useEffect(() => {
    localStorage.setItem('fitpulse_workouts', JSON.stringify(workouts));
  }, [workouts]);

  useEffect(() => {
    localStorage.setItem('fitpulse_history', JSON.stringify(dailyHistory));
  }, [dailyHistory]);

  useEffect(() => {
    setLogData({
      steps: stats.steps,
      calories: stats.calories,
      activeMinutes: stats.activeMinutes,
      waterIntake: stats.waterIntake
    });
  }, [stats]);

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];
    
    setStats({
      ...stats,
      ...logData
    });

    // Update daily history
    setDailyHistory(prev => {
      const existing = prev.find(h => h.date === today);
      if (existing) {
        return prev.map(h => h.date === today ? { ...h, steps: logData.steps, calories: logData.calories } : h);
      }
      return [...prev.slice(1), { date: today, steps: logData.steps, calories: logData.calories }];
    });

    setIsLogModalOpen(false);
  };

  const handleWorkoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const workout: WorkoutRecord = {
      ...newWorkout,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    setWorkouts([workout, ...workouts]);
    
    // Also update daily calories and active minutes
    setStats(prev => ({
      ...prev,
      calories: prev.calories + workout.calories,
      activeMinutes: prev.activeMinutes + workout.duration
    }));

    setIsLogModalOpen(false);
    setNewWorkout({ name: '', type: 'strength', duration: 30, calories: 200 });
  };

  const handleCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachQuery.trim()) return;
    
    setIsCoachLoading(true);
    try {
      const advice = await getFitnessAdvice(stats, coachQuery);
      setCoachResponse(advice || 'Sorry, I could not generate advice at this time.');
    } catch (error) {
      console.error(error);
      setCoachResponse('Error connecting to Pro Coach.');
    } finally {
      setIsCoachLoading(false);
    }
  };

  const handleGenerateWorkout = async () => {
    setIsWorkoutLoading(true);
    try {
      const plan = await generateWorkoutPlan('Muscle Gain', 'Intermediate');
      setWorkoutPlan(plan);
    } catch (error) {
      console.error(error);
    } finally {
      setIsWorkoutLoading(false);
    }
  };

  const calculateBMI = () => {
    if (!stats.weight || !stats.height) return 0;
    const heightInMeters = stats.height / 100;
    return (stats.weight / (heightInMeters * heightInMeters)).toFixed(1);
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-400' };
    if (bmi < 25) return { label: 'Normal', color: 'text-emerald-400' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-orange-400' };
    return { label: 'Obese', color: 'text-red-400' };
  };

  const bmiValue = parseFloat(calculateBMI() as string);
  const bmiCategory = getBMICategory(bmiValue);

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="p-6 border-bottom border-white/5 sticky top-0 bg-zinc-950/80 backdrop-blur-xl z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center font-bold text-white">
              FB
            </div>
            <h1 className="text-xl font-bold tracking-tight">Fit<span className="text-emerald-400">Bot</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 bg-zinc-800 flex items-center justify-center overflow-hidden font-bold text-xs text-emerald-500">
              ME
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <section>
                <div className="flex justify-end mb-6">
                  <button 
                    onClick={() => setIsLogModalOpen(true)}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium transition-colors flex items-center gap-2"
                  >
                    Log Activity
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard label="Daily Steps" value={stats.steps} unit="/ 10k" color="bg-blue-500" />
                  <StatCard label="Calories Burnt" value={stats.calories} unit="kcal" color="bg-orange-500" />
                  <StatCard label="Active Minutes" value={stats.activeMinutes} unit="mins" color="bg-emerald-500" />
                  <StatCard label="Water Intake" value={stats.waterIntake} unit="Liters" color="bg-cyan-500" />
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 glass-card p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold">Activity Progress</h3>
                    <div className="text-xs text-zinc-500 font-medium px-3 py-1 bg-white/5 rounded-lg border border-white/10">
                      Last 7 Days
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyHistory.map(h => ({ ...h, name: new Date(h.date).toLocaleDateString('en-US', { weekday: 'short' }) }))}>
                        <defs>
                          <linearGradient id="colorSteps" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                        <XAxis dataKey="name" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#18181b', border: '1px solid #ffffff10', borderRadius: '12px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Area type="monotone" dataKey="steps" stroke="#10b981" fillOpacity={1} fill="url(#colorSteps)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-card p-6">
                  <h3 className="text-lg font-bold mb-6">Recent Workouts</h3>
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {workouts.length > 0 ? (
                      workouts.slice(0, 5).map((workout) => (
                        <div key={workout.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
                          <div className="flex items-center gap-4">
                            <div className={cn(
                              "w-2 h-2 rounded-full", 
                              workout.type === 'strength' ? 'bg-orange-400' : 
                              workout.type === 'cardio' ? 'bg-blue-400' : 
                              'bg-emerald-400'
                            )} />
                            <div>
                              <p className="font-medium text-sm">{workout.name}</p>
                              <p className="text-xs text-zinc-500">
                                {new Date(workout.timestamp).toLocaleDateString()} • {new Date(workout.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-zinc-400">{workout.duration}m</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-500">
                        <p className="text-sm">No workouts logged yet.</p>
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => {
                      setLogModalTab('workout');
                      setIsLogModalOpen(true);
                    }}
                    className="w-full mt-6 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-colors"
                  >
                    Log New Workout
                  </button>
                  <button 
                    onClick={() => setIsHistoryModalOpen(true)}
                    className="w-full mt-3 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-colors"
                  >
                    View All History
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'workouts' && (
            <motion.div 
              key="workouts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold">Workout Plans</h2>
                <button 
                  onClick={handleGenerateWorkout}
                  disabled={isWorkoutLoading}
                  className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  {isWorkoutLoading ? "Building..." : "Smart Plan Builder"}
                </button>
              </div>

              {!workoutPlan && !isWorkoutLoading && (
                <div className="glass-card p-12 text-center">
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 font-bold text-zinc-500">
                    ?
                  </div>
                  <h3 className="text-xl font-bold mb-2">No Active Plan</h3>
                  <p className="text-zinc-400 max-w-md mx-auto mb-8">
                    Create a personalized 3-day workout routine tailored to your specific performance metrics and goals.
                  </p>
                  <button 
                    onClick={handleGenerateWorkout}
                    className="text-emerald-400 font-medium hover:underline"
                  >
                    Generate your first plan now
                  </button>
                </div>
              )}

              {isWorkoutLoading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="glass-card p-6 animate-pulse space-y-4">
                      <div className="h-6 w-24 bg-white/10 rounded" />
                      <div className="h-4 w-full bg-white/5 rounded" />
                      <div className="space-y-2 pt-4">
                        <div className="h-12 w-full bg-white/5 rounded-lg" />
                        <div className="h-12 w-full bg-white/5 rounded-lg" />
                        <div className="h-12 w-full bg-white/5 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {workoutPlan && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {workoutPlan.map((day, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="glass-card p-6 border-t-4 border-t-emerald-500"
                    >
                      <div className="mb-4">
                        <h4 className="text-emerald-400 font-bold uppercase tracking-wider text-xs mb-1">{day.day}</h4>
                        <h3 className="text-xl font-bold">{day.focus}</h3>
                      </div>
                      <div className="space-y-3">
                        {day.exercises.map((ex, j) => (
                          <div key={j} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                            <div>
                              <p className="font-medium text-sm">{ex.name}</p>
                              <p className="text-xs text-zinc-500">{ex.sets} sets</p>
                            </div>
                            <span className="text-xs font-mono bg-zinc-800 px-2 py-1 rounded text-zinc-300">
                              {ex.reps}
                            </span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'coach' && (
            <motion.div 
              key="coach"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto space-y-6"
            >
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20 font-bold text-emerald-400 text-2xl">
                  AI
                </div>
                <h2 className="text-3xl font-bold">Pro Coach</h2>
                <p className="text-zinc-400">Get expert advice on nutrition, training, or recovery.</p>
              </div>

              <div className="glass-card min-h-[400px] flex flex-col">
                <div className="flex-1 p-6 overflow-y-auto space-y-6">
                  {coachResponse ? (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="prose prose-invert max-w-none"
                    >
                      <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                        <Markdown>{coachResponse}</Markdown>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-4">
                      <p>Try asking: "How can I improve my squat form?"</p>
                    </div>
                  )}
                  {isCoachLoading && (
                    <div className="flex items-center gap-3 text-emerald-400">
                      <span className="text-sm font-medium animate-pulse">Coach is typing...</span>
                    </div>
                  )}
                </div>

                <form onSubmit={handleCoachSubmit} className="p-4 border-t border-white/10">
                  <div className="relative">
                    <input 
                      type="text" 
                      value={coachQuery}
                      onChange={(e) => setCoachQuery(e.target.value)}
                      placeholder="Type your question..."
                      className="w-full bg-zinc-900 border border-white/10 rounded-2xl py-4 pl-6 pr-14 outline-none focus:border-emerald-500/50 transition-colors"
                    />
                    <button 
                      type="submit"
                      disabled={isCoachLoading || !coachQuery.trim()}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-4 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white font-bold hover:bg-emerald-600 disabled:opacity-50 transition-colors"
                    >
                      Ask
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
          {activeTab === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto space-y-8"
            >
              <div className="flex items-center gap-6 mb-8">
                <div className="w-24 h-24 rounded-3xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 text-3xl">
                  {stats.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-3xl font-bold">{stats.name}'s Profile</h2>
                  <p className="text-zinc-400">Manage your metrics and body composition.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Body Metrics Form */}
                <div className="glass-card p-6 space-y-6">
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    Body Metrics
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase">Full Name</label>
                      <input 
                        type="text" 
                        value={stats.name}
                        onChange={(e) => setStats({...stats, name: e.target.value})}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl p-3 outline-none focus:border-emerald-500/50 transition-colors"
                        placeholder="Enter your name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase">Weight (kg)</label>
                      <input 
                        type="number" 
                        value={stats.weight}
                        onChange={(e) => setStats({...stats, weight: parseFloat(e.target.value) || 0})}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl p-3 outline-none focus:border-emerald-500/50 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase">Height (cm)</label>
                      <input 
                        type="number" 
                        value={stats.height}
                        onChange={(e) => setStats({...stats, height: parseFloat(e.target.value) || 0})}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl p-3 outline-none focus:border-emerald-500/50 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase">Age</label>
                      <input 
                        type="number" 
                        value={stats.age}
                        onChange={(e) => setStats({...stats, age: parseInt(e.target.value) || 0})}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl p-3 outline-none focus:border-emerald-500/50 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase">Gender</label>
                      <select 
                        value={stats.gender}
                        onChange={(e) => setStats({...stats, gender: e.target.value})}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl p-3 outline-none focus:border-emerald-500/50 transition-colors"
                      >
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* BMI Calculator Result */}
                <div className="glass-card p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
                      BMI Analysis
                    </h3>
                    <div className="text-center py-8">
                      <div className="text-5xl font-bold mb-2">{bmiValue}</div>
                      <div className={cn("text-xl font-bold", bmiCategory.color)}>
                        {bmiCategory.label}
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-white/5 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-500">Underweight</span>
                      <span className="text-zinc-500">Normal</span>
                      <span className="text-zinc-500">Overweight</span>
                    </div>
                    <div className="h-2 bg-zinc-800 rounded-full overflow-hidden flex">
                      <div className="h-full bg-blue-400" style={{ width: '18.5%' }} />
                      <div className="h-full bg-emerald-400" style={{ width: '6.5%' }} />
                      <div className="h-full bg-orange-400" style={{ width: '5%' }} />
                      <div className="h-full bg-red-400" style={{ width: '70%' }} />
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Body Mass Index (BMI) is a measure of body fat based on height and weight that applies to adult men and women.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* History Modal */}
        <AnimatePresence>
          {isHistoryModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsHistoryModalOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl flex flex-col max-h-[80vh]"
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-bold">Workout History</h3>
                  <button 
                    onClick={() => setIsHistoryModalOpen(false)}
                    className="p-2 hover:bg-white/5 rounded-full transition-colors font-bold text-zinc-500"
                  >
                    Close
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {workouts.length > 0 ? (
                    workouts.map((workout) => (
                      <div key={workout.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-3 h-3 rounded-full", 
                            workout.type === 'strength' ? 'bg-orange-400' : 
                            workout.type === 'cardio' ? 'bg-blue-400' : 
                            'bg-emerald-400'
                          )} />
                          <div>
                            <p className="font-bold text-lg">{workout.name}</p>
                            <div className="flex gap-3 text-xs text-zinc-500">
                              <span>{new Date(workout.timestamp).toLocaleDateString()}</span>
                              <span>•</span>
                              <span>{new Date(workout.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              <span>•</span>
                              <span className="capitalize">{workout.type}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-400">{workout.calories} kcal</p>
                          <p className="text-xs text-zinc-500">{workout.duration} mins</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-500">
                      <p>No workouts logged yet.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Log Activity Modal */}
        <AnimatePresence>
          {isLogModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsLogModalOpen(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl"
              >
                <div className="flex gap-4 mb-8">
                  <button 
                    onClick={() => setLogModalTab('stats')}
                    className={cn(
                      "flex-1 py-2 text-sm font-bold rounded-xl transition-colors",
                      logModalTab === 'stats' ? "bg-emerald-500 text-white" : "bg-white/5 text-zinc-500"
                    )}
                  >
                    Log Stats
                  </button>
                  <button 
                    onClick={() => setLogModalTab('workout')}
                    className={cn(
                      "flex-1 py-2 text-sm font-bold rounded-xl transition-colors",
                      logModalTab === 'workout' ? "bg-emerald-500 text-white" : "bg-white/5 text-zinc-500"
                    )}
                  >
                    Log Workout
                  </button>
                </div>

                {logModalTab === 'stats' ? (
                  <form onSubmit={handleLogSubmit} className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Steps</label>
                        <input 
                          type="number" 
                          value={logData.steps}
                          onChange={(e) => setLogData({...logData, steps: parseInt(e.target.value) || 0})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Calories Burnt (kcal)</label>
                        <input 
                          type="number" 
                          value={logData.calories}
                          onChange={(e) => setLogData({...logData, calories: parseInt(e.target.value) || 0})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Active Minutes</label>
                        <input 
                          type="number" 
                          value={logData.activeMinutes}
                          onChange={(e) => setLogData({...logData, activeMinutes: parseInt(e.target.value) || 0})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Water Intake (Liters)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          value={logData.waterIntake}
                          onChange={(e) => setLogData({...logData, waterIntake: parseFloat(e.target.value) || 0})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <button 
                        type="button"
                        onClick={() => setIsLogModalOpen(false)}
                        className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-colors"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-colors"
                      >
                        Save Stats
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleWorkoutSubmit} className="space-y-6">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Workout Name</label>
                        <input 
                          type="text" 
                          value={newWorkout.name}
                          onChange={(e) => setNewWorkout({...newWorkout, name: e.target.value})}
                          placeholder="e.g. Morning Run, Leg Day"
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 uppercase">Type</label>
                        <select 
                          value={newWorkout.type}
                          onChange={(e) => setNewWorkout({...newWorkout, type: e.target.value as any})}
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                        >
                          <option value="strength">Strength</option>
                          <option value="cardio">Cardio</option>
                          <option value="flexibility">Flexibility</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-zinc-500 uppercase">Duration (min)</label>
                          <input 
                            type="number" 
                            value={newWorkout.duration}
                            onChange={(e) => setNewWorkout({...newWorkout, duration: parseInt(e.target.value) || 0})}
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-zinc-500 uppercase">Calories</label>
                          <input 
                            type="number" 
                            value={newWorkout.calories}
                            onChange={(e) => setNewWorkout({...newWorkout, calories: parseInt(e.target.value) || 0})}
                            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-500/50 transition-colors"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <button 
                        type="button"
                        onClick={() => setIsLogModalOpen(false)}
                        className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-colors"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-colors"
                      >
                        Log Workout
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-lg glass-card p-2 flex gap-2 z-50 shadow-2xl shadow-black/50">
        {[
          { id: 'dashboard', label: 'Home' },
          { id: 'workouts', label: 'Plans' },
          { id: 'coach', label: 'Coach' },
          { id: 'profile', label: 'Profile' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex-1 flex flex-col items-center gap-1 py-3 rounded-xl transition-all relative",
              activeTab === tab.id ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {activeTab === tab.id && (
              <motion.div 
                layoutId="nav-bg"
                className="absolute inset-0 bg-emerald-500/10 rounded-xl"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
              />
            )}
            <span className="text-[11px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
