"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { ManagedSelect } from "@/components/ui/managed-select";
import { translator, type Locale } from "@/lib/platform-i18n";
import {
  categoryText,
  categoryImage,
  type PublicCategory,
  type PublicDriver,
} from "@/lib/public-types";
import { flowInput, vehicleConditions } from "@/schemas/public-platform";
import { DriverCard } from "./driver-card";
import { notifyDataChanged } from "@/lib/data-sync";
const defaults = {
  customerName: "",
  customerPhone: "",
  customerEmail: "",
  manufacturer: "",
  model: "",
  productionYear: "",
  vehicleCondition: "RUNNING",
  vehicleAdditionalInfo: "",
  pickup: "",
  destination: "",
  transportationDate: "",
  preferredTime: "",
  customerNote: "",
};
type Details = typeof defaults;
export function BookingWizard({
  language,
  initialCategory = "",
  initialDriver = "",
}: {
  language: Locale;
  initialCategory?: string;
  initialDriver?: string;
}) {
  const t = translator(language),
    [step, setStep] = useState(1),
    [categories, setCategories] = useState<PublicCategory[]>([]),
    [drivers, setDrivers] = useState<PublicDriver[]>([]),
    [selectedDriver, setSelectedDriver] = useState<PublicDriver | null>(null),
    [driversLoading, setDriversLoading] = useState(Boolean(initialCategory)),
    [categoryId, setCategoryId] = useState(initialCategory),
    [driverId, setDriverId] = useState<string | null>(initialDriver || null),
    [details, setDetails] = useState<Details>(defaults),
    [photos, setPhotos] = useState<File[]>([]),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [fieldErrors, setFieldErrors] = useState<string[]>([]),
    [reference, setReference] = useState(""),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const key = useRef<string>(""),
    pending = useRef(false),
    heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public/vehicle-categories", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((items: PublicCategory[]) => {
        setCategories(items);
        if (
          initialCategory &&
          !items.some((item) => item.id === initialCategory)
        )
          setCategoryId("");
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setError("error");
          setDriversLoading(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [initialCategory]);
  useEffect(() => {
    if (!categoryId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ categoryId, page: String(page) });
    fetch("/api/public/drivers?" + params, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        setDrivers(data.items);
        setPages(data.pages);
        setDriversLoading(false);
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setError("error");
          setDriversLoading(false);
        }
      });
    return () => controller.abort();
  }, [categoryId, page]);
  useEffect(() => {
    if (!initialDriver) return;
    const controller = new AbortController();
    fetch("/api/public/drivers/" + encodeURIComponent(initialDriver), {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((item: PublicDriver) => {
        if (
          item.availability === "AVAILABLE" &&
          (!initialCategory ||
            item.categories.some((row) => row.category.id === initialCategory))
        )
          setSelectedDriver((previous) => previous || item);
        else {
          setDriverId(null);
          setError("driverChanged");
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setDriverId(null);
          setError("driverChanged");
        }
      });
    return () => controller.abort();
  }, [initialDriver, initialCategory]);
  const category = categories.find((item) => item.id === categoryId),
    driver =
      (selectedDriver?.id === driverId ? selectedDriver : null) ||
      drivers.find((item) => item.id === driverId);
  function move(value: number) {
    setStep(value);
    setError("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const parsed = flowInput.safeParse({
      ...details,
      vehicleCategoryId: categoryId,
      preferredDriverId: driverId,
      idempotencyKey: key.current || crypto.randomUUID(),
    });
    if (!parsed.success) {
      setFieldErrors([
        ...new Set(parsed.error.issues.map((issue) => String(issue.path[0]))),
      ]);
      setError("validationFields");
      return;
    }
    if (
      photos.length > 4 ||
      photos.some(
        (file) =>
          file.size > 5 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(file.type),
      )
    ) {
      setError("imageError");
      return;
    }
    key.current = parsed.data.idempotencyKey;
    pending.current = true;
    setBusy(true);
    setError("");
    setFieldErrors([]);
    const payload = new FormData();
    payload.set("payload", JSON.stringify(parsed.data));
    for (const photo of photos) payload.append("photos", photo);
    try {
      const response = await fetch("/api/public/booking-requests", {
        method: "POST",
        body: payload,
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "INVALID_CATEGORY") {
          setStep(1);
          setCategoryId("");
          setDriverId(null);
          setSelectedDriver(null);
          const catalog = await fetch("/api/public/vehicle-categories");
          if (catalog.ok) setCategories(await catalog.json());
          setError("categoryChanged");
        } else if (result.error === "PREFERRED_DRIVER_UNAVAILABLE") {
          setStep(2);
          setDriverId(null);
          setSelectedDriver(null);
          const available = await fetch(
            "/api/public/drivers?" +
              new URLSearchParams({ categoryId, page: String(page) }),
          );
          if (available.ok) {
            const result = await available.json();
            setDrivers(result.items);
            setPages(result.pages);
          }
          setDriversLoading(false);
          setError("driverChanged");
        } else if (
          [
            "INVALID_IMAGE",
            "INVALID_IMAGE_SIZE",
            "INVALID_IMAGE_TYPE",
            "PHOTO_LIMIT",
          ].includes(result.error)
        )
          setError("imageError");
        else setError("error");
        return;
      }
      setReference(result.reference);
      notifyDataChanged();
      setStep(4);
      requestAnimationFrame(() => heading.current?.focus());
    } catch {
      setError("error");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function change<K extends keyof Details>(name: K, value: Details[K]) {
    setDetails((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => previous.filter((item) => item !== name));
  }
  const input = (
    name: keyof Details,
    type = "text",
    optional = false,
    max = 240,
  ) => (
    <label key={name} htmlFor={`booking-${name}`}>
      {t(name)}
      <input
        id={`booking-${name}`}
        name={name}
        type={type}
        value={details[name]}
        onChange={(event) => change(name, event.target.value)}
        required={!optional}
        maxLength={max}
        min={type === "number" ? 1900 : undefined}
        max={type === "number" ? new Date().getFullYear() + 1 : undefined}
        aria-invalid={fieldErrors.includes(name) || undefined}
      />
    </label>
  );
  return (
    <section className="booking-flow" aria-busy={busy || loading}>
      <ol className="booking-steps" aria-label={t("booking")}>
        {["stepCategory", "stepDriver", "stepDetails", "stepSuccess"].map(
          (label, index) => (
            <li
              key={label}
              aria-current={step === index + 1 ? "step" : undefined}
            >
              <span>
                {step > index + 1 ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              {t(label)}
            </li>
          ),
        )}
      </ol>
      <h2 ref={heading} tabIndex={-1}>
        {t(
          ["stepCategory", "stepDriver", "stepDetails", "stepSuccess"][
            step - 1
          ],
        )}
      </h2>
      {error && (
        <p role="alert" className="form-error">
          {t(error)}
        </p>
      )}
      {step === 1 &&
        (loading ? (
          <p role="status">{t("loading")}</p>
        ) : categories.length ? (
          <>
            <div className="driver-grid category-grid">
              {categories.map((item) => (
                <label className="driver-card category-choice" key={item.id}>
                  <input
                    type="radio"
                    name="vehicleCategoryId"
                    value={item.id}
                    checked={categoryId === item.id}
                    onChange={() => {
                      setCategoryId(item.id);
                      setDrivers([]);
                      setDriversLoading(true);
                      setSelectedDriver(null);
                      setDriverId(null);
                      setPage(1);
                      setError("");
                    }}
                  />
                  <div className="driver-image">
                    {categoryImage(item) && (
                      <Image
                        src={categoryImage(item)!}
                        width={440}
                        height={220}
                        unoptimized
                        alt={categoryText(item, "name", language)}
                      />
                    )}
                  </div>
                  <div className="driver-body">
                    <h3>{categoryText(item, "name", language)}</h3>
                    <p>{categoryText(item, "description", language)}</p>
                    <p>
                      <strong>{t("supportedTypes")}: </strong>
                      {categoryText(item, "vehicleTypes", language)}
                    </p>
                  </div>
                </label>
              ))}
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="primary"
                disabled={!category}
                onClick={() => move(2)}
              >
                {t("next")}
              </button>
            </div>
          </>
        ) : (
          <p className="empty">{t("noCategories")}</p>
        ))}
      {step === 2 && (
        <>
          <p className="note">{t("preferenceNotice")}</p>
          <label className="choice automatic-choice">
            <input
              type="radio"
              name="preferredDriver"
              checked={driverId === null}
              onChange={() => {
                setDriverId(null);
                setSelectedDriver(null);
              }}
            />
            {t("automaticAssignment")}
          </label>
          {driversLoading ? (
            <p role="status">{t("loading")}</p>
          ) : drivers.length ? (
            <div className="driver-grid">
              {drivers.map((item) => (
                <DriverCard
                  key={item.id}
                  driver={item}
                  language={language}
                  action={
                    <button
                      className={driverId === item.id ? "primary" : "ghost"}
                      type="button"
                      disabled={item.availability !== "AVAILABLE"}
                      aria-pressed={driverId === item.id}
                      onClick={() => {
                        setDriverId(item.id);
                        setSelectedDriver(item);
                      }}
                    >
                      {t("selectDriver")}
                      {driverId === item.id ? " ✓" : ""}
                    </button>
                  }
                />
              ))}
            </div>
          ) : (
            <p className="empty">{t("noDrivers")}</p>
          )}
          {pages > 1 && (
            <nav className="platform-pagination">
              <button
                className="ghost"
                disabled={page <= 1}
                onClick={() => {
                  setDriversLoading(true);
                  setPage((value) => value - 1);
                }}
              >
                {t("previous")}
              </button>
              <span>
                {page} / {pages}
              </span>
              <button
                className="ghost"
                disabled={page >= pages}
                onClick={() => {
                  setDriversLoading(true);
                  setPage((value) => value + 1);
                }}
              >
                {t("next")}
              </button>
            </nav>
          )}
          <div className="modal-actions">
            <button type="button" className="ghost" onClick={() => move(1)}>
              {t("back")}
            </button>
            <button
              type="button"
              className="primary"
              disabled={driversLoading || Boolean(driverId && !driver)}
              onClick={() => move(3)}
            >
              {t("next")}
            </button>
          </div>
        </>
      )}
      {step === 3 && (
        <form className="booking-details-form" onSubmit={submit}>
          <div className="form-grid">
            {input("customerName", "text", false, 160)}
            {input("customerPhone", "tel", false, 30)}
            {input("customerEmail", "email", true, 254)}
            {input("manufacturer", "text", false, 80)}
            {input("model", "text", false, 80)}
            {input("productionYear", "number")}
            <label>
              {t("vehicleCategory")}
              <input
                readOnly
                value={category ? categoryText(category, "name", language) : ""}
              />
            </label>
            <label>
              {t("vehicleCondition")}
              <ManagedSelect
                name="vehicleCondition"
                value={details.vehicleCondition}
                onChange={(event) =>
                  change("vehicleCondition", event.target.value)
                }
              >
                {vehicleConditions.map((value) => (
                  <option key={value} value={value}>
                    {t(value)}
                  </option>
                ))}
              </ManagedSelect>
            </label>
            {input("pickup")}
            {input("destination")}
            {input("transportationDate", "date")}
            {input("preferredTime", "time", true)}
            {(["vehicleAdditionalInfo", "customerNote"] as const).map(
              (name) => (
                <label className="full" key={name}>
                  {t(name)}
                  <textarea
                    name={name}
                    value={details[name]}
                    onChange={(event) => change(name, event.target.value)}
                    maxLength={2000}
                  />
                </label>
              ),
            )}
            <label className="full upload-label">
              {t("photos")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) => setPhotos([...(event.target.files || [])])}
              />
              <small>{t("bookingPhotoRules")}</small>
              {photos.length > 0 && (
                <span>{photos.map((photo) => photo.name).join(", ")}</span>
              )}
            </label>
          </div>
          <div className="suite-record booking-summary">
            <h3>{t("summary")}</h3>
            <p>
              {t("vehicleCategory")}:{" "}
              {category ? categoryText(category, "name", language) : "—"}
            </p>
            <p>
              {t("preferredDriver")}:{" "}
              {driver?.publicDisplayName || t("automaticAssignment")}
            </p>
            <p>
              {t("vehicle")}: {details.productionYear} {details.manufacturer}{" "}
              {details.model}
            </p>
            <p>
              {t("pickup")}: {details.pickup || "—"}
            </p>
            <p>
              {t("destination")}: {details.destination || "—"}
            </p>
            <p>
              {t("transportationDate")}: {details.transportationDate || "—"}{" "}
              {details.preferredTime}
            </p>
            <p>{t("preferenceNotice")}</p>
          </div>
          {fieldErrors.length > 0 && (
            <ul className="form-error">
              {fieldErrors.map((name) => (
                <li key={name}>{t(name)}</li>
              ))}
            </ul>
          )}
          <div className="modal-actions">
            <button
              className="ghost"
              type="button"
              disabled={busy}
              onClick={() => move(2)}
            >
              {t("back")}
            </button>
            <button className="primary" type="submit" disabled={busy}>
              {busy ? t("loading") : t("submit")}
            </button>
          </div>
        </form>
      )}
      {step === 4 && (
        <div role="status" className="suite-record">
          <h3>
            {t("reference")}: <strong>{reference}</strong>
          </h3>
          <p>{t("requestNotConfirmed")}</p>
          <Link className="ghost" href="/">
            {t("home")}
          </Link>
        </div>
      )}
    </section>
  );
}
