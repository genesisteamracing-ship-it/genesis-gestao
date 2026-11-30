import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateEasterSundayUtc,
  getBrazilianNationalHolidays,
} from "../brazilian-holidays";

describe("brazilian-holidays", () => {
  it("calcula corretamente o Domingo de Páscoa para anos distintos", () => {
    assert.equal(calculateEasterSundayUtc(2025).toISOString().slice(0, 10), "2025-04-20");
    assert.equal(calculateEasterSundayUtc(2026).toISOString().slice(0, 10), "2026-04-05");
    assert.equal(calculateEasterSundayUtc(2027).toISOString().slice(0, 10), "2027-03-28");
    assert.equal(calculateEasterSundayUtc(2028).toISOString().slice(0, 10), "2028-04-16");
  });

  it("retorna feriados nacionais fixos e móveis oficiais de 2026 ordenados cronologicamente", () => {
    const holidays = getBrazilianNationalHolidays(2026);
    const byDate = new Map(holidays.map((h) => [h.date, h.name]));

    assert.equal(byDate.get("2026-01-01"), "Confraternização Universal");
    assert.equal(byDate.get("2026-02-16"), "Carnaval (Segunda-feira)");
    assert.equal(byDate.get("2026-02-17"), "Carnaval (Terça-feira)");
    assert.equal(byDate.get("2026-04-03"), "Sexta-feira Santa");
    assert.equal(byDate.get("2026-04-05"), "Páscoa");
    assert.equal(byDate.get("2026-04-21"), "Tiradentes");
    assert.equal(byDate.get("2026-05-01"), "Dia do Trabalho");
    assert.equal(byDate.get("2026-06-04"), "Corpus Christi");
    assert.equal(byDate.get("2026-09-07"), "Independência do Brasil");
    assert.equal(byDate.get("2026-10-12"), "Nossa Senhora Aparecida");
    assert.equal(byDate.get("2026-11-02"), "Finados");
    assert.equal(byDate.get("2026-11-15"), "Proclamação da República");
    assert.equal(byDate.get("2026-11-20"), "Dia da Consciência Negra");
    assert.equal(byDate.get("2026-12-25"), "Natal");

    assert.equal(holidays.length, 14);
    for (let i = 1; i < holidays.length; i++) {
      assert.ok(holidays[i - 1].date <= holidays[i].date);
    }
  });
});
