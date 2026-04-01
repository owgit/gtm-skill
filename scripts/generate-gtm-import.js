#!/usr/bin/env node

/**
 * GTM Container Import Generator
 *
 * Generates a valid Google Tag Manager container import JSON file.
 *
 * Usage:
 *   node generate-gtm-import.js \
 *     --gtm-id "GTM-XXXXXXX" \
 *     --ga4-id "G-XXXXXXXXXX" \
 *     --events '[{"action":"cta_click","css_selector":"[data-gtm-action=\"cta_click\"]","trigger_type":"LINK_CLICK"}]' \
 *     --container-name "My Site" \
 *     --output gtm-import.json
 */

const fs = require("fs");
const path = require("path");

// --- Parse CLI arguments ---
function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const val = argv[i + 1];
      if (val && !val.startsWith("--")) {
        args[key] = val;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

const args = parseArgs(process.argv);

if (!args["gtm-id"]) {
  console.error("Error: --gtm-id is required (e.g., GTM-XXXXXXX)");
  console.error("");
  console.error("Usage:");
  console.error(
    '  node generate-gtm-import.js --gtm-id "GTM-XXXXXXX" [options]'
  );
  console.error("");
  console.error("Options:");
  console.error('  --ga4-id "G-XXXXXXXXXX"    GA4 Measurement ID');
  console.error("  --events '[...]'           JSON array of events to track");
  console.error('  --container-name "Name"    Container name (default: GTM Container)');
  console.error(
    '  --output path.json         Output file (default: gtm-import.json)'
  );
  console.error("");
  console.error("Event format:");
  console.error("  {");
  console.error('    "action": "cta_click",');
  console.error(
    '    "css_selector": "[data-gtm-action=\\"cta_click\\"]",'
  );
  console.error('    "trigger_type": "LINK_CLICK",  // or "CLICK"');
  console.error(
    '    "label_attr": "data-gtm-label" // optional, default: data-gtm-label'
  );
  console.error("  }");
  process.exit(1);
}

const gtmId = args["gtm-id"];
const ga4Id = args["ga4-id"] || null;
const containerName = args["container-name"] || "GTM Container";
const outputPath = args["output"] || "gtm-import.json";

let events = [];
if (args["events"]) {
  try {
    events = JSON.parse(args["events"]);
  } catch (e) {
    console.error("Error: --events must be valid JSON");
    console.error("  Got:", args["events"]);
    process.exit(1);
  }
}

// --- Build the container ---
const now = Date.now();
const fp = (offset) => String(now + offset);
const timestamp = new Date()
  .toISOString()
  .replace("T", " ")
  .replace(/\.\d+Z$/, "");

// Track which built-in variables we need
const builtInTypes = new Set(["PAGE_PATH"]);
if (events.length > 0) {
  builtInTypes.add("CLICK_ELEMENT");
  builtInTypes.add("CLICK_TEXT");
  builtInTypes.add("PAGE_URL");
  builtInTypes.add("PAGE_HOSTNAME");
  builtInTypes.add("REFERRER");
  builtInTypes.add("EVENT");
  builtInTypes.add("CLICK_CLASSES");
  builtInTypes.add("CLICK_ID");
  builtInTypes.add("CLICK_URL");
}

const builtInNames = {
  PAGE_URL: "Page URL",
  PAGE_HOSTNAME: "Page Hostname",
  PAGE_PATH: "Page Path",
  REFERRER: "Referrer",
  EVENT: "Event",
  CLICK_ELEMENT: "Click Element",
  CLICK_CLASSES: "Click Classes",
  CLICK_ID: "Click ID",
  CLICK_URL: "Click URL",
  CLICK_TEXT: "Click Text",
};

const builtInVariable = [...builtInTypes].map((type) => ({
  accountId: "0",
  containerId: "0",
  type,
  name: builtInNames[type],
}));

// Tags
const tags = [];
let nextTagId = 1;

// GA4 Configuration tag
if (ga4Id) {
  tags.push({
    accountId: "0",
    containerId: "0",
    tagId: String(nextTagId++),
    name: "GA4 Configuration",
    type: "gaawc",
    parameter: [
      { type: "BOOLEAN", key: "sendPageView", value: "true" },
      {
        type: "BOOLEAN",
        key: "enableSendToServerContainer",
        value: "false",
      },
      { type: "TEMPLATE", key: "measurementId", value: ga4Id },
    ],
    fingerprint: fp(1),
    firingTriggerId: ["2147479553"],
    tagFiringOption: "ONCE_PER_LOAD",
    monitoringMetadata: { type: "MAP" },
    consentSettings: { consentStatus: "NOT_SET" },
  });
}

// Triggers and variables
const triggers = [];
const variables = [];
let nextTriggerId = 3; // Start at 3 to avoid conflict with built-in IDs
let nextVariableId = 1;
const createdLabelAttrs = new Set();

for (const event of events) {
  const action = event.action;
  const cssSelector = event.css_selector;
  const triggerType = event.trigger_type || "CLICK";
  const labelAttr = event.label_attr || "data-gtm-label";

  // Create trigger
  const triggerId = String(nextTriggerId++);
  const trigger = {
    accountId: "0",
    containerId: "0",
    triggerId,
    name: `Click - ${action}`,
    type: triggerType,
    filter: [
      {
        type: "CSS_SELECTOR",
        parameter: [
          { type: "TEMPLATE", key: "arg0", value: "{{Click Element}}" },
          { type: "TEMPLATE", key: "arg1", value: cssSelector },
        ],
      },
    ],
    fingerprint: fp(100 + parseInt(triggerId)),
  };

  if (triggerType === "LINK_CLICK") {
    trigger.parameter = [
      { type: "BOOLEAN", key: "waitForTags", value: "false" },
      { type: "BOOLEAN", key: "checkValidation", value: "true" },
      { type: "BOOLEAN", key: "waitForTagsTimeout", value: "2000" },
    ];
  }

  triggers.push(trigger);

  // Create label variable if not already created
  const varName = `Attr - ${labelAttr}`;
  if (!createdLabelAttrs.has(labelAttr)) {
    variables.push({
      accountId: "0",
      containerId: "0",
      variableId: String(nextVariableId++),
      name: varName,
      type: "aev",
      parameter: [
        { type: "TEMPLATE", key: "varType", value: "ATTRIBUTE" },
        { type: "TEMPLATE", key: "attribute", value: labelAttr },
      ],
      fingerprint: fp(200 + nextVariableId),
    });
    createdLabelAttrs.add(labelAttr);
  }

  // Create GA4 event tag
  const eventParams = [
    {
      type: "MAP",
      map: [
        { type: "TEMPLATE", key: "name", value: "label" },
        { type: "TEMPLATE", key: "value", value: `{{${varName}}}` },
      ],
    },
    {
      type: "MAP",
      map: [
        { type: "TEMPLATE", key: "name", value: "page_path" },
        { type: "TEMPLATE", key: "value", value: "{{Page Path}}" },
      ],
    },
    {
      type: "MAP",
      map: [
        { type: "TEMPLATE", key: "name", value: "click_text" },
        { type: "TEMPLATE", key: "value", value: "{{Click Text}}" },
      ],
    },
  ];

  const tagParams = [
    { type: "BOOLEAN", key: "sendEcommerceData", value: "false" },
    { type: "TEMPLATE", key: "eventName", value: action },
    { type: "LIST", key: "eventParameters", list: eventParams },
  ];

  // If GA4 config tag exists, reference it
  if (ga4Id) {
    tagParams.push({
      type: "TAG_REFERENCE",
      key: "measurementId",
      value: "GA4 Configuration",
    });
  }

  tags.push({
    accountId: "0",
    containerId: "0",
    tagId: String(nextTagId++),
    name: `GA4 Event - ${action}`,
    type: "gaawe",
    parameter: tagParams,
    fingerprint: fp(300 + nextTagId),
    firingTriggerId: [triggerId],
    tagFiringOption: "ONCE_PER_EVENT",
    monitoringMetadata: { type: "MAP" },
    consentSettings: { consentStatus: "NOT_SET" },
  });
}

// --- Assemble the container ---
const container = {
  exportFormatVersion: 2,
  exportTime: timestamp,
  containerVersion: {
    path: "accounts/0/containers/0/versions/0",
    accountId: "0",
    containerId: "0",
    containerVersionId: "0",
    container: {
      path: "accounts/0/containers/0",
      accountId: "0",
      containerId: "0",
      name: containerName,
      publicId: gtmId,
      usageContext: ["WEB"],
      fingerprint: fp(0),
      tagManagerUrl:
        "https://tagmanager.google.com/#/container/accounts/0/containers/0/workspaces?apiLink=container",
    },
    builtInVariable,
    tag: tags,
    trigger: triggers,
    variable: variables,
    fingerprint: fp(0),
  },
};

// --- Write output ---
const json = JSON.stringify(container, null, 2);
const outputAbsolute = path.resolve(outputPath);
fs.writeFileSync(outputAbsolute, json, "utf-8");

console.log(`GTM container import file created: ${outputAbsolute}`);
console.log("");
console.log("Summary:");
console.log(`  Container: ${containerName} (${gtmId})`);
if (ga4Id) console.log(`  GA4 Measurement ID: ${ga4Id}`);
console.log(`  Tags: ${tags.length}`);
console.log(`  Triggers: ${triggers.length}`);
console.log(`  Variables: ${variables.length}`);
console.log("");
console.log("Next steps:");
console.log("  1. Go to https://tagmanager.google.com");
console.log("  2. Open your container → Admin → Import Container");
console.log(`  3. Upload ${outputPath}`);
console.log('  4. Choose "Merge" → "Overwrite conflicting"');
console.log("  5. Submit/publish the container");
