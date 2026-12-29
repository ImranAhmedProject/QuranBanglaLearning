import type { MessageKey } from "@/lib/i18n/messages";

const codes: Record<string, MessageKey> = {
  "auth/invalid-credential": "errCredential", "auth/wrong-password": "errCredential", "auth/user-not-found": "errCredential",
  "auth/email-already-in-use": "errInUse", "auth/weak-password": "errWeak", "auth/too-many-requests": "errTooMany",
  "auth/requires-recent-login": "errRecent", "auth/invalid-action-code": "badLink", "auth/expired-action-code": "badLink",
};

export const authErrorKey = (error: unknown): MessageKey =>
  codes[(error as { code?: string })?.code ?? ""] ?? "genericAuthError";
