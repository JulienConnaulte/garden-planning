# Garden Planner

An Electron desktop app with a React + TypeScript UI, Vite-based development, and a local SQLite database. There is no application server: the renderer calls a small, typed preload API, while the Electron main process owns database access.

## Requirements

- Node.js 22.22.2 or newer
- npm
- Python 3 and a C++ compiler if a native SQLite binary must be compiled locally (Visual Studio Build Tools with the C++ workload on Windows)

## Commands

```sh
npm install
npm run dev
npm run typecheck
npm run build
```

`better-sqlite3` is a native module, so `postinstall` rebuilds it for the installed Electron version. The database is stored in Electron's per-user application data directory.

## Database

The Drizzle schema lives in `src/main/db/schema.ts`; generated migrations live in `drizzle/`.

```sh
npm run db:generate
```

The app applies generated migrations on startup. Keep database and IPC code in the Electron main process; expose only specific operations through `src/preload/index.ts`.

The garden map stores each parcel's schematic position in the local database. A parcel with existing plantings cannot be deleted until those plantings are moved or removed.

## Windows releases

`npm run package:win` builds an NSIS installer in `release/`. To publish an update, increment the version in `package.json`, push the commit, and push a matching `v<version>` tag. The release workflow uploads the installer, `latest.yml`, and the blockmap to one GitHub Release. Installed apps check for updates at startup and install downloaded updates when closed.
