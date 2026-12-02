import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getDashboardMetricsAction } from "@/actions/financial-actions";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RecurringMilestonesView } from "@/components/recurring-milestones/recurring-milestones-view";
import { requireAuthUser } from "@/services/auth-service";
import {
  listAvailablePhaseNamesService,
  listRecurringMilestonesService,
} from "@/services/recurring-milestone-service";

export const dynamic = "force-dynamic";

export default async function MarcosRecorrentesPage() {
  const user = await requireAuthUser();
  if (user.role !== UserRole.SUPER_ADMIN) {
    redirect("/dashboard");
  }

  const [dashboardMetrics, initialItems, availablePhaseNames] =
    await Promise.all([
      getDashboardMetricsAction(),
      listRecurringMilestonesService(user),
      listAvailablePhaseNamesService(user),
    ]);

  return (
    <DashboardShell
      title="Marcos Recorrentes"
      subtitle="Cadastre e gerencie os marcos recorrentes por setor ou para todos os setores, vinculados às fases do Gantt"
      currentUser={dashboardMetrics.currentUser}
      activeTeam={dashboardMetrics.activeTeam}
      availableTeams={dashboardMetrics.availableTeams}
      categories={dashboardMetrics.categories}
      budgetResources={dashboardMetrics.budgetResources}
      seasonMonths={dashboardMetrics.seasonMonths}
      headerAction={null}
    >
      <RecurringMilestonesView
        initialItems={initialItems}
        availablePhaseNames={availablePhaseNames}
      />
    </DashboardShell>
  );
}
