import { TableToolbar } from "../management/table-toolbar";
import { ExpandableRow } from "../management/expandable-row";
import { RowDetails, ExpandHeader, col } from "../management/row-details";
import { EditDialog } from "../management/edit-dialog";
import { QueryControls } from "../management/query-controls";
import { RecordCount, ViewActions } from "../management/table-tools";
import Link from "next/link";
import { listCustomers, customerDetails } from "@/server/business/customers";
import { translator, type Locale } from "@/lib/platform-i18n";
import { Panel, ApiForm, Pager, BookingTable } from "../platform/server-ui";
import { Exports } from "./exports";
import { Documents } from "./documents";
export async function Customers({
  language,
  id,
  params,
}: {
  language: Locale;
  id?: string;
  params: Record<string, string | undefined>;
}) {
  const t = translator(language);
  if (id) {
    const row = await customerDetails(id, params);
    return (
      <>
        <Panel title={`${row.firstName} ${row.lastName}`}>
          <p>•••••••{row.personalIdLast4}</p>
          <ApiForm
            endpoint={`/api/management/customers/${id}`}
            method="PATCH"
            confirmation
            language={language}
            hidden={{ version: row.version, confirmed: true }}
            fields={[
              { name: "firstName", value: row.firstName },
              { name: "lastName", value: row.lastName },
              { name: "phone", value: row.phone },
              {
                name: "email",
                type: "email",
                value: row.email || "",
                optional: true,
              },
              {
                name: "archived",
                type: "checkbox",
                optional: true,
                value: !!row.archivedAt,
              },
            ]}
          />
        </Panel>
        <Panel title={t("documents")}>
          <Documents
            scope="CUSTOMER"
            targetId={id}
            language={language}
            canUpload={false}
            canReview
          />
        </Panel>
        <Panel title={t("bookings")}>
          <BookingTable
            items={row.bookings}
            language={language}
            area="management"
            owner
          />
          <Pager
            params={params}
            language={language}
            page={Number(params.page) || 1}
            total={row._count.bookings}
            pages={Math.max(1, Math.ceil(row._count.bookings / 50))}
          />
        </Panel>
      </>
    );
  }
  const rows = await listCustomers(params);
  return (
    <Panel title={t("customers")} headingHidden>
      <RecordCount total={rows.total} language={language} />
      <TableToolbar>
        <QueryControls
          base="/management/customers"
          language={language}
          params={params}
        />
        <EditDialog title={t("addCustomer")} language={language} create>
          <ApiForm
            endpoint="/api/management/customers"
            language={language}
            confirmation
            hidden={{ confirmed: true }}
            fields={[
              { name: "firstName" },
              { name: "lastName" },
              { name: "phone", type: "tel" },
              { name: "email", type: "email", optional: true },
              { name: "personalId" },
            ]}
          />
        </EditDialog>
        <Exports language={language} dataset="customers" params={params} />
      </TableToolbar>
      <div className="platform-table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("customerName")}</th>
              <th className={col("md")}>
                {t("phone")} / {t("email")}
              </th>
              <th className={col("lg")}>{t("personalId")}</th>
              <th className={col("sm", "numeric")}>{t("bookings")}</th>
              <th>{t("actions")}</th>
              <ExpandHeader label={t("details")} level="lg" />
            </tr>
          </thead>
          <tbody>
            {rows.items.map((row) => (
              <ExpandableRow
                key={row.id}
                colSpan={6}
                level="lg"
                label={t("details")}
                details={
                  <RowDetails
                    items={[
                      { label: t("phone"), value: row.phone, level: "md" },
                      {
                        label: t("email"),
                        value: row.email || "—",
                        level: "md",
                      },
                      {
                        label: t("personalId"),
                        value: "•••••••" + row.personalIdLast4,
                        level: "lg",
                      },
                      {
                        label: t("bookings"),
                        value: row._count.bookings,
                        level: "sm",
                      },
                    ]}
                  />
                }
              >
                <td>
                  <Link href={`/management/customers/${row.id}`}>
                    {row.firstName} {row.lastName}
                  </Link>
                </td>
                <td className={col("md")}>
                  {row.phone}
                  {row.email && <small>{row.email}</small>}
                </td>
                <td className={col("lg")}>•••••••{row.personalIdLast4}</td>
                <td className={col("sm", "numeric")}>{row._count.bookings}</td>
                <td>
                  <ViewActions
                    href={"/management/customers/" + row.id}
                    language={language}
                    edit
                  />
                </td>
              </ExpandableRow>
            ))}
          </tbody>
        </table>
      </div>
      <Pager
        total={rows.total}
        language={language}
        page={rows.page}
        pages={rows.pages}
        params={params}
      />
    </Panel>
  );
}
