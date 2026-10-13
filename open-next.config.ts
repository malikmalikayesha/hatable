import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page in Hatable is rendered per request, so no incremental cache is configured.
export default defineCloudflareConfig({});
