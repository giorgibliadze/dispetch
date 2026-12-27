"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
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
import { vehicleBodies } from "@/schemas/business";
import { DriverCard } from "./driver-card";
import { CategoryIcon } from "../ui/category-icon";
import { notifyDataChanged } from "@/lib/data-sync";
import { tbilisiDay } from "@/server/business/time";
import styles from "./business-booking.module.css";
import "./booking-location.css";
import "./booking-form.css";
type Named = { id: string; nameKa: string; nameEn: string; nameRu: string };
type Service = Named & {
  code: string;
  descriptionKa: string;
  descriptionEn: string;
  descriptionRu: string;
  imagePath: string;
  requiresVehicle: boolean;
  requiresCategory: boolean;
  requiresContainer: boolean;
  durationMinutes: number;
  locationPricing: boolean;
};
type Catalog = {
  phone: string;
  phoneHref: string;
  emergencyAlwaysAvailable: boolean;
  services: Service[];
  transporters: Named[];
  locations: Named[];
  privacy: { retentionDays: number; notice: string } | null;
};
type Day = { date: string; state: string; slots: string[] };
type Quote = {
  priceRuleId: string | null;
  amount: string | null;
  currency: string;
  assistanceRequired: boolean;
};
const defaults = {
  firstName: "",
  lastName: "",
  customerPhone: "",
  customerEmail: "",
  personalId: "",
  manufacturer: "",
  model: "",
  productionYear: "",
  pickup: "",
  destination: "",
  containerNumber: "",
  customerNote: "",
  internalNotes: "",
};
const steps = [
  "serviceId",
  "stepCategory",
  "stepDriver",
  "calendar",
  "stepDetails",
  "summary",
  "stepSuccess",
];
/** Calendar names, independent of the browser's locale data (Georgian is often missing). */
const calendarNames = {
  ka: {
    weekdays: ["ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ", "კვი"],
    months: [
      "იან",
      "თებ",
      "მარ",
      "აპრ",
      "მაი",
      "ივნ",
      "ივლ",
      "აგვ",
      "სექ",
      "ოქტ",
      "ნოე",
      "დეკ",
    ],
  },
  en: {
    weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    months: [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
  },
  ru: {
    weekdays: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    months: [
      "янв",
      "фев",
      "мар",
      "апр",
      "май",
      "июн",
      "июл",
      "авг",
      "сен",
      "окт",
      "ноя",
      "дек",
    ],
  },
} as const;
/** Column of a calendar day in a Monday-first week. */
function mondayIndex(day: string) {
  return (new Date(day + "T00:00:00Z").getUTCDay() + 6) % 7;
}
export type BookingAccount = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
};
export function BookingWizard({
  language,
  management = false,
  initialService = "",
  initialCategory = "",
  initialDriver = "",
  account = null,
}: {
  language: Locale;
  /**
   * Signed-in customer: contact details are pre-filled. The booking is linked to the
   * account on the server from the session, never from these fields.
   */
  account?: BookingAccount | null;
  management?: boolean;
  initialService?: string;
  initialCategory?: string;
  initialDriver?: string;
}) {
  const t = translator(language),
    [serviceDetails, setServiceDetails] = useState<
      Record<string, string | number>
    >({}),
    [step, setStep] = useState(1),
    [catalog, setCatalog] = useState<Catalog | null>(null),
    [categories, setCategories] = useState<PublicCategory[]>([]),
    [serviceId, setServiceId] = useState(""),
    [categoryId, setCategoryId] = useState(initialCategory),
    [transporter, setTransporter] = useState(""),
    [locationId, setLocationId] = useState(""),
    [zone, setZone] = useState<"" | "CITY" | "OUTSIDE_CITY">(""),
    [body, setBody] = useState("SEDAN"),
    [starts, setStarts] = useState(true),
    [drives, setDrives] = useState(true),
    [drivers, setDrivers] = useState<PublicDriver[]>([]),
    [selectedDriver, setSelectedDriver] = useState<PublicDriver | null>(null),
    [driverId, setDriverId] = useState<string | null>(initialDriver || null),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [date, setDate] = useState(""),
    [time, setTime] = useState(""),
    [days, setDays] = useState<Day[]>([]),
    [calendarFrom, setCalendarFrom] = useState(tbilisiDay()),
    [details, setDetails] = useState(() =>
      account
        ? {
            ...defaults,
            firstName: account.firstName,
            lastName: account.lastName,
            customerPhone: account.phone,
            customerEmail: account.email,
          }
        : defaults,
    ),
    [identity, setIdentity] = useState<File | null>(null),
    [photos, setPhotos] = useState<File[]>([]),
    [preview, setPreview] = useState(""),
    [privacy, setPrivacy] = useState(false),
    [quote, setQuote] = useState<Quote | null>(null),
    [reference, setReference] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    customer = account !== null;
  const key = useRef(""),
    pending = useRef(false),
    heading = useRef<HTMLHeadingElement>(null);
  const service = catalog?.services.find((s) => s.id === serviceId),
    located = !!service?.locationPricing && !!catalog?.locations.length,
    location = catalog?.locations.find((l) => l.id === locationId),
    category = categories.find((c) => c.id === categoryId),
    driver =
      (selectedDriver?.id === driverId ? selectedDriver : null) ||
      drivers.find((d) => d.id === driverId);
  const name = (row: Named) =>
    language === "ka"
      ? row.nameKa
      : language === "ru"
        ? row.nameRu
        : row.nameEn;
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch("/api/public/services", { signal: controller.signal }),
      fetch("/api/public/vehicle-categories", { signal: controller.signal }),
    ])
      .then(async ([a, b]) => {
        if (!a.ok || !b.ok) throw new Error("error");
        const c = (await a.json()) as Catalog;
        setCatalog(c);
        setCategories(await b.json());
        setServiceId(
          c.services.find((s) => s.id === initialService)?.id ||
            c.services.find((s) => s.code === "TRANSPORT")?.id ||
            c.services[0]?.id ||
            "",
        );
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [initialService]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  useEffect(() => {
    if (!serviceId || step !== 3) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      serviceId,
      categoryId: service?.requiresCategory ? categoryId : "",
      transporterTypeId: transporter,
      ...(service?.requiresVehicle
        ? {
            vehicleBodyType: body,
            engineStarts: String(starts),
            vehicleDrives: String(drives),
          }
        : {}),
      ...(initialDriver && driverId === initialDriver
        ? { driverId: initialDriver }
        : {}),
      page: String(page),
    });
    fetch("/api/public/eligible-drivers?" + params, {
      signal: controller.signal,
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setDrivers(data.items);
        const preferred = data.items.find(
          (d: PublicDriver) => d.id === driverId,
        );
        if (preferred) setSelectedDriver(preferred);
        setPages(data.pages);
        if (
          initialDriver &&
          driverId === initialDriver &&
          !data.items.some((d: PublicDriver) => d.id === initialDriver)
        )
          setDriverId(null);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [
    step,
    serviceId,
    categoryId,
    transporter,
    body,
    starts,
    drives,
    page,
    service?.requiresCategory,
    service?.requiresVehicle,
    initialDriver,
    driverId,
  ]);
  useEffect(() => {
    if (step !== 4 || !driverId || !serviceId) return;
    const controller = new AbortController();
    fetch(
      "/api/public/calendar?" +
        new URLSearchParams({
          driverId,
          serviceId,
          from: calendarFrom,
          days: "28",
        }),
      { signal: controller.signal },
    )
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setDays(data);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [step, driverId, serviceId, calendarFrom]);
  function move(next: number) {
    setStep(next);
    setError("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  function resetPreference() {
    setDriverId(null);
    setDate("");
    setTime("");
    setDays([]);
    setQuote(null);
  }
  async function review() {
    setLoading(true);
    setError("");
    try {
      const r = await fetch(
        "/api/public/quote?" +
          new URLSearchParams({
            serviceId,
            vehicleCategoryId: service?.requiresCategory ? categoryId : "",
            transporterTypeId: transporter,
            routeKey: "",
            locationId: located ? locationId : "",
            zone: located ? zone : "",
            pickup: details.pickup,
            destination: details.destination,
          }),
      );
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setQuote(data);
      move(6);
    } catch (e) {
      setError(e instanceof Error ? e.message : "error");
    } finally {
      setLoading(false);
    }
  }
  async function submit() {
    if (pending.current || !service || !quote || !identity) return;
    pending.current = true;
    setBusy(true);
    setError("");
    key.current ||= crypto.randomUUID();
    const payload = {
      ...details,
      ...(!service.requiresVehicle
        ? { manufacturer: "", model: "", productionYear: "" }
        : {}),
      serviceDetails,
      idempotencyKey: key.current,
      serviceId,
      vehicleCategoryId: service.requiresCategory ? categoryId : "",
      transporterTypeId: transporter,
      preferredDriverId: driverId,
      transportationDate: date,
      preferredTime: time,
      privacyAccepted: privacy,
      vehicleBodyType: service.requiresVehicle ? body : null,
      engineStarts: service.requiresVehicle ? starts : null,
      vehicleDrives: service.requiresVehicle ? drives : null,
      routeKey: "",
      serviceLocationId: located ? locationId : "",
      locationZone: located ? zone || null : null,
      expectedPriceRuleId: quote.priceRuleId,
      expectedPrice: quote.amount,
    };
    const form = new FormData();
    form.set("payload", JSON.stringify(payload));
    form.set("identity", identity);
    for (const photo of photos) form.append("photos", photo);
    try {
      const r = await fetch("/api/public/business-bookings", {
        method: "POST",
        body: form,
      });
      const result = await r.json();
      if (!r.ok) {
        if (result.error === "PRICE_CHANGED") {
          move(5);
          setQuote(null);
        }
        throw new Error(result.error);
      }
      setReference(result.reference);
      setDetails(defaults);
      setIdentity(null);
      setPreview("");
      setPhotos([]);
      notifyDataChanged();
      move(7);
    } catch (e) {
      setError(e instanceof Error ? e.message : "error");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function field(
    key: keyof typeof defaults,
    type = "text",
    optional = false,
    maxLength = 240,
  ) {
    return (
      <label key={key}>
        {t(key)}
        <input
          name={key}
          type={type}
          required={!optional}
          value={details[key]}
          onChange={(e) => {
            setDetails((previous) => ({ ...previous, [key]: e.target.value }));
            setQuote(null);
          }}
          maxLength={key === "personalId" ? 11 : maxLength}
          pattern={key === "personalId" ? "[0-9]{11}" : undefined}
          inputMode={key === "personalId" ? "numeric" : undefined}
          min={type === "number" ? 1900 : undefined}
          max={type === "number" ? new Date().getFullYear() + 1 : undefined}
        />
      </label>
    );
  }
  const actions = (next: number, disabled = false) => (
    <div className="modal-actions">
      <button type="button" className="ghost" onClick={() => move(step - 1)}>
        {t("back")}
      </button>
      <button
        type="button"
        className="primary"
        disabled={disabled}
        onClick={() => move(next)}
      >
        {t("next")}
      </button>
    </div>
  );
  return (
    <section className="booking-flow" aria-busy={busy || loading}>
      <ol
        className="booking-steps"
        aria-label={t("booking")}
        style={{ "--booking-steps": steps.length } as CSSProperties}
      >
        {steps.map((label, index) => (
          <li
            key={label}
            aria-current={step === index + 1 ? "step" : undefined}
          >
            <span>
              {step > index + 1 ? <Check size={14} aria-hidden /> : index + 1}
            </span>
            {t(label)}
          </li>
        ))}
      </ol>
      <h2 tabIndex={-1} ref={heading}>
        {t(steps[step - 1])}
      </h2>
      {error && (
        <p role="alert" className="form-error">
          {t(error)}
        </p>
      )}
      {step === 1 && (
        <>
          {!catalog ? (
            <p role="status">{t("loading")}</p>
          ) : (
            <>
              <div className="driver-grid category-grid">
                {catalog.services.map((s) => (
                  <label
                    key={s.id}
                    className="driver-card category-choice service-choice"
                  >
                    <input
                      type="radio"
                      name="serviceId"
                      value={s.id}
                      checked={serviceId === s.id}
                      onChange={() => {
                        setServiceId(s.id);
                        setServiceDetails({});
                        resetPreference();
                      }}
                    />
                    <div className="driver-image">
                      <Image
                        src={s.imagePath}
                        width={440}
                        height={220}
                        alt={name(s)}
                      />
                    </div>
                    <div className="driver-body">
                      <h3>{name(s)}</h3>
                      <p>
                        {language === "ka"
                          ? s.descriptionKa
                          : language === "ru"
                            ? s.descriptionRu
                            : s.descriptionEn}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="modal-actions">
                <button
                  className="primary"
                  disabled={!service}
                  onClick={() => move(2)}
                >
                  {t("next")}
                </button>
              </div>
            </>
          )}
          {service?.code === "SOS" && (
            <a className="primary" href={catalog?.phoneHref || "/contact"}>
              {t("contactDispatcher")}: {catalog?.phone}
            </a>
          )}
        </>
      )}
      {step === 2 && (
        <>
          {service?.requiresCategory && (
            <div className="driver-grid category-grid">
              {categories.map((item) => (
                <label className="driver-card category-choice" key={item.id}>
                  <input
                    type="radio"
                    name="category"
                    checked={categoryId === item.id}
                    onChange={() => {
                      setCategoryId(item.id);
                      resetPreference();
                    }}
                  />
                  <div className="driver-image">
                    <Image
                      src={
                        categoryImage(item) ||
                        "/images/about/vehicle-carrier.webp"
                      }
                      width={440}
                      height={220}
                      unoptimized
                      alt={categoryText(item, "name", language)}
                    />
                  </div>
                  <div className="driver-body">
                    <h3 className="category-title">
                      <CategoryIcon category={item} size="sm" />
                      {categoryText(item, "name", language)}
                    </h3>
                    <p>{categoryText(item, "description", language)}</p>
                  </div>
                </label>
              ))}
            </div>
          )}
          {service?.requiresVehicle && (
            <div className="form-grid">
              <label>
                {t("vehicleBodyType")}
                <ManagedSelect
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    resetPreference();
                  }}
                >
                  {vehicleBodies.map((v) => (
                    <option key={v} value={v}>
                      {t(v)}
                    </option>
                  ))}
                </ManagedSelect>
              </label>
              <label className="checkline">
                <input
                  type="checkbox"
                  checked={starts}
                  onChange={(e) => {
                    setStarts(e.target.checked);
                    if (!e.target.checked) setDrives(false);
                    resetPreference();
                  }}
                />
                {t("engineStarts")}
              </label>
              <label className="checkline">
                <input
                  type="checkbox"
                  checked={drives}
                  disabled={!starts}
                  onChange={(e) => {
                    setDrives(e.target.checked);
                    resetPreference();
                  }}
                />
                {t("vehicleDrives")}
              </label>
            </div>
          )}
          {!!catalog?.transporters.length && (
            <label>
              {t("transporterTypeId")}
              <ManagedSelect
                value={transporter}
                onChange={(e) => {
                  setTransporter(e.target.value);
                  resetPreference();
                }}
              >
                <option value="">{t("automaticAssignment")}</option>
                {catalog.transporters.map((row) => (
                  <option key={row.id} value={row.id}>
                    {name(row)}
                  </option>
                ))}
              </ManagedSelect>
            </label>
          )}
          {located && (
            <fieldset className="location-choice">
              <legend>{t("serviceAreaChoice")}</legend>
              <label>
                {t("locationId")}
                <ManagedSelect
                  name="serviceLocationId"
                  required
                  value={locationId}
                  onChange={(e) => {
                    setLocationId(e.target.value);
                    setQuote(null);
                  }}
                >
                  <option value="">—</option>
                  {catalog!.locations.map((row) => (
                    <option key={row.id} value={row.id}>
                      {name(row)}
                    </option>
                  ))}
                </ManagedSelect>
              </label>
              <div className="zone-options" role="radiogroup">
                {(["CITY", "OUTSIDE_CITY"] as const).map((value) => (
                  <label className="choice" key={value}>
                    <input
                      type="radio"
                      name="locationZone"
                      value={value}
                      checked={zone === value}
                      onChange={() => {
                        setZone(value);
                        setQuote(null);
                      }}
                    />
                    {t(value === "CITY" ? "fuelInCity" : "fuelOutsideCity")}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {actions(
            3,
            (!!service?.requiresCategory && !category) ||
              (located && (!locationId || !zone)),
          )}
        </>
      )}
      {step === 3 && (
        <>
          <p className="note">{t("pendingPolicy")}</p>
          <label className="choice automatic-choice">
            <input
              type="radio"
              name="preferredDriver"
              checked={!driverId}
              onChange={() => {
                setDriverId(null);
                setDays([]);
                setDate("");
                setTime("");
              }}
            />
            {t("automaticAssignment")}
          </label>
          <div className="driver-grid">
            {drivers.map((item) => (
              <DriverCard
                key={item.id}
                driver={item}
                language={language}
                action={
                  <button
                    type="button"
                    className={driverId === item.id ? "primary" : "ghost"}
                    aria-pressed={driverId === item.id}
                    onClick={() => {
                      setDriverId(item.id);
                      setDate("");
                      setTime("");
                      setDays([]);
                    }}
                  >
                    {t("selectDriver")}
                    {driverId === item.id ? " ✓" : ""}
                  </button>
                }
              />
            ))}
          </div>
          {!drivers.length && <p>{t("noDrivers")}</p>}
          {pages > 1 && (
            <nav className="platform-pagination">
              <button
                className="ghost"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                {t("previous")}
              </button>
              <span>
                {page} / {pages}
              </span>
              <button
                className="ghost"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                {t("next")}
              </button>
            </nav>
          )}
          {actions(4)}
        </>
      )}
      {step === 4 && (
        <>
          <p className="note">{t("pendingPolicy")}</p>
          {driverId ? (
            <>
              <label>
                {t("calendar")}
                <input
                  type="date"
                  min={tbilisiDay()}
                  value={calendarFrom}
                  onChange={(e) => {
                    setCalendarFrom(e.target.value);
                    setDate("");
                    setTime("");
                    setDays([]);
                  }}
                />
              </label>
              {days.length > 0 && (
                <div className={styles.calendarPanel}>
                  <div
                    className={styles.calendar}
                    role="group"
                    aria-label={t("calendar")}
                  >
                    {calendarNames[language].weekdays.map((name) => (
                      <span
                        key={name}
                        className={styles.weekday}
                        aria-hidden="true"
                      >
                        {name}
                      </span>
                    ))}
                    {Array.from(
                      { length: mondayIndex(days[0].date) },
                      (_, i) => (
                        <span key={"blank" + i} aria-hidden="true" />
                      ),
                    )}
                    {days.map((day, index) => {
                      const at = new Date(day.date + "T00:00:00Z"),
                        number = at.getUTCDate(),
                        names = calendarNames[language],
                        month = names.months[at.getUTCMonth()],
                        long = `${names.weekdays[mondayIndex(day.date)]}, ${number} ${month}`;
                      return (
                        <button
                          type="button"
                          key={day.date}
                          className={`${styles.day} ${styles[day.state] ?? ""}`}
                          disabled={!day.slots.length}
                          aria-pressed={date === day.date}
                          aria-current={
                            day.date === tbilisiDay() ? "date" : undefined
                          }
                          aria-label={`${long} — ${t(day.state)}`}
                          onClick={() => {
                            setDate(day.date);
                            setTime("");
                          }}
                        >
                          {(index === 0 || number === 1) && (
                            <small aria-hidden="true">{month}</small>
                          )}
                          <span aria-hidden="true">{number}</span>
                        </button>
                      );
                    })}
                  </div>
                  <ul className={styles.legend}>
                    {(
                      ["available", "partial", "occupied", "rest"] as const
                    ).map((state) => (
                      <li key={state}>
                        <i className={styles[state]} aria-hidden="true" />
                        {t(state)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <label>
                {t("time")}
                <ManagedSelect
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                >
                  <option value="">—</option>
                  {days
                    .find((d) => d.date === date)
                    ?.slots.map((slot) => (
                      <option key={slot}>{slot}</option>
                    ))}
                </ManagedSelect>
              </label>
              {!days.some((d) => d.slots.length) && <p>{t("noSlots")}</p>}
            </>
          ) : (
            <div className="form-grid date-time-row">
              <label>
                {t("transportationDate")}
                <input
                  type="date"
                  min={tbilisiDay()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTime("");
                  }}
                />
              </label>
              <label>
                {t("time")}
                <input
                  type="time"
                  min={
                    date === tbilisiDay()
                      ? new Intl.DateTimeFormat("en-GB", {
                          timeZone: "Asia/Tbilisi",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        }).format(new Date())
                      : undefined
                  }
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>
          )}
          <Link className="ghost" href="/contact">
            {t("contactDispatcher")}
          </Link>
          {actions(5, !date || !time)}
        </>
      )}
      {step === 5 && (
        <form
          className="booking-details-form"
          onSubmit={(e) => {
            e.preventDefault();
            void review();
          }}
        >
          <fieldset className="booking-section">
            <legend>{t("bookingContactSection")}</legend>
            <div className="form-grid">
              {field("firstName", "text", false, 80)}
              {field("lastName", "text", false, 80)}
              {field("customerPhone", "tel", false, 30)}
              {field("customerEmail", "email", true, 254)}
            </div>
          </fieldset>
          <fieldset className="booking-section">
            <legend>{t("bookingIdentitySection")}</legend>
            <div className="form-grid">
              {field("personalId", "text", false, 11)}
              <label>
                {t("IDENTITY_FRONT")}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!identity}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && file.size > 5 * 1024 * 1024) {
                      setError("INVALID_IMAGE_SIZE");
                      e.target.value = "";
                      return;
                    }
                    setIdentity(file || null);
                    setPreview(file ? URL.createObjectURL(file) : "");
                  }}
                />
              </label>
              {preview && (
                <Image
                  src={preview}
                  unoptimized
                  alt={t("preview")}
                  width={160}
                  height={110}
                  style={{ objectFit: "contain" }}
                />
              )}
            </div>
            <p className="note">{t("identityPurpose")}</p>
            {catalog?.privacy ? (
              <p className="note">
                {catalog.privacy.notice} · {catalog.privacy.retentionDays}{" "}
                {t("days")}
              </p>
            ) : (
              <p role="alert">{t("RETENTION_NOT_CONFIGURED")}</p>
            )}
          </fieldset>
          {service?.requiresVehicle && (
            <fieldset className="booking-section">
              <legend>{t("bookingVehicleSection")}</legend>
              <div className="form-grid">
                {field("manufacturer", "text", false, 80)}
                {field("model", "text", false, 80)}
                {field("productionYear", "number", true)}
              </div>
            </fieldset>
          )}
          <fieldset className="booking-section">
            <legend>{t("bookingServiceSection")}</legend>
            <div className="form-grid">
              {field("pickup")}
              {field(
                "destination",
                "text",
                !["TRANSPORT", "TOW", "DRIVER"].includes(service?.code || ""),
              )}
              {service?.requiresContainer &&
                field("containerNumber", "text", false, 40)}
              {service?.code === "FUEL" && (
                <>
                  <label>
                    {t("fuelType")}
                    <ManagedSelect
                      name="fuelType"
                      required
                      value={String(serviceDetails.fuelType || "")}
                      onChange={(e) =>
                        setServiceDetails({
                          ...serviceDetails,
                          fuelType: e.target.value,
                        })
                      }
                    >
                      <option value="">—</option>
                      {["PETROL", "DIESEL"].map((v) => (
                        <option value={v} key={v}>
                          {t(v)}
                        </option>
                      ))}
                    </ManagedSelect>
                  </label>
                  <label>
                    {t("fuelLitres")}
                    <input
                      name="fuelLitres"
                      type="number"
                      required
                      min={1}
                      max={200}
                      value={serviceDetails.fuelLitres || ""}
                      onChange={(e) =>
                        setServiceDetails({
                          ...serviceDetails,
                          fuelLitres: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                </>
              )}
              {service?.code === "SOS" && (
                <>
                  <label>
                    {t("assistanceType")}
                    <ManagedSelect
                      required
                      value={String(serviceDetails.assistanceType || "")}
                      onChange={(e) =>
                        setServiceDetails({
                          ...serviceDetails,
                          assistanceType: e.target.value,
                        })
                      }
                    >
                      <option value="">—</option>
                      {["BATTERY", "FLAT_TIRE", "OTHER"].map((v) => (
                        <option value={v} key={v}>
                          {t(v)}
                        </option>
                      ))}
                    </ManagedSelect>
                  </label>
                  <label>
                    {t("incidentDescription")}
                    <textarea
                      required
                      minLength={5}
                      maxLength={1000}
                      value={serviceDetails.incidentDescription || ""}
                      onChange={(e) =>
                        setServiceDetails({
                          ...serviceDetails,
                          incidentDescription: e.target.value,
                        })
                      }
                    />
                  </label>
                </>
              )}
              {service && ["TOW", "DRIVER"].includes(service.code) && (
                <label>
                  {t(
                    service.code === "TOW"
                      ? "recoveryNote"
                      : "driverInstructions",
                  )}
                  <textarea
                    maxLength={1000}
                    value={
                      serviceDetails[
                        service.code === "TOW"
                          ? "recoveryNote"
                          : "driverInstructions"
                      ] || ""
                    }
                    onChange={(e) =>
                      setServiceDetails({
                        [service.code === "TOW"
                          ? "recoveryNote"
                          : "driverInstructions"]: e.target.value,
                      })
                    }
                  />
                </label>
              )}
            </div>
          </fieldset>
          <fieldset className="booking-section">
            <legend>{t("bookingExtraSection")}</legend>
            <div className="form-grid">
              {management && (
                <label className="full">
                  {t("internalNotes")}
                  <textarea
                    name="internalNotes"
                    aria-label={t("internalNotes")}
                    maxLength={4000}
                    value={details.internalNotes}
                    onChange={(e) =>
                      setDetails({ ...details, internalNotes: e.target.value })
                    }
                  />
                </label>
              )}
              <label className="full">
                {t("customerNote")}
                <textarea
                  name="customerNote"
                  aria-label={t("customerNote")}
                  maxLength={2000}
                  value={details.customerNote}
                  onChange={(e) =>
                    setDetails({ ...details, customerNote: e.target.value })
                  }
                />
              </label>
              <label>
                {t("photos")}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const files = [...(e.target.files || [])];
                    if (
                      files.length > 4 ||
                      files.some((f) => f.size > 5 * 1024 * 1024)
                    ) {
                      setError("imageError");
                      e.target.value = "";
                      return;
                    }
                    setPhotos(files);
                  }}
                />
              </label>
            </div>
          </fieldset>
          <label className="checkline consent">
            <input
              type="checkbox"
              checked={privacy}
              required
              onChange={(e) => setPrivacy(e.target.checked)}
            />
            {t("privacyAccepted")}
          </label>
          <div className="modal-actions">
            <button type="button" className="ghost" onClick={() => move(4)}>
              {t("back")}
            </button>
            <button
              className="primary"
              disabled={loading || !identity || !catalog?.privacy}
            >
              {t("summary")}
            </button>
          </div>
        </form>
      )}
      {step === 6 && (
        <div className="suite-record booking-summary">
          <h3>{t("summary")}</h3>
          <p>
            {service && name(service)} · {category && name(category)} ·{" "}
            {t(body)}
          </p>
          <p>{driver?.publicDisplayName || t("automaticAssignment")}</p>
          <p>
            {details.firstName} {details.lastName} · {details.customerPhone}
          </p>
          <p>
            {details.manufacturer} {details.model} {details.productionYear}
          </p>
          <p>
            {details.pickup} → {details.destination}
          </p>
          {located && location && (
            <p>
              {t("locationId")}: {name(location)} ·{" "}
              {t(zone === "CITY" ? "fuelInCity" : "fuelOutsideCity")}
            </p>
          )}
          <p>
            {date} {time} · Asia/Tbilisi · {service?.durationMinutes}{" "}
            {t("minutes")}
          </p>
          <p>
            <strong>
              {quote?.amount
                ? `${quote.amount} ${quote.currency}`
                : t("priceAssistance")}
            </strong>
          </p>
          {Object.entries(serviceDetails).map(([key, value]) => (
            <p key={key}>
              {t(key)}:{" "}
              {["fuelType", "assistanceType"].includes(key)
                ? t(String(value))
                : value}
            </p>
          ))}
          <p>{t("pendingPolicy")}</p>
          <div className="modal-actions">
            <button className="ghost" disabled={busy} onClick={() => move(5)}>
              {t("back")}
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => void submit()}
            >
              {busy ? t("loading") : t("submit")}
            </button>
          </div>
        </div>
      )}
      {step === 7 && (
        <div role="status" className="suite-record">
          <h3>
            {t("reference")}: <strong>{reference}</strong>
          </h3>
          <p>{t("requestNotConfirmed")}</p>
          {customer && (
            <Link className="primary" href="/account/orders">
              {t("myOrders")}
            </Link>
          )}
          <Link
            className="ghost"
            href={management ? "/management/bookings" : "/"}
          >
            {t(management ? "bookings" : "home")}
          </Link>
        </div>
      )}
    </section>
  );
}
