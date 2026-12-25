# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Mock mode

Mock mode lets you explore the whole UI with generated sample data. When it is on, the app sends no requests to any backend service (REST APIs, WebSocket, Cognito, push registration, S3 uploads, geocoding).

Run it from `frontend/`:

```bash
npm install
npm run dev:mock
```

`dev:mock` starts Vite with `--mode mock`, which loads `frontend/.env.mock` (`VITE_USE_MOCK=true`). You can also set `VITE_USE_MOCK=true` in `.env` or `.env.local` and use `npm run dev`; restart the dev server after changing env values. For a production build use `npx vite build --mode mock`.

What to expect:

- An amber "MOCK MODE" banner appears under the header.
- Data is random and regenerated on each load. Real-time (WebSocket) updates are off.
- "Sign in" logs you in instantly as a fake user, with no Cognito redirect.
- Reports, alert subscriptions and flood confirmations are accepted but kept only in memory or the page, and are never saved.
- The chatbot returns a fixed placeholder reply.
- Map tiles still load from OpenStreetMap, because the map needs them.

Set `VITE_USE_MOCK=false` (or use `npm run dev`) to use the live backend. Each API module under `frontend/src/services/` checks `IS_MOCK_MODE` (`services/mockMode.ts`) and falls back to the generators in `frontend/src/services/mock/`.
