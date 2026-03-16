import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Target, Plus, Trash2, Dumbbell, BookOpen, Heart, Briefcase, MoreHorizontal, CheckCircle2, Trophy, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { suggestGoalPlan } from '../services/ai';

export default function Goals({ user }: { user: User }) {
  const [goals, setGoals] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: '', category: 'gym', targetValue: 10, unit: 'times' });
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [celebrationGoal, setCelebrationGoal] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, `users/${user.uid}/goals`));
    const unsub = onSnapshot(q, (snap) => {
      setGoals(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsub();
  }, [user.uid]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.title) return;

    await addDoc(collection(db, `users/${user.uid}/goals`), {
      ...newGoal,
      uid: user.uid,
      currentValue: 0,
      completed: false,
      createdAt: new Date().toISOString()
    });
    setNewGoal({ title: '', category: 'gym', targetValue: 10, unit: 'times' });
    setIsAdding(false);
    setAiSuggestions([]);
  };

  const updateProgress = async (goal: any) => {
    const goalRef = doc(db, `users/${user.uid}/goals`, goal.id);
    const newVal = Math.min(goal.currentValue + 1, goal.targetValue);
    const isNowCompleted = newVal >= goal.targetValue && !goal.completed;

    await updateDoc(goalRef, { 
      currentValue: newVal,
      completed: newVal >= goal.targetValue
    });

    if (isNowCompleted) {
      setCelebrationGoal(goal);
      
      // Browser Notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification("Parabéns! Meta Concluída! 🏆", {
          body: `Você alcançou seu objetivo: ${goal.title}`,
          icon: "/favicon.ico"
        });
      }
      
      // Auto hide celebration after 5 seconds
      setTimeout(() => setCelebrationGoal(null), 5000);
    }
  };

  const deleteGoal = async (id: string) => {
    await deleteDoc(doc(db, `users/${user.uid}/goals`, id));
  };

  const getAiPlan = async () => {
    if (!newGoal.title) return;
    setLoadingAi(true);
    const plan = await suggestGoalPlan(newGoal.title, newGoal.category);
    setAiSuggestions(plan);
    setLoadingAi(false);
  };

  return (
    <div className="space-y-12 relative">
      {/* Celebration Overlay */}
      <AnimatePresence>
        {celebrationGoal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.8, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 20 }}
              className="glass p-12 rounded-[3rem] text-center max-w-lg w-full relative pointer-events-auto neon-glow border-2 border-nexus-orange"
            >
              <button 
                onClick={() => setCelebrationGoal(null)}
                className="absolute top-6 right-6 p-2 text-white/20 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              
              <motion.div
                animate={{ 
                  rotate: [0, -10, 10, -10, 10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 0.5, repeat: 3 }}
                className="w-24 h-24 bg-nexus-orange rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-[0_0_50px_rgba(255,99,33,0.5)]"
              >
                <Trophy className="w-12 h-12 text-white" />
              </motion.div>
              
              <h2 className="text-4xl font-bold mb-4 uppercase tracking-tighter">Bora Vencer!</h2>
              <p className="text-xl text-white/60 mb-8">
                Parabéns! Você completou sua meta: <br/>
                <span className="text-white font-bold">"{celebrationGoal.title}"</span>
              </p>
              
              <div className="flex justify-center gap-2">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      y: [0, -20, 0],
                      opacity: [0, 1, 0]
                    }}
                    transition={{ 
                      duration: 1, 
                      repeat: Infinity, 
                      delay: i * 0.2 
                    }}
                    className="w-2 h-2 bg-nexus-orange rounded-full"
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <h2 className="text-5xl uppercase">Suas Ambições</h2>
        <button 
          onClick={() => setIsAdding(true)}
          className="px-6 py-3 bg-nexus-orange text-white font-bold rounded-2xl flex items-center gap-2 neon-glow hover:scale-105 transition-transform"
        >
          <Plus className="w-5 h-5" /> NOVA META
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="glass p-8 rounded-[2.5rem] relative"
          >
            <form onSubmit={handleAddGoal} className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Título da Meta</label>
                  <input 
                    type="text" 
                    value={newGoal.title}
                    onChange={(e) => setNewGoal({...newGoal, title: e.target.value})}
                    placeholder="ex: Supino 100kg"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:border-nexus-orange outline-none transition-colors"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Categoria</label>
                    <select 
                      value={newGoal.category}
                      onChange={(e) => setNewGoal({...newGoal, category: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:border-nexus-orange outline-none appearance-none"
                    >
                      <option value="gym">Academia</option>
                      <option value="study">Estudos</option>
                      <option value="health">Saúde</option>
                      <option value="work">Trabalho</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Objetivo</label>
                    <input 
                      type="number" 
                      value={newGoal.targetValue}
                      onChange={(e) => setNewGoal({...newGoal, targetValue: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:border-nexus-orange outline-none"
                    />
                  </div>
                </div>
                <div className="flex gap-4">
                  <button type="submit" className="flex-1 bg-white text-black font-bold py-4 rounded-2xl">CRIAR META</button>
                  <button type="button" onClick={() => setIsAdding(false)} className="px-8 text-white/40 font-bold">CANCELAR</button>
                </div>
              </div>

              <div className="bg-nexus-orange/10 rounded-3xl p-8 border border-nexus-orange/20">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-nexus-orange" />
                  <h4 className="font-bold text-nexus-orange uppercase tracking-widest text-sm">Plano Bora Vencer AI</h4>
                </div>
                {newGoal.title ? (
                  <div className="space-y-4">
                    {loadingAi ? (
                      <div className="animate-pulse space-y-2">
                        <div className="h-4 bg-white/10 rounded w-full" />
                        <div className="h-4 bg-white/10 rounded w-3/4" />
                      </div>
                    ) : aiSuggestions.length > 0 ? (
                      <ul className="space-y-3">
                        {aiSuggestions.map((step, i) => (
                          <li key={i} className="flex gap-3 text-sm text-white/80">
                            <span className="text-nexus-orange font-bold">{i+1}.</span> {step}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <button 
                        type="button"
                        onClick={getAiPlan}
                        className="text-xs font-bold text-nexus-orange hover:underline"
                      >
                        GERAR PLANO DE AÇÃO
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-white/20 text-sm italic">Digite um título para ver sugestões da IA...</p>
                )}
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {goals.map((goal) => (
          <motion.div 
            layout
            key={goal.id} 
            className="glass p-8 rounded-[2.5rem] group relative"
          >
            <div className="flex items-center justify-between mb-6">
              <div className={cn(
                "p-4 rounded-2xl",
                goal.category === 'gym' ? "bg-nexus-orange/20 text-nexus-orange" : "bg-nexus-accent/20 text-nexus-accent"
              )}>
                {goal.category === 'gym' ? <Dumbbell /> : <BookOpen />}
              </div>
              <button 
                onClick={() => deleteGoal(goal.id)}
                className="p-2 text-white/10 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <h3 className="text-2xl font-bold mb-6">{goal.title}</h3>

            <div className="space-y-4">
              <div className="flex justify-between text-sm font-bold uppercase tracking-widest">
                <span className="text-white/40">Progresso</span>
                <span className="text-nexus-orange">{Math.round((goal.currentValue / goal.targetValue) * 100)}%</span>
              </div>
              <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(goal.currentValue / goal.targetValue) * 100}%` }}
                  className={cn(
                    "h-full transition-all duration-500",
                    goal.completed ? "bg-nexus-accent" : "bg-nexus-orange"
                  )}
                />
              </div>
              <div className="flex justify-between items-center pt-4">
                <span className="text-white/20 text-sm">{goal.currentValue} / {goal.targetValue} {goal.unit}</span>
                {!goal.completed && (
                  <button 
                    onClick={() => updateProgress(goal)}
                    className="p-3 bg-white/5 hover:bg-nexus-orange rounded-xl transition-all"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                )}
                {goal.completed && (
                  <span className="text-nexus-accent flex items-center gap-1 font-bold text-sm">
                    CONCLUÍDO <CheckCircle2 className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Sparkles({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" /><path d="M19 17v4" /><path d="M3 5h4" /><path d="M17 19h4" />
    </svg>
  );
}
