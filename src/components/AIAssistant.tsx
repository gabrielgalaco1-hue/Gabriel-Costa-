import React, { useState, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';
import { db } from '../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { Sparkles, Brain, Zap, ArrowRight, RefreshCw, MessageSquare, GraduationCap, Send, Loader2, Copy, Volume2, VolumeX, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { generateRoutineAdvice, askAI, generateTrainingPlan } from '../services/ai';

type AIMode = 'insights' | 'chat' | 'professor';

export default function AIAssistant({ user }: { user: User }) {
  const [mode, setMode] = useState<AIMode>('insights');
  const [advice, setAdvice] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ goals: 0, tasks: 0 });
  
  // Chat state
  const [question, setQuestion] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  
  // Professor state
  const [planRequest, setPlanRequest] = useState('');
  const [planResponse, setPlanResponse] = useState('');

  // UI States
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const QUICK_ACTIONS = {
    chat: [
      { label: "Dieta para Ganho de Massa", prompt: "Como devo estruturar minha dieta para ganho de massa muscular?" },
      { label: "Dicas de Emagrecimento", prompt: "Quais as melhores estratégias nutricionais para perda de gordura?" },
      { label: "Técnicas de Estudo", prompt: "Quais as melhores técnicas para memorização e foco nos estudos?" },
      { label: "Suplementação Básica", prompt: "Quais suplementos são essenciais para quem treina pesado?" },
      { label: "Melhorar o Sono", prompt: "Como posso melhorar a qualidade do meu sono para recuperação muscular?" },
      { label: "Pré-Treino Natural", prompt: "Quais alimentos são bons pré-treinos naturais para energia?" }
    ],
    professor: [
      { label: "Treino ABC (Hipertrofia)", prompt: "Monte uma planilha de treino ABC focada em hipertrofia." },
      { label: "Treino Full Body", prompt: "Crie um treino Full Body para 3 dias na semana." },
      { label: "Cronograma de Estudos", prompt: "Monte um cronograma de estudos para 4 horas diárias." },
      { label: "Treino de Mobilidade", prompt: "Crie uma rotina de mobilidade para fazer antes do treino." },
      { label: "Divisão ABCDE", prompt: "Monte uma planilha de treino avançada com divisão ABCDE." },
      { label: "Plano de Revisão", prompt: "Crie um plano de revisão quinzenal para matérias de exatas." }
    ]
  };

  const fetchAdvice = async () => {
    setLoading(true);
    const goalsSnap = await getDocs(collection(db, `users/${user.uid}/goals`));
    const routineSnap = await getDocs(collection(db, `users/${user.uid}/routine`));
    const goals = goalsSnap.docs.map(d => d.data());
    const routine = routineSnap.docs.map(d => d.data());
    setStats({ goals: goals.length, tasks: routine.length });
    const result = await generateRoutineAdvice(user, goals, routine);
    setAdvice(result || "Mantenha o foco em suas metas! Consistência é a chave.");
    setLoading(false);
  };

  useEffect(() => {
    if (mode === 'insights' && !advice) {
      fetchAdvice();
    }
  }, [user.uid, mode]);

  const handleAsk = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const finalQuestion = customPrompt || question;
    if (!finalQuestion.trim() || loading) return;
    
    setLoading(true);
    setChatResponse('');
    const goalsSnap = await getDocs(collection(db, `users/${user.uid}/goals`));
    const routineSnap = await getDocs(collection(db, `users/${user.uid}/routine`));
    const result = await askAI(finalQuestion, { 
      goals: goalsSnap.docs.map(d => d.data()), 
      routine: routineSnap.docs.map(d => d.data()) 
    });
    setChatResponse(result || '');
    setLoading(false);
  };

  const handleRequestPlan = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const finalRequest = customPrompt || planRequest;
    if (!finalRequest.trim() || loading) return;

    setLoading(true);
    setPlanResponse('');
    const goalsSnap = await getDocs(collection(db, `users/${user.uid}/goals`));
    const result = await generateTrainingPlan(finalRequest, { 
      goals: goalsSnap.docs.map(d => d.data()) 
    });
    setPlanResponse(result || '');
    setLoading(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const speak = (text: string) => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    
    const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`]/g, ''));
    utterance.lang = 'pt-BR';
    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 className="text-5xl uppercase mb-2">Inteligência Bora Vencer</h2>
          <p className="text-white/40 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-nexus-orange" /> Seu ecossistema de alta performance movido a IA
          </p>
        </div>
        
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
          <ModeButton 
            active={mode === 'insights'} 
            onClick={() => setMode('insights')} 
            icon={<Zap className="w-4 h-4" />} 
            label="Insights" 
          />
          <ModeButton 
            active={mode === 'chat'} 
            onClick={() => setMode('chat')} 
            icon={<MessageSquare className="w-4 h-4" />} 
            label="Mentor" 
          />
          <ModeButton 
            active={mode === 'professor'} 
            onClick={() => setMode('professor')} 
            icon={<GraduationCap className="w-4 h-4" />} 
            label="Professor" 
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'insights' && (
          <motion.div 
            key="insights"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-2">
              <div className="glass p-10 rounded-[3rem] relative overflow-hidden group h-full">
                <div className="absolute top-0 right-0 p-12 opacity-5">
                  <Brain className="w-48 h-48" />
                </div>
                <div className="relative z-10 space-y-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-nexus-orange rounded-xl flex items-center justify-center neon-glow">
                        <Sparkles className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-xl font-bold uppercase tracking-tight">Conselho Estratégico</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => speak(advice)} 
                        className="p-2 hover:bg-white/5 rounded-lg transition-colors text-white/40 hover:text-white"
                      >
                        {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                      <button onClick={fetchAdvice} disabled={loading} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
                        <RefreshCw className={cn("w-5 h-5 text-white/40", loading && "animate-spin")} />
                      </button>
                    </div>
                  </div>
                  <div className="prose prose-invert max-w-none bg-white/5 p-8 rounded-3xl border border-white/10">
                    {loading ? (
                      <div className="space-y-4">
                        <div className="h-4 bg-white/10 rounded w-full animate-pulse" />
                        <div className="h-4 bg-white/10 rounded w-5/6 animate-pulse" />
                      </div>
                    ) : (
                      <div className="text-lg text-white/80 leading-relaxed">
                        <ReactMarkdown>{advice}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-8">
              <div className="glass p-8 rounded-[2.5rem] border-l-4 border-nexus-accent">
                <h4 className="font-bold uppercase tracking-widest text-xs text-white/40 mb-4">Status do Sistema</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl">
                    <p className="text-white/40 text-[10px] font-bold uppercase mb-1">Metas</p>
                    <p className="text-2xl font-bold">{stats.goals}</p>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl">
                    <p className="text-white/40 text-[10px] font-bold uppercase mb-1">Tarefas</p>
                    <p className="text-2xl font-bold">{stats.tasks}</p>
                  </div>
                </div>
              </div>
              <div className="glass p-8 rounded-[2.5rem] bg-gradient-to-br from-nexus-orange/20 to-transparent border border-nexus-orange/20">
                <h4 className="text-xl font-bold mb-4 uppercase tracking-tight">Dica de Otimização</h4>
                <p className="text-white/60 text-sm mb-6 italic">"A consistência vence o talento quando o talento não é consistente."</p>
                <button className="flex items-center gap-2 text-nexus-orange font-bold text-sm hover:gap-4 transition-all uppercase tracking-widest">
                  APLICAR <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {mode === 'chat' && (
          <motion.div 
            key="chat"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="glass p-10 rounded-[3rem] min-h-[400px] flex flex-col">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-nexus-accent/20 rounded-2xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-nexus-accent" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold uppercase tracking-tight">Mentor Bora Vencer</h3>
                  <p className="text-white/40 text-sm">Conselhos de dieta, performance e estudos.</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {chatResponse && (
                    <>
                      <button 
                        onClick={() => speak(chatResponse)}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
                        title="Ouvir resposta"
                      >
                        {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => copyToClipboard(chatResponse)}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
                        title="Copiar resposta"
                      >
                        {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => setChatResponse('')}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors flex items-center gap-2 text-xs uppercase font-bold tracking-widest"
                      >
                        <RefreshCw className="w-4 h-4" /> Limpar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-6 mb-8 overflow-y-auto max-h-[500px] pr-4 custom-scrollbar">
                {!chatResponse && !loading && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {QUICK_ACTIONS.chat.map((action, idx) => (
                      <button 
                        key={idx}
                        onClick={() => handleAsk(undefined, action.prompt)}
                        className="p-4 glass rounded-2xl text-left hover:bg-white/10 transition-all border border-white/5 hover:border-nexus-accent/30 group"
                      >
                        <p className="text-[10px] font-bold text-nexus-accent mb-1 uppercase tracking-widest">Ação Rápida</p>
                        <p className="text-sm text-white/60 group-hover:text-white line-clamp-2">{action.label}</p>
                      </button>
                    ))}
                  </div>
                )}

                {loading && mode === 'chat' && (
                  <div className="flex items-center gap-3 text-nexus-accent animate-pulse p-4 bg-white/5 rounded-2xl border border-white/10">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-bold text-sm uppercase tracking-widest">Mentor está analisando e pesquisando...</span>
                  </div>
                )}

                {chatResponse && (
                  <div className="bg-white/5 p-8 rounded-3xl border border-white/10 prose prose-invert max-w-none">
                    <ReactMarkdown>{chatResponse}</ReactMarkdown>
                  </div>
                )}
                
                {!chatResponse && !loading && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20 py-10">
                    <MessageSquare className="w-16 h-16" />
                    <p className="uppercase font-bold tracking-widest">Aguardando sua pergunta...</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleAsk} className="relative">
                <input 
                  type="text" 
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Como melhorar meu agachamento? / Como focar nos estudos?"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 pr-16 outline-none focus:border-nexus-accent transition-colors"
                />
                <button 
                  type="submit" 
                  disabled={loading || !question.trim()}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-nexus-accent text-black rounded-xl hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {mode === 'professor' && (
          <motion.div 
            key="professor"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="glass p-10 rounded-[3rem] min-h-[400px] flex flex-col">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-nexus-orange/20 rounded-2xl flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-nexus-orange" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold uppercase tracking-tight">Professor Bora Vencer</h3>
                  <p className="text-white/40 text-sm">Montagem de planilhas de treino e cronogramas.</p>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {planResponse && (
                    <>
                      <button 
                        onClick={() => copyToClipboard(planResponse)}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
                        title="Copiar planilha"
                      >
                        {copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}
                      </button>
                      <button 
                        onClick={() => setPlanResponse('')}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors flex items-center gap-2 text-xs uppercase font-bold tracking-widest"
                      >
                        <RefreshCw className="w-4 h-4" /> Limpar
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-6 mb-8 overflow-y-auto max-h-[600px] pr-4 custom-scrollbar">
                {!planResponse && !loading && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    {QUICK_ACTIONS.professor.map((action, idx) => (
                      <button 
                        key={idx}
                        onClick={() => handleRequestPlan(undefined, action.prompt)}
                        className="p-4 glass rounded-2xl text-left hover:bg-white/10 transition-all border border-white/5 hover:border-nexus-orange/30 group"
                      >
                        <p className="text-[10px] font-bold text-nexus-orange mb-1 uppercase tracking-widest">Planilha Rápida</p>
                        <p className="text-sm text-white/60 group-hover:text-white line-clamp-2">{action.label}</p>
                      </button>
                    ))}
                  </div>
                )}

                {loading && mode === 'professor' && (
                  <div className="flex items-center gap-3 text-nexus-orange animate-pulse p-4 bg-white/5 rounded-2xl border border-white/10">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-bold text-sm uppercase tracking-widest">Professor está estruturando sua planilha...</span>
                  </div>
                )}

                {planResponse && (
                  <div className="bg-white/5 p-8 rounded-3xl border border-white/10 prose prose-invert max-w-none overflow-x-auto">
                    <ReactMarkdown>{planResponse}</ReactMarkdown>
                  </div>
                )}
                
                {!planResponse && !loading && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20 py-20">
                    <GraduationCap className="w-16 h-16" />
                    <p className="uppercase font-bold tracking-widest max-w-xs">Descreva o que você precisa (ex: Treino ABC, Cronograma para Concurso)</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleRequestPlan} className="relative">
                <textarea 
                  value={planRequest}
                  onChange={(e) => setPlanRequest(e.target.value)}
                  placeholder="Monte um treino focado em hipertrofia para 4 dias na semana..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 pr-16 outline-none focus:border-nexus-orange transition-colors min-h-[100px] resize-none"
                />
                <button 
                  type="submit" 
                  disabled={loading || !planRequest.trim()}
                  className="absolute right-4 bottom-4 p-3 bg-nexus-orange text-white rounded-xl hover:scale-105 transition-all disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-6 h-6" />}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ModeButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all",
        active ? "bg-white/10 text-white" : "text-white/40 hover:text-white/60"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
