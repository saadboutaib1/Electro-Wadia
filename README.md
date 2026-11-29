# ELECTRO WADIA — Boutique en ligne

**Vente • Réparation • Installation** — Al Akouas, côté Habibi, Settat, Maroc.

Application e‑commerce bilingue (français / arabe RTL) pour un magasin d'informatique et d'électronique :
catalogue, panier, commande avec **paiement à la livraison**, **commande via WhatsApp**, demandes de devis
(réparation, installation, électricité) et **tableau de bord d'administration** complet.

> 📌 Suivi détaillé : [`PROJECT_PLAN.md`](PROJECT_PLAN.md) · Mise en production : [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) · Sécurité : [`docs/SECURITY.md`](docs/SECURITY.md)

## Development standards

Start with [AGENTS.md](AGENTS.md), the canonical repository policy for developers and coding agents. [CLAUDE.md](CLAUDE.md) imports it for Claude Code. Consult the [design system](docs/DESIGN_SYSTEM.md) for UI work and the [development guidelines](docs/DEVELOPMENT_GUIDELINES.md) for architecture, localization, security, and verification.

---

## Démarrage rapide (Windows, macOS, Linux)

Prérequis : **Node.js ≥ 20.19** (testé avec Node 24) et npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Sans configuration, l'application démarre en **mode démonstration** :

- données **fictives** stockées dans le navigateur ;
- aucune commande réelle n'est transmise ;
- l'administration est accessible sur `/admin` via le bouton **« Entrer en mode démo »** (désactivé automatiquement dès que Supabase est configuré).

Pour connecter la vraie base de données, voir [Connecter Supabase](docs/DEPLOYMENT.md#1-créer-et-configurer-supabase).

```bash
npm run build        # build de production (dist/) + sitemap, robots, métadonnées SEO, en-têtes de sécurité
npm run preview      # sert le build localement (http://localhost:4173)
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Vérification TypeScript + build + post-build SEO/sécurité (`scripts/postbuild.mjs`) |
| `npm run preview` | Prévisualiser le build de production |
| `npm run typecheck` | TypeScript strict |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier (+ tri des classes Tailwind) |
| `npm test` | Tests unitaires (Vitest) — règles de prix, WhatsApp, téléphone, catalogue, panier, backend démo |
| `npm run test:db` | Tests **PostgreSQL** (PGlite) : migrations, RLS, commande sécurisée, stock, rôles, limitation de débit |
| `npm run test:e2e` | Tests de bout en bout (Playwright, desktop + mobile) — première fois : `npx playwright install chromium` |
| `npm run check` | typecheck + lint + tests unitaires + tests base de données |
| `npm run db:seed:generate` | Régénère les fichiers SQL de contenu initial à partir de `src/config/*` |
| `npm run icons:generate` | Génère les logos WebP, les icônes PWA et l’image Open Graph à partir des PNG officiels |

## Stack technique

React 19 · Vite 7 · TypeScript (strict) · Tailwind CSS 4 · composants style shadcn/ui (Radix) · Lucide ·
React Router 7 · TanStack Query 5 · React Hook Form + Zod 4 · i18next · Supabase (PostgreSQL, Auth, Storage) ·
Recharts · Vitest · Playwright · ESLint · Prettier · hébergement Cloudflare Pages.

Versions majeures choisies pour leur stabilité et leur compatibilité mutuelle (voir `package.json`).

## Architecture

```
src/
  app/            Providers (Query, thème, RTL, toasts), routeur (pages chargées à la demande)
  pages/          Pages publiques (accueil, catalogue, produit, panier, commande, services, devis, contenus…)
  admin/          Tableau de bord (bundle séparé, chargé uniquement sur /admin)
  components/     UI (design system), layout (header, footer, tiroirs), produit, accueil, marque
  features/       Panier, favoris/comparateur, WhatsApp, thème, PWA
  data/           Contrat d'accès aux données + 2 implémentations :
                    demo/      données fictives (développement / aperçu)
                    supabase/  backend réel (RLS + RPC sécurisées)
  lib/            Logique métier pure et testée (prix, livraison, WhatsApp, téléphone, markdown sûr…)
  config/         Paramètres par défaut (infos officielles) et contenu initial
  i18n/           Traductions FR (référence) / AR — typées : une clé manquante casse la compilation
supabase/
  migrations/     Schéma, fonctions, RLS, stockage, contenu initial (versionnés)
  seed.sql        Données FICTIVES pour le développement local uniquement
scripts/          Post-build SEO, génération des seeds SQL et des icônes
tests/db/         Tests PostgreSQL (PGlite)
e2e/              Tests Playwright
```

Principes clés :

- **Aucun prix ne vient du navigateur** : `create_order` (PostgreSQL) recalcule prix, promotions, stock et frais de livraison ; idempotence et limitation de débit incluses.
- **Le stock** est déduit à la confirmation de la commande par l'équipe et restauré en cas d'annulation/retour — une seule fois (opérations transactionnelles et idempotentes).
- **WhatsApp** : liens `wa.me` gratuits, numéro actif et modèles de messages éditables dans l'admin ; une demande de commande « en attente » est enregistrée avant l'ouverture de WhatsApp, et le client doit lui-même appuyer sur « Envoyer ».
- **Contenu éditable** : quasiment tout (coordonnées, WhatsApp, couleurs, bannières, sections de l'accueil, pages, livraison, paiement, SEO) se modifie dans `/admin` sans toucher au code.
- **Sécurité** : RLS sur toutes les tables, coûts d'achat isolés, contenu éditable rendu sans HTML, CSP stricte, aucun secret dans le dépôt. Voir [`docs/SECURITY.md`](docs/SECURITY.md).

## Logos et icônes

Les PNG officiels sont conservés dans `public/branding/`. Les variantes WebP, icônes et image de partage sont générées par `npm run icons:generate` avec Chromium de Playwright (`npx playwright install chromium`). La variable `EW_BRANDING_BROWSER_CHANNEL=chrome` permet d’utiliser Chrome déjà installé.

Dans **Admin → Paramètres → Général**, une variante claire ou sombre remplace le logo commun sur le fond correspondant. Les fichiers officiels s’affichent en dernier recours. L’icône compacte et le favicon de l’onglet peuvent aussi être remplacés. Les badges d’installation PWA, l’icône Apple Touch et la page hors ligne statique utilisent les fichiers locaux du déploiement. L’image de partage garde son réglage SEO dédié.

## Informations à fournir par ELECTRO WADIA

Ces éléments ne sont **pas inventés** et restent vides ou en brouillon tant qu'ils ne sont pas fournis (tout se saisit dans `/admin`) :

- photos officielles des produits ;
- horaires d'ouverture, e‑mail, lien Google Maps, réseaux sociaux ;
- villes et **frais de livraison** (Admin → Paramètres → Livraison) ;
- validation des pages légales (CGV, confidentialité, retours/garantie, livraison) marquées « à compléter » ;
- catalogue réel (produits, prix, stock, marques).
