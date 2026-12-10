import { describe, it, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import * as React from "react";
import { render, fireEvent, cleanup } from "@testing-library/react";
import type { EngineeringWheelDTO } from "@/types/engineering";
import type { WheelsPageClientProps } from "../wheels-page-client";

function setupDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/engenharia/rodas",
  });
  Object.defineProperty(globalThis, "window", {
    value: dom.window,
    configurable: true,
  });
  Object.defineProperty(globalThis, "document", {
    value: dom.window.document,
    configurable: true,
  });
  Object.defineProperty(globalThis, "HTMLElement", {
    value: dom.window.HTMLElement,
    configurable: true,
  });
  Object.defineProperty(globalThis, "Element", {
    value: dom.window.Element,
    configurable: true,
  });
  Object.defineProperty(globalThis, "Node", {
    value: dom.window.Node,
    configurable: true,
  });
  Object.defineProperty(globalThis, "SVGElement", {
    value: dom.window.SVGElement,
    configurable: true,
  });
  Object.defineProperty(globalThis, "getComputedStyle", {
    value: dom.window.getComputedStyle.bind(dom.window),
    configurable: true,
  });
  Object.defineProperty(globalThis, "MutationObserver", {
    value: dom.window.MutationObserver,
    configurable: true,
  });
  Object.defineProperty(globalThis, "Event", {
    value: dom.window.Event,
    configurable: true,
  });
  Object.defineProperty(globalThis, "CustomEvent", {
    value: dom.window.CustomEvent,
    configurable: true,
  });
  Object.defineProperty(globalThis, "NodeFilter", {
    value: dom.window.NodeFilter,
    configurable: true,
  });
  Object.defineProperty(globalThis, "ResizeObserver", {
    value: class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    configurable: true,
  });
  return dom;
}

function makeWheel(index: number): EngineeringWheelDTO {
  return {
    id: `wheel-${index}`,
    teamId: "team-1",
    name: `Roda V${index}`,
    notes: `Protótipo ${index}`,
    weightGrams: 18 + index,
    diameterMm: 32,
    momentOfInertiaGmm2: 2000 + index * 150,
    imageUrl: `https://demo.supabase.co/storage/v1/object/public/engineering-assets/team-1/wheels/w${index}.webp`,
    imagePath: `team-1/wheels/w${index}.webp`,
    peakRpm: 11000 + index * 500,
    decayRateRpmPerSec: 900 - index * 50,
    spinDurationSec: 6,
    readings: [
      { timeSeconds: 0, rpm: 11000 + index * 500 },
      { timeSeconds: 3, rpm: 9500 + index * 300 },
      { timeSeconds: 6, rpm: 7000 + index * 200 },
    ],
    createdAt: "2026-12-07T00:00:00.000Z",
    updatedAt: "2026-12-07T00:00:00.000Z",
  };
}

let WheelsPageClient: React.ComponentType<WheelsPageClientProps>;

describe("WheelsPageClient UI", () => {
  let dom: JSDOM;

  before(async () => {
    setupDom();
    const mod = await import("../wheels-page-client");
    WheelsPageClient = mod.WheelsPageClient;
  });

  beforeEach(() => {
    dom = setupDom();
  });

  afterEach(() => {
    cleanup();
    dom.window.close();
  });

  it("renderiza estado vazio com CTA de cadastro quando canEdit=true", () => {
    const view = render(
      <WheelsPageClient initialWheels={[]} canEdit={true} />
    );

    assert.ok(view.getByText("Nenhuma versão de roda cadastrada"));
    assert.ok(view.getByRole("button", { name: /Cadastrar primeira roda/i }));
  });

  it("renderiza estado de erro com botão de retry", () => {
    const view = render(
      <WheelsPageClient
        initialWheels={[]}
        initialError="Falha ao consultar banco"
        canEdit={true}
      />
    );

    assert.ok(view.getByRole("alert"));
    assert.ok(view.getByText("Falha ao consultar banco"));
    assert.ok(view.getByRole("button", { name: /Tentar novamente/i }));
  });

  it("oculta botões de cadastro e ações em modo somente leitura (AUDITOR)", () => {
    const wheels = [makeWheel(1), makeWheel(2)];
    const view = render(
      <WheelsPageClient initialWheels={wheels} canEdit={false} />
    );

    assert.equal(view.queryByRole("button", { name: /Nova Roda/i }), null);
    assert.equal(
      view.queryByRole("button", { name: /Ações para Roda V1/i }),
      null
    );
    assert.ok(view.getByText("Roda V1"));
  });

  it("permite selecionar de 2 até 6 rodas, bloqueia a 7ª e abre o comparador", () => {
    const wheels = Array.from({ length: 7 }, (_, i) => makeWheel(i + 1));
    const view = render(
      <WheelsPageClient initialWheels={wheels} canEdit={true} />
    );

    const compareButton = view.getByRole("button", {
      name: /Comparar selecionadas/i,
    });
    assert.equal((compareButton as HTMLButtonElement).disabled, true);

    for (let i = 1; i <= 6; i++) {
      const checkbox = view.getByRole("checkbox", {
        name: `Selecionar Roda V${i} para comparação`,
      });
      fireEvent.click(checkbox);
    }

    const seventhCheckbox = view.getByRole("checkbox", {
      name: "Selecionar Roda V7 para comparação",
    });
    assert.equal((seventhCheckbox as HTMLButtonElement).disabled, true);

    assert.equal((compareButton as HTMLButtonElement).disabled, false);
    fireEvent.click(compareButton);

    assert.ok(
      view.getByRole("region", { name: "Comparador de versões de rodas" })
    );
    assert.ok(view.getByText("Comparativo de Rodas (6)"));
    assert.ok(view.getByText("Momento de Inércia (g·mm²)"));
    assert.ok(view.getByText("Peso (g) × Momento de Inércia (g·mm²)"));
    assert.ok(view.getByLabelText("Menor momento de inércia"));
  });

  it("exibe o campo de momento de inércia ao abrir o formulário de cadastro", async () => {
    const view = render(
      <WheelsPageClient initialWheels={[makeWheel(1)]} canEdit={true} />
    );

    fireEvent.click(view.getByRole("button", { name: /Nova Roda/i }));
    assert.ok(await view.findByLabelText("Momento de Inércia (g·mm²)"));
  });

  it("exibe estado vazio nos gráficos de inércia quando nenhuma roda selecionada possui valor", () => {
    const wheels = [
      { ...makeWheel(1), momentOfInertiaGmm2: null },
      { ...makeWheel(2), momentOfInertiaGmm2: null },
    ];
    const view = render(
      <WheelsPageClient initialWheels={wheels} canEdit={true} />
    );

    fireEvent.click(
      view.getByRole("checkbox", { name: "Selecionar Roda V1 para comparação" })
    );
    fireEvent.click(
      view.getByRole("checkbox", { name: "Selecionar Roda V2 para comparação" })
    );
    fireEvent.click(
      view.getByRole("button", { name: /Comparar selecionadas/i })
    );

    assert.ok(
      view.getByText(
        "Nenhuma roda selecionada possui momento de inércia cadastrado."
      )
    );
  });
});
