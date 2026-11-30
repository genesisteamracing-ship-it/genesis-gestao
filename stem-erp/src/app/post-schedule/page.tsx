import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PostScheduleView } from "@/components/post-schedule/post-schedule-view";
import { requireModuleAccess } from "@/services/auth-service";
import {
  getSeasonMonthsFromTeam,
  resolveActiveTeam,
} from "@/services/financial-service";
import { getPostScheduleDataService } from "@/services/post-schedule-service";

export const dynamic = "force-dynamic";

export default async function PostSchedulePage() {
  const user = await requireModuleAccess("postSchedule");
  const { activeTeam, availableTeams } = await resolveActiveTeam(user);
  const currentYear = new Date().getFullYear();
  const initialData = await getPostScheduleDataService(user, currentYear);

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
      title="Post Schedule"
      subtitle="Planejamento do cronograma de posts, feriados e aniversários da equipe na temporada ativa."
    >
      <PostScheduleView initialData={initialData} />
    </DashboardShell>
  );
}
