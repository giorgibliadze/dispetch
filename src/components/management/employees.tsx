import { TableToolbar } from "./table-toolbar";
import { employeeTable } from "@/server/platform/employees";
import { permissions } from "@/schemas/platform";
import { translator, type Locale } from "@/lib/platform-i18n";
import { Panel, ApiForm, fields, Pager, date } from "../platform/server-ui";
import { AccountForm } from "../business/accounts";
import { Documents } from "../business/documents";
import { EditDialog } from "./edit-dialog";
import { ExpandableRow } from "./expandable-row";
import { RowDetails, ExpandHeader, col } from "./row-details";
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
    <Panel title={t("employees")} headingHidden>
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
              <th>{t("profile")}</th>
              <th className={col("md")}>
                {t("email")} / {t("phone")}
              </th>
              <th className={col("sm")}>{t("accountStatus")}</th>
              <th>{t("actions")}</th>
              <ExpandHeader label={t("details")} />
            </tr>
          </thead>
          <tbody>
            {data.items.map((e) => (
              <ExpandableRow
                key={e.id}
                colSpan={5}
                label={t("details")}
                details={
                  <RowDetails
                    items={[
                      { label: t("email"), value: e.email, level: "md" },
                      { label: t("phone"), value: e.phone, level: "md" },
                      {
                        label: t("accountStatus"),
                        value: t(e.isActive ? "active" : "inactive"),
                        level: "sm",
                      },
                      {
                        label: t("permissions"),
                        value:
                          e.permissions
                            .filter((p) => p !== "DRIVER_WRITE")
                            .map((p) => t(p))
                            .join(", ") || "—",
                      },
                      {
                        label: t("createdAt"),
                        value: date(e.createdAt, language),
                      },
                    ]}
                  />
                }
              >
                <td>
                  {e.firstName} {e.lastName}
                  <small>
                    {e.dispatcherProfile?.personalIdLast4
                      ? "•••••••" + e.dispatcherProfile.personalIdLast4
                      : "—"}
                  </small>
                </td>
                <td className={col("md")}>
                  {e.email}
                  <small>{e.phone}</small>
                </td>
                <td className={col("sm")}>
                  <span className="tag">
                    {t(e.isActive ? "active" : "inactive")}
                  </span>
                </td>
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
              </ExpandableRow>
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
