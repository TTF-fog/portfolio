# Portfolio

```sh
bun install
bun run dev
```

Open http://localhost:5173/portfolio/ or the port Vite reports.

Edit `src/content.ts` to update the bio, email, and projects. Hardware projects with a `model` appear on the home page. The full archive includes both hardware and software. Page titles and descriptions live in `index.html` and `projects/index.html`.

The theme starts from the system preference and remembers the toggle setting. PCB previews use local GLB models with drag-to-rotate controls. The 3D renderer loads separately from the page. Model files and their source information live in `public/models/`.

The hardware showcase shows one project at a time and rotates every seven seconds. Hover pauses it. Keyboard focus and manual paging stop rotation until the visitor restarts it. Reduced-motion settings start with rotation off. Use the arrow buttons to change projects; dragging is reserved for rotating the board model.

Run `bun run check`, `bun run test`, and `bun run build` before publishing `dist/`.

## GitHub Pages

The site uses the `/portfolio/` base path and publishes at https://ttf-fog.github.io/portfolio/. Source code lives on `main`; GitHub Pages serves the built files from the root of `gh-pages`.

After building, publish from this directory:

```sh
git -C dist init -b gh-pages
git -C dist add .
git -C dist commit -m "Deploy portfolio"
git -C dist push https://github.com/TTF-fog/portfolio.git HEAD:gh-pages --force
```

This replaces only the generated deployment branch. Commit and push source changes on `main` separately.
