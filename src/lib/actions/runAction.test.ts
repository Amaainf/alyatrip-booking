import { beforeEach, describe, expect, it, vi } from "vitest";
import { NuiteeApiError } from "@/lib/nuitee/client";

type Row = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  status: string;
  createdAt: Date;
  before?: unknown;
  after?: unknown;
  errorCode?: string;
  actorId?: string | null;
};

const state: {
  rows: Row[];
  executed: number;
  failCreate: boolean;
  role: "AGENT" | "SUPERVISOR" | "ADMIN" | null;
  env: "SANDBOX" | "PRODUCTION" | "UNKNOWN";
  dryRun: boolean;
} = {
  rows: [],
  executed: 0,
  failCreate: false,
  role: "SUPERVISOR",
  env: "SANDBOX",
  dryRun: true,
};

let tail = Promise.resolve();

vi.mock("@/lib/auth/guard", () => ({
  requirePermission: vi.fn(async (permission: string) => {
    if (!state.role) return { ok: false, httpStatus: 401, code: "UNAUTHENTICATED" };
    const allowed =
      state.role === "ADMIN" ||
      (state.role === "SUPERVISOR" &&
        permission !== "voucher.write" &&
        permission !== "users.manage" &&
        permission !== "loyalty.write" &&
        permission !== "supply.write" &&
        permission !== "match.write") ||
      (state.role === "AGENT" && permission === "office.read");
    if (!allowed) {
      return {
        ok: false,
        httpStatus: 403,
        code: "FORBIDDEN",
        user: { id: "agent-1", email: "agent@example.com", role: state.role },
      };
    }
    return {
      ok: true,
      user: { id: "user-1", email: "user@example.com", role: state.role },
    };
  }),
}));

vi.mock("@/lib/nuitee/environment", () => ({
  getNuiteeEnvironment: vi.fn(() => {
    if (state.env === "UNKNOWN") {
      return { name: "UNKNOWN", clientEnvironment: null, writesAllowed: false, reason: "unknown" };
    }
    return {
      name: state.env,
      clientEnvironment: state.env === "PRODUCTION" ? "production" : "sandbox",
      writesAllowed: true,
      reason: "ok",
    };
  }),
}));

vi.mock("@/lib/nuitee/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/nuitee/client")>("@/lib/nuitee/client");
  return { ...actual, isNuiteeDryRun: () => state.dryRun };
});

vi.mock("@/lib/booking/record", () => ({
  appendOpsEvent: vi.fn(async () => undefined),
}));

vi.mock("@/lib/prisma", () => {
  function matches(row: Row, where: { action?: string; targetType?: string; targetId?: string; status?: string; createdAt?: { gt?: Date } }) {
    if (where.action && row.action !== where.action) return false;
    if (where.targetType && row.targetType !== where.targetType) return false;
    if (where.targetId && row.targetId !== where.targetId) return false;
    if (where.status && row.status !== where.status) return false;
    if (where.createdAt?.gt && row.createdAt <= where.createdAt.gt) return false;
    return true;
  }

  const tx = {
    $executeRaw: () => {
      const prev = tail;
      let release = () => {};
      tail = new Promise<void>((resolve) => {
        release = resolve;
      });
      (tx as { release: () => void }).release = release;
      return prev;
    },
    release: () => {},
    auditLog: {
      findFirst: async ({ where }: { where: Parameters<typeof matches>[1] }) =>
        state.rows.find((row) => matches(row, where)) ?? null,
      create: async ({ data }: { data: Omit<Row, "id" | "createdAt"> & { createdAt?: Date } }) => {
        if (state.failCreate) throw new Error("audit insert failed");
        const row: Row = { id: `audit-${state.rows.length + 1}`, createdAt: new Date(), ...data };
        state.rows.push(row);
        return row;
      },
    },
  };

  return {
    prisma: {
      $transaction: async (fn: (client: typeof tx) => Promise<Row>) => {
        const local = {
          release: () => {},
          auditLog: tx.auditLog,
          $executeRaw: () => {
            const prev = tail;
            let release = () => {};
            tail = new Promise<void>((resolve) => {
              release = resolve;
            });
            local.release = release;
            return prev;
          },
        };
        try {
          return await fn(local);
        } finally {
          local.release();
        }
      },
      auditLog: {
        create: async ({ data }: { data: Omit<Row, "id" | "createdAt"> }) => {
          const row: Row = { id: `audit-${state.rows.length + 1}`, createdAt: new Date(), ...data };
          state.rows.push(row);
          return row;
        },
        update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
          const row = state.rows.find((item) => item.id === where.id);
          if (!row) throw new Error("missing");
          Object.assign(row, data);
          return row;
        },
      },
    },
  };
});

const base = {
  action: "stay.cancel",
  targetType: "STAY",
  targetId: "B1",
  permission: "booking.cancel" as const,
  input: {},
  parse: (input: unknown) => input,
  loadBefore: async () => ({ email: "ada@example.com", phone: "+213555000000", apiKey: "sand_secretvalue", nested: { password: "hidden" } }),
  execute: async () => {
    state.executed += 1;
    return { cancelled: true };
  },
};

describe("runAction", () => {
  beforeEach(() => {
    state.rows = [];
    state.executed = 0;
    state.failCreate = false;
    state.role = "SUPERVISOR";
    state.env = "SANDBOX";
    state.dryRun = true;
    tail = Promise.resolve();
  });

  it("refuses an agent cancellation without calling the action", async () => {
    state.role = "AGENT";
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction(base);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("FORBIDDEN");
    expect(state.executed).toBe(0);
    expect(state.rows.some((row) => row.status === "DENIED")).toBe(true);
  });

  it("runs one of two concurrent clicks", async () => {
    const { runAction } = await import("@/lib/actions/runAction");
    const [first, second] = await Promise.all([runAction(base), runAction(base)]);
    const oks = [first, second].filter((result) => result.ok);
    expect(oks).toHaveLength(1);
    expect(state.executed).toBe(1);
    expect([first, second].some((result) => !result.ok && result.error.code === "DUPLICATE")).toBe(true);
  });

  it("records a Nuitee failure without throwing", async () => {
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction({
      ...base,
      execute: async () => {
        throw new NuiteeApiError(404, { code: 4040, message: "Booking not found" }, null, "/bookings/B1");
      },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.httpStatus).toBe(404);
      expect(result.error.message).toContain("Booking not found");
    }
    expect(state.rows.some((row) => row.status === "FAILED")).toBe(true);
  });

  it("does not execute when the pending audit row cannot be written", async () => {
    state.failCreate = true;
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction(base);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUDIT_WRITE_FAILED");
    expect(state.executed).toBe(0);
  });

  it("refuses production without the target id", async () => {
    state.env = "PRODUCTION";
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction({ ...base, confirmText: "wrong" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("CONFIRM_REQUIRED");
    expect(state.executed).toBe(0);
  });

  it("stores no secrets in the before snapshot", async () => {
    const { runAction } = await import("@/lib/actions/runAction");
    await runAction(base);
    const pending = state.rows.find((row) => row.status === "DRY_RUN" || row.before);
    const serialized = JSON.stringify(pending?.before);
    expect(serialized).not.toContain("ada@example.com");
    expect(serialized).not.toContain("sand_secretvalue");
    expect(serialized).not.toContain("hidden");
    expect(serialized).not.toContain("+213555000000");
  });

  it("refuses an unknown environment", async () => {
    state.env = "UNKNOWN";
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction(base);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("ENVIRONMENT_UNKNOWN");
    expect(state.executed).toBe(0);
  });

  it("lets an admin create a voucher and refuses an agent", async () => {
    const { runAction } = await import("@/lib/actions/runAction");
    const voucher = { ...base, action: "voucher.create", targetType: "VOUCHER", permission: "voucher.write" as const };
    state.role = "ADMIN";
    const allowed = await runAction(voucher);
    expect(allowed.ok).toBe(true);
    state.role = "AGENT";
    state.rows = [];
    const refused = await runAction(voucher);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.error.code).toBe("FORBIDDEN");
  });

  it("returns 401 when the session is missing", async () => {
    state.role = null;
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction(base);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.httpStatus).toBe(401);
    expect(state.executed).toBe(0);
  });

  it("allows a new action after a pending row expires", async () => {
    state.rows.push({
      id: "old",
      action: "stay.cancel",
      targetType: "STAY",
      targetId: "B1",
      status: "PENDING",
      createdAt: new Date(Date.now() - 61_000),
    });
    const { runAction } = await import("@/lib/actions/runAction");
    const result = await runAction(base);
    expect(result.ok).toBe(true);
    expect(state.executed).toBe(1);
  });
});
