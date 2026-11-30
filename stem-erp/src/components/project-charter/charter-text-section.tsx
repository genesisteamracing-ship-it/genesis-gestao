"use client";

import { FileText } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { charterSectionStyles } from "./project-charter-styles";

interface CharterTextSectionProps {
  sectionNumber: number;
  title: string;
  value: string;
  placeholder: string;
  isReadOnly: boolean;
  onChange: (value: string) => void;
}

const styles = charterSectionStyles();

export function CharterTextSection({
  sectionNumber,
  title,
  value,
  placeholder,
  isReadOnly,
  onChange,
}: CharterTextSectionProps) {
  const headingId = `charter-section-${sectionNumber}`;
  const fieldId = `charter-field-${sectionNumber}`;

  return (
    <section className={styles.card()} aria-labelledby={headingId}>
      <div className={styles.header()}>
        <div className={styles.titleGroup()}>
          <span className={styles.sectionIndex()}>{sectionNumber}</span>
          <FileText className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <h2 id={headingId} className={styles.title()}>
            {title}
          </h2>
        </div>
      </div>

      <div className={styles.body()}>
        <Textarea
          id={fieldId}
          rows={4}
          value={value}
          disabled={isReadOnly}
          onChange={(event) => onChange(event.target.value)}
          aria-labelledby={headingId}
          placeholder={placeholder}
          className="bg-background/40 min-h-[110px]"
        />
      </div>
    </section>
  );
}
