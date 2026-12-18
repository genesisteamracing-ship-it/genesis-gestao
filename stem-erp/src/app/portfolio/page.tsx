import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PortfolioHubView } from "@/components/portfolio/portfolio-hub-view";
import { requireModuleAccess } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function PortfolioHubPage() {
  const user = await requireModuleAccess("portfolio");
  const { activeTeam, availableTeams } = await resolveActiveTeam(user);
  const season = activeTeam.season?.label ?? "2026/2027";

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
      title="Portfólios"
      subtitle="Avaliação assistida por agentes especialistas, scorecards oficiais e revisão integrada ao Canva."
    >
      <PortfolioHubView season={season} userRole={user.role} />
    </DashboardShell>
  );
}
