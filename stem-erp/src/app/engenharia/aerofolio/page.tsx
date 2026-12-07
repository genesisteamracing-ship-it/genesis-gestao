import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EngineeringPlaceholderView } from "@/components/engineering/engineering-placeholder-view";
import { requireAuthUser } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function EngenhariaAerofolioPage() {
  const user = await requireAuthUser();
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
      title="Engenharia — Aerofólio"
      subtitle="Registro e comparação aerodinâmica de versões de aerofólios."
    >
      <EngineeringPlaceholderView
        componentLabel="Aerofólio"
        description="O cadastro de parâmetros aerodinâmicos e os gráficos comparativos de aerofólio serão habilitados na próxima etapa do módulo de Engenharia."
      />
    </DashboardShell>
  );
}
