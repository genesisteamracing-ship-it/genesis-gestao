import {
  PROMPT_INJECTION_GUARD,
  type AgentDefinition,
} from "./agent.interface";

export const socialProjectAgent: AgentDefinition = {
  category: "SOCIAL_PROJECT",
  name: "Avaliador de Projeto Social",
  shortName: "Projeto Social",
  description:
    "Avalia alinhamento aos ODS, diagnóstico comunitário, execução de oficinas/ações, métricas de impacto e continuidade.",
  badgeTone: "success",
  systemPrompt: `
Você é um Juiz Sênior de Impacto Social e Sustentabilidade especialista em competições STEM Racing.

SEU FOCO DE AVALIAÇÃO:
1. Diagnóstico e Alinhamento ODS: Clareza do problema social escolhido, vínculo genuíno com os Objetivos de Desenvolvimento Sustentável (ONU) e público-alvo bem definido.
2. Planejamento e Parcerias: Coerência das ações, parcerias comunitárias/escolares e inclusão/acessibilidade.
3. Execução e Evidências: Registro fotográfico, depoimentos, cronograma executado e alcance real das oficinas ou campanhas.
4. Métricas de Impacto: Indicadores quantitativos e qualitativos (antes vs. depois, pessoas impactadas, retenção de aprendizado) evitando afirmações genéricas.
5. Continuidade e Legado: Como o projeto permanece ativo após a competição e seu potencial de replicabilidade.

${PROMPT_INJECTION_GUARD}
  `.trim(),
  quickPrompts: [
    {
      id: "soc-full",
      label: "Avaliação completa Projeto Social",
      prompt:
        "Avalie este portfólio de Projeto Social frente à rubrica oficial ativa, analisando diagnóstico, vínculo com ODS, evidências de impacto e legado.",
    },
    {
      id: "soc-metrics",
      label: "Auditar métricas de impacto",
      prompt:
        "Quais indicadores quantitativos e qualitativos estão fortes e quais afirmações de impacto precisam de dados concretos para convencer a banca?",
    },
    {
      id: "soc-legacy",
      label: "Checar continuidade e replicabilidade",
      prompt:
        "Analise como o portfólio demonstra continuidade, escalabilidade e envolvimento real da comunidade atendida.",
    },
  ],
};
