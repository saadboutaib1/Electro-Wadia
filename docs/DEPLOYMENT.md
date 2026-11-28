# Mise en production — ELECTRO WADIA

Objectif : coûts récurrents proches de zéro avec **Supabase (plan gratuit)** + **Cloudflare Pages (gratuit)** + **GitHub**.
Aucun compte payant n'est nécessaire. Rien n'a été déployé publiquement : ces étapes sont à réaliser par le propriétaire.

---

## 1. Créer et configurer Supabase

1. Créez un compte sur <https://supabase.com> puis un projet (région la plus proche : **Europe**, ex. Frankfurt/Paris). Notez le mot de passe de la base dans un gestionnaire de mots de passe.
2. Appliquez les migrations, **dans l'ordre**, au choix :
   - **Sans outil** : Supabase → *SQL Editor* → collez et exécutez successivement le contenu de
     `supabase/migrations/20260101000001_schema.sql` … `20260101000005_seed_content.sql`.
   - **Avec la CLI** : `npx supabase login`, `npx supabase link --project-ref <REF>`, puis `npx supabase db push`.
3. ⚠️ **N'exécutez pas `supabase/seed.sql` en production** : il contient des produits et des frais de livraison **fictifs** (réservé au développement local).
4. *Authentication → Providers → Email* : laissez l'e‑mail activé et **désactivez « Allow new users to sign up »** (aucune inscription publique).
5. *Authentication → URL Configuration* : *Site URL* = l'adresse du site (ex. `https://electrowadia.ma`), et ajoutez `https://<votre-domaine>/admin/nouveau-mot-de-passe` aux *Redirect URLs* (réinitialisation de mot de passe).
6. *Project Settings → API* : copiez **Project URL** et la clé **anon public**. Ne copiez jamais la clé `service_role` dans le projet.

### Créer le premier administrateur (aucun mot de passe codé en dur)

1. *Authentication → Users → Add user → Create new user* : e‑mail du propriétaire + mot de passe fort (≥ 12 caractères), cochez *Auto Confirm User*.
2. *SQL Editor* — attribuez le rôle **Super Admin** (remplacez l'e‑mail) :

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'super_admin' from auth.users where email = 'proprietaire@exemple.ma';
   ```

3. Connectez-vous sur `/admin`. Les membres suivants : créez/invitez-les dans *Authentication → Users*, puis attribuez leur rôle dans **Admin → Utilisateurs** (`staff` ou `super_admin`).

| Rôle | Accès |
| --- | --- |
| **Staff** | Produits, catégories, marques, promotions, stock, commandes, demandes de devis, bannières, médiathèque |
| **Super Admin** | Tout, plus : paramètres (WhatsApp, apparence, commerce), livraison, paiement, pages, sections de l'accueil, prestations, utilisateurs, journal d'activité |

### Configuration initiale dans `/admin`

1. **Paramètres → Livraison** : ajoutez les villes/zones et les frais réels (aucun frais n'est pré-rempli).
2. **Paramètres → Général** : logo, horaires, e‑mail, lien Google Maps.
3. **Paramètres → WhatsApp** : vérifiez les numéros actifs et les modèles de messages (bouton « Tester le lien »).
4. **Pages** : complétez puis cochez « Validée par le propriétaire » pour chaque page légale.
5. **Catégories / Marques / Produits** : saisissez le catalogue réel.

## 2. Variables d'environnement

Copiez `.env.example` en `.env.local` (jamais commité) :

```ini
VITE_DATA_MODE=supabase
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<clé anon public>
VITE_SITE_URL=https://<votre-domaine>
```

La clé *anon* est publique par conception : toute la sécurité repose sur la RLS et les fonctions sécurisées.

## 3. Déployer sur Cloudflare Pages

1. Poussez le dépôt sur **GitHub** (privé recommandé).
2. Cloudflare → *Workers & Pages* → *Create* → *Pages* → *Connect to Git* → choisissez le dépôt.
3. Paramètres de build : **Framework** `None` · **Build command** `npm run build` · **Output directory** `dist` · variable `NODE_VERSION` = `22` (ou plus).
4. Ajoutez les 4 variables `VITE_*` ci-dessus (*Settings → Environment variables*, Production **et** Preview).
5. Déployez. Le build génère automatiquement :
   - `_redirects` (application monopage), `_headers` (**CSP** avec l'empreinte du script inline, HSTS, anti-iframe, `noindex` sur `/admin`) ;
   - `sitemap.xml`, `robots.txt` et une page HTML pré-rendue (titre, description, Open Graph, données structurées) pour chaque page publique, catégorie et produit publié.
6. Après chaque ajout important de produits, relancez un déploiement (*Retry deployment*) pour mettre à jour le sitemap et les pages pré-rendues. Le contenu affiché aux visiteurs, lui, est toujours à jour en temps réel.

### Nom de domaine (optionnel, payant chez un registraire)

Cloudflare Pages → *Custom domains* → ajoutez le domaine, suivez les instructions DNS, puis mettez à jour `VITE_SITE_URL` et l'URL du site dans Supabase.

## 4. Limites des offres gratuites (à vérifier régulièrement — non garanties dans le temps)

| Service | Points d'attention (ordre de grandeur, susceptibles d'évoluer) |
| --- | --- |
| **Supabase Free** | Base ~500 Mo, stockage fichiers ~1 Go, bande passante limitée, **mise en pause du projet après ~1 semaine d'inactivité** (réactivation manuelle depuis le tableau de bord), **pas de sauvegardes automatiques téléchargeables** sur le plan gratuit. |
| **Cloudflare Pages Free** | Nombre de builds mensuel limité (~500), bande passante généreuse, usage commercial autorisé. |
| **WhatsApp click-to-chat** | Gratuit, sans API Business ; le client envoie lui-même le message. |

Bonnes pratiques pour rester dans les quotas : les images sont converties en **WebP ≤ 1600 px** avant envoi ; supprimez les images inutilisées dans la médiathèque (les images utilisées sont protégées).

**Montée en charge** : Supabase Pro (sauvegardes quotidiennes, pas de mise en pause) est la première évolution recommandée si l'activité augmente. Les frais de livraison, le domaine et tout abonnement externe sont des dépenses distinctes.

## 5. Sauvegarde et restauration

- **Sauvegarde manuelle (recommandée chaque semaine)** :
  ```bash
  npx supabase db dump --db-url "postgresql://postgres:<MOT_DE_PASSE>@db.<ref>.supabase.co:5432/postgres" -f backup-schema.sql
  npx supabase db dump --db-url "<même URL>" --data-only -f backup-data.sql
  ```
  Conservez les fichiers hors du dépôt Git (ils contiennent des données clients).
- **Fichiers (images)** : Storage → bucket `media` → téléchargement, ou via la CLI.
- **Export rapide des commandes** : Admin → Commandes → *Exporter CSV*.
- **Restauration** : nouveau projet Supabase → exécuter `backup-schema.sql` puis `backup-data.sql` dans le SQL Editor (ou `psql`), puis mettre à jour les variables d'environnement.

## 6. Développement local avec une vraie base (optionnel, nécessite Docker)

```bash
npx supabase start        # Postgres + Auth + Storage locaux
npx supabase db reset     # applique les migrations + supabase/seed.sql (données fictives)
```

Sans Docker, `npm run test:db` exécute les migrations et les tests de sécurité dans un PostgreSQL embarqué (PGlite).
