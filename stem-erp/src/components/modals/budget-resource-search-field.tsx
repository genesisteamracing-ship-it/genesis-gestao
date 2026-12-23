"use client";

import * as React from "react";
import { Check, Search, X } from "lucide-react";
import { tv } from "tailwind-variants";
import { formatCurrencyFromCents } from "@/lib/utils";
import type { BudgetResourceDTO } from "@/types/financial";
import { Input } from "@/components/ui/input";

const searchFieldStyles = tv({
  slots: {
    root: "relative w-full",
    inputWrap: "relative flex items-center",
    searchIcon:
      "pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground",
    clearButton:
      "absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
    dropdown:
      "absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-md",
    option:
      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted cursor-pointer",
    empty: "px-3 py-4 text-center text-xs text-muted-foreground",
  },
  variants: {
    active: {
      true: {
        option: "bg-muted text-foreground",
      },
    },
  },
});

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function formatBudgetResourceDisplay(item: BudgetResourceDTO): string {
  return `${item.code}: ${item.resourceName} (${formatCurrencyFromCents(
    item.plannedAmountCents
  )})`;
}

export function filterBudgetResourcesByQuery(
  resources: BudgetResourceDTO[],
  rawQuery: string
): BudgetResourceDTO[] {
  const query = normalizeSearchText(rawQuery);
  if (!query) return resources;

  return resources.filter((item) => {
    const haystack = normalizeSearchText(
      `${item.code} ${item.resourceName} ${item.categoryName} ${item.allocatedTo}`
    );
    return haystack.includes(query);
  });
}

interface BudgetResourceSearchFieldProps {
  resources: BudgetResourceDTO[];
  value: string;
  onChange: (resourceId: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
}

export function BudgetResourceSearchField({
  resources,
  value,
  onChange,
  placeholder = "Pesquisar item do orçamento pelo nome ou código...",
  disabled = false,
  id = "budget-resource-search",
}: BudgetResourceSearchFieldProps) {
  const styles = searchFieldStyles();
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedResource = React.useMemo(
    () =>
      value && value !== "NONE"
        ? resources.find((item) => item.id === value) ?? null
        : null,
    [resources, value]
  );

  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [isEditingQuery, setIsEditingQuery] = React.useState(false);

  const displayValue = isEditingQuery
    ? query
    : selectedResource
      ? formatBudgetResourceDisplay(selectedResource)
      : "";

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsEditingQuery(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const filteredResources = React.useMemo(
    () =>
      filterBudgetResourcesByQuery(resources, isEditingQuery ? query : ""),
    [resources, query, isEditingQuery]
  );

  function handleSelect(resourceId: string) {
    onChange(resourceId);
    setQuery("");
    setIsEditingQuery(false);
    setIsOpen(false);
  }

  function handleClear() {
    onChange("NONE");
    setQuery("");
    setIsEditingQuery(false);
    setIsOpen(false);
  }

  return (
    <div ref={containerRef} className={styles.root()}>
      <div className={styles.inputWrap()}>
        <Search className={styles.searchIcon()} aria-hidden="true" />
        <Input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          autoComplete="off"
          disabled={disabled}
          value={displayValue}
          placeholder={placeholder}
          className="pl-9 pr-9"
          onFocus={() => {
            setIsOpen(true);
            if (!isEditingQuery) {
              setQuery("");
              setIsEditingQuery(true);
            }
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsEditingQuery(true);
            setIsOpen(true);
            if (event.target.value.trim() === "" && value !== "NONE") {
              onChange("NONE");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsOpen(false);
              setIsEditingQuery(false);
            } else if (
              event.key === "Enter" &&
              isOpen &&
              filteredResources.length > 0
            ) {
              event.preventDefault();
              handleSelect(filteredResources[0].id);
            }
          }}
        />
        {(displayValue || selectedResource) && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Limpar vínculo com item do orçamento"
            className={styles.clearButton()}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isOpen && !disabled && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          className={styles.dropdown()}
        >
          <button
            type="button"
            role="option"
            aria-selected={value === "NONE" || !value}
            onClick={() => handleSelect("NONE")}
            className={searchFieldStyles({
              active: value === "NONE" || !value,
            }).option()}
          >
            <span className="font-medium text-muted-foreground">
              Sem vínculo direto (Lançamento avulso)
            </span>
            {(value === "NONE" || !value) && (
              <Check className="h-3.5 w-3.5 text-primary shrink-0" />
            )}
          </button>

          {filteredResources.length === 0 ? (
            <div className={styles.empty()}>
              Nenhum item do orçamento encontrado para &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredResources.map((item) => {
              const isSelected = item.id === value;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(item.id)}
                  className={searchFieldStyles({
                    active: isSelected,
                  }).option()}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-foreground">
                      <span className="font-mono text-primary">
                        {item.code}
                      </span>{" "}
                      — {item.resourceName}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {item.categoryName} •{" "}
                      {formatCurrencyFromCents(item.plannedAmountCents)}
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
