# GTM Container Import JSON Format

This document defines the exact JSON structure Google Tag Manager expects
when importing a container file. This format has been validated against
real GTM exports and tested with successful imports.

## Top-Level Structure

```json
{
  "exportFormatVersion": 2,
  "exportTime": "2025-01-01 12:00:00",
  "containerVersion": {
    "path": "accounts/0/containers/0/versions/0",
    "accountId": "0",
    "containerId": "0",
    "containerVersionId": "0",
    "container": { ... },
    "builtInVariable": [ ... ],
    "tag": [ ... ],
    "trigger": [ ... ],
    "variable": [ ... ],
    "fingerprint": "1700000000000"
  }
}
```

**Key rules:**
- `exportFormatVersion` must be `2`
- `accountId` and `containerId` should be `"0"` — GTM replaces them on import
- Every object needs a unique `fingerprint` (use timestamp-based strings)
- The `container` object inside `containerVersion` is required

## Container Object

```json
"container": {
  "path": "accounts/0/containers/0",
  "accountId": "0",
  "containerId": "0",
  "name": "My Container",
  "publicId": "GTM-XXXXXXX",
  "usageContext": ["WEB"],
  "fingerprint": "1700000000000",
  "tagManagerUrl": "https://tagmanager.google.com/#/container/accounts/0/containers/0/workspaces?apiLink=container"
}
```

- `publicId`: The user's actual GTM container ID (e.g., `GTM-KWXJ4D8`)
- `usageContext`: Always `["WEB"]` for websites. Use `["AMP"]` for AMP, `["ANDROID"]` / `["IOS"]` for mobile

## Built-In Variables

These must be declared for GTM to recognize them in triggers and tag parameters.
Only include the ones you actually use.

```json
"builtInVariable": [
  { "accountId": "0", "containerId": "0", "type": "PAGE_URL", "name": "Page URL" },
  { "accountId": "0", "containerId": "0", "type": "PAGE_HOSTNAME", "name": "Page Hostname" },
  { "accountId": "0", "containerId": "0", "type": "PAGE_PATH", "name": "Page Path" },
  { "accountId": "0", "containerId": "0", "type": "REFERRER", "name": "Referrer" },
  { "accountId": "0", "containerId": "0", "type": "EVENT", "name": "Event" },
  { "accountId": "0", "containerId": "0", "type": "CLICK_ELEMENT", "name": "Click Element" },
  { "accountId": "0", "containerId": "0", "type": "CLICK_CLASSES", "name": "Click Classes" },
  { "accountId": "0", "containerId": "0", "type": "CLICK_ID", "name": "Click ID" },
  { "accountId": "0", "containerId": "0", "type": "CLICK_URL", "name": "Click URL" },
  { "accountId": "0", "containerId": "0", "type": "CLICK_TEXT", "name": "Click Text" }
]
```

For click tracking, you need at minimum: `CLICK_ELEMENT`, `CLICK_TEXT`, `PAGE_PATH`.

## Tags

### GA4 Configuration Tag (page views)

```json
{
  "accountId": "0",
  "containerId": "0",
  "tagId": "1",
  "name": "GA4 Configuration",
  "type": "gaawc",
  "parameter": [
    { "type": "BOOLEAN", "key": "sendPageView", "value": "true" },
    { "type": "BOOLEAN", "key": "enableSendToServerContainer", "value": "false" },
    { "type": "TEMPLATE", "key": "measurementId", "value": "G-XXXXXXXXXX" }
  ],
  "fingerprint": "1700000000001",
  "firingTriggerId": ["2147479553"],
  "tagFiringOption": "ONCE_PER_LOAD",
  "monitoringMetadata": { "type": "MAP" },
  "consentSettings": { "consentStatus": "NOT_SET" }
}
```

**Important:**
- `type` must be `"gaawc"` (GA4 Web Configuration)
- `firingTriggerId: ["2147479553"]` = the built-in "All Pages" trigger. Don't create a custom trigger for this.
- `tagFiringOption` should be `"ONCE_PER_LOAD"` (not `ONCE_PER_EVENT`) — you only want the config tag to fire once per page load
- Replace `G-XXXXXXXXXX` with the real GA4 Measurement ID

### GA4 Event Tag (custom events)

```json
{
  "accountId": "0",
  "containerId": "0",
  "tagId": "2",
  "name": "GA4 Event - Button Click",
  "type": "gaawe",
  "parameter": [
    { "type": "BOOLEAN", "key": "sendEcommerceData", "value": "false" },
    { "type": "TEMPLATE", "key": "eventName", "value": "button_click" },
    {
      "type": "LIST",
      "key": "eventParameters",
      "list": [
        {
          "type": "MAP",
          "map": [
            { "type": "TEMPLATE", "key": "name", "value": "label" },
            { "type": "TEMPLATE", "key": "value", "value": "{{Attr - data-gtm-label}}" }
          ]
        },
        {
          "type": "MAP",
          "map": [
            { "type": "TEMPLATE", "key": "name", "value": "page_path" },
            { "type": "TEMPLATE", "key": "value", "value": "{{Page Path}}" }
          ]
        },
        {
          "type": "MAP",
          "map": [
            { "type": "TEMPLATE", "key": "name", "value": "click_text" },
            { "type": "TEMPLATE", "key": "value", "value": "{{Click Text}}" }
          ]
        }
      ]
    },
    {
      "type": "TAG_REFERENCE",
      "key": "measurementId",
      "value": "GA4 Configuration"
    }
  ],
  "fingerprint": "1700000000002",
  "firingTriggerId": ["3"],
  "tagFiringOption": "ONCE_PER_EVENT",
  "monitoringMetadata": { "type": "MAP" },
  "consentSettings": { "consentStatus": "NOT_SET" }
}
```

**Important:**
- `type` must be `"gaawe"` (GA4 Web Event)
- The `measurementId` parameter uses `TAG_REFERENCE` type pointing to the GA4 config tag **by name** (not by ID)
- `eventParameters` is a `LIST` of `MAP` entries, each with `name` and `value`
- Variable references use double curly braces: `{{Variable Name}}`
- `firingTriggerId` references the trigger that should fire this tag

## Triggers

### Link Click Trigger (for `<a>` tags)

```json
{
  "accountId": "0",
  "containerId": "0",
  "triggerId": "3",
  "name": "Click - CTA Links",
  "type": "LINK_CLICK",
  "filter": [
    {
      "type": "CSS_SELECTOR",
      "parameter": [
        { "type": "TEMPLATE", "key": "arg0", "value": "{{Click Element}}" },
        { "type": "TEMPLATE", "key": "arg1", "value": "[data-gtm-action=\"cta_click\"]" }
      ]
    }
  ],
  "fingerprint": "1700000000003",
  "parameter": [
    { "type": "BOOLEAN", "key": "waitForTags", "value": "false" },
    { "type": "BOOLEAN", "key": "checkValidation", "value": "true" },
    { "type": "BOOLEAN", "key": "waitForTagsTimeout", "value": "2000" }
  ]
}
```

**Important:**
- Use `LINK_CLICK` for `<a>` links and `CLICK` for `<button>` / `<div>` elements
- The `filter` with `CSS_SELECTOR` type matches elements by CSS selector
- `arg0` is always `{{Click Element}}`
- `arg1` is the CSS selector to match
- `checkValidation: true` ensures the click is a valid navigation
- For `CLICK` type triggers, omit `waitForTags` and `checkValidation`

### All Elements Click Trigger (for buttons, divs, etc.)

```json
{
  "accountId": "0",
  "containerId": "0",
  "triggerId": "4",
  "name": "Click - CTA Buttons",
  "type": "CLICK",
  "filter": [
    {
      "type": "CSS_SELECTOR",
      "parameter": [
        { "type": "TEMPLATE", "key": "arg0", "value": "{{Click Element}}" },
        { "type": "TEMPLATE", "key": "arg1", "value": "[data-gtm-action=\"cta_click\"]" }
      ]
    }
  ],
  "fingerprint": "1700000000004"
}
```

### When to use LINK_CLICK vs CLICK

| Element | Trigger Type | Why |
|---------|-------------|-----|
| `<a href="...">` | `LINK_CLICK` | Catches navigation events, supports waitForTags |
| `<button>` | `CLICK` | Regular click, no navigation |
| `<Link>` (Next.js, React Router) | `LINK_CLICK` | Renders as `<a>` in the DOM |
| `<div>`, `<span>` with onClick | `CLICK` | Not a link element |

**If unsure**, use `CLICK` — it catches everything. `LINK_CLICK` is more specific and only fires on actual link clicks.

## Variables

### Auto-Event Variable (reading HTML attributes)

```json
{
  "accountId": "0",
  "containerId": "0",
  "variableId": "1",
  "name": "Attr - data-gtm-label",
  "type": "aev",
  "parameter": [
    { "type": "TEMPLATE", "key": "varType", "value": "ATTRIBUTE" },
    { "type": "TEMPLATE", "key": "attribute", "value": "data-gtm-label" }
  ],
  "fingerprint": "1700000000005"
}
```

**Important:**
- `type` is `"aev"` (Auto-Event Variable)
- `varType` is `"ATTRIBUTE"` to read an HTML attribute
- `attribute` is the name of the HTML attribute (without the `{{}}`)
- Reference this variable in tags as `{{Attr - data-gtm-label}}` (using the `name` field)

### Data Layer Variable

```json
{
  "accountId": "0",
  "containerId": "0",
  "variableId": "2",
  "name": "DLV - custom_value",
  "type": "v",
  "parameter": [
    { "type": "INTEGER", "key": "dataLayerVersion", "value": "2" },
    { "type": "BOOLEAN", "key": "setDefaultValue", "value": "false" },
    { "type": "TEMPLATE", "key": "name", "value": "custom_value" }
  ],
  "fingerprint": "1700000000006"
}
```

Use Data Layer Variables when you need to pass data from JavaScript code:
```js
window.dataLayer.push({ custom_value: "something" });
```

## Complete Minimal Example

A complete, importable file with GA4 + one click event:

```json
{
  "exportFormatVersion": 2,
  "exportTime": "2025-01-01 12:00:00",
  "containerVersion": {
    "path": "accounts/0/containers/0/versions/0",
    "accountId": "0",
    "containerId": "0",
    "containerVersionId": "0",
    "container": {
      "path": "accounts/0/containers/0",
      "accountId": "0",
      "containerId": "0",
      "name": "My Site GTM",
      "publicId": "GTM-XXXXXXX",
      "usageContext": ["WEB"],
      "fingerprint": "1700000000000",
      "tagManagerUrl": "https://tagmanager.google.com/#/container/accounts/0/containers/0/workspaces?apiLink=container"
    },
    "builtInVariable": [
      { "accountId": "0", "containerId": "0", "type": "PAGE_PATH", "name": "Page Path" },
      { "accountId": "0", "containerId": "0", "type": "CLICK_ELEMENT", "name": "Click Element" },
      { "accountId": "0", "containerId": "0", "type": "CLICK_TEXT", "name": "Click Text" }
    ],
    "tag": [
      {
        "accountId": "0", "containerId": "0", "tagId": "1",
        "name": "GA4 Configuration", "type": "gaawc",
        "parameter": [
          { "type": "BOOLEAN", "key": "sendPageView", "value": "true" },
          { "type": "BOOLEAN", "key": "enableSendToServerContainer", "value": "false" },
          { "type": "TEMPLATE", "key": "measurementId", "value": "G-XXXXXXXXXX" }
        ],
        "fingerprint": "1700000000001",
        "firingTriggerId": ["2147479553"],
        "tagFiringOption": "ONCE_PER_LOAD",
        "monitoringMetadata": { "type": "MAP" },
        "consentSettings": { "consentStatus": "NOT_SET" }
      },
      {
        "accountId": "0", "containerId": "0", "tagId": "2",
        "name": "GA4 Event - CTA Click", "type": "gaawe",
        "parameter": [
          { "type": "BOOLEAN", "key": "sendEcommerceData", "value": "false" },
          { "type": "TEMPLATE", "key": "eventName", "value": "cta_click" },
          {
            "type": "LIST", "key": "eventParameters",
            "list": [
              { "type": "MAP", "map": [
                { "type": "TEMPLATE", "key": "name", "value": "label" },
                { "type": "TEMPLATE", "key": "value", "value": "{{Attr - data-gtm-label}}" }
              ]},
              { "type": "MAP", "map": [
                { "type": "TEMPLATE", "key": "name", "value": "page_path" },
                { "type": "TEMPLATE", "key": "value", "value": "{{Page Path}}" }
              ]},
              { "type": "MAP", "map": [
                { "type": "TEMPLATE", "key": "name", "value": "click_text" },
                { "type": "TEMPLATE", "key": "value", "value": "{{Click Text}}" }
              ]}
            ]
          },
          { "type": "TAG_REFERENCE", "key": "measurementId", "value": "GA4 Configuration" }
        ],
        "fingerprint": "1700000000002",
        "firingTriggerId": ["3"],
        "tagFiringOption": "ONCE_PER_EVENT",
        "monitoringMetadata": { "type": "MAP" },
        "consentSettings": { "consentStatus": "NOT_SET" }
      }
    ],
    "trigger": [
      {
        "accountId": "0", "containerId": "0", "triggerId": "3",
        "name": "Click - CTA", "type": "LINK_CLICK",
        "filter": [
          { "type": "CSS_SELECTOR", "parameter": [
            { "type": "TEMPLATE", "key": "arg0", "value": "{{Click Element}}" },
            { "type": "TEMPLATE", "key": "arg1", "value": "[data-gtm-action=\"cta_click\"]" }
          ]}
        ],
        "fingerprint": "1700000000003",
        "parameter": [
          { "type": "BOOLEAN", "key": "waitForTags", "value": "false" },
          { "type": "BOOLEAN", "key": "checkValidation", "value": "true" },
          { "type": "BOOLEAN", "key": "waitForTagsTimeout", "value": "2000" }
        ]
      }
    ],
    "variable": [
      {
        "accountId": "0", "containerId": "0", "variableId": "1",
        "name": "Attr - data-gtm-label", "type": "aev",
        "parameter": [
          { "type": "TEMPLATE", "key": "varType", "value": "ATTRIBUTE" },
          { "type": "TEMPLATE", "key": "attribute", "value": "data-gtm-label" }
        ],
        "fingerprint": "1700000000004"
      }
    ],
    "fingerprint": "1700000000000"
  }
}
```

## Common Mistakes That Break Imports

1. **Missing `container` object** inside `containerVersion` — GTM silently fails
2. **Missing `builtInVariable` array** — triggers that reference Click Element won't work
3. **Missing `fingerprint`** on any object — import fails
4. **Wrong trigger type** — using `CLICK` when you need `LINK_CLICK` (or vice versa)
5. **Missing `monitoringMetadata` and `consentSettings`** on tags — may cause import errors
6. **Referencing a variable that doesn't exist** — e.g., using `{{My Var}}` in a tag but not defining it in the `variable` array
7. **Using tag ID instead of tag name** in `TAG_REFERENCE` — the `value` must be the tag's `name` field, not its `tagId`
8. **`firingTriggerId` as numbers instead of strings** — must be `["3"]` not `[3]`
