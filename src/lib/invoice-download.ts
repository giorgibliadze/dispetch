/**
 * Downloads a booking's invoice PDF in the browser, keeping the server's file name
 * (invoice-<number>.pdf). Resolves to an error code, or null on success.
 */
export async function downloadInvoice(id: string): Promise<string | null> {
  try {
    const r = await fetch(`/api/management/bookings/${id}/invoice`);
    if (!r.ok)
      return (
        ((await r.json().catch(() => null)) as { error?: string } | null)
          ?.error ?? "error"
      );
    const name =
      /filename="([^"]+)"/.exec(
        r.headers.get("Content-Disposition") ?? "",
      )?.[1] ?? `invoice-${id}.pdf`;
    const url = URL.createObjectURL(await r.blob()),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return null;
  } catch {
    return "error";
  }
}
