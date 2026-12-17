const multiline = (value: string | undefined) =>
  (value ?? '').replace(/\\n/g, '\n').trim();

export const pushConfig = {
  apns: {
    keyId: process.env.APNS_KEY_ID ?? '',
    teamId: process.env.APNS_TEAM_ID ?? '',
    bundleId: process.env.APNS_BUNDLE_ID ?? '',
    privateKey: multiline(process.env.APNS_PRIVATE_KEY),
    production: process.env.APNS_PRODUCTION === 'true',
  },
  fcm: {
    projectId: process.env.FCM_PROJECT_ID ?? '',
    clientEmail: process.env.FCM_CLIENT_EMAIL ?? '',
    privateKey: multiline(process.env.FCM_PRIVATE_KEY),
  },
};
