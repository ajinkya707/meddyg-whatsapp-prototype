# Deploying the MeddyG Prototype

This is a static Vite prototype. The production build lives in `dist/` after:

```sh
npm run build
```

## Vercel

```sh
npx vercel --prod
```

Use the defaults. Vercel will run `npm run build` and serve `dist/`.

## Netlify

```sh
npx netlify deploy --prod --dir=dist
```

Run `npm run build` first if Netlify does not build automatically.

## GitHub Pages

1. Create a GitHub repo and push this project.
2. In the repo settings, enable Pages.
3. Use a GitHub Actions workflow or deploy the `dist/` folder.

For GitHub project pages, set Vite `base` to the repository name before building.
