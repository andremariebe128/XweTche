import { config } from "./config.js";

// Canaux historiques conservés dans la base (canal_message) ; l'envoi se fait
// désormais uniquement par WhatsApp.
export type Canal = "sms" | "whatsapp" | "email" | "push";

// Un seul point d'envoi pour tous les messages (notifications, invitations).
//  - « console » : écrit le message dans les journaux (développement)
//  - « http »    : POST JSON {to, from, text, channel} avec Bearer WHATSAPP_API_KEY.
//                  À adapter au format exact de l'API WhatsApp retenue (Cloud API,
//                  BSP…). Le canal est toujours « whatsapp ».
export async function envoyer(p: { tel?: string | null; texte: string }) {
  if (!p.tel) throw new Error("Aucun numéro de destinataire");
  if (config.whatsappProvider === "console") {
    console.log(`[WhatsApp] → ${p.tel} : ${p.texte}`);
    return;
  }
  if (!config.whatsappApiUrl) throw new Error("WHATSAPP_API_URL manquant");
  const rep = await fetch(config.whatsappApiUrl, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${config.whatsappApiKey}` },
    body: JSON.stringify({
      to: `229${p.tel.replace(/^0/, "")}`,
      from: config.whatsappSender,
      text: p.texte,
      channel: "whatsapp",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!rep.ok) throw new Error(`Fournisseur WhatsApp : HTTP ${rep.status}`);
}
