import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DevelopmentView } from "@/components/development/development-view";
import { requireModuleAccess } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";
import { getMemberDevelopmentPageDataService } from "@/services/member-development-service";

export const dynamic = "force-dynamic";

export default async function DesenvolvimentoPage() {
  const user = await requireModuleAccess("development");
  const { activeTeam, availableTeams } = await resolveActiveTeam(user);
  const initialData = await getMemberDevelopmentPageDataService(user);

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
      title="Desenvolvimento de Membros"
      subtitle="Acompanhamento de metas, tarefas e evolução automática por níveis (Introdução, Inicial, Intermediário e Avançado)."
    >
      <DevelopmentView initialData={initialData} />
    </DashboardShell>
  );
}
