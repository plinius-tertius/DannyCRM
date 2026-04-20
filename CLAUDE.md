# Conventions Projet

## Supabase

- **Project Ref** : `njjttfnupuuuorwjhhjx`
- **Dashboard** : https://supabase.com/dashboard/project/njjttfnupuuuorwjhhjx

### Migrations (OBLIGATOIRE)

**TOUJOURS** créer un fichier de migration avant de modifier la base de données :

```
supabase/migrations/
└── YYYYMMDDHHMMSS_description.sql
```

Exemple : `20250102143000_create_users_table.sql`

**Ne JAMAIS** :
- Modifier la DB directement via le dashboard sans migration
- Utiliser le SQL Editor pour des changements permanents
- Appliquer des modifications sans fichier de migration versionné

**Process** :
1. Créer le fichier de migration dans `supabase/migrations/`
2. Écrire le SQL (CREATE, ALTER, etc.)
3. Appliquer via MCP ou `supabase db push`
4. Commit le fichier de migration

### Row Level Security (RLS)

- Activer RLS sur TOUTES les tables
- Créer des policies explicites pour chaque opération (SELECT, INSERT, UPDATE, DELETE)
- Tester les policies avec différents rôles

## Stack Technique

| Catégorie | Technologie |
|-----------|-------------|
| Build | Vite |
| Frontend | React 18 + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | React Router v6 |
| State | TanStack Query |
| Forms | React Hook Form + Zod |
| Backend | Supabase |
| i18n | react-i18next |

## Internationalisation (i18n)

L'application doit supporter **4 langues** :

| Code | Langue |
|------|--------|
| `fr` | Français (défaut) |
| `en` | English |
| `de` | Deutsch |
| `lu` | Lëtzebuergesch |

### Structure des traductions

```
src/locales/
├── fr/
│   └── translation.json
├── en/
│   └── translation.json
├── de/
│   └── translation.json
└── lu/
    └── translation.json
```

### Règles

- **Aucun texte hardcodé** dans les composants
- Utiliser `useTranslation()` pour tous les textes
- Clés de traduction en anglais, format dot notation : `common.buttons.submit`
- Toujours ajouter les 4 langues en même temps

## Responsive Design

L'application doit être **mobile-first** et fonctionner sur :

| Breakpoint | Taille | Usage |
|------------|--------|-------|
| `sm` | 640px+ | Mobile large |
| `md` | 768px+ | Tablette |
| `lg` | 1024px+ | Desktop |
| `xl` | 1280px+ | Desktop large |

### Règles

- Commencer par le design mobile
- Utiliser les classes Tailwind responsive (`sm:`, `md:`, etc.)
- Tester sur mobile, tablette et desktop
- Pas de scroll horizontal

## SEO

### Règles

- Chaque page doit avoir un `<title>` unique et descriptif
- Utiliser les balises `<meta description>` appropriées
- Structure HTML sémantique (`<header>`, `<main>`, `<nav>`, `<article>`, etc.)
- Images avec attribut `alt` descriptif
- URLs propres et lisibles
- Balises Open Graph pour le partage social

### Composant SEO

Utiliser un composant `<SEO>` pour chaque page :

```tsx
<SEO
  title="Titre de la page"
  description="Description pour les moteurs de recherche"
/>
```

## Qualité du Code

### TypeScript

- **Strict mode** activé
- Pas de `any` sauf cas exceptionnels documentés
- Interfaces pour les props de composants
- Types pour les réponses API

### Conventions de nommage

| Type | Convention | Exemple |
|------|------------|---------|
| Composants | PascalCase | `UserProfile.tsx` |
| Hooks | camelCase + use | `useAuth.ts` |
| Utilitaires | camelCase | `formatDate.ts` |
| Types | PascalCase | `UserType` |
| Constantes | UPPER_SNAKE_CASE | `API_URL` |

### Imports

Toujours utiliser les alias `@/` :

```ts
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
```

### Structure des composants

```tsx
// 1. Imports
import { useState } from 'react'

// 2. Types
interface Props {
  title: string
}

// 3. Composant
export function MyComponent({ title }: Props) {
  // 4. Hooks
  const [state, setState] = useState()

  // 5. Handlers
  const handleClick = () => {}

  // 6. Render
  return <div>{title}</div>
}
```

### Fichiers

- Un composant par fichier
- Nom du fichier = nom du composant
- Index files pour les exports groupés

## Structure du Projet

```
src/
├── components/
│   ├── ui/              # Composants shadcn/ui (ne pas modifier)
│   ├── layout/          # Header, Footer, Sidebar
│   └── features/        # Composants métier par feature
├── hooks/               # Custom hooks
├── lib/                 # Utilitaires
├── locales/             # Fichiers de traduction
├── pages/               # Pages/routes
├── services/            # API calls, Supabase client
└── types/               # Types TypeScript globaux
```

## Commandes

```bash
npm run dev      # Serveur de développement
npm run build    # Build production
npm run preview  # Preview du build
npm run lint     # Linter
```

## Variables d'Environnement

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clé publique Supabase |

## Git

### Commits

Format : `type: description`

Types :
- `feat:` nouvelle fonctionnalité
- `fix:` correction de bug
- `refactor:` refactoring
- `style:` formatage, CSS
- `docs:` documentation
- `test:` tests
- `chore:` maintenance

### Branches

- `main` : production
- `develop` : développement
- `feature/xxx` : nouvelles features
- `fix/xxx` : corrections
