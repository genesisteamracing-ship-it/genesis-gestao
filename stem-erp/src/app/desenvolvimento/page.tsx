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
    <DevelopmentView
      initialData={initialData}
      shell={{
        currentUser: user,
        activeTeam,
        availableTeams,
        categories: [],
        budgetResources: [],
        seasonMonths: activeTeam
          ? getSeasonMonthsFromTeam(activeTeam)
          : undefined,
      }}
    />
  );
}
