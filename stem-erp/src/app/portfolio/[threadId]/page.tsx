import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PortfolioChatView } from "@/components/portfolio/portfolio-chat-view";
import { requireModuleAccess } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function PortfolioThreadPage({
  params,
}: {
  params: Promise<{ threadId: string }>;
}) {
  const { threadId } = await params;
  const user = await requireModuleAccess("portfolio");
  const { activeTeam, availableTeams } = await resolveActiveTeam(user);

  return (
    <DashboardShell
      currentUser={user}
      activeTeam={activeTeam}
      availableTeams={availableTeams}
      categories={[]}
      budgetResources={[]}
      seasonMonths={
        activeTeam ? getSeasonMonthsFromTeam(activeTeam) : undefined
      }
      title="Análise de Portfólio"
      subtitle="Converse com o agente especialista, acompanhe scorecards e revise sugestões de edição com segurança."
    >
      <PortfolioChatView
        threadId={threadId}
        teamName={activeTeam.name}
        userRole={user.role}
      />
    </DashboardShell>
  );
}
