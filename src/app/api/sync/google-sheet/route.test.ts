import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashToken } from "@/lib/sync/googleSheet";

vi.mock("server-only", () => ({}));

// A pretend Supabase that keeps the one connection in memory.
type Conn = Record<string, unknown>;
const state: { conn: Conn | null; rpc: { fn: string; args: Record<string, unknown> }[]; updates: Conn[] } = {
  conn: null,
  rpc: [],
  updates: [],
};

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: (_col: string, value: string) => ({
          maybeSingle: async () => ({ data: state.conn && state.conn.token_hash === value ? state.conn : null }),
        }),
      }),
      update: (values: Conn) => ({
        eq: async () => {
          state.updates.push(values);
          if (state.conn) Object.assign(state.conn, values);
          return { error: null };
        },
      }),
    }),
    rpc: async (fn: string, args: Record<string, unknown>) => {
      state.rpc.push({ fn, args });
      return { data: (args.p_orders as unknown[]).length, error: null };
    },
  }),
}));

const { POST } = await import("./route");

const TOKEN = "fl_test_code_1234";
const n8nOutput = JSON.parse(
  readFileSync(join(__dirname, "../../../../../test/fixtures/n8n-google-sheets-node-output.json"), "utf8"),
);

function call(body: unknown, token: string | null = TOKEN) {
  return POST(
    new Request("http://localhost/api/sync/google-sheet", {
      method: "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/sync/google-sheet", () => {
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY; // use keyword rules, no network
    state.conn = { id: "conn-1", user_id: "user-1", token_hash: hashToken(TOKEN), headers: null, column_mapping: null };
    state.rpc = [];
    state.updates = [];
  });

  it("refuses a missing or wrong connection code", async () => {
    expect((await call({ rows: [] }, null)).status).toBe(401);
    expect((await call({ rows: [] }, "fl_wrong")).status).toBe(401);
    expect(state.rpc).toEqual([]);
  });

  it("syncs the messy sheet from n8n and remembers the column mapping", async () => {
    const res = await call({ sheetName: "Orders (messy)", rows: n8nOutput["Orders (messy)"] });
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ ok: true, imported: 15, flagged: 5, columnsRematched: true });

    expect(state.rpc[0].fn).toBe("replace_sheet_orders");
    expect(state.rpc[0].args.p_connection_id).toBe("conn-1");
    const saved = state.updates.at(-1)!;
    expect(saved).toMatchObject({ last_status: "ok", sheet_name: "Orders (messy)", mapping_source: "rules" });
    expect(saved.headers).toEqual(["date", "name", "insta", "what", "amt", "paid", "sent?"]);

    // Second sync with the same headers reuses the saved (possibly seller-edited) mapping.
    state.conn!.mapping_source = "seller";
    const again = await (await call({ sheetName: "Orders (messy)", rows: n8nOutput["Orders (messy)"] })).json();
    expect(again.columnsRematched).toBe(false);
    expect(state.updates.at(-1)).toMatchObject({ mapping_source: "seller" });
  });

  it("explains when the tab has no order table", async () => {
    const res = await call({ sheetName: "README", rows: [{ row_number: 2, "Just notes": "hello" }] });
    expect(res.status).toBe(422);
    expect(state.updates.at(-1)).toMatchObject({ last_status: "error" });
    expect(state.rpc).toEqual([]);
  });
});
