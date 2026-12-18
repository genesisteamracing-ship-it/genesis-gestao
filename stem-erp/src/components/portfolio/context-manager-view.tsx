"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search } from "lucide-react";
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
  canManageGlobalContext,
  canManageTeamContext,
} from "@/lib/portfolio/permissions";
import { usePortfolioContext } from "@/hooks/portfolio/use-portfolio-context";
import type { ContextDocType, PortfolioCategory } from "@/types/portfolio";
import { ContextDocumentsTable } from "./context-documents-table";
import { ContextUploadDialog } from "./context-upload-dialog";

interface ContextManagerViewProps {
  season: string;
  userRole: UserRole;
}

export function ContextManagerView({
  season,
  userRole,
}: ContextManagerViewProps) {
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const ctx = usePortfolioContext(season);

  const canManage = canManageTeamContext(userRole);
  const isSuperAdmin = canManageGlobalContext(userRole);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <Button asChild variant="outline" size="sm" className="w-full sm:w-auto gap-1.5">
            <Link href="/portfolio">
              <ArrowLeft className="h-4 w-4" />
              Voltar ao Hub
            </Link>
          </Button>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={ctx.search}
              onChange={(e) => ctx.setSearch(e.target.value)}
              placeholder="Buscar documento..."
              className="pl-9"
            />
          </div>

          <Select
            value={ctx.category}
            onValueChange={(v) => ctx.setCategory(v as PortfolioCategory | "ALL")}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas as disciplinas</SelectItem>
              <SelectItem value="PROJECT_MANAGEMENT">Gestão de Projetos</SelectItem>
              <SelectItem value="ENTERPRISE">Empreendimento</SelectItem>
              <SelectItem value="ENGINEERING">Engenharia</SelectItem>
              <SelectItem value="SOCIAL_PROJECT">Projeto Social</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={ctx.docType}
            onValueChange={(v) => ctx.setDocType(v as ContextDocType | "ALL")}
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os tipos</SelectItem>
              <SelectItem value="RUBRIC">Rubricas</SelectItem>
              <SelectItem value="BENCHMARK">Benchmarks</SelectItem>
              <SelectItem value="REGULATION">Regulamentos</SelectItem>
              <SelectItem value="TEMPLATE">Modelos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {canManage && (
          <Button
            type="button"
            size="sm"
            onClick={() => setUploadOpen(true)}
            className="w-full sm:w-auto gap-1.5"
          >
            <Plus className="h-4 w-4" />
            Novo Documento
          </Button>
        )}
      </div>

      <ContextDocumentsTable
        items={ctx.data?.items ?? []}
        total={ctx.data?.total ?? 0}
        page={ctx.page}
        isLoading={ctx.isLoading}
        isError={ctx.isError}
        canManage={canManage}
        isSuperAdmin={isSuperAdmin}
        onPageChange={ctx.setPage}
        onRetry={() => void ctx.refetch()}
        onToggleActive={(docId, isActive) => ctx.toggleActive({ docId, isActive })}
        onDelete={(docId) => ctx.deleteDocument(docId)}
      />

      <ContextUploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        defaultSeason={season}
        canCreateGlobal={isSuperAdmin}
        isUploading={ctx.isUploading}
        onSubmitDocument={ctx.uploadDocument}
      />
    </div>
  );
}
