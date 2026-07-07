window.QB = window.QB || [];
window.QB.push({
  id: 'mongodb', title: 'MongoDB', icon: '🍃', order: 13,
  sections: [
    { title: 'Fundamentals & Document Model', questions: [
      { id: 'mongo-1', q: 'What is a document database? How does MongoDB\'s document model differ from relational tables?', a: `<p>A document database stores data as self-contained, semi-structured "documents" (in MongoDB's case, BSON — binary JSON) grouped into <strong>collections</strong>, instead of rows grouped into tables with a fixed column schema. The rough mapping is: database ≈ database, collection ≈ table, document ≈ row, field ≈ column — but the analogy breaks down in the details that matter.</p>
<pre><code>// A single MongoDB document — nested, self-describing, no fixed columns
{
  _id: ObjectId("64f1a2b3c4d5e6f7a8b9c0d1"),
  name: "Priya Sharma",
  email: "priya@example.com",
  address: { city: "Bengaluru", pincode: "560001" },
  tags: ["premium", "early-adopter"],
  orders: [
    { orderId: "ORD-1001", total: 4200 },
    { orderId: "ORD-1002", total: 1500 }
  ]
}</code></pre>
<p>Key structural differences from a relational table:</p>
<ul>
<li><strong>Nesting instead of joins:</strong> related data (address, order history) can live inside the parent document as sub-objects/arrays, so a single read fetches an entire aggregate without a join.</li>
<li><strong>No fixed columns:</strong> two documents in the same collection can have different fields — there is no ALTER TABLE ceremony to add a field to some documents.</li>
<li><strong>Rich, typed values:</strong> fields can be arrays, nested objects, dates, binary data — not just scalars — whereas a relational column holds one scalar type per cell (1NF).</li>
<li><strong>Unit of atomicity is the document,</strong> not the row+its foreign-keyed relations — a single-document write is always atomic in MongoDB, which is a deliberate design lever (see the schema-design section).</li>
</ul>
<p>The practical consequence: relational design starts by normalizing entities and lets joins reconstruct any view you need later; document design starts by asking "what does my application read together in one shot?" and shapes documents around that access pattern. This is the single biggest mental shift when moving from SQL to MongoDB.</p>`, difficulty: 'easy', tags: ['fundamentals', 'document-model'] },
      { id: 'mongo-2', q: 'BSON vs JSON — what\'s the difference and why does MongoDB use BSON?', a: `<p>BSON ("Binary JSON") is the binary-encoded serialization format MongoDB actually stores and transmits documents in. JSON is what you type in the shell and what drivers convert to/from — BSON is the wire/storage format underneath.</p>
<table><tr><th>Aspect</th><th>JSON</th><th>BSON</th></tr>
<tr><td>Encoding</td><td>Human-readable text</td><td>Binary</td></tr>
<tr><td>Types</td><td>string, number, boolean, null, array, object (no distinction between int/float, no native date)</td><td>Adds: Date, ObjectId, Int32, Int64, Double, Decimal128, Binary (BinData), Timestamp, RegExp</td></tr>
<tr><td>Traversal</td><td>Must parse the whole structure to skip a field</td><td>Length-prefixed fields — a parser can skip over a field/sub-document by jumping ahead N bytes without parsing its contents</td></tr>
<tr><td>Size</td><td>More compact for pure text</td><td>Slightly larger on disk (field names repeated, type tags, length prefixes) but faster to parse/scan</td></tr>
<tr><td>Ordering</td><td>Object key order not guaranteed semantically</td><td>Field order is preserved and can matter (e.g. compound index key order)</td></tr>
</table>
<p><strong>Why BSON:</strong> MongoDB needed types JSON can't losslessly represent — dates as a real 64-bit millisecond timestamp (not an ambiguous string), ObjectId as a compact 12-byte identifier, 64-bit integers vs floats distinguished (JSON has one "number" type, which breaks precision for large integers). Just as important, BSON's length-prefixed, typed encoding lets the server efficiently scan/skip through a document's fields (e.g. to extract just the fields needed for an index or projection) without a full parse, which a text format cannot do as cheaply. The tradeoff is a modest storage overhead (repeated field names per document — this is why very field-name-heavy, high-cardinality collections benefit from short field names at scale) in exchange for richer types and faster machine processing.</p>`, difficulty: 'easy', tags: ['fundamentals', 'bson'] },
      { id: 'mongo-3', q: 'Explain the _id field and the structure of a default ObjectId.', a: `<p>Every MongoDB document must have a unique <code>_id</code> field within its collection — if you don't supply one on insert, the driver auto-generates an <code>ObjectId</code> and MongoDB automatically builds a unique index on <code>_id</code> (this index cannot be dropped). <code>_id</code> is effectively the primary key.</p>
<p>A default <code>ObjectId</code> is 12 bytes, structured as:</p>
<pre><code>| 4 bytes        | 5 bytes                    | 3 bytes            |
| Unix timestamp | random value (per process) | incrementing counter |
| (seconds)      | unique per machine+process | starts at random value |</code></pre>
<p>(Older MongoDB versions split the 5 random bytes into 3-byte machine identifier + 2-byte process id; the spec was simplified to a single 5-byte random value to avoid machine/PID collisions in containerized environments, but the practical properties are the same.)</p>
<pre><code>const id = ObjectId("64f1a2b3c4d5e6f7a8b9c0d1")
id.getTimestamp()  // -&gt; Date the ObjectId was generated
</code></pre>
<p>Properties that matter in practice:</p>
<ul>
<li><strong>Generated client-side</strong> (by the driver), so inserting doesn't need a round trip to the server to obtain a key, unlike an auto-increment SQL primary key.</li>
<li><strong>Roughly time-sortable:</strong> the leading 4-byte timestamp means ObjectIds generated later sort after earlier ones (to second precision), which is why you can do <code>{ _id: { $gt: someObjectId } }</code> as a cheap "created after" filter without a separate timestamp field, and why sorting by <code>_id</code> approximates sorting by creation time.</li>
<li><strong>Globally unique without coordination</strong> across machines/processes, which matters for sharded/distributed inserts where no central counter service exists.</li>
<li><strong>Monotonically-increasing-ish shard key risk:</strong> because ObjectId is mostly increasing over time, using it as a ranged shard key concentrates all new writes on one chunk/shard (see the sharding hotspot question) — a very common interview follow-up.</li>
</ul>
<p><code>_id</code> doesn't have to be an ObjectId — it can be any unique value you supply (a string, a UUID, a natural key like an email) if that better fits your access pattern, as long as you guarantee uniqueness yourself.</p>`, difficulty: 'medium', tags: ['fundamentals', 'objectid'] },
      { id: 'mongo-4', q: 'MongoDB is often called "schema-less." Is flexible schema a free lunch? What are the real tradeoffs?', a: `<p>"Schema-less" is a misleading name. MongoDB doesn't enforce a schema at the database level by default, but your application still has an implicit schema — the shape of data it reads and writes — it has just moved from being enforced by the database (schema-on-write) to being enforced (or not) by application code (schema-on-read).</p>
<h4>What flexibility genuinely buys you</h4>
<ul>
<li>Adding a new optional field to some documents requires no migration, no locking <code>ALTER TABLE</code> — just start writing documents with the new field.</li>
<li>Naturally polymorphic data (different document "shapes" in one collection) is trivial to model, whereas relational tables need nullable columns or extra join tables for the same thing.</li>
<li>Fast iteration during early product development, when the shape of your data is still being discovered.</li>
</ul>
<h4>What it costs you</h4>
<ul>
<li><strong>No guardrails:</strong> a typo'd field name (<code>emial</code> instead of <code>email</code>) or a wrong type (string where a number was expected) is silently accepted — you find out at read time, in production, possibly much later.</li>
<li><strong>Migrations don't disappear, they move:</strong> if you need to rename a field or change its type across millions of existing documents, you now own a "lazy migration" (handle both old and new shapes in code indefinitely) or a background migration script — arguably harder than a SQL <code>ALTER TABLE</code> because there's no schema registry telling you which documents are still in the old shape.</li>
<li><strong>No referential integrity:</strong> nothing stops you from referencing a <code>customerId</code> that was deleted; you must enforce this in application logic or accept dangling references.</li>
<li><strong>Documentation/onboarding cost:</strong> new engineers can't read a schema file to understand the data model; they have to read application code or sample real documents.</li>
</ul>
<p>Mitigations: use <code>$jsonSchema</code> validators at the collection level for a server-side backstop, use an ODM like Mongoose for application-level structure and validation, and add an explicit <code>schemaVersion</code> field to documents so migration code can branch cleanly on version rather than guessing shape from field presence.</p>
<p><strong>Interview framing:</strong> "MongoDB trades schema-on-write safety for schema-on-read flexibility — it's not that there's no schema, it's that you choose where to pay for enforcing it, and mature MongoDB codebases usually claw some of that safety back with $jsonSchema and ODM validation rather than going fully freeform."</p>`, difficulty: 'medium', tags: ['fundamentals', 'schema-design', 'tradeoffs'] },
      { id: 'mongo-5', q: 'Give a decision framework: when should you choose MongoDB over a relational database (and vice versa)?', a: `<p>This is rarely a "which is better" question — it's about which access patterns and data shapes dominate your workload.</p>
<table><tr><th>Signal</th><th>Favors MongoDB</th><th>Favors relational (Postgres/MySQL)</th></tr>
<tr><td>Data shape</td><td>Naturally hierarchical/nested aggregates (a product with variants, a user profile with settings)</td><td>Highly relational, many-to-many, normalized entities queried in varied, ad hoc ways</td></tr>
<tr><td>Query pattern</td><td>Mostly "fetch this entity and everything it owns" by a known key</td><td>Complex joins/reporting across many tables decided at query time, not schema-design time</td></tr>
<tr><td>Schema evolution</td><td>Rapidly changing/uncertain shape (early-stage product, per-tenant custom fields)</td><td>Stable, well-understood domain with strong invariants</td></tr>
<tr><td>Transactions</td><td>Occasional multi-document transactions acceptable</td><td>Transactions are the norm across many entities (ledgers, inventory + orders + payments)</td></tr>
<tr><td>Scale axis</td><td>Need horizontal write scale-out via sharding on a natural partition key</td><td>Vertical scaling / read replicas comfortably cover the workload</td></tr>
<tr><td>Data integrity</td><td>App enforces integrity, some staleness/duplication tolerated</td><td>Need DB-enforced foreign keys, constraints, strong referential integrity</td></tr>
<tr><td>Tooling/reporting</td><td>Custom aggregation pipelines are acceptable</td><td>Need mature BI/SQL tooling, ad hoc analyst queries</td></tr>
</table>
<p><strong>Concrete examples:</strong> a content management system / product catalog with wildly varying attributes per item (MongoDB shines — polymorphic documents, no giant sparse EAV tables); a double-entry accounting ledger or an airline seat-booking system (relational — you need real cross-row ACID guarantees and strict consistency); a real-time chat/messaging app (MongoDB — one-to-squillions message pattern, simple key-based access); a multi-tenant SaaS billing system with complex reporting (often relational, or a hybrid).</p>
<p><strong>The honest answer most senior engineers give:</strong> polyglot persistence is normal — use Postgres for the transactional core (billing, inventory) and MongoDB for flexible, high-volume, document-shaped data (catalogs, activity feeds, logs) in the same system. The mistake to avoid in an interview is presenting this as binary; the strong answer names the actual access patterns and picks per-bounded-context.</p>
<p><strong>Interview insight:</strong> interviewers are testing whether you default to your favorite tool or actually reason from access patterns — explicitly say "let me think about how this data will be queried" before naming a database.</p>`, difficulty: 'hard', tags: ['fundamentals', 'decision-framework'] },
      { id: 'mongo-6', q: 'Walk through MongoDB CRUD basics: insertOne/insertMany, find, updateOne/updateMany, deleteOne, and the core query operators.', a: `<pre><code>// Create
db.users.insertOne({ name: "Amit", age: 29, city: "Pune", active: true })
db.users.insertMany([
  { name: "Riya", age: 34, city: "Delhi" },
  { name: "Kabir", age: 22, city: "Pune" }
])

// Read — query operators
db.users.find({ age: { $gt: 25 } })              // strictly greater than
db.users.find({ age: { $lt: 30 } })               // strictly less than
db.users.find({ city: { $in: ["Pune", "Delhi"] } }) // matches any in list
db.users.find({ age: { $eq: 29 } })               // equality (same as { age: 29 })
db.users.find({ email: { $exists: false } })      // field absent
db.users.find({ age: { $gte: 25, $lte: 35 } })    // range: AND of two conditions on same field
db.users.findOne({ name: "Amit" })                // single document
db.users.find({ active: true }).sort({ age: -1 }).limit(10)

// Update
db.users.updateOne(
  { name: "Amit" },
  { $set: { city: "Mumbai" }, $inc: { age: 1 } }
)
db.users.updateMany(
  { city: "Pune" },
  { $set: { region: "West" } }
)

// Delete
db.users.deleteOne({ name: "Kabir" })
db.users.deleteMany({ active: false })</code></pre>
<p>A few things that trip up people coming from SQL:</p>
<ul>
<li><strong>updateOne/updateMany require an update operator</strong> (<code>$set</code>, <code>$inc</code>, <code>$unset</code>, <code>$push</code>...) — passing a plain object without one <em>replaces the entire document</em>, wiping fields you didn't mention.</li>
<li><code>$in</code> is the idiomatic replacement for chained <code>$or</code> on the same field; <code>{ city: { $in: [...] } }</code> is preferred over <code>{ $or: [{city: "Pune"}, {city:"Delhi"}] }</code>.</li>
<li><code>find()</code> returns a <strong>cursor</strong>, lazily fetched in batches — it doesn't materialize the whole result set until you iterate or call <code>.toArray()</code>.</li>
<li><code>insertMany</code> is ordered by default (stops at the first error) — pass <code>{ ordered: false }</code> to continue inserting remaining documents after a failure.</li>
</ul>`, difficulty: 'easy', tags: ['crud', 'query-operators', 'fundamentals'] }
    ]},
    { title: 'Schema Design & Data Modeling', questions: [
      { id: 'mongo-7', q: 'Embedding vs referencing is the core schema-design decision in MongoDB. Model a blog\'s posts and comments both ways and compare.', a: `<h4>Option A: embed comments inside the post</h4>
<pre><code>{
  _id: ObjectId("..."),
  title: "Understanding Sharding",
  body: "...",
  author: "Priya",
  comments: [
    { author: "Amit", text: "Great post!", createdAt: ISODate("2026-01-01") },
    { author: "Riya", text: "Very clear, thanks.", createdAt: ISODate("2026-01-02") }
  ]
}</code></pre>
<p><strong>Pros:</strong> one query (<code>findOne</code>) fetches the post and all its comments — no join. Writes to a single document are atomic, so "add a comment" is a single atomic <code>$push</code>. Great locality: comments are almost always read together with the post they belong to.</p>
<p><strong>Cons:</strong> the document grows unboundedly with popular posts — risk of approaching the 16MB document limit; you cannot cheaply paginate comments (you'd have to fetch/slice the whole array, or use <code>$slice</code> projections which still load then discard); a single hot post being commented on heavily creates write contention on one document; duplicating comment-author display info (name/avatar) inside each comment means updating a user's name requires touching every comment they ever wrote.</p>
<h4>Option B: reference comments in a separate collection</h4>
<pre><code>// posts collection
{ _id: ObjectId("post1"), title: "Understanding Sharding", body: "...", author: "Priya" }

// comments collection
{ _id: ObjectId("c1"), postId: ObjectId("post1"), author: "Amit", text: "Great post!" }
{ _id: ObjectId("c2"), postId: ObjectId("post1"), author: "Riya", text: "Very clear." }

db.comments.createIndex({ postId: 1, createdAt: -1 })</code></pre>
<p><strong>Pros:</strong> comments are unbounded — a viral post with 500k comments is fine, the post document itself stays small and fast to load. Comments can be paginated efficiently with an index on <code>{ postId: 1, createdAt: -1 }</code>. Comments can be queried/moderated independently of any post.</p>
<p><strong>Cons:</strong> rendering a post with its first 20 comments now needs two queries (or a <code>$lookup</code>), and there's no cross-collection atomicity without an explicit multi-document transaction.</p>
<h4>Decision rule</h4>
<p>Embed when the relationship is "contains," the child data is <strong>bounded</strong> (a few dozen items, not thousands+), and it's almost always read together with the parent. Reference when the relationship is unbounded (one-to-many/one-to-squillions), needs independent pagination/querying, or is updated at very different rates/by different actors than the parent. In practice, most production blog schemas use a hybrid: embed the <em>first N comments</em> (or a count) in the post for fast initial render, and reference the full set in a separate collection for "load more."</p>`, difficulty: 'hard', tags: ['schema-design', 'embedding', 'referencing'] },
      { id: 'mongo-8', q: 'Explain the one-to-few, one-to-many, and one-to-squillions modeling patterns.', a: `<p>These three patterns cover almost every "parent has children" relationship and dictate whether to embed, reference, or reference-without-back-pointer.</p>
<table><tr><th>Pattern</th><th>Cardinality</th><th>Approach</th><th>Example</th></tr>
<tr><td><strong>One-to-few</strong></td><td>A handful, bounded and known (e.g. &lt;20)</td><td>Embed as an array directly in the parent</td><td>A user's home/work addresses inside the user document</td></tr>
<tr><td><strong>One-to-many</strong></td><td>Dozens to low thousands, may grow</td><td>Reference: store the child's parent-id (or, less commonly, an array of child ids on the parent capped/paginated)</td><td>A product's reviews — reviews collection with <code>{ productId, rating, text }</code>, indexed on <code>productId</code></td></tr>
<tr><td><strong>One-to-squillions</strong></td><td>Unbounded, potentially millions per parent</td><td>Reference only from the child side — <strong>never</strong> keep an array of child ids on the parent, since that array itself becomes unbounded</td><td>Log events for a server: <code>{ hostId, timestamp, message }</code> in an events collection; the host document has no array of event ids at all</td></tr>
</table>
<pre><code>// one-to-squillions: the "many" side always points to the "one" side,
// the "one" side never lists its children
{ _id: ObjectId("host1"), name: "web-prod-03", region: "ap-south-1" }

{ hostId: ObjectId("host1"), ts: ISODate("2026-07-08T10:00:00Z"), level: "ERROR", msg: "disk 90% full" }
{ hostId: ObjectId("host1"), ts: ISODate("2026-07-08T10:01:00Z"), level: "INFO",  msg: "cleanup triggered" }

db.events.createIndex({ hostId: 1, ts: -1 })</code></pre>
<p>The mistake people make is applying the one-to-few pattern (embed an array of ids or subdocuments) to a relationship that is actually one-to-squillions — "just embed an <code>orderIds: []</code> array on the customer document" looks fine in a demo and becomes an unbounded, ever-growing array in production once a customer has placed 50,000 orders. Always ask "what is the realistic upper bound of this relationship, and who grows it — the parent or an external actor?" before choosing embed vs reference.</p>`, difficulty: 'medium', tags: ['schema-design', 'embedding', 'referencing'] },
      { id: 'mongo-9', q: 'Explain denormalization and data duplication as a MongoDB modeling strategy, and its update-complexity tradeoff.', a: `<p>Denormalization means deliberately duplicating a piece of data into multiple documents so that reads don't need a join (<code>$lookup</code>) to reconstruct it. It's the opposite instinct from relational normalization, and it's a first-class, encouraged pattern in MongoDB — not a hack.</p>
<pre><code>// Without denormalization: rendering an order list requires a $lookup per order
// to fetch customer name/email from the customers collection every single time.
{ _id: "order1", customerId: ObjectId("cust1"), total: 4200, items: [...] }

// With denormalization: the frequently-displayed customer fields are copied
// onto the order at write time, so listing orders needs zero joins.
{
  _id: "order1",
  customerId: ObjectId("cust1"),      // still keep the reference for authoritative lookups
  customerName: "Priya Sharma",       // duplicated for fast display
  customerEmail: "priya@example.com", // duplicated for fast display
  total: 4200,
  items: [...]
}</code></pre>
<p><strong>The tradeoff:</strong> reads become cheap and simple (single-document fetch), but a customer changing their name now requires updating every order document that duplicated it — an update fan-out that didn't exist in a normalized schema where you'd change one row.</p>
<h4>Strategies to manage the fan-out cost</h4>
<ul>
<li><strong>Only duplicate slow-changing fields.</strong> A customer's name changes rarely; their current cart total changes constantly — duplicate the former, reference the latter.</li>
<li><strong>Accept staleness by design</strong> for historical records: an order's <code>customerName</code> arguably <em>should</em> reflect the name at order time, not retroactively change — this turns "the update problem" into "not a problem, that's the correct semantics" (see the extended reference pattern).</li>
<li><strong>Propagate updates asynchronously</strong> via a background job or a change stream listener that fans a canonical update out to denormalized copies, instead of doing it synchronously in the request path.</li>
<li><strong>Bound the fan-out:</strong> denormalize into a small, known number of places (e.g. a "latest N orders" cache) rather than an unbounded set of historical documents.</li>
</ul>
<p><strong>Interview insight:</strong> the honest tradeoff to state out loud is "I'm trading write complexity and eventual consistency for read simplicity and speed" — and then justify it with the actual read:write ratio of the field in question. Denormalizing a field that's read 10,000× more often than it's written is almost always a win even with an async propagation job.</p>`, difficulty: 'medium', tags: ['schema-design', 'denormalization'] },
      { id: 'mongo-10', q: 'What does "design your schema around your query patterns" mean, and how does it contrast with SQL\'s normalize-first approach?', a: `<p>In relational design, the classical workflow is: normalize your entities to third normal form based on their <em>intrinsic structure</em> (an order has line items, a line item has a product) with no regard for how they'll be queried, then let joins reconstruct whatever view a specific query needs. The schema is query-agnostic; flexibility comes from SQL's ability to join anything to anything at read time.</p>
<p>MongoDB inverts this. Because joins (<code>$lookup</code>) are comparatively expensive and documents are the atomic read/write unit, the recommended workflow is:</p>
<ol>
<li><strong>List your application's actual queries first</strong> — not the entities, the queries: "show a user's profile with their last 5 orders," "list all reviews for a product sorted by recency," "compute daily revenue per product category."</li>
<li><strong>Rank them by frequency and latency sensitivity.</strong> A query that runs on every page load matters more than an admin report that runs nightly.</li>
<li><strong>Shape documents so the hottest queries are satisfied by a single document fetch (or a single indexed query),</strong> even if that means the same underlying real-world entity is modeled differently in two different applications, or even duplicated across two collections optimized for two different query shapes.</li>
</ol>
<p>Concrete illustration: an e-commerce "product" might be modeled as one large document (name, description, all variants embedded) for the storefront's product-detail page (one read, everything needed), but a completely separate, much slimmer "search index" style collection — <code>{ productId, name, price, category, inStock }</code> — for the catalog listing/search page, updated via change streams whenever the canonical product changes. In SQL you'd write two different <code>SELECT</code>s with different joins against the same normalized tables; in MongoDB you often maintain two different <em>document shapes</em> for the same entity, each optimized for its query.</p>
<p><strong>Why this matters for the interview:</strong> stating "I'd normalize this first" as an instinctive first move in a MongoDB schema-design question is a signal you're still thinking relationally. The stronger answer opens with "what are the top 3 queries this needs to serve, and how often does each run?" before drawing any document shape.</p>`, difficulty: 'hard', tags: ['schema-design', 'query-driven-design'] },
      { id: 'mongo-11', q: 'What is the 16MB document size limit, and what does it imply for schema design?', a: `<p>A single BSON document cannot exceed 16MB. This is a hard server-enforced limit — an insert or update that would push a document past 16MB fails outright.</p>
<p><strong>Why the limit exists:</strong> it keeps memory usage for any single document bounded and predictable (a document is generally read/written as a whole unit into RAM), preventing one pathological document from blowing up working-set size or network transfer time, and it forces schema designs that don't rely on truly unbounded embedding.</p>
<h4>Practical implications</h4>
<ul>
<li><strong>Unbounded embedding is fundamentally unsafe</strong> — embedding "all comments ever" or "all events ever" inside a parent document will eventually hit this ceiling for popular/long-lived parents, at which point writes start failing in production. This is the concrete, technical reason behind the one-to-squillions guidance to reference rather than embed unbounded children.</li>
<li><strong>Large binary content (files, images, videos) doesn't belong in a regular document at all</strong> — use <strong>GridFS</strong>, which MongoDB provides specifically for storing files larger than 16MB by chunking them into a <code>fs.chunks</code> collection with metadata in <code>fs.files</code>, or (more commonly in modern architectures) store the blob in object storage (S3/GCS) and keep only a URL/reference in the document.</li>
<li><strong>A <code>$push</code> in a loop can silently approach the limit</strong> — repeatedly pushing into an array field (e.g. appending readings, log lines, or history entries) without a bound or a rollover strategy (see the bucket pattern) is a slow-motion version of this same failure, and it degrades performance (larger document rewrites) long before it hits the hard 16MB wall.</li>
<li><strong>Aggregation pipeline stages also have this limit</strong> per intermediate document, which matters when a <code>$group</code> stage uses <code>$push</code>/<code>$addToSet</code> to accumulate large arrays.</li>
</ul>
<p>In short, the limit isn't an obscure edge case — it's a forcing function that pushes you toward bounded embedding + referencing for anything unbounded, which is exactly the modeling discipline MongoDB wants you to have anyway.</p>`, difficulty: 'easy', tags: ['schema-design', 'limits'] },
      { id: 'mongo-12', q: 'When do array fields become a problem? Explain the "massive array" anti-pattern.', a: `<p>Arrays are one of MongoDB's most useful features for small, bounded collections of related values or subdocuments (tags, a handful of addresses, line items on an order). They become a liability once they grow large and unbounded.</p>
<h4>Concrete problems with large/growing arrays</h4>
<ul>
<li><strong>Document growth and rewrite cost:</strong> appending to an array grows the document; if it no longer fits in its originally allocated space on disk, WiredTiger has to move/rewrite it, and every update to a large document (even to an unrelated field) costs more in I/O and replication (the whole document is what gets journaled/replicated via the oplog entry, though modern MongoDB uses more granular oplog diffs — the pain still concentrates on documents with large arrays).</li>
<li><strong>Multikey index bloat:</strong> indexing an array field creates one index entry <em>per array element</em> (see multikey indexes) — a document with a 10,000-element array creates 10,000 index entries for that one document, ballooning index size and slowing every write that touches the array.</li>
<li><strong>Approaching the 16MB limit</strong> for popular/long-lived parents (a celebrity's "followers" array, a popular post's "likes" array).</li>
<li><strong>No efficient pagination:</strong> you can use <code>$slice</code> to return a portion of an array, but the server still has to load the entire document (and thus the entire array) into memory to slice it — there's no way to "seek" into the middle of an array the way an index lets you seek into a collection.</li>
</ul>
<h4>The anti-pattern in practice</h4>
<pre><code>// BAD: unbounded array growing forever on a single document
{ _id: "post1", title: "...", likes: [ userId1, userId2, /* ... 2 million more ... */ ] }

// BETTER: keep a count on the parent, store the actual relationship in its own collection
{ _id: "post1", title: "...", likeCount: 2000000 }
db.likes.createIndex({ postId: 1, userId: 1 }, { unique: true })</code></pre>
<p><strong>Fix strategies:</strong> move the unbounded relationship to its own collection referencing the parent (one-to-squillions pattern); if you need periodic batching rather than one document per item, use the <strong>bucket pattern</strong> to cap array size at a fixed N per document; and for pure counters, maintain a separate denormalized count field updated via <code>$inc</code> rather than deriving it from array length on every read.</p>`, difficulty: 'medium', tags: ['schema-design', 'anti-patterns', 'arrays'] },
      { id: 'mongo-13', q: 'What is the polymorphic schema pattern and when is it useful?', a: `<p>The polymorphic pattern stores documents with genuinely different shapes/fields in the <strong>same collection</strong>, distinguished by a discriminator field (commonly named <code>type</code> or <code>kind</code>), so that a single query can retrieve and sort a mixed set of entities that are all accessed through the same code path.</p>
<pre><code>// A CMS "content items" collection mixing articles, videos, and polls,
// all shown in one chronological feed
{ _id: "c1", type: "article", title: "...", body: "...", publishedAt: ISODate("2026-07-01") }
{ _id: "c2", type: "video",   title: "...", url: "...", durationSec: 340, publishedAt: ISODate("2026-07-03") }
{ _id: "c3", type: "poll",    question: "...", options: ["A","B"], publishedAt: ISODate("2026-07-05") }

// One query returns all three, sorted by the field they share
db.content.find({}).sort({ publishedAt: -1 })

db.content.createIndex({ type: 1, publishedAt: -1 })</code></pre>
<p>This mirrors "single table inheritance" in the relational world, but is far more natural in MongoDB because documents don't need a fixed column set — an <code>article</code> document simply doesn't have a <code>durationSec</code> field, with no NULL columns wasted.</p>
<h4>When it's the right call</h4>
<ul>
<li>Different "kinds" of entity share a common access pattern (a unified feed, a shared search index, a shared moderation queue) and are frequently queried/sorted together.</li>
<li>The set of subtypes is relatively stable and known — application code branches on <code>type</code> to render/handle each shape differently.</li>
</ul>
<h4>Pitfalls</h4>
<ul>
<li>Indexes on type-specific fields (e.g. <code>durationSec</code>) only help documents that have that field — plan indexes per subtype if you'll query them individually, not just the shared discriminator.</li>
<li>Overusing this for genuinely unrelated entities just because "they're both in the app" creates a messy collection with no coherent identity — the test is "do these get queried/rendered together," not "are they vaguely similar."</li>
<li>Use <code>$jsonSchema</code> with <code>oneOf</code>/conditional validation (or per-type validation in your ODM) to keep each subtype internally consistent, since the DB won't do it for you automatically.</li>
</ul>`, difficulty: 'medium', tags: ['schema-design', 'polymorphic'] },
      { id: 'mongo-14', q: 'Explain the bucket pattern for time-series-like data with an example.', a: `<p>The bucket pattern groups many small, frequently-generated readings (sensor data, metrics, log lines) into a single "bucket" document per time window (e.g. per hour, per device) instead of writing one document per reading. It's the standard fix for the scenario where a naive "one document per event" design would generate billions of tiny documents.</p>
<h4>Naive (one document per reading) — the problem</h4>
<pre><code>// A sensor reporting every second generates 86,400 docs/day, per sensor.
// At scale: massive document count, massive index (one _id index entry per reading),
// and most reads want an aggregate (hourly avg), not individual readings.
{ sensorId: "s1", ts: ISODate("2026-07-08T10:00:01Z"), temp: 24.1 }
{ sensorId: "s1", ts: ISODate("2026-07-08T10:00:02Z"), temp: 24.2 }
// ... one doc per second, forever</code></pre>
<h4>Bucketed design</h4>
<pre><code>{
  sensorId: "s1",
  bucketStart: ISODate("2026-07-08T10:00:00Z"),
  bucketEnd:   ISODate("2026-07-08T11:00:00Z"),
  count: 2,
  sum: 48.3,
  min: 24.1,
  max: 24.2,
  readings: [
    { ts: ISODate("2026-07-08T10:00:01Z"), temp: 24.1 },
    { ts: ISODate("2026-07-08T10:00:02Z"), temp: 24.2 }
  ]
}

db.sensorBuckets.createIndex({ sensorId: 1, bucketStart: -1 })

// Insert into the current bucket for a sensor, creating it if needed
db.sensorBuckets.updateOne(
  { sensorId: "s1", bucketStart: ISODate("2026-07-08T10:00:00Z") },
  {
    $push: { readings: { ts: ISODate("2026-07-08T10:00:03Z"), temp: 24.3 } },
    $inc: { count: 1, sum: 24.3 },
    $min: { min: 24.3 }, $max: { max: 24.3 }
  },
  { upsert: true }
)</code></pre>
<p><strong>Why this wins:</strong> document count drops by a factor of (readings per bucket) — one document per sensor-hour instead of per sensor-second — which shrinks the <code>_id</code> index proportionally and reduces per-document overhead. Precomputed <code>min/max/sum/count</code> mean common dashboard queries ("hourly average") are a straight field read, not a full re-aggregation over raw readings. Bucketing also naturally caps array size at a known bound (readings per bucket window), sidestepping the massive-array anti-pattern.</p>
<p><strong>Tradeoffs:</strong> the bucket boundary (hour, day, fixed count) is a modeling decision made up front and is awkward to change later; you need "find or create current bucket" logic (an upsert) on every write; and queries spanning many buckets (e.g. "last 30 days") must unwind/merge across bucket documents in the application or aggregation pipeline. Modern MongoDB (5.0+) also has a purpose-built <strong>time series collection</strong> type that implements this bucketing automatically under the hood — worth mentioning as the "I'd actually use the built-in feature now" answer, while understanding the manual pattern is what it does internally.</p>`, difficulty: 'hard', tags: ['schema-design', 'bucket-pattern', 'time-series'] },
      { id: 'mongo-15', q: 'What is the extended reference pattern?', a: `<p>The extended reference pattern is a middle ground between pure referencing and pure embedding: keep the authoritative reference (an id) to the related document, but also copy ("extend") a small, carefully chosen subset of its frequently-needed fields directly onto the referencing document — specifically the fields needed for common display/read paths, so those paths don't need a <code>$lookup</code>.</p>
<pre><code>// Pure reference (requires a $lookup to render an order list with customer name)
{ _id: "order1", customerId: ObjectId("cust1"), total: 4200, items: [...] }

// Extended reference: copy just the display-relevant customer fields at write time
{
  _id: "order1",
  customer: {
    id: ObjectId("cust1"),          // authoritative reference, still resolvable
    name: "Priya Sharma",           // extended fields — copied for fast, join-free reads
    shippingAddress: "12 MG Road, Bengaluru 560001"
  },
  total: 4200,
  items: [...]
}</code></pre>
<p>This is the pattern that resolves the "denormalization means updates are hard" objection for a large category of real cases: an order's customer name and shipping address <strong>should</strong> reflect what they were <em>at the time of the order</em>, not silently change if the customer later edits their profile — so this isn't stale data that needs synchronizing, it's a deliberate historical snapshot, and the "update problem" disappears because you were never supposed to update it.</p>
<p><strong>When to reach for it:</strong> whenever a child document needs to show a few identifying fields of its parent/related entity on every read, but the relationship is otherwise a reference (bounded set of fields, not the whole related document) — order→customer, comment→author display name/avatar, message→sender name. The rule of thumb: extend only the 2–4 fields the UI actually renders inline; keep the reference for anything requiring the full, current related document.</p>
<p>Contrast with full denormalization (copying data that legitimately should stay in sync, requiring update fan-out or change-stream-driven propagation) — extended reference specifically targets fields where a stale/point-in-time copy is either harmless or, as in the order example, actually the correct semantics.</p>`, difficulty: 'medium', tags: ['schema-design', 'extended-reference'] }
    ]},
    { title: 'Querying & the Aggregation Framework', questions: [
      { id: 'mongo-16', q: 'Go deep on query operators: $and/$or/$nor/$not, $regex, $elemMatch, and dot notation for nested fields/arrays.', a: `<h4>Logical operators</h4>
<pre><code>// Implicit AND — multiple fields in one query object are AND-ed automatically
db.users.find({ age: { $gt: 25 }, city: "Pune" })

// $and — needed when you have multiple conditions on the SAME field
db.users.find({ $and: [ { age: { $gt: 25 } }, { age: { $lt: 40 } } ] })

// $or — matches if ANY sub-condition is true
db.users.find({ $or: [ { city: "Pune" }, { age: { $lt: 20 } } ] })

// $nor — matches if NONE of the sub-conditions are true
db.users.find({ $nor: [ { city: "Pune" }, { active: false } ] })

// $not — inverts a single operator expression (not a whole query)
db.users.find({ age: { $not: { $gt: 30 } } })</code></pre>
<h4>$regex</h4>
<pre><code>db.users.find({ name: { $regex: "^Pri", $options: "i" } })  // case-insensitive prefix match
// Caveat: a leading-wildcard or unanchored regex ("contains" search) cannot use
// a standard B-tree index efficiently — it degenerates toward a full scan.
// Anchored prefix regexes (^prefix) CAN use an index on that field.</code></pre>
<h4>$elemMatch — matching within array elements</h4>
<pre><code>// Documents: { scores: [ { subject: "math", score: 92 }, { subject: "art", score: 60 } ] }

// WITHOUT $elemMatch: this matches if ANY element has subject "math" AND
// ANY (possibly different) element has score &gt; 90 — NOT necessarily the same element!
db.students.find({ "scores.subject": "math", "scores.score": { \$gt: 90 } })

// WITH $elemMatch: requires a SINGLE array element to satisfy BOTH conditions
db.students.find({ scores: { \$elemMatch: { subject: "math", score: { \$gt: 90 } } } })</code></pre>
<p>This is one of the most common real bugs in MongoDB queries — forgetting <code>$elemMatch</code> when you need multiple conditions to hold on the <em>same</em> array element, not independently across the array.</p>
<h4>Dot notation for nested fields and arrays</h4>
<pre><code>// Nested object field
db.users.find({ "address.city": "Bengaluru" })

// Array element by position
db.users.find({ "scores.0.subject": "math" })

// Array field, implicit "any element equals" (no index position needed)
db.users.find({ tags: "premium" })              // matches if "premium" is ANY element of tags
db.users.find({ "orders.total": { \$gt: 1000 } }) // matches if ANY order's total exceeds 1000</code></pre>
<p><strong>Interview insight:</strong> query operators alone rarely trip people up — the actual signal interviewers look for is whether you instinctively reach for <code>$elemMatch</code> the moment a query needs "one array element satisfying multiple conditions," since the wrong-but-compiling version above is a genuinely common production bug that silently returns more documents than intended.</p>`, difficulty: 'medium', tags: ['query-operators', 'elemMatch'] },
      { id: 'mongo-17', q: 'Walk through the aggregation pipeline: stage order, and a worked multi-stage example.', a: `<p>The aggregation pipeline processes documents through an ordered sequence of stages, each stage's output becoming the next stage's input — conceptually like Unix pipes for documents.</p>
<h4>Common stages</h4>
<table><tr><th>Stage</th><th>Purpose</th></tr>
<tr><td><code>\$match</code></td><td>Filter documents (like <code>find()</code>'s query) — put early, can use indexes</td></tr>
<tr><td><code>\$group</code></td><td>Group by a key, compute accumulator expressions (<code>\$sum</code>, <code>\$avg</code>, <code>\$push</code>...)</td></tr>
<tr><td><code>\$project</code></td><td>Reshape documents — include/exclude/rename/compute fields</td></tr>
<tr><td><code>\$sort</code></td><td>Order documents; can use an index if placed before any stage that changes document identity</td></tr>
<tr><td><code>\$limit</code> / <code>\$skip</code></td><td>Paginate/cap results</td></tr>
<tr><td><code>\$unwind</code></td><td>Deconstruct an array field into one output document per element</td></tr>
<tr><td><code>\$lookup</code></td><td>Left outer join to another collection</td></tr>
</table>
<h4>Worked example: top 5 products by revenue in a date range</h4>
<pre><code>db.orders.aggregate([
  // 1. Filter early — narrows the working set before expensive stages, uses an index on orderDate
  { \$match: { orderDate: { \$gte: ISODate("2026-06-01"), \$lt: ISODate("2026-07-01") } } },

  // 2. Deconstruct the items array so each line item becomes its own document
  { \$unwind: "\$items" },

  // 3. Group by product, summing revenue and counting units across all matching line items
  { \$group: {
      _id: "\$items.productId",
      revenue: { \$sum: { \$multiply: ["\$items.price", "\$items.qty"] } },
      unitsSold: { \$sum: "\$items.qty" }
  } },

  // 4. Sort by computed revenue, descending
  { \$sort: { revenue: -1 } },

  // 5. Take the top 5
  { \$limit: 5 },

  // 6. Reshape the output for the API response
  { \$project: { _id: 0, productId: "\$_id", revenue: 1, unitsSold: 1 } }
])</code></pre>
<p><strong>Ordering matters for performance, not just correctness:</strong> putting <code>\$match</code> first lets MongoDB use an index and discard irrelevant documents before doing any expensive work; putting <code>\$sort</code> before a <code>\$group</code>/<code>\$unwind</code> that would destroy the sortable field wastes the chance to use an index for the sort. A good rule: <code>\$match</code> as early as possible, <code>\$project</code>/<code>\$unwind</code> to shed unneeded data/expand arrays only once you actually need to, <code>\$sort</code> + <code>\$limit</code> together late (MongoDB can optimize a sort immediately followed by a limit into a bounded top-N heap sort instead of sorting everything).</p>`, difficulty: 'hard', tags: ['aggregation', 'pipeline'] },
      { id: 'mongo-18', q: '$lookup for joins — syntax and performance cost compared to embedding.', a: `<h4>Basic syntax</h4>
<pre><code>db.orders.aggregate([
  { \$lookup: {
      from: "customers",
      localField: "customerId",
      foreignField: "_id",
      as: "customer"
  } },
  { \$unwind: "\$customer" }  // \$lookup always returns an array; unwind if expecting one match
])</code></pre>
<h4>Pipeline-style $lookup for more complex join conditions</h4>
<pre><code>db.orders.aggregate([
  { \$lookup: {
      from: "customers",
      let: { custId: "\$customerId" },
      pipeline: [
        { \$match: { \$expr: { \$eq: ["\$_id", "\$\$custId"] } } },
        { \$match: { active: true } },          // extra condition beyond equality
        { \$project: { name: 1, email: 1 } }     // shape the joined data
      ],
      as: "customer"
  } }
])</code></pre>
<h4>Performance cost vs embedding</h4>
<p><code>\$lookup</code> is a genuine join executed at query time — for each document from the local collection, it performs a lookup against the foreign collection (efficient <em>if</em> the foreign field is indexed, since it becomes an index seek per input document; without an index it's a collection scan per input document, which is catastrophic). Even in the indexed case, it's still fundamentally more expensive than reading a single pre-embedded document, because:</p>
<ul>
<li>It requires a separate index traversal and document fetch per joined document — I/O and CPU that embedding entirely avoids.</li>
<li>It cannot be pre-computed/cached the way an embedded, denormalized field naturally is — the join cost is paid on every single query execution.</li>
<li>Chaining multiple <code>\$lookup</code>s (a join, then a join on the joined data) compounds this cost and is a strong signal you're modeling the schema relationally rather than for MongoDB's strengths.</li>
</ul>
<p><strong>Guidance:</strong> <code>\$lookup</code> is appropriate for infrequent, reporting/admin-style queries, or joins across collections that change independently and can't reasonably be denormalized (e.g. ad hoc analytics). For anything on a hot, latency-sensitive read path (a product page, a feed), prefer embedding or the extended reference pattern so the common case needs zero joins, and reserve <code>\$lookup</code> for the cold paths.</p>
<p><strong>Interview insight:</strong> if you find yourself reaching for 2–3 chained <code>\$lookup</code>s to answer a single API request, that's the tell that the schema should be redesigned around that query pattern (embed or extend-reference) rather than optimized further at the query layer.</p>`, difficulty: 'hard', tags: ['aggregation', 'lookup', 'joins', 'performance'] },
      { id: 'mongo-19', q: 'Explain $group and its common accumulators: $sum, $avg, $push, $addToSet, $min/$max, $first/$last.', a: `<p><code>\$group</code> groups input documents by a key expression (<code>_id</code> in the group stage's output) and computes one or more accumulator expressions per group.</p>
<pre><code>db.orders.aggregate([
  { \$group: {
      _id: "\$customerId",
      totalSpent: { \$sum: "\$total" },        // running sum across the group
      avgOrderValue: { \$avg: "\$total" },     // average
      orderCount: { \$sum: 1 },                 // classic "count per group" idiom
      allCities: { \$addToSet: "\$shipCity" },  // unique values only, no duplicates
      orderTotals: { \$push: "\$total" },       // every value, duplicates kept, order preserved
      biggestOrder: { \$max: "\$total" },
      smallestOrder: { \$min: "\$total" }
  } }
])

// $first / $last require a preceding $sort to be meaningful —
// they take the first/last document's value AS ENCOUNTERED in each group
db.orders.aggregate([
  { \$sort: { customerId: 1, orderDate: 1 } },
  { \$group: {
      _id: "\$customerId",
      firstOrderDate: { \$first: "\$orderDate" },
      mostRecentOrderDate: { \$last: "\$orderDate" }
  } }
])</code></pre>
<p>Key distinctions worth stating explicitly in an interview: <code>\$push</code> collects <em>every</em> value (including duplicates) into an array, preserving encounter order — useful for building a detailed list per group, but unbounded (watch the 16MB-per-document limit if a group is huge). <code>\$addToSet</code> deduplicates but does <strong>not</strong> preserve order and the dedup is by exact BSON equality (two objects with the same fields in different key order are considered different). <code>{ \$sum: 1 }</code> is the classic, universally-supported idiom for "count documents per group" (MongoDB 5.0+ also added a <code>\$count</code> accumulator usable inside <code>\$group</code> that is functionally equivalent to <code>{ \$sum: 1 }</code>, and there's a separate top-level <code>\$count</code> stage for counting an entire pipeline's output).</p>
<p>Also note: grouping by <code>_id: null</code> collapses the entire input into a single group — the idiom for "compute one aggregate total/average over the whole filtered set," e.g. <code>{ \$group: { _id: null, grandTotal: { \$sum: "\$total" } } }</code>.</p>`, difficulty: 'medium', tags: ['aggregation', 'group', 'accumulators'] },
      { id: 'mongo-20', q: 'What is $facet used for?', a: `<p><code>\$facet</code> runs multiple independent sub-pipelines against the <em>same</em> set of input documents within a single aggregation call, returning each sub-pipeline's results as a separately named array in one output document. It's the standard way to get "paginated results + total count" (or several different breakdowns of the same filtered data) in one round trip instead of two separate queries.</p>
<pre><code>db.products.aggregate([
  { \$match: { category: "electronics", inStock: true } },

  { \$facet: {
      // Sub-pipeline 1: the actual page of results
      paginatedResults: [
        { \$sort: { price: 1 } },
        { \$skip: 20 },
        { \$limit: 10 }
      ],
      // Sub-pipeline 2: total count matching the filter (for "42 results" / page count UI)
      totalCount: [
        { \$count: "count" }
      ],
      // Sub-pipeline 3: a facet/breakdown by brand, for filter sidebar UI
      byBrand: [
        { \$group: { _id: "\$brand", count: { \$sum: 1 } } },
        { \$sort: { count: -1 } }
      ]
  } }
])
// Output: a single document like
// { paginatedResults: [...10 docs...], totalCount: [{ count: 137 }], byBrand: [...] }</code></pre>
<p><strong>Why this beats two separate queries:</strong> both sub-pipelines share the same initial <code>\$match</code>-filtered input conceptually, avoiding re-sending/re-parsing the query, and it's one network round trip instead of two (one for the page, one for <code>countDocuments()</code>) — meaningful under load or high query latency.</p>
<p><strong>Caveats:</strong> each sub-pipeline inside <code>\$facet</code> runs independently and cannot use an index for stages after the top-level <code>\$match</code> in the same way a plain query would for a simple count — for very large collections, a separate, simpler <code>countDocuments()</code> call (or an approximate <code>estimatedDocumentCount()</code> when exactness isn't required) can actually be cheaper than folding the count into a <code>\$facet</code>. Use <code>\$facet</code> when you need genuinely multiple differently-shaped views of the same filtered set in one response, not purely as a habit for every paginated endpoint.</p>`, difficulty: 'medium', tags: ['aggregation', 'facet', 'pagination'] },
      { id: 'mongo-21', q: 'How do projections work — including/excluding fields in a query?', a: `<pre><code>// Inclusion projection: return ONLY these fields (plus _id, unless excluded)
db.users.find({}, { name: 1, email: 1 })

// Exclusion projection: return everything EXCEPT these fields
db.users.find({}, { password: 0, internalNotes: 0 })

// Excluding _id specifically (the one field you CAN mix with inclusion)
db.users.find({}, { name: 1, email: 1, _id: 0 })

// INVALID — cannot mix inclusion and exclusion (except for _id)
db.users.find({}, { name: 1, password: 0 })  // error

// Aggregation equivalent, with computed fields
db.users.aggregate([
  { \$project: { name: 1, domain: { \$arrayElemAt: [{ \$split: ["\$email", "@"] }, 1] } } }
])</code></pre>
<p><strong>Why projections matter beyond "smaller response payloads":</strong> a well-chosen projection combined with a matching index can produce a <strong>covered query</strong> — one where every field the query needs (both the filter and the projection) is present in the index itself, so MongoDB never has to fetch the actual document from disk/the WiredTiger cache at all (see the indexing section). Also, excluding large or sensitive fields (a big embedded array, a password hash) by default in application query helpers is a cheap, easy performance and security win that's often skipped until it causes a problem.</p>
<p>One subtlety: a projection that excludes a field the sort or a later aggregation stage needs will silently break that stage — always project <em>after</em> you're done using a field, not before, in an aggregation pipeline.</p>`, difficulty: 'easy', tags: ['querying', 'projections'] },
      { id: 'mongo-22', q: 'Explain skip/limit pagination\'s performance problem at scale, and the cursor-based (range) pagination alternative.', a: `<h4>The skip/limit problem</h4>
<pre><code>// "Page 500" of results, 20 per page
db.posts.find({}).sort({ createdAt: -1 }).skip(10000).limit(20)</code></pre>
<p><code>skip(N)</code> does not jump directly to the Nth document — MongoDB still has to walk through and discard the first N matching documents (in sorted order) on <em>every single query</em>, even though the client only wants the 20 after them. The cost of <code>skip</code> grows linearly with how deep into the result set you page, so page 5,000 is roughly 250× more expensive server-side than page 20, even though both return the same 20 documents. This is fine for shallow pagination (page 2, page 3 of a UI) and becomes a real production problem for deep pagination, infinite scroll over large datasets, or API consumers paging through millions of records.</p>
<h4>Cursor-based (range/keyset) pagination</h4>
<pre><code>// Instead of "skip 10000," remember the sort key of the LAST document seen,
// and ask for documents strictly beyond it.
// First page:
db.posts.find({}).sort({ createdAt: -1, _id: -1 }).limit(20)
// -&gt; client remembers the createdAt + _id of the 20th (last) document returned

// Next page: filter to "everything after the last seen document," using the index directly
db.posts.find({
  \$or: [
    { createdAt: { \$lt: lastSeenCreatedAt } },
    { createdAt: lastSeenCreatedAt, _id: { \$lt: lastSeenId } }  // tie-breaker
  ]
}).sort({ createdAt: -1, _id: -1 }).limit(20)</code></pre>
<p>This turns pagination into an indexed range scan — <code>{ createdAt: 1, _id: 1 }</code> lets MongoDB seek directly to the right starting point via the index and read exactly the next 20 entries, regardless of how deep the page is: roughly constant cost per page (O(log n + limit)) instead of skip's O(skip + limit).</p>
<p><strong>The tie-breaker matters:</strong> sorting by <code>createdAt</code> alone isn't safe if two documents can share the same timestamp — always include a unique, monotonic secondary sort key (typically <code>_id</code>) so the "after this point" comparison is unambiguous and no document is skipped or duplicated across pages.</p>
<p><strong>Tradeoff to name in an interview:</strong> cursor-based pagination can't jump to an arbitrary page number ("go to page 47") the way skip/limit superficially can — it only supports "next"/"previous" relative to a known cursor. For UIs that need arbitrary page-number jumping (rare in practice, common in legacy admin panels), you either accept skip/limit's cost at shallow depths, or maintain an approximate page-to-cursor index out of band. For infinite scroll, feeds, and APIs, cursor pagination is close to a strict upgrade.</p>`, difficulty: 'hard', tags: ['pagination', 'performance', 'cursors'] },
      { id: 'mongo-23', q: 'When should you use the aggregation framework versus a plain find()?', a: `<p><code>find()</code> is the right tool when you need documents from a <strong>single collection</strong>, filtered, optionally sorted/paginated, and optionally with a simple field projection — it maps directly onto an index scan and is the most optimizable, lowest-overhead read path MongoDB has.</p>
<p>Reach for the aggregation pipeline when the query needs to <strong>transform</strong> the data rather than just retrieve it: grouping and computing aggregates (<code>\$group</code>), joining across collections (<code>\$lookup</code>), reshaping documents with computed fields (<code>\$project</code>/<code>\$addFields</code> with expressions), flattening arrays (<code>\$unwind</code>), or running several differently-shaped views over the same filtered set (<code>\$facet</code>) — none of which a plain <code>find()</code> can express, since <code>find()</code> only filters/projects/sorts/paginates existing documents as-is.</p>
<table><tr><th></th><th>find()</th><th>aggregate()</th></tr>
<tr><td>Scope</td><td>Single collection, no transformation</td><td>Single collection + optional joins, arbitrary reshaping</td></tr>
<tr><td>Can use indexes</td><td>Always, directly</td><td>Yes, for early <code>\$match</code>/<code>\$sort</code> stages that appear before the data shape changes</td></tr>
<tr><td>Overhead</td><td>Minimal</td><td>Pipeline setup + per-stage processing cost, higher for complex pipelines</td></tr>
<tr><td>Expressiveness</td><td>Filter + project + sort + paginate</td><td>Grouping, joins, math/string/date expressions, conditional logic, multiple outputs</td></tr>
</table>
<p>A common misconception is that aggregation is strictly "the advanced/slower option" and should be avoided for simple cases — in reality, a pipeline that's just <code>[{ \$match }, { \$sort }, { \$limit }]</code> is optimized by MongoDB essentially the same way a <code>find().sort().limit()</code> would be, since the query planner recognizes and optimizes this shape identically. The decision criterion is expressiveness needed, not a blanket "find is always faster" — use the simplest tool that expresses the query, which is usually <code>find()</code> until you need a stage <code>find()</code> genuinely can't do.</p>`, difficulty: 'easy', tags: ['aggregation', 'find', 'fundamentals'] }
    ]},
    { title: 'Indexing & Performance', questions: [
      { id: 'mongo-24', q: 'How do MongoDB indexes work, conceptually?', a: `<p>MongoDB indexes are B-tree data structures (specifically a B+tree-like structure via the WiredTiger storage engine) that map field values to the on-disk location of the documents containing them — structurally the same idea as a SQL index. Without a matching index, MongoDB must perform a <strong>collection scan (COLLSCAN)</strong>: read every document in the collection and test it against the query filter, which is O(n) in collection size regardless of how few documents actually match.</p>
<pre><code>// Every collection automatically gets a unique index on _id — you never
// need to create this yourself, and it cannot be dropped.
db.users.getIndexes()  // shows the default { _id: 1 } index plus any you've added

// Create a single-field index (1 = ascending, -1 = descending — direction
// only matters for compound indexes or when combined with sort direction)
db.users.createIndex({ email: 1 })

// Enforce uniqueness at the database level
db.users.createIndex({ email: 1 }, { unique: true })</code></pre>
<p>With an index on <code>email</code>, a query like <code>db.users.find({ email: "x@y.com" })</code> becomes an <strong>IXSCAN</strong>: MongoDB walks the B-tree to find the matching key(s) in roughly O(log n) time, then fetches only the matching document(s) — a <code>FETCH</code> stage — instead of touching every document. This is the single biggest lever for query performance in MongoDB, exactly as in any relational database: an unindexed query on a large collection is almost always the root cause when someone asks "why is this query slow."</p>
<p>The cost isn't free: every index must be kept up to date on every insert/update/delete that touches an indexed field, and every index consumes RAM (ideally the working set of indexes fits in memory) and disk space — which is why indexing is a deliberate design decision per query pattern, not "add an index to every field just in case" (see the over-indexing question).</p>`, difficulty: 'easy', tags: ['indexing', 'fundamentals'] },
      { id: 'mongo-25', q: 'Explain compound indexes and the ESR (Equality-Sort-Range) rule for field ordering.', a: `<p>A compound index is a single B-tree built on the <em>concatenation</em> of multiple fields, in a specific declared order — <code>{ a: 1, b: 1, c: 1 }</code> is one index sorted first by <code>a</code>, then by <code>b</code> within each <code>a</code>, then by <code>c</code> within each <code>b</code>. Because it's one structure with a fixed field order, it can only be used efficiently as a <strong>prefix</strong> — an index on <code>{ a, b, c }</code> can serve queries on <code>{a}</code>, <code>{a,b}</code>, or <code>{a,b,c}</code>, but not efficiently on <code>{b}</code> or <code>{c}</code> alone.</p>
<h4>The ESR rule: order compound index fields as Equality, Sort, Range</h4>
<pre><code>// Query: find active orders for one customer, sorted by date, within a date range
db.orders.find({
  customerId: cust1,                 // EQUALITY
  status: "shipped",                 // EQUALITY
  orderDate: { \$gte: d1, \$lte: d2 } // RANGE
}).sort({ orderDate: -1 })           // SORT... but orderDate is ALSO the range field here

// Better example distinguishing sort from range:
db.orders.find({
  customerId: cust1,        // EQUALITY
  status: "shipped"         // EQUALITY
}).sort({ orderDate: -1 })  // SORT

// ESR-correct compound index: equality fields, then sort field, then range field
db.orders.createIndex({ customerId: 1, status: 1, orderDate: -1 })</code></pre>
<p><strong>Why this order, specifically:</strong></p>
<ul>
<li><strong>Equality first</strong> narrows the B-tree traversal to an exact, tight sub-range immediately — the most selective possible seek.</li>
<li><strong>Sort next</strong> means that, within each equality match, the index entries are already in the exact order the query wants — MongoDB can stream results directly off the index in order, avoiding an expensive in-memory <code>SORT</code> stage (which also has a 100MB memory limit before it spills to disk or errors).</li>
<li><strong>Range last</strong> because after a range condition, the remaining index isn't usefully ordered for any subsequent field — range narrows a scan but breaks the tight ordering equality gives you, so any field after it in the index provides much less benefit.</li>
</ul>
<p><strong>Consequence of getting it wrong:</strong> a compound index like <code>{ orderDate: 1, customerId: 1 }</code> (range before equality) for the same query would seek across a much wider swath of the index (all orders in that date range, across all customers) before filtering to the one customer — far less selective than putting the equality field first.</p>
<p><strong>Interview insight:</strong> when asked "design an index for this query," always classify each filter/sort field as Equality, Sort, or Range out loud before writing the index — it's the structured way to arrive at the right field order instead of guessing, and interviewers explicitly listen for whether you know the acronym or reason it out from first principles.</p>`, difficulty: 'hard', tags: ['indexing', 'compound-index', 'esr-rule'] },
      { id: 'mongo-26', q: 'What is a multikey index, and what happens when you index an array field?', a: `<p>When you create an index on a field whose value is an array, MongoDB automatically creates a <strong>multikey index</strong>: instead of one index entry per document, it creates one index entry <em>per array element</em>, all pointing back to the same document.</p>
<pre><code>{ _id: 1, tags: ["mongodb", "database", "nosql"] }

db.articles.createIndex({ tags: 1 })
// Creates 3 index entries for this one document: "mongodb"-&gt;doc1, "database"-&gt;doc1, "nosql"-&gt;doc1

db.articles.find({ tags: "nosql" })  // efficient IXSCAN — no code changes needed to query "any element equals"</code></pre>
<p>This is what makes <code>{ tags: "nosql" }</code> (matching if <em>any</em> element of the array equals "nosql") an efficient indexed query with completely ordinary-looking query syntax — the multikey mechanics are invisible to the query itself.</p>
<h4>The key restriction: no compound index on two array fields</h4>
<pre><code>// If BOTH fields can be arrays on the same document, MongoDB REJECTS this index:
db.articles.createIndex({ tags: 1, categories: 1 })
// Error if a document ever has both "tags" and "categories" as arrays —
// MongoDB does not allow compound multikey indexes on more than one array field</code></pre>
<p>The reason is combinatorial: if <code>tags</code> has 5 elements and <code>categories</code> has 5 elements on the same document, a compound index would need to store all 25 (tag, category) pairs just for that one document — index size would explode unpredictably based on data content rather than schema. MongoDB disallows this outright rather than let it silently blow up in production.</p>
<p><strong>Practical implications:</strong> arrays that will be indexed should stay reasonably small (see the massive-array anti-pattern) since every element costs an index entry; if you need to query on combinations of two array-like attributes together, consider a workaround such as embedding paired subdocuments (<code>{ variant: { color, size } }</code> as one array of objects) and indexing the subdocument fields together, rather than two parallel top-level arrays.</p>`, difficulty: 'easy', tags: ['indexing', 'multikey'] },
      { id: 'mongo-27', q: 'What are text indexes and geospatial (2dsphere) indexes used for?', a: `<h4>Text indexes</h4>
<pre><code>db.articles.createIndex({ title: "text", body: "text" })

// Optionally weight fields so matches in title rank higher than body matches
db.articles.createIndex(
  { title: "text", body: "text" },
  { weights: { title: 10, body: 1 } }
)

db.articles.find(
  { \$text: { \$search: "mongodb indexing" } },
  { score: { \$meta: "textScore" } }
).sort({ score: { \$meta: "textScore" } })</code></pre>
<p>A text index tokenizes string content (splitting on whitespace/punctuation), removes common stop words, applies language-aware stemming (e.g. "indexing"/"indexes"/"indexed" can match a search for "index" depending on language rules), and produces a relevance score usable for ranking via <code>\$meta: "textScore"</code>. A collection can have only <strong>one</strong> text index, though that index can span multiple fields with different weights. Important honest caveat: MongoDB's text index is adequate for basic in-app search but is not a substitute for a dedicated search engine (Elasticsearch, Atlas Search built on Lucene) once you need fuzzy matching, typo tolerance, faceted search, or serious relevance tuning — know this boundary and say so if search is a major feature of the system being designed.</p>
<h4>Geospatial (2dsphere) indexes</h4>
<pre><code>db.places.createIndex({ location: "2dsphere" })
// location field stores GeoJSON, e.g. { type: "Point", coordinates: [77.5946, 12.9716] }

// Find places within 5km of a point
db.places.find({
  location: {
    \$near: {
      \$geometry: { type: "Point", coordinates: [77.5946, 12.9716] },
      \$maxDistance: 5000  // meters
    }
  }
})</code></pre>
<p>A <code>2dsphere</code> index supports queries on GeoJSON data with spherical (Earth-like) geometry — <code>\$near</code> (nearest-first, within an optional radius), <code>\$geoWithin</code> (fully inside a shape like a polygon/circle), and <code>\$geoIntersects</code>. This is the backbone of "find nearby X" features (nearby drivers, nearby stores) — worth knowing it exists and its basic query shape, though deep geospatial query tuning is a narrower specialty than the rest of MongoDB's core feature set.</p>`, difficulty: 'medium', tags: ['indexing', 'text-index', 'geospatial'] },
      { id: 'mongo-28', q: 'How do you use explain() to read a query plan? What do COLLSCAN, IXSCAN, and a covered query mean?', a: `<pre><code>db.orders.find({ customerId: cust1, status: "shipped" }).explain("executionStats")</code></pre>
<p>The output's <code>queryPlanner.winningPlan</code> shows the chosen execution stages (nested, innermost executed first), and <code>executionStats</code> shows what actually happened when it ran.</p>
<h4>Key stages to recognize</h4>
<ul>
<li><strong>COLLSCAN:</strong> a full collection scan — every document was read and tested against the filter. This is the red flag; on any collection beyond a few thousand documents, seeing COLLSCAN on a hot query means you're missing an index.</li>
<li><strong>IXSCAN:</strong> an index scan — the query used a B-tree index to find matching keys directly, the desired outcome.</li>
<li><strong>FETCH:</strong> after an IXSCAN identifies candidate documents by their index keys, FETCH retrieves the actual full document from the collection. A FETCH stage means the index alone wasn't sufficient to answer the query — some requested field wasn't in the index.</li>
<li><strong>SORT:</strong> an in-memory sort was performed because no index provided the results pre-sorted — expensive, and capped at 100MB of memory before MongoDB errors or spills to disk; a well-chosen compound index (ESR rule) eliminates this stage entirely by returning results already sorted.</li>
<li><strong>PROJECTION_COVERED:</strong> the query is a <strong>covered query</strong> — every field needed by both the filter and the projection exists in the index itself, so MongoDB answers entirely from the index with no FETCH at all. This is the fastest possible query shape; achieving it requires projecting only indexed fields (and excluding <code>_id</code> if it's not part of the index and not needed).</li>
</ul>
<h4>Key executionStats metrics</h4>
<ul>
<li><code>nReturned</code>: documents actually returned to the client.</li>
<li><code>totalKeysExamined</code>: index entries scanned.</li>
<li><code>totalDocsExamined</code>: documents fetched from the collection.</li>
</ul>
<p><strong>Selectivity check:</strong> compare <code>totalDocsExamined</code> to <code>nReturned</code> — a ratio close to 1:1 means the index is highly selective (examined almost exactly what was returned, ideal); a ratio of, say, 50,000:20 means the index (or lack thereof) is forcing MongoDB to examine 2,500× more documents than it needed to return — a strong signal to add a more selective index or reorder a compound index's fields per ESR.</p>
<p><strong>Interview insight:</strong> being asked to "optimize this slow query" is really being asked to run <code>explain()</code>, spot COLLSCAN or a bad docsExamined:nReturned ratio, and propose the specific compound index (in ESR order) that would turn it into an IXSCAN — walk through that exact sequence out loud rather than guessing at an index.</p>`, difficulty: 'hard', tags: ['indexing', 'explain', 'query-plan', 'performance'] },
      { id: 'mongo-29', q: 'Why shouldn\'t you just index every field "to be safe"? What is the write-performance cost of over-indexing?', a: `<p>Every index is a real data structure (its own B-tree) that MongoDB must keep synchronized with the collection. Every <code>insert</code>, and every <code>update</code>/<code>delete</code> that touches an indexed field, has to also update every index that includes that field — so write cost scales with the <em>number of indexes</em>, not just the number of documents.</p>
<h4>Concrete costs of too many indexes</h4>
<ul>
<li><strong>Write amplification:</strong> a single <code>insertOne()</code> into a collection with 10 indexes performs up to 10 additional B-tree insertions, not just 1 document write — write-heavy collections (event logs, high-frequency updates) feel this directly as increased write latency and reduced throughput.</li>
<li><strong>Memory pressure:</strong> ideally, the indexes you actively query fit in RAM (WiredTiger cache); unnecessary indexes compete for that same cache space, potentially evicting the indexes that actually matter and causing disk I/O (page faults) on queries that used to be fast.</li>
<li><strong>Storage overhead:</strong> each index consumes disk space proportional to the collection size — several redundant or unused indexes can multiply total storage cost.</li>
<li><strong>Lock/maintenance overhead during index builds:</strong> building a new index on an existing large collection is itself a resource-intensive background operation.</li>
</ul>
<h4>Guidance</h4>
<ul>
<li>Index to match <strong>actual, observed query patterns</strong> — use the database profiler (<code>db.setProfilingLevel(1, { slowms: 100 })</code>) or your APM to find real slow queries, then index for those specifically, rather than speculatively indexing every field that might someday be queried.</li>
<li>Periodically check <code>\$indexStats</code> (or Atlas's Performance Advisor / unused-index reports) to find indexes that are never used by any query and drop them — they're pure cost with zero benefit.</li>
<li>Avoid indexing very low-cardinality fields alone (a boolean <code>active</code> flag, a 3-value <code>status</code> enum) — an index that only narrows a scan from 100% to 50% or 33% of the collection often isn't worth its write cost; such fields are more useful as the leading equality field in a <em>compound</em> index (per ESR) alongside a more selective field, not as a standalone index.</li>
</ul>
<p><strong>Interview framing:</strong> "indexes trade write cost and memory for read speed — the right number of indexes is exactly the set your real query patterns need, found by measuring, not by guessing defensively."</p>`, difficulty: 'medium', tags: ['indexing', 'performance', 'anti-patterns'] }
    ]},
    { title: 'Replication & Sharding', questions: [
      { id: 'mongo-30', q: 'Explain replica sets: primary/secondary roles, the oplog, and automatic failover.', a: `<p>A replica set is a group of <code>mongod</code> instances holding the same data set: exactly one <strong>primary</strong> that accepts all writes, and one or more <strong>secondaries</strong> that asynchronously replicate the primary's changes. This is MongoDB's baseline unit of high availability — a production deployment is virtually never a single standalone node.</p>
<h4>The oplog</h4>
<p>The primary records every write operation as an idempotent entry in the <strong>oplog</strong> (<code>local.oplog.rs</code>), a special capped collection. Secondaries continuously tail this oplog and apply the same operations to their own copy of the data, which is what makes them eventually consistent replicas rather than independent copies. Because oplog entries are idempotent (a delete-then-reapply or replay from an earlier point doesn't corrupt data), secondaries (and recovering/resyncing nodes) can safely reapply from any earlier point in the oplog. The oplog is capped in size (configurable), so its retention window is finite — a secondary that falls too far behind (beyond the oplog's retention) can no longer catch up incrementally and needs a full resync.</p>
<h4>Failover and election</h4>
<ul>
<li>All members send heartbeats to each other roughly every 2 seconds.</li>
<li>If the primary is unreachable for the <strong>election timeout</strong> (10 seconds by default), the remaining members detect this and trigger an election.</li>
<li>Eligible secondaries (those not configured as hidden/delayed/priority-0, and reasonably caught up on the oplog) campaign for votes using a Raft-inspired consensus protocol; a candidate needs a <strong>majority</strong> of all voting members to win, which is why an <strong>odd number of voting members</strong> (3, 5, 7) is recommended — an even number risks ties and, more importantly, majority math is what prevents split-brain (two nodes both believing they're primary).</li>
<li>Node <code>priority</code> settings bias which secondary is preferred as the new primary (e.g. prefer a node in the primary region over a cross-region DR node).</li>
<li>Failover typically completes in a few seconds to low tens of seconds; drivers detect the topology change and transparently retry/redirect writes to the new primary (with "retryable writes" cushioning brief in-flight failures).</li>
</ul>
<p><strong>Practical implication:</strong> during the election window, the replica set has no primary and cannot accept writes (reads from secondaries may still work depending on read preference) — this brief unavailability window is the real-world cost of automatic failover, and it's why write-heavy systems care about minimizing election time and about write-concern choices (see the write concern question) that determine how much data is at risk during exactly this kind of event.</p>`, difficulty: 'medium', tags: ['replication', 'replica-set', 'oplog', 'failover'] },
      { id: 'mongo-31', q: 'Explain read preference modes (primary, secondary, nearest) and their consistency tradeoffs.', a: `<p>Read preference tells the driver which replica set member(s) to route a read to. It's a per-query or per-connection setting, letting you trade consistency for latency/availability on a read-by-read basis.</p>
<table><tr><th>Mode</th><th>Behavior</th><th>Consistency</th><th>Use case</th></tr>
<tr><td><code>primary</code> (default)</td><td>Always read from the primary</td><td>Strongly consistent — always sees the latest acknowledged write</td><td>Default; anything requiring read-your-write correctness</td></tr>
<tr><td><code>primaryPreferred</code></td><td>Primary if available, else a secondary</td><td>Mostly strong, occasionally stale during failover</td><td>Prefer strong consistency but tolerate brief fallback during an election</td></tr>
<tr><td><code>secondary</code></td><td>Always read from a secondary</td><td>Eventually consistent — may return stale data due to replication lag</td><td>Offload read traffic from the primary; acceptable staleness (analytics, dashboards)</td></tr>
<tr><td><code>secondaryPreferred</code></td><td>Secondary if available, else primary</td><td>Eventually consistent, falls back to strong if no secondary is up</td><td>Same as secondary, with availability fallback</td></tr>
<tr><td><code>nearest</code></td><td>Lowest-latency member regardless of role</td><td>Eventually consistent (could even land on the primary if it's nearest)</td><td>Geo-distributed deployments prioritizing latency, e.g. reading from the closest region</td></tr>
</table>
<p><strong>Why you'd deliberately choose staleness:</strong> reading from secondaries scales read throughput horizontally (each secondary can absorb read load) and reduces cross-region latency (<code>nearest</code>/geo-local secondaries), at the cost of potentially serving data that's milliseconds-to-seconds behind the primary due to replication lag. This is fine for a public read-mostly dashboard; it's wrong for "show the user their own just-submitted comment," which needs either <code>primary</code> reads or causal consistency guarantees.</p>
<p><strong>Interview insight:</strong> the strong answer isn't "always use primary" or "always use secondary for scale" — it's routing reads per use case: strongly-consistent reads (<code>primary</code>) on the write-and-immediately-read paths, and relaxed reads (<code>secondaryPreferred</code>/<code>nearest</code>) on the high-volume, staleness-tolerant paths, which is exactly the kind of explicit tradeoff naming that distinguishes a senior answer.</p>`, difficulty: 'medium', tags: ['replication', 'read-preference', 'consistency'] },
      { id: 'mongo-32', q: 'Explain write concern (w, j) and read concern levels, and their durability/latency tradeoffs.', a: `<h4>Write concern — how much acknowledgment you require before a write is considered successful</h4>
<pre><code>db.orders.insertOne(
  { total: 4200 },
  { writeConcern: { w: "majority", j: true, wtimeout: 5000 } }
)</code></pre>
<table><tr><th>Setting</th><th>Meaning</th><th>Durability</th><th>Latency</th></tr>
<tr><td><code>w: 1</code></td><td>Acknowledged once the primary applies the write in memory</td><td>Weakest — if the primary crashes before replicating, an unreplicated write can be lost/rolled back on failover</td><td>Fastest</td></tr>
<tr><td><code>w: "majority"</code></td><td>Acknowledged once a majority of voting replica set members have applied it</td><td>Strong — a majority-acknowledged write survives any single-node failure and won't be rolled back by a subsequent election</td><td>Slower — waits on network round trips to other members</td></tr>
<tr><td><code>j: true</code></td><td>Acknowledged only after the write is flushed to the on-disk journal (not just in-memory)</td><td>Survives a process crash/power loss on that node</td><td>Adds journal-flush latency</td></tr>
</table>
<p><code>w: "majority"</code> combined with <code>j: true</code> (the MongoDB default write concern for years now) is the standard choice for data you cannot afford to lose — orders, payments, account changes; <code>w: 1</code> is acceptable for high-volume, loss-tolerant writes (metrics, non-critical logs) where throughput matters more than the rare lost write.</p>
<h4>Read concern — what guarantee a read gives about the data it returns</h4>
<table><tr><th>Level</th><th>Guarantee</th></tr>
<tr><td><code>local</code> (default)</td><td>Returns the most recent data on that node — could later be rolled back if it wasn't majority-replicated before a failover</td></tr>
<tr><td><code>majority</code></td><td>Returns only data that has been acknowledged by a majority of the replica set — guaranteed durable, will never be rolled back</td></tr>
<tr><td><code>linearizable</code></td><td>Strongest: a read reflects all writes that completed before the read began, verified against the primary — only valid for single-document reads, and noticeably slower</td></tr>
</table>
<p><strong>Practical pairing:</strong> financial/critical-path writes use <code>w: majority, j: true</code> paired with <code>readConcern: majority</code> reads so the whole read/write path only ever deals in durably-committed data — this combination is also the prerequisite for <strong>causal consistency</strong> sessions. Everything else can default to <code>w: 1</code> / <code>local</code> for lower latency, accepting a small, well-understood risk window.</p>`, difficulty: 'hard', tags: ['replication', 'write-concern', 'read-concern', 'durability'] },
      { id: 'mongo-33', q: 'Explain sharding: shard key selection, hashed vs ranged sharding, and chunks/balancer.', a: `<p>Sharding horizontally partitions a collection's data across multiple shards (each shard is itself typically a replica set), letting total storage and write throughput scale beyond what a single replica set can hold/handle. A <code>mongos</code> router sits in front, routing each query to the relevant shard(s) based on config metadata stored on dedicated config servers.</p>
<h4>Shard key — the most important decision in a sharded design</h4>
<p>The shard key is the field (or compound fields) MongoDB uses to decide which shard owns each document. It is chosen once, is expensive to change afterward (resharding is supported in modern MongoDB but is a heavyweight background operation, not a quick fix), and a bad choice degrades the cluster permanently rather than failing loudly up front — which is exactly why interviewers probe this decision specifically.</p>
<h4>Ranged vs hashed sharding</h4>
<table><tr><th></th><th>Ranged sharding</th><th>Hashed sharding</th></tr>
<tr><td>How</td><td>Contiguous ranges of the shard key's actual values are assigned to chunks/shards</td><td>MongoDB hashes the shard key value first, then ranges the hash</td>
</tr><tr><td>Range queries</td><td>Efficient — a range query on the shard key can target only the relevant shard(s)</td><td>Scatter-gather — a range query must fan out to all shards since hashing destroys value ordering</td></tr>
<tr><td>Write distribution</td><td>Risk of hotspotting if the key is monotonically increasing (see next question)</td><td>Even by construction — hashing spreads sequential values uniformly across shards</td></tr>
<tr><td>Best for</td><td>Keys with naturally high, evenly-distributed cardinality queried by range (e.g. compound {region, userId})</td><td>Monotonic keys (timestamps, auto-incrementing/ObjectId-like ids) where write-distribution matters more than range-query locality</td></tr>
</table>
<h4>Chunks and the balancer</h4>
<p>Data is subdivided into <strong>chunks</strong> — contiguous ranges of shard-key space (traditionally targeted around 128MB-ish, though modern MongoDB balances more directly on data size). The <strong>balancer</strong> is a background process that migrates chunks between shards to keep data volume roughly even across the cluster as data grows or shards are added/removed — this migration is transparent to the application but does consume cluster resources while it runs.</p>
<p><strong>Interview insight:</strong> when asked to design a sharded system, always narrate the shard-key evaluation criteria explicitly — cardinality (enough distinct values to spread across shards), frequency/distribution (no single value dominating, which would pin most data on one shard), and monotonicity (does it always increase, which would hotspot ranged sharding) — before naming a candidate key.</p>`, difficulty: 'hard', tags: ['sharding', 'shard-key'] },
      { id: 'mongo-34', q: 'Give a concrete example of a bad shard key causing a hotspot, and how to fix it.', a: `<p>The classic mistake: sharding on a monotonically increasing field — the default <code>_id</code> (ObjectId, which embeds a timestamp and is roughly increasing) or an explicit <code>createdAt</code> timestamp — using <strong>ranged</strong> sharding.</p>
<pre><code>// BAD: ranged shard key on a monotonically increasing field
sh.shardCollection("app.messages", { createdAt: 1 })</code></pre>
<p>Because <code>createdAt</code> values only ever increase, every new document being inserted has a key value higher than any previously inserted document — which means every single new insert lands in the <em>same</em> chunk: the one currently holding the highest range of the key space, which lives on exactly one shard. Regardless of whether the cluster has 3 shards or 30, 100% of write traffic concentrates on that one shard (and its underlying replica set primary) — the other shards sit idle for writes while one node becomes the bottleneck, completely defeating the purpose of sharding for write scalability. The balancer will eventually try to migrate chunks off that shard as they fill up, but new writes immediately recreate the same hotspot on whatever shard now owns the highest range — a permanent, structural problem, not a transient one.</p>
<h4>Fixes</h4>
<ul>
<li><strong>Hashed shard key</strong> on the same field: <code>sh.shardCollection("app.messages", { createdAt: "hashed" })</code>. MongoDB hashes each value before assigning it to a chunk, so sequential timestamps scatter uniformly across all shards — writes distribute evenly. The cost: a query for "messages between date X and Y" can no longer target a contiguous shard range and must scatter-gather across every shard.</li>
<li><strong>Compound shard key with a high-cardinality prefix:</strong> e.g. for a chat app, <code>{ conversationId: 1, createdAt: 1 }</code> (ranged). Writes for different conversations naturally spread across different chunks/shards (assuming many conversations, none dominating), while queries scoped to one conversation ("load this chat's message history") still target a single shard efficiently because the query includes the leading <code>conversationId</code> field — this is often the better real-world answer than pure hashing, because it preserves query locality for the access pattern that actually matters (per-conversation reads) while still avoiding the single-shard write hotspot.</li>
</ul>
<p><strong>Interview insight:</strong> this exact scenario (monotonic key → single active chunk → single hot shard) is one of the most commonly asked sharding "what would go wrong" questions — being able to explain <em>why</em> it happens (not just that it's "bad practice") and propose the compound-key alternative (not just "use hashed," which loses range-query locality) is what separates a memorized answer from an understood one.</p>`, difficulty: 'hard', tags: ['sharding', 'hotspot', 'shard-key'] },
      { id: 'mongo-35', q: 'When should you actually shard a MongoDB deployment — and when should you not?', a: `<p>Sharding is a powerful but permanently costly tool: it adds config servers, <code>mongos</code> routers, cross-shard query complexity, harder backups/restores, and an irreversible-in-practice up-front decision (the shard key). It should be reached for deliberately, not by default "for scale."</p>
<h4>Signals that genuinely justify sharding</h4>
<ul>
<li><strong>Working set exceeds available RAM on the largest practical single replica set</strong> — you're seeing heavy disk I/O / page faults because the active data no longer fits in the WiredTiger cache, and vertical scaling (bigger instance) has hit practical/cost limits.</li>
<li><strong>Write throughput exceeds what a single primary can sustain</strong> — one primary is a hard ceiling on write QPS in an unsharded replica set (only secondaries can be added for read scale, not write scale).</li>
<li><strong>Total data size exceeds practical single-node storage</strong> limits or backup/restore time budgets.</li>
<li><strong>Geo-partitioning requirements</strong> — data must legally/physically reside in specific regions (zone sharding lets you pin shard-key ranges to specific geographic shards).</li>
</ul>
<h4>When NOT to shard</h4>
<ul>
<li><strong>The real problem is missing indexes or bad query patterns.</strong> Sharding an unindexed collection just spreads the same COLLSCAN pain across more machines — fix indexing and query shape first; it's dramatically cheaper and often solves the "performance problem" entirely.</li>
<li><strong>Read load is the bottleneck, not write/storage.</strong> Add read replicas (secondaries) and route read traffic to them first — this is far simpler than sharding and solves read-scaling problems directly.</li>
<li><strong>You haven't outgrown a single well-resourced replica set.</strong> Modern hardware (large RAM, NVMe SSDs) pushes the point where a single MongoDB replica set becomes insufficient much further than people assume — many production systems never need to shard.</li>
</ul>
<p><strong>Interview framing:</strong> "I'd exhaust indexing, query optimization, vertical scaling, and read replicas first, and only shard once I have a specific, measured signal — write throughput or data size — that a single primary/replica set genuinely cannot handle, because sharding is a one-way door that adds permanent operational complexity." This ordered-escalation answer reads as far more senior than jumping straight to "shard it."</p>`, difficulty: 'medium', tags: ['sharding', 'scaling', 'decision-framework'] }
    ]},
    { title: 'Transactions & Consistency', questions: [
      { id: 'mongo-36', q: 'How do multi-document ACID transactions work in MongoDB, what do they cost, and when should you use embedding instead?', a: `<pre><code>const session = client.startSession();
try {
  session.startTransaction({
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" }
  });

  await accounts.updateOne({ _id: fromId }, { \$inc: { balance: -amount } }, { session });
  await accounts.updateOne({ _id: toId },   { \$inc: { balance:  amount } }, { session });

  await session.commitTransaction();
} catch (err) {
  await session.abortTransaction();
  throw err;
} finally {
  session.endSession();
}</code></pre>
<p>Since MongoDB 4.0 (replica sets) and 4.2 (sharded clusters), multi-document transactions provide full ACID guarantees across multiple documents/collections: a snapshot-isolated view for the duration of the transaction, and atomic all-or-nothing commit. Under the hood, this involves acquiring locks on all touched documents for the transaction's duration, buffering writes until commit, and — for sharded transactions — a two-phase-commit-style coordination across the involved shards.</p>
<h4>The real cost</h4>
<ul>
<li><strong>Latency:</strong> extra round trips for transaction start/commit, plus (for sharded transactions) cross-shard coordination overhead.</li>
<li><strong>Lock contention:</strong> documents touched by an open transaction are effectively locked from conflicting concurrent writes until commit/abort, so long-running or high-contention transactions reduce concurrency and can cause write conflicts/retries.</li>
<li><strong>A default 60-second maximum transaction runtime</strong> (configurable) — transactions are meant to be short.</li>
<li>Sharded transactions in particular are noticeably more expensive than single-shard ones due to the coordination protocol.</li>
</ul>
<h4>When you actually need one</h4>
<p>Genuine cross-document atomicity requirements: a funds transfer between two account documents, decrementing inventory in one collection while creating an order in another, where "half-applied" would corrupt business invariants.</p>
<h4>When to restructure instead</h4>
<p>MongoDB's strongest performance guarantee is that a <strong>single-document write is always atomic</strong>, with zero transaction overhead. Many apparent "I need a transaction" situations are actually a schema-design smell: if you find yourself wrapping updates to two documents in a transaction because they represent one logical entity, consider whether they should be embedded into one document instead — a single <code>updateOne</code> touching one document sidesteps the entire transaction machinery and its cost. Reserve real multi-document transactions for cases where the entities are genuinely separate and independently-lived (two different bank accounts, not two parts of one aggregate).</p>
<p><strong>Interview insight:</strong> the strongest answer to "how would you implement this transactionally" is often "first let me check whether restructuring the schema (embedding) removes the need for a transaction entirely — and if the entities are genuinely independent, then yes, here's the transaction," rather than reaching for a transaction as the first instinct.</p>`, difficulty: 'hard', tags: ['transactions', 'acid', 'schema-design'] },
      { id: 'mongo-37', q: 'What is causal consistency in MongoDB and when do you need it?', a: `<p>Causal consistency guarantees that within a single client session, a sequence of read and write operations respects cause-and-effect ordering — a read that happens after a write in the same session is guaranteed to see that write's effects (and any writes that happened before it), even if the read is served from a secondary that might otherwise be lagging behind the primary.</p>
<pre><code>const session = client.startSession({ causalConsistency: true });

// Write, using this causally-consistent session
await comments.insertOne({ postId, text: "Nice post!" }, { session });

// A subsequent read in the SAME session is guaranteed to reflect the write above,
// even if it's routed to a secondary — MongoDB tracks operationTime/clusterTime
// tokens internally and the secondary will wait until it has caught up to that point.
const myComments = await comments.find({ postId }, { session }).toArray();</code></pre>
<p>Mechanically, this relies on MongoDB tracking a logical clock (<code>clusterTime</code>) and per-operation <code>operationTime</code> tokens; the session passes these tokens along, and a secondary serving a causally-consistent read will wait until its replicated state has caught up to the required point before answering, rather than potentially returning stale data. It requires <code>readConcern: "majority"</code> and <code>writeConcern: "majority"</code> to provide its full guarantee.</p>
<h4>The canonical use case: read-your-own-writes</h4>
<p>A user submits a comment, then the page immediately reloads/refetches the comment list — without causal consistency, if that refetch happens to be routed to a secondary that hasn't yet replicated the just-written comment, the user would momentarily not see their own comment, which is a jarring, hard-to-explain-to-users bug. Causal consistency fixes exactly this scenario without forcing every read in the application to go to the primary (which would forfeit the whole benefit of read scaling via secondaries).</p>
<p>It's a middle ground: you get the read-scaling/latency benefits of secondary reads for most of the session, but the specific guarantee that "what I just wrote, I can immediately read back" — solving the most user-visible symptom of eventual consistency without paying the cost of forcing every read to the primary.</p>`, difficulty: 'medium', tags: ['transactions', 'causal-consistency', 'consistency'] },
      { id: 'mongo-38', q: 'Explain eventual consistency in secondary reads and how to bound it.', a: `<p>Secondaries apply writes from the oplog asynchronously, after the primary has already acknowledged them (at least under <code>w: 1</code>) — there is always some window, however small, where a secondary's data lags behind the primary's. Reading from a secondary (via <code>secondary</code>, <code>secondaryPreferred</code>, or <code>nearest</code> read preference) therefore trades strong consistency for read scalability and lower cross-region latency, and can return data that doesn't yet reflect the most recent writes.</p>
<h4>How large is the lag, realistically?</h4>
<p>Under normal healthy operation, replication lag is typically single-digit to low tens of milliseconds — negligible for most use cases. It can spike meaningfully under: network partitions or high inter-node latency (especially cross-region replica set members), a secondary under heavy load (e.g. also serving a backup or heavy analytics reads), or a secondary that's catching up after being offline. This is the practical face of the CAP theorem's consistency/availability tradeoff playing out inside a single replica set.</p>
<h4>Bounding the risk</h4>
<ul>
<li><strong><code>maxStalenessSeconds</code>:</strong> a read preference option that tells the driver "never route a read to a secondary lagging more than N seconds behind the primary" — if all secondaries exceed the threshold, the driver falls back to the primary. This puts a hard ceiling on how stale a "relaxed" read can be, rather than accepting unbounded lag.</li>
<li><strong>Causal consistency sessions</strong> (previous question) for the specific case of "this particular read must reflect this particular prior write," without forcing every unrelated read onto the primary.</li>
<li><strong>Monitoring replication lag</strong> (<code>rs.printSecondaryReplicationInfo()</code> or equivalent metrics) as a standard operational dashboard — a consistently growing lag is an early warning sign of an overloaded or undersized secondary before it becomes a user-visible consistency problem.</li>
</ul>
<p><strong>The tradeoff to state plainly in an interview:</strong> reading from secondaries is a deliberate choice to accept a bounded, usually-small staleness window in exchange for horizontal read scaling and geo-local latency — it is not "eventually consistent and therefore unsafe everywhere," it's "eventually consistent, so route only the reads that can tolerate that window to secondaries, and keep the read-your-writes-sensitive paths on primary or causally-consistent sessions."</p>`, difficulty: 'medium', tags: ['consistency', 'replication', 'eventual-consistency'] }
    ]},
    { title: 'Practical & Production', questions: [
      { id: 'mongo-39', q: 'How does connection pooling work with the Node.js driver / Mongoose, and what\'s a common serverless pitfall?', a: `<pre><code>const { MongoClient } = require("mongodb");

// Connect ONCE at application startup — the driver maintains an internal
// connection pool that is reused across all subsequent operations.
const client = new MongoClient(uri, {
  maxPoolSize: 100,      // max connections held open per client (default 100)
  minPoolSize: 5,        // keep at least this many warm, ready connections
  maxIdleTimeMS: 30000,  // close idle connections after this long
  serverSelectionTimeoutMS: 5000
});
await client.connect();

// Reuse "client" (and the db/collection handles derived from it) for
// the lifetime of the process — do NOT call connect() per request.
app.get("/users", async (req, res) =&gt; {
  const users = await client.db("app").collection("users").find().toArray();
  res.json(users);
});</code></pre>
<p>Every operation borrows a connection from the pool, uses it, and returns it — the driver handles this transparently, including reconnecting/retrying against a new primary after a replica set failover. Mongoose wraps the native driver and manages the same pooling automatically once you call <code>mongoose.connect(uri)</code> a single time at startup.</p>
<h4>The serverless connection-pool pitfall</h4>
<p>In a traditional long-running server process, "connect once at startup" is natural. In serverless (AWS Lambda, Vercel functions), each invocation can spin up in a fresh execution context — naively calling <code>MongoClient.connect()</code> (or <code>mongoose.connect()</code>) inside the request handler on every invocation creates a brand-new connection pool per invocation, and under concurrent load this rapidly exhausts MongoDB's max-connections limit (default 500–1000 depending on tier), causing connection errors for everyone.</p>
<pre><code>// Fix: cache the client OUTSIDE the handler, at module scope, so it's reused
// across invocations that share a warm execution context.
let cachedClient = null;
async function getClient() {
  if (cachedClient) return cachedClient;
  cachedClient = new MongoClient(uri, { maxPoolSize: 10 }); // smaller pool per function instance
  await cachedClient.connect();
  return cachedClient;
}

exports.handler = async (event) =&gt; {
  const client = await getClient();
  // ... use client ...
};</code></pre>
<p>Additionally, keep <code>maxPoolSize</code> small per serverless function instance (since many concurrent function instances each hold their own pool, the aggregate connection count across all instances is what matters against MongoDB's limit) — this is one of the most common real-world "why is our database rejecting connections in production" incidents in serverless MongoDB deployments.</p>`, difficulty: 'medium', tags: ['drivers', 'connection-pooling', 'nodejs', 'serverless'] },
      { id: 'mongo-40', q: 'Mongoose schema validation vs MongoDB\'s own $jsonSchema validation — how do they differ, and should you use both?', a: `<pre><code>// Mongoose (application-layer) schema
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, match: /.+@.+\\..+/ },
  age: { type: Number, min: 0, max: 120 },
  role: { type: String, enum: ["user", "admin"], default: "user" }
});
// Validation runs in the Node.js process BEFORE the write is sent to MongoDB.</code></pre>
<pre><code>// MongoDB server-side $jsonSchema validator, attached to the collection itself
db.createCollection("users", {
  validator: {
    \$jsonSchema: {
      bsonType: "object",
      required: ["email", "age"],
      properties: {
        email: { bsonType: "string", pattern: "^.+@.+\\\\..+\$" },
        age: { bsonType: "int", minimum: 0, maximum: 120 },
        role: { enum: ["user", "admin"] }
      }
    }
  },
  validationLevel: "strict",   // or "moderate" to only validate new/modified docs
  validationAction: "error"    // or "warn" to log but still allow the write
})</code></pre>
<table><tr><th></th><th>Mongoose validation</th><th>$jsonSchema validation</th></tr>
<tr><td>Where it runs</td><td>Application process, before the write is sent</td><td>MongoDB server itself, on every write from any client</td></tr>
<tr><td>Coverage</td><td>Only writes that go through this Mongoose model — bypassed by direct driver calls, mongosh, other services, migration scripts</td><td>Enforced universally, regardless of what wrote it</td></tr>
<tr><td>Expressiveness</td><td>Rich — custom validator functions, async validators, cross-field logic, hooks/middleware</td><td>Declarative JSON Schema only — no custom function logic</td></tr>
<tr><td>Error quality</td><td>Detailed, field-level, easily localized for API responses</td><td>Generic "document failed validation" style errors, less friendly to surface directly to end users</td></tr>
<tr><td>Performance</td><td>No extra server-side cost</td><td>Small overhead per write for validation checking</td></tr>
</table>
<p><strong>Should you use both?</strong> Yes, as defense in depth: Mongoose (or any ODM's) validation gives developers fast feedback and rich error messages during normal application use, while <code>\$jsonSchema</code> is the backstop that guarantees data integrity even when something bypasses the application layer entirely — a one-off migration script, a teammate poking around in <code>mongosh</code>, a second service sharing the same database, or a future refactor that accidentally skips the Mongoose model. Relying on ODM validation alone is exactly the kind of gap that produces "how did a document with a null required field get into production" incidents months later.</p>`, difficulty: 'medium', tags: ['mongoose', 'validation', 'jsonSchema'] },
      { id: 'mongo-41', q: 'What are change streams and what are they used for?', a: `<pre><code>const changeStream = db.collection("orders").watch([
  { \$match: { operationType: { \$in: ["insert", "update"] } } }
]);

changeStream.on("change", (change) =&gt; {
  console.log(change.operationType, change.documentKey, change.fullDocument);
  // e.g. { operationType: "insert", documentKey: { _id: ... }, fullDocument: {...} }
});</code></pre>
<p>Change streams let an application subscribe to real-time data changes on a collection, database, or entire deployment, built on top of the same oplog mechanism replication uses internally — but exposed as a clean, resumable, filterable API rather than requiring you to parse the oplog directly (which is an internal implementation detail not meant for application use). Because it's a stream, not a poll, there's no wasted "query every N seconds and diff" overhead, and changes are delivered with low latency as they happen.</p>
<h4>Resumability</h4>
<p>Every change event carries a <code>resumeToken</code>; if your consumer disconnects (crash, deploy, network blip), it can resume the stream from exactly that token rather than missing events or re-processing from the beginning — critical for building reliable event-driven consumers rather than losing events on every restart.</p>
<h4>Use cases</h4>
<ul>
<li><strong>Real-time UI updates:</strong> push new chat messages, live dashboard metrics, or collaborative-editing changes to connected clients (via WebSocket/SSE) the instant they're written, without client-side polling.</li>
<li><strong>Cache invalidation:</strong> when a document changes, immediately invalidate/refresh the corresponding Redis cache entry instead of relying on a TTL alone.</li>
<li><strong>Search index synchronization:</strong> stream changes into Elasticsearch/Atlas Search to keep a search index in sync with MongoDB without dual-writing from application code.</li>
<li><strong>Change Data Capture (CDC) / event-driven microservices:</strong> instead of a service directly writing to Kafka <em>and</em> MongoDB (the classic dual-write consistency problem, where one write can succeed and the other fail), write only to MongoDB and have a change-stream consumer reliably publish the corresponding event to Kafka/another service — turning MongoDB itself into the source of truth for the event log.</li>
</ul>
<p>Change streams require a replica set or sharded cluster (they rely on the oplog, which standalone unreplicated instances don't have) — another good reason production MongoDB is essentially always deployed as at least a replica set.</p>`, difficulty: 'medium', tags: ['change-streams', 'real-time', 'cdc'] },
      { id: 'mongo-42', q: 'What are TTL indexes and what are they used for?', a: `<pre><code>// Documents are automatically deleted once 'createdAt' is more than 3600 seconds old
db.sessions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })

{ _id: ObjectId("..."), userId: "u1", createdAt: ISODate("2026-07-08T10:00:00Z") }
// This document is eligible for automatic deletion at 2026-07-08T11:00:00Z</code></pre>
<p>A TTL (time-to-live) index is a special single-field index on a <code>Date</code>-typed field; a background task on the server (running roughly every 60 seconds — not instantaneous/real-time) scans for and removes documents whose indexed date field is older than <code>expireAfterSeconds</code>, with no application code required to clean them up.</p>
<h4>Common use cases</h4>
<ul>
<li><strong>Session storage:</strong> auto-expire login sessions after their idle timeout, without a separate cron job.</li>
<li><strong>Verification/password-reset tokens:</strong> tokens that must self-destruct after a short window for security.</li>
<li><strong>Temporary caches or rate-limit counters</strong> stored in MongoDB rather than Redis, when you want them to age out automatically.</li>
<li><strong>Short-lived logs/audit trails</strong> where indefinite retention isn't needed or desired (compliance-driven auto-deletion).</li>
</ul>
<h4>Gotchas</h4>
<ul>
<li>The indexed field must be a BSON <code>Date</code> (or an array of dates, in which case the <em>earliest</em> date in the array is used) — a string-formatted date silently will not expire anything.</li>
<li>Deletion isn't precise to the second — the background sweep runs periodically, so documents may live a bit past their exact expiry moment; don't rely on TTL for correctness-critical, exact-timing deletion.</li>
<li>For "expire at an exact future timestamp" (e.g. a scheduled event, not "N seconds after creation"), set <code>expireAfterSeconds: 0</code> and store the actual desired expiry instant directly in the indexed field — the document expires when that stored timestamp is reached, not N seconds after it was inserted.</li>
<li>TTL deletion is a regular delete operation under the hood — it still generates oplog entries and triggers change streams like any delete, which matters if downstream consumers need to react to expirations.</li>
</ul>`, difficulty: 'easy', tags: ['ttl-index', 'sessions'] },
      { id: 'mongo-43', q: 'What are the main backup strategies for MongoDB, and what security features should a production deployment have?', a: `<h4>Backup strategies</h4>
<table><tr><th>Approach</th><th>How it works</th><th>Best for</th></tr>
<tr><td><code>mongodump</code> / <code>mongorestore</code></td><td>Logical export/import of documents as BSON files</td><td>Small-to-medium databases, migrating between environments, selective collection backups — slow and resource-intensive at large scale, and doesn't capture in-progress writes atomically without care</td></tr>
<tr><td>Filesystem/volume snapshots</td><td>Point-in-time block-level snapshot of the underlying disk (e.g. LVM, EBS snapshot), consistent when taken against a WiredTiger checkpoint or with <code>fsyncLock</code> held briefly</td><td>Large production deployments — fast to take and restore regardless of data size</td></tr>
<tr><td>Continuous/point-in-time backups (e.g. MongoDB Atlas)</td><td>Periodic snapshots plus continuous oplog capture, allowing restore to any specific second, not just snapshot boundaries</td><td>Production systems needing precise recovery points (e.g. restore to just before an accidental mass-delete)</td></tr>
</table>
<p>Always test restores, not just backups — an untested backup is a hypothesis, not a guarantee. For a replica set, take backups from a secondary to avoid extra load on the primary.</p>
<h4>Security</h4>
<ul>
<li><strong>Authentication:</strong> SCRAM (username/password, the default mechanism) for most deployments; x.509 certificate authentication for service-to-service auth; LDAP/Kerberos integration available in MongoDB Enterprise for centralized identity. Authentication should always be enabled (<code>--auth</code>) — a MongoDB instance with no auth enabled and exposed to the network has historically been a common source of real-world data breaches.</li>
<li><strong>Role-based access control (RBAC):</strong> built-in roles like <code>read</code>, <code>readWrite</code>, <code>dbAdmin</code>, <code>clusterAdmin</code> scoped per database, plus custom roles defining fine-grained privileges (specific actions on specific collections) — follow least privilege, e.g. an application's service account gets <code>readWrite</code> on only its own database, never <code>root</code>/<code>clusterAdmin</code>.</li>
<li><strong>Network security:</strong> bind to private/internal IPs only, restrict access via VPC/security groups or IP allowlists, and require TLS for all client-server and intra-cluster traffic to prevent eavesdropping/tampering in transit.</li>
<li><strong>Encryption at rest:</strong> the WiredTiger storage engine supports native encrypted storage, or rely on disk-level/volume encryption — protects data if physical disks/backups are stolen or improperly decommissioned.</li>
<li><strong>Client-side field-level encryption (CSFLE) / Queryable Encryption:</strong> specific sensitive fields (SSNs, payment details) are encrypted <em>by the client driver</em> before ever being sent to MongoDB, using keys the server never sees — so even a database administrator, a compromised server, or a leaked backup cannot read those fields in plaintext. This is the strongest option for PII/PCI-type compliance requirements, at the cost of restricted queryability on encrypted fields (though Queryable Encryption expands what can still be queried).</li>
</ul>`, difficulty: 'medium', tags: ['backup', 'security', 'rbac', 'encryption'] },
      { id: 'mongo-44', q: 'What are the most common MongoDB schema/usage anti-patterns you should watch for and be ready to fix in an interview?', a: `<p>Interviewers frequently show a "here's a schema/query, what's wrong with it" scenario — recognizing these patterns instantly is a strong signal of real production experience.</p>
<ul>
<li><strong>Unbounded arrays:</strong> an array field (likes, comments, order history) that grows without any cap, eventually threatening the 16MB document limit and bloating any multikey index built on it. <em>Fix:</em> move the unbounded relationship to its own referenced collection, or apply the bucket pattern.</li>
<li><strong>Massive/"kitchen sink" documents:</strong> embedding everything even remotely related to an entity "just in case it's needed together," producing huge documents where a tiny update (incrementing a view counter) forces a full document rewrite/re-replication. <em>Fix:</em> separate frequently-updated, small fields from rarely-updated, large ones — possibly into different documents/collections entirely.</li>
<li><strong>Not indexing actual query patterns:</strong> relying on the default <code>_id</code> index alone while querying/sorting on other fields in production, resulting in COLLSCANs on hot paths. <em>Fix:</em> profile real queries, add indexes per the ESR rule, verify with <code>explain()</code>.</li>
<li><strong>Using MongoDB like a relational database:</strong> fully normalizing entities into many small collections and stitching them back together with chained <code>\$lookup</code>s on every request — this imports SQL's join cost without SQL's decades-tuned join optimizer, and forfeits MongoDB's core advantage (fetching a whole aggregate in one document read). <em>Fix:</em> redesign around query patterns — embed or extend-reference the fields actually needed together.</li>
<li><strong>Unanchored/leading-wildcard regex searches</strong> (<code>{ name: { \$regex: "sharma" } }</code> without a <code>^</code> anchor) on large collections, which can't use a standard index and degrade toward a full scan — <em>fix:</em> use a text index or a dedicated search engine for substring/full-text search.</li>
<li><strong>Deep skip/limit pagination</strong> on large, frequently-paged collections instead of cursor-based pagination — fine at page 3, a real bottleneck at page 3,000.</li>
<li><strong>Monotonic shard keys with ranged sharding,</strong> causing a permanent single-shard write hotspot (see the sharding hotspot question).</li>
<li><strong>Multi-tenant sprawl without a tenant-scoped indexing/sharding strategy</strong> — every query implicitly scans across all tenants' data because <code>tenantId</code> isn't the leading field in relevant compound indexes (or the shard key), rather than being cheaply scoped to one tenant's slice of data.</li>
</ul>
<p><strong>Interview insight:</strong> when shown an unfamiliar schema, deliberately scan for these in order — array boundedness, document size/update frequency mismatch, index coverage of the shown queries, and join depth — rather than reacting ad hoc; naming the specific anti-pattern by name ("this is the massive-array anti-pattern") reads as far more credible than a vague "this could be slow."</p>`, difficulty: 'hard', tags: ['anti-patterns', 'schema-design', 'best-practices'] }
    ]}
  ]
});
