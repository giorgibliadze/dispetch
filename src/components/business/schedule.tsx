"use client";
import { useEffect, useState } from "react";
import { translator, type Locale } from "@/lib/platform-i18n";
import { ApiForm } from "../platform/api-form";
import { clock } from "@/server/business/time";
import { DATA_CHANGED, notifyDataChanged } from "@/lib/data-sync";
type Window = {
  weekday: number;
  startMinute: number;
  endMinute: number;
  enabled: boolean;
};
type Period = { id: string; startsAt: string; endsAt: string; reason: string };
export function Schedule({
  language,
  driverId,
}: {
  language: Locale;
  driverId?: string;
}) {
  const t = translator(language),
    base = driverId ? `/api/management/drivers/${driverId}` : "/api/driver",
    [windows, setWindows] = useState<Window[]>([]),
    [periods, setPeriods] = useState<Period[]>([]),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(base + "/schedule", { signal: controller.signal })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setWindows(data.windows);
        setPeriods(data.unavailable);
        setReady(true);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setMessage(e.message);
      });
    return () => controller.abort();
  }, [base]);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      fetch(base + "/schedule", { signal: controller.signal })
        .then(async (r) => {
          if (r.ok) setPeriods((await r.json()).unavailable);
        })
        .catch(() => {});
    };
    window.addEventListener(DATA_CHANGED, refresh);
    return () => {
      controller.abort();
      window.removeEventListener(DATA_CHANGED, refresh);
    };
  }, [base]);
  async function save(form: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const fields = new FormData(form),
      next = Array.from({ length: 7 }, (_, weekday) => {
        const start = String(fields.get(`start-${weekday}`))
            .split(":")
            .map(Number),
          end = String(fields.get(`end-${weekday}`))
            .split(":")
            .map(Number);
        return {
          weekday,
          enabled: fields.has(`enabled-${weekday}`),
          startMinute: start[0] * 60 + start[1],
          endMinute: end[0] * 60 + end[1] || 1440,
        };
      });
    try {
      const r = await fetch(base + "/schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ windows: next, confirmed: true }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setWindows(next);
      setMessage("saved");
      notifyDataChanged();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h3>{t("schedule")}</h3>
      {ready && (
        <form
          className="platform-form schedule-form"
          onSubmit={(e) => {
            e.preventDefault();
            void save(e.currentTarget);
          }}
        >
          {Array.from({ length: 7 }, (_, day) => {
            const w = windows.find((w) => w.weekday === day && w.enabled);
            const label = new Intl.DateTimeFormat(language, {
              weekday: "long",
              timeZone: "UTC",
            }).format(new Date(Date.UTC(2026, 10, 1 + day)));
            return (
              <fieldset key={day}>
                <legend>{label}</legend>
                <label className="checkline">
                  <input
                    type="checkbox"
                    name={`enabled-${day}`}
                    defaultChecked={!!w}
                    disabled={busy}
                  />
                  {t("available")}
                </label>
                <label>
                  {t("startsAt")}
                  <input
                    name={`start-${day}`}
                    type="time"
                    required
                    defaultValue={clock(w?.startMinute ?? 540)}
                    disabled={busy}
                  />
                </label>
                <label>
                  {t("endsAt")}
                  <input
                    name={`end-${day}`}
                    type="time"
                    required
                    defaultValue={clock(
                      w?.endMinute === 1440 ? 0 : (w?.endMinute ?? 1080),
                    )}
                    disabled={busy}
                  />
                </label>
              </fieldset>
            );
          })}
          <button className="primary" disabled={busy}>
            {t("save")}
          </button>
        </form>
      )}
      <p role="status">{message && t(message)}</p>
      <h3>{t("unavailablePeriods")}</h3>
      <UnavailableForm
        endpoint={base + "/unavailable"}
        language={language}
        onSaved={async () => {
          const r = await fetch(base + "/schedule");
          if (r.ok) setPeriods((await r.json()).unavailable);
        }}
      />
      {periods.map((p) => (
        <div key={p.id}>
          <p>
            {new Date(p.startsAt).toLocaleString(language, {
              timeZone: "Asia/Tbilisi",
            })}{" "}
            —{" "}
            {new Date(p.endsAt).toLocaleString(language, {
              timeZone: "Asia/Tbilisi",
            })}{" "}
            · {p.reason}
          </p>
          {
            <ApiForm
              language={language}
              endpoint={`${base}/unavailable/${p.id}`}
              method="DELETE"
              confirmation
              hidden={{ confirmed: true }}
              fields={[]}
              label="delete"
            />
          }
        </div>
      ))}
    </section>
  );
}
function UnavailableForm({
  endpoint,
  language,
  onSaved,
}: {
  endpoint: string;
  language: Locale;
  onSaved: () => void;
}) {
  const t = translator(language),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="platform-form unavailable-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget,
          data = new FormData(form);
        setBusy(true);
        try {
          const result = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              startsAt: String(data.get("startsAt")) + ":00+04:00",
              endsAt: String(data.get("endsAt")) + ":00+04:00",
              reason: data.get("reason"),
              confirmed: true,
            }),
          });
          const response = await result.json();
          if (!result.ok) throw new Error(response.error);
          setMessage("saved");
          form.reset();
          onSaved();
          notifyDataChanged();
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "error");
        } finally {
          setBusy(false);
        }
      }}
    >
      {["startsAt", "endsAt"].map((name) => (
        <label key={name}>
          {t(name)}
          <input
            name={name}
            type="datetime-local"
            step={60}
            required
            disabled={busy}
          />
        </label>
      ))}
      <label>
        {t("reason")}
        <input name="reason" maxLength={500} disabled={busy} />
      </label>
      <button className="primary" disabled={busy}>
        {t("save")}
      </button>
      <p role="status">{message && t(message)}</p>
    </form>
  );
}
