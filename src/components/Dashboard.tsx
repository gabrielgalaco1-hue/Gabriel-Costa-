import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, limit } from 'firebase/firestore';
import { motion } from 'motion/react';
import { Target, Calendar, Dumbbell, BookOpen, Clock, ArrowUpRight, Flame, Trophy, TrendingUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const MOCK_CHART_DATA = [
  { name: 'Seg', progress: 40 },
  { name: 'Ter', progress: 30 },
  { name: 'Qua', progress: 65 },
  { name: 'Qui', progress: 45 },
  { name: 'Sex', progress: 80 },
  { name: 'Sáb', progress: 95 },
  { name: 'Dom', progress: 70 },
];

export default function Dashboard({ user }: { user: User }) {
  const [goals, setGoals] = useState<any[]>([]);
  const [routine, setRoutine] = useState<any[]>([]);
  const [streak, setStreak] = useState(7); // Mock streak for now

  useEffect(() => {
    const goalsQuery = query(collection(db, `users/${user.uid}/goals`), limit(3));
    const routineQuery = query(collection(db, `users/${user.uid}/routine`), limit(5));

    const unsubGoals = onSnapshot(goalsQuery, (snap) => {
      setGoals(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubRoutine = onSnapshot(routineQuery, (snap) => {
      setRoutine(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubGoals();
      unsubRoutine();
    };
  }, [user.uid]);

  const completedRoutineCount = routine.filter(item => item.completedToday).length;
  const routineProgress = routine.length > 0 ? Math.round((completedRoutineCount / routine.length) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Stats Overview */}
      <div className="lg:col-span-2 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            title="Metas Ativas" 
            value={goals.length.toString()} 
            icon={<Target className="text-nexus-orange" />} 
            trend="+2 esta semana"
          />
          <StatCard 
            title="Fogo (Streak)" 
            value={`${streak} Dias`} 
            icon={<Flame className="text-orange-500" />} 
            trend="Recorde: 12"
          />
          <StatCard 
            title="Conclusão" 
            value={`${routineProgress}%`} 
            icon={<Calendar className="text-nexus-accent" />} 
            trend="Hoje"
          />
        </div>

        {/* Progress Chart */}
        <section className="glass p-8 rounded-[2.5rem]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl uppercase tracking-tight">Desempenho Semanal</h3>
              <p className="text-white/40 text-sm">Sua consistência ao longo dos últimos 7 dias</p>
            </div>
            <div className="p-3 bg-nexus-orange/10 rounded-2xl">
              <TrendingUp className="w-6 h-6 text-nexus-orange" />
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MOCK_CHART_DATA}>
                <defs>
                  <linearGradient id="colorProgress" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6B00" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#FF6B00" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#ffffff40', fontSize: 12 }}
                  dy={10}
                />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff10', borderRadius: '12px' }}
                  itemStyle={{ color: '#FF6B00' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="progress" 
                  stroke="#FF6B00" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorProgress)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recent Goals */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl uppercase tracking-tight">Metas Prioritárias</h3>
            <button className="text-nexus-orange text-sm font-bold flex items-center gap-1">
              VER TODAS <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.length > 0 ? goals.map((goal) => (
              <div key={goal.id} className="glass p-6 rounded-3xl group hover:bg-white/5 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/5 rounded-2xl group-hover:bg-nexus-orange/10 transition-colors">
                    {goal.category === 'gym' ? <Dumbbell className="w-6 h-6 text-nexus-orange" /> : <BookOpen className="w-6 h-6 text-nexus-accent" />}
                  </div>
                  <span className="text-xs font-bold px-3 py-1 bg-white/10 rounded-full uppercase tracking-widest">
                    {goal.category}
                  </span>
                </div>
                <h4 className="text-xl font-bold mb-2">{goal.title}</h4>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (goal.currentValue / goal.targetValue) * 100)}%` }}
                    className="h-full bg-nexus-orange"
                  />
                </div>
                <div className="flex justify-between mt-2 text-sm text-white/40">
                  <span>{goal.currentValue} / {goal.targetValue} {goal.unit}</span>
                  <span>{Math.round((goal.currentValue / goal.targetValue) * 100)}%</span>
                </div>
              </div>
            )) : (
              <div className="col-span-2 p-12 border-2 border-dashed border-white/10 rounded-3xl text-center text-white/20">
                Nenhuma meta definida ainda. Comece sua transformação.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Daily Routine Sidebar */}
      <div className="space-y-8">
        <section className="glass p-8 rounded-[2rem] h-full">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl uppercase tracking-tight">Rotina de Hoje</h3>
            <Clock className="w-5 h-5 text-nexus-orange" />
          </div>
          <div className="space-y-6">
            {routine.length > 0 ? routine.map((item) => (
              <div key={item.id} className="flex items-center gap-4 group cursor-pointer">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                  item.completedToday ? "bg-nexus-accent text-black" : "bg-white/5 text-white/40 group-hover:bg-white/10"
                )}>
                  {item.time}
                </div>
                <div className="flex-1">
                  <h5 className={cn(
                    "font-bold",
                    item.completedToday ? "text-white/40 line-through" : "text-white"
                  )}>
                    {item.title}
                  </h5>
                  <p className="text-xs text-white/20 uppercase tracking-widest">{item.type}</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-12 text-white/20">
                A rotina está vazia.
              </div>
            )}
          </div>
          
          <button className="w-full mt-12 py-4 bg-nexus-orange text-white font-bold rounded-2xl neon-glow hover:scale-[1.02] transition-transform">
            ADICIONAR TAREFA
          </button>
        </section>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend: string }) {
  return (
    <div className="glass p-8 rounded-[2rem] relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
        {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { className: "w-24 h-24" }) : icon}
      </div>
      <div className="relative z-10">
        <p className="text-white/40 font-bold uppercase tracking-widest text-xs mb-4">{title}</p>
        <div className="flex items-baseline gap-4">
          <h4 className="text-5xl font-bold">{value}</h4>
          <span className="text-nexus-accent text-sm font-bold">{trend}</span>
        </div>
      </div>
    </div>
  );
}
