import { TableToolbar } from "./table-toolbar";
import { employeeTable } from "@/server/platform/employees";
import { permissions } from "@/schemas/platform";
import { translator, type Locale } from "@/lib/platform-i18n";
import { Panel, ApiForm, fields, Pager, date } from "../platform/server-ui";
import { AccountForm } from "../business/accounts";
import { Documents } from "../business/documents";
import { EditDialog } from "./edit-dialog";
import { QueryControls } from "./query-controls";
import { RecordCount, type Params } from "./table-tools";
export async function EmployeeManagement({
  language,
  params,
}: {
  language: Locale;
  params: Params;
}) {
  const data = await employeeTable(params),
    t = translator(language);
  return (
    <Panel title={t("employees")}>
      <RecordCount total={data.total} language={language} />
      <TableToolbar>
        <QueryControls
          sorts={["name"]}
          base="/management/users"
          params={params}
          language={language}
          selects={[
            {
              name: "isActive",
              label: "accountStatus",
              options: [
                { value: "true", label: t("active") },
                { value: "false", label: t("inactive") },
              ],
            },
          ]}
        />
        <EditDialog title={t("addEmployee")} create language={language}>
          <AccountForm language={language} role="DISPATCHER" />
        </EditDialog>
      </TableToolbar>
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              {[
                "profile",
                "email",
                "phone",
                "accountStatus",
                "permissions",
                "createdAt",
                "actions",
              ].map((k) => (
                <th key={k}>{t(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((e) => (
              <tr key={e.id}>
                <td>
                  {e.firstName} {e.lastName}
                  <small>
                    {e.dispatcherProfile?.personalIdLast4
                      ? "•••••••" + e.dispatcherProfile.personalIdLast4
                      : "—"}
                  </small>
                </td>
                <td>{e.email}</td>
                <td>{e.phone}</td>
                <td>
                  <span className="tag">
                    {t(e.isActive ? "active" : "inactive")}
                  </span>
                </td>
                <td>
                  {e.permissions
                    .filter((p) => p !== "DRIVER_WRITE")
                    .map((p) => (
                      <small key={p}>{t(p)}</small>
                    ))}
                </td>
                <td>{date(e.createdAt, language)}</td>
                <td>
                  <EditDialog title={t("edit")} language={language}>
                    <ApiForm
                      endpoint={"/api/management/employees/" + e.id}
                      method="PATCH"
                      language={language}
                      confirmation
                      hidden={{ confirmed: true }}
                      fields={[
                        ...fields(
                          ["firstName", "lastName", "email", "phone"],
                          e,
                        ),
                        {
                          name: "isActive",
                          type: "checkbox",
                          optional: true,
                          value: e.isActive,
                        },
                        {
                          name: "permissions",
                          type: "permissions",
                          value: e.permissions.filter(
                            (p) => p !== "DRIVER_WRITE",
                          ),
                          options: permissions.map((p) => ({
                            value: p,
                            label: t(p),
                          })),
                        },
                      ]}
                    />
                    <details>
                      <summary>{t("personalId")}</summary>
                      <ApiForm
                        endpoint={
                          "/api/management/employees/" + e.id + "/identity"
                        }
                        method="PATCH"
                        language={language}
                        confirmation
                        hidden={{ confirmed: true }}
                        fields={[{ name: "personalId" }]}
                      />
                      {e.dispatcherProfile && (
                        <Documents
                          scope="DISPATCHER"
                          targetId={e.dispatcherProfile.id}
                          language={language}
                          canReview
                        />
                      )}
                    </details>
                    <details>
                      <summary>{t("password")}</summary>
                      <ApiForm
                        endpoint={
                          "/api/management/employees/" + e.id + "/password"
                        }
                        language={language}
                        confirmation
                        hidden={{ confirmed: true }}
                        fields={fields(["password", "passwordConfirmation"])}
                      />
                    </details>
                  </EditDialog>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.items.length && <p className="empty">{t("empty")}</p>}
      <Pager
        total={data.total}
        language={language}
        params={params}
        page={data.page}
        pages={data.pages}
      />
    </Panel>
  );
}
