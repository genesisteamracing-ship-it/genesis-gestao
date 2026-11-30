import type { NationalHolidayDTO } from "@/types/post-schedule";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatUtcDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function addDaysUtc(baseDate: Date, offsetDays: number): Date {
  const next = new Date(baseDate.getTime());
  next.setUTCDate(next.getUTCDate() + offsetDays);
  return next;
}

/**
 * Calcula a data do Domingo de Páscoa para qualquer ano do calendário gregoriano
 * usando o algoritmo astronômico de Meeus/Jones/Butcher (100% determinístico).
 */
export function calculateEasterSundayUtc(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = Março, 4 = Abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

const FIXED_BRAZILIAN_HOLIDAYS: ReadonlyArray<{
  month: number;
  day: number;
  name: string;
}> = [
  { month: 1, day: 1, name: "Confraternização Universal" },
  { month: 4, day: 21, name: "Tiradentes" },
  { month: 5, day: 1, name: "Dia do Trabalho" },
  { month: 9, day: 7, name: "Independência do Brasil" },
  { month: 10, day: 12, name: "Nossa Senhora Aparecida" },
  { month: 11, day: 2, name: "Finados" },
  { month: 11, day: 15, name: "Proclamação da República" },
  { month: 11, day: 20, name: "Dia da Consciência Negra" },
  { month: 12, day: 25, name: "Natal" },
];

/**
 * Retorna todos os feriados nacionais brasileiros (fixos e móveis) para o ano informado,
 * ordenados cronologicamente no formato YYYY-MM-DD sem deslocamento de fuso horário.
 */
export function getBrazilianNationalHolidays(year: number): NationalHolidayDTO[] {
  const easter = calculateEasterSundayUtc(year);

  const movable: Array<{ date: string; name: string }> = [
    { date: formatUtcDate(addDaysUtc(easter, -48)), name: "Carnaval (Segunda-feira)" },
    { date: formatUtcDate(addDaysUtc(easter, -47)), name: "Carnaval (Terça-feira)" },
    { date: formatUtcDate(addDaysUtc(easter, -2)), name: "Sexta-feira Santa" },
    { date: formatUtcDate(easter), name: "Páscoa" },
    { date: formatUtcDate(addDaysUtc(easter, 60)), name: "Corpus Christi" },
  ];

  const fixed: Array<{ date: string; name: string }> = FIXED_BRAZILIAN_HOLIDAYS.map(
    (holiday) => ({
      date: `${year}-${pad2(holiday.month)}-${pad2(holiday.day)}`,
      name: holiday.name,
    })
  );

  return [...fixed, ...movable]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((item, idx) => ({
      id: `br-${item.date}-${idx}`,
      name: item.name,
      date: item.date,
      kind: "NATIONAL" as const,
    }));
}
