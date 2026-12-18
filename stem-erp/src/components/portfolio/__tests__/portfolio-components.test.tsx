import assert from "node:assert/strict";
import test, { afterEach, before } from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3000/portfolio",
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.assign(globalThis, {
  window: dom.window,
  self: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  HTMLButtonElement: dom.window.HTMLButtonElement,
  HTMLInputElement: dom.window.HTMLInputElement,
  HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
  SVGElement: dom.window.SVGElement,
  DocumentFragment: dom.window.DocumentFragment,
  Node: dom.window.Node,
  Event: dom.window.Event,
  MouseEvent: dom.window.MouseEvent,
  ResizeObserver: ResizeObserverMock,
  requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(cb, 0),
  cancelAnimationFrame: (id: number) => clearTimeout(id),
});

Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: dom.window.navigator,
});

let cleanup: typeof import("@testing-library/react").cleanup;
let fireEvent: typeof import("@testing-library/react").fireEvent;
let render: typeof import("@testing-library/react").render;
let screen: typeof import("@testing-library/react").screen;
let ContextDocumentsTable: typeof import("../context-documents-table").ContextDocumentsTable;
let ThreadsTable: typeof import("../threads-table").ThreadsTable;
let CanvaConnectionBanner: typeof import("../canva-connection-banner").CanvaConnectionBanner;
let CanvaPageSelector: typeof import("../canva-page-selector").CanvaPageSelector;
let CanvaEditProposalCard: typeof import("../canva-edit-proposal-card").CanvaEditProposalCard;
let ScorecardPanel: typeof import("../scorecard-panel").ScorecardPanel;
let ChatMessageList: typeof import("../chat-message-list").ChatMessageList;

before(async () => {
  const rtl = await import("@testing-library/react");
  cleanup = rtl.cleanup;
  fireEvent = rtl.fireEvent;
  render = rtl.render;
  screen = rtl.screen;
  ContextDocumentsTable = (await import("../context-documents-table")).ContextDocumentsTable;
  ThreadsTable = (await import("../threads-table")).ThreadsTable;
  CanvaConnectionBanner = (await import("../canva-connection-banner")).CanvaConnectionBanner;
  CanvaPageSelector = (await import("../canva-page-selector")).CanvaPageSelector;
  CanvaEditProposalCard = (await import("../canva-edit-proposal-card")).CanvaEditProposalCard;
  ScorecardPanel = (await import("../scorecard-panel")).ScorecardPanel;
  ChatMessageList = (await import("../chat-message-list")).ChatMessageList;
});

afterEach(() => {
  cleanup?.();
});

test("ContextDocumentsTable renders loading, error with retry, empty and paginated success states", () => {
  const { rerender } = render(
    React.createElement(ContextDocumentsTable, {
      items: [],
      total: 0,
      page: 1,
      isLoading: true,
      isError: false,
      canManage: true,
      isSuperAdmin: true,
      onPageChange: () => {},
      onRetry: () => {},
      onToggleActive: () => {},
      onDelete: () => {},
    })
  );
  assert.equal(screen.queryByText(/Nenhum documento/i), null);

  let retried = false;
  rerender(
    React.createElement(ContextDocumentsTable, {
      items: [],
      total: 0,
      page: 1,
      isLoading: false,
      isError: true,
      canManage: true,
      isSuperAdmin: true,
      onPageChange: () => {},
      onRetry: () => {
        retried = true;
      },
      onToggleActive: () => {},
      onDelete: () => {},
    })
  );
  fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/i }));
  assert.equal(retried, true);

  rerender(
    React.createElement(ContextDocumentsTable, {
      items: [],
      total: 0,
      page: 1,
      isLoading: false,
      isError: false,
      canManage: true,
      isSuperAdmin: true,
      onPageChange: () => {},
      onRetry: () => {},
      onToggleActive: () => {},
      onDelete: () => {},
    })
  );
  assert.ok(screen.getByText(/Nenhum documento de contexto encontrado/i));

  let requestedPage = 1;
  rerender(
    React.createElement(ContextDocumentsTable, {
      items: [
        {
          id: "doc_1",
          teamId: null,
          isGlobal: true,
          category: "ENTERPRISE",
          docType: "RUBRIC",
          title: "Rubrica Enterprise 2026",
          season: "2026/2027",
          storagePath: "global/ENTERPRISE/doc.pdf",
          mimeType: "application/pdf",
          fileSizeBytes: 2_097_152,
          sha256Hash: "a".repeat(64),
          isActive: true,
          geminiSynced: true,
          geminiExpiresAt: null,
          uploadedByName: "Admin",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 15,
      page: 1,
      isLoading: false,
      isError: false,
      canManage: true,
      isSuperAdmin: true,
      onPageChange: (p: number) => {
        requestedPage = p;
      },
      onRetry: () => {},
      onToggleActive: () => {},
      onDelete: () => {},
    })
  );

  assert.ok(screen.getByText("Rubrica Enterprise 2026"));
  assert.ok(screen.getByText(/Mostrando 1-10 de 15 documentos/i));
  fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
  assert.equal(requestedPage, 2);
});

test("ThreadsTable renders empty state and success row with gear actions button", () => {
  const { rerender } = render(
    React.createElement(ThreadsTable, {
      items: [],
      total: 0,
      page: 1,
      isLoading: false,
      isError: false,
      canArchive: true,
      onPageChange: () => {},
      onRetry: () => {},
      onToggleArchive: () => {},
    })
  );
  assert.ok(screen.getByText(/Nenhuma análise encontrada/i));

  rerender(
    React.createElement(ThreadsTable, {
      items: [
        {
          id: "th_1",
          teamId: "team_1",
          season: "2026/2027",
          title: "Revisão Enterprise Nacional",
          category: "ENTERPRISE",
          sourceType: "PDF_UPLOAD",
          status: "ACTIVE",
          canvaDesignId: null,
          canvaDesignTitle: null,
          canvaDesignUrl: null,
          lastCanvaSyncedAt: null,
          fallbackPdfVersion: 2,
          messagesCount: 4,
          evaluationsCount: 1,
          latestScore: { totalScore: 86, maxScore: 100 },
          createdByName: "Líder",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
      isLoading: false,
      isError: false,
      canArchive: true,
      onPageChange: () => {},
      onRetry: () => {},
      onToggleArchive: () => {},
    })
  );
  assert.ok(screen.getByText("Revisão Enterprise Nacional"));
  assert.ok(screen.getByText("PDF v2"));
  assert.ok(
    screen.getByRole("button", { name: "Ações para Revisão Enterprise Nacional" })
  );
});

test("CanvaConnectionBanner and CanvaPageSelector handle reconnect and page selection", () => {
  render(
    React.createElement(CanvaConnectionBanner, {
      status: {
        connected: true,
        canvaAccountLabel: "Equipe Gênesis",
        expiresAt: null,
        connectedBy: "Coach",
      },
      isLoading: false,
      canManage: true,
      reconnectRequired: true,
      onDisconnect: () => {},
    })
  );
  assert.ok(screen.getByText(/Reconexão necessária com o Canva/i));

  let toggledPage = 0;
  render(
    React.createElement(CanvaPageSelector, {
      pages: [
        { pageIndex: 1, thumbnailUrl: null, textSummary: "Capa", elements: [] },
        { pageIndex: 2, thumbnailUrl: null, textSummary: "ROI", elements: [] },
      ],
      selectedPages: [1],
      onTogglePage: (p: number) => {
        toggledPage = p;
      },
      onClearPages: () => {},
    })
  );
  fireEvent.click(screen.getByRole("button", { name: /Pág\. 2/i }));
  assert.equal(toggledPage, 2);
});

test("CanvaEditProposalCard allows editing proposedText before applying and hides actions for AUDITOR", async () => {
  let appliedText = "";
  const proposal = {
    id: "prop_1",
    threadId: "th_1",
    messageId: "msg_1",
    canvaDesignId: "DAF1",
    pageIndex: 3,
    elementId: "el_3",
    operationType: "REPLACE_TEXT" as const,
    originalText: "Texto original",
    proposedText: "Texto sugerido pelo agente",
    payload: null,
    reason: "Aumenta clareza executiva.",
    status: "PENDING" as const,
    appliedByName: null,
    appliedAt: null,
    errorMessage: null,
    createdAt: new Date().toISOString(),
  };

  const { rerender } = render(
    React.createElement(CanvaEditProposalCard, {
      proposal,
      canMutate: true,
      isBusy: false,
      onApply: async (_id: string, text: string) => {
        appliedText = text;
      },
      onReject: async () => {},
    })
  );

  const textarea = screen.getByLabelText("Texto proposto para página 3");
  fireEvent.change(textarea, {
    target: { value: "Texto ajustado manualmente pela equipe" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Aplicar no Canva/i }));
  assert.equal(appliedText, "Texto ajustado manualmente pela equipe");

  rerender(
    React.createElement(CanvaEditProposalCard, {
      proposal,
      canMutate: false,
      isBusy: false,
      onApply: async () => {},
      onReject: async () => {},
    })
  );
  assert.equal(
    screen.queryByRole("button", { name: /Aplicar no Canva/i }),
    null
  );
});

test("ScorecardPanel and ChatMessageList render rubric warning and read-only mode for AUDITOR", () => {
  render(
    React.createElement(ScorecardPanel, {
      evaluations: [],
      threadTitle: "Portfólio Enterprise",
      teamName: "Equipe Gênesis",
      season: "2026/2027",
      canMutate: true,
      isGenerating: false,
      onGenerate: async () => {},
    })
  );
  assert.ok(screen.getByText(/Nenhum Scorecard gerado ainda/i));

  render(
    React.createElement(ChatMessageList, {
      category: "ENTERPRISE",
      sourceType: "PDF_UPLOAD",
      messages: [],
      contextStatus: {
        hasActiveRubric: false,
        activeDocsCount: 0,
        missingDocTypes: ["RUBRIC"],
      },
      selectedPages: [],
      canMutate: false,
      isStreaming: false,
      streamStatusLabel: null,
      streamingDraft: "",
      streamingProposals: [],
      isUploadingPdfVersion: false,
      isMutatingProposal: false,
      onSendMessage: async () => {},
      onStopGeneration: () => {},
      onUploadPdfVersion: async () => {},
      onApplyProposal: async () => {},
      onRejectProposal: async () => {},
    })
  );

  assert.ok(screen.getByText(/Nenhuma rubrica oficial ativa/i));
  assert.ok(screen.getByText(/Modo somente leitura \(Auditor\)/i));
});
