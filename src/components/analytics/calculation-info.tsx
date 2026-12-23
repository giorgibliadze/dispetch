"use client";
import { useState, useId } from "react";
import { Info } from "lucide-react";
export function CalculationInfo({
  label,
  children,
}: {
  label: string;
  children: string;
}) {
  const [open, setOpen] = useState(false),
    id = useId();
  return (
    <span
      className="kpi-info"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          e.stopPropagation();
        }
      }}
    >
      <button
        type="button"
        className="kpi-info-button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
      >
        <Info size={16} />
      </button>
      {open && (
        <span className="kpi-explanation" role="tooltip" id={id}>
          {children}
        </span>
      )}
    </span>
  );
}
