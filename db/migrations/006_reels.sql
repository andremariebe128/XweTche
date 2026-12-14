-- ============================================================================
-- 006 : Reels — courtes vidéos de logements publiées par les agents de l'agence
--       et regardées par les locataires dans un fil vertical (façon TikTok / Instagram).
-- ============================================================================

CREATE TYPE statut_reel AS ENUM ('publie', 'masque', 'retire');
CREATE SEQUENCE seq_reel_ref START 1000;

CREATE TABLE reels (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref            text NOT NULL UNIQUE DEFAULT ('RL-' || lpad(nextval('seq_reel_ref')::text, 4, '0')),
  auteur_id      uuid NOT NULL REFERENCES membres_agence(id),
  annonce_id     uuid REFERENCES annonces(id) ON DELETE SET NULL,   -- le logement présenté (facultatif)
  legende        text NOT NULL DEFAULT '' CHECK (char_length(legende) <= 300),
  mots_cles      text[] NOT NULL DEFAULT '{}' CHECK (cardinality(mots_cles) <= 8),
  ville_id       smallint REFERENCES villes(id),
  quartier_id    integer REFERENCES quartiers(id),
  type_bien      type_bien,
  video_cle      text NOT NULL,
  video_type     text NOT NULL CHECK (video_type IN ('video/mp4', 'video/webm', 'video/quicktime')),
  video_octets   bigint NOT NULL CHECK (video_octets > 0),
  affiche_cle    text,                                              -- image de couverture (première image)
  duree_s        smallint NOT NULL CHECK (duree_s BETWEEN 1 AND 180),
  largeur_px     integer,
  hauteur_px     integer,
  statut         statut_reel NOT NULL DEFAULT 'publie',
  motif_retrait  text,
  vues           integer NOT NULL DEFAULT 0,
  nb_likes       integer NOT NULL DEFAULT 0,
  nb_commentaires integer NOT NULL DEFAULT 0,
  nb_partages    integer NOT NULL DEFAULT 0,
  publie_le      timestamptz NOT NULL DEFAULT now(),
  cree_le        timestamptz NOT NULL DEFAULT now(),
  maj_le         timestamptz NOT NULL DEFAULT now(),
  CHECK (statut <> 'retire' OR motif_retrait IS NOT NULL)
);
CREATE INDEX idx_reels_fil     ON reels (publie_le DESC) WHERE statut = 'publie';
CREATE INDEX idx_reels_annonce ON reels (annonce_id) WHERE annonce_id IS NOT NULL;
CREATE INDEX idx_reels_auteur  ON reels (auteur_id, publie_le DESC);
CREATE INDEX idx_reels_ville   ON reels (ville_id) WHERE statut = 'publie';
CREATE TRIGGER trg_reels_maj BEFORE UPDATE ON reels
  FOR EACH ROW EXECUTE FUNCTION touch_maj_le();

-- « J'aime » : un par personne et par reel
CREATE TABLE reel_likes (
  reel_id        uuid NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
  utilisateur_id uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (reel_id, utilisateur_id)
);
CREATE INDEX idx_reel_likes_user ON reel_likes (utilisateur_id, cree_le DESC);

CREATE TABLE reel_commentaires (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id        uuid NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
  utilisateur_id uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  texte          text NOT NULL CHECK (char_length(btrim(texte)) BETWEEN 1 AND 300),
  statut         text NOT NULL DEFAULT 'visible' CHECK (statut IN ('visible', 'masque')),
  cree_le        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_reel_commentaires ON reel_commentaires (reel_id, cree_le DESC);

-- Une vue compte une fois par visiteur et par jour (le fil ne se gonfle pas en rechargeant la page).
CREATE TABLE reel_vues (
  reel_id  uuid NOT NULL REFERENCES reels(id) ON DELETE CASCADE,
  visiteur text NOT NULL,
  jour     date NOT NULL DEFAULT current_date,
  PRIMARY KEY (reel_id, visiteur, jour)
);
CREATE INDEX idx_reel_vues_jour ON reel_vues (jour);

-- Compteurs tenus à jour par la base : ils ne peuvent pas dériver.
CREATE FUNCTION reel_maj_likes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN UPDATE reels SET nb_likes = nb_likes + 1 WHERE id = NEW.reel_id;
  ELSE UPDATE reels SET nb_likes = GREATEST(nb_likes - 1, 0) WHERE id = OLD.reel_id; END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER trg_reel_likes AFTER INSERT OR DELETE ON reel_likes FOR EACH ROW EXECUTE FUNCTION reel_maj_likes();

CREATE FUNCTION reel_maj_commentaires() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE cible uuid := COALESCE(NEW.reel_id, OLD.reel_id);
BEGIN
  UPDATE reels SET nb_commentaires = (SELECT count(*) FROM reel_commentaires WHERE reel_id = cible AND statut = 'visible') WHERE id = cible;
  RETURN NULL;
END $$;
CREATE TRIGGER trg_reel_commentaires AFTER INSERT OR UPDATE OF statut OR DELETE ON reel_commentaires
  FOR EACH ROW EXECUTE FUNCTION reel_maj_commentaires();

-- Les signalements peuvent maintenant viser un reel.
ALTER TABLE signalements ADD COLUMN reel_id uuid REFERENCES reels(id) ON DELETE SET NULL;
CREATE INDEX idx_signalements_reel ON signalements (reel_id) WHERE reel_id IS NOT NULL;

-- Fil public : reels publiés + auteur + logement présenté (seulement s'il est visible) + score de tendance.
-- Score : l'engagement pèse, mais s'érode avec le temps pour que les nouveautés remontent.
CREATE VIEW v_reels_publics AS
SELECT
  r.id, r.ref, r.legende, r.mots_cles, r.duree_s, r.largeur_px, r.hauteur_px, r.publie_le,
  r.vues, r.nb_likes, r.nb_commentaires, r.nb_partages, r.affiche_cle IS NOT NULL AS a_affiche,
  m.nom AS auteur_nom,
  vp.ref AS annonce_ref, vp.slug AS annonce_slug, vp.type AS annonce_type, vp.quartier AS annonce_quartier,
  vp.ville AS annonce_ville, vp.loyer AS annonce_loyer, vp.statut_public AS annonce_statut,
  COALESCE(vp.ville_slug, v.slug) AS ville_slug, COALESCE(vp.type, r.type_bien) AS type_bien,
  COALESCE(vp.ville, v.nom) AS ville, COALESCE(vp.quartier, q.nom) AS quartier,
  (r.nb_likes * 3 + r.nb_commentaires * 4 + r.nb_partages * 5 + r.vues * 0.2 + 2)
    / power(extract(epoch FROM (now() - r.publie_le)) / 3600 + 2, 1.4) AS score
FROM reels r
JOIN membres_agence m ON m.id = r.auteur_id
LEFT JOIN v_annonces_publiques vp ON vp.id = r.annonce_id
LEFT JOIN villes v ON v.id = r.ville_id
LEFT JOIN quartiers q ON q.id = r.quartier_id
WHERE r.statut = 'publie';

-- Réglages modifiables depuis le back-office (Paramètres)
INSERT INTO parametres (cle, valeur, note) VALUES
  ('reels_actifs',        'true',  'Affiche le fil Reels aux locataires'),
  ('reel_duree_max_s',    '90',    'Durée maximale d''un reel, en secondes'),
  ('reel_taille_max_mo',  '80',    'Poids maximal d''une vidéo, en Mo')
ON CONFLICT (cle) DO NOTHING;
