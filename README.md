# InvestSN

InvestSN est un tableau de bord consacré aux données économiques et territoriales du Sénégal. Il rassemble des indicateurs nationaux et régionaux dans une interface web interactive, avec un assistant IA en option.

## Fonctionnalités

- **Régions** (`/regions`) : exploration des indicateurs et des données par région.
- **Agriculture & métaux** (`/agriculture-metaux`) : agriculture, élevage, pêche, mines et gaz naturel.
- **Macroéconomie** (`/macro`) : tableaux de bord d’indicateurs macroéconomiques.
- **Climat des affaires** (`/climat-des-affaires`) : accès aux contenus sur la fiscalité et les finances publiques.
- **Assistant IA** (`/ia`) : questions en langage naturel sur les données, avec un fournisseur de modèles compatible avec l’API OpenAI.

L’interface est construite avec Next.js et propose une navigation en français et en anglais.

## Technologies

- Next.js 16, React 19 et TypeScript
- Supabase pour les données
- Tailwind CSS, Framer Motion, Recharts et React Leaflet
- LangChain et une API de modèle de langage compatible OpenAI pour l’assistant

## Prérequis

- Node.js 20.9 ou plus récent et npm
- Un projet Supabase
- Pour utiliser l’assistant IA : une clé d’API d’un fournisseur compatible (DeepSeek est le choix configuré par défaut)

## Installation locale

1. Clonez le dépôt et installez les dépendances :

   ```bash
   git clone https://github.com/jo-david14/investSN.git
   cd investSN
   npm ci
   ```

2. Créez votre fichier de configuration local :

   ```bash
   cp .env.example .env.local
   ```

3. Dans `.env.local`, renseignez au minimum les paramètres Supabase :

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://<projet>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<cle-anon>
   ```

   Les variables de l’assistant sont optionnelles si vous ne l’utilisez pas. Pour l’activer, renseignez `DEEPSEEK_API_KEY` ou `LLM_API_KEY`. Les paramètres du fournisseur (`LLM_BASE_URL`, `LLM_MODEL`, `LLM_METHOD`, `LLM_THINKING`) et leurs valeurs par défaut sont décrits dans `.env.example`. Gardez les clés privées côté serveur : ne leur donnez jamais le préfixe `NEXT_PUBLIC_`.

4. Dans l’éditeur SQL de Supabase, exécutez les schémas nécessaires depuis `supabase/` et chargez les jeux de données correspondants. Les fichiers `schema.sql`, `schema_agri.sql`, `schema_climat.sql` et `schema_macro.sql` définissent les tables utilisées par les différents modules ; les scripts `import_*.py` servent à importer les données.

5. Démarrez l’application :

   ```bash
   npm run dev
   ```

   Ouvrez [http://localhost:3000](http://localhost:3000).

## Commandes

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement. |
| `npm run build` | Compile l’application pour la production. |
| `npm run start` | Lance la version compilée. |
| `npm run lint` | Vérifie le code avec ESLint. |

## Structure du projet

```text
src/
├── app/             # Pages et routes API Next.js
├── components/      # Composants d’interface réutilisables
└── lib/             # Accès Supabase, internationalisation et assistant IA
supabase/            # Schémas SQL et scripts d’import des données
public/              # Images et ressources statiques
```

## Déploiement

Le projet peut être déployé sur Vercel. Configurez les mêmes variables d’environnement que dans `.env.local` dans les paramètres du projet Vercel, puis déployez le dépôt. Les clés destinées à l’assistant IA doivent rester des variables serveur.
