// default open-next.config.ts file created by @opennextjs/cloudflare
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
	incrementalCache: r2IncrementalCache,
	// Rebuilds a cached page in the background once its `revalidate` time has passed
	// (60s, set in src/app/(site)/layout.tsx). Without a queue the default is a no-op,
	// so prerendered pages would never refresh. Uses the existing WORKER_SELF_REFERENCE
	// binding in wrangler.jsonc; no extra Cloudflare resources needed.
	//
	// Not configured: a tag cache. Without one, revalidatePath() on CMS publish has no
	// effect in production, so edits show up on the 60s timer instead of instantly.
	// Adding d1NextTagCache or kvNextTagCache (needs a D1 database / KV namespace)
	// would make publishing instant.
	queue: memoryQueue,
});
