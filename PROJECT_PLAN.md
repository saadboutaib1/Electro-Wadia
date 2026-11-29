# ELECTRO WADIA — Plan de projet & checklist

_Historical implementation and verification snapshot: 28 November 2026._

## Development governance

[AGENTS.md](AGENTS.md) defines the permanent development rules. See the [design system](docs/DESIGN_SYSTEM.md) and [development guidelines](docs/DEVELOPMENT_GUIDELINES.md) for implementation and verification. This plan records project history and pending work.

The `design` workspace includes the official branding integration. The language selector and theme-toggle improvements are separate pending tasks. The evidence below records the earlier verification run and does not establish current production readiness or current Lighthouse scores.

Légende : ✅ fait et vérifié · 🟡 fait, à valider par le propriétaire / avec le vrai backend · ⏳ phase ultérieure · 👤 action du propriétaire

## État actuel

Application **fonctionnelle de bout en bout en mode démonstration** (données fictives) et **prête à être connectée à Supabase**
(migrations écrites et testées sur un PostgreSQL embarqué). Pas encore connectée à un projet Supabase réel ni déployée (aucun identifiant fourni).

| Contrôle | Résultat |
| --- | --- |
| TypeScript strict (`npm run typecheck`) | ✅ 0 erreur |
| ESLint (`npm run lint`) | ✅ 0 erreur, 0 avertissement |
| Tests unitaires (`npm test`) | ✅ 31 / 31 |
| Tests base de données PostgreSQL (`npm run test:db`) | ✅ 54 vérifications (RLS, checkout, stock, rôles, débit) |
| Tests E2E Playwright desktop + mobile (`npm run test:e2e`) | ✅ 28 / 28 |
| Build de production (`npm run build`) | ✅ |
| Lighthouse desktop (accueil, produit) | ✅ Perf 99 · Accessibilité 100 · Bonnes pratiques 100 · SEO 100 |
| Lighthouse mobile (4G lente simulée, CPU ×4) | 🟡 Perf 77–80 · Accessibilité 98–100 · Bonnes pratiques 100 · SEO 100 (LCP ≈ 3,8 s) |
| JavaScript initial (gzip) | ~200 Ko (admin, graphiques, formulaires et données démo chargés à la demande) |

Mesures Lighthouse réalisées sur le build local (`vite preview`) en mode démo ; à refaire après déploiement réel.

## Phase 1 — Fondations ✅

- ✅ Projet Vite + React 19 + TypeScript strict, Git, ESLint, Prettier, alias `@/`
- ✅ Design system (tokens Tailwind 4, clair/sombre, typographies Inter + Cairo auto-hébergées, animations légères, `prefers-reduced-motion`)
- ✅ Composants UI (boutons sémantiques bleu/vert/orange/violet/rouge/marine, champs accessibles, dialogues, tiroirs, onglets, accordéon, tableaux, états vides/erreur/chargement, toasts)
- ✅ i18n FR (référence) / AR (RTL complet), clés typées, persistance de la langue, repli FR
- ✅ Thème clair/sombre persistant + préférence système + thème par défaut configurable

## Phase 2 — Boutique ✅

- ✅ Accueil configurable (barre d'annonce, hero, bannières, 12 sections ordonnables/masquables, meilleures ventes sur ventes réelles uniquement)
- ✅ Catalogue / catégories (sous-catégories incluses) / recherche / promotions / nouveautés, filtres (marque, prix, disponibilité, état, promo, caractéristiques), tri, pagination, filtres dans l'URL, tiroir mobile
- ✅ Recherche avec suggestions (produits, catégories, marques), FR/AR, insensible aux accents, debounce
- ✅ Fiche produit (galerie, zoom, miniatures, remise réelle, stock, état, garantie, specs, favoris, comparer, partager, produits similaires, barre d'action mobile, « Prix sur demande »)
- ✅ Panier (tiroir + page), quantités limitées au stock, revalidation des prix/stock, livraison gratuite progressive
- ✅ Commande invité : livraison à domicile / retrait, paiement à la livraison / en magasin, total final, référence unique
- ✅ WhatsApp : bouton flottant, commande produit, commande panier (demande « en attente » enregistrée avant ouverture), devis réparation/installation, modèles FR/AR
- ✅ Services réparation & installation, demande de devis (formulaire ou WhatsApp)
- ✅ Contact, à propos, FAQ (accordéon), livraison, confidentialité, CGV, retours/garantie, 404, hors ligne
- ✅ Favoris, comparateur (4 produits, surlignage des différences)
- ✅ Navigation mobile basse (Accueil, Boutique, Favoris, Services, Panier), aucun débordement horizontal (testé)

## Phase 3 — Backend ✅ / 🟡

- ✅ Contrat d'accès aux données + implémentations **démo** et **Supabase** interchangeables
- ✅ Migrations versionnées : schéma (22 tables, contraintes, index), fonctions, RLS, stockage, contenu initial généré
- ✅ Recherche/facettes côté serveur, commande sécurisée, idempotence, limitation de débit, stock transactionnel, audit automatique
- ✅ Seed de développement fictif séparé (`supabase/seed.sql`, `is_demo = true`)
- 🟡 Validation sur un vrai projet Supabase (Auth, Storage, PostgREST) — 👤 identifiants requis

## Phase 4 — Administration ✅

- ✅ Connexion, mot de passe oublié/réinitialisation, routes protégées, rôles Staff / Super Admin
- ✅ Vue d'ensemble (statistiques réelles, ventes 30 jours, commandes par statut, activité récente)
- ✅ Produits (création, édition, duplication, archivage, publication, actions groupées, images multiples, specs par catégorie, prix d'achat privé, marge, promos, stock + mouvements)
- ✅ Catégories (arborescence, ordre, visibilité, archivage, icône, modèle de specs), marques
- ✅ Commandes (filtres, détail, transitions, stock, notes internes, historique, appel/WhatsApp client, export CSV, source site/WhatsApp)
- ✅ Promotions (prix, %, dates, statut), bannières
- ✅ Prestations, demandes de devis (statuts, notes, contact)
- ✅ Médiathèque (WebP optimisé, dossiers, aperçu, copie d'URL, suppression protégée si utilisée)
- ✅ Paramètres : général, téléphones, WhatsApp (numéros actifs, options, modèles + aperçu + test), apparence (couleurs validées WCAG, thème), commerce, zones de livraison, paiement, réseaux sociaux, SEO
- ✅ Pages de contenu FR/AR avec statut « validée par le propriétaire »
- ✅ Utilisateurs & rôles, journal d'activité

## Phase 5 — Fonctions premium

- ✅ Favoris, comparateur, mode sombre
- ✅ PWA : manifeste, icônes, service worker léger, page hors ligne, notification de mise à jour, aucune donnée privée en cache
- ✅ Statistiques du tableau de bord
- ⏳ **Suivi de réparation public** : jeton de suivi aléatoire non devinable déjà généré pour chaque demande ; page publique à construire
- ⏳ Comptes clients, factures PDF, rapports avancés, codes-barres, multi-magasins (architecture prête : repository, rôles, références)

## Phase 6 — Qualité & déploiement

- ✅ Revue de sécurité (voir `docs/SECURITY.md`), tests unitaires, DB, E2E, responsive, FR/AR, accessibilité, performance mesurée
- ✅ SEO : titres/descriptions, Open Graph, canonical, sitemap, robots, données structurées (LocalBusiness, Product, FAQ, Breadcrumb) sans avis inventés, pré-rendu des métadonnées, `noindex` admin
- ✅ Documentation de déploiement, coûts, limites, sauvegardes (`docs/DEPLOYMENT.md`)
- 👤 Créer le projet Supabase, appliquer les migrations, créer le premier Super Admin
- 👤 Déployer sur Cloudflare Pages (variables d'environnement)

## Actions requises du propriétaire 👤

1. Fournir les photos officielles des produits. Les logos officiels ont été fournis et sont conservés dans `public/branding/`.
2. Renseigner horaires, e‑mail, lien Maps, réseaux sociaux.
3. Définir villes et frais de livraison réels.
4. Compléter et valider les pages légales (CGV, confidentialité — loi 09‑08/CNDP, retours/garantie, livraison).
5. Saisir le catalogue réel.
6. Créer les comptes Supabase / Cloudflare / GitHub et fournir (ou saisir soi-même) les variables d'environnement.

## Décisions techniques notables

- Versions majeures stables plutôt que les toutes dernières (TypeScript 5.9, Vite 7, React Router 7, ESLint 9) pour la compatibilité de l'écosystème.
- Pas de table `promotions` séparée : prix promo + dates portés par le produit, bannières pour la mise en avant.
- Stock déduit à la **confirmation** (et non à la prise de commande) pour éviter que des demandes WhatsApp non confirmées bloquent le stock ; la confirmation revérifie le stock sous verrou → aucune survente.
- Prix affichés avec séparateur d'espace (« 1 380 DH »), la convention CLDR `fr-MA` (« 1.380 ») prêtant à confusion.
- Teintes orange/vert ajustées (#C2410C, #15803D) pour un contraste AA avec le texte blanc.
