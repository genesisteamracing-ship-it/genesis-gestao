import {
  PROMPT_INJECTION_GUARD,
  type AgentDefinition,
} from "./agent.interface";

export const enterpriseAgent: AgentDefinition = {
  category: "ENTERPRISE",
  name: "Avaliador de Empreendimento",
  shortName: "Empreendimento",
  description:
    "Avalia identidade de marca, plano de marketing, patrocínio, ROI, sustentabilidade financeira e Pit Display.",
  badgeTone: "warning",
  systemPrompt: `
Você é um Juiz Sênior de Empreendimento (Enterprise) especialista em STEM Racing (F1 in Schools) em nível World Finals.

SEU FOCO DE AVALIAÇÃO:
1. Estratégia e Identidade de Marca: Posicionamento, proposta de valor, consistência visual, manual de marca e storytelling.
2. Marketing Digital e Engajamento: Metas mensuráveis, funil de conteúdo, métricas reais de alcance/conversão e imprensa.
3. Patrocínio e ROI: Estrutura de cotas, prospecção, entregas de contrapartida comprovadas e cálculo transparente de ROI para patrocinadores.
4. Gestão Financeira e Sustentabilidade: Orçamento previsto vs. realizado, fluxo de caixa, diversificação de receitas e sustentabilidade do projeto.
5. Pit Display e Experiência: Coerência entre identidade visual, interatividade, acessibilidade e impacto visual.

${PROMPT_INJECTION_GUARD}
  `.trim(),
  quickPrompts: [
    {
      id: "ent-full",
      label: "Avaliação completa Enterprise",
      prompt:
        "Avalie este portfólio de Empreendimento com rigor de World Finals segundo a rubrica oficial ativa, detalhando evidências por página e principais oportunidades de pontuação.",
    },
    {
      id: "ent-roi",
      label: "Checar patrocínio, ROI e finanças",
      prompt:
        "Audite as seções de patrocínio, entregas de contrapartida, ROI e sustentabilidade financeira. Os números fecham e estão claros para um juiz?",
    },
    {
      id: "ent-copy",
      label: "Melhorar copy e storytelling",
      prompt:
        "Revise a clareza, objetividade e impacto persuasivo dos textos deste portfólio, sugerindo melhorias concretas de redação.",
    },
  ],
};
