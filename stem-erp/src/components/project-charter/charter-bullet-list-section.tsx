"use client";

import { ListChecks, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { charterSectionStyles } from "./project-charter-styles";

interface CharterBulletListSectionProps {
  sectionNumber: number;
  title: string;
  items: string[];
  placeholder: string;
  isReadOnly: boolean;
  onAdd: () => void;
  onUpdate: (index: number, value: string) => void;
  onRemove: (index: number) => void;
}

const styles = charterSectionStyles();

export function CharterBulletListSection({
  sectionNumber,
  title,
  items,
  placeholder,
  isReadOnly,
  onAdd,
  onUpdate,
  onRemove,
}: CharterBulletListSectionProps) {
  const headingId = `charter-section-${sectionNumber}`;

  return (
    <section className={styles.card()} aria-labelledby={headingId}>
      <div className={styles.header()}>
        <div className={styles.titleGroup()}>
          <span className={styles.sectionIndex()}>{sectionNumber}</span>
          <ListChecks
            className="h-4 w-4 text-primary shrink-0"
            aria-hidden="true"
          />
          <h2 id={headingId} className={styles.title()}>
            {title}
          </h2>
        </div>

        {!isReadOnly && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            className="w-full sm:w-auto gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Adicionar item</span>
          </Button>
        )}
      </div>

      <div className={styles.body()}>
        {items.length === 0 ? (
          <div className={styles.emptyState()}>Nenhum item adicionado.</div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item, index) => (
              <li
                key={`${sectionNumber}-item-${index}`}
                className="flex items-center gap-2.5"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-primary shrink-0"
                />
                <Input
                  value={item}
                  disabled={isReadOnly}
                  onChange={(event) => onUpdate(index, event.target.value)}
                  aria-label={`${title} — item ${index + 1}`}
                  placeholder={placeholder}
                  className="bg-card flex-1 min-w-0"
                />
                {!isReadOnly && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onRemove(index)}
                    aria-label={`Remover item ${index + 1} de ${title}`}
                    className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
