"use client";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ManagedSelect } from "../ui/managed-select";
import { notifyDataChanged } from "@/lib/data-sync";
import type { publicServices } from "@/server/business/catalog";
import { vehicleBodies } from "@/schemas/business";
import { tbilisiDay } from "@/server/business/time";
type Catalog = Awaited<ReturnType<typeof publicServices>>;
export function ManagementBookingForm({
  catalog,
  categories,
  language,
}: {
  catalog: Catalog;
  categories: { id: string; nameKa: string; nameEn: string; nameRu: string }[];
  language: Locale;
}) {
  const t = translator(language),
    router = useRouter(),
    [serviceId, setServiceId] = useState(catalog.services[0]?.id ?? ""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(""),
    [quote, setQuote] = useState<string | null>(null),
    key = useRef(""),
    body = useRef<FormData | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    formRef = useRef<HTMLFormElement>(null),
    dirty = useRef(false),
    pending = useRef(false);
  const service = catalog.services.find((s) => s.id === serviceId),
    located = !!service?.locationPricing && catalog.locations.length > 0,
    name = (r: { nameKa: string; nameEn: string; nameRu: string }) =>
      language === "ka" ? r.nameKa : language === "ru" ? r.nameRu : r.nameEn;
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const input = (key: string, type = "text", required = true, max = 160) => (
    <label className="field" key={key}>
      {t(key)}
      {required ? " *" : ""}
      <input
        name={key}
        type={type}
        required={required}
        maxLength={max}
        pattern={key === "personalId" ? "[0-9]{11}" : undefined}
        minLength={key === "personalId" ? 11 : undefined}
        min={type === "date" ? tbilisiDay() : undefined}
      />
    </label>
  );
  async function review(form: HTMLFormElement) {
    if (busy || !service) return;
    setBusy(true);
    setMessage("");
    try {
      const v = new FormData(form),
        get = (k: string) => String(v.get(k) ?? ""),
        r = await fetch(
          "/api/public/quote?" +
            new URLSearchParams({
              serviceId,
              vehicleCategoryId: get("vehicleCategoryId"),
              transporterTypeId: get("transporterTypeId"),
              pickup: get("pickup"),
              destination: get("destination"),
              locationId: located ? get("serviceLocationId") : "",
              zone: located ? get("locationZone") : "",
            }),
        );
      const q = await r.json();
      if (!r.ok) throw Error(q.error);
      key.current ||= crypto.randomUUID();
      const payload = {
        idempotencyKey: key.current,
        serviceId,
        vehicleCategoryId: service.requiresCategory
          ? get("vehicleCategoryId")
          : "",
        transporterTypeId: get("transporterTypeId"),
        preferredDriverId: null,
        transportationDate: get("transportationDate"),
        preferredTime: get("preferredTime"),
        firstName: get("firstName"),
        lastName: get("lastName"),
        customerPhone: get("customerPhone"),
        customerEmail: get("customerEmail"),
        personalId: get("personalId"),
        privacyAccepted: v.get("privacyAccepted") === "on",
        manufacturer: service.requiresVehicle ? get("manufacturer") : "",
        model: service.requiresVehicle ? get("model") : "",
        productionYear: get("productionYear"),
        vehicleBodyType: service.requiresVehicle
          ? get("vehicleBodyType")
          : null,
        engineStarts: service.requiresVehicle
          ? get("engineStarts") === "true"
          : null,
        vehicleDrives: service.requiresVehicle
          ? get("vehicleDrives") === "true"
          : null,
        containerNumber: get("containerNumber"),
        pickup: get("pickup"),
        destination: get("destination"),
        customerNote: get("customerNote"),
        internalNotes: get("internalNotes"),
        routeKey: "",
        serviceLocationId: located ? get("serviceLocationId") : "",
        locationZone: located ? get("locationZone") || null : null,
        expectedPriceRuleId: q.priceRuleId,
        expectedPrice: q.amount,
        serviceDetails:
          service.code === "FUEL"
            ? {
                fuelType: get("fuelType"),
                fuelLitres: Number(get("fuelLitres")),
              }
            : service.code === "SOS"
              ? {
                  assistanceType: get("assistanceType"),
                  incidentDescription: get("incidentDescription"),
                }
              : service.code === "DRIVER"
                ? { driverInstructions: get("driverInstructions") }
                : service.code === "TOW"
                  ? { recoveryNotes: get("recoveryNotes") }
                  : {},
      };
      const out = new FormData();
      out.set("payload", JSON.stringify(payload));
      const identity = v.get("identity");
      if (identity instanceof File) out.set("identity", identity);
      for (const photo of v.getAll("photos"))
        if (photo instanceof File && photo.size) out.append("photos", photo);
      body.current = out;
      setQuote(q.amount ? `${q.amount} GEL` : t("pricePending"));
      dialog.current?.showModal();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (pending.current || busy || !body.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const r = await fetch("/api/management/bookings/intake", {
          method: "POST",
          body: body.current,
        }),
        v = await r.json();
      if (!r.ok) throw Error(v.error);
      dirty.current = false;
      dialog.current?.close();
      notifyDataChanged();
      router.push("/management/bookings?q=" + encodeURIComponent(v.reference));
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
      dialog.current?.close();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <form
      className="platform-form form-grid"
      ref={formRef}
      onChange={() => {
        dirty.current = true;
      }}
      onSubmit={(e) => {
        e.preventDefault();
        void review(e.currentTarget);
      }}
    >
      <fieldset className="full">
        <legend>{t("services")}</legend>
        <div className="form-grid">
          <label className="field">
            {t("serviceId")} *
            <ManagedSelect
              name="serviceId"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            >
              {catalog.services.map((s) => (
                <option key={s.id} value={s.id}>
                  {name(s)}
                </option>
              ))}
            </ManagedSelect>
          </label>
          {service?.requiresCategory && (
            <label className="field">
              {t("vehicleCategories")} *
              <ManagedSelect name="vehicleCategoryId" required>
                <option value="">{t("chooseCategory")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {name(c)}
                  </option>
                ))}
              </ManagedSelect>
            </label>
          )}
          <label className="field">
            {t("transporterTypeId")}
            <ManagedSelect name="transporterTypeId">
              <option value="">{t("notConfigured")}</option>
              {catalog.transporters.map((r) => (
                <option key={r.id} value={r.id}>
                  {name(r)}
                </option>
              ))}
            </ManagedSelect>
          </label>
          {located && (
            <>
              <label className="field">
                {t("locationId")} *
                <ManagedSelect name="serviceLocationId" required>
                  <option value="">—</option>
                  {catalog.locations.map((r) => (
                    <option key={r.id} value={r.id}>
                      {name(r)}
                    </option>
                  ))}
                </ManagedSelect>
              </label>
              <label className="field">
                {t("zone")} *
                <ManagedSelect name="locationZone" required>
                  <option value="">—</option>
                  <option value="CITY">{t("fuelInCity")}</option>
                  <option value="OUTSIDE_CITY">{t("fuelOutsideCity")}</option>
                </ManagedSelect>
              </label>
            </>
          )}
          {input("pickup")}
          {input(
            "destination",
            "text",
            ["TRANSPORT", "TOW", "DRIVER"].includes(service?.code ?? ""),
          )}
          {input("transportationDate", "date")}
          {input("preferredTime", "time")}
          {service?.requiresContainer && input("containerNumber")}
          {service?.code === "FUEL" && (
            <>
              <label>
                {t("fuelType")}
                <ManagedSelect name="fuelType">
                  {["PETROL", "DIESEL"].map((k) => (
                    <option key={k} value={k}>
                      {t(k)}
                    </option>
                  ))}
                </ManagedSelect>
              </label>
              <label>
                {t("fuelLitres")}
                <input
                  name="fuelLitres"
                  type="number"
                  min={1}
                  max={200}
                  required
                />
              </label>
            </>
          )}
          {service?.code === "SOS" && (
            <>
              <label>
                {t("assistanceType")}
                <ManagedSelect name="assistanceType">
                  {["BATTERY", "FLAT_TIRE", "OTHER"].map((k) => (
                    <option key={k} value={k}>
                      {t(k)}
                    </option>
                  ))}
                </ManagedSelect>
              </label>
              {input("incidentDescription", "text", true, 1000)}
            </>
          )}
          {service?.code === "DRIVER" &&
            input("driverInstructions", "text", false, 1000)}
          {service?.code === "TOW" &&
            input("recoveryNotes", "text", false, 1000)}
        </div>
      </fieldset>
      <fieldset className="full">
        <legend>{t("customerName")}</legend>
        <div className="form-grid">
          {input("firstName")}
          {input("lastName")}
          {input("customerPhone", "tel")}
          {input("customerEmail", "email", false, 254)}
          {input("personalId", "text", true, 11)}
          <label className="field">
            {t("IDENTITY_FRONT")} *
            <input
              name="identity"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : "");
              }}
            />
          </label>
          {preview && (
            <Image
              unoptimized
              src={preview}
              width={140}
              height={90}
              alt={t("preview")}
              style={{ objectFit: "contain" }}
            />
          )}
        </div>
        <p className="note">
          {catalog.privacy?.notice ?? t("RETENTION_NOT_CONFIGURED")}
        </p>
        <label className="check">
          <input
            name="privacyAccepted"
            type="checkbox"
            required
            disabled={!catalog.privacy}
          />
          {t("privacyAccepted")}
        </label>
      </fieldset>
      {service?.requiresVehicle && (
        <fieldset className="full">
          <legend>{t("vehicle")}</legend>
          <div className="form-grid">
            {input("manufacturer")}
            {input("model")}
            {input("productionYear", "number", false)}
            <label>
              {t("vehicleBodyType")}
              <ManagedSelect name="vehicleBodyType">
                {vehicleBodies.map((k) => (
                  <option key={k} value={k}>
                    {t(k)}
                  </option>
                ))}
              </ManagedSelect>
            </label>
            {["engineStarts", "vehicleDrives"].map((k) => (
              <label key={k}>
                {t(k)}
                <ManagedSelect name={k}>
                  <option value="true">{t("yes")}</option>
                  <option value="false">{t("no")}</option>
                </ManagedSelect>
              </label>
            ))}
            <label>
              {t("photos")}
              <input
                name="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
              />
            </label>
          </div>
        </fieldset>
      )}
      <fieldset className="full">
        <legend>{t("note")}</legend>
        <div className="form-grid">
          {["customerNote", "internalNotes"].map((k) => (
            <label key={k}>
              {t(k)}
              <textarea
                name={k}
                maxLength={k === "internalNotes" ? 4000 : 2000}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {message && <p role="alert">{t(message)}</p>}
      <div className="form-actions">
        <button className="primary" disabled={busy || !catalog.privacy}>
          {t(busy ? "loading" : "save")}
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            if (!dirty.current || confirm(t("unsavedChanges"))) {
              dirty.current = false;
              router.push("/management/bookings");
            }
          }}
        >
          {t("cancel")}
        </button>
      </div>
      <dialog ref={dialog} className="platform-dialog">
        <h2>{t("confirm")}</h2>
        <p>{quote}</p>
        <div className="form-actions">
          <button
            type="button"
            className="ghost"
            onClick={() => dialog.current?.close()}
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => void send()}
          >
            {t(busy ? "loading" : "confirm")}
          </button>
        </div>
      </dialog>
    </form>
  );
}
