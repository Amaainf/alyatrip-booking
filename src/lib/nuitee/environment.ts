export type NuiteeEnvironmentName = "SANDBOX" | "PRODUCTION" | "UNKNOWN";

export interface NuiteeEnvironment {
  name: NuiteeEnvironmentName;
  /** Passed to the Nuitee client. Null when writes must be refused. */
  clientEnvironment: "sandbox" | "production" | null;
  writesAllowed: boolean;
  reason: string;
}

/**
 * Server-only. The key prefix is not checked: this repository never
 * verifies sand_ or prod_. Prefer LITEAPI_ENV=sandbox|production.
 * Missing LITEAPI_ENV with LITEAPI_API_KEY set defaults to sandbox
 * (Hostinger deploy often omits LITEAPI_ENV). Never defaults to production.
 */
export function getNuiteeEnvironment(): NuiteeEnvironment {
  if (typeof window !== "undefined") {
    throw new Error("getNuiteeEnvironment is server-only");
  }

  let declared = process.env.LITEAPI_ENV?.trim().toLowerCase() ?? "";
  // shortcut: empty env + sandbox key only → sandbox, until Hostinger env is complete
  if (!declared && process.env.LITEAPI_API_KEY) {
    declared = "sandbox";
  }
  if (declared !== "sandbox" && declared !== "production") {
    return {
      name: "UNKNOWN",
      clientEnvironment: null,
      writesAllowed: false,
      reason:
        "LITEAPI_ENV must be sandbox or production. Missing or any other value blocks writes. There is no production fallback.",
    };
  }

  if (declared === "sandbox") {
    if (!process.env.LITEAPI_API_KEY) {
      return {
        name: "UNKNOWN",
        clientEnvironment: null,
        writesAllowed: false,
        reason: "LITEAPI_ENV=sandbox but LITEAPI_API_KEY is empty.",
      };
    }
    return {
      name: "SANDBOX",
      clientEnvironment: "sandbox",
      writesAllowed: true,
      reason:
        "Sandbox. Hotel book.liteapi.travel/v3.0, flights api.liteapi.travel/v3.0 and vouchers da.liteapi.travel use LITEAPI_API_KEY.",
    };
  }

  if (!process.env.LITEAPI_PROD_API_KEY) {
    return {
      name: "UNKNOWN",
      clientEnvironment: null,
      writesAllowed: false,
      reason: "LITEAPI_ENV=production but LITEAPI_PROD_API_KEY is empty. Sandbox is not used as a fallback.",
    };
  }

  return {
    name: "PRODUCTION",
    clientEnvironment: "production",
    writesAllowed: true,
    reason:
      "Production. Writes from the back-office pass environment production and use LITEAPI_PROD_API_KEY.",
  };
}
