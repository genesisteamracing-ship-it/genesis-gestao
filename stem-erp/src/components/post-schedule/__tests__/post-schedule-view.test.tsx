import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { JSDOM } from "jsdom";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { buildMonthlyCalendarBuckets } from "@/lib/post-schedule-utils";
import type { ScheduledPostDTO } from "@/types/post-schedule";
import { PostScheduleCalendar } from "../post-schedule-calendar";
import { PostScheduleTable } from "../post-schedule-table";

function installDom() {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost:3000/post-schedule",
  });
  Object.defineProperty(globalThis, "window", {
    value: dom.window,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "document", {
    value: dom.window.document,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    value: dom.window.navigator,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "HTMLElement", {
    value: dom.window.HTMLElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "HTMLFormElement", {
    value: dom.window.HTMLFormElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "Element", {
    value: dom.window.Element,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "Node", {
    value: dom.window.Node,
    configurable: true,
    writable: true,
  });
  return dom;
}

function makeSamplePosts(count: number): ScheduledPostDTO[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `post-${idx + 1}`,
    teamId: "team-1",
    season: "2025/2026",
    title: `Post Editorial #${idx + 1}`,
    description: null,
    scheduledDate: `2026-04-${String((idx % 28) + 1).padStart(2, "0")}`,
    scheduledTime: "18:00",
    channel: "INSTAGRAM",
    format: "REELS_SHORT",
    status: "SCHEDULED",
    assigneeId: "user-1",
    assigneeName: "Ana Clara",
    referenceUrl: null,
    createdById: "user-1",
    createdAt: "2026-04-01T12:00:00.000Z",
    updatedAt: "2026-04-01T12:00:00.000Z",
  }));
}

describe("PostSchedule UI components", () => {
  let dom: JSDOM;

  beforeEach(() => {
    dom = installDom();
  });

  afterEach(() => {
    cleanup();
    dom.window.close();
  });

  it("renderiza feriados, aniversariante com bolinho e posts no calendário mensal", () => {
    const selectedDays: string[] = [];
    const buckets = buildMonthlyCalendarBuckets({
      year: 2026,
      month: 3, // Abril
      todayIso: "2026-04-21",
      nationalHolidays: [
        { id: "h-1", name: "Tiradentes", date: "2026-04-21", kind: "NATIONAL" },
      ],
      customHolidays: [],
      birthdays: [
        {
          userId: "u-1",
          memberName: "Lucas Mendes",
          date: "2026-04-15",
          deliveryGroup: "MARKETING_SPONSOR",
        },
      ],
      posts: makeSamplePosts(1),
    });

    const view = render(
      <PostScheduleCalendar
        year={2026}
        month={3}
        buckets={buckets}
        onPrevMonth={() => {}}
        onNextMonth={() => {}}
        onToday={() => {}}
        onSelectDay={(date) => selectedDays.push(date)}
      />
    );

    assert.ok(view.getByText("Abril 2026"));
    assert.ok(view.getByText("Tiradentes"));
    assert.ok(view.getByTitle("Aniversário de Lucas Mendes"));
    assert.ok(view.getByText(/Post Editorial #1/));

    fireEvent.click(view.getByRole("button", { name: "Dia 2026-04-21" }));
    assert.deepEqual(selectedDays, ["2026-04-21"]);
  });

  it("exibe estado vazio na tabela quando não há posts e oculta ações de escrita para Auditor", () => {
    const view = render(
      <PostScheduleTable
        posts={[]}
        canWrite={false}
        searchTerm=""
        onSearchChange={() => {}}
        statusFilter="ALL"
        onStatusFilterChange={() => {}}
        channelFilter="ALL"
        onChannelFilterChange={() => {}}
        onCreatePost={() => {}}
        onEditPost={() => {}}
        onDeletePost={() => {}}
      />
    );

    assert.ok(view.getByText("Nenhum post no cronograma"));
    assert.equal(view.queryByRole("button", { name: "+ Novo Post" }), null);
  });

  it("pagina tabela de posts estritamente em 10 itens com os 4 botões universais", () => {
    const posts = makeSamplePosts(13);

    const view = render(
      <PostScheduleTable
        posts={posts}
        canWrite={true}
        searchTerm=""
        onSearchChange={() => {}}
        statusFilter="ALL"
        onStatusFilterChange={() => {}}
        channelFilter="ALL"
        onChannelFilterChange={() => {}}
        onCreatePost={() => {}}
        onEditPost={() => {}}
        onDeletePost={() => {}}
      />
    );

    assert.ok(view.getByText("Mostrando 1-10 de 13 posts"));
    assert.ok(view.getByText("Página 1 de 2"));
    assert.ok(view.getByRole("button", { name: "Primeira página" }));
    assert.ok(view.getByRole("button", { name: "Página anterior" }));
    assert.ok(view.getByRole("button", { name: "Próxima página" }));
    assert.ok(view.getByRole("button", { name: "Última página" }));

    fireEvent.click(view.getByRole("button", { name: "Próxima página" }));
    assert.ok(view.getByText("Mostrando 11-13 de 13 posts"));
    assert.ok(view.getByText("Página 2 de 2"));
  });
});
