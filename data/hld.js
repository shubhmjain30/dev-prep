window.QB = window.QB || [];
window.QB.push({
  id: 'hld', title: 'HLD (System Design)', icon: '🏗️', order: 11,
  sections: [
    { title: 'Fundamentals & Building Blocks', questions: [
      { id: 'hld-1', q: 'How do you approach a system design interview? Walk through your framework.', a: `<p>Use a time-boxed framework for a 45–60 minute interview. The interviewer is grading structure, tradeoff reasoning, and communication more than any single "correct" architecture.</p>
<ol>
<li><strong>Requirements (5–8 min):</strong> Split into functional ("users can post, follow, view feed") and non-functional (scale, latency targets like p99 &lt; 200ms, availability 99.9% vs 99.99%, consistency needs, read/write ratio). Ask clarifying questions: DAU? Global or regional? Mobile or web? This is where you scope aggressively — say "I'll focus on the feed, and treat auth as a solved box."</li>
<li><strong>Back-of-envelope estimation (3–5 min):</strong> QPS (average and peak, usually peak = 2–3× average), storage per year, bandwidth, cache memory. Only compute numbers you will actually use to make decisions later.</li>
<li><strong>API design (5 min):</strong> 3–6 key endpoints with request/response shapes, pagination, idempotency keys where relevant.</li>
<li><strong>Data model (5 min):</strong> Core entities, which database family and why, primary keys and the 1–2 indexes that matter.</li>
<li><strong>High-level architecture (10 min):</strong> Draw client → CDN → LB → stateless services → cache → DB → async queue → workers. Narrate a read path and a write path end to end.</li>
<li><strong>Deep dives (15 min):</strong> Pick 2–3 hardest problems (fan-out, hot keys, ordering, consistency) — or let the interviewer pick. This is where senior signal lives.</li>
<li><strong>Bottlenecks &amp; wrap-up (5 min):</strong> Single points of failure, monitoring, what breaks at 10× scale, what you would build first.</li>
</ol>
<p><strong>Behaviors that distinguish strong candidates:</strong> driving the conversation instead of waiting for prompts; quantifying decisions ("100M reads/day is ~1,200 QPS avg, ~3,500 peak — one Postgres replica set handles that, so no sharding yet"); explicitly naming tradeoffs ("push fan-out gives fast reads but write amplification for celebrities"); and revisiting requirements when the design changes ("this makes the feed eventually consistent — acceptable per our requirement").</p>
<p><strong>Anti-patterns:</strong> jumping straight to microservices and Kafka, memorized architectures that don't match the stated scale, silence while drawing, and never committing to a choice.</p>`, difficulty: 'medium', tags: ['interview-framework', 'fundamentals'] },
      { id: 'hld-2', q: 'What latency numbers should every engineer know, and how do you do back-of-envelope estimation? Work an example.', a: `<h4>Latency numbers (2020s-era, order of magnitude is what matters)</h4>
<table><tr><th>Operation</th><th>Latency</th></tr>
<tr><td>L1 cache reference</td><td>~1 ns</td></tr>
<tr><td>Main memory reference</td><td>~100 ns</td></tr>
<tr><td>Compress 1 KB (snappy)</td><td>~10 µs</td></tr>
<tr><td>Read 1 MB sequentially from RAM</td><td>~250 µs</td></tr>
<tr><td>SSD random read</td><td>~100–150 µs</td></tr>
<tr><td>Read 1 MB sequentially from SSD</td><td>~1 ms</td></tr>
<tr><td>Round trip within same datacenter</td><td>~0.5 ms</td></tr>
<tr><td>HDD seek</td><td>~10 ms</td></tr>
<tr><td>Round trip US coast-to-coast</td><td>~60–70 ms</td></tr>
<tr><td>Round trip cross-continent (CA→EU)</td><td>~150 ms</td></tr>
</table>
<p><strong>Rules of thumb:</strong> memory is ~1000× faster than SSD, SSD ~100× faster than disk seek; a cross-region hop costs more than hundreds of in-DC calls; 1 day ≈ 86,400 s (round to 100k for math); 1M requests/day ≈ 12 QPS.</p>
<h4>Worked example: photo-sharing app, 100M DAU</h4>
<ol>
<li><strong>Write QPS:</strong> 10% of users post 1 photo/day → 10M photos/day ≈ 10M / 100k s = 100 QPS average, ~300 QPS peak (3×). Trivially small — one service tier.</li>
<li><strong>Read QPS:</strong> each user views 50 photos/day → 5B views/day ≈ 50,000 QPS avg, ~150k peak. Now CDN and caching dominate the design.</li>
<li><strong>Storage:</strong> 10M photos/day × 2 MB average = 20 TB/day ≈ 7.3 PB/year → object storage, not a database. Metadata: 10M rows/day × 500 bytes = 5 GB/day ≈ 1.8 TB/year — fits a modest sharded DB.</li>
<li><strong>Bandwidth:</strong> 150k peak reads/s × 200 KB (resized image) = 30 GB/s egress → CDN is mandatory, origin should serve only cache misses (&lt;10%).</li>
<li><strong>Cache sizing:</strong> 80/20 rule — cache 20% of daily reads' metadata: 5B × 0.2 × 500 B = 500 GB → a small Redis cluster.</li>
</ol>
<p>The point of estimation is <em>decisions</em>: 100 write QPS means "no Kafka needed for ingest"; 7 PB/year means "S3 + CDN"; 50k read QPS means "cache-first read path."</p>`, difficulty: 'medium', tags: ['estimation', 'latency', 'capacity-planning'] },
      { id: 'hld-3', q: 'Vertical vs horizontal scaling — tradeoffs and when to use each?', a: `<p><strong>Vertical scaling (scale up):</strong> bigger machine — more CPU, RAM, faster disks. <strong>Horizontal scaling (scale out):</strong> more machines behind a load balancer or shard router.</p>
<table><tr><th>Dimension</th><th>Vertical</th><th>Horizontal</th></tr>
<tr><td>Complexity</td><td>None — same code</td><td>High — LB, state distribution, data partitioning</td></tr>
<tr><td>Ceiling</td><td>Hard limit (~24 TB RAM, 448 vCPU on the largest cloud instances)</td><td>Effectively unlimited</td></tr>
<tr><td>Availability</td><td>Single point of failure; restart = downtime</td><td>Survives node loss; rolling deploys</td></tr>
<tr><td>Cost curve</td><td>Superlinear at the high end</td><td>Roughly linear with commodity hardware</td></tr>
<tr><td>Consistency</td><td>Trivial (one node)</td><td>Hard (replication, partitions)</td></tr>
</table>
<p><strong>Practical guidance:</strong> scale up first — it is astonishing how far one big box goes. A single modern Postgres instance comfortably serves 10k–50k QPS with proper indexing; Stack Overflow famously ran on a handful of servers while serving billions of page views/month. Move horizontal when: (1) you hit the hardware ceiling, (2) you need availability beyond one machine/AZ, or (3) cost of the next size up exceeds two smaller nodes.</p>
<p><strong>Order of operations in real systems:</strong> stateless app tier scales horizontally almost for free (put N copies behind an LB) — do that early. Databases scale up first, then add read replicas, then cache, and shard only as a last resort because sharding permanently taxes every future query (cross-shard joins, resharding, hot spots).</p>`, difficulty: 'easy', tags: ['scaling', 'fundamentals'] },
      { id: 'hld-4', q: 'Explain load balancers: L4 vs L7, balancing algorithms, and health checks.', a: `<p>A load balancer distributes traffic across backend instances, providing scalability (add nodes), availability (route around failures), and a stable entry point.</p>
<h4>L4 vs L7</h4>
<table><tr><th></th><th>L4 (transport)</th><th>L7 (application)</th></tr>
<tr><td>Operates on</td><td>IP + TCP/UDP port; forwards packets, often via NAT/DSR</td><td>Full HTTP request: path, headers, cookies, gRPC method</td></tr>
<tr><td>Capabilities</td><td>Very fast (millions of conns), protocol-agnostic</td><td>Path routing (/api → service A), TLS termination, retries, sticky sessions, compression, WAF</td></tr>
<tr><td>Cost</td><td>Minimal CPU</td><td>Parses every request; TLS termination costs CPU</td></tr>
<tr><td>Examples</td><td>AWS NLB, IPVS, HAProxy (TCP mode)</td><td>AWS ALB, Nginx, Envoy, HAProxy (HTTP mode)</td></tr>
</table>
<p>Big systems often layer both: anycast/DNS → L4 (raw throughput, static IPs) → L7 (routing intelligence) → services.</p>
<h4>Algorithms</h4>
<ul>
<li><strong>Round robin:</strong> rotate through backends. Fine for homogeneous, short requests.</li>
<li><strong>Weighted round robin:</strong> account for different instance sizes or canary deploys (send 5% to new version).</li>
<li><strong>Least connections:</strong> route to the backend with fewest active connections — better when request durations vary widely.</li>
<li><strong>Least response time / latency-aware (e.g. EWMA in Envoy):</strong> route to the currently fastest backend.</li>
<li><strong>Consistent hashing / IP hash:</strong> same client (or key) → same backend; needed for cache locality or sticky state.</li>
<li><strong>Power of two choices:</strong> pick two random backends, choose the less loaded — near-optimal with tiny coordination cost; widely used at scale.</li>
</ul>
<h4>Health checks</h4>
<ul>
<li><strong>Passive:</strong> observe real traffic — eject a backend after N consecutive 5xx/timeouts (outlier detection).</li>
<li><strong>Active:</strong> probe an endpoint (e.g. GET /healthz every 5s; unhealthy after 3 failures, healthy after 2 successes). Distinguish <strong>liveness</strong> (process is up — restart if not) from <strong>readiness</strong> (can serve traffic — has DB connection, cache warm; remove from rotation if not).</li>
</ul>
<p><strong>Gotcha worth mentioning:</strong> health checks that call the database can cause cascading removal of all backends during a brief DB blip — keep readiness checks about the instance itself, and fail open when every backend looks unhealthy (panic threshold in Envoy).</p>`, difficulty: 'medium', tags: ['load-balancing', 'networking'] },
      { id: 'hld-5', q: 'Reverse proxy vs load balancer vs API gateway — what is the difference?', a: `<p>These overlap heavily (one Nginx or Envoy process can play all three roles); the distinction is <em>purpose</em>, not software.</p>
<table><tr><th>Component</th><th>Primary job</th><th>Typical features</th></tr>
<tr><td><strong>Reverse proxy</strong></td><td>Sit in front of servers, forward client requests to them</td><td>TLS termination, compression, caching static content, hiding internal topology, request buffering (protecting slow backends from slow clients)</td></tr>
<tr><td><strong>Load balancer</strong></td><td>Distribute traffic across many identical backends</td><td>Balancing algorithms, health checks, failover, session affinity</td></tr>
<tr><td><strong>API gateway</strong></td><td>Single managed entry point for APIs, usually in microservices</td><td>Authentication/JWT validation, rate limiting and quotas, request routing to many different services, request/response transformation, API versioning, usage analytics, developer keys</td></tr>
</table>
<p><strong>Mental model:</strong> a load balancer is a reverse proxy specialized for distribution; an API gateway is a reverse proxy specialized for API management. All reverse-proxy traffic flows client → proxy → backend, versus a <em>forward</em> proxy which sits on the client side (corporate proxies, VPNs) and hides clients from servers.</p>
<p><strong>Typical layered deployment:</strong></p>
<ol>
<li>CDN edge (also a reverse proxy) handles static assets and absorbs traffic.</li>
<li>L4/L7 load balancer spreads across gateway instances.</li>
<li>API gateway authenticates, rate-limits, and routes /users → user-service, /orders → order-service.</li>
<li>Optionally, a service mesh sidecar (Envoy) proxies service-to-service calls inside.</li>
</ol>
<p><strong>When asked which to add:</strong> a monolith behind one Nginx needs nothing more; the gateway earns its complexity once you have multiple services and cross-cutting concerns (auth, limits, billing) you refuse to duplicate in each one. Examples: Nginx/HAProxy (proxy/LB), Kong, Apigee, AWS API Gateway, Zuul (gateways).</p>`, difficulty: 'easy', tags: ['api-gateway', 'networking', 'proxy'] },
      { id: 'hld-6', q: 'What happens during DNS resolution when you type a URL?', a: `<p>DNS translates a hostname (api.example.com) into IP addresses. Resolution flow for an uncached name:</p>
<ol>
<li><strong>Client caches:</strong> browser cache → OS resolver cache → /etc/hosts. Hit at any level ends the lookup (often &lt;1 ms).</li>
<li><strong>Recursive resolver:</strong> the OS asks its configured resolver (ISP, or public like 1.1.1.1 / 8.8.8.8). If cached there, done (~1–20 ms).</li>
<li><strong>Root nameservers:</strong> resolver asks one of the 13 root server clusters (anycast, hundreds of instances) — "who handles .com?" → referral to TLD servers.</li>
<li><strong>TLD nameservers:</strong> ".com" servers reply with the <strong>authoritative nameservers</strong> for example.com (set via your registrar, hosted by Route 53, Cloudflare, etc.).</li>
<li><strong>Authoritative nameserver:</strong> returns the actual record. Full cold lookup: ~50–200 ms; that is why caching exists at every layer.</li>
</ol>
<h4>Record types you should know</h4>
<ul>
<li><strong>A / AAAA:</strong> name → IPv4 / IPv6 address.</li>
<li><strong>CNAME:</strong> alias to another name (www → example.com). Cannot exist at the zone apex.</li>
<li><strong>NS:</strong> delegates to authoritative nameservers. <strong>MX:</strong> mail. <strong>TXT:</strong> verification, SPF/DKIM.</li>
</ul>
<h4>System-design relevance</h4>
<ul>
<li><strong>TTL tradeoff:</strong> long TTL (hours) = fewer lookups but slow failover; short TTL (30–60 s) enables fast traffic shifting but more resolver load. Note many resolvers ignore very low TTLs.</li>
<li><strong>DNS-based load balancing:</strong> return multiple A records (round robin), or smart answers — GeoDNS routes users to the nearest region; Route 53 supports weighted, latency-based, and failover policies with health checks.</li>
<li><strong>Anycast:</strong> same IP announced from many locations; BGP routes each user to the nearest — how CDNs and public resolvers get global low latency without DNS tricks.</li>
<li><strong>Caveat:</strong> DNS failover is slow and coarse (client caches disobey you), so use it for region-level routing and keep instance-level failover at the load balancer.</li>
</ul>`, difficulty: 'easy', tags: ['dns', 'networking'] },
      { id: 'hld-7', q: 'How does a CDN work? Push vs pull, edge caching, and the life of a request.', a: `<p>A CDN is a geographically distributed fleet of reverse-proxy caches (points of presence, PoPs) that serves content from near the user, cutting latency (150 ms cross-continent → 10–30 ms to a local edge) and offloading your origin (often 90%+ of static traffic).</p>
<h4>Life of a request</h4>
<ol>
<li>User requests cdn.example.com/logo.png. DNS (GeoDNS) or anycast routing sends them to the nearest PoP — e.g. Mumbai for an Indian user.</li>
<li>The edge checks its cache using a cache key (URL + selected headers/query params).</li>
<li><strong>Hit:</strong> served directly, ~10–30 ms, origin never touched.</li>
<li><strong>Miss:</strong> edge fetches from a <strong>shield/parent tier</strong> (regional cache) if configured, else from origin, stores it per Cache-Control/TTL rules, then responds. Subsequent users in that region hit the edge.</li>
<li><strong>Request collapsing:</strong> if 1,000 users miss simultaneously, a good CDN sends one origin fetch and fans the response out — protecting the origin from stampedes.</li>
</ol>
<h4>Pull vs push</h4>
<table><tr><th></th><th>Pull (origin pull)</th><th>Push</th></tr>
<tr><td>How</td><td>CDN fetches lazily on first miss</td><td>You upload content to the CDN/storage ahead of time</td></tr>
<tr><td>Best for</td><td>Long-tail, frequently changing content; most websites</td><td>Large files with predictable demand (video segments, game patches, software releases)</td></tr>
<tr><td>First user</td><td>Pays the miss penalty</td><td>Fast — already at the edge</td></tr>
<tr><td>Ops burden</td><td>Minimal — set headers correctly</td><td>You manage uploads, expiry, storage cost at edges</td></tr>
</table>
<p>Most real systems use pull with correct Cache-Control headers, plus pre-warming for known launches.</p>
<h4>What else to know</h4>
<ul>
<li><strong>Invalidation:</strong> purge APIs are slow/limited — prefer <strong>versioned URLs</strong> (app.3f9c2.js, immutable, cache 1 year) so you never purge; keep HTML at short TTL.</li>
<li><strong>Dynamic content:</strong> CDNs also proxy APIs — no caching, but TLS terminates at the edge and requests ride the CDN's optimized backbone to origin, saving 1–2 round trips of handshake latency.</li>
<li><strong>Edge compute:</strong> Cloudflare Workers / Lambda@Edge run logic (auth, A/B, rewrites) at the PoP.</li>
</ul>`, difficulty: 'medium', tags: ['cdn', 'caching', 'networking'] },
      { id: 'hld-8', q: 'Stateless vs stateful services — why does statelessness matter for scaling?', a: `<p>A <strong>stateless service</strong> keeps no client-specific data between requests — every request carries (or references) everything needed to serve it. A <strong>stateful service</strong> holds data tied to a client or session in local memory/disk (websocket connections, game servers, shopping cart in RAM).</p>
<h4>Why stateless wins for the app tier</h4>
<ul>
<li><strong>Any instance can serve any request</strong> → simple round-robin load balancing, no sticky sessions.</li>
<li><strong>Elastic scaling:</strong> add/remove instances freely; autoscaling and spot instances become safe.</li>
<li><strong>Failure is cheap:</strong> a crashed instance loses nothing; the LB just routes elsewhere. Deploys are rolling restarts.</li>
</ul>
<p><strong>The trick:</strong> state does not disappear — it moves to purpose-built shared stores. Session data → Redis or a signed cookie/JWT; files → object storage; caches → Redis/Memcached; durable data → the database. The app tier becomes pure compute.</p>
<h4>When state in the service is unavoidable</h4>
<ul>
<li><strong>Long-lived connections</strong> (websockets/chat): the TCP connection itself is state. Handle with a connection-gateway tier plus a registry (user → gateway node) or pub/sub so any node can reach any user.</li>
<li><strong>Heavy in-memory working sets</strong> (game servers, real-time collaboration sessions): use consistent hashing to pin a session/document to a node, plus snapshotting for recovery.</li>
<li><strong>Databases and caches</strong> are inherently stateful — that is exactly why they are the hard part of every design (replication, failover, partitioning).</li>
</ul>
<p><strong>Sticky sessions</strong> (LB routes a user to the same instance via cookie) are a middle ground — they make legacy in-memory-session apps work, but hurt load distribution, break on instance death, and complicate deploys. Treat them as a migration crutch, not a design goal.</p>
<p><strong>Interview line:</strong> "I'll keep the service tier stateless so it scales horizontally behind the LB, and push all state into Redis/Postgres/S3 — the design discussion then centers on scaling those stores."</p>`, difficulty: 'easy', tags: ['stateless', 'scaling', 'architecture'] },
      { id: 'hld-9', q: 'Explain consistent hashing: the ring, virtual nodes, and why it matters.', a: `<p><strong>Problem:</strong> distributing keys across N cache/DB nodes with naive <code>hash(key) % N</code> means changing N remaps almost <em>every</em> key — adding one node to a 10-node cache invalidates ~90% of entries, stampeding your database.</p>
<h4>The ring</h4>
<ol>
<li>Imagine the hash space (e.g. 0 to 2^32−1) bent into a circle.</li>
<li>Each node is hashed (by id/IP) onto positions on the ring.</li>
<li>Each key is hashed onto the ring and assigned to the <strong>first node clockwise</strong> from it.</li>
<li><strong>Add a node:</strong> it takes over only the arc between it and its counter-clockwise neighbor — on average just K/N keys move (1/N of the data), not all of them.</li>
<li><strong>Remove a node:</strong> its arc falls to its clockwise successor; everyone else is untouched.</li>
</ol>
<h4>Virtual nodes (vnodes)</h4>
<p>With few physical nodes, random ring positions are lumpy — one node may own 3× the arc of another, and when a node dies its <em>entire</em> load lands on a single successor. Fix: hash each physical node to 100–1,000 points on the ring ("node-A#1…#256"). Benefits:</p>
<ul>
<li><strong>Even distribution:</strong> variance in load drops with more vnodes (Cassandra defaults to 256 tokens/node).</li>
<li><strong>Smooth failover:</strong> a dead node's many small arcs spread across all survivors instead of one.</li>
<li><strong>Heterogeneous hardware:</strong> give a 2× machine 2× the vnodes.</li>
</ul>
<h4>Where it is used</h4>
<ul>
<li><strong>Distributed caches:</strong> Memcached client libraries (ketama), Redis Cluster (a variant: 16,384 fixed hash slots assigned to nodes — same idea with a precomputed ring).</li>
<li><strong>Databases:</strong> DynamoDB, Cassandra, Riak partition data this way.</li>
<li><strong>Load balancers:</strong> consistent-hash routing for cache affinity (Envoy ring hash, Maglev hashing at Google).</li>
<li><strong>Replication:</strong> store each key on its node plus the next R−1 clockwise nodes.</li>
</ul>
<p><strong>Limits:</strong> it balances <em>key ownership</em>, not <em>traffic</em> — a hot key still overloads one node (solve with key salting or local caching); membership changes still require data movement, just 1/Nth as much; and clients must share a consistent view of the ring (via config service or gossip).</p>
<p><strong>Interview insight:</strong> bring this up unprompted the moment your design shards a cache or a DB — "I'll use consistent hashing with virtual nodes so scaling from 10 to 11 nodes moves ~9% of keys instead of ~91%." Quantifying that delta is the senior-level detail.</p>`, difficulty: 'hard', tags: ['consistent-hashing', 'partitioning', 'distributed-systems'] }
    ]},
    { title: 'Databases & Storage', questions: [
      { id: 'hld-10', q: 'SQL vs NoSQL — give a real decision framework, not a slogan.', a: `<p>Start from the default: <strong>use a relational database (Postgres/MySQL) unless a specific requirement forces otherwise.</strong> SQL gives you ACID transactions, joins, ad-hoc queries, mature tooling, and — with replicas and caching — handles the vast majority of workloads (tens of thousands of QPS, terabytes of data).</p>
<h4>Signals that justify NoSQL</h4>
<table><tr><th>Requirement</th><th>Choice</th><th>Why</th></tr>
<tr><td>Write throughput or dataset beyond one node's comfort (100k+ writes/s, 10s of TB hot data), simple key-based access</td><td>Wide-column / KV (Cassandra, DynamoDB)</td><td>Built-in partitioning + leaderless/multi-leader replication; predictable single-digit-ms reads at any scale</td></tr>
<tr><td>Flexible/heterogeneous documents, entity fetched as a whole</td><td>Document (MongoDB)</td><td>Schema-per-document; data locality — read one document instead of joining 6 tables</td></tr>
<tr><td>Sub-ms latency, ephemeral data</td><td>In-memory KV (Redis)</td><td>RAM speed; rich data structures</td></tr>
<tr><td>Relationship traversal (fraud rings, social graphs, 3+ hop queries)</td><td>Graph (Neo4j)</td><td>Joins of depth N are O(edges traversed), not exploding join tables</td></tr>
<tr><td>Full-text search, relevance ranking</td><td>Search engine (Elasticsearch)</td><td>Inverted index</td></tr>
<tr><td>Time-stamped metrics at high ingest</td><td>TSDB (InfluxDB, Timestream)</td><td>Compression + time-bucketed layout</td></tr>
</table>
<h4>Questions to ask in the interview</h4>
<ol>
<li><strong>Do I need multi-row transactions and constraints?</strong> Banking, inventory, orders → SQL (or spend heavily to fake it).</li>
<li><strong>What are the access patterns?</strong> NoSQL demands you know your queries up front (you model tables around queries in DynamoDB/Cassandra); SQL tolerates unknown future queries.</li>
<li><strong>What consistency does the product need?</strong> Eventual consistency is fine for likes; not for account balances.</li>
<li><strong>What scale, really?</strong> Compute it. 5k QPS does not need Cassandra.</li>
</ol>
<p><strong>Nuances worth voicing:</strong> the categories blur — Postgres has JSONB and full-text search; DynamoDB has transactions; NewSQL (Spanner, CockroachDB) offers SQL semantics with horizontal scale at the cost of latency/complexity. Polyglot persistence is normal: Postgres as source of truth, Redis for cache, Elasticsearch for search — fed by CDC, with the caveat that every extra store adds a consistency boundary you must manage.</p>`, difficulty: 'medium', tags: ['sql', 'nosql', 'database-selection'] },
      { id: 'hld-11', q: 'Database indexing internals: B-tree vs LSM-tree — how do they work and when do you pick each?', a: `<h4>B-tree (Postgres, MySQL/InnoDB, SQL Server)</h4>
<ul>
<li>Balanced tree of fixed-size pages (typically 4–16 KB). Internal pages hold sorted keys + child pointers; leaves hold rows (clustered index) or row pointers.</li>
<li>Fan-out is huge (hundreds of children/page), so height stays 3–4 even for billions of rows → a point lookup costs 3–4 page reads, mostly cached: ~100 µs on SSD, µs when hot.</li>
<li><strong>Writes are in-place:</strong> find the leaf, modify it (plus a write-ahead log entry for crash safety). Random writes → random I/O; page splits under heavy insert.</li>
<li>Ranges are natural: leaves are sorted and linked — scan sequentially.</li>
</ul>
<h4>LSM-tree (Cassandra, RocksDB, LevelDB, HBase; ScyllaDB)</h4>
<ol>
<li>Write goes to an in-memory sorted structure (<strong>memtable</strong>) + append-only commit log — sequential I/O, extremely fast.</li>
<li>When full (say 64 MB), the memtable is flushed to disk as an immutable sorted file (<strong>SSTable</strong>).</li>
<li><strong>Compaction</strong> merges SSTables in the background, discarding overwritten/deleted entries (tombstones).</li>
<li>Reads check memtable → recent SSTables → older ones; <strong>Bloom filters</strong> per SSTable (~1% false positive at 10 bits/key) skip files that definitely lack the key.</li>
</ol>
<h4>Tradeoffs</h4>
<table><tr><th></th><th>B-tree</th><th>LSM-tree</th></tr>
<tr><td>Write throughput</td><td>Good</td><td>Excellent (sequential I/O; often 5–10× for random writes)</td></tr>
<tr><td>Read latency</td><td>Predictable, strong for point + range</td><td>More variable (may touch several SSTables); mitigated by Bloom filters + caching</td></tr>
<tr><td>Space</td><td>Fragmentation in pages</td><td>Temporarily duplicated data until compaction; better compression (immutable sorted runs)</td></tr>
<tr><td>Amplification</td><td>Write amplification from page rewrites</td><td>Write amplification from compaction (10–30×); can throttle foreground work</td></tr>
<tr><td>Transactions</td><td>Mature locking/MVCC</td><td>Harder; most LSM stores offer limited transactions</td></tr>
</table>
<p><strong>Pick B-tree</strong> for read-heavy/mixed OLTP with transactions — the default. <strong>Pick LSM</strong> for write-heavy workloads: ingestion pipelines, event logs, messaging history, metrics — anywhere writes dominate and slightly costlier reads are acceptable.</p>
<p><strong>Interview insight:</strong> when your design writes far more than it reads (chat messages, telemetry, feeds), name the storage engine: "write path is append-heavy, so a Cassandra/RocksDB-style LSM store fits; Bloom filters keep read amplification tolerable." Tying workload shape to on-disk structure is a strong senior signal.</p>`, difficulty: 'hard', tags: ['indexing', 'b-tree', 'lsm-tree', 'storage-engines'] },
      { id: 'hld-12', q: 'Database replication: sync vs async, leader-follower vs multi-leader, failover, and replication lag problems.', a: `<h4>Why replicate</h4>
<p>Availability (survive node/AZ loss), read scaling (spread reads over replicas), and latency (replica near the user).</p>
<h4>Sync vs async</h4>
<ul>
<li><strong>Synchronous:</strong> leader waits for the follower's ack before confirming the write. Zero data loss on failover, but each write pays a network round trip and a stalled replica stalls all writes. Common compromise: <strong>semi-sync</strong> — one sync follower, rest async; or quorum (ack from majority).</li>
<li><strong>Asynchronous:</strong> leader confirms immediately, streams changes later. Fast, but a leader crash can lose the last seconds of acknowledged writes (RPO &gt; 0), and followers serve stale reads.</li>
</ul>
<h4>Topologies</h4>
<ul>
<li><strong>Leader-follower (primary-replica):</strong> all writes to one leader; followers replay its log (WAL/binlog). Simple, no write conflicts — the default (Postgres, MySQL, MongoDB, Redis).</li>
<li><strong>Multi-leader:</strong> a leader per region accepting local writes, replicating to each other. Lower write latency globally and region-failure tolerance, but concurrent writes to the same row <strong>conflict</strong> — you need resolution: last-write-wins (data loss risk), CRDTs, or app-level merge. Use only when geo-local writes are a hard requirement.</li>
<li><strong>Leaderless (Dynamo-style, Cassandra):</strong> write to N replicas, succeed on W acks; read R replicas. W + R &gt; N gives read-your-write overlap. Tunable consistency, no failover pause, but sloppy edge cases (read repair, hinted handoff).</li>
</ul>
<h4>Failover (leader-follower)</h4>
<ol>
<li>Detect leader death (missed heartbeats for, say, 10–30 s — too aggressive causes flapping on GC pauses).</li>
<li>Elect the most up-to-date follower (consensus via Raft, or an orchestrator like Patroni).</li>
<li>Repoint clients (DNS/proxy/config). Risks: <strong>split brain</strong> (two leaders — fence the old one), and lost writes if the promoted follower was behind an async leader.</li>
</ol>
<h4>Replication lag problems and fixes</h4>
<ul>
<li><strong>Read-your-own-writes:</strong> user updates profile, refresh shows old data. Fix: read the user's own data from the leader, or pin reads to leader for N seconds after their write, or track LSN/timestamp and wait for the replica to catch up.</li>
<li><strong>Monotonic reads:</strong> successive reads hit different replicas, time appears to go backwards. Fix: session affinity — hash user → replica.</li>
<li><strong>Causal anomalies:</strong> answer visible before the question it replies to. Fix: causal consistency mechanisms or single-partition ordering.</li>
</ul>
<p>Typical async lag is milliseconds, but spikes to seconds/minutes under load — always ask whether each read path tolerates that.</p>`, difficulty: 'medium', tags: ['replication', 'failover', 'consistency'] },
      { id: 'hld-13', q: 'Sharding and partitioning: strategies, hotspots, resharding, and cross-shard queries.', a: `<p>Sharding splits data across independent database nodes when one machine cannot hold the write load or dataset. It is powerful and expensive — every future query pays for it — so establish first that replicas + caching are insufficient.</p>
<h4>Strategies</h4>
<table><tr><th>Strategy</th><th>How</th><th>Pros</th><th>Cons</th></tr>
<tr><td><strong>Hash</strong></td><td>shard = hash(key) mod N, or consistent hashing</td><td>Even distribution</td><td>Range queries scatter to all shards; resharding moves data</td></tr>
<tr><td><strong>Range</strong></td><td>Contiguous key ranges (A–F, G–M…) or time ranges</td><td>Efficient range scans; easy splits</td><td>Hotspots — newest time range takes all writes; skewed key popularity</td></tr>
<tr><td><strong>Geo / entity</strong></td><td>By region or tenant</td><td>Data locality, compliance (EU data in EU), tenant isolation</td><td>Uneven region/tenant sizes; cross-region queries</td></tr>
<tr><td><strong>Directory</strong></td><td>Lookup service maps key → shard</td><td>Total flexibility, easy migration</td><td>Lookup service is a critical dependency; extra hop</td></tr>
</table>
<h4>Choosing the shard key</h4>
<p>The single most important decision. Want: high cardinality, even spread of <em>traffic</em> (not just rows), and alignment with dominant queries so they stay single-shard. Example: sharding messages by <code>conversation_id</code> keeps "load this chat" on one shard; sharding by <code>message_id</code> would scatter every conversation.</p>
<h4>Hotspots</h4>
<p>A celebrity user or hot tenant overloads one shard even with hashing. Mitigations: cache the hot entity aggressively; <strong>salt</strong> the key (split celebrity data across K sub-shards, fan-in on read); isolate whales onto dedicated shards; for time-series, compose the key as (metric, time-bucket) so each bucket spreads.</p>
<h4>Resharding</h4>
<p>Plan for it on day one. Options: (1) <strong>logical shards</strong> — create many partitions up front (e.g. 4,096) mapped to few physical nodes; moving a logical shard is a routing-table change (Vitess, Redis Cluster's 16,384 slots); (2) consistent hashing so adding a node moves ~1/N of data; (3) live migration: dual-write or CDC-copy the moving range, backfill, verify checksums, flip routing, drop old copy.</p>
<h4>Cross-shard queries and transactions</h4>
<ul>
<li><strong>Scatter-gather:</strong> query all shards, merge — latency = slowest shard; fine for rare queries, deadly for hot paths.</li>
<li><strong>Denormalize / duplicate:</strong> maintain a second table sharded by the other key (write twice, eventually consistent).</li>
<li><strong>Analytics:</strong> ship changes via CDC to a warehouse — never run analytics on shards.</li>
<li><strong>Transactions:</strong> avoid cross-shard writes by co-locating entities that transact together; else sagas or 2PC (slow, fragile).</li>
</ul>
<p><strong>Interview insight:</strong> state the shard key and defend it against the top 3 queries, then volunteer the celebrity-hotspot problem before the interviewer raises it — it is the most common follow-up.</p>`, difficulty: 'hard', tags: ['sharding', 'partitioning', 'scaling'] },
      { id: 'hld-14', q: 'State the CAP theorem correctly. What is PACELC and why is it more useful?', a: `<p><strong>CAP, stated precisely:</strong> a distributed data store, <em>during a network partition</em>, must choose between <strong>Consistency</strong> (every read sees the most recent write — linearizability) and <strong>Availability</strong> (every request to a non-failed node gets a non-error response). Partition tolerance is not optional — networks <em>do</em> partition — so the real choice is only C-vs-A, and only while a partition is happening.</p>
<h4>Common misreadings to avoid</h4>
<ul>
<li>"Pick 2 of 3" is wrong — you cannot "choose" to forgo P. CA systems only exist on a single node.</li>
<li>CAP's C is <strong>linearizability</strong>, not ACID's C (integrity constraints).</li>
<li>CAP's A is a strict formal property; a CP system can still be 99.99% available in practice — it just returns errors on the minority side of a partition.</li>
<li>CAP says nothing about latency or behavior during normal operation — which is most of the time.</li>
</ul>
<h4>Behavior during partition</h4>
<ul>
<li><strong>CP:</strong> minority partition refuses writes (and possibly reads) to stay consistent — ZooKeeper/etcd (quorum-based), HBase, single-leader DBs with fencing. Right for locks, configuration, money.</li>
<li><strong>AP:</strong> both sides keep serving, diverge, reconcile later — Cassandra (at low consistency levels), DynamoDB, DNS, shopping carts. Right when staleness beats downtime.</li>
</ul>
<h4>PACELC</h4>
<p>"If <strong>P</strong>artition: trade <strong>A</strong>vailability vs <strong>C</strong>onsistency; <strong>E</strong>lse: trade <strong>L</strong>atency vs <strong>C</strong>onsistency." The Else clause is the everyday tradeoff CAP ignores: even with a healthy network, strong consistency costs latency because writes must coordinate (quorum round trips — e.g. Spanner commits take several ms cross-region due to Paxos + TrueTime waits), while eventual consistency answers from the nearest replica in &lt;1 ms.</p>
<table><tr><th>System</th><th>Classification</th></tr>
<tr><td>DynamoDB, Cassandra</td><td>PA/EL — available under partition, latency-optimized normally (tunable)</td></tr>
<tr><td>MongoDB (default)</td><td>PA/EC leaning — primary-based</td></tr>
<tr><td>Spanner, CockroachDB</td><td>PC/EC — consistency always, pay latency</td></tr>
<tr><td>etcd/ZooKeeper</td><td>PC/EC</td></tr>
</table>
<p><strong>In interviews,</strong> apply it per-feature, not per-system: "balance transfers are PC/EC; the activity feed is PA/EL" — different endpoints of the same product legitimately sit at different points.</p>`, difficulty: 'medium', tags: ['cap-theorem', 'pacelc', 'distributed-systems'] },
      { id: 'hld-15', q: 'Compare consistency models: strong, eventual, causal, and read-your-writes.', a: `<p>A consistency model is the contract about what reads may return in a replicated system. Stronger models are easier to program against but cost latency and availability.</p>
<h4>From strongest to weakest</h4>
<table><tr><th>Model</th><th>Guarantee</th><th>Cost</th><th>Example use</th></tr>
<tr><td><strong>Strong (linearizable)</strong></td><td>Every read sees the latest acknowledged write; operations appear in one global real-time order</td><td>Quorum/leader round trips on reads and writes; unavailable in minority partitions</td><td>Locks, leader election, account balances, inventory decrement</td></tr>
<tr><td><strong>Sequential</strong></td><td>One global order consistent with each client's program order (but not real time)</td><td>Slightly cheaper</td><td>Rarely named in practice</td></tr>
<tr><td><strong>Causal</strong></td><td>Writes that are causally related (A happened-before B) are seen in that order everywhere; concurrent writes may be seen in different orders</td><td>Version vectors/dependency tracking; no global coordination</td><td>Comment threads (reply never appears before its parent), social apps</td></tr>
<tr><td><strong>Read-your-writes</strong></td><td>A client always sees its <em>own</em> previous writes (others may lag)</td><td>Session stickiness or leader reads for own data</td><td>Profile edits, settings pages</td></tr>
<tr><td><strong>Monotonic reads</strong></td><td>A client never sees time go backwards across successive reads</td><td>Pin client to a replica</td><td>Any user-facing timeline</td></tr>
<tr><td><strong>Eventual</strong></td><td>If writes stop, replicas converge... eventually. No ordering promise meanwhile</td><td>Cheapest, always available</td><td>Like counts, view counters, DNS, caches</td></tr>
</table>
<p>Read-your-writes, monotonic reads, and causal are <strong>session guarantees</strong> — practical middle grounds that fix the most jarring anomalies of eventual consistency without global coordination.</p>
<h4>How they are implemented</h4>
<ul>
<li><strong>Strong:</strong> single leader + reads from leader, or quorum reads/writes (R + W &gt; N), or consensus (Raft/Paxos).</li>
<li><strong>Read-your-writes:</strong> route a user's reads to the leader for N seconds after their write, or attach the write's log position (LSN) to the session and wait until the replica has replayed past it.</li>
<li><strong>Causal:</strong> vector clocks or explicit dependency metadata (as in COPS / MongoDB causal sessions).</li>
</ul>
<p><strong>Interview usage:</strong> never say just "eventual consistency is fine." Say which anomaly you are accepting and which session guarantee you will add: "the feed is eventually consistent, but I need read-your-writes so the author sees their own post immediately — I'll serve the author's fresh posts from the write path/leader."</p>`, difficulty: 'medium', tags: ['consistency-models', 'distributed-systems'] },
      { id: 'hld-16', q: 'Database transactions and isolation levels — what anomalies does each level allow?', a: `<p>A transaction groups operations so they commit or roll back atomically (ACID: Atomicity, Consistency, Isolation, Durability). Isolation defines how concurrent transactions may interfere — full serializability is expensive, so databases offer weaker levels that permit specific <strong>anomalies</strong>.</p>
<h4>The anomalies</h4>
<ul>
<li><strong>Dirty read:</strong> reading another transaction's uncommitted data.</li>
<li><strong>Non-repeatable read:</strong> re-reading a row within one transaction returns different data (someone committed in between).</li>
<li><strong>Phantom read:</strong> re-running a range query returns new rows.</li>
<li><strong>Lost update:</strong> two read-modify-write cycles interleave; one overwrites the other (both read balance=100, both write 110 — one +10 vanishes).</li>
<li><strong>Write skew:</strong> two transactions read overlapping data, make disjoint writes that are individually fine but jointly violate an invariant (two doctors both check "≥2 on call" and both go off call).</li>
</ul>
<h4>Levels</h4>
<table><tr><th>Level</th><th>Prevents</th><th>Still allows</th></tr>
<tr><td>Read uncommitted</td><td>—</td><td>Everything incl. dirty reads</td></tr>
<tr><td>Read committed (Postgres default)</td><td>Dirty reads</td><td>Non-repeatable, phantoms, lost updates, write skew</td></tr>
<tr><td>Repeatable read / Snapshot (MySQL default; Postgres RR)</td><td>+ non-repeatable reads; snapshot gives a consistent view via MVCC</td><td>Write skew; phantoms in some engines</td></tr>
<tr><td>Serializable</td><td>All — equivalent to some serial order</td><td>— (but aborts/retries and throughput cost)</td></tr>
</table>
<p><strong>MVCC</strong> (multi-version concurrency control) is how Postgres/MySQL/Oracle implement snapshot reads without blocking: writers create new row versions; readers see the version visible at their snapshot — readers never block writers.</p>
<h4>Practical toolkit</h4>
<ul>
<li>Prevent lost updates with atomic ops (<code>UPDATE ... SET n = n + 1</code>), <code>SELECT ... FOR UPDATE</code> (pessimistic), or optimistic locking (version column: <code>UPDATE ... WHERE version = 7</code>; retry if 0 rows).</li>
<li>Serializable (Postgres SSI) catches write skew but requires the app to retry serialization failures.</li>
<li>Keep transactions short — long transactions hold back MVCC garbage collection and inflate lock contention.</li>
</ul>
<p>In interviews, isolation shows up in inventory ("don't oversell the last item"), bookings (double-booking = write skew — use serializable or a unique constraint), and wallets (lost update — use atomic decrement with a balance check).</p>`, difficulty: 'medium', tags: ['transactions', 'isolation-levels', 'acid'] },
      { id: 'hld-17', q: 'Distributed transactions: two-phase commit vs sagas — how do they work and what fails?', a: `<p>When one business operation spans multiple databases/services (order + payment + inventory), you cannot use a local ACID transaction. Two families of solutions:</p>
<h4>Two-phase commit (2PC)</h4>
<ol>
<li><strong>Prepare:</strong> coordinator asks every participant "can you commit?" Each locks resources, writes redo/undo logs, votes yes/no.</li>
<li><strong>Commit/abort:</strong> all yes → coordinator logs commit and tells everyone to commit; any no/timeout → abort everywhere.</li>
</ol>
<p><strong>Problems:</strong> it is <strong>blocking</strong> — if the coordinator dies after prepare, participants hold locks in limbo (in-doubt transactions) until it recovers; latency = 2 round trips × slowest participant; throughput collapses under contention; availability multiplies failure probabilities of every participant. XA-style 2PC is largely avoided in high-throughput services; it survives inside single systems with reliable coordinators (e.g. Spanner runs 2PC over Paxos groups, making the coordinator itself replicated).</p>
<h4>Sagas</h4>
<p>Break the operation into a sequence of <strong>local transactions</strong>, each with a <strong>compensating action</strong> to semantically undo it if a later step fails.</p>
<ol>
<li>Create order (compensate: cancel order)</li>
<li>Reserve inventory (compensate: release reservation)</li>
<li>Charge payment (compensate: refund)</li>
<li>A failure at step 3 runs compensations 2 → 1 in reverse.</li>
</ol>
<ul>
<li><strong>Choreography:</strong> each service listens for events and emits the next ("OrderCreated" → inventory service acts). Simple for 2–3 steps; the flow becomes invisible and cyclic dependencies creep in as it grows.</li>
<li><strong>Orchestration:</strong> a saga orchestrator (state machine — e.g. Temporal, AWS Step Functions) explicitly commands each step and tracks state. Preferred beyond ~3 steps: the workflow is inspectable, timeouts and retries are centralized.</li>
</ul>
<p><strong>Saga caveats:</strong> no isolation — intermediate states are visible (order exists before payment settles), so design statuses (PENDING, CONFIRMED) into the domain; every step and compensation must be <strong>idempotent</strong> and compensations must not fail permanently (a refund that cannot be issued needs a human-escalation queue); some actions are not compensable (sent email) — order them last.</p>
<p><strong>Interview insight:</strong> default to sagas with an orchestrator for cross-service workflows, and say the quiet part: "I avoid distributed transactions entirely where possible by putting data that must be atomic in the same database" — redrawing service boundaries is often the real fix. Mention 2PC to show you know why you are not using it.</p>`, difficulty: 'hard', tags: ['distributed-transactions', '2pc', 'saga', 'microservices'] },
      { id: 'hld-18', q: 'What is the N+1 query problem, and why does connection pooling matter?', a: `<h4>N+1 queries</h4>
<p>Fetching a list, then issuing one query per item: 1 query for 100 posts + 100 queries for each post's author = 101 round trips. At ~1 ms per in-DC round trip that is 100+ ms of pure latency, plus 101× the DB overhead. ORMs cause this silently via lazy loading (<code>post.author</code> triggering a query inside a loop).</p>
<p><strong>Fixes:</strong></p>
<ul>
<li><strong>Eager load / join:</strong> one query with a JOIN, or two queries (<code>WHERE author_id IN (...)</code>) — ORM eager-loading (include/prefetch) does this.</li>
<li><strong>Batching layer:</strong> GraphQL resolvers use DataLoader — collect all author IDs requested in one tick, issue a single batched query, cache per-request. Essential because GraphQL's nested resolvers make N+1 the default failure mode.</li>
<li><strong>Denormalize:</strong> store author_name on the post if it is read constantly and changes rarely.</li>
</ul>
<h4>Connection pooling</h4>
<p>Opening a DB connection is expensive: TCP handshake + TLS + auth ≈ several ms, and each Postgres connection is a backend <em>process</em> costing real memory (historically ~1–10 MB each). Postgres degrades noticeably beyond a few hundred active connections. A pool keeps N warm connections and hands them to requests, so cost is paid once.</p>
<ul>
<li><strong>App-side pools</strong> (HikariCP, pgbouncer client mode): size ≈ (core_count × 2) per DB is a classic starting point — more connections than the DB can actively execute just queue inside the DB and add contention.</li>
<li><strong>The multiplication trap:</strong> 50 service instances × 20 connections each = 1,000 connections crushing Postgres. Fix with a <strong>server-side pooler</strong> (PgBouncer in transaction mode) multiplexing thousands of client connections onto tens of real ones — mandatory with serverless/Lambda, where every concurrent invocation opens its own connection.</li>
<li>Set connection <strong>timeouts</strong> (acquire timeout, max lifetime) so leaks and stuck queries do not exhaust the pool — pool exhaustion presents as sudden latency cliffs while the DB looks idle.</li>
</ul>
<p>Both problems share a theme: round trips and per-connection overhead are the hidden cost multipliers between app and database.</p>`, difficulty: 'easy', tags: ['n+1', 'connection-pooling', 'performance'] },
      { id: 'hld-19', q: 'Object storage vs block storage vs file storage — differences and when to use each.', a: `<table><tr><th></th><th>Block</th><th>File</th><th>Object</th></tr>
<tr><td>Unit</td><td>Fixed-size blocks on a raw volume</td><td>Files in a hierarchical directory tree</td><td>Immutable objects (data + metadata) under flat keys in buckets</td></tr>
<tr><td>Access</td><td>Attached to one server (like a disk); filesystem or DB sits on top</td><td>Network protocol (NFS/SMB); many clients share paths</td><td>HTTP API (GET/PUT/DELETE); read/replace whole objects (+ range reads, multipart upload)</td></tr>
<tr><td>Latency</td><td>Lowest (sub-ms, e.g. EBS/NVMe)</td><td>Low ms</td><td>Higher per request (~10–100 ms first byte), huge parallel throughput</td></tr>
<tr><td>Scale</td><td>Volume-sized (TBs)</td><td>Moderate; metadata server becomes bottleneck</td><td>Effectively unlimited (exabytes), trillions of objects</td></tr>
<tr><td>Cost</td><td>Highest per GB</td><td>Middle</td><td>Cheapest (S3 ~2.3¢/GB-month standard; archival tiers ~0.1¢)</td></tr>
<tr><td>Examples</td><td>EBS, SAN, local NVMe</td><td>NFS, EFS, NetApp</td><td>S3, GCS, MinIO</td></tr>
</table>
<h4>When to use each</h4>
<ul>
<li><strong>Block:</strong> database volumes and boot disks — anything needing low-latency random reads/writes of small chunks by a single host.</li>
<li><strong>File:</strong> shared POSIX access across machines — legacy apps, ML training data mounted by many workers, home directories.</li>
<li><strong>Object:</strong> images, video, backups, logs, static assets, data-lake files — write-once/read-many blobs addressed by key. The default answer for "where do uploaded files go?" in system design.</li>
</ul>
<h4>Why object storage scales so well (S3-style design)</h4>
<ul>
<li>Flat namespace — no directory tree to lock or rebalance; keys partition cleanly.</li>
<li>Immutability — no partial in-place updates to coordinate; replication and erasure coding are simple. S3 stores redundantly across ≥3 AZs for 11 nines durability.</li>
<li>HTTP interface — cache-friendly, CDN-friendly, and clients upload/download directly via <strong>presigned URLs</strong>, keeping large payloads off your app servers entirely.</li>
</ul>
<p><strong>Standard pattern to cite:</strong> client asks API for a presigned PUT URL → uploads straight to S3 → S3 event/queue triggers processing → serve via CDN with the object key. Metadata (owner, size, status) lives in your database; bytes live in object storage.</p>`, difficulty: 'easy', tags: ['object-storage', 's3', 'storage'] },
      { id: 'hld-20', q: 'Time-series databases and search engines: what makes them special? Explain the Elasticsearch inverted index.', a: `<h4>Time-series databases (InfluxDB, TimescaleDB, Prometheus)</h4>
<p>Workload shape: massive append-only ingest (millions of points/s), keyed by (series, timestamp); queries aggregate recent windows ("p99 latency per service, last hour"); old data loses value. TSDBs exploit this:</p>
<ul>
<li><strong>Time-partitioned storage</strong> (chunk per hour/day): writes always hit the newest hot chunk; dropping old data = deleting a chunk, not row-by-row deletes.</li>
<li><strong>Columnar layout + specialized compression:</strong> delta-of-delta timestamps, XOR-compressed floats (Gorilla) — ~1.4 bytes/point vs 16 raw, a 10× reduction.</li>
<li><strong>Downsampling/rollups:</strong> keep raw for 7 days, 1-minute averages for 90 days, hourly for 2 years.</li>
</ul>
<p>Use for metrics, IoT, monitoring. A plain B-tree DB suffers here: random index updates and expensive deletes.</p>
<h4>Elasticsearch and the inverted index</h4>
<p>Relational LIKE '%term%' scans every row. A search engine flips the mapping: instead of doc → words, it stores <strong>word → list of documents</strong> (posting list).</p>
<ol>
<li><strong>Analysis:</strong> text is tokenized, lowercased, stemmed ("Running quickly" → run, quick), stop words optionally dropped.</li>
<li><strong>Index:</strong> each term maps to a posting list: doc IDs + term frequency + positions (for phrase queries). Term dictionary is sorted (allowing prefix queries) with an in-memory FST index over it.</li>
<li><strong>Query:</strong> analyze the query the same way, fetch posting lists, intersect/union them, then <strong>rank</strong> by relevance — BM25: score rises with term frequency in the doc, falls with how common the term is corpus-wide, adjusted for doc length.</li>
</ol>
<p>Lookup cost is proportional to matching docs, not corpus size — that is the whole trick.</p>
<p><strong>Architecture notes:</strong> ES shards indexes across nodes (each shard a Lucene index); segments are immutable and merged in background (LSM-like); <strong>near-real-time</strong> — documents become searchable after a refresh (~1 s default), so it is not a source of truth. Standard pattern: Postgres/DynamoDB is the system of record, CDC or dual-write feeds ES, and you accept seconds of indexing lag. Mention relevance vs recency tradeoffs and that aggregations (facets) use a separate columnar structure (doc values).</p>`, difficulty: 'medium', tags: ['time-series', 'elasticsearch', 'inverted-index', 'search'] }
    ]},
    { title: 'Caching', questions: [
      { id: 'hld-21', q: 'Compare cache-aside, read-through, write-through, write-behind, and write-around caching strategies.', a: `<p>These strategies answer two independent questions: how does data get <em>into</em> the cache on a read miss, and how does a <em>write</em> propagate between cache and database?</p>
<table><tr><th>Strategy</th><th>Read path</th><th>Write path</th><th>Tradeoff</th></tr>
<tr><td><strong>Cache-aside (lazy loading)</strong></td><td>App checks cache; on miss, reads DB, then populates cache</td><td>App writes DB, then invalidates (or updates) cache key</td><td>Most common pattern; cache only holds requested data; risk of stale cache if invalidation step is skipped or fails</td></tr>
<tr><td><strong>Read-through</strong></td><td>App always talks to cache; cache itself loads from DB on miss (via a loader plugin)</td><td>Usually paired with write-through</td><td>Simpler app code (no cache-miss logic in the app); cache library must support it (e.g. Redis with a loader, or CDN)</td></tr>
<tr><td><strong>Write-through</strong></td><td>—</td><td>App writes to cache; cache synchronously writes to DB before returning</td><td>Cache and DB always consistent; every write pays DB latency, so no write speedup, but reads are always fresh</td></tr>
<tr><td><strong>Write-behind (write-back)</strong></td><td>—</td><td>App writes to cache; cache asynchronously flushes to DB later, often batched</td><td>Fastest writes, absorbs write bursts; risk of data loss on cache crash before flush; needs a durable buffer (e.g. Kafka) to be safe</td></tr>
<tr><td><strong>Write-around</strong></td><td>—</td><td>App writes directly to DB, bypassing cache</td><td>Avoids caching data that's written once and rarely re-read (e.g. logs); first read after a write is always a miss</td></tr>
</table>
<p><strong>Most systems default to cache-aside</strong> for reads combined with either write-through (when correctness matters more than write latency, e.g. pricing) or invalidate-on-write (simplest, accept a brief miss). Write-behind shows up in high-write systems like counters or analytics where eventual DB consistency is acceptable and durability is handled by a queue in front of the cache.</p>
<p><strong>Interview framing:</strong> name the strategy explicitly when you say "I'll cache the user profile" — e.g. "cache-aside with a 5-minute TTL and invalidate-on-write, because profile writes are rare and staleness for 5 minutes is acceptable."</p>`, difficulty: 'easy', tags: ['caching', 'cache-strategies'] },
      { id: 'hld-22', q: 'Explain cache eviction policies: LRU, LFU, and TTL. When would you choose each?', a: `<p>A cache is finite; once full, an eviction policy decides what to remove to make room.</p>
<ul>
<li><strong>LRU (Least Recently Used):</strong> evict the item not accessed for the longest time. Implemented with a hash map + doubly linked list so both lookup and "move to front on access" are O(1). Good default — models temporal locality (recently used data tends to be reused soon). Redis's <code>allkeys-lru</code> uses an approximation (sampling a few random keys and evicting the oldest among them) rather than a perfect LRU, trading a little precision for O(1) memory overhead.</li>
<li><strong>LFU (Least Frequently Used):</strong> evict the item with the fewest accesses. Better than LRU when popularity is stable over long periods (a celebrity's profile stays hot for weeks) — LRU would evict it during a brief lull. Weakness: a key that was extremely popular yesterday but is dead today lingers ("cache pollution") unless frequency counts decay over time (LFU with aging, which Redis's <code>allkeys-lfu</code> implements via a probabilistic counter that decays).</li>
<li><strong>TTL (Time To Live):</strong> not really an eviction <em>policy</em> for space pressure but a correctness mechanism — expire an entry after N seconds regardless of usage, bounding staleness. Almost always combined with LRU/LFU: TTL caps how stale data can be, LRU/LFU decides what to evict early under memory pressure.</li>
<li><strong>FIFO / Random:</strong> simplest, cheapest, but ignore access patterns — rarely chosen except in constrained embedded caches.</li>
</ul>
<h4>Choosing in an interview</h4>
<table><tr><th>Scenario</th><th>Pick</th><th>Why</th></tr>
<tr><td>General API response cache</td><td>LRU + TTL</td><td>Simple, self-healing against staleness</td></tr>
<tr><td>Leaderboard / trending content</td><td>LFU</td><td>Popularity, not recency, predicts future access</td></tr>
<tr><td>Session store</td><td>TTL only</td><td>Correctness requires expiry (logout), not eviction by usage</td></tr>
<tr><td>CDN edge cache</td><td>LRU with size-aware weighting</td><td>Must account for object size, not just count</td></tr>
</table>
<p>Mention that real systems (Redis, Memcached) actually use approximated versions of these for O(1) performance at scale, not textbook-exact implementations — that nuance signals depth.</p>`, difficulty: 'easy', tags: ['caching', 'eviction', 'lru', 'lfu'] },
      { id: 'hld-23', q: 'What are the approaches to cache invalidation, and why is it considered one of the two hard problems in computer science?', a: `<p>Phil Karlton's line ("there are only two hard things: cache invalidation and naming things") is about correctness under change — a cache is a second copy of truth, and every write anywhere must eventually reconcile both copies, across possibly many cache nodes and races between concurrent writers.</p>
<h4>Approaches</h4>
<ul>
<li><strong>TTL-based (passive) expiry:</strong> simplest — accept staleness up to N seconds, no explicit invalidation logic. Fails if correctness needs faster propagation than an acceptable TTL allows.</li>
<li><strong>Write-through invalidation:</strong> on every write, delete (or update) the corresponding cache key synchronously. Correct if the write path is the only path to mutate data, but easy to miss a code path (batch jobs, admin scripts, direct DB edits) that bypasses it.</li>
<li><strong>Event/CDC-driven invalidation:</strong> subscribe to a change-data-capture stream (e.g. Debezium off the DB's write-ahead log) and invalidate on every committed change, regardless of which code path wrote it. More robust — catches all writers — at the cost of async lag (typically tens to low hundreds of ms) during which the cache is stale.</li>
<li><strong>Versioned/keyed cache (cache-busting):</strong> embed a version or timestamp in the cache key itself (e.g. <code>user:42:v17</code>); a write simply bumps the version pointer, and old entries fall out via normal eviction rather than needing an explicit delete. Common for CDN assets (<code>app.a1b2c3.js</code>).</li>
</ul>
<h4>Hard edge cases</h4>
<ol>
<li><strong>Race between write and cache repopulation:</strong> thread A reads DB (gets old value) right as thread B writes new value and invalidates — A then writes the stale value back into the cache after B's invalidation, leaving the cache permanently wrong until the next write. Mitigate with short TTLs as a safety net, or a "delete cache, write DB, delete cache again after a delay" pattern.</li>
<li><strong>Distributed caches:</strong> invalidating one node's cache doesn't invalidate replicas/edge caches elsewhere — needs a pub/sub invalidation broadcast (Redis keyspace notifications, CDN purge APIs) which itself can be delayed or dropped.</li>
<li><strong>Partial updates:</strong> invalidating a whole object when only one field changed wastes cache hit rate; fine-grained invalidation is more complex to implement correctly.</li>
</ol>
<p><strong>Interview insight:</strong> always pair whatever invalidation scheme you propose with a stated staleness bound ("at most 2 seconds stale via CDC, with a 60s TTL safety net") — an unbounded "we invalidate on write" claim without acknowledging races is a red flag to interviewers.</p>`, difficulty: 'medium', tags: ['caching', 'cache-invalidation'] },
      { id: 'hld-24', q: 'What is cache stampede (thundering herd), and how do you prevent it?', a: `<p>Cache stampede happens when a popular cache key expires (or the cache restarts cold) and a huge burst of concurrent requests all miss simultaneously, all fall through to the database at once, and the sudden load spike can take the database down — which then makes every retry fail too, a cascading outage from a single expired key.</p>
<h4>Prevention techniques</h4>
<ul>
<li><strong>Mutex / locking (request coalescing):</strong> on a miss, the first request acquires a short-lived lock (e.g. <code>SETNX lock:key</code> in Redis) and recomputes; all other concurrent requests either wait briefly and retry the cache, or receive the slightly-stale previous value while the winner repopulates. This turns N concurrent DB hits into 1.</li>
<li><strong>Early/probabilistic recomputation:</strong> instead of a hard TTL, recompute <em>before</em> expiry with a probability that increases as the entry approaches its expiry time (XFetch algorithm). Spreads recomputation over time rather than all at the expiry instant, and no request ever sees an actual miss.</li>
<li><strong>TTL jitter:</strong> instead of setting every related key to expire at exactly the same time (e.g. "cache all product prices for 60s" deployed at once), add random jitter (±10%) to each TTL so expirations spread out instead of synchronizing.</li>
<li><strong>Background refresh:</strong> a scheduled job proactively refreshes hot keys before they expire, so user requests never trigger the recompute at all — works well for a known set of hot keys (homepage, trending list).</li>
<li><strong>Stale-while-revalidate:</strong> serve the expired value immediately (bounded staleness) while asynchronously refreshing in the background — used heavily in HTTP caching (<code>Cache-Control: stale-while-revalidate</code>) and CDNs.</li>
<li><strong>Request coalescing at the app layer:</strong> if 500 in-flight requests are computing the same key, dedupe them into a single in-flight promise/future that all callers await (singleflight pattern in Go, or a shared promise in Node).</li>
</ul>
<p><strong>Interview insight:</strong> a candidate who only says "use a cache" without addressing what happens when a hot key's TTL expires under load is missing a classic senior-level gotcha — always mention locking + jitter together, since jitter reduces the frequency of stampedes and locking bounds the damage of the ones that still occur.</p>`, difficulty: 'hard', tags: ['caching', 'cache-stampede', 'thundering-herd'] },
      { id: 'hld-25', q: 'What is the hot key problem in a distributed cache, and how do you fix it?', a: `<p>Sharded caches (Redis Cluster, Memcached with client-side hashing) distribute keys across N nodes so each node handles roughly total-load/N. But if one key (a viral tweet, a flash-sale product, a celebrity's profile) receives disproportionate traffic, every request for that key hashes to the <em>same single node</em> — that node's CPU/network saturates while the rest of the cluster sits idle. This is a partitioning-skew problem, not a total-capacity problem, so simply adding more cache nodes does not help.</p>
<h4>Fixes</h4>
<ul>
<li><strong>Local (in-process) caching:</strong> cache the hot value in each application server's local memory (with a short TTL, e.g. 1–5s) in addition to the shared cache. Most reads never leave the app server, eliminating network hops to the hot shard entirely. Tradeoff: N app servers each hold a copy (memory cost), and invalidation is best-effort (short TTL bounds staleness).</li>
<li><strong>Key splitting (sharding a single key):</strong> replicate the hot key as <code>key:0</code>...<code>key:9</code> across multiple cache nodes; clients pick a random suffix on read, spreading load 10×. Writes must fan out to all replicas, or accept that reads are approximate/eventually consistent.</li>
<li><strong>Read replicas for hot shards:</strong> some cache clusters let you add read replicas specifically for a detected hot shard, and route reads round-robin across them while writes still go to the primary.</li>
<li><strong>Client-side request coalescing:</strong> if 10,000 requests for the same key land on one app server in a burst, dedupe them into one upstream cache call (same technique as stampede prevention).</li>
<li><strong>Detect and adapt:</strong> track per-key access counts (approximate with a count-min sketch to keep overhead low) and dynamically promote detected hot keys into the local-cache or key-splitting path rather than treating every key uniformly.</li>
</ul>
<p><strong>Real-world example:</strong> Twitter/X handles celebrity tweets this way — a tweet from an account with 100M followers would otherwise slam a single cache shard on every home-timeline read; local caching + key replication keeps p99 latency stable regardless of one account's popularity.</p>
<p><strong>Interview insight:</strong> this is a favorite hard follow-up after "I'll shard my cache with consistent hashing" — the interviewer wants to see you recognize that consistent hashing solves <em>even key distribution</em>, not <em>even traffic distribution</em>, and that those are different problems.</p>`, difficulty: 'hard', tags: ['caching', 'hot-key', 'distributed-systems'] },
      { id: 'hld-26', q: 'Deep dive on Redis: data structures, persistence (RDB vs AOF), clustering, and common use cases with their caveats.', a: `<h4>Data structures</h4>
<p>Unlike Memcached (string-only key-value), Redis exposes structures with O(1)/O(log N) operations: <strong>strings</strong> (counters via INCR), <strong>hashes</strong> (objects), <strong>lists</strong> (queues, via LPUSH/RPOP), <strong>sets</strong> (unique membership, intersections), <strong>sorted sets/ZSET</strong> (score-ordered — leaderboards, rate limiters, delayed queues), <strong>streams</strong> (append-only log with consumer groups, Kafka-lite), and <strong>HyperLogLog</strong> (probabilistic cardinality in ~12 KB for billions of elements, ~0.8% error) and <strong>bitmaps</strong> (compact flags, e.g. daily active user tracking).</p>
<h4>Persistence: RDB vs AOF</h4>
<table><tr><th></th><th>RDB (snapshot)</th><th>AOF (append-only file)</th></tr>
<tr><td>Mechanism</td><td>Fork process, dump entire dataset to disk at intervals</td><td>Log every write command; replay on restart</td></tr>
<tr><td>Durability</td><td>Can lose minutes of data (since last snapshot)</td><td>Configurable: <code>fsync every write</code> (safest, slowest), <code>every second</code> (default, ≤1s loss), <code>never</code></td></tr>
<tr><td>Restart speed</td><td>Fast (load a binary blob)</td><td>Slower (replay log; mitigated by periodic rewrite/compaction)</td></tr>
<tr><td>File size</td><td>Compact</td><td>Larger, needs periodic AOF rewrite to compact</td></tr>
</table>
<p>Production default: enable both — AOF for durability, RDB for fast restarts and backups.</p>
<h4>Clustering</h4>
<p>Redis Cluster shards the keyspace into 16,384 hash slots distributed across master nodes (key's slot = CRC16(key) mod 16384); each master has replicas for failover via gossip-based failure detection and automatic promotion. Multi-key operations (e.g. MSET across slots) are restricted unless keys share a slot (hash tags: <code>{user123}.profile</code> and <code>{user123}.settings</code> force the same slot).</p>
<h4>Use cases and caveats</h4>
<ul>
<li><strong>Session store:</strong> simple, but Redis being down means every user is logged out — run it replicated with automatic failover, never as a single point of failure for auth.</li>
<li><strong>Leaderboard:</strong> ZSET with ZADD/ZRANGE/ZRANK — O(log N) updates and O(log N + M) range reads; scales to millions of members per key easily.</li>
<li><strong>Queue:</strong> LPUSH/BRPOP gives a basic FIFO queue, but lacks Kafka/RabbitMQ's durability guarantees, consumer groups with offset tracking, or replay — fine for low-stakes background jobs, risky for anything needing guaranteed delivery (use Redis Streams with consumer groups for a step up, or a real broker for critical paths).</li>
<li><strong>Distributed lock (Redlock):</strong> SET key value NX PX 30000 acquires a lock with auto-expiry. Caveat: under network partitions or GC pauses, a client can believe it holds the lock after it has expired and been given to another client — Redlock (multi-instance quorum) reduces but does not eliminate this; per Martin Kleppmann's well-known critique, do not rely on Redis locks alone for correctness-critical mutual exclusion (e.g. preventing double-spend) — use a fencing token validated by the resource itself, or a proper consensus store (etcd/ZooKeeper) instead.</li>
</ul>`, difficulty: 'hard', tags: ['redis', 'caching', 'data-structures'] },
      { id: 'hld-27', q: 'How does CDN caching work end-to-end, what do Cache-Control headers do, and what are the browser cache layers?', a: `<h4>CDN request flow</h4>
<ol>
<li>Client resolves a CDN-optimized DNS name (often via GeoDNS or anycast) to the <strong>nearest edge PoP</strong> (Cloudflare has 300+, reducing RTT from ~150 ms cross-continent to ~5–20 ms).</li>
<li>Edge node checks its local cache for the requested URL (cache key usually = URL + relevant headers like Accept-Encoding).</li>
<li><strong>Cache hit:</strong> served directly from edge, no origin involved — this is the ~90%+ case for a well-tuned static-asset CDN.</li>
<li><strong>Cache miss:</strong> edge fetches from origin (or a mid-tier "shield" cache to avoid every PoP hitting origin independently), caches the response per its headers, then serves it.</li>
</ol>
<h4>Push vs pull CDN</h4>
<p><strong>Pull (most common):</strong> CDN fetches from origin lazily on first request and caches per TTL — simple, self-managing, slight latency on first request per edge. <strong>Push:</strong> you proactively upload content to the CDN ahead of time — used for large media libraries where you want zero cold-miss latency and tight control over what's cached.</p>
<h4>Cache-Control headers</h4>
<table><tr><th>Directive</th><th>Meaning</th></tr>
<tr><td><code>max-age=3600</code></td><td>Cacheable for 3600s by both browser and shared caches</td></tr>
<tr><td><code>s-maxage=86400</code></td><td>Overrides max-age specifically for shared/CDN caches (browser uses max-age, CDN uses s-maxage)</td></tr>
<tr><td><code>private</code> / <code>public</code></td><td>private = browser-only (e.g. personalized data); public = CDN/proxies may cache too</td></tr>
<tr><td><code>no-cache</code></td><td>Misleadingly named — caching is allowed, but must revalidate with the origin (ETag/If-None-Match) before use</td></tr>
<tr><td><code>no-store</code></td><td>Never cache anywhere — for sensitive data</td></tr>
<tr><td><code>immutable</code></td><td>Content at this URL will never change (paired with content-hashed filenames like <code>app.a1b2c3.js</code>) — skip revalidation entirely</td></tr>
<tr><td><code>stale-while-revalidate=60</code></td><td>Serve stale for up to 60s while fetching fresh in the background — zero-latency perceived freshness</td></tr>
</table>
<h4>Browser cache layers (checked in order, fastest first)</h4>
<ol>
<li><strong>Memory cache:</strong> in-process, cleared when the tab closes; fastest (sub-ms), used for resources reused within a page session (e.g. an image referenced twice).</li>
<li><strong>Disk cache (HTTP cache):</strong> persists across restarts, governed by Cache-Control/ETag; this is "the" browser cache most people mean.</li>
<li><strong>Service worker cache (Cache API):</strong> programmable, offline-capable, sits in front of the network in the fetch event — the app controls caching logic entirely (see PWA question).</li>
<li><strong>Network:</strong> falls through to an actual request, which may itself still hit a CDN edge cache before origin.</li>
</ol>
<p><strong>Practical pattern:</strong> hashed static assets get <code>Cache-Control: public, max-age=31536000, immutable</code> (cache forever, cache-bust via filename on deploy); HTML entry points get <code>no-cache</code> so users always get the latest reference to new hashed assets; API responses get short <code>private, max-age</code> or none at all.</p>`, difficulty: 'medium', tags: ['cdn', 'caching', 'http-caching', 'browser'] }
    ]},
    { title: 'Async & Messaging', questions: [
      { id: 'hld-28', q: 'Message queues vs pub/sub — what is the difference, and when do you use each?', a: `<p>Both decouple producers from consumers in time and space, but the delivery topology differs.</p>
<table><tr><th></th><th>Message queue (point-to-point)</th><th>Pub/sub</th></tr>
<tr><td>Delivery</td><td>Each message consumed by exactly <strong>one</strong> consumer (competing consumers pattern)</td><td>Each message delivered to <strong>every</strong> subscriber of the topic</td></tr>
<tr><td>Use case</td><td>Work distribution — process each order once, scale by adding workers</td><td>Fan-out notification — a new order should trigger email, analytics, and inventory updates simultaneously, independently</td></tr>
<tr><td>Coupling</td><td>Producer knows there's "a queue"; doesn't care who processes it</td><td>Producer publishes without knowing (or caring) who's listening</td></tr>
<tr><td>Examples</td><td>SQS, RabbitMQ queues</td><td>SNS, Kafka topics (with consumer groups), Redis Pub/Sub, EventBridge</td></tr>
</table>
<p>In practice these compose: a pub/sub topic delivers to N independent subscriber <em>queues</em>, each of which then load-balances across its own pool of workers — this is exactly Kafka's model (a topic partition is consumed once per consumer group, but multiple consumer groups each get their own full copy) and SNS-fanning-out-to-SQS is the classic AWS pattern for "one event, many independent, scalable reactions."</p>
<p><strong>Decision rule:</strong> ask "should exactly one thing happen, or should N independent things happen?" — checkout processing (charge card once) is a queue; "order placed" triggering unrelated downstream systems is pub/sub.</p>`, difficulty: 'easy', tags: ['messaging', 'pub-sub', 'message-queue'] },
      { id: 'hld-29', q: 'Explain Kafka fundamentals: topics, partitions, consumer groups, offsets, and why it is fast.', a: `<h4>Core concepts</h4>
<ul>
<li><strong>Topic:</strong> a named stream of events (e.g. "orders"), logically split into <strong>partitions</strong> for parallelism — each partition is an ordered, append-only log.</li>
<li><strong>Partition:</strong> the unit of parallelism and ordering. A message with a given key always hashes to the same partition, so <strong>ordering is guaranteed only within a partition</strong>, never across the whole topic. Producers choose the number of partitions upfront (hard to shrink later, easy-ish to grow — but growing reshuffles key-to-partition mapping going forward).</li>
<li><strong>Offset:</strong> a monotonically increasing per-partition sequence number. Consumers track "the next offset to read" — this is how Kafka supports replay (reset offset backward) unlike traditional queues that delete on ack.</li>
<li><strong>Consumer group:</strong> a set of consumers that split a topic's partitions among themselves — each partition is read by exactly one consumer within a group, but every group gets an independent full copy of the topic (this is how Kafka gets both queue-like load balancing <em>and</em> pub/sub fan-out from the same primitive).</li>
<li><strong>Broker/cluster:</strong> partitions are replicated (typically 3×) across brokers; one replica is <strong>leader</strong> (handles all reads/writes for that partition), others are in-sync replicas (ISRs) that can be promoted on leader failure.</li>
</ul>
<h4>Ordering guarantees</h4>
<p>Per-partition order is guaranteed; cross-partition order is not. If strict global ordering is required, use a single partition (sacrificing throughput) or ensure all related events share a key (e.g. all events for one user_id land on the same partition, preserving per-user order while still parallelizing across users).</p>
<h4>Why Kafka is fast (100k–1M+ msgs/sec per broker)</h4>
<ul>
<li><strong>Sequential disk I/O:</strong> both writes (append-only log) and reads (consumers mostly read sequentially forward) avoid random seeks — sequential disk access far outpaces random disk I/O and can even rival random memory access.</li>
<li><strong>Zero-copy transfer:</strong> uses <code>sendfile()</code> to move data from page cache directly to the network socket, bypassing the JVM/application heap entirely.</li>
<li><strong>Batching + compression:</strong> producers batch many messages into one request and compress the batch (snappy/lz4), amortizing network and disk overhead.</li>
<li><strong>OS page cache as the read cache:</strong> Kafka relies on the OS page cache rather than an in-process cache — recently written data is served from RAM without extra copying, and it survives broker restarts (backed by disk).</li>
</ul>
<p><strong>Interview insight:</strong> when asked "does Kafka guarantee ordering," the precise answer is "per-partition only" — stating this correctly, with the key-based partitioning implication, is a strong signal you've actually operated Kafka rather than just read the tagline.</p>`, difficulty: 'medium', tags: ['kafka', 'messaging', 'partitioning'] },
      { id: 'hld-30', q: 'RabbitMQ vs Kafka vs SQS — compare and give a decision framework.', a: `<table><tr><th></th><th>RabbitMQ</th><th>Kafka</th><th>SQS</th></tr>
<tr><td>Model</td><td>Traditional broker — exchanges route to queues (direct/topic/fanout bindings)</td><td>Distributed commit log — topics/partitions, retained on disk</td><td>Fully managed cloud queue</td></tr>
<tr><td>Retention</td><td>Deleted after consumer ack</td><td>Retained by time/size regardless of consumption (default 7 days, can be forever) — supports replay</td><td>Deleted after ack (visibility timeout model); max 14 days retention</td></tr>
<tr><td>Ordering</td><td>Per-queue FIFO (with caveats under multiple consumers)</td><td>Per-partition only</td><td>Standard queue: best-effort; FIFO queue type: strict, but capped at ~3,000 msg/s (or 300 without batching)</td></tr>
<tr><td>Throughput</td><td>Tens of thousands msg/s</td><td>Millions msg/s across a cluster</td><td>Nearly unlimited (managed, auto-scales) for standard; capped for FIFO</td></tr>
<tr><td>Routing logic</td><td>Rich (topic exchanges, header matching, priority queues, TTL per message)</td><td>Minimal — consumers filter themselves</td><td>Minimal — one queue per use case</td></tr>
<tr><td>Ops burden</td><td>Self-managed (or CloudAMQP), moderate</td><td>Self-managed, high (ZooKeeper/KRaft, partition rebalancing) — or use MSK/Confluent Cloud</td><td>Zero — fully managed by AWS</td></tr>
<tr><td>Best for</td><td>Complex routing, RPC-style request/reply, task queues with priorities</td><td>Event streaming, replay/audit log, high-throughput log aggregation, event sourcing</td><td>Simple decoupling within AWS, low ops overhead, "just need a queue"</td></tr>
</table>
<h4>Decision framework</h4>
<ol>
<li><strong>Need replay / multiple independent consumers of the same event history / very high throughput?</strong> → Kafka.</li>
<li><strong>Need complex routing (route by header, priority, delayed messages, RPC patterns) without heavy ops?</strong> → RabbitMQ.</li>
<li><strong>Already on AWS, want zero ops, moderate throughput, simple decoupling?</strong> → SQS (pair with SNS for fan-out).</li>
<li><strong>Team has no dedicated infra/SRE capacity for a stateful cluster?</strong> → managed options only (SQS, MSK, Confluent Cloud, CloudAMQP) — self-hosting Kafka is a real operational commitment (partition rebalancing, disk management, ZooKeeper/KRaft quorum).</li>
</ol>
<p><strong>Interview insight:</strong> naming SQS as a legitimate answer (not just Kafka by default) signals pragmatism — many interviewers are testing whether you reach for the heaviest tool out of habit rather than matching the tool to actual throughput/replay/ops requirements.</p>`, difficulty: 'medium', tags: ['kafka', 'rabbitmq', 'sqs', 'messaging'] },
      { id: 'hld-31', q: 'Explain message delivery semantics: at-most-once, at-least-once, and exactly-once. Why is exactly-once so hard?', a: `<ul>
<li><strong>At-most-once:</strong> a message is delivered zero or one times — never redelivered even if the consumer crashes mid-processing. Achieved by acking (committing the offset) <em>before</em> processing. Simple, but you silently lose messages on any failure — acceptable only for non-critical data like metrics samples.</li>
<li><strong>At-least-once:</strong> a message is delivered one or more times — redelivered if the consumer doesn't ack in time (crash, timeout, network blip). Achieved by acking <em>after</em> successful processing. This is the practical default for most systems, but it pushes the duplicate-handling problem onto the consumer.</li>
<li><strong>Exactly-once:</strong> each message has an effect exactly once, even under retries and failures. Hard because it requires atomically coordinating two separate systems — "consume the message" and "apply its effect" — across a network that can fail between those two steps, and there is no free distributed transaction across arbitrary systems.</li>
</ul>
<h4>Why it's fundamentally hard</h4>
<p>Consider: consumer reads message, updates the database, then acks the broker. If it crashes after the DB update but before the ack, redelivery causes the DB update to happen twice (violates exactly-once). If it acks before the DB update and then crashes, the update is lost (violates at-least-once too). There is no way to make "commit to DB" and "ack to broker" a single atomic operation across two independent systems without extra coordination.</p>
<h4>How exactly-once is approximated in practice</h4>
<ul>
<li><strong>Idempotent consumers (most common, see next question):</strong> deliver at-least-once, but design the consumer so processing the same message twice has the same effect as once — turns the hard distributed problem into a simpler local one.</li>
<li><strong>Kafka's transactional/exactly-once semantics (EOS):</strong> within Kafka-to-Kafka pipelines, producers can atomically write to multiple partitions and commit consumer offsets in one transaction — true exactly-once, but only for Kafka-to-Kafka; the moment you write to an external DB, you're back to needing idempotency or the outbox pattern.</li>
<li><strong>Two-phase commit:</strong> theoretically gives exactly-once across systems but is rarely used in practice due to blocking/availability costs (see 2PC question) — not a realistic answer for broker-to-external-system exactly-once.</li>
</ul>
<p><strong>Interview insight:</strong> if asked to design "exactly-once delivery," the strong answer is "true exactly-once across independent systems isn't achievable without shared transactional coordination — I'll deliver at-least-once and make the consumer idempotent," not "I'll configure the broker for exactly-once." This is one of the most common places candidates lose points by overclaiming a guarantee.</p>`, difficulty: 'hard', tags: ['messaging', 'delivery-semantics', 'exactly-once'] },
      { id: 'hld-32', q: 'What makes a consumer idempotent, and how do dead letter queues fit in?', a: `<h4>Idempotent consumers</h4>
<p>Since brokers realistically only guarantee at-least-once delivery, the consumer must ensure processing the same message N times has the same effect as processing it once.</p>
<ul>
<li><strong>Deduplication table:</strong> every message carries a unique ID (from the producer, e.g. a UUID or a natural key like order_id). Before processing, the consumer checks a "processed_ids" table/set (often the same DB transaction as the business write, or a Redis SETNX with a retention window); if already present, skip. This is the most general and widely used technique.</li>
<li><strong>Natural idempotency via upserts:</strong> design the operation so re-applying it is harmless — <code>UPDATE balance = 100</code> (set) is idempotent; <code>UPDATE balance = balance + 10</code> (increment) is not. Prefer "set to computed final state" over "apply a delta" wherever the domain allows it.</li>
<li><strong>Conditional writes / optimistic concurrency:</strong> use a version number or unique constraint so a duplicate insert fails safely (e.g. a unique index on order_id causes the second insert attempt to error, which the consumer catches and treats as a no-op success).</li>
<li><strong>Idempotency keys at the API boundary:</strong> for consumers that call downstream APIs (e.g. charging a payment provider), pass a client-generated idempotency key so the downstream system itself deduplicates (Stripe's Idempotency-Key header works this way).</li>
</ul>
<h4>Dead letter queues (DLQ)</h4>
<p>When a consumer repeatedly fails to process a message (bad data, a bug, a downstream outage), retrying forever would block the queue for every message behind it (head-of-line blocking) or loop infinitely burning resources. A DLQ is a separate queue where messages are routed after N failed attempts (e.g. 5 retries with exponential backoff), so:</p>
<ol>
<li>The main queue keeps flowing — one poison message doesn't stall the rest.</li>
<li>Failed messages aren't silently lost — they sit in the DLQ for inspection, alerting, and manual/automated reprocessing once the root cause is fixed.</li>
<li>Metrics on DLQ depth become a first-class alert ("DLQ depth &gt; 0 for 5 minutes → page on-call") — a healthy queue-based system should have a DLQ dashboard, not just a happy-path one.</li>
</ol>
<p><strong>Interview insight:</strong> always mention DLQ + backoff whenever you propose "retry on failure" — an unbounded retry loop against a permanently malformed message is a subtle but common design gap.</p>`, difficulty: 'medium', tags: ['messaging', 'idempotency', 'dead-letter-queue'] },
      { id: 'hld-33', q: 'What is event-driven architecture, and how do event sourcing and CQRS fit into it?', a: `<h4>Event-driven architecture (EDA)</h4>
<p>Services communicate by emitting events ("OrderPlaced", "PaymentCaptured") to a broker rather than calling each other synchronously. Producers don't know or care who consumes an event; consumers react independently. Benefits: loose coupling (add a new consumer without touching the producer), natural scalability (consumers scale independently), resilience (a slow/down consumer doesn't block the producer). Costs: harder to trace a business flow end-to-end (need distributed tracing/correlation IDs), eventual consistency across services, and debugging requires reasoning about the whole event log rather than a single call stack.</p>
<h4>Event sourcing</h4>
<p>Instead of storing only the current state (a row with "balance = 100"), store the full sequence of events that led there ("Deposited 50", "Deposited 60", "Withdrew 10") as the source of truth; current state is derived by replaying events (or reading a cached "snapshot" + recent events for speed). Benefits: complete audit trail for free, ability to replay history to rebuild new read models or debug "how did we get here," natural fit for domains that are inherently event-like (banking ledgers, order lifecycles). Costs: querying current state requires either replay or maintaining projections, event schema evolution is a real long-term burden (events are immutable and live forever), and it's a significant paradigm shift for a team — not a default choice, reach for it when audit/replay is a hard requirement, not because it sounds sophisticated.</p>
<h4>CQRS (Command Query Responsibility Segregation)</h4>
<p>Split the write model (commands — optimized for validation and consistency) from the read model (queries — optimized for the shapes the UI actually needs, often denormalized). A write updates the source of truth and publishes an event; one or more read-side projections consume that event and update denormalized views (e.g. a Postgres write model + an Elasticsearch or Redis-backed read model for the feed). Benefits: read and write sides scale and are optimized independently (this is why it pairs naturally with event sourcing, though the two are separable — you can event-source without CQRS and vice versa). Costs: the read model lags the write model (eventual consistency the UI must tolerate, e.g. "your comment may take a moment to appear in others' feeds"), and there are now two models to keep in sync and reason about.</p>
<p><strong>When to actually use these:</strong> event sourcing + CQRS earn their complexity in domains with real audit/compliance needs (banking, trading, inventory) or read/write patterns that are wildly different in shape and scale (write a normalized order, read a denormalized dashboard). For a typical CRUD app, a normal database with good indexing is simpler and correct — don't reach for these by default.</p>`, difficulty: 'hard', tags: ['event-sourcing', 'cqrs', 'event-driven-architecture'] },
      { id: 'hld-34', q: 'What is backpressure in distributed systems, and how do you handle it?', a: `<p>Backpressure occurs when a producer generates work faster than a consumer can process it. Without a mechanism to signal "slow down," the excess work either queues up unboundedly (memory exhaustion, growing latency for everyone) or gets dropped uncontrolled — both are bad outcomes compared to gracefully degrading.</p>
<h4>Handling strategies</h4>
<ul>
<li><strong>Bounded queues:</strong> cap queue size; once full, apply a policy — reject new work (fail fast, return 503), block the producer (natural backpressure — TCP itself does this via flow control windows), or drop the oldest/newest item. Unbounded queues are a common production incident cause ("the queue grew until the box ran out of memory").</li>
<li><strong>Rate limiting the producer:</strong> the consumer (or a gateway in front of it) tells producers to slow down — HTTP 429 with Retry-After, or a token-bucket limiter at the ingress.</li>
<li><strong>Load shedding:</strong> under overload, deliberately drop or reject a fraction of low-priority requests to protect capacity for high-priority ones (e.g. shed analytics writes before shedding checkout requests) — protects the system at the cost of some work, which is preferable to a full outage.</li>
<li><strong>Pull-based consumption (vs push):</strong> in queue/streaming systems, having consumers pull at their own pace (Kafka consumers poll when ready) is inherently backpressure-safe compared to a broker pushing as fast as possible.</li>
<li><strong>Reactive streams / async iterators:</strong> in-process, use protocols (Reactive Streams, Node.js stream <code>.pipe()</code> with automatic pause/resume) where downstream signals upstream how much it can currently accept.</li>
<li><strong>Autoscaling consumers:</strong> scale consumer count based on queue depth/lag (Kafka consumer lag as a scaling signal) so capacity grows to meet load — mitigates but doesn't eliminate the need for the above, since scaling has a lag of its own (seconds to minutes).</li>
</ul>
<p><strong>Interview insight:</strong> a system design answer that says "we'll put a queue between the producer and consumer to handle bursts" is incomplete without addressing what happens when the burst is <em>sustained</em>, not transient — that's when you need one of the above, and naming a bounded queue with an explicit overflow policy is the detail that separates a working design from one that falls over in production.</p>`, difficulty: 'medium', tags: ['backpressure', 'distributed-systems', 'resilience'] },
      { id: 'hld-35', q: 'What is the transactional outbox pattern, and what problem does it solve?', a: `<p>A service often needs to both (1) update its own database and (2) publish an event about that update (e.g. save an order, then publish "OrderPlaced" to Kafka so other services react). The problem: the DB write and the message publish are two separate systems with no shared transaction — if the DB commit succeeds but the publish fails (network blip, broker down), the event is lost and downstream systems never learn about the order; if you publish first and the DB write then fails, you've announced something that never happened. This is the <strong>dual-write problem</strong>, a specific instance of the same "no free distributed transaction" issue behind exactly-once delivery.</p>
<h4>The outbox pattern</h4>
<ol>
<li>In the <em>same local database transaction</em> as the business write, also insert a row into an "outbox" table (e.g. columns: id, aggregate_id, event_type, payload, published=false). Since both writes are in one ACID transaction against one database, they succeed or fail together — no dual-write.</li>
<li>A separate relay process reads unpublished rows from the outbox table (either by polling on an interval, or — more efficiently — by tailing the database's write-ahead log via <strong>Change Data Capture</strong>, e.g. Debezium reading Postgres's logical replication stream) and publishes them to the message broker.</li>
<li>Once published (and acked by the broker), the relay marks the row as published (or deletes it) — if the relay crashes before marking it, it will republish on restart, which is fine because downstream consumers must be idempotent anyway (at-least-once, as always).</li>
</ol>
<h4>Why CDC-based relaying is preferred over polling</h4>
<p>Polling ("SELECT * FROM outbox WHERE published=false") adds latency (poll interval) and load on the DB. CDC tails the database's replication log directly — the same mechanism used for physical replica sync — so publishing latency approaches real-time (milliseconds) with near-zero extra query load on the primary.</p>
<p><strong>Interview insight:</strong> whenever a design has a service that both writes to its DB and needs to notify other services, say "outbox pattern" explicitly rather than "the service writes to the DB and publishes to Kafka" — the latter has a silent correctness gap (the dual-write problem) that experienced interviewers listen for.</p>`, difficulty: 'hard', tags: ['outbox-pattern', 'messaging', 'distributed-transactions'] }
    ]},
    { title: 'Communication & APIs', questions: [
      { id: 'hld-36', q: 'REST vs GraphQL vs gRPC — compare and give a decision framework.', a: `<table><tr><th></th><th>REST</th><th>GraphQL</th><th>gRPC</th></tr>
<tr><td>Data shape</td><td>Server-defined per endpoint — over/under-fetching common</td><td>Client specifies exact fields needed in one query</td><td>Server-defined via Protobuf schema, strongly typed</td></tr>
<tr><td>Transport/format</td><td>HTTP/1.1 or 2, JSON (text)</td><td>Usually HTTP + JSON, single endpoint</td><td>HTTP/2, binary Protobuf — smaller payloads, faster parsing</td></tr>
<tr><td>Caching</td><td>Native HTTP caching (GET + Cache-Control) works out of the box</td><td>Hard — POST-based single endpoint defeats HTTP caching; needs app-level caching (persisted queries, normalized client cache)</td><td>No built-in HTTP caching; app-level only</td></tr>
<tr><td>Streaming</td><td>No (without extensions like SSE)</td><td>Subscriptions (usually over WebSocket)</td><td>Native bidirectional streaming built into the protocol</td></tr>
<tr><td>Browser support</td><td>Universal</td><td>Universal (it's just HTTP)</td><td>Poor — browsers can't do real gRPC directly, need grpc-web + a proxy</td></tr>
<tr><td>Tooling/codegen</td><td>OpenAPI (optional, bolted on)</td><td>Strong schema + introspection + codegen ecosystem</td><td>Protobuf compiler generates typed clients/servers in many languages</td></tr>
<tr><td>Best for</td><td>Public APIs, simple CRUD, need HTTP caching</td><td>Complex UIs aggregating many resources (mobile apps avoiding N round trips), multiple client teams with different data needs</td><td>Internal service-to-service calls, low-latency/high-throughput, polyglot microservices</td></tr>
</table>
<h4>Decision framework</h4>
<ol>
<li><strong>Public-facing API, need simplicity and HTTP-native caching/CDN?</strong> → REST.</li>
<li><strong>Client-facing (mobile/web) with deeply nested or highly variable data needs across screens, multiple frontend teams?</strong> → GraphQL — the classic motivator is "mobile needs 5 fields, web needs 40, from the same underlying resources," avoiding either over-fetching or endpoint proliferation.</li>
<li><strong>Internal microservice-to-microservice calls where you control both ends, care about latency/throughput, and want strict contracts?</strong> → gRPC.</li>
</ol>
<p><strong>Nuance to voice:</strong> these aren't mutually exclusive in one system — a common real architecture is gRPC internally between services, with a GraphQL or REST gateway facing the public/client. Also mention GraphQL's operational costs: N+1 query problems (solved via DataLoader batching), harder rate limiting (query complexity varies wildly per request, needs cost-based limiting rather than simple request counting), and caching requiring real engineering effort.</p>`, difficulty: 'medium', tags: ['rest', 'graphql', 'grpc', 'api-design'] },
      { id: 'hld-37', q: 'How do you approach API versioning and pagination at scale?', a: `<h4>API versioning</h4>
<table><tr><th>Strategy</th><th>Example</th><th>Tradeoff</th></tr>
<tr><td>URI path</td><td><code>/v1/users</code>, <code>/v2/users</code></td><td>Most explicit and cacheable; clutters URLs; "REST purists" object that the resource identity shouldn't change</td></tr>
<tr><td>Query param</td><td><code>/users?version=2</code></td><td>Easy to default; less visible, easy to forget to pin</td></tr>
<tr><td>Header</td><td><code>Accept: application/vnd.api+json;version=2</code></td><td>Clean URLs; less discoverable, harder to test with a browser</td></tr>
<tr><td>No versioning, additive-only changes</td><td>Only ever add optional fields, never remove/rename</td><td>Simplest for clients (no breakage ever) but constrains schema evolution long-term</td></tr>
</table>
<p><strong>Practical guidance:</strong> prefer additive, backward-compatible changes as the default (add optional fields, never repurpose existing ones); reserve a hard version bump for genuine breaking changes; deprecate old versions with a sunset header and a real timeline (e.g. 12 months), and track version usage in metrics before turning one off.</p>
<h4>Pagination</h4>
<table><tr><th>Strategy</th><th>Mechanism</th><th>Tradeoff</th></tr>
<tr><td>Offset/limit</td><td><code>?offset=200&amp;limit=20</code></td><td>Simple, supports jumping to arbitrary pages; O(offset) cost in the DB (must scan/skip rows) — slow for deep pages; unstable if rows are inserted/deleted between requests (skips or duplicates)</td></tr>
<tr><td>Cursor-based (keyset)</td><td><code>?after=eyJpZCI6MTIzfQ</code> (opaque cursor encoding last-seen sort key)</td><td>O(1) via an indexed WHERE id &gt; :cursor, stable under concurrent inserts, but no "jump to page 50" — only forward/backward traversal</td></tr>
<tr><td>Seek with composite key</td><td><code>WHERE (created_at, id) &lt; (:last_created_at, :last_id)</code></td><td>Handles ties in the sort column correctly (id as tiebreaker); the production-grade version of cursor pagination</td></tr>
</table>
<p><strong>At scale, cursor-based pagination is the default answer</strong> — feeds, search results, and infinite-scroll all use it (Twitter, Facebook GraphQL Relay's cursor spec) precisely because offset pagination degrades badly (page 10,000 means scanning and discarding 200,000 rows) and because feeds mutate constantly under concurrent writes. Offset pagination remains fine for small, mostly-static admin tables where "jump to page N" genuinely matters more than infinite-scroll performance.</p>`, difficulty: 'easy', tags: ['api-versioning', 'pagination', 'api-design'] },
      { id: 'hld-38', q: 'Explain rate limiting algorithms: token bucket, leaky bucket, fixed window, and sliding window. Tradeoffs?', a: `<table><tr><th>Algorithm</th><th>Mechanism</th><th>Allows bursts?</th><th>Tradeoff</th></tr>
<tr><td><strong>Token bucket</strong></td><td>Bucket holds up to N tokens, refilled at rate R/sec; each request consumes 1 token, rejected if empty</td><td>Yes, up to bucket size</td><td>Most widely used (AWS, Stripe) — flexible, allows short bursts while enforcing a long-run average rate; needs a little state (token count + last refill time) per client</td></tr>
<tr><td><strong>Leaky bucket</strong></td><td>Requests queue into a fixed-size bucket, processed (leaked) at a constant rate R regardless of arrival burstiness</td><td>No — smooths output to a strictly constant rate</td><td>Good when you need a constant downstream rate (protecting a fragile backend); adds queuing latency for bursts instead of rejecting them outright</td></tr>
<tr><td><strong>Fixed window</strong></td><td>Count requests per discrete window (e.g. per calendar minute), reset counter at window boundary</td><td>Edge burst problem</td><td>Simplest to implement (INCR + TTL in Redis); boundary flaw — a client can send N requests at 0:59 and another N at 1:00, achieving 2N in a 2-second span despite an "N per minute" limit</td></tr>
<tr><td><strong>Sliding window log</strong></td><td>Store timestamp of every request in the current window; count entries within the last window on each check</td><td>No boundary flaw</td><td>Precise, but memory grows with request volume per client — needs a sorted set (Redis ZSET) with old entries trimmed</td></tr>
<tr><td><strong>Sliding window counter</strong></td><td>Weighted average of current and previous fixed windows based on how far into the current window you are</td><td>Approximate fix</td><td>Good approximation of sliding log with fixed-window's O(1) memory — the common production compromise</td></tr>
</table>
<h4>Where to enforce it</h4>
<p>Rate limiting typically sits at the API gateway/edge (protects all backend services uniformly, cheap to change limits centrally) and/or per-service for fine-grained business rules (e.g. "5 login attempts per 15 min" is a security control, not just traffic shaping). Store counters in Redis (shared state across app instances) using INCR with an EXPIRE, or the sliding-window-counter formula for accuracy without unbounded memory.</p>
<p><strong>Interview insight:</strong> the strongest answer names token bucket as the general-purpose default (Stripe's and AWS's public rate-limit docs both describe token-bucket-like behavior) while explicitly calling out the fixed-window boundary bug as the classic naive-implementation mistake — that specific detail is a common interviewer probe.</p>`, difficulty: 'medium', tags: ['rate-limiting', 'token-bucket', 'api-design'] },
      { id: 'hld-39', q: 'Compare WebSockets, Server-Sent Events (SSE), long polling, and short polling. How do you scale WebSockets across multiple servers?', a: `<table><tr><th></th><th>Short polling</th><th>Long polling</th><th>SSE</th><th>WebSockets</th></tr>
<tr><td>Direction</td><td>Client → server, repeated</td><td>Client → server, server holds response until data/timeout</td><td>Server → client only, one persistent HTTP connection</td><td>Full duplex, persistent connection</td></tr>
<tr><td>Latency</td><td>Up to poll interval (e.g. 5s)</td><td>Near-real-time (server responds as soon as data's ready)</td><td>Real-time</td><td>Real-time, lowest overhead per message</td></tr>
<tr><td>Server cost</td><td>Many wasted empty requests</td><td>One held connection per client, re-established after each response</td><td>One long-lived connection per client, simple HTTP</td><td>One long-lived connection per client, needs a stateful connection registry</td></tr>
<tr><td>Browser support/protocol</td><td>Trivial, any HTTP client</td><td>Trivial, any HTTP client</td><td>Native EventSource API, auto-reconnect built in; HTTP/1.1 (with proxies) can limit concurrent connections per domain</td><td>Needs the WebSocket protocol (ws://), proxies/LBs must support Upgrade</td></tr>
<tr><td>Best for</td><td>Simplicity over freshness, low-frequency updates</td><td>Simple near-real-time without WebSocket infra (notifications badge)</td><td>Server-push-only feeds — live scores, stock tickers, activity feeds</td><td>Bidirectional interactive — chat, collaborative editing, multiplayer, trading</td></tr>
</table>
<h4>Scaling WebSockets across multiple servers</h4>
<p>The core problem: a WebSocket connection is <strong>stateful and pinned</strong> to whichever server accepted it — if user A (connected to server 1) sends a message to user B (connected to server 2), server 1 has no direct way to reach B.</p>
<ol>
<li><strong>Sticky sessions at the LB:</strong> route a client's initial handshake and all subsequent traffic to the same server (via cookie or IP hash) — necessary but insufficient alone, since it doesn't solve cross-server delivery.</li>
<li><strong>Shared pub/sub backplane:</strong> every WebSocket server subscribes to a shared broker (Redis Pub/Sub, Kafka, or NATS). When server 1 needs to deliver to user B, it publishes to a channel; server 2 (which holds B's actual socket) is subscribed and pushes it down B's connection. This is the standard pattern (Socket.IO's Redis adapter, Slack, Discord all use variants of this).</li>
<li><strong>Connection registry:</strong> maintain a mapping of user_id → server_id (in Redis) so you can route a targeted message to the right server directly rather than broadcasting to all servers and having them filter (broadcasting works for small clusters but wastes bandwidth at scale).</li>
<li><strong>Presence and reconnection:</strong> on disconnect, remove from the registry (with a grace period for flaky networks); on reconnect, clients should request any missed messages since their last known message ID rather than assuming nothing was missed.</li>
</ol>
<p><strong>Interview insight:</strong> "just use WebSockets" without addressing the multi-server fan-out problem is incomplete — always mention the pub/sub backplane the moment your design has more than one WebSocket server, which is true the moment you need more than roughly 10-50k concurrent connections on a single box.</p>`, difficulty: 'medium', tags: ['websockets', 'sse', 'polling', 'realtime'] },
      { id: 'hld-40', q: 'How do webhooks work, and how do you design them for reliability and security?', a: `<p>A webhook is a reversal of the normal request model: instead of your app polling a third party for updates, you register a URL, and the third party makes an HTTP POST to it whenever a relevant event occurs (e.g. Stripe calling your endpoint when a payment succeeds).</p>
<h4>Reliability</h4>
<ul>
<li><strong>Retries with exponential backoff:</strong> your endpoint can be down or slow; the sender should retry on non-2xx responses or timeouts, with increasing delays (e.g. 1s, 5s, 30s, 5min, 1hr) over a bounded window (e.g. 24–72 hours) before giving up.</li>
<li><strong>Idempotency on the receiver:</strong> retries mean the same event may arrive more than once — include a unique event ID in the payload and have the receiver deduplicate (same idempotent-consumer pattern as message queues) before acting on it.</li>
<li><strong>Fast acknowledgment:</strong> the receiver should respond 200 immediately after durably queuing the event (e.g. write to its own DB/queue), then process asynchronously — doing slow synchronous work in the webhook handler risks timeouts that trigger unnecessary retries and duplicate processing.</li>
<li><strong>Dead-letter / manual replay:</strong> after exhausting retries, log the failed delivery and expose a way to manually replay it (Stripe's dashboard lets you resend a specific webhook event) — this is the DLQ pattern applied to HTTP callbacks.</li>
</ul>
<h4>Security</h4>
<ul>
<li><strong>Signature verification (HMAC):</strong> the sender signs the payload with a shared secret (e.g. <code>X-Signature: HMAC-SHA256(secret, body)</code>); the receiver recomputes the signature and compares, rejecting mismatches — this proves the request genuinely came from the claimed sender and wasn't forged or tampered with in transit.</li>
<li><strong>Timestamp + replay protection:</strong> include a timestamp in the signed payload and reject requests older than a few minutes, preventing a captured request from being replayed later.</li>
<li><strong>HTTPS only,</strong> and ideally IP allowlisting if the sender publishes a stable IP range.</li>
<li><strong>Constant-time comparison</strong> for the signature check, to avoid timing attacks leaking the secret byte-by-byte.</li>
</ul>
<p><strong>Interview insight:</strong> if a design includes "notify the third party via webhook," mention HMAC signing and idempotent, fast-acking receivers unprompted — these two details (security + reliability) are exactly what separates a toy webhook implementation from a production one, and this exact scenario is common in payment-system and integration-platform interview questions.</p>`, difficulty: 'easy', tags: ['webhooks', 'api-design', 'security'] },
      { id: 'hld-41', q: 'Microservices vs monolith — give an honest tradeoff analysis, and explain the "distributed monolith" trap.', a: `<table><tr><th>Dimension</th><th>Monolith</th><th>Microservices</th></tr>
<tr><td>Deployment</td><td>One unit, simple CI/CD</td><td>Independent deploys per service — faster iteration per team, but more moving pipelines</td></tr>
<tr><td>Scaling</td><td>Scale the whole app even if one part is the bottleneck</td><td>Scale exactly the hot service (e.g. scale the search service 10× without touching billing)</td></tr>
<tr><td>Team ownership</td><td>Shared codebase — coordination overhead grows with team size (merge conflicts, release trains)</td><td>Clear service boundaries let teams own and deploy independently — the primary organizational reason to adopt them (Conway's Law: architecture mirrors org structure)</td></tr>
<tr><td>Debugging</td><td>One stack trace, one log stream</td><td>A single user request spans N services — requires distributed tracing to reconstruct</td></tr>
<tr><td>Data consistency</td><td>One database, real ACID transactions across entities</td><td>Data is split per service — cross-service transactions need sagas, eventual consistency</td></tr>
<tr><td>Latency</td><td>In-process function calls (nanoseconds)</td><td>Network calls between services (0.5–5ms same-DC, adds up per hop)</td></tr>
<tr><td>Failure isolation</td><td>A bug in one module can crash the whole process</td><td>A failing service degrades gracefully if callers have circuit breakers/fallbacks (but see below)</td></tr>
<tr><td>Operational cost</td><td>Low — one thing to deploy, monitor, and scale</td><td>High — N services each need CI/CD, monitoring, on-call, service discovery, versioned contracts</td></tr>
</table>
<h4>The distributed monolith trap</h4>
<p>This is the failure mode where a team splits a monolith into services but keeps monolith-era coupling: services share a database, deploy in lockstep because of tightly coupled synchronous call chains, and a change to one service's API requires simultaneously updating three others. The result is <strong>all of microservices' costs (network latency, operational complexity, harder debugging) with none of its benefits (independent deployability, failure isolation)</strong> — often worse than the monolith it replaced.</p>
<h4>Signals you're in the trap</h4>
<ul>
<li>Services can't be deployed independently without breaking each other.</li>
<li>A shared database that multiple services write to directly (defeats the whole point of service boundaries).</li>
<li>Synchronous call chains 5+ services deep for a single user request (fragile, high latency, cascading failures without robust circuit breaking).</li>
<li>You need to spin up 15 services locally just to test one feature.</li>
</ul>
<p><strong>Interview insight:</strong> the honest, senior-level answer to "should this be microservices?" is "start with a well-modularized monolith; split into services when you have a specific pain point — independent scaling needs, independent team ownership, or a genuinely different tech stack requirement — not by default." Naming the distributed monolith trap unprompted is a strong signal you've actually worked in a microservices org, not just read about the pattern.</p>`, difficulty: 'medium', tags: ['microservices', 'monolith', 'architecture'] },
      { id: 'hld-42', q: 'What is service discovery, and how does it work in a dynamic microservices environment?', a: `<p>In a world of autoscaling, rolling deploys, and container orchestration, service instances come and go constantly with changing IPs — hardcoding "order-service is at 10.0.1.5:8080" breaks the moment that pod restarts. Service discovery is the mechanism by which callers find the current, healthy set of addresses for a service.</p>
<h4>Client-side discovery</h4>
<p>The calling service queries a registry directly (e.g. asks Consul/Eureka/etcd "give me healthy instances of order-service"), then load-balances among the results itself. Pro: no extra network hop. Con: discovery logic (and retry/LB logic) is duplicated in every client, often per-language client libraries (Netflix's original Eureka + Ribbon model).</p>
<h4>Server-side discovery</h4>
<p>The caller just sends the request to a well-known address (a load balancer or service mesh sidecar); that intermediary looks up the registry and forwards. Pro: caller stays simple (no discovery logic), consistent behavior across languages. Con: an extra hop, and the LB/mesh itself must scale and stay available. This is the model used by Kubernetes Services (kube-proxy routes to healthy pod IPs via iptables/IPVS) and by service meshes (Envoy sidecars in Istio/Linkerd).</p>
<h4>How the registry stays accurate</h4>
<ul>
<li><strong>Self-registration:</strong> instances register themselves with the registry on startup and deregister (or let a TTL lapse) on shutdown.</li>
<li><strong>Third-party registration:</strong> an external agent (Kubernetes control plane) watches instance lifecycle and updates the registry — avoids embedding registry logic in every service.</li>
<li><strong>Health checks:</strong> the registry (or the orchestrator) actively probes instances and removes unhealthy ones from the discoverable set — this is the same liveness/readiness distinction as load balancer health checks.</li>
</ul>
<p><strong>DNS-based discovery</strong> is a simpler, common special case: Kubernetes gives every Service a stable DNS name (order-service.namespace.svc.cluster.local) that resolves to a virtual IP, with kube-proxy handling the actual routing to live pods behind it — most teams never touch a "real" service registry directly because Kubernetes or their cloud provider's mesh handles this transparently.</p>
<p><strong>Interview insight:</strong> in a modern interview, it's fine (and often expected) to say "Kubernetes/the service mesh handles discovery for us via DNS + a virtual IP" rather than designing a registry from scratch — knowing when infrastructure already solves a problem is itself a signal of experience.</p>`, difficulty: 'medium', tags: ['service-discovery', 'microservices', 'kubernetes'] },
      { id: 'hld-43', q: 'Explain the core resilience patterns: circuit breaker, retry, timeout, and bulkhead. How do they compose?', a: `<p>In a distributed system, remote calls fail — networks partition, downstream services slow down or crash. These four patterns limit how far a failure spreads (fault isolation) rather than trying to prevent failures outright.</p>
<ul>
<li><strong>Timeout:</strong> the most basic — never wait indefinitely for a response. Without one, a slow downstream dependency exhausts the caller's threads/connections while they all block waiting, taking the caller down too (a classic cascading failure). Set timeouts based on measured p99 latency of the dependency, not an arbitrary round number.</li>
<li><strong>Retry:</strong> re-attempt a failed call, since many failures are transient (a brief network blip, a momentarily overloaded instance). Must use exponential backoff + jitter (never fixed-interval retries — synchronized retries from many clients create a "retry storm" that keeps a recovering service down) and must be bounded (max attempts) and only applied to idempotent operations (retrying a non-idempotent POST can duplicate a charge — pair with idempotency keys).</li>
<li><strong>Circuit breaker:</strong> tracks failure rate of calls to a dependency; once failures exceed a threshold (e.g. &gt;50% of the last 20 calls), it "opens" — subsequent calls fail immediately without even attempting the network call, for a cooldown period. This gives the struggling downstream service room to recover instead of being hammered by continuous retries, and gives the caller fast failure instead of slow timeouts. After the cooldown, it goes "half-open," allowing a trial request through — success closes the breaker again, failure re-opens it.</li>
<li><strong>Bulkhead:</strong> named after ship compartments — isolate resources (thread pools, connection pools) per dependency so that one slow/failing dependency can't exhaust resources needed for calls to other, healthy dependencies. E.g. give the recommendations-service call its own thread pool of 10, separate from the payments-service call's pool of 20, so a recommendations outage doesn't starve payment processing of threads.</li>
</ul>
<h4>How they compose (typical call flow)</h4>
<ol>
<li>Call runs inside a <strong>bulkhead</strong> (dedicated pool) so it can't starve unrelated calls.</li>
<li>Each attempt has a <strong>timeout</strong> so it can't hang forever.</li>
<li>On failure, <strong>retry</strong> with backoff + jitter, up to a cap.</li>
<li>The <strong>circuit breaker</strong> wraps the whole retry loop, tracking overall success/failure rate — if it's open, skip the network call and retries entirely, go straight to a fallback (cached data, default value, or a graceful error).</li>
</ol>
<p><strong>Interview insight:</strong> libraries like Resilience4j, Hystrix (legacy), and Envoy/Istio implement all four out of the box at the infrastructure layer — mentioning that these are typically configured declaratively in a service mesh rather than hand-rolled in application code shows awareness of how this is actually done in production.</p>`, difficulty: 'hard', tags: ['circuit-breaker', 'resilience', 'retry', 'microservices'] },
      { id: 'hld-44', q: 'How do you approach authentication and authorization at scale? Compare JWT vs opaque tokens, and describe OAuth2/SSO.', a: `<h4>JWT vs opaque token + introspection</h4>
<table><tr><th></th><th>JWT (self-contained)</th><th>Opaque token + introspection</th></tr>
<tr><td>Validation</td><td>Any service verifies the signature locally (public key or shared secret) — no network call</td><td>Service must call the auth server's introspection endpoint on every request to check validity</td></tr>
<tr><td>Latency</td><td>Fast — no extra hop</td><td>Extra network round trip per validation (mitigated by short-lived local caching)</td></tr>
<tr><td>Revocation</td><td>Hard — a JWT is valid until it expires; no way to invalidate early without extra infrastructure (a revocation/deny list, defeating the "no lookup" benefit)</td><td>Instant — revoke at the auth server, next introspection call reflects it immediately</td></tr>
<tr><td>Payload exposure</td><td>Claims are visible to anyone (base64, not encrypted, unless using JWE) — don't put secrets in it</td><td>Token is a random string; no information leaks even if intercepted before TLS</td></tr>
<tr><td>Best for</td><td>High-throughput microservices where avoiding a network hop per call matters, short-lived access tokens</td><td>Systems needing instant revocation (e.g. security-sensitive admin actions), or where token content must stay server-side</td></tr>
</table>
<p><strong>Common production compromise:</strong> short-lived JWT access tokens (5–15 min) for low-latency validation, paired with a long-lived opaque refresh token that's checked against the auth server — bounds the revocation-lag problem to the access token's short TTL while keeping most requests fast.</p>
<h4>OAuth2 flows</h4>
<ul>
<li><strong>Authorization Code (+ PKCE):</strong> the standard for web/mobile apps — user is redirected to the auth server, logs in, grants consent, gets redirected back with a one-time code that the app's backend exchanges for tokens. PKCE (Proof Key for Code Exchange) prevents interception of the code on public clients (SPAs, mobile) that can't safely hold a client secret.</li>
<li><strong>Client Credentials:</strong> service-to-service, no user involved — a service authenticates with its own client ID/secret to get a token representing itself.</li>
<li><strong>Implicit flow:</strong> deprecated — returned tokens directly in the redirect URL fragment, exposed to browser history/referrer leaks; replaced by Authorization Code + PKCE even for SPAs.</li>
</ul>
<h4>SSO (Single Sign-On)</h4>
<p>A user authenticates once with an identity provider (Okta, Google Workspace, Azure AD) and gains access to multiple independent applications without re-entering credentials, via SAML or OIDC (OAuth2's identity layer). The IdP issues a token/assertion that each application trusts (via a pre-established trust relationship and shared/public keys) rather than each app maintaining its own password database.</p>
<h4>API keys vs user auth</h4>
<p>API keys authenticate an <em>application/caller</em> (not a specific end user) for server-to-server or third-party integration access — simpler than OAuth, but weaker (no expiry by default, no scoped consent flow, and if leaked, must be manually rotated). Use OAuth2 client credentials instead when you need scoped, expiring, revocable service identity.</p>
<p><strong>Interview insight:</strong> for "design auth for our API" questions, the strong answer names the specific flow (Authorization Code + PKCE for the web app, client credentials for service-to-service) rather than saying "we'll use OAuth" generically — precision here signals real hands-on experience.</p>`, difficulty: 'hard', tags: ['authentication', 'authorization', 'oauth2', 'jwt'] }
    ]},
    { title: 'Case Studies', questions: [
      { id: 'hld-45', q: 'Design a URL shortener (like bit.ly). Walk through the full design.', a: `<h4>Requirements</h4>
<p>Functional: shorten a long URL to a short one; redirect short → long; optional custom aliases and expiry. Non-functional: redirect latency &lt;50ms, high read:write ratio (~100:1), shortened URLs should be unguessable-ish but not required to be cryptographically secure, 99.9%+ availability (a broken redirect is highly visible).</p>
<h4>Estimation</h4>
<p>Assume 100M new URLs/month → ~40 writes/sec average. Reads (redirects) at 100:1 → ~4,000 QPS average, ~12,000 peak. Storage: 100M/month × 500 bytes/record (long URL + metadata) ≈ 50GB/month ≈ 3TB over 5 years — trivially fits a single DB with room to spare; the bottleneck is read QPS, not storage.</p>
<h4>API design</h4>
<ul><li><code>POST /shorten {long_url, custom_alias?, expiry?} → {short_url}</code></li><li><code>GET /{short_code} → 301/302 redirect to long_url</code></li></ul>
<p>Use 302 (temporary redirect) not 301 if you want to keep tracking clicks/analytics on every hit — a 301 gets cached by browsers, so you'd stop seeing repeat traffic.</p>
<h4>Data model</h4>
<p>Single table: <code>short_code (PK), long_url, created_at, expires_at, user_id, click_count</code>. Key-value shape — no joins needed — so this scales trivially onto a KV/wide-column store (DynamoDB/Cassandra) once volume outgrows a single Postgres instance, or stays on Postgres for a long time given the modest write rate above.</p>
<h4>High-level architecture</h4>
<ol><li>Client → CDN/LB → app servers (stateless).</li><li>Write path: app server generates a unique short_code, writes to DB, returns short URL.</li><li>Read path: app server looks up short_code in cache (Redis) → falls to DB on miss → returns 302.</li></ol>
<h4>Deep dive: generating the short code</h4>
<table><tr><th>Approach</th><th>How</th><th>Tradeoff</th></tr>
<tr><td>Base62 encode an auto-increment ID</td><td>DB assigns sequential id (1, 2, 3…), encode as base62 (a-zA-Z0-9) → 7 chars covers 62^7 ≈ 3.5 trillion codes</td><td>Simple, no collisions by construction; sequential IDs are guessable/enumerable and require a centralized ID generator (or a distributed one like Snowflake/pre-allocated ID ranges per app server to avoid a single point of contention)</td></tr>
<tr><td>Hash the long URL (MD5/SHA-256, take first 7 chars)</td><td>Deterministic — same URL always maps to the same code</td><td>Collisions possible at 7 chars (need a collision-check-and-retry loop against the DB); can't easily support the same URL shortened twice with different codes for different users</td></tr>
<tr><td>Random 7-char string</td><td>Generate randomly, check DB for uniqueness, retry on collision</td><td>Simple and unguessable; collision probability at 62^7 codes is negligible until a large fraction are used, but every write pays a uniqueness check</td></tr>
</table>
<p>Pre-allocating ID ranges per app server (each server reserves e.g. IDs 1M–2M from a central counter) avoids a DB round-trip per shorten request while avoiding collisions across servers — this is the practical answer for high write throughput.</p>
<h4>Bottlenecks</h4>
<p>Read path is the hot spot at 4-12k QPS — a Redis cache in front of the DB, sized to hold the hot fraction of URLs (recent + popular ones follow a power law), handles this comfortably (single Redis node does 100k+ ops/sec). Cache miss falls through to DB, which at this write rate is comfortably a single primary + a couple of read replicas. Add a CDN/edge cache for extremely hot redirects (viral links) to avoid even hitting your app servers.</p>`, difficulty: 'medium', tags: ['case-study', 'url-shortener'] },
      { id: 'hld-46', q: 'Design a rate limiter as a standalone service used by many other services.', a: `<h4>Requirements</h4>
<p>Functional: given a key (user ID, IP, API key) and a rule (e.g. 100 req/min), decide allow/deny for each incoming request; support different limits per client/endpoint. Non-functional: the limiter must add negligible latency (&lt;5ms) since it sits on every request's critical path, must be accurate enough to prevent abuse without being pedantically exact, and must itself be highly available (a rate limiter outage shouldn't take down the services it protects).</p>
<h4>Estimation</h4>
<p>If it fronts services doing 500k QPS total, the limiter must handle 500k checks/sec — this is a pure low-latency, high-throughput key-value counter workload, which points directly at an in-memory store.</p>
<h4>API design</h4>
<p><code>POST /check {key, limit, window_seconds} → {allowed: bool, remaining: int, retry_after_ms: int}</code>, called synchronously by other services (as a library call to a shared Redis, or a gRPC call to a dedicated limiter service).</p>
<h4>Data model</h4>
<p>No persistent DB needed — state is transient counters. Redis is the natural store: <code>key = "ratelimit:{client_id}:{endpoint}"</code>, value = token count or a sorted set of timestamps (for sliding window log), with a TTL matching the window.</p>
<h4>High-level architecture</h4>
<ol><li>Requests hit the API gateway/service, which calls the rate limiter (as a library talking to shared Redis, or a sidecar) before proceeding.</li><li>Limiter runs the chosen algorithm (token bucket recommended — see algorithm comparison question) against Redis using an atomic Lua script (to avoid race conditions between read-count and increment-count as separate ops).</li><li>If denied, the caller returns 429 with a Retry-After header.</li></ol>
<h4>Deep dive: making it fast and correct under concurrency</h4>
<ul>
<li><strong>Atomicity:</strong> "check remaining tokens, then decrement" as two separate Redis calls races under concurrent requests from the same client — implement as a single Lua script (Redis executes scripts atomically) or use Redis's native <code>CL.THROTTLE</code> (Redis Cell module implementing token bucket natively).</li>
<li><strong>Distributed/global rate limiting:</strong> if the limiter runs on multiple nodes fronting a shared Redis, all nodes see consistent state (Redis is the single source of truth) — the risk is Redis becoming a bottleneck or single point of failure at very high QPS; mitigate with Redis Cluster sharding by client key, and accept slight approximation if using local in-memory counters with periodic sync for extreme scale (trading accuracy for eliminating the network hop entirely).</li>
<li><strong>Fail-open vs fail-closed:</strong> if Redis itself is down, decide explicitly — fail-open (allow all requests, risk abuse) protects availability; fail-closed (deny all) protects the backend but turns a cache outage into a full outage. Most production systems fail-open for rate limiters specifically, since an availability outage is usually worse than temporarily uncapped traffic.</li>
</ul>
<h4>Bottlenecks</h4>
<p>Redis is the single shared dependency — shard it by client key hash to scale horizontally, and keep the limiter's own logic (the Lua script) O(1) per check. Watch for hot keys (one abusive client hammering a single counter) — this is a legitimate instance of the hot-key problem, mitigated by co-locating the limiter check physically close to where the counter lives.</p>`, difficulty: 'medium', tags: ['case-study', 'rate-limiter'] },
      { id: 'hld-47', q: 'Design a chat application like WhatsApp: message delivery, ordering, delivery receipts, and fan-out.', a: `<h4>Requirements</h4>
<p>Functional: 1:1 and group messaging, delivery receipts (sent/delivered/read), online presence, message history sync across devices. Non-functional: message delivery latency &lt;200ms, messages must not be lost, ordering preserved per conversation, support 100M+ DAU.</p>
<h4>Estimation</h4>
<p>100M DAU, avg 40 messages/day sent → 4B messages/day ≈ 46,000 QPS average, ~150,000 peak. Storage: 4B messages/day × ~200 bytes ≈ 800GB/day ≈ 290TB/year for text alone (media stored separately in object storage). Each message may fan out to a handful of devices per recipient (multi-device sync) and to N members in group chats.</p>
<h4>API design</h4>
<p>Primarily WebSocket-based, not REST: client opens a persistent connection; <code>SEND {to, conversation_id, client_msg_id, body}</code>, server responds <code>ACK {server_msg_id, timestamp}</code>, and pushes <code>DELIVER {msg}</code> to the recipient's active connection(s). REST endpoints cover history fetch (<code>GET /conversations/{id}/messages?before=cursor</code>) and initial sync.</p>
<h4>Data model</h4>
<p>Messages table partitioned/sharded by conversation_id: <code>message_id (sortable, e.g. Snowflake ID), conversation_id, sender_id, body, sent_at, status</code>. A separate per-recipient delivery-status table (<code>message_id, recipient_id, status, updated_at</code>) since receipts are per-recipient in group chats.</p>
<h4>High-level architecture</h4>
<ol><li>Clients hold a persistent WebSocket to a "chat gateway" server (see WebSocket scaling question — a Redis/Kafka pub/sub backplane routes cross-server delivery).</li><li>On send: gateway writes the message durably (DB or a Kafka topic keyed by conversation_id for ordering) before acking the sender — never ack before durability.</li><li>Gateway looks up the recipient's connection location (registry) and pushes directly if online; if offline, a push notification (APNs/FCM) is sent and the message waits in the DB for the client to sync on reconnect.</li></ol>
<h4>Deep dives</h4>
<ul>
<li><strong>Ordering:</strong> assign each message a monotonically increasing ID per conversation (client-side client_msg_id for dedup + server-assigned sequence number for order) so clients can detect gaps and re-sync; Kafka partitioned by conversation_id naturally preserves per-conversation order if used as the durability/fan-out layer.</li>
<li><strong>Delivery receipts:</strong> three states — <strong>sent</strong> (server has durably stored it), <strong>delivered</strong> (recipient device has it, acked over the socket), <strong>read</strong> (recipient opened the conversation, client sends a read receipt event). Each state transition is itself a small message that must also be reliably delivered back to the sender — same infrastructure, different payload.</li>
<li><strong>Group fan-out:</strong> for a group of 200 members, one send fans out to up to 200 recipient deliveries — for very large groups/channels this starts to resemble the celebrity fan-out problem (see news feed question); WhatsApp caps group size (1024) partly for this reason, and broadcast-style channels use pull-based or batched delivery instead of full push fan-out.</li>
<li><strong>Multi-device sync:</strong> each message must be delivered to all of a user's logged-in devices, and a "read" on one device should sync to others — treat devices as multiple recipients under one user_id.</li>
</ul>
<h4>Bottlenecks</h4>
<p>The WebSocket connection tier is the primary scaling axis (100M DAU concurrent-online might be ~20-30M sockets at peak, requiring thousands of gateway servers behind the pub/sub backplane); message storage is write-heavy and benefits from sharding by conversation_id, keeping all of one conversation's messages co-located for cheap history reads.</p>`, difficulty: 'hard', tags: ['case-study', 'chat', 'websockets', 'messaging'] },
      { id: 'hld-48', q: 'Design a news feed system (like Facebook/Instagram). Push vs pull fan-out, and the celebrity problem.', a: `<h4>Requirements</h4>
<p>Functional: users follow others, post content, view a reverse-chronological or ranked feed of followed users' posts. Non-functional: feed load latency &lt;200ms (p99), eventual consistency acceptable (a post appearing a few seconds late is fine), support highly skewed follower distributions (most users have few followers, some have 100M+).</p>
<h4>Estimation</h4>
<p>500M DAU, each posts 0.5 times/day → 250M posts/day (~3,000 QPS avg). Each user views their feed ~10 times/day → 5B feed reads/day (~58,000 QPS avg, ~150k peak). Average user follows 200 people — computing a feed by querying 200 people's posts at read time is 200 index lookups, expensive at 150k QPS.</p>
<h4>API design</h4>
<p><code>POST /posts {content} → {post_id}</code>; <code>GET /feed?cursor=... → {posts[], next_cursor}</code> (cursor-based pagination, see pagination question).</p>
<h4>Data model</h4>
<p>Posts table (post_id, author_id, content, created_at) sharded by author_id. Follows table (follower_id, followee_id). Feed cache per user: a list of post_ids, stored in Redis as a sorted set scored by timestamp.</p>
<h4>High-level architecture — the fan-out decision</h4>
<table><tr><th>Approach</th><th>Mechanism</th><th>Tradeoff</th></tr>
<tr><td><strong>Fan-out on write (push)</strong></td><td>When user posts, immediately insert the post_id into every follower's precomputed feed list (Redis sorted set)</td><td>Feed reads are O(1) (just read the precomputed list) — fast reads; but a user with 100M followers triggers 100M writes for one post (the celebrity problem) — massive write amplification and latency spike</td></tr>
<tr><td><strong>Fan-out on read (pull)</strong></td><td>Feed is computed at read time by merging recent posts from all followees</td><td>No write amplification — posting is O(1); but reading is expensive (fetch + merge-sort N followees' recent posts on every feed load) — slow reads, especially for users who follow many accounts</td></tr>
<tr><td><strong>Hybrid (used in practice — Twitter, Instagram)</strong></td><td>Push fan-out for normal users (bounded follower count); for celebrities/high-follower accounts, skip push — followers' feed-read merges in the celebrity's recent posts directly (pull) at read time</td><td>Best of both: bounded write cost (celebrities are the exception, capped), bounded read cost (only merge in a small number of pull-based celebrity accounts per read, not all 200 followees)</td></tr>
</table>
<h4>Deep dives</h4>
<ul>
<li><strong>The celebrity/hotspot problem in depth:</strong> a threshold (e.g. &gt;1M followers) flags an account as "pull-only" — posting from such an account writes to a global "celebrity posts" store, not to millions of feed lists; regular users' feed reads merge their precomputed push-based feed with a lookup of celebrity accounts they follow.</li>
<li><strong>Feed ranking vs pure chronological:</strong> at scale, feeds are ranked (engagement prediction, recency, affinity) rather than pure reverse-chron — this is typically a separate ranking service that reorders the candidate set (from either fan-out path) rather than changing the fan-out mechanism itself.</li>
<li><strong>Staleness/consistency:</strong> feed being eventually consistent (new posts appear within seconds, not instantly) is an acceptable and expected tradeoff — state this explicitly against the non-functional requirements.</li>
</ul>
<h4>Bottlenecks</h4>
<p>Fan-out workers (processing the push writes) are the main scaling axis for the write path — run as an async queue-consumed job, not inline with the post-creation request, so posting latency doesn't depend on follower count. Feed cache (Redis) sizing follows the working set of active users, not all users.</p>`, difficulty: 'hard', tags: ['case-study', 'news-feed', 'fan-out'] },
      { id: 'hld-49', q: 'Design a video platform like YouTube: upload pipeline, transcoding, and adaptive bitrate streaming via a CDN.', a: `<h4>Requirements</h4>
<p>Functional: upload video, process into multiple qualities, stream to viewers adapting to their bandwidth, view counts/comments. Non-functional: uploads up to a few GB, playback start latency &lt;2s, smooth quality adaptation without rebuffering, massive read (view) traffic vs modest write (upload) traffic.</p>
<h4>Estimation</h4>
<p>500 hours of video uploaded/minute (YouTube's actual historical figure) at ~1GB/hour average → ~500GB/min raw ingest ≈ 720TB/day. After transcoding into ~5 resolutions × 2 codecs, storage multiplies roughly 3-5×, landing in the multi-PB/day range — this is unambiguously object storage + CDN territory, never a traditional DB for the video bytes themselves.</p>
<h4>API design</h4>
<p><code>POST /videos/upload-url → {presigned_url, video_id}</code> (client uploads directly to object storage, bypassing app servers for the large payload); <code>GET /videos/{id}/manifest.m3u8</code> (HLS manifest listing available quality variants); metadata CRUD as normal REST.</p>
<h4>Data model</h4>
<p>Videos table (video_id, owner_id, title, status: uploading/processing/ready, duration). Renditions table (video_id, resolution, codec, cdn_url, bitrate) — one row per transcoded output.</p>
<h4>High-level architecture</h4>
<ol><li><strong>Upload:</strong> client requests a presigned URL, uploads the raw file straight to object storage (S3) — the app server never touches the video bytes.</li><li>An event (S3 event notification → queue) triggers the <strong>transcoding pipeline</strong>: a job scheduler dispatches work to a fleet of transcoding workers.</li><li>Workers produce multiple resolution/bitrate variants (e.g. 240p/480p/720p/1080p/4K) and segment each into small chunks (2-10s) per the HLS or DASH spec, writing outputs back to object storage.</li><li>A CDN sits in front of object storage for all playback delivery — origin is only hit on cache miss.</li><li>Player fetches a manifest listing available quality variants and segment URLs, then adaptively switches between them.</li></ol>
<h4>Deep dive: adaptive bitrate streaming (HLS/DASH)</h4>
<ul>
<li>Video is encoded into several fixed bitrate/resolution "renditions," each chopped into short segments (e.g. 6s chunks), described by a manifest file.</li>
<li>The player continuously measures actual download throughput of recent segments and, based on that plus buffer health, chooses which rendition to request <em>next</em> — switching seamlessly between qualities without interrupting playback (this logic lives entirely client-side; the server just serves whichever segment is requested).</li>
<li>This is why "one file, one quality" doesn't work at scale — a fixed 1080p stream stalls for a user on a degraded 3G connection, while a fixed 480p stream wastes a fiber user's bandwidth; ABR solves both with the same content.</li>
</ul>
<h4>Deep dive: transcoding pipeline design</h4>
<p>Transcoding a large video is CPU-intensive and slow (minutes), so it must be async and parallelizable: split the source into chunks, transcode chunks in parallel across a worker fleet (autoscaled based on queue depth), then reassemble/verify — this is the classic distributed job scheduler pattern applied to video specifically. Track job status per video (uploading → processing → ready) so the UI can show progress and only expose playback once at least the lowest-quality rendition is ready (allowing near-immediate low-quality playback while higher qualities finish in the background).</p>
<h4>Bottlenecks</h4>
<p>Transcoding compute is the main cost/scaling axis on the write side (GPU-accelerated encoding helps); CDN egress bandwidth is the dominant cost on the read side, since video is by far the largest traffic volume in most consumer apps — origin shielding and long CDN TTLs on immutable segment files are essential to keep origin load low.</p>`, difficulty: 'hard', tags: ['case-study', 'video-streaming', 'cdn', 'transcoding'] },
      { id: 'hld-50', q: 'Design a ride-sharing service like Uber: geo-indexing and driver-rider matching.', a: `<h4>Requirements</h4>
<p>Functional: riders request a ride, see nearby drivers, get matched to one; drivers see nearby ride requests, accept/reject; live location tracking during the trip. Non-functional: matching latency &lt;5s, location updates every few seconds per active driver, must handle dense urban areas (thousands of drivers per few km²) without scanning the whole city per query.</p>
<h4>Estimation</h4>
<p>5M active drivers globally, each sending a location ping every 4s → ~1.25M location updates/sec globally. A single city might have 50k active drivers pinging every 4s → 12,500 updates/sec for that city's shard alone — this must be handled by in-memory structures, not a row-per-update relational write.</p>
<h4>API design</h4>
<p><code>POST /drivers/{id}/location {lat, lng}</code> (frequent, high volume); <code>POST /rides/request {pickup, dropoff} → {ride_id}</code>; <code>GET /rides/{id}/nearby-drivers</code> internally used by the matching service.</p>
<h4>Data model</h4>
<p>Driver current-location is ephemeral, high-churn state — lives in an in-memory geo-indexed store (Redis with GEOADD/GEOSEARCH, or a custom in-memory quadtree/geohash service), not the primary relational DB. Ride/trip records (ride_id, rider_id, driver_id, status, fare, route) live in a normal sharded relational store since they need transactional guarantees (fare calculation, payment).</p>
<h4>High-level architecture</h4>
<ol><li>Driver app streams location updates to a location service that updates the geo-index in near-real-time.</li><li>Rider requests a ride; the matching service queries the geo-index for drivers within a radius, filters by availability/rating, and ranks candidates (distance, ETA, driver acceptance rate).</li><li>Match proposal is pushed to the top candidate driver (via WebSocket/push notification) with a short accept window (e.g. 15s); on timeout or rejection, offer to the next candidate.</li><li>On acceptance, both parties get live-tracked via the location service for the trip duration.</li></ol>
<h4>Deep dive: geo-indexing — geohash vs quadtree</h4>
<table><tr><th></th><th>Geohash</th><th>Quadtree</th></tr>
<tr><td>Structure</td><td>Encode lat/lng into a base32 string where shared prefixes mean spatial proximity (e.g. "9q8yy" is within a small area); precision controlled by string length</td><td>Recursive spatial tree — each node splits into 4 quadrants until each leaf holds a bounded number of points</td></tr>
<tr><td>Storage</td><td>Fits naturally into any KV/sorted-set store keyed by prefix (Redis GEO commands use this internally); simple to shard by prefix</td><td>Needs a purpose-built tree structure, typically in-memory in application processes</td></tr>
<tr><td>Query</td><td>"Nearby" = same or neighboring geohash cells; edge case: two points very close together can have very different geohash strings near cell boundaries, requiring checking neighbor cells too</td><td>Naturally adapts cell size to point density — dense urban cores get small cells, sparse rural areas get large ones, giving more uniform query cost per area</td></tr>
<tr><td>Best for</td><td>Simplicity, leveraging existing Redis/DB infrastructure (most systems' practical choice)</td><td>Highly non-uniform density (Uber's actual H3 hexagonal grid system is a more sophisticated evolution of this same idea, chosen specifically to avoid geohash's boundary and distortion issues)</td></tr>
</table>
<p>Uber's real system (H3) uses a hexagonal hierarchical grid instead of geohash's rectangles specifically because hexagons have uniform distance to all neighbors (a rectangle's diagonal neighbor is farther than its edge neighbor), simplifying "find all nearby cells" logic.</p>
<h4>Bottlenecks</h4>
<p>The location-update ingest is the highest-QPS, most latency-sensitive path — sharded by geographic region (city) so each region's geo-index and matching service is independently scaled, and a driver's frequent pings never need to touch data for a different city.</p>`, difficulty: 'hard', tags: ['case-study', 'ride-sharing', 'geo-indexing'] },
      { id: 'hld-51', q: 'Design Twitter: timeline generation and search. How does search differ architecturally from the feed?', a: `<h4>Requirements</h4>
<p>Functional: post tweets (280 chars + media), follow users, view home timeline, search tweets by keyword/hashtag. Non-functional: timeline load &lt;200ms, search results &lt;500ms, handle extreme fan-out for viral tweets, search must handle typos/relevance ranking, not just exact match.</p>
<h4>Estimation</h4>
<p>500M tweets/day (~6,000 QPS avg write); ~800M timeline reads/day globally at peak concentrated in a few hours → high tens of thousands QPS; search volume typically exceeds post volume by 10x+ in most social platforms.</p>
<h4>Timeline generation</h4>
<p>Identical core problem to the news feed case study — hybrid push/pull fan-out with a celebrity threshold (this is in fact the canonical example that pattern was designed for at Twitter). One Twitter-specific nuance: <strong>retweets</strong> need to fan out as a reference to the original tweet_id (not a copy of content) so edits/deletes propagate, and a user's timeline entry stores (tweet_id, retweeted_by, timestamp) rather than duplicating tweet content per fan-out.</p>
<h4>Search — a fundamentally different data access pattern</h4>
<p>Timeline is "give me posts from a known, bounded set of people I follow" — an index keyed by author/follower relationships. Search is "find posts matching arbitrary keywords across the entire corpus of 500M tweets/day" — an entirely different query shape that a relational or feed-oriented store cannot answer efficiently.</p>
<ul>
<li><strong>Inverted index (Elasticsearch/Lucene):</strong> every tweet is tokenized and indexed word → list of tweet IDs (see the Elasticsearch deep-dive question). A search for "system design" intersects the posting lists for "system" and "design," then ranks by relevance (BM25) blended with recency and engagement signals — pure relevance ranking (like classic web search) isn't enough for a real-time platform; recency and engagement need to weigh in heavily since users expect to find what's happening <em>now</em>.</li>
<li><strong>Near-real-time indexing:</strong> tweets must become searchable within seconds of posting — the write path publishes to a queue that a search-indexing consumer picks up and pushes into Elasticsearch, decoupled from the tweet-write path so indexing latency/failures never block posting.</li>
<li><strong>Sharding the index:</strong> the search index is sharded (typically by time range, since most searches skew recent, or by a hash of tweet_id), with a query fan-out across shards and result merging — a very different sharding strategy than the timeline's author-based sharding.</li>
</ul>
<h4>High-level architecture</h4>
<ol><li>Tweet write → durable store (sharded by author_id) → async fan-out to follower timelines (Redis) → async publish to search-indexing queue.</li><li>Timeline read → Redis lookup (+ celebrity merge).</li><li>Search read → query Elasticsearch cluster → rank → return.</li></ol>
<h4>Bottlenecks</h4>
<p>Two independent scaling problems that must not be conflated: timeline fan-out (write-heavy, follower-graph-shaped) and search indexing (write-heavy but query-shaped completely differently, corpus-wide). Trying to serve search out of the same Redis timeline structure would require scanning every tweet ever posted per query — search fundamentally needs its own specialized index, which is the key insight interviewers look for when this question is posed as "can you use the same store for both?"</p>`, difficulty: 'hard', tags: ['case-study', 'twitter', 'search', 'timeline'] },
      { id: 'hld-52', q: 'Design a notification system supporting multiple channels (push, email, SMS), deduplication, user preferences, and rate control.', a: `<h4>Requirements</h4>
<p>Functional: send notifications triggered by events (new follower, comment, order shipped) across push/email/SMS/in-app; respect user channel preferences and quiet hours; avoid duplicate/spammy notifications. Non-functional: delivery within seconds for time-sensitive ones (OTP), best-effort for digest-style ones, must not overwhelm a user with a burst (e.g. 50 people liking a post shouldn't trigger 50 pushes).</p>
<h4>Estimation</h4>
<p>500M DAU generating an average of 5 notification-triggering events/day each → 2.5B events/day (~30,000 QPS avg). Most events don't map 1:1 to a sent notification once batching/deduplication/preferences filter them down — the raw event volume is much higher than the actual send volume.</p>
<h4>API design</h4>
<p>Internal event-driven, not typically a public synchronous API: services publish events (<code>OrderShipped {user_id, order_id}</code>) to a queue/topic; the notification service consumes and decides what, if anything, to send. A user-facing preferences API: <code>PUT /users/{id}/notification-prefs {channel: push, category: comments, enabled: false}</code>.</p>
<h4>High-level architecture</h4>
<ol><li>Source services publish domain events to a message broker (Kafka) rather than calling a "send notification" API directly — decouples "something happened" from "how to notify about it."</li><li>A <strong>notification orchestrator</strong> consumes events, checks user preferences (cached, since read-heavy and rarely changes) and rate-limit/quiet-hours rules, and decides whether/how to notify.</li><li>Approved notifications are enqueued per-channel (separate queues for push/email/SMS since each has different providers, rate limits, and failure modes).</li><li>Channel-specific workers call the relevant provider (APNs/FCM for push, SendGrid/SES for email, Twilio for SMS) with retry + DLQ per the standard messaging patterns.</li></ol>
<h4>Deep dives</h4>
<ul>
<li><strong>Deduplication:</strong> generate a dedup key per logical notification (e.g. hash of user_id + event_type + a coalescing window like "1 hour") and check a short-TTL cache (Redis SETNX) before sending — this is what prevents "50 likes in a minute" from becoming 50 separate pushes; instead, batch them into one "50 people liked your post" notification via a small aggregation window (collect events for ~1-5 min per user/category before flushing).</li>
<li><strong>User preferences and quiet hours:</strong> preferences are read on every event, so cache them aggressively (they change rarely); quiet hours require knowing the user's timezone and either delaying non-urgent sends until the window ends or suppressing them entirely for that channel.</li>
<li><strong>Priority/urgency tiers:</strong> OTP/security alerts bypass batching and preference-based suppression (always sent immediately, always via a queue with strict SLA); marketing/digest notifications tolerate delay and heavy batching — route these into separate priority queues with different consumer scaling and alerting.</li>
<li><strong>Provider failures and fallback:</strong> if push delivery fails (device token invalid, provider outage), fall back to a secondary channel or in-app-only delivery; track per-provider success rate and circuit-break to reduce wasted calls to a degraded provider.</li>
</ul>
<h4>Bottlenecks</h4>
<p>The aggregation/batching layer requires per-user, per-category stateful windows (a natural fit for a stream-processing framework like Flink, or a simpler Redis-backed timer/debounce mechanism) — getting this wrong either spams users (no batching) or delays urgent notifications (over-batching), so urgency-based routing to bypass batching for critical categories is essential.</p>`, difficulty: 'medium', tags: ['case-study', 'notifications', 'event-driven'] },
      { id: 'hld-53', q: 'Design a distributed job scheduler (like a distributed cron) that reliably runs jobs at scale.', a: `<h4>Requirements</h4>
<p>Functional: schedule one-off and recurring jobs (cron-style expressions), execute exactly once (or at-least-once with idempotent handlers) at the scheduled time, support retries on failure, allow cancellation. Non-functional: must not lose jobs on scheduler crash, must not double-execute under normal operation, must scale to millions of scheduled jobs and thousands of executions/sec.</p>
<h4>Estimation</h4>
<p>10M scheduled jobs, average interval 1 hour → ~2,800 executions/sec average, bursty around common schedule points (e.g. everyone scheduling "top of the hour" jobs) — this "thundering herd of cron jobs" at :00 is a real operational issue distinct from steady-state throughput, requiring either execution-time jitter or enough headroom to absorb the burst.</p>
<h4>API design</h4>
<p><code>POST /jobs {cron_expr | run_at, payload, callback_url} → {job_id}</code>; <code>DELETE /jobs/{id}</code>; <code>GET /jobs/{id}/executions</code> (history/status).</p>
<h4>Data model</h4>
<p>Jobs table: job_id, schedule (cron expr or next_run_at), payload, status, owner. Executions table: execution_id, job_id, scheduled_time, started_at, status, attempt_count — kept separate from the job definition since a recurring job has many execution records over time.</p>
<h4>High-level architecture</h4>
<ol><li><strong>Scheduling tier:</strong> a set of "scanner" processes periodically (e.g. every 1s) query for jobs whose next_run_at has passed, using each shard's local time-bucketed index (jobs partitioned by next_run_at into minute-granularity buckets so a scan only touches the current bucket, not the whole table).</li><li>Due jobs are pushed onto an execution queue (Kafka/SQS), not executed inline by the scanner — decouples "decide it's time" from "actually run it."</li><li>A pool of <strong>worker processes</strong> consumes the execution queue and runs the job (calling the registered callback/handler).</li><li>After a recurring job's execution starts, the scheduler immediately computes and writes the job's <em>next</em> run time, so a scanner never re-picks the same occurrence.</li></ol>
<h4>Deep dive: exactly-once execution in a distributed scanner fleet</h4>
<p>Multiple scanner instances querying "jobs due now" concurrently could pick up the same job twice. Prevent this with a <strong>claim/lease pattern</strong>: a scanner atomically updates the job's status from "pending" to "claimed-by-X" with a lease expiry (conditional update / compare-and-swap, e.g. <code>UPDATE jobs SET status='claimed', owner=X WHERE id=? AND status='pending'</code> — only one scanner's update succeeds). If the claiming worker crashes before completing, the lease expires and another scanner reclaims it — this gives at-least-once execution with a bounded double-execution window (the lease duration), which is why job handlers must still be idempotent for full correctness, exactly like message queue consumers.</p>
<h4>Deep dive: partitioning for scale</h4>
<p>Shard the jobs table by job_id hash across multiple DB instances, with each shard having its own scanner fleet — this avoids a single "due jobs" query becoming a bottleneck as job count grows into the millions, and bounds the blast radius of one shard's issues.</p>
<h4>Bottlenecks</h4>
<p>The due-jobs scan query is the central hot path — a time-bucketed index (or a dedicated priority-queue-like structure, e.g. a Redis sorted set scored by next_run_at, polled by scanners) keeps this O(due jobs) rather than O(all jobs). Retry logic on failed executions needs the same backoff + DLQ pattern as any async consumer, plus a cap on total retries with alerting for jobs that exhaust retries.</p>`, difficulty: 'hard', tags: ['case-study', 'job-scheduler', 'distributed-systems'] },
      { id: 'hld-54', q: 'Design a typeahead/autocomplete system that returns top-k suggestions as a user types, at scale.', a: `<h4>Requirements</h4>
<p>Functional: as a user types each character, return the top-k (e.g. 10) most relevant completions; suggestions should reflect popularity/trending, not just alphabetical match. Non-functional: latency &lt;100ms per keystroke (this is a "type and see instant feedback" UX, so it's one of the tightest latency budgets in system design), must handle typos gracefully in advanced versions, corpus of millions of possible terms.</p>
<h4>Estimation</h4>
<p>If used on a homepage search box by 500M DAU averaging 2 searches/day at ~8 characters each, that's ~8B keystroke-triggered lookups/day ≈ 93,000 QPS average, higher at peak — this must be served almost entirely from memory; hitting a disk-backed DB per keystroke is a non-starter at this latency budget.</p>
<h4>API design</h4>
<p><code>GET /autocomplete?prefix=syst → {suggestions: ["system design", "systemd", "systematic review", ...]}</code>, typically debounced client-side (don't fire on every single keystroke, wait ~100-200ms of typing pause) to reduce request volume.</p>
<h4>Data model / core structure: the trie</h4>
<p>A <strong>trie (prefix tree)</strong> is the natural structure: each node represents one character, and a path from root to node represents a prefix; each node caches the top-k most popular completions rooted at that node, precomputed, so a lookup is O(prefix length) to find the node plus O(k) to return the cached list — no runtime ranking needed on the read path.</p>
<h4>High-level architecture</h4>
<ol><li><strong>Offline/batch aggregation:</strong> a pipeline (e.g. daily or hourly) processes search query logs, counts frequency per query term, and rebuilds the trie's precomputed top-k-per-node annotations.</li><li>The built trie is serialized and loaded into memory on every autocomplete server (or a dedicated in-memory service) — since it's read-mostly and rebuilt periodically, it doesn't need per-request DB access at all.</li><li>Client requests hit a stateless autocomplete service that holds a full in-memory copy of the trie, sharded by first-letter or first-few-letters if the trie is too large for one machine's memory (e.g. all "a*" terms on shard A).</li></ol>
<h4>Deep dive: keeping suggestions fresh without rebuilding from scratch</h4>
<p>Rebuilding the entire trie from full logs is expensive to run frequently. Options: (1) incremental updates — a real-time stream of new query events nudges term frequency counts and periodically re-percolates the top-k cache up affected trie nodes; (2) a hybrid — serve the batch-built trie for baseline relevance, blended with a small "trending now" real-time layer (a separate count-min-sketch or simple counter service tracking last-hour query spikes) merged into the final ranked results, which is how most production systems balance freshness (trending topics) against stability (well-established popular terms).</p>
<h4>Deep dive: memory footprint</h4>
<p>A naive trie storing a full node per character can bloat memory (pointer overhead per node); production implementations use a compressed trie (radix tree, merging chains of single-child nodes) or store the trie more compactly using arrays and integer indices, or fall back to well-tested libraries rather than hand-rolling.</p>
<h4>Bottlenecks</h4>
<p>Memory is the primary constraint (the whole point is avoiding disk/DB access at this latency budget), so horizontal sharding by prefix range plus keeping only the head/popular portion of the distribution in the hot in-memory trie (long-tail rare terms can fall back to a slower path) is the standard way to keep the hot path both fast and affordable.</p>`, difficulty: 'medium', tags: ['case-study', 'typeahead', 'trie', 'autocomplete'] },
      { id: 'hld-55', q: 'Design a Google Docs-style collaborative editor. Explain OT vs CRDT at a high level.', a: `<h4>Requirements</h4>
<p>Functional: multiple users edit the same document simultaneously, see each other's changes in near-real-time, no edits are silently lost or corrupted, offline edits sync when reconnected. Non-functional: edits should appear to other users within a few hundred ms, the document must converge to the same final state for all users regardless of the order operations arrive in (the core distributed-systems challenge here).</p>
<h4>The core problem</h4>
<p>Two users type at the same position in a document at nearly the same time. Naively applying "insert 'a' at position 5" from user A and "insert 'b' at position 5" from user B, in whatever order they happen to arrive at each replica, produces <em>different final documents on different users' screens</em> unless the operations are transformed or designed to commute. This is fundamentally a distributed consistency problem: everyone must converge to the identical final state without a central lock forcing serialized edits (which would destroy the real-time collaborative feel).</p>
<h4>Operational Transformation (OT)</h4>
<p>Used by Google Docs. Each edit is represented as an operation (insert/delete at a position). When an operation arrives at a replica where other operations have already been applied concurrently, it is <strong>transformed</strong> against those prior operations to adjust its position so the intent is preserved (e.g. if someone inserted 3 characters before position 5 while your delete-at-5 was in flight, your operation is transformed to delete-at-8). A central server is typically used to serialize the transform order and broadcast transformed operations to all clients, which then apply them locally. OT algorithms are notoriously subtle to implement correctly (many published algorithms have had bugs found years later); requires careful server-mediated ordering.</p>
<h4>CRDTs (Conflict-free Replicated Data Types)</h4>
<p>A newer approach (used by Figma, Notion in parts of their stack) where the data structure itself is designed so that operations from any order of application always converge to the same result — mathematically commutative and associative merges, no central transform step needed. For text, this typically means each character gets a unique, globally-ordered ID (e.g. combining a logical clock and a replica ID) rather than a raw array index — inserting "at position 5" is really "insert after character with ID X," which never becomes ambiguous regardless of concurrent edits elsewhere in the document. This enables true peer-to-peer sync (no central server required for correctness, though one is still useful for persistence/presence) and simpler offline support (a client can apply local edits immediately and merge with the server's state whenever it reconnects, with guaranteed convergence).</p>
<table><tr><th></th><th>OT</th><th>CRDT</th></tr>
<tr><td>Server role</td><td>Required — mediates transform order</td><td>Optional for correctness — can be peer-to-peer</td></tr>
<tr><td>Complexity</td><td>Transform functions are algorithmically subtle</td><td>Data structure design is subtle; can have higher memory overhead (metadata per character)</td></tr>
<tr><td>Offline support</td><td>Harder — needs careful reconciliation on reconnect</td><td>Natural fit — merge is well-defined regardless of how long a client was offline</td></tr>
<tr><td>Maturity/adoption</td><td>Older, battle-tested (Google Docs, Google Wave)</td><td>Newer but increasingly favored for new systems (Yjs, Automerge libraries)</td></tr>
</table>
<h4>High-level architecture (either approach)</h4>
<ol><li>Client applies its own edits optimistically/locally immediately (no waiting for round trip — essential for a responsive typing feel).</li><li>Edit is sent to a real-time sync server over WebSocket.</li><li>Server broadcasts to other connected clients (transformed, for OT) and persists periodically (snapshot + operation log, so history/undo and reload-from-server both work).</li></ol>
<h4>Bottlenecks</h4>
<p>The real-time sync layer scales like the WebSocket chat problem (per-document "room" fan-out, pinning all editors of one document to servers that can cheaply broadcast to each other via a pub/sub backplane); the harder scaling axis is usually engineering correctness of the merge algorithm itself, not raw throughput, since a single document rarely has more than dozens of concurrent editors.</p>`, difficulty: 'hard', tags: ['case-study', 'collaborative-editing', 'ot', 'crdt'] },
      { id: 'hld-56', q: 'Design a payment processing system: idempotency, ledger design, and reconciliation.', a: `<h4>Requirements</h4>
<p>Functional: charge a customer, transfer funds between accounts, refund, support multiple payment methods, generate statements. Non-functional: correctness is non-negotiable — no double charges, no lost money, an auditable trail of every cent, must handle downstream payment processor failures/timeouts gracefully without ever silently duplicating or dropping a charge.</p>
<h4>Estimation</h4>
<p>10M transactions/day (~115 QPS average, several hundred peak) — this is a workload where correctness dominates every other concern; QPS is almost secondary to the design, unlike most other case studies here.</p>
<h4>API design</h4>
<p><code>POST /payments {amount, currency, source, idempotency_key} → {payment_id, status}</code> — the idempotency_key is mandatory, not optional, client-generated (typically a UUID) and unique per logical payment attempt.</p>
<h4>Deep dive: idempotency</h4>
<p>Clients (or intermediate networks) may retry a payment request after a timeout without knowing whether the original request actually succeeded server-side — retrying blindly risks double-charging. The server stores idempotency_key → result in a table with a unique constraint; on a repeated request with the same key, it returns the <em>original</em> result without re-executing the charge. This must be implemented as part of the same transaction as the charge itself (insert the idempotency record and process the payment atomically) to avoid a race where two near-simultaneous retries both pass the "have I seen this key" check before either has recorded it.</p>
<h4>Data model: the ledger</h4>
<p>The core design principle is <strong>double-entry bookkeeping</strong>, borrowed from accounting: every transaction is recorded as at least two ledger entries that net to zero — a debit from one account and a credit to another, never a single mutable "balance" field updated in place. E.g. charging a customer $50 creates: debit $50 from "customer_receivable," credit $50 to "platform_revenue." This makes the system self-auditing (sum of all entries must always equal zero) and makes "what is the current balance" a derived value (sum of entries for an account) rather than a mutable field that can silently drift from reality under concurrent updates or bugs.</p>
<ul>
<li><strong>Ledger entries table:</strong> append-only, never updated or deleted — entry_id, account_id, amount, direction (debit/credit), transaction_id, created_at. Immutability is the whole point: corrections are new offsetting entries, never edits to history.</li>
<li><strong>Transactions table:</strong> groups related ledger entries (a single payment = 2+ entries) with an overall status.</li>
</ul>
<h4>High-level architecture</h4>
<ol><li>API receives payment request, checks idempotency key.</li><li>Writes a "pending" transaction + ledger entries in one local DB transaction (ACID, single database — this is a case where you very much want strong consistency, not eventual).</li><li>Calls the external payment processor (Stripe/card network) — this call itself should be retried with the same idempotency key concept passed through to the processor.</li><li>On response (success/failure), updates the transaction status; on success, entries become final; on failure, a compensating reversal entry is written (never delete the pending entries — keep the full history of what was attempted).</li></ol>
<h4>Deep dive: reconciliation</h4>
<p>Because the system talks to an external processor over a network that can fail in ambiguous ways (request sent, response lost), your internal ledger and the processor's records can drift. A <strong>daily/hourly reconciliation job</strong> pulls the processor's settlement report and diffs it line-by-line against your internal ledger, flagging mismatches (a charge the processor shows as successful that your ledger shows as failed/pending, or vice versa) for automatic correction or manual review — this is a mandatory operational process in every real payment system, not an optional nice-to-have, precisely because the idempotency and retry mechanisms, while robust, cannot achieve mathematically perfect distributed consistency across two independent systems.</p>
<h4>Bottlenecks / interview insight</h4>
<p>The strongest signal in this question is recognizing that payments prioritize correctness and auditability over throughput or latency — reach for a single strongly-consistent relational store with double-entry ledger semantics and idempotency keys before considering any NoSQL or eventual-consistency shortcuts, and always mention reconciliation as the safety net that catches whatever the idempotency layer alone cannot.</p>`, difficulty: 'hard', tags: ['case-study', 'payments', 'idempotency', 'ledger'] }
    ]},
    { title: 'Frontend System Design', questions: [
      { id: 'hld-57', q: 'How do you approach a frontend system design interview? Explain the RADIO framework.', a: `<p>Frontend system design interviews differ from backend HLD in emphasis: less about database sharding, more about component architecture, client-side state, rendering strategy, and perceived performance. RADIO is a widely used framework to structure the conversation.</p>
<ul>
<li><strong>R — Requirements:</strong> clarify functional scope (what does the UI need to do — post, scroll, edit live?) and non-functional constraints: target devices (mobile web vs desktop), network conditions (assume 3G for a chunk of users unless told otherwise), accessibility requirements, browser support matrix, offline needs, SEO needs (does content need to be crawlable, implying SSR?).</li>
<li><strong>A — Architecture:</strong> high-level component breakdown and data flow — how does data get from the API into components, where does state live (component-local vs global store vs server cache), rendering strategy (CSR/SSR/SSG/ISR and why), and how the page is composed (single-page-app routing vs multi-page).</li>
<li><strong>D — Data model:</strong> shape of the client-side data — normalized vs denormalized cache (see infinite feed question), what's fetched vs derived, how server state (React Query/SWR-style caches) differs from local UI state (a modal being open), and API contract expectations (pagination shape, websocket message schema).</li>
<li><strong>I — Interface (API):</strong> the contract between frontend and backend — endpoint shapes, expected latency, and importantly for frontend interviews, the component API/props design for the key reusable pieces (what props does the FeedItem component need, what events does it emit).</li>
<li><strong>O — Optimizations:</strong> this is where senior signal lives — performance (Core Web Vitals, code splitting, virtualization, image optimization), accessibility (keyboard nav, ARIA, screen reader flows), resilience (offline handling, error boundaries, retry on failed fetch), and UX polish (optimistic updates, skeleton loaders, debouncing).</li>
</ul>
<p><strong>Time-boxing for a 35-45 min interview:</strong> Requirements 5 min, Architecture 10 min, Data model 5 min, Interface 5 min, Optimizations 10-15 min (often where the interviewer steers deep dives). Unlike backend HLD, drawing the component tree and narrating a specific user interaction end-to-end (click "like" → optimistic UI update → API call → reconciliation on response/error) is expected and highly valued.</p>
<p><strong>Common mistake:</strong> spending all the time on visual layout/CSS instead of data flow, state management, and performance — interviewers are grading engineering judgment, not design taste. Always state a rendering strategy decision explicitly (e.g. "SSR for the initial page for SEO and fast first paint, then CSR for subsequent client-side navigation") rather than defaulting silently to CSR.</p>`, difficulty: 'easy', tags: ['frontend-system-design', 'interview-framework'] },
      { id: 'hld-58', q: 'Design the frontend for an infinite-scrolling feed (like Twitter/Instagram). Cover virtualization, optimistic updates, and cache normalization.', a: `<h4>Requirements</h4>
<p>Smooth 60fps scroll through thousands of items, fast initial load, like/comment actions feel instant, works on mid-range mobile devices with limited memory.</p>
<h4>Core problem: unbounded DOM growth</h4>
<p>Naively rendering every fetched item as real DOM nodes means after scrolling through 5,000 posts, the DOM holds 5,000+ nodes — browsers slow down significantly past a few thousand complex nodes (layout/paint cost, memory), and mobile devices can crash from memory pressure.</p>
<h4>Virtualization (windowing)</h4>
<p>Only render the DOM nodes for items currently visible in the viewport (plus a small overscan buffer above/below), regardless of how many items are logically "loaded." As the user scrolls, nodes leaving the viewport are recycled/removed and new ones for incoming items are mounted, keeping DOM size roughly constant (~20-40 nodes) no matter how far the user has scrolled.</p>
<ul>
<li><strong>Fixed-height virtualization</strong> (react-window): simple math — visible range = scrollTop / itemHeight — but requires uniform item heights, rarely true for a real feed (photos, text-only posts, videos all differ in height).</li>
<li><strong>Variable-height virtualization</strong> (react-virtualized, TanStack Virtual): measures/estimates each item's height (often via a placeholder estimate that's corrected once actually rendered) and maintains a position cache — more complex but necessary for realistic feed content.</li>
<li><strong>Key gotcha:</strong> scroll-position preservation when items above the viewport resize after measurement (e.g. an image loads and changes height) — must adjust scrollTop to compensate or the visible content jumps, a common bug in naive implementations.</li>
</ul>
<h4>Data fetching and normalized cache</h4>
<p>Store fetched entities in a normalized shape — <code>{ posts: { [id]: Post }, comments: { [id]: Comment }, feedOrder: [id1, id2, ...] }</code> — rather than nested denormalized blobs. This means when a post is updated (e.g. like count changes) in any context (feed, post detail page, notification), there's a single source of truth object that all views reference, so every view reflects the update without manual synchronization across duplicated copies. Libraries like Apollo Client and Relay (GraphQL) implement this automatically via cache normalization keyed by entity ID; query-cache libraries like React Query and RTK Query instead cache by query key, so you normalize entities across queries manually.</p>
<h4>Optimistic updates</h4>
<p>For a "like" action: immediately update local state (increment like count, fill the heart icon) before the API call resolves, giving instant perceived feedback; fire the API request in the background; on success, reconcile with the server's actual response (usually a no-op if optimistic state matched); on failure, roll back to the previous state and surface an error (toast). Implementation: snapshot the previous state before mutating, so rollback is a simple restore rather than a re-fetch.</p>
<h4>Additional deep dives</h4>
<ul>
<li><strong>Infinite scroll trigger:</strong> use an IntersectionObserver on a sentinel element near the bottom of the rendered list to trigger the next page fetch, rather than scroll-event listeners (which fire far more often and require manual throttling).</li>
<li><strong>Image loading:</strong> lazy-load images below the fold (native <code>loading="lazy"</code> or IntersectionObserver-driven), use responsive <code>srcset</code>/modern formats (WebP/AVIF), and reserve layout space (explicit width/height or aspect-ratio CSS) to avoid layout shift (CLS) as images load in.</li>
<li><strong>Bidirectional scroll (new posts arriving above while scrolled down):</strong> don't auto-insert new items at the top disrupting the user's scroll position — buffer them and show a "N new posts" pill the user can tap to jump up, which is exactly what Twitter does.</li>
</ul>
<p><strong>Interview insight:</strong> naming virtualization and optimistic updates unprompted, plus explaining the scroll-position-preservation gotcha, signals hands-on experience building real feeds rather than only theoretical knowledge.</p>`, difficulty: 'medium', tags: ['frontend-system-design', 'virtualization', 'infinite-scroll'] },
      { id: 'hld-59', q: 'Design a real-time analytics dashboard with live-updating charts. WebSocket vs SSE, and how do you keep chart rendering performant?', a: `<h4>Requirements</h4>
<p>Multiple charts (line, bar, gauges) update as new data arrives (e.g. every 1-5 seconds), potentially high-frequency metrics (hundreds of data points/sec aggregated), must stay responsive and not visibly stutter, may be left open for hours (memory leak risk).</p>
<h4>Transport choice: WebSocket vs SSE</h4>
<p>Dashboard data flow is almost always <strong>server → client only</strong> (the dashboard doesn't need to send arbitrary data back, at most simple commands like "subscribe to metric X" which can be a regular HTTP call). This asymmetry makes <strong>SSE the better default</strong>: it's plain HTTP (works through existing infra/proxies without special Upgrade handling), has automatic reconnection built into the browser's EventSource API, and is simpler to reason about and debug (it's just a long-lived HTTP response you can inspect in normal HTTP tooling). Reach for WebSockets instead when the dashboard needs genuine bidirectional interaction (e.g. live cursor/annotation collaboration on the chart, or sending frequent filter/zoom commands that benefit from a persistent low-overhead channel) or when you need binary framing for a very high-frequency data stream where SSE's text-based framing overhead matters.</p>
<h4>High-level architecture</h4>
<ol><li>Backend aggregates raw metrics into pre-computed rollups (see time-series DB question) rather than streaming raw events to the client — the client should never need to do heavy aggregation itself.</li><li>An SSE/WebSocket gateway pushes incremental updates (delta, not full re-send) to connected dashboards, using the same pub/sub backplane pattern as chat for fan-out if there are many dashboard viewers of the same data.</li><li>Client maintains a bounded in-memory buffer per chart (e.g. last 500 points) and appends incoming deltas, dropping the oldest points to keep memory and render cost bounded regardless of how long the dashboard has been open.</li></ol>
<h4>Keeping chart rendering performant</h4>
<ul>
<li><strong>Canvas over SVG for high-frequency/high-cardinality charts:</strong> SVG creates a DOM node per data point/element, which becomes expensive to update at high frequency; Canvas draws pixels directly and scales far better for dense real-time line charts (libraries like uPlot or lightweight-charts are built canvas-first specifically for this).</li>
<li><strong>Throttle/batch re-renders:</strong> if updates arrive every 100ms but re-rendering the chart is expensive, batch incoming deltas and re-render at a fixed cadence (e.g. requestAnimationFrame-aligned, ~16-60ms) rather than re-rendering synchronously on every single message — decouples data arrival rate from render rate.</li>
<li><strong>Avoid re-rendering unaffected charts:</strong> structure state so an update to metric A's data doesn't trigger a re-render of unrelated chart B (fine-grained subscriptions, e.g. via selector-based state libraries or splitting each chart into its own component subscribed only to its own data slice).</li>
<li><strong>Downsample before rendering:</strong> if the buffer holds 5,000 raw points but the chart is only 800px wide, there's no visual benefit to plotting more points than pixels — downsample (e.g. min/max/average bucketing, LTTB algorithm) to roughly the pixel width before handing data to the chart library.</li>
</ul>
<h4>Bottlenecks</h4>
<p>Long-lived tabs are prone to memory leaks — audit that old data points are actually evicted from buffers (not just visually clipped) and that event listeners/subscriptions are cleaned up on component unmount; the streaming connection itself should have exponential-backoff reconnect logic since dashboards are often left open across network blips or laptop sleep/wake cycles.</p>`, difficulty: 'medium', tags: ['frontend-system-design', 'real-time', 'websockets', 'sse', 'charts'] },
      { id: 'hld-60', q: 'What are micro-frontends, how does Module Federation enable them, and what are the tradeoffs?', a: `<p>Micro-frontends apply the microservices philosophy to the frontend: instead of one large monolithic single-page app owned by one team, the UI is decomposed into independently developed, deployed, and (often) team-owned pieces that are composed together at runtime into a single user-facing experience — e.g. the checkout flow, product listing, and account settings are each built and deployed by different teams but appear as one seamless site to the user.</p>
<h4>Composition approaches</h4>
<table><tr><th>Approach</th><th>Mechanism</th><th>Tradeoff</th></tr>
<tr><td>Build-time integration</td><td>Each micro-frontend is published as a package, host app imports and bundles them together at build time</td><td>Simple, but couples deploys — everyone must rebuild the host to ship a change, largely defeating the independent-deploy goal</td></tr>
<tr><td>Server-side composition (edge includes)</td><td>Each fragment is server-rendered independently and stitched together by an edge layer/reverse proxy (like classic SSI, or Netflix/Amazon-style page composition)</td><td>Independently deployable, good for SEO/first paint; more complex infra, and client-side interactivity across fragment boundaries needs extra plumbing</td></tr>
<tr><td>Runtime integration via <strong>Module Federation</strong> (Webpack 5+)</td><td>Each micro-frontend is built and deployed independently as a separately hosted bundle; the host app dynamically loads remote bundles at runtime via a shared federation config</td><td>True independent deploy without a full page reload per fragment; shared dependency management (React, design system) requires careful version alignment to avoid duplicate bundles or "works on my remote, breaks in host" issues</td></tr>
</table>
<h4>How Module Federation works</h4>
<p>Each micro-frontend ("remote") exposes specific modules/components via a webpack config (<code>exposes: { './Header': './src/Header' }</code>) and is built as its own deployable bundle with its own URL. A "host" application declares which remotes it depends on and dynamically imports them at runtime (<code>import('remoteApp/Header')</code>), resolved against a manifest at load time rather than bundled in at the host's build time. Shared libraries (React, a design system) can be declared as <code>shared</code> dependencies so multiple remotes reuse a single instance rather than each shipping their own copy, avoiding duplicate React instances (which breaks things like Context and hooks across bundle boundaries) and bloated bundle size.</p>
<h4>Tradeoffs — the honest assessment</h4>
<ul>
<li><strong>Pro:</strong> genuinely independent deploy cadence per team, technology flexibility per micro-frontend (though this is more often a footgun than a benefit in practice), fault isolation (one remote failing to load can degrade gracefully rather than breaking the whole page if wrapped in an error boundary).</li>
<li><strong>Con — the real cost:</strong> significantly more complex build/deploy tooling, runtime performance overhead (multiple bundles, shared-dependency resolution, potential waterfall of remote loads), harder to guarantee visual/UX consistency across independently developed pieces, versioning and testing integration between host and remotes is genuinely hard (a remote passing its own tests can still break when composed with a specific host version), and duplicated dependencies if shared-scope configuration is done wrong.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest answer is honest about when micro-frontends are <em>not</em> worth it — like microservices on the backend, they solve an organizational scaling problem (large, independent teams shipping on different cadences) at a real technical complexity cost, and are a poor default choice for a single team or small product where a well-modularized monolithic SPA (with good code-splitting) achieves most of the benefits with far less operational overhead.</p>`, difficulty: 'medium', tags: ['frontend-system-design', 'micro-frontends', 'module-federation'] },
      { id: 'hld-61', q: 'How do you approach web performance at scale? Explain Core Web Vitals (LCP, CLS, INP), how to measure them, and how to fix regressions.', a: `<h4>Core Web Vitals</h4>
<table><tr><th>Metric</th><th>What it measures</th><th>Good threshold</th><th>Common causes of a bad score</th></tr>
<tr><td><strong>LCP</strong> (Largest Contentful Paint)</td><td>Time until the largest visible content element (usually a hero image or main text block) renders — proxy for "does this page feel loaded"</td><td>&le;2.5s</td><td>Slow server response (TTFB), render-blocking CSS/JS, large unoptimized hero images, client-side rendering delaying content until JS executes</td></tr>
<tr><td><strong>CLS</strong> (Cumulative Layout Shift)</td><td>Sum of unexpected layout shifts during the page's lifetime — proxy for visual stability/frustration (e.g. a button you were about to tap moves as an ad loads)</td><td>&le;0.1</td><td>Images/embeds without reserved dimensions, web fonts causing FOUT/FOIT reflow, content injected above existing content (banners, cookie notices) without reserved space</td></tr>
<tr><td><strong>INP</strong> (Interaction to Next Paint, replaced FID in 2024)</td><td>Latency from a user interaction (click/tap/keypress) to the next visual update — proxy for responsiveness throughout the page's life, not just on first load</td><td>&le;200ms</td><td>Long JavaScript tasks blocking the main thread, excessive re-renders on interaction, heavy synchronous work in event handlers, large hydration cost in SSR apps</td></tr>
</table>
<h4>Measurement</h4>
<ul>
<li><strong>Field data (RUM — Real User Monitoring):</strong> the <code>web-vitals</code> JS library (or Chrome UX Report/CrUX) measures actual users' real experience across real devices/networks — this is what Google uses for search ranking and is the ground truth, since lab conditions never fully represent the diversity of real users' hardware and connections.</li>
<li><strong>Lab data:</strong> Lighthouse/WebPageTest run in a controlled, synthetic environment — reproducible and useful in CI to catch regressions before deploy, but doesn't capture the true distribution of real-world conditions (a Lighthouse score on a fast dev laptop can look great while p75 real users on mid-range Android phones on 4G have a poor experience).</li>
<li><strong>Percentile matters:</strong> always look at p75 (the CWV standard) or p95, not the average — a fast average can hide a large unhappy tail of slow-device/poor-network users.</li>
</ul>
<h4>Fixing regressions</h4>
<ul>
<li><strong>LCP:</strong> optimize server response time (caching, CDN, faster backend), preload the LCP resource (<code>&lt;link rel="preload"&gt;</code> for the hero image/font), eliminate render-blocking resources (defer non-critical CSS/JS), and prefer server-rendering critical content over waiting for client-side JS to fetch-and-render it.</li>
<li><strong>CLS:</strong> always set explicit width/height or aspect-ratio on images/video/embeds, reserve space for ads/dynamic content with min-height placeholders, use <code>font-display: optional</code> or preload fonts to avoid layout-shifting font swaps.</li>
<li><strong>INP:</strong> break up long JavaScript tasks (over ~50ms) using <code>scheduler.yield()</code>/setTimeout chunking so the main thread can respond to input between chunks, debounce/throttle expensive handlers, move heavy computation off the main thread to a Web Worker, and minimize hydration cost in SSR apps (partial/selective hydration, or islands architecture).</li>
</ul>
<h4>Performance budgets</h4>
<p>Set explicit, enforced limits (e.g. "JS bundle &le;170KB gzipped for the initial route," "LCP p75 &le;2.5s") checked in CI via tools like Lighthouse CI or bundlesize, failing the build (or at least flagging loudly) on regression — without an enforced budget, bundle size and performance reliably degrade over time as features accumulate ("bundle creep"), since no single PR looks like the one that broke the budget.</p>
<p><strong>Interview insight:</strong> naming the specific current metric (INP, not the deprecated FID) and citing p75 field data over lab scores signals someone who has actually operated a production performance program, not just read a Lighthouse report once.</p>`, difficulty: 'medium', tags: ['frontend-system-design', 'web-performance', 'core-web-vitals'] },
      { id: 'hld-62', q: 'Design an offline-first PWA. Explain service worker caching strategies and background sync.', a: `<h4>Requirements</h4>
<p>App remains usable (at least in a read/degraded capacity) with no network connection, actions taken offline (e.g. drafting a message, marking a task done) sync automatically once connectivity returns, installable to the home screen, fast repeat loads.</p>
<h4>Core building block: the service worker</h4>
<p>A service worker is a JavaScript file that runs in a separate thread from the page, acts as a programmable network proxy sitting between the app and the network (intercepting every <code>fetch</code> event), and persists independently of any open tab (can run background sync/push even when the app isn't open). It has its own lifecycle (install → activate → fetch-intercepting) and its own storage — the Cache API (for request/response pairs) — separate from the browser's normal HTTP cache.</p>
<h4>Caching strategies (chosen per resource type)</h4>
<table><tr><th>Strategy</th><th>Behavior</th><th>Use for</th></tr>
<tr><td><strong>Cache-first</strong></td><td>Serve from Cache API if present; only hit network on a cache miss</td><td>App shell (HTML/CSS/JS), fonts, icons — static assets that rarely change and where speed matters more than freshness</td></tr>
<tr><td><strong>Network-first</strong></td><td>Try network first; fall back to cache if the network fails/times out</td><td>API data where freshness matters but offline availability of the last-known-good response is still valuable (e.g. a task list)</td></tr>
<tr><td><strong>Stale-while-revalidate</strong></td><td>Serve from cache immediately, simultaneously fetch from network in the background and update the cache for next time</td><td>Content that should feel instant but shouldn't stay stale forever — the common default for most API responses in a PWA</td></tr>
<tr><td><strong>Network-only</strong></td><td>Always go to network, never cache</td><td>Sensitive/rapidly-changing data where a stale cached response would be actively wrong (e.g. real-time balance)</td></tr>
<tr><td><strong>Cache-only</strong></td><td>Serve exclusively from a pre-populated cache, never touch network</td><td>Assets guaranteed to be pre-cached at install time and never updated per-request (rare, mostly for fully offline apps)</td></tr>
</table>
<p>Libraries like Workbox provide these strategies as configurable route handlers rather than requiring hand-rolled fetch-event logic — this is the practical, production approach rather than writing raw service worker code from scratch.</p>
<h4>Background sync</h4>
<p>For actions taken while offline (e.g. sending a chat message, submitting a form): instead of failing the request outright, the app queues the action (e.g. in IndexedDB) and registers a <strong>Background Sync</strong> event with the service worker (<code>registration.sync.register('send-queued-messages')</code>). The browser then fires the sync event automatically once connectivity is restored — even if the app/tab isn't open — at which point the service worker drains the queue and replays the requests against the server. This must be paired with idempotency on the server side (the same idempotent-consumer pattern as messaging systems) since a sync could theoretically fire more than once for the same queued action under edge cases (browser restart mid-sync, etc).</p>
<h4>App shell architecture</h4>
<p>Precache the minimal HTML/CSS/JS "shell" (navigation, layout, core UI) at service-worker install time so the app UI itself loads instantly (even offline) on repeat visits, then fetch actual content data separately (via one of the strategies above) to populate it — this separation (shell vs content) is what makes a PWA feel like a native app on repeat opens rather than re-downloading the whole bundle every time.</p>
<h4>Bottlenecks / gotchas</h4>
<ul>
<li><strong>Cache versioning:</strong> service worker updates require careful cache-name versioning (e.g. <code>cache-v3</code>) and cleanup of old cache versions on activate, or users get stuck on stale cached assets indefinitely — a very common real-world PWA bug ("why won't my update show up for users").</li>
<li><strong>Storage quotas:</strong> browsers impose storage limits (varies by browser/device, can be evicted under storage pressure) — don't assume the cache is permanent; design for graceful degradation if cached data is evicted.</li>
<li><strong>Background Sync isn't universally supported</strong> (notably weaker on iOS Safari historically) — always have a fallback (retry-on-next-app-open) rather than depending on it exclusively.</li>
</ul>`, difficulty: 'hard', tags: ['frontend-system-design', 'pwa', 'service-worker', 'offline-first'] }
    ]},
  ]
});
