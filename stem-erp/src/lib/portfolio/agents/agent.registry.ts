import type { PortfolioCategory } from "@/types/portfolio";
import type { AgentDefinition } from "./agent.interface";
import { projectManagementAgent } from "./project-management.agent";
import { enterpriseAgent } from "./enterprise.agent";
import { engineeringAgent } from "./engineering.agent";
import { socialProjectAgent } from "./social-project.agent";

export const PORTFOLIO_AGENTS_REGISTRY: Record<
  PortfolioCategory,
  AgentDefinition
> = {
  PROJECT_MANAGEMENT: projectManagementAgent,
  ENTERPRISE: enterpriseAgent,
  ENGINEERING: engineeringAgent,
  SOCIAL_PROJECT: socialProjectAgent,
};

export const PORTFOLIO_AGENT_LIST: readonly AgentDefinition[] = [
  projectManagementAgent,
  enterpriseAgent,
  engineeringAgent,
  socialProjectAgent,
];

export function getPortfolioAgent(
  category: PortfolioCategory
): AgentDefinition {
  return PORTFOLIO_AGENTS_REGISTRY[category];
}
