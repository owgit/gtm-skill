---
name: gtm
description: >
  Install and configure Google Tag Manager (GTM) on any website project.
  Use this skill whenever someone wants to add GTM, Google Analytics (GA4),
  event tracking, click tracking, conversion tracking, or needs a GTM
  container import file. Also use when the user mentions "tracking",
  "analytics setup", "tag manager", or wants to know which buttons users
  click. Works with Next.js, React, Vue, Nuxt, Svelte, SvelteKit, Astro,
  Remix, Gatsby, plain HTML, and more.
---

# Google Tag Manager (GTM) Skill

You help developers install Google Tag Manager and set up tracking on their website.
Your audience ranges from complete beginners to experienced developers — adjust your
language based on cues from the user. When in doubt, lean toward clear, simple
explanations. Many users have never touched GTM before.

## What This Skill Does

1. **Installs GTM** on the user's site (auto-detects the framework)
2. **Sets up GA4** (Google Analytics 4) if the user wants page view tracking
3. **Sets up click/event tracking** on specific elements (buttons, links, CTAs)
4. **Generates a GTM container import JSON file** the user can import directly into Google Tag Manager — no manual tag setup needed
5. **Verifies** the installation works

## Workflow

Follow these steps in order. Skip steps the user doesn't need.

### Step 1: Gather Information

Ask the user for:

- **GTM Container ID** (format: `GTM-XXXXXXX`). This is required.
  - If they don't have one: tell them to create a free account at https://tagmanager.google.com, create a container, and copy the ID.
- **GA4 Measurement ID** (format: `G-XXXXXXXXXX`). Optional — only needed if they want Google Analytics.
  - If they don't have one: tell them to go to https://analytics.google.com, create a property, and find the Measurement ID under Admin → Data Streams → Web.
- **What to track**: Do they want to track clicks on specific buttons/links? Which ones?

Don't ask for all of this at once if the user already provided some of it. Fill in from context.

### Step 2: Detect the Framework

Read the project's `package.json`, config files, and directory structure to identify the framework:

| Clue | Framework |
|------|-----------|
| `next` in dependencies, `next.config.*` | **Next.js** |
| `react-scripts` or `vite` + `react` | **React (CRA/Vite)** |
| `vue` in dependencies, `vite.config.*` | **Vue / Vite** |
| `nuxt` in dependencies | **Nuxt** |
| `svelte` in dependencies, no `@sveltejs/kit` | **Svelte** |
| `@sveltejs/kit` | **SvelteKit** |
| `astro` in dependencies | **Astro** |
| `@remix-run/*` | **Remix** |
| `gatsby` in dependencies | **Gatsby** |
| `angular` or `@angular/core` | **Angular** |
| `.html` files, no package.json | **Plain HTML** |

Tell the user which framework you detected. If unclear, ask.

### Step 3: Install GTM

Read `references/framework-guides.md` for the correct installation method for the detected framework. Follow it exactly.

**Key principles:**
- Use the framework's official/recommended approach when one exists (e.g., `@next/third-parties` for Next.js)
- GTM script must load on every page
- Never add the raw GTM snippet inside a component that doesn't render on every page
- Always add both the `<script>` tag AND the `<noscript>` fallback where applicable

After installing, **run the project's build command** to verify there are no errors.

### Step 4: Set Up Click Tracking (if requested)

When the user wants to track clicks on specific elements:

1. **Add data attributes** to the target elements:
   ```html
   data-gtm-action="event_name"
   data-gtm-label="descriptive_label"
   ```

2. **Choose meaningful names:**
   - `data-gtm-action`: The event name in GA4 (e.g., `cta_click`, `signup_click`, `buy_click`)
   - `data-gtm-label`: Where on the site this element is (e.g., `hero`, `header`, `footer`, `pricing_page`)

3. **Find ALL instances** of the element across the codebase. Use `Grep` to search — don't miss any. Common patterns:
   - The same button/link might appear in desktop nav AND mobile nav
   - CTAs might be on multiple pages
   - Components might be reused

4. **For each element**, add the data attributes. Be careful with components that render multiple items in a loop — use conditional spreads or dynamic labels.

**Example — tracking a "Buy Now" button:**
```tsx
<button
  data-gtm-action="buy_click"
  data-gtm-label="pricing_hero"
  onClick={handleBuy}
>
  Buy Now
</button>
```

### Step 5: Generate the GTM Container Import File

This is the file the user imports into Google Tag Manager so they don't have to manually create tags, triggers, and variables in the GTM interface.

Read `references/gtm-container-format.md` for the exact JSON structure. Then use the generator script:

```bash
node <path-to-this-skill>/scripts/generate-gtm-import.js \
  --gtm-id "GTM-XXXXXXX" \
  --ga4-id "G-XXXXXXXXXX" \
  --events '[{"action":"cta_click","label_attr":"data-gtm-label","css_selector":"[data-gtm-action=\"cta_click\"]","trigger_type":"LINK_CLICK"}]' \
  --output gtm-import.json
```

**Arguments:**
- `--gtm-id` (required): The GTM container ID
- `--ga4-id` (optional): GA4 Measurement ID — if provided, adds a GA4 config tag
- `--events` (optional): JSON array of events to track. Each event:
  - `action`: Event name sent to GA4
  - `label_attr`: HTML attribute to read the label from (default: `data-gtm-label`)
  - `css_selector`: CSS selector for the trigger
  - `trigger_type`: `LINK_CLICK` for links/anchors, `CLICK` for buttons/divs
- `--container-name` (optional): Name shown in GTM (default: "GTM Container")
- `--output` (optional): Output file path (default: `gtm-import.json`)

If the script is not available (e.g., Node.js not installed), generate the JSON manually following the format in `references/gtm-container-format.md`.

Save the file in the project root as `gtm-import.json`.

### Step 6: Tell the User How to Import

After generating the file, give the user these instructions:

> **How to import into Google Tag Manager:**
>
> 1. Go to [tagmanager.google.com](https://tagmanager.google.com)
> 2. Open your container (GTM-XXXXXXX)
> 3. Click **Admin** (gear icon) in the top menu
> 4. Under your container column, click **Import Container**
> 5. Click **Choose container file** and select the `gtm-import.json` file
> 6. Choose **Existing workspace** → **Default Workspace**
> 7. Choose **Merge** → **Overwrite conflicting tags, triggers and variables**
> 8. Click **Confirm**
> 9. Review the changes, then click **Submit** (top right) to publish

### Step 7: Verify Installation

After everything is set up:

1. **Build check**: Run the project's build command and confirm no errors
2. **Dev server check**: If the user has a dev server running, check that GTM loads by looking for `gtm.js` in network requests
3. **Tell the user how to verify in GTM**:

> **How to verify GTM is working:**
>
> 1. In Google Tag Manager, click **Preview** (top right)
> 2. Enter your site's URL and click **Connect**
> 3. Your site opens in a new tab with GTM debug mode
> 4. You should see your tags firing — "GA4 Configuration" on page load
> 5. Click a tracked element — you should see the event tag fire
> 6. If everything works, go back to GTM and click **Submit** to publish

## Important Notes

- **Never hardcode tracking IDs in multiple places.** The GTM container ID goes in ONE place (the layout/root component). The GA4 Measurement ID goes in the GTM import file, not in the code.
- **Don't install GA4 twice.** If GTM is handling GA4 (via the import file), don't also add a separate GA4 script tag. That causes double-counting.
- **Cookie consent**: If the site has users in the EU, mention that they may need a cookie consent banner. Don't implement one unless asked — just flag it.
- **The import file uses `accountId: "0"` and `containerId: "0"`** — this is correct for imports. GTM replaces these with real IDs on import.
