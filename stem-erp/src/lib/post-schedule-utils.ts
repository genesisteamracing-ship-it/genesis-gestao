import type { DeliveryGroup } from "@prisma/client";
import type {
  CalendarDayBucketDTO,
  CustomHolidayDTO,
  MemberBirthdayDTO,
  NationalHolidayDTO,
  ScheduledPostDTO,
} from "@/types/post-schedule";

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Valida estritamente se uma string YYYY-MM-DD corresponde a uma data real do calendário.
 */
export function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const check = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/**
 * Converte YYYY-MM-DD para Date UTC ao meio-dia (evita recuo de dia em UTC-3 ao salvar em @db.Date).
 */
export function parseIsoDateToUtcNoon(value: string): Date {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) {
    throw new Error(`Data inválida: ${value}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

/**
 * Serializa Date vinda do banco (@db.Date) para YYYY-MM-DD usando getters UTC.
 */
export function formatDateToIsoCalendar(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/**
 * Retorna a data local de hoje no formato YYYY-MM-DD.
 */
export function getTodayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Formata YYYY-MM-DD para exibição pt-BR (DD/MM/YYYY) sem usar new Date().
 */
export function formatIsoDateBr(isoDate: string): string {
  const match = ISO_DATE_REGEX.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Projeta uma data anual (aniversário ou feriado recorrente) para o ano alvo.
 * Regra 29/02: em anos não bissextos, projeta consistentemente para 28/02.
 */
export function projectAnnualDateToYear(
  isoDate: string,
  targetYear: number
): string | null {
  if (!isValidIsoCalendarDate(isoDate)) return null;
  const [, , monthStr, dayStr] = ISO_DATE_REGEX.exec(isoDate)!;
  const month = Number(monthStr);
  const day = Number(dayStr);

  const effectiveDay =
    month === 2 && day === 29 && !isLeapYear(targetYear) ? 28 : day;

  return `${targetYear}-${pad2(month)}-${pad2(effectiveDay)}`;
}

export interface RawBirthdayMember {
  id: string;
  name: string;
  role: string;
  isActive: boolean;
  birthDate: string | Date | null;
  deliveryGroup: DeliveryGroup | null;
}

/**
 * Constrói a lista anual de aniversariantes ativos da equipe,
 * excluindo explicitamente contas SUPER_ADMIN e contas inativas ou sem data.
 */
export function buildMemberBirthdaysForYear(
  members: ReadonlyArray<RawBirthdayMember>,
  targetYear: number
): MemberBirthdayDTO[] {
  const result: MemberBirthdayDTO[] = [];

  for (const member of members) {
    if (!member.isActive || member.role === "SUPER_ADMIN" || !member.birthDate) {
      continue;
    }
    const isoBirthDate =
      typeof member.birthDate === "string"
        ? member.birthDate
        : formatDateToIsoCalendar(member.birthDate);

    const projectedDate = projectAnnualDateToYear(isoBirthDate, targetYear);
    if (!projectedDate) continue;

    result.push({
      userId: member.id,
      memberName: member.name,
      date: projectedDate,
      deliveryGroup: member.deliveryGroup,
    });
  }

  return result.sort((a, b) =>
    a.date === b.date
      ? a.memberName.localeCompare(b.memberName, "pt-BR")
      : a.date.localeCompare(b.date)
  );
}

/**
 * Gera a matriz de dias do mês (sempre múltiplo de 7, começando no Domingo)
 * populada com feriados nacionais, datas personalizadas, aniversários e posts.
 */
export function buildMonthlyCalendarBuckets(params: {
  year: number;
  month: number; // 0..11
  todayIso: string;
  nationalHolidays: ReadonlyArray<NationalHolidayDTO>;
  customHolidays: ReadonlyArray<CustomHolidayDTO>;
  birthdays: ReadonlyArray<MemberBirthdayDTO>;
  posts: ReadonlyArray<ScheduledPostDTO>;
}): CalendarDayBucketDTO[] {
  const {
    year,
    month,
    todayIso,
    nationalHolidays,
    customHolidays,
    birthdays,
    posts,
  } = params;

  const firstDayOfMonth = new Date(Date.UTC(year, month, 1, 12, 0, 0));
  const startWeekday = firstDayOfMonth.getUTCDay(); // 0 = Domingo
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0, 12, 0, 0)).getUTCDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const nationalByDate = new Map<string, NationalHolidayDTO[]>();
  for (const item of nationalHolidays) {
    const list = nationalByDate.get(item.date) ?? [];
    list.push(item);
    nationalByDate.set(item.date, list);
  }

  const customByDate = new Map<string, CustomHolidayDTO[]>();
  for (const item of customHolidays) {
    const list = customByDate.get(item.projectedDate) ?? [];
    list.push(item);
    customByDate.set(item.projectedDate, list);
  }

  const birthdaysByDate = new Map<string, MemberBirthdayDTO[]>();
  for (const item of birthdays) {
    const list = birthdaysByDate.get(item.date) ?? [];
    list.push(item);
    birthdaysByDate.set(item.date, list);
  }

  const postsByDate = new Map<string, ScheduledPostDTO[]>();
  for (const item of posts) {
    const list = postsByDate.get(item.scheduledDate) ?? [];
    list.push(item);
    postsByDate.set(item.scheduledDate, list);
  }

  const buckets: CalendarDayBucketDTO[] = [];

  for (let cellIdx = 0; cellIdx < totalCells; cellIdx++) {
    const cellDate = new Date(
      Date.UTC(year, month, 1 - startWeekday + cellIdx, 12, 0, 0)
    );
    const iso = formatDateToIsoCalendar(cellDate);
    const isCurrentMonth =
      cellDate.getUTCFullYear() === year && cellDate.getUTCMonth() === month;

    buckets.push({
      date: iso,
      dayNumber: cellDate.getUTCDate(),
      isCurrentMonth,
      isToday: iso === todayIso,
      nationalHolidays: nationalByDate.get(iso) ?? [],
      customHolidays: customByDate.get(iso) ?? [],
      birthdays: birthdaysByDate.get(iso) ?? [],
      posts: postsByDate.get(iso) ?? [],
    });
  }

  return buckets;
}

export const PT_BR_MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

export const PT_BR_WEEKDAY_SHORT = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
] as const;
