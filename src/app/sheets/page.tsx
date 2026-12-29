import { headers } from "next/headers";
import { isDemoAccount } from "@/lib/demo/account";
import { FIELD_LABELS, ORDER_FIELDS, type MappingTarget } from "@/lib/import/types";
import { requireUser } from "@/lib/supabase/server";
import { deleteConnection, saveMapping } from "./actions";
import NewConnection from "./NewConnection";

export const metadata = { title: "Google Sheet · First Light" };

const TARGETS: MappingTarget[] = [...ORDER_FIELDS, "ignore"];

type Conn = {
  id: string;
  name: string;
  token_hint: string;
  sheet_name: string | null;
  column_mapping: { columnIndex: number; header: string; target: MappingTarget; reason?: string }[] | null;
  mapping_source: string | null;
  last_synced_at: string | null;
  last_status: string | null;
  last_message: string | null;
};

const SOURCE_LABEL: Record<string, string> = {
  ai: "suggested by AI",
  rules: "matched by header names",
  seller: "chosen by you",
};

export default async function SheetsPage() {
  const { supabase, user } = await requireUser();
  if (isDemoAccount(user)) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Google Sheet</h1>
        <p className="text-muted">
          The demo login is shared and always shows the sample shop, so you can&apos;t add your own data here. Log out and
          sign up to use your own.
        </p>
      </div>
    );
  }
  const { data, error } = await supabase
    .from("sheet_connections")
    .select("id, name, token_hint, sheet_name, column_mapping, mapping_source, last_synced_at, last_status, last_message")
    .order("created_at");
  const connections = (data ?? []) as Conn[];

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const appUrl = `${proto}://${host}`;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Google Sheet</h1>
        <p className="text-muted">
          Keep your Google Sheet of orders as it is. First Light copies it in every 30 minutes (through n8n), so new
          orders and changes show up here without uploading anything. Step-by-step setup: GOOGLE-SHEETS.md.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-700">
          Couldn&apos;t load sheet connections. Has the new database step been run? (See GOOGLE-SHEETS.md)
        </p>
      )}

      {connections.map((c) => (
        <section key={c.id} className="card space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">{c.name}</h2>
              <p className="text-sm text-muted">
                Code ending …{c.token_hint}
                {c.sheet_name ? ` · tab "${c.sheet_name}"` : ""}
              </p>
            </div>
            <form action={deleteConnection.bind(null, c.id)}>
              <button className="btn-secondary py-1 text-sm">Disconnect and remove its orders</button>
            </form>
          </div>

          <p className={`text-sm ${c.last_status === "error" ? "text-red-700" : ""}`}>
            {c.last_synced_at
              ? `Last sync ${new Date(c.last_synced_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}: ${c.last_message ?? ""}`
              : "Waiting for the first sync from n8n."}
          </p>

          {c.column_mapping && c.column_mapping.length > 0 && (
            <form action={saveMapping.bind(null, c.id)} className="space-y-3">
              <h3 className="font-medium">
                What each column means{" "}
                <span className="text-sm font-normal text-muted">
                  ({SOURCE_LABEL[c.mapping_source ?? ""] ?? "suggested"}; change anything that&apos;s wrong)
                </span>
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {c.column_mapping.map((m) => (
                  <label key={m.columnIndex} className="block text-sm">
                    <span className="font-medium">{m.header}</span>
                    <select name={`col-${m.columnIndex}`} defaultValue={m.target} className="input">
                      {TARGETS.map((t) => (
                        <option key={t} value={t}>
                          {FIELD_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <button className="btn-secondary">Save column choices</button>
            </form>
          )}
        </section>
      ))}

      <NewConnection syncUrl={`${appUrl}/api/sync/google-sheet`} />
    </div>
  );
}
