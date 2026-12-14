// default open-next.config.ts file created by @opennextjs/cloudflare
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import kvNextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/kv-next-tag-cache";

export default defineCloudflareConfig({
	incrementalCache: kvIncrementalCache,
	// Rebuilds a cached page in the background once its `revalidate` time has passed
	// (6 hours, set in src/app/(site)/layout.tsx; CMS publishes refresh pages at once). Without a queue the default is a no-op,
	// so prerendered pages would never refresh. Uses the existing WORKER_SELF_REFERENCE
	// binding in wrangler.jsonc; no extra Cloudflare resources needed.
	queue: memoryQueue,
	// Tag cache: makes revalidatePath() on CMS publish actually invalidate cached pages
	// (without it, detail pages kept serving old HTML/images until a background refresh).
	// Binding NEXT_TAG_CACHE_KV in wrangler.jsonc; KV is eventually consistent, so a
	// publish can take up to ~60s to show at every edge.
	tagCache: kvNextTagCache,
});
