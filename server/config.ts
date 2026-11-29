// Toute la configuration vient de variables d'environnement (voir .env.example).
const env = process.env;

export const config = {
  production: env.NODE_ENV === "production" || env.VERCEL_ENV === "production",
  databaseUrl: env.DATABASE_URL ?? "",
  secret: env.SESSION_SECRET ?? "",
  appUrl: (env.APP_URL ?? "").replace(/\/$/, ""),
  // Prestataire d'envoi des messages WhatsApp (notifications, invitations) : « console » ou « http ».
  whatsappProvider: (env.WHATSAPP_PROVIDER ?? "console") as "console" | "http",
  whatsappApiUrl: env.WHATSAPP_API_URL ?? "",
  whatsappApiKey: env.WHATSAPP_API_KEY ?? "",
  whatsappSender: env.WHATSAPP_SENDER ?? "XweTche",
  // « simule » : paiement fictif confirmé automatiquement. « webhook » : confirmation par le prestataire.
  paymentMode: (env.PAYMENT_MODE ?? "simule") as "simule" | "webhook",
  paymentWebhookSecret: env.PAYMENT_WEBHOOK_SECRET ?? "",
  cronSecret: env.CRON_SECRET ?? "",
  // Autorise les modes de démonstration (paiement simulé) même en production.
  autoriserDemo: env.ALLOW_DEMO === "1",
  blobConfigured: !!(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID),
};

export function verifierConfig() {
  const problemes: string[] = [];
  if (!config.databaseUrl) problemes.push("DATABASE_URL manquant");
  if (config.secret.length < 32) problemes.push("SESSION_SECRET manquant ou trop court (32 caractères minimum)");
  return problemes;
}

export const demoAutorisee = () => !config.production || config.autoriserDemo;
