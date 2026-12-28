import type { ReactNode } from "react";
import { translator, type Locale } from "@/lib/platform-i18n";
import {
  ApiFormClient,
  type ApiFormProps,
  type Field,
} from "./api-form-client";
import { apiFormTextKeys } from "./api-form-text";
export type { Field } from "./api-form-client";

/** Translates labels where it renders (normally the server) and passes plain strings to the client form. */
export function ApiForm({
  language,
  ...props
}: ApiFormProps & { language: Locale }) {
  const t = translator(language) as (key: string) => string,
    keys = new Set<string>([...apiFormTextKeys, props.label ?? "save"]);
  for (const field of props.fields ?? [])
    keys.add(
      field.label ||
        (field.type === "permissions" ? "permissions" : field.name),
    );
  return (
    <ApiFormClient
      {...props}
      text={Object.fromEntries([...keys].map((key) => [key, t(key)]))}
    />
  );
}
export function Panel({
  title,
  children,
  headingHidden,
}: {
  title: string;
  children: ReactNode;
  /** Keeps the heading for assistive technology when the page banner already shows it. */
  headingHidden?: boolean;
}) {
  return (
    <section className="suite-card platform-panel">
      <h2 className={headingHidden ? "sr-only" : undefined}>{title}</h2>
      {children}
    </section>
  );
}
