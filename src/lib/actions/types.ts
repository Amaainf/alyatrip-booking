import type { Permission } from "@/lib/actions/permissions";

export interface ActionError {
  httpStatus: number;
  code: string;
  message: string;
  requestId: string;
}

export interface ActionSuccess<T> {
  ok: true;
  data: T;
  auditLogId: string;
  status: "SUCCESS" | "DRY_RUN";
  requestId: string;
}

export interface ActionFailure {
  ok: false;
  auditLogId?: string;
  error: ActionError;
}

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

export interface ActionContext {
  dryRun: boolean;
  environment: "sandbox" | "production";
}

export interface RunActionInput<TInput, TResult> {
  action: string;
  targetType: string;
  targetId: string;
  permission: Permission;
  input: unknown;
  parse: (input: unknown) => TInput;
  loadBefore: () => Promise<unknown>;
  execute: (ctx: ActionContext, input: TInput) => Promise<TResult>;
  confirmText?: string;
  /** Passed to the file ops journal when the target is a booking. */
  opsReference?: string;
}
