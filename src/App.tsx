import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Target, 
  Calendar, 
  Sparkles, 
  LogOut, 
  LogIn,
  Bell,
  Clock,
  Dumbbell,
  BookOpen,
  Plus,
  CheckCircle2,
  Circle,
  TrendingUp,
  Settings as SettingsIcon
} from 'lucide-react';
import { cn } from './lib/utils';
import Dashboard from './components/Dashboard';
import Goals from './components/Goals';
import Routine from './components/Routine';
import AIAssistant from './components/AIAssistant';
import Settings from './components/Settings';

interface NavButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'goals' | 'routine' | 'ai' | 'settings'>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Sync user profile
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            createdAt: new Date().toISOString(),
            preferences: { theme: 'vibrant', notificationsEnabled: true }
          });
        }
        setUser(user);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login error", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-nexus-black">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 border-4 border-nexus-orange border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center p-6 bg-nexus-black relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-nexus-orange rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-nexus-accent rounded-full blur-[120px]" />
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center z-10"
        >
          <div className="w-24 h-24 bg-black rounded-2xl flex items-center justify-center mx-auto mb-8 neon-glow transform rotate-12 relative overflow-hidden border border-white/10">
            <TrendingUp className="absolute w-16 h-16 text-nexus-orange/20 -bottom-2 -right-2" />
            <Dumbbell className="w-12 h-12 text-white relative z-10" />
          </div>
          <h1 className="text-6xl md:text-8xl mb-4 uppercase">Bora vencer?</h1>
          <p className="text-white/60 text-lg md:text-xl max-w-md mx-auto mb-12">
            Supere seus limites. Domine sua rotina. Vencer é uma escolha.
          </p>
          <button 
            onClick={handleLogin}
            className="group relative px-8 py-4 bg-white text-black font-bold rounded-full overflow-hidden transition-all hover:pr-12"
          >
            <span className="relative z-10 flex items-center gap-2">
              <LogIn className="w-5 h-5" />
              COMECE SUA JORNADA
            </span>
            <div className="absolute top-0 right-0 w-0 h-full bg-nexus-orange transition-all group-hover:w-10 flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-nexus-black flex flex-col md:flex-row">
      {/* Sidebar */}
      <nav className="w-full md:w-24 bg-nexus-gray border-b md:border-b-0 md:border-r border-white/10 flex md:flex-col items-center justify-between p-4 md:py-8 z-50">
        <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center neon-glow relative overflow-hidden border border-white/10">
          <TrendingUp className="absolute w-8 h-8 text-nexus-orange/20 -bottom-1 -right-1" />
          <Dumbbell className="w-6 h-6 text-white relative z-10" />
        </div>

        <div className="flex md:flex-col gap-6">
          <NavButton 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            icon={<LayoutDashboard />} 
            label="Início"
          />
          <NavButton 
            active={activeTab === 'goals'} 
            onClick={() => setActiveTab('goals')} 
            icon={<Target />} 
            label="Metas"
          />
          <NavButton 
            active={activeTab === 'routine'} 
            onClick={() => setActiveTab('routine')} 
            icon={<Calendar />} 
            label="Rotina"
          />
          <NavButton 
            active={activeTab === 'ai'} 
            onClick={() => setActiveTab('ai')} 
            icon={<Sparkles />} 
            label="Bora Vencer AI"
          />
          <NavButton 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
            icon={<SettingsIcon />} 
            label="Configurações"
          />
        </div>

        <button 
          onClick={handleLogout}
          className="p-3 text-white/40 hover:text-red-500 transition-colors"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 md:p-12">
        <header className="flex items-center justify-between mb-12">
          <div>
            <p className="text-nexus-orange font-bold uppercase tracking-widest text-sm mb-2">Bem-vindo de volta</p>
            <h2 className="text-4xl md:text-5xl">{user.displayName?.split(' ')[0]}</h2>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-3 glass rounded-full relative">
              <Bell className="w-6 h-6" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-nexus-orange rounded-full" />
            </button>
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
              alt="Profile" 
              className="w-12 h-12 rounded-full border-2 border-nexus-orange"
            />
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard' && <Dashboard user={user} />}
            {activeTab === 'goals' && <Goals user={user} />}
            {activeTab === 'routine' && <Routine user={user} />}
            {activeTab === 'ai' && <AIAssistant user={user} />}
            {activeTab === 'settings' && <Settings user={user} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: NavButtonProps) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "p-4 rounded-2xl transition-all relative group",
        active ? "bg-nexus-orange text-white neon-glow" : "text-white/40 hover:text-white hover:bg-white/5"
      )}
    >
      {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { className: "w-6 h-6" }) : icon}
      <span className="absolute left-full ml-4 px-2 py-1 bg-nexus-orange text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
        {label}
      </span>
    </button>
  );
}
