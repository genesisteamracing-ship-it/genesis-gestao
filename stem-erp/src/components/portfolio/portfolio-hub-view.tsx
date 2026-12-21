"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Plus, Search } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  canArchivePortfolioThread,
  canManageCanvaConnection,
  canManageTeamContext,
  canMutatePortfolio,
} from "@/lib/portfolio/permissions";
import { usePortfolioHub } from "@/hooks/portfolio/use-portfolio-hub";
import { usePortfolioCanva } from "@/hooks/portfolio/use-portfolio-canva";
import { getPortfolioAgent } from "@/lib/portfolio/agents/agent.registry";
import type { PortfolioCategory, PortfolioThreadStatus } from "@/types/portfolio";
import { AgentSelectorCards } from "./agent-selector-cards";
import { CanvaConnectionBanner } from "./canva-connection-banner";
import { NewThreadDialog } from "./new-thread-dialog";
import { ThreadsTable } from "./threads-table";

interface PortfolioHubViewProps {
  season: string;
  userRole: UserRole;
}

export function PortfolioHubView({ season, userRole }: PortfolioHubViewProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const hub = usePortfolioHub(season);
  const canva = usePortfolioCanva();

  const canCreate = canMutatePortfolio(userRole);
  const canManageContext = canManageTeamContext(userRole);
  const canManageCanva = canManageCanvaConnection(userRole);
  const canArchive = canArchivePortfolioThread(userRole);
  const reconnectRequired = canva.designsError?.code === "CANVA_RECONNECT_REQUIRED";

  return (
    <div className="space-y-6">
      <CanvaConnectionBanner
        status={canva.status}
        isLoading={canva.isLoadingStatus}
        canManage={canManageCanva}
        reconnectRequired={reconnectRequired}
        isDisconnecting={canva.isDisconnecting}
        onDisconnect={() => canva.disconnect()}
      />

      <AgentSelectorCards
        selected={hub.category}
        onSelect={hub.setCategory}
        isStartingChat={hub.isCreating}
        onQuickStartChat={
          canCreate
            ? async (category: PortfolioCategory) => {
                const agent = getPortfolioAgent(category);
                const created = await hub.createThread({
                  title: `Chat ${agent.shortName} — ${new Date().toLocaleDateString("pt-BR")}`,
                  category,
                  season,
                  sourceType: "PDF_UPLOAD",
                  pdfFile: null,
                });
                router.push(`/portfolio/${created.id}`);
              }
            : undefined
        }
      />

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={hub.search}
                onChange={(e) => hub.setSearch(e.target.value)}
                placeholder="Buscar análise..."
                className="pl-9"
              />
            </div>

            <Select
              value={hub.status}
              onValueChange={(v) => hub.setStatus(v as PortfolioThreadStatus)}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Ativas</SelectItem>
                <SelectItem value="ARCHIVED">Arquivadas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {canManageContext && (
              <Button asChild variant="outline" size="sm" className="w-full sm:w-auto gap-1.5">
                <Link href="/portfolio/contexto">
                  <BookOpen className="h-4 w-4" />
                  Documentos de Contexto
                </Link>
              </Button>
            )}
            {canCreate && (
              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                className="w-full sm:w-auto gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Nova Análise
              </Button>
            )}
          </div>
        </div>

        <ThreadsTable
          items={hub.data?.items ?? []}
          total={hub.data?.total ?? 0}
          page={hub.page}
          isLoading={hub.isLoading}
          isError={hub.isError}
          canArchive={canArchive}
          onPageChange={hub.setPage}
          onRetry={() => void hub.refetch()}
          onToggleArchive={(threadId, nextStatus) =>
            hub.toggleArchive({ threadId, nextStatus })
          }
        />
      </section>

      <NewThreadDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultSeason={season}
        canvaConnected={Boolean(canva.status?.connected && !reconnectRequired)}
        canvaDesigns={canva.designs}
        isLoadingDesigns={canva.isLoadingDesigns}
        isCreating={hub.isCreating}
        onCreate={async (payload) => {
          const created = await hub.createThread(payload);
          router.push(`/portfolio/${created.id}`);
        }}
      />
    </div>
  );
}
