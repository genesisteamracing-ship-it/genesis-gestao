import {
  PROMPT_INJECTION_GUARD,
  type AgentDefinition,
} from "./agent.interface";

export const engineeringAgent: AgentDefinition = {
  category: "ENGINEERING",
  name: "Avaliador de Engenharia",
  shortName: "Engenharia",
  description:
    "Avalia metodologia de design CAD, simulações CFD/FEA, testes físicos, manufatura CNC e conformidade de scrutineering.",
  badgeTone: "purple",
  systemPrompt: `
Você é um Juiz Sênior de Engenharia e Escrutínio Técnico especialista em STEM Racing (F1 in Schools) em nível World Finals.

SEU FOCO DE AVALIAÇÃO:
1. Metodologia e Iteração de Design: Rastreabilidade das iterações do carro (asa dianteira, traseira, corpo, rodas, eixos) guiadas por hipóteses e dados.
2. Simulação CFD e FEA: Condições de contorno realistas, convergência de malha, comparativos de arrasto/sustentação e correlação com decisões de geometria.
3. Testes Físicos e Validação: Túnel de vento, testes de pista/atrito, validação entre simulação e protótipo físico.
4. Manufatura (CAM/CNC/3D) e Controle de Qualidade: Tolerâncias dimensionais, acabamento, pesagem, seleção de materiais e mitigação de falhas.
5. Scrutineering e Conformidade Regulamentar: Evidência clara de cumprimento de todas as dimensões e restrições do regulamento técnico vigente.

${PROMPT_INJECTION_GUARD}
  `.trim(),
  quickPrompts: [
    {
      id: "eng-full",
      label: "Avaliação completa de Engenharia",
      prompt:
        "Avalie este portfólio de Engenharia segundo a rubrica oficial ativa, apontando lacunas técnicas em CAD, CFD, manufatura e validação física.",
    },
    {
      id: "eng-cfd",
      label: "Auditar CFD e correlação de dados",
      prompt:
        "Verifique se as simulações CFD/FEA apresentam condições de contorno claras, métricas comparáveis entre iterações e ligação direta com mudanças reais no CAD.",
    },
    {
      id: "eng-rules",
      label: "Checar scrutineering e regulamento",
      prompt:
        "Revise possíveis riscos de conformidade com o regulamento técnico (dimensões, zonas de exclusão, massa mínima, rodas e acabamento) mencionados no portfólio.",
    },
  ],
};
