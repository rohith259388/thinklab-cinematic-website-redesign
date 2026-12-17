import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import doShardedTagCache from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";

// Rendered pages live in Workers KV (shared by all regions) with a copy in each region's
// own cache. The regional copy is faster, and it keeps pages cached when the free plan's
// 1,000 KV writes a day run out. Publishes still apply to it: the tag cache is checked on
// every hit. No background refresh from KV, which could put an older KV copy back.
const incrementalCache = withRegionalCache(kvIncrementalCache, {
	mode: "long-lived",
	shouldLazilyUpdateOnCacheHit: false,
});
// The deploy uploads the build's prerendered pages when it recognises the cache by name.
// They must not be uploaded: the GitHub build has no database, so they hold the old
// content bundled in the repo (and cost ~100 KV writes per deploy). Under another name
// they are skipped, and each page is rendered from the CMS on its first visit.
incrementalCache.name = "thinklab-kv-regional";

export default defineCloudflareConfig({
	incrementalCache,
	// Answer cached pages before the Next.js server is loaded: loading it alone can use up the
	// free plan's 10ms of CPU (see cloudflare-worker.mjs).
	enableCacheInterception: true,
	// Rebuilds a cached page in the background once its `revalidate` time has passed
	// (6 hours, set in src/app/(site)/layout.tsx; CMS publishes refresh pages at once).
	queue: memoryQueue,
	// Records CMS publishes (revalidatePath) so cached pages are rebuilt. In a Durable
	// Object, not KV: KV writes fail once the daily limit is reached, and publishes then
	// silently never appeared. One copy per region, so the check is quick everywhere.
	tagCache: doShardedTagCache({
		baseShardSize: 1,
		regionalCache: true,
		regionalCacheTtlSec: 5,
		regionalCacheDangerouslyPersistMissingTags: true,
		shardReplication: {
			numberOfSoftReplicas: 1,
			numberOfHardReplicas: 1,
			regionalReplication: { defaultRegion: "apac" },
		},
	}),
});
