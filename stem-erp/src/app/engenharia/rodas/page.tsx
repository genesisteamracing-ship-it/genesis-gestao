import { UserRole } from "@prisma/client";
import { getEngineeringWheelsAction } from "@/actions/engineering-wheels";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { WheelsPageClient } from "@/components/engineering/wheels-page-client";
import { requireAuthUser } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";

export const dynamic = "force-dynamic";

export default async function EngenhariaRodasPage() {
  const user = await requireAuthUser();
  const { activeTeam, availableTeams } = await resolveActiveTeam(user);
  const wheelsResult = await getEngineeringWheelsAction();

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
      title="Engenharia — Rodas"
      subtitle="Cadastro de versões de rodas, leituras de tacômetro (Tempo × RPM) e comparação de desempenho."
    >
      <WheelsPageClient
        initialWheels={wheelsResult.success ? wheelsResult.data : []}
        initialError={wheelsResult.success ? null : wheelsResult.error}
        canEdit={user.role !== UserRole.AUDITOR}
      />
    </DashboardShell>
  );
}
