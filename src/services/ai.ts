import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateRoutineAdvice(userData: any, goals: any[], routine: any[]) {
  const model = "gemini-3.1-flash-lite-preview";
  
  const prompt = `
    You are Bora Vencer AI, a high-performance routine assistant.
    User Profile: ${JSON.stringify(userData)}
    Current Goals: ${JSON.stringify(goals)}
    Current Routine: ${JSON.stringify(routine)}
    
    Provide a concise, motivating, and actionable advice for the user's routine today in Portuguese. 
    Focus on balancing gym, study, and productivity. 
    Keep it under 100 words. 
    Format as Markdown.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
    });
    return response.text;
  } catch (error) {
    console.error("AI Generation Error:", error);
    return "Continue focado em suas metas! Consistência é a chave.";
  }
}

export async function suggestGoalPlan(goalTitle: string, category: string) {
  const model = "gemini-3.1-flash-lite-preview";
  
  const prompt = `
    Suggest a simple 3-step action plan for a new goal: "${goalTitle}" in the category "${category}".
    The suggestions must be in Portuguese.
    Return the response as a JSON array of strings.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("AI Goal Plan Error:", error);
    return ["Comece pequeno", "Acompanhe o progresso", "Mantenha a consistência"];
  }
}

export async function askAI(question: string, context: { goals: any[], routine: any[] }) {
  const model = "gemini-3.1-flash-lite-preview";
  
  const prompt = `
    Você é o Mentor Bora Vencer, um especialista em alta performance, nutrição esportiva, dieta e técnicas de estudo.
    Sua prioridade absoluta é dar CONSELHOS, ORIENTAÇÕES e MOTIVAÇÃO.
    
    Contexto do Usuário:
    Metas: ${JSON.stringify(context.goals)}
    Rotina: ${JSON.stringify(context.routine)}

    Pergunta do Usuário: "${question}"

    Diretrizes de Atuação:
    1. ALIMENTAÇÃO E DIETA: Forneça conselhos detalhados sobre macros, micros, superávit/déficit calórico e suplementação. Explique o "porquê" das recomendações.
    2. FOCO E ESTUDOS: Sugira métodos de produtividade, gestão de tempo e técnicas de memorização.
    3. ALTA PERFORMANCE: Dê conselhos sobre sono, recuperação e mentalidade vencedora.
    4. PESQUISA: Use a internet para validar as informações nutricionais e científicas mais recentes.
    5. TOM DE VOZ: Motivador, técnico, direto e inspirador.
    6. FORMATO: Use Markdown com negritos e listas para facilitar a leitura.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    return response.text;
  } catch (error) {
    console.error("AI Chat Error:", error);
    return "Desculpe, tive um problema ao processar sua pergunta. Tente novamente em instantes.";
  }
}

export async function generateTrainingPlan(request: string, context: { goals: any[] }) {
  const model = "gemini-3.1-pro-preview"; // Using Pro for complex plan generation
  
  const prompt = `
    Você é o Professor Bora Vencer, um Personal Trainer e Mentor Acadêmico de elite.
    Sua prioridade absoluta é MONTAR PLANILHAS, CRONOGRAMAS e ESTRUTURAS PRÁTICAS.
    
    O usuário solicitou um plano: "${request}"
    Metas atuais do usuário: ${JSON.stringify(context.goals)}

    Diretrizes de Atuação:
    1. ESTRUTURAÇÃO: Monte tabelas Markdown claras e organizadas.
    2. ACADEMIA: Se for treino, inclua divisão (ex: ABCDE), exercícios, séries, repetições, tempo de descanso e observações técnicas.
    3. ESTUDOS: Se for plano de estudos, inclua cronograma semanal, blocos de tempo por matéria e metas de revisão.
    4. PESQUISA: Use a internet para buscar as melhores divisões de treino e metodologias de estudo atuais.
    5. TOM DE VOZ: Profissional, organizado e focado em execução.
    6. FORMATO: Use tabelas Markdown sempre que possível.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    return response.text;
  } catch (error) {
    console.error("AI Professor Error:", error);
    return "Não consegui montar seu plano agora. Verifique sua conexão e tente novamente.";
  }
}
