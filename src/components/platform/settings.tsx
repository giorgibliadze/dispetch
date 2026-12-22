import { getOwnSessions } from "@/server/platform/auth";
import { ApiForm, fields, Panel, date } from "./server-ui";
import { translator, type Locale } from "@/lib/platform-i18n";
export async function Settings({ language }: { language: Locale }) {
  const t = translator(language),
    sessions = await getOwnSessions();
  return (
    <>
      <Panel title={t("reset")}>
        <ApiForm
          endpoint="/api/auth/password"
          language={language}
          fields={fields([
            "currentPassword",
            "password",
            "passwordConfirmation",
          ])}
        />
      </Panel>
      <Panel title={t("sessions")}>
        <ul>
          {sessions.map((session) => (
            <li key={session.id}>
              {date(session.createdAt, language)} →{" "}
              {date(session.expiresAt, language)}
              {session.current ? " ✓" : ""}
            </li>
          ))}
        </ul>
        <ApiForm
          endpoint="/api/auth/sessions"
          language={language}
          label="revoke"
          confirmation
        />
      </Panel>
    </>
  );
}
