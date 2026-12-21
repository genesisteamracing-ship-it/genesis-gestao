import { NextResponse } from "next/server";
import type { AuthenticatedUserDTO } from "@/types/auth";
import { getCurrentUserFromSession } from "@/services/auth-service";
import { resolveActiveTeam } from "@/services/financial-service";
import { canMutatePortfolio } from "./permissions";

export interface ResolvedPortfolioSession {
  user: AuthenticatedUserDTO;
  teamId: string;
  teamName: string;
  season: string;
}

export async function requirePortfolioSession(options?: {
  requireMutation?: boolean;
}): Promise<
  | { ok: true; session: ResolvedPortfolioSession }
  | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUserFromSession();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sessão inválida ou expirada. Faça login novamente." },
        { status: 401 }
      ),
    };
  }

  if (options?.requireMutation && !canMutatePortfolio(user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Perfil Auditor possui acesso estritamente somente leitura." },
        { status: 403 }
      ),
    };
  }

  const { activeTeam } = await resolveActiveTeam(user);
  if (!activeTeam?.id) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Nenhuma equipe ativa encontrada para esta sessão." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    session: {
      user,
      teamId: activeTeam.id,
      teamName: activeTeam.name,
      season: activeTeam.season?.label?.trim() || "2026/2027",
    },
  };
}
