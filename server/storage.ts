import { get as lireBlob, head as enteteBlob, put } from "@vercel/blob";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { config } from "./config.js";

// Stockage objet. Sur Vercel : Vercel Blob (store PRIVÉ : aucune URL publique, tout passe par l'API).
// En local sans BLOB_READ_WRITE_TOKEN : dossier .stockage/ (développement uniquement).
const LOCAL = join(process.cwd(), ".stockage");
const TYPES: Record<string, string> = { webp: "image/webp", pdf: "application/pdf", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", jpg: "image/jpeg", png: "image/png" };
const typeDe = (cle: string) => TYPES[cle.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

// Poids d'un fichier déjà stocké (null s'il n'existe pas) : sert à vérifier ce que le navigateur annonce après un envoi direct.
export async function octets(cle: string): Promise<number | null> {
  try {
    if (config.blobConfigured) return (await enteteBlob(cle)).size;
    return (await stat(join(LOCAL, cle))).size;
  } catch {
    return null;
  }
}

export async function ecrire(cle: string, donnees: Buffer, typeMime: string) {
  if (config.blobConfigured) {
    await put(cle, donnees, { access: "private", contentType: typeMime, addRandomSuffix: false, allowOverwrite: false });
    return;
  }
  if (config.production) throw new Error("Stockage non configuré (BLOB_READ_WRITE_TOKEN)");
  const f = join(LOCAL, cle);
  await mkdir(dirname(f), { recursive: true });
  await writeFile(f, donnees);
}

export async function lire(cle: string): Promise<{ corps: ReadableStream | Buffer; typeMime: string; octets: number } | null> {
  if (config.blobConfigured) {
    const r = await lireBlob(cle, { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return { corps: r.stream as ReadableStream, typeMime: r.blob.contentType, octets: r.blob.size };
  }
  try {
    const buf = await readFile(join(LOCAL, cle));
    return { corps: buf, typeMime: typeDe(cle), octets: buf.length };
  } catch {
    return null;
  }
}
