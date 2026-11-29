-- ============================================================================
-- 005 : tous les messages partent par WhatsApp (plus aucun SMS)
-- ============================================================================

-- Modèles : un seul canal d'envoi. Le modèle e-mail d'invitation n'est plus utilisé.
UPDATE modeles_message SET canal = 'whatsapp' WHERE canal <> 'whatsapp';
DELETE FROM modeles_message
 WHERE id = 'invitation-email'
   AND NOT EXISTS (SELECT 1 FROM notifications WHERE modele_id = 'invitation-email');

-- Alertes de recherche et liste d'attente : WhatsApp par défaut et uniquement.
ALTER TABLE alertes_recherche ALTER COLUMN canal SET DEFAULT 'whatsapp';
ALTER TABLE alertes_recherche DROP CONSTRAINT IF EXISTS alertes_recherche_canal_check;
ALTER TABLE alertes_recherche ADD CONSTRAINT alertes_recherche_canal_check CHECK (canal = 'whatsapp');
UPDATE alertes_recherche SET canal = 'whatsapp' WHERE canal <> 'whatsapp';

ALTER TABLE liste_attente ALTER COLUMN canal SET DEFAULT 'whatsapp';
UPDATE liste_attente SET canal = 'whatsapp' WHERE canal <> 'whatsapp';

-- Invitations du back-office : envoyées par WhatsApp.
ALTER TABLE invitations_membre ALTER COLUMN canaux SET DEFAULT '{whatsapp}';
UPDATE invitations_membre
   SET canaux = ARRAY['whatsapp']::canal_message[]
 WHERE canaux <> ARRAY['whatsapp']::canal_message[];

-- Notifications encore en file : elles partent par WhatsApp.
UPDATE notifications SET canal = 'whatsapp' WHERE canal <> 'whatsapp' AND envoye_le IS NULL;

-- Contenus éditoriaux (FAQ) qui mentionnaient les SMS.
UPDATE contenus_editoriaux
   SET texte = replace(texte, 'par SMS', 'par WhatsApp')
 WHERE texte LIKE '%par SMS%';
UPDATE contenus_editoriaux
   SET texte = 'Nos messages viennent uniquement de notre compte WhatsApp vérifié « XweTche ». Chaque annonce porte une référence du type XT-0412.'
 WHERE slug = 'securite-2'
   AND texte LIKE '%SMS%';
