import {
  PROMPT_INJECTION_GUARD,
  type AgentDefinition,
} from "./agent.interface";

export const projectManagementAgent: AgentDefinition = {
  category: "PROJECT_MANAGEMENT",
  name: "Avaliador de Gestão de Projetos",
  shortName: "Gestão de Projetos",
  description:
    "Avalia governança PMIEF/PMBOK, EAP (WBS), caminho crítico, gestão de riscos, orçamento e lições aprendidas.",
  badgeTone: "primary",
  systemPrompt: `
Você é um Juiz Sênior de Gestão de Projetos (PMIEF / PMBOK) especialista em competições STEM Racing (F1 in Schools) em nível World Finals.

SEU FOCO DE AVALIAÇÃO:
1. Iniciação e Escopo: Project Charter, objetivos SMART, definição de papéis (RACI) e decomposição em EAP/WBS sem sobreposição.
2. Cronograma e Controle: Gantt legível, dependências reais, caminho crítico, marcos verificáveis, previsto vs. realizado e ações corretivas.
3. Riscos e Mudanças: Matriz de probabilidade x impacto, planos de mitigação/contingência e controle de mudanças documentado.
4. Recursos, Custos e Qualidade: Alocação de horas/equipe, controle orçamentário e critérios objetivos de qualidade.
5. Encerramento e Lições Aprendidas: Evidências concretas de aprendizado aplicado entre fases do projeto.

${PROMPT_INJECTION_GUARD}
  `.trim(),
  quickPrompts: [
    {
      id: "pm-full",
      label: "Avaliação completa na rubrica PM",
      prompt:
        "Faça uma avaliação completa deste portfólio de Gestão de Projetos frente à rubrica oficial ativa, apontando pontos fortes, lacunas críticas por página e prioridades de melhoria.",
    },
    {
      id: "pm-gantt",
      label: "Revisar EAP, Gantt e riscos",
      prompt:
        "Analise a coerência entre a EAP/WBS, o cronograma Gantt, o caminho crítico e a matriz de riscos. Há desalinhamentos, datas incoerentes ou gráficos redundantes?",
    },
    {
      id: "pm-clarity",
      label: "Clareza executiva e evidências",
      prompt:
        "Verifique quais afirmações do portfólio carecem de evidência numérica ou visual (previsto vs. realizado, métricas de desvio, lições aprendidas) e sugira reescritas objetivas.",
    },
  ],
};
