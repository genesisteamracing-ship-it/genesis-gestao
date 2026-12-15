import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildRaciPdfFilename,
  computeRaciPdfLayout,
  formatRaciCellLabel,
  normalizeRaciRoles,
  RACI_PDF_PAGE,
  RACI_PDF_PALETTE,
  resolveRaciCellStyle,
} from "../raci-pdf-layout";
import type { TaskPerson, TaskRecord } from "@/types/tasks";

function makePerson(key: string, name: string, available = true): TaskPerson {
  return { key, name, available };
}

function makeTask(
  id: string,
  title: string,
  roles: TaskRecord["roles"] = [],
): TaskRecord {
  return {
    id,
    title,
    description: null,
    deliveryGroup: "ENGINEERING_CAD",
    startDate: "2026-05-01",
    endDate: "2026-05-05",
    status: "TODO",
    completedAt: null,
    cancelledAt: null,
    revision: 0,
    roles,
  };
}

describe("RACI PDF Layout Engine (computeRaciPdfLayout)", () => {
  it("retorna layout vazio quando não há tarefas", () => {
    const empty = computeRaciPdfLayout({
      tasks: [],
      members: [makePerson("p1", "Ana")],
      teamName: "Equipe Gênesis",
    });

    assert.equal(empty.pageCount, 0);
    assert.equal(empty.rows.length, 0);
    assert.equal(empty.columns.length, 0);
    assert.equal(empty.title, "MATRIZ RACI — Equipe Gênesis");
  });

  it("normaliza e formata papéis RACI na ordem canônica (A, R, C, I)", () => {
    assert.deepEqual(normalizeRaciRoles(["I", "R", "A", "R"]), ["A", "R", "I"]);
    assert.equal(formatRaciCellLabel(["C", "A"]), "A, C");
    assert.equal(formatRaciCellLabel(["R", "A"]), "A, R");
    assert.equal(formatRaciCellLabel([]), "");
  });

  it("aplica exatamente as cores da paleta oficial para cada papel RACI", () => {
    const styleR = resolveRaciCellStyle(["R"]);
    assert.deepEqual(styleR.fill, RACI_PDF_PALETTE.blueMedium); // #0F58E8
    assert.deepEqual(styleR.text, RACI_PDF_PALETTE.white);
    assert.equal(styleR.isEmpty, false);

    const styleA = resolveRaciCellStyle(["A"]);
    assert.deepEqual(styleA.fill, RACI_PDF_PALETTE.yellowPrincipal); // #FFB800
    assert.deepEqual(styleA.text, RACI_PDF_PALETTE.darkText);

    const styleACombined = resolveRaciCellStyle(["A", "C"]);
    assert.deepEqual(styleACombined.fill, RACI_PDF_PALETTE.yellowMedium); // #FCCB4B
    assert.deepEqual(styleACombined.text, RACI_PDF_PALETTE.darkText);

    const styleC = resolveRaciCellStyle(["C"]);
    assert.deepEqual(styleC.fill, RACI_PDF_PALETTE.blueLight); // #4A87FF
    assert.deepEqual(styleC.text, RACI_PDF_PALETTE.darkText);

    const styleI = resolveRaciCellStyle(["I"]);
    assert.deepEqual(styleI.fill, RACI_PDF_PALETTE.yellowLight); // #FFDB7D
    assert.deepEqual(styleI.text, RACI_PDF_PALETTE.darkText);

    const styleEmpty = resolveRaciCellStyle([]);
    assert.deepEqual(styleEmpty.fill, RACI_PDF_PALETTE.white);
    assert.equal(styleEmpty.isEmpty, true);
  });

  it("inclui membros da equipe e participantes extras das tarefas nas colunas", () => {
    const ana = makePerson("ana", "Ana");
    const bruno = makePerson("bruno", "Bruno");
    const convidado = makePerson("guest", "Carlos", false);

    const tasks = [
      makeTask("t1", "Digital Media", [
        { role: "C", person: ana },
        { role: "R", person: bruno },
        { role: "A", person: convidado },
        { role: "I", person: convidado },
      ]),
    ];

    const layout = computeRaciPdfLayout({
      tasks,
      members: [ana, bruno],
      teamName: "Equipe Gênesis",
      sectorLabel: "Marketing",
    });

    assert.equal(layout.pageCount, 1);
    assert.deepEqual(
      layout.columns.map((c) => c.name),
      ["Ana", "Bruno", "Carlos"],
    );
    assert.equal(layout.columns[2].available, false);
    assert.equal(layout.rows.length, 1);
    assert.equal(layout.rows[0].cells[0].label, "C");
    assert.equal(layout.rows[0].cells[1].label, "R");
    assert.equal(layout.rows[0].cells[2].label, "A, I");
    assert.deepEqual(
      layout.rows[0].cells[2].style.fill,
      RACI_PDF_PALETTE.yellowMedium,
    );
    assert.equal(layout.subtitle, "Marketing • 1 tarefa • 3 membros");
  });

  it("expande largura e altura da página quando há muitos membros e tarefas", () => {
    const members = Array.from({ length: 14 }, (_, i) =>
      makePerson(`m${i}`, `Membro ${i + 1}`),
    );
    const tasks = Array.from({ length: 24 }, (_, i) =>
      makeTask(`t${i}`, `Entrega Estratégica ${i + 1}`, [
        { role: "R", person: members[i % members.length] },
      ]),
    );

    const layout = computeRaciPdfLayout({ tasks, members });
    assert.equal(layout.pageCount, 1);
    assert.ok(layout.pageWidth > RACI_PDF_PAGE.minWidth);
    assert.ok(layout.pageHeight > RACI_PDF_PAGE.minHeight);
  });

  it("gera nome de arquivo normalizado em pt-BR e en-US", () => {
    const refDate = new Date(2026, 4, 9); // 2026-05-09
    assert.equal(
      buildRaciPdfFilename("Equipe Gênesis", refDate, "pt-BR"),
      "matriz-raci-equipe-genesis-2026-05-09.pdf",
    );
    assert.equal(
      buildRaciPdfFilename("Equipe Gênesis", refDate, "en-US"),
      "raci-matrix-equipe-genesis-2026-05-09.pdf",
    );
    assert.equal(
      buildRaciPdfFilename(undefined, refDate, "pt-BR"),
      "matriz-raci-2026-05-09.pdf",
    );
  });
});
