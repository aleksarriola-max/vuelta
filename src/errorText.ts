import type { Strings } from "./i18n";

/** What a person reads when the server says no. */
export const errorText = (e: unknown, t: Strings) =>
  (e as { data?: { code?: string } })?.data?.code === "TOO_BUSY" ? t.busy : t.offline;
