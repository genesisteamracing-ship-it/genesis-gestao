import { Suspense } from "react";
import { getDashboardMetricsAction } from "@/actions/financial-actions";
import { getProjectCharterBundleAction } from "@/actions/project-charter.actions";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProjectCharterView } from "@/components/project-charter/project-charter-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireModuleAccess } from "@/services/auth-service";

export const dynamic = "force-dynamic";

function ProjectCharterLoadingFallback() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">
      <Skeleton className="h-16 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}

export default async function ProjectCharterPage() {
  const [currentUser, dashboardMetrics, bundleResult] = await Promise.all([
    requireModuleAccess("documents"),
    getDashboardMetricsAction(),
    getProjectCharterBundleAction(),
  ]);

  if (!bundleResult.success) {
    return (
      <DashboardShell
        currentUser={currentUser}
        availableTeams={dashboardMetrics.availableTeams}
        activeTeam={dashboardMetrics.activeTeam}
        categories={dashboardMetrics.categories}
        budgetResources={dashboardMetrics.budgetResources}
        title="Project Charter"
        subtitle="Estruture o Termo de Abertura com os dados manuais e consolidados da equipe."
      >
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-destructive"
        >
          {bundleResult.error}
        </div>
      </DashboardShell>
    );
  }

  return (
    <Suspense fallback={<ProjectCharterLoadingFallback />}>
      <ProjectCharterView
        key={`${bundleResult.data.team.id}-${bundleResult.data.team.seasonLabel}`}
        currentUser={currentUser}
        dashboardMetrics={dashboardMetrics}
        initialBundle={bundleResult.data}
      />
    </Suspense>
  );
}
