"use client";
import { notifyDataChanged } from "@/lib/data-sync";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ManagedSelect } from "@/components/ui/managed-select";
import {
  availabilityValues,
  publicProfileInput,
} from "@/schemas/public-platform";
import { translator, type Locale } from "@/lib/platform-i18n";
import { categoryText, type PublicCategory } from "@/lib/public-types";
type Profile = {
  publicDisplayName: string;
  publicDescription: string;
  vehicleDescription: string;
  serviceAreas: string[];
  availability: string;
  publicConsent: boolean;
  version: number;
  categories: { categoryId: string }[];
};
export function PublicProfileEditor({
  profile,
  categories,
  language,
}: {
  profile: Profile;
  categories: PublicCategory[];
  language: Locale;
}) {
  const t = translator(language),
    router = useRouter(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [selected, setSelected] = useState(
      profile.categories.map((row) => row.categoryId),
    );
  return (
    <form
      className="platform-form form-grid"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const values = new FormData(event.currentTarget);
        const payload = {
          publicDisplayName: values.get("publicDisplayName"),
          publicDescription: values.get("publicDescription"),
          vehicleDescription: values.get("vehicleDescription"),
          serviceAreas: String(values.get("serviceAreas") || "")
            .split(",")
            .map((area) => area.trim())
            .filter(Boolean),
          availability: values.get("availability"),
          publicConsent: values.get("publicConsent") === "on",
          categoryIds: selected,
          version: profile.version,
        };
        if (!publicProfileInput.safeParse(payload).success) {
          setMessage("validationFields");
          return;
        }
        setBusy(true);
        try {
          const response = await fetch("/api/driver/public-profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!response.ok) throw new Error();
          setMessage("success");
          router.refresh();
          notifyDataChanged();
        } catch {
          setMessage("error");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {t("publicDisplayName")}
        <input
          name="publicDisplayName"
          defaultValue={profile.publicDisplayName}
          maxLength={120}
          required
        />
      </label>
      <label>
        {t("vehicleDescription")}
        <input
          name="vehicleDescription"
          defaultValue={profile.vehicleDescription}
          maxLength={160}
          required
        />
      </label>
      <label className="full">
        {t("publicDescription")}
        <textarea
          name="publicDescription"
          defaultValue={profile.publicDescription}
          maxLength={2000}
        />
      </label>
      <label className="full">
        {t("serviceAreas")}
        <input
          name="serviceAreas"
          defaultValue={profile.serviceAreas.join(", ")}
          maxLength={1600}
        />
        <small>{t("areasHint")}</small>
      </label>
      <label>
        {t("availability")}
        <ManagedSelect name="availability" defaultValue={profile.availability}>
          {availabilityValues.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </ManagedSelect>
      </label>
      <fieldset className="full">
        <legend>{t("supportedCategories")}</legend>
        {categories.map((category) => (
          <label key={category.id} className="checkline">
            <input
              type="checkbox"
              checked={selected.includes(category.id)}
              onChange={(event) =>
                setSelected((previous) =>
                  event.target.checked
                    ? [...previous, category.id]
                    : previous.filter((id) => id !== category.id),
                )
              }
            />
            {categoryText(category, "name", language)}
          </label>
        ))}
      </fieldset>
      <label className="full checkline">
        <input
          name="publicConsent"
          type="checkbox"
          defaultChecked={profile.publicConsent}
        />
        {t("publicConsent")}
      </label>
      <p className="note full">{t("reviewHint")}</p>
      <div className="modal-actions full">
        <button className="primary" disabled={busy}>
          {busy ? t("loading") : t("save")}
        </button>
        {message && (
          <p role={message === "success" ? "status" : "alert"}>{t(message)}</p>
        )}
      </div>
    </form>
  );
}
