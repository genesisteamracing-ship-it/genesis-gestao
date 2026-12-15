import { DELIVERY_GROUP_LABELS } from "@/lib/constants";
import type { TaskPerson, TaskRecord, TaskRole } from "@/types/tasks";
import {
  STATEMENT_PDF_COLORS,
  type RgbColor,
} from "./financial-statement-pdf-layout";

export const RACI_PDF_COLORS = STATEMENT_PDF_COLORS;

export const RACI_ROLE_ORDER: readonly TaskRole[] = ["A", "R", "C", "I"] as const;

export const RACI_ROLE_PDF_BADGES: Record<
  TaskRole,
  { fill: RgbColor; border: RgbColor; text: RgbColor; label: string }
> = {
  A: {
    fill: [236, 253, 245],
    border: [5, 150, 105],
    text: [4, 120, 87],
    label: "Responde pela entrega",
  },
  R: {
    fill: [254, 242, 242],
    border: [220, 38, 38],
    text: [185, 28, 28],
    label: "Executa",
  },
  C: {
    fill: [239, 246, 255],
    border: [29, 95, 214],
    text: [15, 61, 140],
    label: "Consultado",
  },
  I: {
    fill: [255, 251, 235],
    border: [217, 119, 6],
    text: [180, 83, 9],
    label: "Informado",
  },
};

export interface RaciPdfPersonColumn {
  key: string;
  name: string;
  available: boolean;
  headerLabel: string;
}

export interface RaciPdfRow {
  taskId: string;
  taskTitle: string;
  sectorLabel: string;
  missingExecutor: boolean;
  rolesByPersonKey: Record<string, TaskRole[]>;
}

export interface RaciPdfData {
  teamDisplayName: string;
  filterLabel: string;
  columns: RaciPdfPersonColumn[];
  rows: RaciPdfRow[];
  totalTasks: number;
  totalPeople: number;
  tasksWithoutExecutor: number;
  roleCounts: Record<TaskRole, number>;
}

export interface BuildRaciPdfDataParams {
  tasks: TaskRecord[];
  members: TaskPerson[];
  teamName?: string;
  filterLabel?: string;
}

function slugifySegment(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function buildRaciPdfFilename(
  teamName: string,
  now: Date = new Date()
): string {
  const datePart = now.toISOString().slice(0, 10);
  const slug = slugifySegment(teamName || "equipe");
  return `matriz-raci-${slug || "equipe"}-${datePart}.pdf`;
}

export function chunkRaciColumns(
  columns: readonly RaciPdfPersonColumn[],
  maxColumnsPerPage: number = 10
): RaciPdfPersonColumn[][] {
  if (columns.length === 0) return [[]];
  const safeMax = Math.max(1, maxColumnsPerPage);
  const chunks: RaciPdfPersonColumn[][] = [];
  for (let i = 0; i < columns.length; i += safeMax) {
    chunks.push(columns.slice(i, i + safeMax));
  }
  return chunks;
}

export function buildRaciPdfData({
  tasks,
  members,
  teamName,
  filterLabel = "Todos os setores",
}: BuildRaciPdfDataParams): RaciPdfData {
  const teamDisplayName = teamName?.trim() || "Equipe Gênesis";
  const peopleMap = new Map<string, TaskPerson>();

  for (const person of members) {
    peopleMap.set(person.key, person);
  }
  for (const task of tasks) {
    for (const assignment of task.roles) {
      peopleMap.set(assignment.person.key, assignment.person);
    }
  }

  const columns: RaciPdfPersonColumn[] = [...peopleMap.values()].map(
    (person) => ({
      key: person.key,
      name: person.name,
      available: person.available,
      headerLabel: person.available
        ? person.name
        : `${person.name} (indisp.)`,
    })
  );

  const roleCounts: Record<TaskRole, number> = { A: 0, R: 0, C: 0, I: 0 };
  let tasksWithoutExecutor = 0;

  const rows: RaciPdfRow[] = tasks.map((task) => {
    const map = new Map<string, Set<TaskRole>>();
    let hasExecutor = false;

    for (const { person, role } of task.roles) {
      if (role === "R") hasExecutor = true;
      roleCounts[role] += 1;
      const existing = map.get(person.key) ?? new Set<TaskRole>();
      existing.add(role);
      map.set(person.key, existing);
    }

    if (!hasExecutor) {
      tasksWithoutExecutor += 1;
    }

    const rolesByPersonKey: Record<string, TaskRole[]> = {};
    for (const [key, roleSet] of map.entries()) {
      rolesByPersonKey[key] = RACI_ROLE_ORDER.filter((role) =>
        roleSet.has(role)
      );
    }

    return {
      taskId: task.id,
      taskTitle: task.title,
      sectorLabel:
        DELIVERY_GROUP_LABELS[task.deliveryGroup] ?? task.deliveryGroup,
      missingExecutor: !hasExecutor,
      rolesByPersonKey,
    };
  });

  return {
    teamDisplayName,
    filterLabel,
    columns,
    rows,
    totalTasks: rows.length,
    totalPeople: columns.length,
    tasksWithoutExecutor,
    roleCounts,
  };
}
