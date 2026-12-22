# sanity-plugin-web-vitals

Core Web Vitals (LCP, INP, CLS), sessions by device and a live preview of your site, shown in the Sanity Studio Structure tool's empty pane. The numbers come from a small, framework-agnostic server handler, with Cloudflare Web Analytics built in.

- **Studio plugin** (`sanity-plugin-web-vitals`): renders the pane in the Structure tool's empty pane (landing-pane code adapted from [`sanity-plugin-blank-space`](https://github.com/jordanl17/sanity-plugin-blank-space), MIT).
- **Server handler** (`sanity-plugin-web-vitals/server`): a Web-standard `(Request) => Promise<Response>`. It works as is in Next.js route handlers, SvelteKit endpoints, Workers, Hono and React Router. It reads no env: you pass the Cloudflare credentials in.

## Install

```bash
npm install sanity-plugin-web-vitals
```

### Compatibility

| Plugin  | Sanity Studio | React     | Node.js          |
| ------- | ------------- | --------- | ---------------- |
| `0.4.x` | v7            | `^19.3.1` | `>=22.21`        |
| `0.3.x` | v7            | `^19.3.1` | `>=22.21`        |
| `0.2.x` | v5, v6        | 18, 19    | 20.19+ or 22.12+ |

From 0.3.0 the plugin requires Sanity Studio v7. On Studio v5 or v6, stay on `sanity-plugin-web-vitals@0.2`. The server handler (`sanity-plugin-web-vitals/server`) does not depend on Sanity and runs on any runtime with `fetch`.

## Studio

```ts
import {structureTool} from 'sanity/structure'
import {webVitals} from 'sanity-plugin-web-vitals'

export default defineConfig({
  plugins: [structureTool(), webVitals({title: 'Online Store', previewUrl: '/?studio-preview'})],
})
```

| Option               | Default                       |                                                                                          |
| -------------------- | ----------------------------- | ---------------------------------------------------------------------------------------- |
| `title`              | `'Overview'`                  | Pane header                                                                              |
| `paneId`             | `'home'`                      | Pane id in the Studio URL                                                                |
| `endpoint`           | `'/api/web-vitals'`           | The route that mounts the handler. Make it absolute when the Studio is on another origin |
| `requestInit`        | none                          | Extra `fetch` options for the endpoint, e.g. `credentials` or headers                    |
| `defaultRange`       | `'30d'`                       | `today`, `7d` or `30d`                                                                   |
| `siteUrl`            | Studio origin                 | The site the card shows. Relative links and `previewUrl` resolve against it              |
| `previewUrl`         | `siteUrl`                     | URL of the preview iframe. `false` hides the card                                        |
| `card.title`         | the site's host               | Large overlay text: a string or `({ siteUrl, host, lastPublished }) => string`           |
| `card.subtitle`      | `'Last published: …'`         | Small overlay text: a string, a function, or `false`                                     |
| `primaryAction`      | Edit site → `presentation`    | The card's button. `false` hides it                                                      |
| `cardAction`         | `primaryAction`               | What clicking the card or its title does. `false` makes them inert                       |
| `menu`               | `DEFAULT_MENU`                | The "…" menu: View site, divider, Reload preview. `false` hides it                       |
| `lastPublishedQuery` | newest published `_updatedAt` | GROQ returning the datetime behind `lastPublished`. `false` skips it                     |
| `labels`             | generic copy                  | `metrics` (each cell's `label`, `title`, `description`), `ratings`, `ranges`, `devices`  |

These are fixed on purpose: the layout (with a phone version when the pane is narrower than 600px), Sanity UI styling, device colours, the preview's render size scaled to the card (by the pane's own width, like sanity-preview-bar's devices: a 375×812 phone below 600px, a 768×1024 tablet below 1024px, 1440×900 desktop above), the card's footer (progressive blur, sticky to the pane's bottom, title icon on card hover, always shown on phones), and the Core Web Vitals rating thresholds.

### When the endpoint fails

The strip shows no sample numbers. While the endpoint has no data to give, still skeletons stand in for the values, and the strip's colour says why:

| Strip            | Endpoint answers                   | Means                                                                             |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| Yellow (caution) | 404, 500, or nothing (unreachable) | Web Vitals are not connected yet: no route, or credentials are not set            |
| Red (critical)   | 502                                | The route is set up, but Cloudflare refused the request (token scope, account ID) |

Any other 500, such as an unexpected error in a custom provider, also shows yellow. Check the endpoint's status and `{ message }` in the browser's Network tab.

Actions are `{ type: 'tool', title, tool }`, which opens a Studio tool in place (`tool` can include a path, e.g. `structure/page`), or `{ type: 'link', title, href, newTab? }`, which opens a URL in a new tab, relative to `siteUrl`. Menus also take `{ type: 'reload' }` and `{ type: 'divider' }`. Every item takes an optional `icon`.

```ts
import {DEFAULT_MENU, webVitals} from 'sanity-plugin-web-vitals'

webVitals({
  siteUrl: 'https://www.example.com',
  card: {
    title: 'Example Docs',
    subtitle: ({lastPublished}) => lastPublished && `Updated ${lastPublished}`,
  },
  primaryAction: {type: 'tool', title: 'Open Presentation', tool: 'presentation'},
  cardAction: {type: 'link', title: 'Open site', href: '/'},
  labels: {metrics: {sessions: {description: 'Number of docs visits'}}},
  menu: [...DEFAULT_MENU, {type: 'link', title: 'Analytics', href: 'https://dash.cloudflare.com'}],
})
```

## Server

```ts
import {cloudflareWebAnalytics, createWebVitalsHandler} from 'sanity-plugin-web-vitals/server'

const handler = createWebVitalsHandler({
  provider: cloudflareWebAnalytics({
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
    apiToken: process.env.CLOUDFLARE_ANALYTICS_API_TOKEN!, // Account Analytics: Read
    host: process.env.CLOUDFLARE_WEB_ANALYTICS_HOST!, // e.g. www.example.com
  }),
  timeZone: 'America/Los_Angeles', // when "today" starts; default UTC
})

// Next.js (app/api/web-vitals/route.ts)
export const GET = handler

// SvelteKit (src/routes/api/web-vitals/+server.ts)
export const GET = ({request}) => handler(request)
```

`GET ?range=today|7d|30d` returns `{ range, lcp, inp, cls, sessionsByDevice }`. Errors return `{ message }` with status 400, 405, 500 (missing credentials) or 502 (Cloudflare refused the request).

To use another analytics source, implement `WebVitalsProvider` (`{ name, getWebVitals({ range, windows, timeZone }) }`). The rating helpers (`metric`, `rateLcp`, `rateInp`, `rateCls`) are exported.

## Agent skill

The package ships a setup skill for coding agents (Claude Code, Codex, Cursor), like Hydrogen's:

```bash
npx sanity-plugin-web-vitals skills sync    # copies skills/ into .claude/skills and .agents/skills
npx sanity-plugin-web-vitals skills check   # exits 1 when the copies are out of date
```

## Status

Version `0.x`: minor versions can include breaking changes. See [CHANGELOG.md](./CHANGELOG.md).

## License

MIT
