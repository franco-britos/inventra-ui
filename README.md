# Inventra UI

Frontend for **Inventra**, a small-business inventory, sites, clients, and reporting application.

## Status

This project is a **work in progress**. Major inventory and reporting flows are implemented, but UX, structure, and features are still evolving.

## Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite
- **Language:** TypeScript
- **Routing:** React Router
- **Data Fetching:** TanStack Query
- **State Management:** Zustand
- **UI:** Radix UI primitives, custom components, Tailwind-based styling
- **Icons:** Lucide React
- **Internationalization:** `i18next` and `react-i18next` (English and Spanish)
- **PDF Export:** `jspdf` and `jspdf-autotable`
- **Address Search:** Google Places (`@googlemaps/js-api-loader`)

## Current Capabilities

- Authentication, forgot/reset password, and session persistence controls
- Optional MFA setup and verification flows
- Company onboarding
- Dashboard metrics and alerts
- Product management with archive behavior
- Site management for warehouses, stores, and vehicles
- Client management with pagination, search, archive, and edit flows
- Inventory receive, sell, adjust, and transfer flows
- Transactions and reports views
- Report export to CSV and PDF
- English and Spanish UI strings with a header language control; the choice is stored in the browser (`localStorage` key `inventra-language`) and defaults from `navigator.language` when unset

## Internationalization

- Copy lives in `src/locales/en.json` and `src/locales/es.json`. Add or change keys in both files when introducing new user-visible text.
- App setup is in `src/lib/i18n.ts` (fallback language is English). `src/components/language-select.tsx` exposes the selector in the shell header.
- No extra environment variables are required for i18n.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a local `.env` file:

```env
VITE_API_URL="http://localhost:3000/api/v1"
VITE_GOOGLE_PLACES_API_KEY=""
```

Notes:

- `VITE_API_URL` should point to the API base URL.
- `VITE_GOOGLE_PLACES_API_KEY` is optional, but required if you want Google Places address autocomplete in site/client forms.
- `.env` files are git-ignored. Only `.env.example` should be committed.

### 3. Start the dev server

```bash
npm run dev
```

By default, Vite runs on `http://localhost:5173`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build + typecheck |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build |

## Project Structure

```text
inventra-ui/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/              # includes i18n.ts
│   ├── locales/          # en.json, es.json (translation strings)
│   ├── pages/
│   ├── stores/
│   └── types/
├── package.json
├── vite.config.ts
└── .env                  # local only, git-ignored
```

## Notes

- This app expects the API to be running separately.
- Some flows depend on newer backend capabilities such as MFA, WAC/COGS reporting, clients, and site-based inventory operations.
- Large datasets are being handled incrementally; some screens already use pagination and server-side search.

## License

[MIT](LICENSE)