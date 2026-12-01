import type { jsPDF } from "jspdf";
import { getStoredLocale, type AppLocale } from "@/lib/i18n/locale-types";
import {
  resolveTranslatedPdfText,
  translatePdfTexts,
} from "@/lib/i18n/pdf-translate-client";
import {
  buildRiskPathPdfFilename,
  computeRiskPathDiagramLayout,
  RISK_PATH_PDF_COLORS,
  type RiskPathDiagramEdge,
  type RiskPathDiagramLayout,
  type RiskPathDiagramNode,
} from "@/lib/risk-path-diagram-layout";
import type { TaskEdge, TaskRecord, TaskRisk } from "@/types/tasks";

export interface ExportRiskPathPdfParams {
  tasks: readonly TaskRecord[];
  edges: readonly TaskEdge[];
  selectedRisk: TaskRisk | null;
  teamName?: string;
  sectorLabel?: string;
  includeTaskIds?: ReadonlySet<string>;
  locale?: AppLocale;
}

function drawChamferedRect(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  chamfer: number,
  style: "F" | "S" | "FD"
): void {
  const c = Math.min(chamfer, width / 4, height / 2.2);
  // Chanfro no canto superior direito e canto inferior esquerdo (fiel à imagem de referência)
  const vectors: [number, number][] = [
    [width - c, 0],
    [c, c],
    [0, height - c],
    [-(width - c), 0],
    [-c, -c],
    [0, -(height - c)],
  ];
  doc.lines(vectors, x, y, [1, 1], style, true);
}

function drawBanner(doc: jsPDF, layout: RiskPathDiagramLayout): void {
  const C = RISK_PATH_PDF_COLORS;
  const { x, y, width, height, chamfer } = layout.banner;

  doc.setFillColor(...C.brandNavy);
  doc.setDrawColor(...C.brandNavy);
  doc.setLineWidth(0.4);
  drawChamferedRect(doc, x, y, width, height, chamfer, "FD");

  // Filete amarelo oficial da equipe na base do banner
  doc.setFillColor(...C.brandYellow);
  doc.rect(x + chamfer, y + height - 1.1, width - chamfer * 2, 1.1, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...C.white);
  doc.text(layout.title, x + width / 2, y + height / 2 + 1.1, {
    align: "center",
    maxWidth: width - 12,
  });
}

function drawLegend(
  doc: jsPDF,
  layout: RiskPathDiagramLayout,
  locale: AppLocale
): void {
  const C = RISK_PATH_PDF_COLORS;
  const isEn = locale === "en-US";
  const y = layout.legendY;
  let cx = layout.canvas.x;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);

  // Destaque do caminho de risco (azul oficial + acento amarelo)
  doc.setFillColor(...C.brandBlue);
  doc.setDrawColor(...C.brandNavy);
  doc.setLineWidth(0.35);
  drawChamferedRect(doc, cx, y - 3, 6.2, 3.8, 1.2, "FD");
  doc.setTextColor(...C.brandNavy);
  const highlightedLabel = isEn
    ? "Highlighted risk path"
    : "Caminho de risco destacado";
  doc.text(highlightedLabel, cx + 8, y, { align: "left" });
  cx += 8 + doc.getTextWidth(highlightedLabel) + 8;

  // Demais atividades (fundo branco + borda escura)
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.textPrimary);
  doc.setLineWidth(0.3);
  drawChamferedRect(doc, cx, y - 3, 6.2, 3.8, 1.2, "FD");
  doc.setTextColor(...C.textPrimary);
  const parallelLabel = isEn ? "Other activities" : "Demais atividades";
  doc.text(parallelLabel, cx + 8, y, { align: "left" });

  // Metadados à direita (Equipe + Duração total do caminho)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...C.textSecondary);
  const rightMeta = `${layout.subtitle}  •  ${
    isEn ? "Path duration" : "Duração do caminho"
  }: ${layout.totalPathDaysLabel}`;
  doc.text(rightMeta, layout.canvas.x + layout.canvas.width, y, {
    align: "right",
  });
}

function drawOrthogonalEdge(
  doc: jsPDF,
  edge: RiskPathDiagramEdge
): void {
  const C = RISK_PATH_PDF_COLORS;
  const color = edge.isHighlighted ? C.brandNavy : C.textSecondary;
  const points =
    edge.points && edge.points.length >= 2
      ? edge.points
      : [
          { x: edge.startX, y: edge.startY },
          { x: edge.startX + (edge.endX - edge.startX) * 0.5, y: edge.startY },
          { x: edge.startX + (edge.endX - edge.startX) * 0.5, y: edge.endY },
          { x: edge.endX, y: edge.endY },
        ];

  const strokeWidth = edge.isHighlighted ? 0.72 : 0.36;
  const arrow = edge.isHighlighted ? 1.65 : 1.3;
  const lastIdx = points.length - 1;

  // Halo branco sutil por baixo de cada segmento para dar leitura nítida em cruzamentos perpendiculares
  doc.setDrawColor(...C.white);
  doc.setLineWidth(strokeWidth + 0.72);
  for (let i = 0; i < lastIdx; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const endX = i === lastIdx - 1 ? p2.x - arrow * 1.15 : p2.x;
    doc.line(p1.x, p1.y, endX, p2.y);
  }

  doc.setDrawColor(...color);
  doc.setFillColor(...color);
  doc.setLineWidth(strokeWidth);

  for (let i = 0; i < lastIdx; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const endX = i === lastIdx - 1 ? p2.x - arrow * 1.15 : p2.x;
    doc.line(p1.x, p1.y, endX, p2.y);
  }

  // Ponto de origem na borda do nó antecessor para identificar claramente de onde a seta sai
  const origin = points[0];
  doc.circle(origin.x, origin.y, edge.isHighlighted ? 0.72 : 0.48, "F");

  // Ponta de seta na borda esquerda do nó sucessor
  const tip = points[lastIdx];
  doc.triangle(
    tip.x,
    tip.y,
    tip.x - arrow * 1.45,
    tip.y - arrow * 0.75,
    tip.x - arrow * 1.45,
    tip.y + arrow * 0.75,
    "F"
  );
}

function drawDiagramNode(
  doc: jsPDF,
  node: RiskPathDiagramNode,
  translatedTitle: string
): void {
  const C = RISK_PATH_PDF_COLORS;
  const { x, y, width, height } = node;

  if (node.isHighlighted) {
    doc.setFillColor(...C.brandBlue);
    doc.setDrawColor(...C.brandNavy);
    doc.setLineWidth(0.55);
  } else {
    doc.setFillColor(...C.white);
    doc.setDrawColor(...C.textPrimary);
    doc.setLineWidth(0.38);
  }

  drawChamferedRect(doc, x, y, width, height, 3.2, "FD");

  // Filete amarelo sutil no topo dos nós destacados (identidade da equipe)
  if (node.isHighlighted) {
    doc.setFillColor(...C.brandYellow);
    doc.rect(x + 0.6, y + 0.3, width - 3.8, 0.9, "F");
  }

  const centerX = x + width / 2;

  if (node.kind === "start") {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.white);
    doc.text(node.title, centerX, y + height / 2 + 1.2, { align: "center" });
    return;
  }

  // Nome da atividade (até 2 linhas centralizadas) + duração em dias logo abaixo
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...(node.isHighlighted ? C.white : C.textPrimary));

  const maxTextW = width - 7;
  const rawLines = doc.splitTextToSize(translatedTitle, maxTextW) as string[];
  const displayLines = rawLines.slice(0, 2);
  if (rawLines.length > 2 && displayLines[1]) {
    displayLines[1] = `${displayLines[1].slice(0, Math.max(1, displayLines[1].length - 1))}…`;
  }

  const titleStartY = displayLines.length === 1 ? y + 7.8 : y + 6.4;
  displayLines.forEach((line, idx) => {
    doc.text(line, centerX, titleStartY + idx * 3.4, { align: "center" });
  });

  if (node.durationLabel) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(
      ...(node.isHighlighted ? C.brandYellow : C.textSecondary)
    );
    doc.text(node.durationLabel, centerX, y + height - 3.1, {
      align: "center",
    });
  }
}

function drawFooter(
  doc: jsPDF,
  layout: RiskPathDiagramLayout,
  formattedDate: string,
  locale: AppLocale
): void {
  const C = RISK_PATH_PDF_COLORS;
  const isEn = locale === "en-US";
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const y = pageHeight - 7.5;

  doc.setDrawColor(...C.dividerLine);
  doc.setLineWidth(0.2);
  doc.line(layout.canvas.x, y - 3.5, pageWidth - layout.canvas.x, y - 3.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...C.textSecondary);
  doc.text(
    isEn
      ? `${layout.subtitle} • Risk Path • Issued on ${formattedDate}`
      : `${layout.subtitle} • Caminho de Risco • Emitido em ${formattedDate}`,
    layout.canvas.x,
    y,
    { align: "left" }
  );
  doc.text(
    isEn ? "Page 1 of 1" : "Página 1 de 1",
    pageWidth - layout.canvas.x,
    y,
    { align: "right" }
  );
}

export async function exportRiskPathToPdf({
  tasks,
  edges,
  selectedRisk,
  teamName,
  sectorLabel,
  includeTaskIds,
  locale,
}: ExportRiskPathPdfParams): Promise<{ filename: string }> {
  const activeLocale = locale ?? getStoredLocale();
  const initialLayout = computeRiskPathDiagramLayout({
    tasks,
    edges,
    selectedRisk,
    teamName,
    sectorLabel,
    includeTaskIds,
    locale: activeLocale,
  });

  if (initialLayout.hasCycle) {
    throw new Error(
      initialLayout.cycleMessage ??
        "Dependência circular detectada no fluxo de tarefas."
    );
  }

  if (initialLayout.nodes.length === 0) {
    throw new Error(
      "Vincule tarefas e selecione um caminho de risco antes de exportar o PDF."
    );
  }

  const taskTitles = initialLayout.nodes
    .filter((n) => n.kind === "task")
    .map((n) => n.title);
  const textsToTranslate = sectorLabel?.trim()
    ? [...taskTitles, sectorLabel.trim()]
    : taskTitles;

  const { translations } =
    activeLocale === "en-US" && textsToTranslate.length > 0
      ? await translatePdfTexts(textsToTranslate, {
          locale: activeLocale,
          context: "STEM Racing Risk Path portfolio diagram",
        })
      : { translations: new Map<string, string>() };

  const resolvedSectorLabel = sectorLabel?.trim()
    ? resolveTranslatedPdfText(sectorLabel.trim(), translations, activeLocale)
    : undefined;

  const layout =
    resolvedSectorLabel && resolvedSectorLabel !== sectorLabel?.trim()
      ? computeRiskPathDiagramLayout({
          tasks,
          edges,
          selectedRisk,
          teamName,
          sectorLabel: resolvedSectorLabel,
          includeTaskIds,
          locale: activeLocale,
        })
      : initialLayout;

  const { jsPDF } = await import("jspdf");
  const isLandscape = layout.page.widthMm >= layout.page.heightMm;
  const doc = new jsPDF({
    orientation: isLandscape ? "landscape" : "portrait",
    unit: "mm",
    format: [layout.page.widthMm, layout.page.heightMm],
  });

  drawBanner(doc, layout);
  drawLegend(doc, layout, activeLocale);

  // Moldura limpa do diagrama
  const C = RISK_PATH_PDF_COLORS;
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.dividerLine);
  doc.setLineWidth(0.28);
  doc.roundedRect(
    layout.canvas.x,
    layout.canvas.y,
    layout.canvas.width,
    layout.canvas.height,
    2,
    2,
    "FD"
  );

  // Desenha primeiro arestas neutras e depois arestas destacadas por cima
  for (const edge of layout.edges.filter((e) => !e.isHighlighted)) {
    drawOrthogonalEdge(doc, edge);
  }
  for (const edge of layout.edges.filter((e) => e.isHighlighted)) {
    drawOrthogonalEdge(doc, edge);
  }

  // Desenha os cartões chanfrados
  for (const node of layout.nodes) {
    const title =
      node.kind === "task"
        ? resolveTranslatedPdfText(node.title, translations, activeLocale)
        : node.title;
    drawDiagramNode(doc, node, title);
  }

  const now = new Date();
  const formattedDate = now.toLocaleDateString(
    activeLocale === "en-US" ? "en-US" : "pt-BR"
  );
  drawFooter(doc, layout, formattedDate, activeLocale);

  const filename = buildRiskPathPdfFilename(
    teamName,
    selectedRisk?.name,
    now,
    activeLocale,
    resolvedSectorLabel
  );
  doc.save(filename);
  return { filename };
}
