import { ChevronDown } from "lucide-react";

export function DropdownChevron({ open = false }: { open?: boolean }) {
  return (
    <ChevronDown
      className="ui-chevron"
      data-open={open}
      size={16}
      strokeWidth={1.8}
      aria-hidden="true"
      focusable="false"
    />
  );
}
