import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, doc, deleteDoc, getDoc } from 'firebase/firestore';
import { Clock, Plus, Trash2, CheckCircle2, Circle, Bell, Zap, Calendar as CalendarIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format, addMinutes, subMinutes, parse } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface RoutineItem {
  id: string;
  title: string;
  time: string;
  type: 'task' | 'alarm' | 'habit';
  completedToday: boolean;
  lastCompletedDate: string;
  reminderEnabled?: boolean;
}

export default function Routine({ user }: { user: User }) {
  const [items, setItems] = useState<RoutineItem[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newItem, setNewItem] = useState({ title: '', time: '08:00', type: 'task', reminderEnabled: true });
  const [prefs, setPrefs] = useState({ notificationsEnabled: true, leadTimeMinutes: 5 });
  const notifiedRef = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    const fetchPrefs = async () => {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists() && snap.data().preferences) {
        setPrefs(snap.data().preferences);
      }
    };
    fetchPrefs();

    const q = query(collection(db, `users/${user.uid}/routine`));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoutineItem));
      data.sort((a, b) => a.time.localeCompare(b.time));
      setItems(data);
    });
    return () => unsub();
  }, [user.uid]);

  // Reminder Logic
  useEffect(() => {
    if (!prefs.notificationsEnabled) return;

    const interval = setInterval(() => {
      const now = new Date();
      const today = format(now, 'yyyy-MM-dd');

      items.forEach(item => {
        if (!item.reminderEnabled || item.completedToday) return;

        // Calculate notification time based on lead time
        const itemTime = parse(item.time, 'HH:mm', now);
        const notifyTime = subMinutes(itemTime, prefs.leadTimeMinutes);
        const notifyTimeStr = format(notifyTime, 'HH:mm');
        const currentTimeStr = format(now, 'HH:mm');

        if (currentTimeStr === notifyTimeStr) {
          const notificationKey = `${item.id}-${today}`;
          if (!notifiedRef.current.has(notificationKey)) {
            if ('Notification' in window && Notification.permission === 'granted') {
              const body = prefs.leadTimeMinutes > 0 
                ? `Faltam ${prefs.leadTimeMinutes} minutos para: ${item.title}`
                : `Hora de: ${item.title}`;

              new Notification(`Bora Vencer!`, {
                body,
                icon: "/favicon.ico",
                tag: item.id
              });
              
              // Play sound logic (simulated)
              console.log(`Playing sound: ${prefs.leadTimeMinutes > 0 ? 'alert' : 'alarm'}`);
              
              notifiedRef.current.add(notificationKey);
            }
          }
        }
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [items, prefs]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.title) return;

    await addDoc(collection(db, `users/${user.uid}/routine`), {
      ...newItem,
      uid: user.uid,
      completedToday: false,
      lastCompletedDate: '',
      createdAt: new Date().toISOString()
    });
    setNewItem({ title: '', time: '08:00', type: 'task', reminderEnabled: true });
    setIsAdding(false);
  };

  const toggleReminder = async (item: RoutineItem) => {
    const itemRef = doc(db, `users/${user.uid}/routine`, item.id);
    await updateDoc(itemRef, {
      reminderEnabled: !item.reminderEnabled
    });
  };

  const toggleComplete = async (item: any) => {
    const itemRef = doc(db, `users/${user.uid}/routine`, item.id);
    const today = format(new Date(), 'yyyy-MM-dd');
    
    await updateDoc(itemRef, {
      completedToday: !item.completedToday,
      lastCompletedDate: !item.completedToday ? today : item.lastCompletedDate
    });

    if (!item.completedToday) {
      // Simulate notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Bora Vencer: ${item.title} concluído!`, {
          body: "Ótimo trabalho mantendo o foco.",
          icon: "/favicon.ico"
        });
      }
    }
  };

  const deleteItem = async (id: string) => {
    await deleteDoc(doc(db, `users/${user.uid}/routine`, id));
  };

  const requestNotificationPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-5xl uppercase mb-2">Fluxo Diário</h2>
          <p className="text-white/40 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" /> {format(new Date(), 'EEEE, d \'de\' MMMM', { locale: ptBR })}
          </p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={requestNotificationPermission}
            className="p-4 glass rounded-2xl hover:bg-white/10 transition-colors"
          >
            <Bell className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setIsAdding(true)}
            className="px-8 py-4 bg-nexus-orange text-white font-bold rounded-2xl neon-glow"
          >
            + TAREFA
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass p-8 rounded-[2.5rem]"
          >
            <form onSubmit={handleAddItem} className="flex flex-col md:flex-row gap-6 items-end">
              <div className="flex-1 space-y-2">
                <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Título da Tarefa</label>
                <input 
                  type="text" 
                  value={newItem.title}
                  onChange={(e) => setNewItem({...newItem, title: e.target.value})}
                  placeholder="ex: Treino Matinal"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 outline-none focus:border-nexus-orange"
                />
              </div>
              <div className="w-full md:w-32 space-y-2">
                <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Hora</label>
                <input 
                  type="time" 
                  value={newItem.time}
                  onChange={(e) => setNewItem({...newItem, time: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 outline-none focus:border-nexus-orange"
                />
              </div>
              <div className="w-full md:w-40 space-y-2">
                <label className="text-xs font-bold text-white/40 uppercase tracking-widest">Tipo</label>
                <select 
                  value={newItem.type}
                  onChange={(e) => setNewItem({...newItem, type: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 outline-none appearance-none"
                >
                  <option value="task">Tarefa</option>
                  <option value="alarm">Alarme</option>
                  <option value="habit">Hábito</option>
                </select>
              </div>
              <div className="flex items-center gap-2 mb-4 md:mb-0 md:pb-4">
                <button
                  type="button"
                  onClick={() => setNewItem({...newItem, reminderEnabled: !newItem.reminderEnabled})}
                  className={cn(
                    "p-4 rounded-2xl transition-all border",
                    newItem.reminderEnabled ? "bg-nexus-orange/20 border-nexus-orange text-nexus-orange" : "bg-white/5 border-white/10 text-white/20"
                  )}
                >
                  <Bell className="w-6 h-6" />
                </button>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-white text-black font-bold px-8 py-4 rounded-2xl">ADICIONAR</button>
                <button type="button" onClick={() => setIsAdding(false)} className="px-4 text-white/40">CANCELAR</button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {items.map((item) => (
          <motion.div 
            layout
            key={item.id}
            className={cn(
              "group glass p-6 rounded-3xl flex items-center gap-6 transition-all",
              item.completedToday ? "opacity-50" : "hover:bg-white/10"
            )}
          >
            <div className={cn(
              "w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-bold",
              item.completedToday ? "bg-nexus-accent/20 text-nexus-accent" : "bg-nexus-orange/20 text-nexus-orange"
            )}>
              <span className="text-lg">{item.time}</span>
              <Clock className="w-3 h-3 opacity-50" />
            </div>

            <div className="flex-1">
              <h4 className={cn(
                "text-xl font-bold",
                item.completedToday && "line-through"
              )}>
                {item.title}
              </h4>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 bg-white/5 rounded text-white/40">
                  {item.type}
                </span>
                {item.type === 'alarm' && <Bell className="w-3 h-3 text-red-500 animate-pulse" />}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => toggleReminder(item)}
                className={cn(
                  "p-3 rounded-xl transition-all",
                  item.reminderEnabled ? "text-nexus-orange bg-nexus-orange/10" : "text-white/20 bg-white/5 hover:text-white/40"
                )}
                title={item.reminderEnabled ? "Lembrete Ativado" : "Lembrete Desativado"}
              >
                <Bell className={cn("w-5 h-5", item.reminderEnabled && "animate-pulse")} />
              </button>
              <button 
                onClick={() => toggleComplete(item)}
                className={cn(
                  "p-4 rounded-2xl transition-all",
                  item.completedToday ? "bg-nexus-accent text-black" : "bg-white/5 text-white/40 hover:text-white"
                )}
              >
                {item.completedToday ? <CheckCircle2 /> : <Circle />}
              </button>
              <button 
                onClick={() => deleteItem(item.id)}
                className="p-2 text-white/10 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        ))}

        {items.length === 0 && (
          <div className="text-center py-24 border-2 border-dashed border-white/5 rounded-[3rem]">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
              <Zap className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/20 font-bold uppercase tracking-widest">Sua rotina é uma tela em branco.</p>
          </div>
        )}
      </div>
    </div>
  );
}
