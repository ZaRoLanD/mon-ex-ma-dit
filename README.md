# Mon Ex M'a Dit

Application de confessions anonymes construite à partir du prototype HTML/CSS/JS fourni. Le fil, la publication, les réactions et la confession du jour utilisent PostgreSQL via Prisma. Le compteur `reposts` est prévu dans le schéma, mais le partage v1 utilise le lien natif ou le presse-papiers sans incrémenter ce compteur.

## Démarrer

Node.js 20.9 ou plus récent et une base PostgreSQL sont nécessaires.

1. Créer une base gratuite sur [Neon](https://neon.com/) et lier le dossier avec `neon link`. Le projet actuel est lié à `cold-art-42344859`, branche `production`.
2. `neon link` fournit `DATABASE_URL` (connexion **pooled**) et `DATABASE_URL_UNPOOLED` (connexion **directe**) dans `.env.local`. Garder ces valeurs secrètes. Pour une autre base, copier `.env.example` vers `.env` et renseigner ces deux variables.
3. Installer les dépendances : `npm install`.
4. Appliquer le schéma : `npm run db:migrate:neon` pour le dossier lié à Neon, ou `npm run db:migrate` si les variables sont déjà chargées.
5. Démarrer : `npm run dev`, puis ouvrir `http://localhost:3000`.

La base démarre vide. La première confession peut être créée depuis l'interface.

## Déployer gratuitement sur Vercel

1. Pousser ce dossier dans un dépôt Git personnel puis l'importer dans un projet Vercel **Hobby**.
2. Ajouter `DATABASE_URL` et `DATABASE_URL_UNPOOLED` dans les variables d'environnement du projet, pour Production et Preview si nécessaire.
   La base Neon est en AWS `us-east-2` (Ohio) ; `vercel.json` place les fonctions Vercel en `cle1` (Cleveland), dans cette même région AWS.
3. Appliquer une fois la migration à la base de production avec `npm run db:migrate:neon` depuis le dossier lié à Neon (ou `npm run db:migrate` si les deux variables sont déjà chargées). Refaire cette commande avant chaque déploiement qui modifie le schéma.
4. Déployer. La commande `npm run build` génère Prisma Client puis compile Next.js.

Le plan gratuit convient à un petit projet personnel dans ses limites d'usage. Au-delà, l'hébergeur peut suspendre les requêtes jusqu'au renouvellement des quotas. Aucun paiement n'est nécessaire pour cette configuration de départ.

## Comportement

- Six catégories en base (`EXMADIT`, `AVOUE`, `ARGENT`, `CONSEIL`, `HONTE`, `BUREAU`) et « Tout » comme filtre d'interface.
- Texte non vide de 240 caractères maximum, pseudo optionnel de 24 caractères maximum. Un pseudo absent reste `null` en base et apparaît comme `@anonyme`.
- Quatre emojis autorisés par catégorie. Le cookie anonyme garde une empreinte de visiteur afin de bloquer plusieurs clics sur le même emoji et la même confession, y compris via la contrainte unique PostgreSQL. Effacer le cookie permet de contourner cette protection légère.
- « Confession du jour » : confession publiée dans les dernières 24 heures avec le plus de réactions, départagée par date de publication. Le fil reste chronologique, avec 20 confessions par page.
- Les liens de partage ouvrent la confession concernée, même si elle est sortie de la première page du fil.

Il n'y a pas de modération ni de limitation robuste du débit dans cette v1. Une publication ouverte au public nécessitera ces protections si l'audience augmente.
