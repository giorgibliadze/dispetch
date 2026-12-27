"use client";
import { ManagedSelect } from "../ui/managed-select";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { translator, type Locale } from "@/lib/platform-i18n";
import { permissions } from "@/schemas/platform";
import { notifyDataChanged } from "@/lib/data-sync";
export function AccountForm({
  language,
  role,
  categories = [],
  services = [],
  transporters = [],
}: {
  language: Locale;
  role: "DRIVER" | "DISPATCHER";
  categories?: { value: string; label: string }[];
  services?: { value: string; label: string }[];
  transporters?: { value: string; label: string }[];
}) {
  const t = translator(language),
    router = useRouter(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(""),
    [progress, setProgress] = useState(0),
    request = useRef<XMLHttpRequest | null>(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  useEffect(() => () => request.current?.abort(), []);
  const names = [
    "firstName",
    "lastName",
    "email",
    "phone",
    "password",
    "passwordConfirmation",
    ...(role === "DRIVER"
      ? ["vehicleDescription", "licensePlate", "capacity"]
      : []),
    "personalId",
  ];
  return (
    <form
      className="platform-form form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        if (request.current) return;
        const form = e.currentTarget,
          values = new FormData(form),
          account: Record<string, unknown> = {};
        for (const name of names)
          if (name !== "personalId")
            account[name] =
              name === "capacity" ? Number(values.get(name)) : values.get(name);
        if (role === "DISPATCHER")
          account.permissions = values.getAll("permissions");
        else account.terms = true;
        const body = new FormData();
        body.set(
          "payload",
          JSON.stringify({
            account,
            ...(values.get("personalId")
              ? { personalId: values.get("personalId") }
              : {}),
            isActive: values.get("isActive") === "on",
            ...(role === "DRIVER"
              ? {
                  categoryIds: values.getAll("categoryIds"),
                  ...(values.get("serviceId")
                    ? { serviceId: values.get("serviceId") }
                    : {}),
                  ...(values.get("transporterTypeId")
                    ? { transporterTypeId: values.get("transporterTypeId") }
                    : {}),
                  weekdays: values.getAll("weekdays").map(Number),
                  startMinute:
                    Number(
                      String(values.get("startTime") || "09:00").split(":")[0],
                    ) *
                      60 +
                    Number(
                      String(values.get("startTime") || "09:00").split(":")[1],
                    ),
                  endMinute:
                    Number(
                      String(values.get("endTime") || "18:00").split(":")[0],
                    ) *
                      60 +
                    Number(
                      String(values.get("endTime") || "18:00").split(":")[1],
                    ),
                }
              : {}),
          }),
        );
        const file = values.get("file");
        if (file instanceof File && file.size) body.set("file", file);
        for (const kind of [
          "LICENSE_FRONT",
          "INSURANCE_FRONT",
          "TRANSPORTER",
        ]) {
          const f = values.get(kind);
          if (f instanceof File && f.size) body.set(kind, f);
        }
        const xhr = new XMLHttpRequest();
        request.current = xhr;
        setBusy(true);
        setMessage("");
        setProgress(0);
        xhr.open(
          "POST",
          role === "DRIVER"
            ? "/api/management/drivers"
            : "/api/management/employees",
        );
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable)
            setProgress(Math.round((event.loaded / event.total) * 100));
        };
        xhr.onload = () => {
          try {
            const result = JSON.parse(xhr.responseText);
            if (xhr.status >= 400) throw new Error(result.error);
            setMessage("saved");
            form.reset();
            setPreview("");
            notifyDataChanged();
            router.refresh();
          } catch (error) {
            setMessage(error instanceof Error ? error.message : "error");
          }
        };
        xhr.onerror = () => setMessage("error");
        xhr.onloadend = () => {
          request.current = null;
          setBusy(false);
        };
        xhr.send(body);
      }}
    >
      {names.map((name) => (
        <label className="field" key={name}>
          {t(name)}
          <input
            name={name}
            onInput={(e) => e.currentTarget.setCustomValidity("")}
            onBlur={async (e) => {
              if (!["email", "phone"].includes(name) || !e.currentTarget.value)
                return;
              const input = e.currentTarget;
              try {
                const r = await fetch(
                  "/api/management/accounts/availability?" +
                    new URLSearchParams({ [name]: input.value }),
                );
                if (r.ok) {
                  const v = await r.json();
                  input.setCustomValidity(
                    v[name + "Available"] ? "" : t("ACCOUNT_EXISTS"),
                  );
                  input.reportValidity();
                }
              } catch {}
            }}
            required={name !== "personalId" || role === "DISPATCHER"}
            disabled={busy}
            type={
              name.includes("password")
                ? "password"
                : name === "email"
                  ? "email"
                  : name === "capacity"
                    ? "number"
                    : name === "phone"
                      ? "tel"
                      : "text"
            }
            minLength={name.includes("password") ? 12 : undefined}
            maxLength={
              name === "personalId"
                ? 11
                : name.includes("password")
                  ? 128
                  : undefined
            }
            pattern={name === "personalId" ? "[0-9]{11}" : undefined}
            inputMode={name === "personalId" ? "numeric" : undefined}
            min={name === "capacity" ? 1 : undefined}
            max={name === "capacity" ? 20 : undefined}
          />
        </label>
      ))}
      {
        <label className="field">
          {t("IDENTITY_FRONT")}
          <input
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={role === "DISPATCHER"}
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && file.size > 5 * 1024 * 1024) {
                e.target.value = "";
                setMessage("INVALID_IMAGE_SIZE");
                setPreview("");
                return;
              }
              setPreview(file ? URL.createObjectURL(file) : "");
            }}
          />
        </label>
      }
      <label className="check">
        <input type="checkbox" name="isActive" defaultChecked disabled={busy} />
        {t("active")}
      </label>
      {role === "DISPATCHER" && (
        <fieldset className="check-group">
          <legend>{t("permissions")}</legend>
          {permissions.map((p) => (
            <label className="check" key={p}>
              <input
                type="checkbox"
                name="permissions"
                value={p}
                defaultChecked
                disabled={busy}
              />
              {t(p)}
            </label>
          ))}
        </fieldset>
      )}
      {role === "DRIVER" && (
        <>
          {(
            [
              ["categoryIds", categories],
              ["serviceId", services],
              ["transporterTypeId", transporters],
            ] as const
          ).map(([key, options]) => (
            <label className="field" key={key}>
              {t(key === "categoryIds" ? "vehicleCategories" : key)}
              <ManagedSelect
                name={key}
                multiple={key === "categoryIds"}
                disabled={busy}
              >
                {key !== "categoryIds" && (
                  <option value="">{t("notConfigured")}</option>
                )}
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </ManagedSelect>
            </label>
          ))}
          {["LICENSE_FRONT", "INSURANCE_FRONT", "TRANSPORTER"].map((kind) => (
            <label className="field" key={kind}>
              {t(kind)}
              <input
                name={kind}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
              />
            </label>
          ))}
          <fieldset className="check-group">
            <legend>{t("schedule")}</legend>
            {[
              "Sunday",
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ].map((day, i) => (
              <label className="check" key={day}>
                <input
                  name="weekdays"
                  type="checkbox"
                  value={i}
                  disabled={busy}
                />
                {t("weekday" + i)}
              </label>
            ))}
            <label>
              {t("from")}
              <input name="startTime" type="time" defaultValue="09:00" />
            </label>
            <label>
              {t("to")}
              <input name="endTime" type="time" defaultValue="18:00" />
            </label>
          </fieldset>
        </>
      )}
      {preview && (
        <Image
          unoptimized
          src={preview}
          width={160}
          height={110}
          style={{ objectFit: "contain" }}
          alt={t("preview")}
        />
      )}
      {busy && <progress value={progress} max={100} aria-label={t("upload")} />}
      <p role="status">{message && t(message)}</p>
      <button className="primary" disabled={busy}>
        {t("save")}
      </button>
    </form>
  );
}
