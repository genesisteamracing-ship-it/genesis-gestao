import { getDashboardMetricsAction } from "@/actions/financial-actions";
import { requireModuleAccess } from "@/services/auth-service";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ResourcesDataTable } from "@/components/tables/resources-data-table";
import { CreateBudgetResourceDialog } from "@/components/modals/create-budget-resource-dialog";

export const dynamic = "force-dynamic";

export default async function PlanejamentoPage() {
  const [, metrics] = await Promise.all([
    requireModuleAccess("finance"),
    getDashboardMetricsAction(),
  ]);

  return (
    <DashboardShell
      title="Planejamento"
      subtitle="Estrutura de contas, teto de gastos e orçamento previsto da temporada"
      currentUser={metrics.currentUser}
      activeTeam={metrics.activeTeam}
      availableTeams={metrics.availableTeams}
      categories={metrics.categories}
      budgetResources={metrics.budgetResources}
      seasonMonths={metrics.seasonMonths}
      headerAction={
        <CreateBudgetResourceDialog
          categories={metrics.categories}
          ownFundsMethods={metrics.ownFundsMethods}
          sponsorStakeholders={metrics.sponsorStakeholders}
          teamMembers={metrics.teamMembers}
          currentUser={metrics.currentUser}
          triggerLabel="+ Planejar Recurso"
        />
      }
    >
      <ResourcesDataTable
        resources={metrics.budgetResources}
        schedule={metrics.schedule}
        categories={metrics.categories}
        ownFundsMethods={metrics.ownFundsMethods}
        sponsorStakeholders={metrics.sponsorStakeholders}
        teamMembers={metrics.teamMembers}
        teamName={metrics.activeTeam.name}
        seasonLabel={metrics.activeTeam.season.label}
      />
    </DashboardShell>
  );
}
