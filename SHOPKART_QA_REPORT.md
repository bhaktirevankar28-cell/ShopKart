# ShopKart update – QA report

## Changes in this update

- Product cards, product detail pages, and cart rows now render a relevant category photograph immediately instead of showing the “Exact photo not verified” placeholder while the exact-image lookup runs.
- The Openverse lookup remains enabled. When a source-verified, product-specific image is found, it replaces the category fallback.
- If a supplied product image or category fallback fails to load, the component falls back to a clear icon message rather than a broken-image element.
- Category fallback photos are described as representative category images, not as exact product-model photographs.
- Exact Openverse image credits remain visible when an exact sourced image is used.

## Catalogue checks

- Exactly 360 unique product records are present.
- Eight departments contain 45 records each.
- Brand + product-name pairs are unique.
- Product cards, product details, and cart rows share the same image component.

## Validation limits

- A Vite production build could not be completed in this environment because `npm install` timed out while trying to access the npm registry. Run `npm install` and `npm run build` locally to complete the production-build check.
- Both exact product images and category fallback photographs are remote assets and require an internet connection. Openverse is rate-limited; lookups remain lazy-loaded and cached in browser localStorage.
- A category fallback is a visual aid only; it is not proof of the exact model, specifications, or brand. Verify product imagery and licenses before commercial use.
- Prices, stock, ratings, and review counts are demo values and must be verified before commercial launch.
