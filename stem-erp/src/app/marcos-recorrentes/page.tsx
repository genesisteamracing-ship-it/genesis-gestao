import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { getDashboardMetricsAction } from "@/actions/financial-actions";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RecurringMilestonesView } from "@/components/recurring-milestones/recurring-milestones-view";
import { requireAuthUser } from "@/services/auth-service";
import { listRecurringMilestonesService } from "@/services/recurring-milestone-service";

export const dynamic = "force-dynamic";

export default async function MarcosRecorrentesPage() {
  const user = await requireAuthUser();
  if (user.role !== UserRole.SUPER_ADMIN) {
    redirect("/dashboard");
  }

  const [dashboardMetrics, initialItems] = await Promise.all([
    getDashboardMetricsAction(),
    listRecurringMilestonesService(user),
  ]);

  return (
    <DashboardShell
      title="Marcos Recorrentes"
      subtitle="Cadastre e gerencie os marcos recorrentes por setor que aparecem no Gantt de todas as temporadas e desbloqueiam os 7 níveis de bancada"
      currentUser={dashboardMetrics.currentUser}
      activeTeam={dashboardMetrics.activeTeam}
      availableTeams={dashboardMetrics.availableTeams}
      categories={dashboardMetrics.categories}
      budgetResources={dashboardMetrics.budgetResources}
      seasonMonths={dashboardMetrics.seasonMonths}
      headerAction={null}
    >
      <RecurringMilestonesView initialItems={initialItems} />
    </DashboardShell>
  );
}
