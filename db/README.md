# Base de données Xwé Tché (Neon / PostgreSQL)

## Mise en place sur Neon (5 minutes)
1. Créez un compte sur https://neon.com et un projet **xwe-tche** (Postgres 16 ou 17, région la plus proche : `eu-central-1` Francfort ou `eu-west-2` Londres).
2. Créez deux branches : `main` (production) et `dev` (développement ; branche enfant de `main`).
3. Bouton **Connect** : copiez la chaîne *pooled* dans `DATABASE_URL` et la chaîne *direct* dans `DATABASE_URL_UNPOOLED` (fichier `.env`, copie de `.env.example`).
4. Dans le terminal du projet :
   ```
   npm install
   npm run db:seed        # tables + vues + données de référence (villes, quartiers, FAQ, paramètres…)
   npm run db:demo        # OPTIONNEL, branche dev uniquement : 9 annonces de démonstration
   ```
   Les migrations sont rejouables : seules celles pas encore appliquées sont jouées (table `schema_migrations`).

## État actuel (projet Neon « xwetche »)
Le projet Neon `xwetche` (branche `main`, base `neondb`, région eu-central-1) a les 5 migrations appliquées et les données de référence chargées (3 villes, 14 quartiers, 11 paramètres, 21 contenus, 1 administrateur). Aucune annonce ni utilisateur : tout reste à créer via l'application. Rien n'a été modifié sur les autres projets Neon.

## Diagnostic : « je n'arrive pas à créer un compte / me connecter »
Lancez `npm run db:verifier` : il affiche la base réellement visée par `.env`, vérifie `SESSION_SECRET`, le schéma et les migrations, puis teste une inscription + connexion (annulées, rien n'est conservé). Dans la console de l'API (`npm run api:dev`), l'erreur réelle est maintenant affichée.

## Fichiers
| Fichier | Rôle |
|---|---|
| `migrations/001_schema.sql` | Tables, types, contraintes, index (chapitre 14 du cahier des charges, complété) |
| `migrations/002_vues_fonctions.sql` | Règles métier en base : étude 48 h avec pause, commission, crédit de visite gratuite, reçu automatique, vues publiques et KPI |
| `migrations/003_api.sql` | Compléments pour l'API (rôle actif, checklist, gestionnaire, contenus) |
| `migrations/004_mots_de_passe.sql` | Mots de passe du back-office, limitation des tentatives de connexion |
| `migrations/005_whatsapp.sql` | Tous les messages partent par WhatsApp (modèles, alertes, liste d'attente, invitations, FAQ) |
| `seed/001_reference.sql` | Données de référence (générées) |
| `seed/002_demo.sql` | Démo (générée, dev uniquement) |
| `seed/003_demo_mots_de_passe.sql` | Mots de passe des comptes de démo (`Demo1234`) |
| `generate-seed.mjs` | Régénère `seed/001_reference.sql` depuis `src/data` et `src/lib/parametres.ts` (`npm run db:generate-seed`) |
| `test-regles.sql` | Scénario de test des règles métier |

Pour changer le schéma : ajoutez `006_xxx.sql`, ne modifiez jamais une migration déjà appliquée.

## Créer ou réinitialiser un administrateur

```
npm run admin:creer -- "Nom Prénom" 0161000001 "mot de passe"
```

La commande crée le membre s'il n'existe pas, ou met à jour son mot de passe et son rôle (`admin`).
