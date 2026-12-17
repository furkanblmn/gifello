export type PushPayload = {
  title: string;
  body: string;
  /** String-only values, used by the app to open the related screen. */
  data?: Record<string, string>;
  badge?: number;
};

export type PushSendResult = {
  /** Tokens rejected by the provider as unregistered/invalid. */
  invalidTokens: string[];
};
