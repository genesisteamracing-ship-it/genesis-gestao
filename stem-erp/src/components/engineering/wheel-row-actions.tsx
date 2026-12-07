"use client";

import { Pencil, Settings, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { EngineeringWheelDTO } from "@/types/engineering";

export interface WheelRowActionsProps {
  wheel: EngineeringWheelDTO;
  onEdit: (wheel: EngineeringWheelDTO) => void;
  onDelete: (wheel: EngineeringWheelDTO) => void;
}

export function WheelRowActions({
  wheel,
  onEdit,
  onDelete,
}: WheelRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-lg border-border/80 bg-card hover:bg-muted/80 hover:text-foreground"
          aria-label={`Ações para ${wheel.name}`}
        >
          <Settings className="h-4 w-4 text-foreground transition-transform duration-200 hover:rotate-45" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={() => onEdit(wheel)}
          className="cursor-pointer gap-2 text-xs font-medium"
        >
          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
          <span>Editar</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => onDelete(wheel)}
          className="cursor-pointer gap-2 text-xs font-medium text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Excluir</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
