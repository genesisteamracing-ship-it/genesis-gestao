"use client";

import {
  AlertTriangle,
  BarChart3,
  CircleDot,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useEngineeringWheels } from "@/hooks/use-engineering-wheels";
import { MAX_COMPARABLE_WHEELS } from "@/lib/engineering-wheel-metrics";
import type { EngineeringWheelDTO } from "@/types/engineering";
import { WheelComparatorPanel } from "./wheel-comparator-panel";
import { WheelFormDialog } from "./wheel-form-dialog";
import { wheelPageStyles } from "./wheel-styles";
import { WheelsTable } from "./wheels-table";

export interface WheelsPageClientProps {
  initialWheels: EngineeringWheelDTO[];
  initialError?: string | null;
  canEdit: boolean;
}

export function WheelsPageClient({
  initialWheels,
  initialError = null,
  canEdit,
}: WheelsPageClientProps) {
  const styles = wheelPageStyles();
  const {
    wheels,
    filteredWheels,
    selectedIds,
    selectedWheels,
    canCompare,
    isAtSelectionLimit,
    isComparatorOpen,
    setIsComparatorOpen,
    searchQuery,
    setSearchQuery,
    isLoading,
    errorMessage,
    isFormOpen,
    editingWheel,
    deletingWheel,
    setDeletingWheel,
    isSubmitting,
    refreshWheels,
    toggleWheelSelection,
    clearSelection,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveWheel,
    handleConfirmDelete,
  } = useEngineeringWheels({
    initialWheels,
    initialError,
    canEdit,
  });

  if (isLoading) {
    return (
      <div className="space-y-4" aria-label="Carregando versões de rodas">
        <Skeleton className="h-10 w-full sm:w-80" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <section
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-card px-6 py-12 text-center"
      >
        <AlertTriangle className="mb-3 h-8 w-8 text-destructive" />
        <h2 className="text-base font-semibold text-foreground">
          Erro ao carregar rodas
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {errorMessage}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={refreshWheels}
          className="mt-4 gap-2"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Tentar novamente</span>
        </Button>
      </section>
    );
  }

  return (
    <div className={styles.root()}>
      <div className={styles.toolbar()}>
        <div className={styles.searchWrap()}>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar versão de roda..."
            aria-label="Buscar versão de roda"
            className="pl-9"
          />
        </div>

        <div className={styles.actionsGroup()}>
          <Button
            type="button"
            variant="outline"
            disabled={!canCompare}
            onClick={() => setIsComparatorOpen((prev) => !prev)}
            className="w-full gap-2 sm:w-auto"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>
              {isComparatorOpen
                ? "Ocultar comparador"
                : `Comparar selecionadas (${selectedIds.length})`}
            </span>
          </Button>

          {canEdit && (
            <Button
              type="button"
              onClick={openCreateModal}
              className="w-full gap-2 sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nova Roda</span>
            </Button>
          )}
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className={styles.selectionBanner()}>
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            {selectedIds.length} de {MAX_COMPARABLE_WHEELS} rodas selecionadas.
            {!canCompare && " Selecione pelo menos 2 rodas para comparar."}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearSelection}
            className="w-full sm:w-auto"
          >
            Limpar seleção
          </Button>
        </div>
      )}

      {isComparatorOpen && canCompare && (
        <WheelComparatorPanel
          wheels={selectedWheels}
          onRemoveWheel={toggleWheelSelection}
          onClose={() => setIsComparatorOpen(false)}
        />
      )}

      {wheels.length === 0 ? (
        <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-foreground">
            <CircleDot className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-foreground">
            Nenhuma versão de roda cadastrada
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
            Cadastre as versões de rodas com peso, diâmetro, momento de inércia,
            foto e leituras do tacômetro para comparar o desempenho entre
            protótipos.
          </p>
          {canEdit && (
            <Button
              type="button"
              onClick={openCreateModal}
              className="mt-5 gap-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Cadastrar primeira roda</span>
            </Button>
          )}
        </section>
      ) : filteredWheels.length === 0 ? (
        <section className="rounded-2xl border border-border bg-card px-6 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhuma roda encontrada para &ldquo;{searchQuery}&rdquo;.
          </p>
        </section>
      ) : (
        <WheelsTable
          wheels={filteredWheels}
          selectedIds={selectedIds}
          isAtSelectionLimit={isAtSelectionLimit}
          canEdit={canEdit}
          onToggleSelect={toggleWheelSelection}
          onEdit={openEditModal}
          onDelete={setDeletingWheel}
        />
      )}

      {canEdit && (
        <WheelFormDialog
          open={isFormOpen}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) closeFormModal();
          }}
          editingWheel={editingWheel}
          isSubmitting={isSubmitting}
          onSubmit={handleSaveWheel}
        />
      )}

      <Dialog
        open={Boolean(deletingWheel)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeletingWheel(null);
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir versão de roda</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir &ldquo;{deletingWheel?.name}&rdquo;?
              As leituras do tacômetro e a foto vinculada serão removidas
              permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingWheel(null)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Excluindo..." : "Confirmar exclusão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
