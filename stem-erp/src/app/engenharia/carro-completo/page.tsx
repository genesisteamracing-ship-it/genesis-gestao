import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EngineeringPlaceholderView } from "@/components/engineering/engineering-placeholder-view";
import { requireAuthUser } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function EngenhariaCarroCompletoPage() {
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
      title="Engenharia — Carro Completo"
      subtitle="Combinação de configurações de rodas, corpo e aerofólio para comparação global."
    >
      <EngineeringPlaceholderView
        componentLabel="Carro Completo"
        description="A montagem e comparação integrada entre configurações completas do carro será habilitada após a definição dos demais componentes."
      />
    </DashboardShell>
  );
}
