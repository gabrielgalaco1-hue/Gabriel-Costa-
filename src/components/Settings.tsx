import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Bell, Volume2, Clock, Save, Shield, User as UserIcon, Moon, Sun, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Settings({ user }: { user: User }) {
  const [preferences, setPreferences] = useState({
    notificationsEnabled: true,
    notificationSound: 'default',
    leadTimeMinutes: 5,
    theme: 'dark',
    dailyGoal: 5
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const fetchPrefs = async () => {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists() && snap.data().preferences) {
        setPreferences(prev => ({ ...prev, ...snap.data().preferences }));
      }
      setLoading(false);
    };
    fetchPrefs();
  }, [user.uid]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { preferences });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving preferences", error);
    }
    setSaving(false);
  };

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-12 bg-white/5 rounded-2xl w-full" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-5xl uppercase">Configurações</h2>
        <div className="flex items-center gap-4">
          <AnimatePresence>
            {showSuccess && (
              <motion.span 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="text-nexus-accent font-bold text-sm"
              >
                ALTERAÇÕES SALVAS!
              </motion.span>
            )}
          </AnimatePresence>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-4 bg-nexus-orange text-white font-bold rounded-2xl neon-glow flex items-center gap-2 hover:scale-105 transition-transform disabled:opacity-50"
          >
            <Save className="w-5 h-5" /> {saving ? 'SALVANDO...' : 'SALVAR ALTERAÇÕES'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Profile Section */}
        <section className="glass p-8 rounded-[2.5rem] space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
              <UserIcon className="w-6 h-6 text-nexus-orange" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-tight">Perfil</h3>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-white/5 rounded-2xl">
            <img src={user.photoURL || ''} alt="" className="w-16 h-16 rounded-full border-2 border-nexus-orange" />
            <div>
              <p className="font-bold text-lg">{user.displayName}</p>
              <p className="text-white/40 text-sm">{user.email}</p>
            </div>
          </div>
        </section>

        {/* Notifications Section */}
        <section className="glass p-8 rounded-[2.5rem] space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
              <Bell className="w-6 h-6 text-nexus-accent" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-tight">Notificações</h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-white/60">Ativar Notificações</span>
              <button 
                onClick={() => setPreferences({...preferences, notificationsEnabled: !preferences.notificationsEnabled})}
                className={cn(
                  "w-14 h-8 rounded-full transition-colors relative",
                  preferences.notificationsEnabled ? "bg-nexus-orange" : "bg-white/10"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-6 h-6 bg-white rounded-full transition-all",
                  preferences.notificationsEnabled ? "left-7" : "left-1"
                )} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Volume2 className="w-3 h-3" /> Som da Notificação
              </label>
              <select 
                value={preferences.notificationSound}
                onChange={(e) => setPreferences({...preferences, notificationSound: e.target.value})}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 outline-none appearance-none focus:border-nexus-orange"
              >
                <option value="default">Padrão</option>
                <option value="energetic">Energético</option>
                <option value="zen">Zen</option>
                <option value="digital">Digital</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-white/40 uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3 h-3" /> Antecedência (Minutos)
              </label>
              <input 
                type="range" 
                min="0" 
                max="30" 
                step="5"
                value={preferences.leadTimeMinutes}
                onChange={(e) => setPreferences({...preferences, leadTimeMinutes: parseInt(e.target.value)})}
                className="w-full accent-nexus-orange"
              />
              <div className="flex justify-between text-[10px] text-white/20 font-bold">
                <span>IMEDIATO</span>
                <span>{preferences.leadTimeMinutes} MINUTOS ANTES</span>
                <span>30 MIN</span>
              </div>
            </div>
          </div>
        </section>

        {/* Appearance Section */}
        <section className="glass p-8 rounded-[2.5rem] space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
              <Sun className="w-6 h-6 text-yellow-500" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-tight">Aparência</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => setPreferences({...preferences, theme: 'dark'})}
              className={cn(
                "p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3",
                preferences.theme === 'dark' ? "border-nexus-orange bg-nexus-orange/10" : "border-white/5 bg-white/5 hover:bg-white/10"
              )}
            >
              <Moon className="w-8 h-8" />
              <span className="font-bold text-sm">DARK</span>
            </button>
            <button 
              onClick={() => setPreferences({...preferences, theme: 'vibrant'})}
              className={cn(
                "p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3",
                preferences.theme === 'vibrant' ? "border-nexus-accent bg-nexus-accent/10" : "border-white/5 bg-white/5 hover:bg-white/10"
              )}
            >
              <Zap className="w-8 h-8" />
              <span className="font-bold text-sm">VIBRANT</span>
            </button>
          </div>
        </section>

        {/* Security Section */}
        <section className="glass p-8 rounded-[2.5rem] space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-green-500" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-tight">Privacidade</h3>
          </div>
          <p className="text-white/40 text-sm">
            Seus dados são criptografados e armazenados de forma segura no Google Cloud. 
            Nós não compartilhamos suas metas ou rotinas com terceiros.
          </p>
          <button className="w-full py-4 border border-white/10 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/5 transition-colors">
            Exportar Meus Dados
          </button>
        </section>
      </div>
    </div>
  );
}
