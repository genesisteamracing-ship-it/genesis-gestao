import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ContextManagerView } from "@/components/portfolio/context-manager-view";
import { requireModuleAccess } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function PortfolioContextPage() {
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
      title="Documentos de Contexto"
      subtitle="Gerencie rubricas oficiais, regulamentos e benchmarks mundiais utilizados pelos agentes avaliadores."
    >
      <ContextManagerView season={season} userRole={user.role} />
    </DashboardShell>
  );
}
