# Security advice
Any steps requiring `yarn` and possibly also `node` should be executed in a docker container to safeguard against supply chain attacks. See `run.sh` and `Dockerfile` in this projects root directory.

# Architecture
The project is a Vite (React) application for authoring static websites. All page content — text blocks, images, tables, lists, and other design elements — is stored in JSON files that the React components read and render at runtime. Content is thus fully decoupled from component code.

# Render mode
The app's render mode is controlled by the value in `public/app-mode.json`:

* `"production"` (default) — All controls for modifying page content are disabled. The app renders as a purely static site.
* `"dev"` — Editing controls are visible and interactive, allowing content to be changed directly in the browser.

Note: End users never need to edit this file manually. The `../server.js` script automatically switches the mode to "dev" for the editing session. `yarn build` will always set the `"production"` default. During component development, it can be set to `"dev"` via the `APP_MODE` environment variable.

# Workflow
## 1. Component development
Develop or adjust React components using the Vite dev server:

    yarn dev [--host]    # default port: 5173

You may want to set the `APP_MODE` environment variable to `dev` to see the components in dev mode. Unset `APP_MODE` or set it to `production` to get the layout of the static site.


## 2. Compile the project:

    yarn build           # output → `dist/`

## 3. Content editing
After building, start the content-editing server (located in the parent directory):

    node ../server.js    # listens on port 8080

The script automatically sets the render mode to "dev" so the editing UI is available in the browser. As you interact with the site, your changes are written back to the underlying JSON files.

## 4. Deploy
When the content is final, rebuild (see 2) and serve the `dist/` directory from any standard web server. The result is a fully static site with no server-side runtime, which drastically reduces the attack surface and the risk of security vulnerabilities.

# Original React + TypeScript + Vite Info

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

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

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
