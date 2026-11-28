# Sécurité — ELECTRO WADIA

Synthèse des mesures en place et de leur vérification. Les contrôles marqués ✅ sont couverts par des tests automatisés
(`npm run test:db`, `npm test`, `npm run test:e2e`).

## Données et autorisations (PostgreSQL / Supabase)

- ✅ **Row Level Security** activée sur toutes les tables ; par défaut tout est refusé.
- ✅ Le public ne lit que les produits **publiés**, les catégories/marques/bannières **visibles** et les informations explicitement publiques (paramètres du site, pages).
- ✅ Le public ne peut lire **aucune** commande, demande de devis, coordonnée client, note interne, prix d'achat ni journal.
- ✅ Les **prix d'achat** sont dans une table séparée (`product_costs`) réservée à l'équipe.
- ✅ Aucune écriture anonyme directe : la commande et les demandes de devis passent par `create_order` / `create_service_request` (fonctions `security definer`) qui **recalculent prix, promotions, stock et frais de livraison** et ignorent toute valeur envoyée par le navigateur.
- ✅ Idempotence (clé unique par soumission), **limitation de débit** (par empreinte IP hachée et par téléphone), champ « pot de miel » anti-robots, validation stricte (téléphone marocain, longueurs, modes compatibles).
- ✅ Changements de statut de commande uniquement via `admin_update_order_status` : transitions autorisées, **stock déduit/restauré une seule fois** sous verrou de ligne, historique complet.
- ✅ Le stock ne peut pas être modifié sans mouvement d'inventaire tracé (`admin_adjust_stock`, `admin_save_product`).
- ✅ Rôles `staff` / `super_admin` ; un Super Admin ne peut pas se retirer son propre rôle ; **pas d'inscription publique**.
- ✅ **Journal d'audit** automatique (triggers) sans copie de données personnelles des clients.
- Les fonctions internes ne sont pas exécutables par `anon` / `authenticated` (privilèges révoqués par défaut).
- Fichiers : bucket `media` public en lecture, écriture réservée à l'équipe, **taille (5 Mo) et types MIME** imposés côté serveur.

## Application web

- Contenu éditable rendu par un **markdown minimal sans HTML** (aucune exécution de script possible) ; liens limités à `https:`, `http:`, `mailto:`, `tel:` et chemins internes.
- Couleurs de l'admin validées (format `#RRGGBB`) et appliquées uniquement comme variables CSS ; avertissement de contraste WCAG.
- **CSP stricte** générée au build (script inline autorisé par empreinte SHA-256 uniquement), `X-Frame-Options: DENY`, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- `/admin` : `noindex`, `Cache-Control: no-store`, jamais mis en cache par le service worker ; le service worker ne met jamais en cache les réponses Supabase.
- La page de confirmation lit le reçu dans `sessionStorage` uniquement : impossible de consulter la commande d'un autre client.
- Réinitialisation de mot de passe sans divulgation de l'existence d'un compte ; mot de passe ≥ 12 caractères.
- Export CSV protégé contre l'injection de formules tableur.
- Aucune clé secrète dans le code : seule la clé *anon* (publique par conception) est utilisée ; `.env*` exclus de Git.

## Mode démonstration

Le mode démo (aucune variable Supabase) n'est **pas** une authentification : il est désactivé automatiquement dès que Supabase
est configuré (`signInDemo` refuse alors toute connexion) et un bandeau signale en permanence que les données sont fictives.

## Points à surveiller

- Garder les dépendances à jour (`npm outdated`, `npm audit`).
- ESLint 9 est en fin de support : prévoir la migration vers ESLint 10 lorsque les plugins React la prendront en charge.
- Faire tourner les sauvegardes (voir `DEPLOYMENT.md`).
- La conformité **loi 09-08 / CNDP** (traitement de données personnelles) relève du propriétaire : la politique de confidentialité est un brouillon à compléter.
