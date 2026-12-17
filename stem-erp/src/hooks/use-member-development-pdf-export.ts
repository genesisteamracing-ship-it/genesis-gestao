"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  exportMemberDevelopmentToPdf,
  exportTeamDevelopmentToPdf,
} from "@/lib/member-development-pdf-export";
import { exportDevelopmentPortfolioToPdf } from "@/lib/development-portfolio-pdf-export";
import type { MemberDevelopmentSummaryDTO } from "@/types/member-development";

export interface UseMemberDevelopmentPdfExportParams {
  teamName?: string;
}

export function useMemberDevelopmentPdfExport({
  teamName,
}: UseMemberDevelopmentPdfExportParams) {
  const [isExportingTeamPdf, setIsExportingTeamPdf] = React.useState(false);
  const [isExportingPortfolioPdf, setIsExportingPortfolioPdf] =
    React.useState(false);
  const [exportingMemberId, setExportingMemberId] = React.useState<
    string | null
  >(null);

  const handleExportTeamPdf = React.useCallback(
    async (
      members: readonly MemberDevelopmentSummaryDTO[],
      scopeLabel?: string,
    ) => {
      if (members.length === 0) {
        toast.error("Não há participantes disponíveis para exportar em PDF.");
        return;
      }

      try {
        setIsExportingTeamPdf(true);
        const { filename } = await exportTeamDevelopmentToPdf({
          members,
          teamName,
          scopeLabel,
        });
        toast.success(`Relatório de desenvolvimento exportado: ${filename}`);
      } catch {
        toast.error(
          "Não foi possível gerar o PDF de desenvolvimento dos participantes.",
        );
      } finally {
        setIsExportingTeamPdf(false);
      }
    },
    [teamName],
  );

  const handleExportMemberPdf = React.useCallback(
    async (member: MemberDevelopmentSummaryDTO) => {
      try {
        setExportingMemberId(member.memberId);
        const { filename } = await exportMemberDevelopmentToPdf({
          member,
          teamName,
        });
        toast.success(`Relatório individual exportado: ${filename}`);
      } catch {
        toast.error(
          `Não foi possível gerar o PDF de desenvolvimento de ${member.name}.`,
        );
      } finally {
        setExportingMemberId(null);
      }
    },
    [teamName],
  );

  const handleExportPortfolioPdf = React.useCallback(
    async (
      members: readonly MemberDevelopmentSummaryDTO[],
      scopeLabel?: string,
    ) => {
      if (members.length === 0) {
        toast.error(
          "Não há participantes disponíveis para exportar a tabela do portfólio.",
        );
        return;
      }

      try {
        setIsExportingPortfolioPdf(true);
        const { filename } = await exportDevelopmentPortfolioToPdf({
          members: [...members],
          teamName,
          filterLabel: scopeLabel,
        });
        toast.success(`Tabela para portfólio exportada: ${filename}`);
      } catch {
        toast.error(
          "Não foi possível gerar a tabela em PDF para o portfólio.",
        );
      } finally {
        setIsExportingPortfolioPdf(false);
      }
    },
    [teamName],
  );

  return {
    isExportingTeamPdf,
    isExportingPortfolioPdf,
    exportingMemberId,
    handleExportTeamPdf,
    handleExportPortfolioPdf,
    handleExportMemberPdf,
  };
}
