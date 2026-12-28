# Security advice
Any steps requiring `yarn` and possibly also `node` should be executed in a docker container to safeguard against supply chain attacks. See `run.sh` and `Dockerfile` in this projects root directory.

# Architecture
The project is a Vite (React) application for authoring static websites. All page content — text blocks, images, tables, lists, and other design elements — is stored in JSON files that the React components read and render at runtime. Content is thus fully decoupled from component code.

# Render mode
The app's render mode is controlled by the value in `app-mode.json` in the content directory (`public/`, or `showcase/` when `VITE_PUBLIC_DIR=showcase`):

* `"production"` (default) — All controls for modifying page content are disabled. The app renders as a purely static site.
* `"dev"` — Editing controls are visible and interactive, allowing content to be changed directly in the browser.

Note: End users never need to edit this file manually. The `server.js` script (repository root) automatically switches the mode to "dev" for the editing session. `yarn build` will always set the `"production"` default. During component development, it can be set to `"dev"` via the `APP_MODE` environment variable.

# Workflow
## 1. Component development
Develop or adjust React components using the Vite dev server:

    yarn dev [--host]    # default port: 5173

You may want to set the `APP_MODE` environment variable to `dev` to see the components in dev mode. Unset `APP_MODE` or set it to `production` to get the layout of the static site.


## 2. Compile the project:

    yarn build           # output → `dist/`

The content set copied into `dist/` is `public/` (minimal template) by default. Set `VITE_PUBLIC_DIR=showcase` to build the showcase/documentation site instead (this is what `.github/workflows/showcase.yml` does for GitHub Pages). `yarn dev` honours the variable too.

## 3. Content editing
After building, start the content-editing server. It lives in the repository root (one level above `sped-app/`) and **must be started from there**, because its directory options are resolved relative to the current directory:

    cd ..               # repository root
    node server.js      # serves and edits sped-app/dist; listens on localhost:8080

`--site` is the directory served, `--content` the directory pages and assets are read from and saved to (both default to `./sped-app/dist`, so a plain `node server.js` is enough for editing the built site). Further options: `--host` (listen on all interfaces, trusted networks only), `--port=<port>`, `--help`. During component development, run `yarn dev` in `sped-app/` and the server with e.g. `--content=sped-app/public` (or `sped-app/showcase`); Vite proxies `/api` to it.

The script automatically sets the render mode to "dev" so the editing UI is available in the browser. As you interact with the site, your changes are written back to the underlying JSON files.

## 4. Deploy
When the content is final, rebuild (see 2) and serve the `dist/` directory from any standard web server. The result is a fully static site with no server-side runtime, which drastically reduces the attack surface and the risk of security vulnerabilities.
