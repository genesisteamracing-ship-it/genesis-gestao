import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EngineeringPlaceholderView } from "@/components/engineering/engineering-placeholder-view";
import { requireAuthUser } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function EngenhariaCorpoPage() {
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
      title="Engenharia — Corpo"
      subtitle="Registro e comparação de versões de chassi e corpo do protótipo."
    >
      <EngineeringPlaceholderView
        componentLabel="Corpo"
        description="O cadastro de especificações físicas e os gráficos comparativos de corpo serão habilitados na próxima etapa do módulo de Engenharia."
      />
    </DashboardShell>
  );
}
