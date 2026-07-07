window.QB = window.QB || [];
window.QB.push({
  id: 'sql', title: 'SQL', icon: '🗄️', order: 12,
  sections: [
    { title: 'Fundamentals', questions: [
      { id: 'sql-1', q: 'What is a relational database? Explain tables, rows, columns, and keys.', a: `<p>A <strong>relational database</strong> organizes data into <strong>tables</strong> (also called relations) based on the relational model proposed by E.F. Codd in 1970. Each table represents one entity type (e.g. <code>users</code>, <code>orders</code>), and relationships between entities are expressed by referencing keys across tables rather than nesting data.</p>
<ul>
<li><strong>Table:</strong> a two-dimensional structure of rows and columns, e.g. <code>orders(id, user_id, total, created_at)</code>.</li>
<li><strong>Row (tuple/record):</strong> one instance of the entity — one specific order.</li>
<li><strong>Column (attribute/field):</strong> one property of the entity, with a fixed data type and name, shared by every row.</li>
<li><strong>Schema:</strong> the structural definition — table names, columns, types, constraints — as opposed to the data itself.</li>
<li><strong>Key:</strong> one or more columns that uniquely identify a row (primary key) or point to a row in another table (foreign key), which is how relationships are modeled without duplicating data.</li>
</ul>
<p>The defining trait of the relational model is that it lets you query across tables using <strong>joins</strong> based on matching key values, and it enforces integrity rules (a row cannot reference a non-existent parent, a column cannot silently hold the wrong type) at the database layer rather than in application code. A relational database management system (RDBMS — Postgres, MySQL, SQL Server, Oracle) provides a query engine (SQL), a storage engine (how rows are physically laid out on disk/pages), a transaction manager (ACID guarantees), and typically B-tree indexes for fast lookups.</p>
<p>Example: an e-commerce schema might have <code>users</code>, <code>orders</code>, <code>order_items</code>, and <code>products</code> tables. <code>orders.user_id</code> is a foreign key referencing <code>users.id</code>; <code>order_items</code> links <code>orders</code> and <code>products</code> in a many-to-many relationship. You never duplicate a user's name into every order row — you store the reference and join when you need the name, which is the core idea behind normalization (covered later).</p>`, difficulty: 'easy', tags: ['fundamentals', 'relational-model'] },
      { id: 'sql-2', q: 'Primary key vs unique key vs foreign key — what is the difference, and how does each enforce integrity?', a: `<table><tr><th>Key type</th><th>Purpose</th><th>Rules</th></tr>
<tr><td><strong>Primary key (PK)</strong></td><td>Uniquely identifies every row in a table</td><td>Unique + <code>NOT NULL</code> (enforced automatically); exactly one per table (though it can be composite, spanning multiple columns); usually backs the clustered index</td></tr>
<tr><td><strong>Unique key</strong></td><td>Enforces uniqueness on a column that is not the row's identifier</td><td>Unique, but <strong>allows NULL</strong> (and in most databases, multiple NULLs, since NULL is never considered equal to another NULL); a table can have many unique constraints</td></tr>
<tr><td><strong>Foreign key (FK)</strong></td><td>References a primary/unique key in another (or the same) table, enforcing referential integrity</td><td>Every non-null value must exist in the referenced column; the database rejects inserts/updates that would create a dangling reference, and controls what happens on delete/update of the parent (CASCADE/SET NULL/RESTRICT)</td></tr>
</table>
<p>Example schema:</p>
<pre><code>CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,       -- unique key, not the PK
  phone VARCHAR(20) UNIQUE                  -- unique but nullable
);

CREATE TABLE orders (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- foreign key
  total NUMERIC(10,2) NOT NULL
);</code></pre>
<p><strong>Candidate key vs super key, for completeness:</strong> a <em>super key</em> is any column set that uniquely identifies a row (possibly with redundant columns); a <em>candidate key</em> is a minimal super key (no column can be dropped without losing uniqueness); the <em>primary key</em> is the candidate key you choose as the official identifier, and every other candidate key becomes a unique constraint.</p>
<p><strong>Interview nuance:</strong> a PK does not have to be a meaningless auto-increment integer — <code>email</code> could be a candidate key too — but surrogate integer/UUID PKs are preferred in practice because natural keys (email, SSN) can change, be large, or be composite, all of which make foreign keys in child tables heavier and updates more disruptive.</p>`, difficulty: 'easy', tags: ['keys', 'fundamentals', 'constraints'] },
      { id: 'sql-3', q: 'SQL vs NoSQL — what is the core tradeoff, briefly?', a: `<p>The core tradeoff is <strong>schema flexibility and horizontal scalability vs. relational integrity and query flexibility.</strong></p>
<table><tr><th></th><th>SQL (relational)</th><th>NoSQL (document/KV/wide-column/graph)</th></tr>
<tr><td>Schema</td><td>Fixed, enforced at write time</td><td>Flexible/schemaless, enforced (if at all) in application code</td></tr>
<tr><td>Relationships</td><td>First-class via joins and foreign keys</td><td>Usually denormalized/embedded; joins are weak or absent</td></tr>
<tr><td>Transactions</td><td>ACID across multiple rows/tables</td><td>Often limited to a single document/partition; multi-item transactions are newer or absent</td></tr>
<tr><td>Query flexibility</td><td>Ad-hoc queries on any column combination</td><td>Query patterns often must be designed into the data model up front (especially KV/wide-column)</td></tr>
<tr><td>Scaling</td><td>Vertical first, then read replicas, then sharding (hard)</td><td>Horizontal scaling and partitioning built in from day one</td></tr>
<tr><td>Consistency</td><td>Strong by default</td><td>Frequently eventual, tunable per-operation</td></tr>
</table>
<p><strong>Default advice:</strong> reach for a relational database first — it handles the overwhelming majority of applications, including surprisingly large ones, because a single well-indexed Postgres instance with replicas comfortably serves tens of thousands of QPS. Move to NoSQL when you have a specific driver: massive write throughput beyond one node's comfort, genuinely schemaless/heterogeneous documents, or access patterns that are pure key lookups at extreme scale. This is explored in much more depth in the System Design section (SQL vs NoSQL decision framework).</p>`, difficulty: 'easy', tags: ['sql-vs-nosql', 'fundamentals'] },
      { id: 'sql-4', q: 'DDL vs DML vs DCL vs TCL — categorize SQL commands and explain each.', a: `<p>SQL commands are grouped by what they operate on:</p>
<table><tr><th>Category</th><th>Stands for</th><th>Commands</th><th>Purpose</th></tr>
<tr><td><strong>DDL</strong></td><td>Data Definition Language</td><td><code>CREATE</code>, <code>ALTER</code>, <code>DROP</code>, <code>TRUNCATE</code>, <code>RENAME</code></td><td>Defines/modifies schema structure — tables, indexes, constraints. Auto-commits in most databases (implicit transaction boundary).</td></tr>
<tr><td><strong>DML</strong></td><td>Data Manipulation Language</td><td><code>SELECT</code>, <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code></td><td>Reads and writes row data. Participates in transactions — can be rolled back.</td></tr>
<tr><td><strong>DCL</strong></td><td>Data Control Language</td><td><code>GRANT</code>, <code>REVOKE</code></td><td>Manages permissions — which users/roles can do what on which objects.</td></tr>
<tr><td><strong>TCL</strong></td><td>Transaction Control Language</td><td><code>BEGIN</code>/<code>START TRANSACTION</code>, <code>COMMIT</code>, <code>ROLLBACK</code>, <code>SAVEPOINT</code></td><td>Controls transaction boundaries and atomicity of a group of DML statements.</td></tr>
</table>
<p>Example spanning all four:</p>
<pre><code>-- DDL
CREATE TABLE accounts (id SERIAL PRIMARY KEY, balance NUMERIC);

-- DCL
GRANT SELECT, UPDATE ON accounts TO app_role;

-- TCL + DML together
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;</code></pre>
<p><strong>Gotcha worth knowing:</strong> in most RDBMSs (Postgres is a notable exception), DDL statements implicitly commit any open transaction — so you generally cannot roll back a <code>CREATE TABLE</code> inside a transaction on MySQL, but you can on Postgres, which supports transactional DDL. This matters for writing safe migration scripts.</p>`, difficulty: 'easy', tags: ['ddl', 'dml', 'fundamentals'] },
      { id: 'sql-5', q: 'What are the common SQL data types, and how do you choose between similar ones (VARCHAR vs CHAR vs TEXT, INT vs BIGINT, DECIMAL vs FLOAT)?', a: `<h4>String types</h4>
<table><tr><th>Type</th><th>Storage</th><th>Use when</th></tr>
<tr><td><code>CHAR(n)</code></td><td>Fixed-length, space-padded</td><td>Values are truly fixed-width (country codes, fixed hash lengths) — rarely worth it vs VARCHAR</td></tr>
<tr><td><code>VARCHAR(n)</code></td><td>Variable-length up to n, length-prefixed</td><td>Default choice for bounded text (names, emails, slugs) — the limit documents intent and catches bad data early</td></tr>
<tr><td><code>TEXT</code></td><td>Variable-length, effectively unbounded</td><td>Unbounded content (blog posts, descriptions); in Postgres, <code>VARCHAR</code> and <code>TEXT</code> perform identically internally — the length limit is just a constraint</td></tr>
</table>
<h4>Numeric types</h4>
<table><tr><th>Type</th><th>Range/precision</th><th>Use when</th></tr>
<tr><td><code>INT</code> (INTEGER)</td><td>~±2.1 billion (4 bytes)</td><td>Default for counts, IDs on smaller tables</td></tr>
<tr><td><code>BIGINT</code></td><td>~±9.2×10^18 (8 bytes)</td><td>Primary keys on any table that might exceed 2 billion rows — always safer default for PKs since changing later is painful</td></tr>
<tr><td><code>DECIMAL</code>/<code>NUMERIC(p,s)</code></td><td>Exact, arbitrary precision</td><td><strong>Money, quantities — anything requiring exact arithmetic.</strong> Never use floating point for currency.</td></tr>
<tr><td><code>FLOAT</code>/<code>DOUBLE</code></td><td>Approximate, IEEE 754</td><td>Scientific/statistical data where tiny rounding error is acceptable and speed matters (e.g. sensor readings, ML features)</td></tr>
</table>
<p>The classic bug: storing prices as <code>FLOAT</code> — <code>0.1 + 0.2</code> is not exactly <code>0.3</code> in binary floating point, so summing many float prices drifts. <code>NUMERIC(10,2)</code> stores exact decimal digits and never has this problem, at a small performance cost.</p>
<h4>Date/time</h4>
<ul>
<li><code>DATE</code> — calendar date, no time.</li>
<li><code>TIME</code> — time of day, no date.</li>
<li><code>TIMESTAMP</code> — date + time, no timezone awareness (naive) — ambiguous across regions.</li>
<li><code>TIMESTAMPTZ</code> / <code>TIMESTAMP WITH TIME ZONE</code> — stored internally as UTC, displayed converted to the session's timezone. <strong>Default to this for anything user-facing or cross-region</strong> — it avoids an entire category of "server moved timezone" or "DST" bugs.</li>
</ul>
<h4>Other</h4>
<ul>
<li><code>BOOLEAN</code> — true/false/unknown(NULL).</li>
<li><code>JSON</code>/<code>JSONB</code> (Postgres) — semi-structured data; <code>JSONB</code> is binary, indexable, and preferred over text <code>JSON</code> for anything queried.</li>
<li><code>UUID</code> — good for distributed ID generation without coordination, at the cost of larger size (16 bytes) and worse index locality (random insert order) than sequential integers.</li>
<li><code>ENUM</code> — constrained set of string values; convenient but painful to alter later (adding a value is cheap in Postgres, removing is not) — many teams prefer a lookup table plus foreign key instead.</li>
</ul>`, difficulty: 'medium', tags: ['data-types', 'fundamentals'] },
      { id: 'sql-6', q: 'Explain NULL semantics: three-valued logic, and how NULL behaves in comparisons, aggregates, and joins.', a: `<p><code>NULL</code> means "unknown" or "not applicable" — it is not zero, not an empty string, and not equal to itself. SQL uses <strong>three-valued logic</strong>: every boolean expression evaluates to <code>TRUE</code>, <code>FALSE</code>, or <code>UNKNOWN</code>, and <code>WHERE</code>/<code>JOIN ON</code> only keep rows where the result is <code>TRUE</code> — <code>UNKNOWN</code> rows are filtered out just like <code>FALSE</code>.</p>
<h4>Comparisons</h4>
<pre><code>SELECT NULL = NULL;      -- UNKNOWN, not TRUE
SELECT NULL &lt;&gt; NULL;     -- UNKNOWN, not TRUE
SELECT 5 = NULL;         -- UNKNOWN
SELECT NULL IS NULL;     -- TRUE  (the only correct way to test for NULL)
SELECT NOT UNKNOWN;      -- UNKNOWN (negation of unknown is still unknown)</code></pre>
<p>This is why <code>WHERE column = NULL</code> silently returns zero rows instead of erroring — a very common bug. Always use <code>IS NULL</code> / <code>IS NOT NULL</code>.</p>
<h4>Aggregates</h4>
<ul>
<li><code>COUNT(*)</code> counts all rows including NULLs; <code>COUNT(column)</code> counts only non-null values in that column — these can legitimately differ.</li>
<li><code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code> all <strong>ignore</strong> NULLs. <code>AVG</code> divides by the count of non-null values, not the total row count — <code>AVG(score)</code> over <code>(10, NULL, 20)</code> is <code>15</code>, not <code>10</code>.</li>
<li><code>SUM</code> over an all-NULL group returns <code>NULL</code>, not <code>0</code> — wrap with <code>COALESCE(SUM(x), 0)</code> if you need zero.</li>
</ul>
<h4>Joins</h4>
<ul>
<li>Join conditions use <code>=</code>, so a <code>NULL</code> foreign key never matches anything in an <code>INNER JOIN</code> or <code>ON</code> clause — that row is simply excluded (or appears with all-NULL columns from the other side in a <code>LEFT JOIN</code>).</li>
<li>The classic trap: <code>WHERE id NOT IN (SELECT parent_id FROM child)</code> returns <strong>zero rows</strong> if even one <code>parent_id</code> is <code>NULL</code>, because <code>NOT IN</code> desugars to a chain of <code>&lt;&gt; ALL</code> comparisons, and <code>x &lt;&gt; NULL</code> is <code>UNKNOWN</code>, which poisons the whole <code>AND</code> chain to <code>UNKNOWN</code>/not-true. Prefer <code>NOT EXISTS</code>, which is NULL-safe (covered in the anti-join question).</li>
</ul>
<h4>Sorting and grouping</h4>
<ul>
<li><code>ORDER BY</code>: NULLs sort together, either first or last depending on the database (Postgres: last by default for ASC; MySQL: first) — use <code>NULLS FIRST</code>/<code>NULLS LAST</code> explicitly if it matters.</li>
<li><code>GROUP BY</code>: all NULLs are treated as one group (an exception to "NULL never equals NULL," purely for grouping purposes).</li>
</ul>
<p><strong>Interview insight:</strong> the moment you see <code>NOT IN</code> with a subquery in a code review, ask "can that column be NULL?" — it is one of the most common silent-bug patterns in production SQL.</p>`, difficulty: 'medium', tags: ['null', 'fundamentals', 'three-valued-logic'] },
      { id: 'sql-7', q: 'DELETE vs TRUNCATE vs DROP — what is the difference in behavior, performance, and rollback?', a: `<table><tr><th></th><th>DELETE</th><th>TRUNCATE</th><th>DROP</th></tr>
<tr><td>Removes</td><td>Rows matching a <code>WHERE</code> (or all rows if omitted)</td><td>All rows</td><td>The entire table (structure + data + indexes + constraints)</td></tr>
<tr><td>Type</td><td>DML</td><td>DDL (in most databases)</td><td>DDL</td></tr>
<tr><td>WHERE clause</td><td>Yes — selective deletion</td><td>No — all-or-nothing</td><td>N/A</td></tr>
<tr><td>Logging</td><td>Row-by-row, fully logged — can be rolled back</td><td>Deallocates pages directly, minimally logged — much faster on large tables</td><td>Minimally logged</td></tr>
<tr><td>Triggers</td><td>Fires <code>ON DELETE</code> triggers per row</td><td>Does not fire row-level triggers</td><td>N/A</td></tr>
<tr><td>Identity/auto-increment</td><td>Counter is not reset</td><td>Counter is reset to its start value (in most databases)</td><td>N/A — table is gone</td></tr>
<tr><td>Transactional rollback</td><td>Yes, always</td><td>Yes in Postgres/SQL Server; auto-commits in MySQL (cannot roll back)</td><td>Yes in Postgres; auto-commits in MySQL</td></tr>
<tr><td>Speed on large tables</td><td>Slow — proportional to rows deleted, generates WAL/undo per row</td><td>Fast — near-instant regardless of row count</td><td>Fast</td></tr>
</table>
<pre><code>DELETE FROM sessions WHERE expires_at &lt; NOW();  -- selective, logged, slow at scale
TRUNCATE TABLE staging_import;                    -- wipe everything, instant
DROP TABLE old_feature_flags;                     -- table no longer exists</code></pre>
<p><strong>Practical guidance:</strong> use <code>DELETE</code> when you need conditions, triggers, or foreign-key-aware cascading deletes on a live table with concurrent readers. Use <code>TRUNCATE</code> for wiping staging/temp tables between batch jobs — but note it typically requires an exclusive lock and fails if other tables have foreign keys pointing into it (unless <code>CASCADE</code> is specified, which then truncates those too — dangerous). Never run bare <code>DELETE FROM big_table</code> without a <code>WHERE</code> or batching on a hot production table — it can hold a long transaction, bloat the write-ahead log, and block other writers; instead delete in batches (<code>DELETE ... WHERE id IN (SELECT id ... LIMIT 10000)</code>) with pauses between batches.</p>`, difficulty: 'easy', tags: ['delete', 'truncate', 'ddl'] }
    ]},
    { title: 'JOINS', questions: [
      { id: 'sql-8', q: 'Explain INNER JOIN with a worked example.', a: `<p>An <code>INNER JOIN</code> returns only the rows where the join condition matches on <em>both</em> sides — think of it as the intersection of two tables.</p>
<pre><code>-- users
id | name
1  | Alice
2  | Bob
3  | Carol

-- orders
id | user_id | total
10 | 1       | 50
11 | 1       | 30
12 | 2       | 20

SELECT u.name, o.total
FROM users u
INNER JOIN orders o ON u.id = o.user_id;</code></pre>
<p>Result:</p>
<pre><code>name  | total
Alice | 50
Alice | 30
Bob   | 20</code></pre>
<p>Carol has no orders, so she does not appear — that is the defining behavior of <code>INNER JOIN</code>: rows without a match on either side are dropped entirely. Note also that Alice appears twice because she has two matching orders — a join can multiply rows (the "join fan-out" effect), which matters a lot once you add <code>GROUP BY</code>/aggregates on top, since summing across a fan-out double-counts unless you deduplicate first.</p>
<p><code>INNER JOIN</code> and plain <code>JOIN</code> are the same thing — <code>INNER</code> is optional/implicit. The join condition can be any predicate, not just equality (a "theta join," e.g. <code>ON a.start_date &lt;= b.end_date</code>), though equi-joins on indexed keys are overwhelmingly the common case and the only kind that benefits from a simple index lookup plan.</p>`, difficulty: 'easy', tags: ['joins', 'inner-join'] },
      { id: 'sql-9', q: 'Explain LEFT, RIGHT, and FULL OUTER JOIN with the Venn-diagram mental model and a worked example.', a: `<p>Picture two circles, Left table (L) and Right table (R), overlapping where the join key matches.</p>
<ul>
<li><strong>INNER JOIN</strong> = the overlap only.</li>
<li><strong>LEFT (OUTER) JOIN</strong> = all of L, plus the overlap. Non-matching rows from L are kept with <code>NULL</code>s for every R column.</li>
<li><strong>RIGHT (OUTER) JOIN</strong> = all of R, plus the overlap. Mirror image of LEFT — rarely used in practice because you can always rewrite it as a LEFT JOIN by swapping table order, and most style guides do so for consistency.</li>
<li><strong>FULL (OUTER) JOIN</strong> = all of L, all of R, overlap counted once — unmatched rows from either side appear with NULLs on the other side.</li>
</ul>
<pre><code>-- users
id | name
1  | Alice
2  | Bob
3  | Carol

-- orders
id | user_id | total
10 | 1       | 50
12 | 4       | 99   -- orphaned: user_id 4 does not exist

SELECT u.name, o.total
FROM users u
LEFT JOIN orders o ON u.id = o.user_id;</code></pre>
<p>LEFT JOIN result — every user appears, Bob and Carol get NULL totals:</p>
<pre><code>name  | total
Alice | 50
Bob   | NULL
Carol | NULL</code></pre>
<p>FULL OUTER JOIN on the same data additionally includes the orphaned order with a NULL name:</p>
<pre><code>name  | total
Alice | 50
Bob   | NULL
Carol | NULL
NULL  | 99</code></pre>
<p><strong>Practical uses:</strong> LEFT JOIN is the workhorse for "give me all of X, with related Y if it exists" (all users with their most recent order, if any) and is the basis of the anti-join pattern (<code>LEFT JOIN ... WHERE right.id IS NULL</code> finds users with <em>no</em> orders). FULL OUTER JOIN is less common — useful for reconciliation queries (comparing two datasets, e.g. "which records exist in system A but not B, and vice versa, in one query"). MySQL historically lacked FULL OUTER JOIN — emulate it with <code>LEFT JOIN UNION RIGHT JOIN</code>.</p>
<p><strong>Common mistake:</strong> putting a filter on the right-hand table in the <code>WHERE</code> clause instead of the <code>ON</code> clause silently turns your LEFT JOIN back into an INNER JOIN, because <code>WHERE right.status = 'active'</code> evaluates to <code>UNKNOWN</code> (filtered out) for the NULL rows produced by the outer join. If you want to filter the right side while still keeping unmatched left rows, the condition must live in <code>ON</code>: <code>LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'active'</code>.</p>`, difficulty: 'medium', tags: ['joins', 'outer-join', 'left-join'] },
      { id: 'sql-10', q: 'What is a CROSS JOIN and when would you actually use one?', a: `<p>A <code>CROSS JOIN</code> produces the <strong>Cartesian product</strong> of two tables — every row of the left table paired with every row of the right table, with no join condition. N rows × M rows = N×M result rows.</p>
<pre><code>-- sizes
name
S
M
L

-- colors
name
Red
Blue

SELECT s.name AS size, c.name AS color
FROM sizes s
CROSS JOIN colors c;</code></pre>
<p>Result (6 rows = 3×2):</p>
<pre><code>size | color
S    | Red
S    | Blue
M    | Red
M    | Blue
L    | Red
L    | Blue</code></pre>
<h4>Legitimate uses</h4>
<ul>
<li><strong>Generating combinations</strong> — like the product-variant example above (every size × color combination for a catalog).</li>
<li><strong>Cross-joining with a number/date series</strong> to fill gaps — e.g. <code>CROSS JOIN generate_series('2026-01-01', '2026-01-31', '1 day')</code> to produce one row per day even for days with zero sales, then <code>LEFT JOIN</code> actual sales onto it.</li>
<li><strong>Building test/seed data</strong> and report matrices (every store × every product).</li>
</ul>
<h4>The danger</h4>
<p>The far more common appearance of a CROSS JOIN is <strong>accidental</strong> — writing <code>SELECT * FROM a, b</code> (old-style comma join) and forgetting the <code>WHERE a.id = b.a_id</code> condition. This silently produces a Cartesian product that can be catastrophic on real tables — joining two 100k-row tables without a condition yields 10 billion rows and can take down a database. Always use explicit <code>JOIN ... ON</code> syntax so a missing condition is a glaring syntax omission rather than a silent semantic bug.</p>`, difficulty: 'easy', tags: ['joins', 'cross-join'] },
      { id: 'sql-11', q: 'What is a SELF JOIN? Give a practical example (employee-manager).', a: `<p>A <strong>self join</strong> joins a table to itself, treated as two logical copies via aliases. It is used whenever a table has a relationship to its own rows — the classic case is an <code>employees</code> table where each row has a <code>manager_id</code> pointing to another row in the same table.</p>
<pre><code>-- employees
id | name    | manager_id
1  | Alice   | NULL      -- CEO, no manager
2  | Bob     | 1
3  | Carol   | 1
4  | Dave    | 2

SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;</code></pre>
<p>Result:</p>
<pre><code>employee | manager
Alice    | NULL
Bob      | Alice
Carol    | Alice
Dave     | Bob</code></pre>
<p><code>LEFT JOIN</code> (not <code>INNER JOIN</code>) is used deliberately here so Alice — who has no manager — still appears, with <code>NULL</code> in the manager column. An <code>INNER JOIN</code> would silently drop the CEO from the result.</p>
<h4>Other common self-join uses</h4>
<ul>
<li><strong>Finding duplicates:</strong> <code>SELECT a.id FROM emails a JOIN emails b ON a.address = b.address AND a.id &lt;&gt; b.id</code>.</li>
<li><strong>Comparing consecutive rows</strong> (before window functions existed, or for cross-database portability): joining a table to itself on <code>a.rank = b.rank + 1</code> to compute deltas between adjacent rows.</li>
<li><strong>Hierarchies of arbitrary depth</strong> (org chart beyond one level, category trees): a single self join only gets you one level up/down — for arbitrary depth you need a <strong>recursive CTE</strong> (covered later), which is really a self join applied repeatedly.</li>
</ul>
<p><strong>Key technique:</strong> always alias both copies of the table distinctly (<code>e</code> and <code>m</code> above) — referencing an unaliased self-joined table is ambiguous and will not compile.</p>`, difficulty: 'medium', tags: ['joins', 'self-join'] },
      { id: 'sql-12', q: 'What is a NATURAL JOIN and why is it generally considered bad practice?', a: `<p>A <code>NATURAL JOIN</code> automatically joins two tables on <strong>all columns that share the same name</strong> — no explicit <code>ON</code> or <code>USING</code> clause needed.</p>
<pre><code>SELECT *
FROM orders
NATURAL JOIN customers;
-- equivalent to: ... JOIN customers USING (customer_id)
-- IF both tables happen to name the shared column "customer_id"</code></pre>
<h4>Why to avoid it</h4>
<ul>
<li><strong>Silent breakage on schema change:</strong> if someone adds an unrelated column to either table that happens to share a name with a column in the other table (e.g. both tables get a <code>created_at</code> or <code>updated_at</code> column, or a new <code>status</code> column), the <code>NATURAL JOIN</code> silently starts joining on that column too, changing the query's meaning and results with zero syntax error — one of the most dangerous "invisible" bugs in SQL.</li>
<li><strong>Not self-documenting:</strong> the join key is implicit — a reader must go check both table schemas to know what the join actually does. Explicit <code>ON</code> clauses are executable documentation.</li>
<li><strong>No control:</strong> you cannot join on a subset of shared columns, or use different column names on each side.</li>
</ul>
<p><strong>What to use instead:</strong> always be explicit.</p>
<pre><code>-- explicit and safe
SELECT *
FROM orders o
JOIN customers c ON o.customer_id = c.id;</code></pre>
<p>Virtually every SQL style guide (and most senior engineers) ban <code>NATURAL JOIN</code> in production code for exactly this reason — it trades a few keystrokes for a landmine that only detonates after an unrelated schema migration, far from the query that breaks.</p>`, difficulty: 'easy', tags: ['joins', 'natural-join', 'best-practices'] },
      { id: 'sql-13', q: 'USING vs ON — when would you use each?', a: `<p>Both specify the join condition, but they differ in syntax and a subtle output difference.</p>
<pre><code>-- ON: full flexibility, any predicate, explicit column references
SELECT o.id, o.total, c.name
FROM orders o
JOIN customers c ON o.customer_id = c.id;

-- USING: shorthand when both sides use the SAME column name
SELECT o.id, o.total, c.name
FROM orders o
JOIN customers c USING (customer_id);
-- requires orders.customer_id and customers.customer_id to both exist and share the name</code></pre>
<h4>Key differences</h4>
<ul>
<li><strong>Column naming requirement:</strong> <code>USING</code> only works when the join column has the identical name in both tables; <code>ON</code> works regardless (<code>ON o.customer_id = c.id</code> handles differently named columns).</li>
<li><strong>Output column deduplication:</strong> with <code>USING</code>, the shared column appears <em>once</em> in a <code>SELECT *</code> result (coalesced). With <code>ON</code>, both tables' versions of the column appear separately (e.g. both <code>orders.customer_id</code> and <code>customers.customer_id</code>) unless you select columns explicitly — this can cause "ambiguous column" errors or duplicate columns in tools that consume the result set.</li>
<li><strong>Expressiveness:</strong> <code>ON</code> supports arbitrary predicates (range joins, multiple conditions, <code>OR</code>) — <code>USING</code> only supports equality on named columns.</li>
</ul>
<p><strong>Practical guidance:</strong> use <code>ON</code> by default — it is explicit, works in every case, and is what most codebases standardize on. Reach for <code>USING</code> only for quick ad-hoc queries where both columns happen to share a name and you want the deduplicated-column convenience in the output, and never in codebases where consistency matters more than four saved keystrokes.</p>`, difficulty: 'easy', tags: ['joins', 'using', 'on'] },
      { id: 'sql-14', q: 'Write a query joining 3+ tables and explain how to reason about multi-table joins.', a: `<p>Scenario: get each order's customer name, product names, and quantities, for orders placed in the last 30 days.</p>
<pre><code>SELECT
  c.name        AS customer_name,
  o.id          AS order_id,
  o.created_at,
  p.name        AS product_name,
  oi.quantity,
  oi.quantity * p.price AS line_total
FROM orders o
JOIN customers c   ON o.customer_id = c.id
JOIN order_items oi ON oi.order_id = o.id
JOIN products p    ON oi.product_id = p.id
WHERE o.created_at &gt;= NOW() - INTERVAL '30 days'
ORDER BY o.created_at DESC, o.id;</code></pre>
<h4>How to reason about it</h4>
<ol>
<li><strong>Draw the entity graph first:</strong> <code>customers 1—N orders 1—N order_items N—1 products</code>. Each join walks one edge of this graph.</li>
<li><strong>Join order in the FROM clause is for readability, not correctness</strong> — the query optimizer reorders joins based on statistics and available indexes; it does not execute in the order you wrote them (though for very complex queries or older optimizers, order can occasionally hint the planner).</li>
<li><strong>Every join is evaluated pairwise:</strong> conceptually, <code>orders JOIN customers</code> produces an intermediate result, which is then joined to <code>order_items</code>, then to <code>products</code>. Understanding this intermediate-result model helps you predict row multiplication — a single order with 3 line items becomes 3 rows after joining <code>order_items</code>, so any aggregate on <code>orders</code> columns computed after that join must account for the fan-out (e.g. don't naively <code>SUM(o.total)</code> after this join — it will overcount; use <code>SUM(oi.quantity * p.price)</code> instead, or aggregate before joining).</li>
<li><strong>Index every join column:</strong> for this query to be fast, you want indexes on <code>orders.customer_id</code>, <code>order_items.order_id</code>, <code>order_items.product_id</code>, plus <code>orders.created_at</code> for the filter — otherwise each join step degenerates into a sequential scan.</li>
<li><strong>Filter as early as possible:</strong> the optimizer usually pushes <code>WHERE</code> predicates down automatically, but for very large tables, pre-filtering in a CTE (e.g. get recent orders first, then join) can help the planner when statistics are poor.</li>
</ol>
<p>When a query needs 5+ joins and becomes hard to read, break it into named CTEs (<code>WITH recent_orders AS (...), order_totals AS (...) SELECT ...</code>) — same execution semantics, far more maintainable.</p>`, difficulty: 'medium', tags: ['joins', 'multi-table', 'query-writing'] },
      { id: 'sql-15', q: 'JOIN vs subquery vs EXISTS — when is each the right choice, and how do you reason about it with EXPLAIN?', a: `<p>These three approaches often produce the same logical result but the optimizer treats them very differently, and picking wrong can mean the difference between milliseconds and minutes on large tables.</p>
<h4>The three forms, same intent — "customers who have placed at least one order"</h4>
<pre><code>-- 1. JOIN + DISTINCT
SELECT DISTINCT c.*
FROM customers c
JOIN orders o ON o.customer_id = c.id;

-- 2. Subquery with IN
SELECT c.*
FROM customers c
WHERE c.id IN (SELECT customer_id FROM orders);

-- 3. EXISTS
SELECT c.*
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);</code></pre>
<h4>How to think about each</h4>
<ul>
<li><strong>JOIN:</strong> materializes a combined row set. Correct here only with <code>DISTINCT</code>/<code>GROUP BY</code>, because a customer with 5 orders would otherwise appear 5 times — that's wasted work and a correctness trap if you forget the dedup. JOIN is the right tool when you actually need columns from <em>both</em> tables in the output.</li>
<li><strong>IN subquery:</strong> the optimizer typically rewrites this into a semi-join internally on modern databases (Postgres, MySQL 8+) so performance is often fine — but it has the NULL trap on <code>NOT IN</code> (see the anti-join question), and older/simpler optimizers may materialize the subquery naively.</li>
<li><strong>EXISTS:</strong> a <strong>correlated</strong> subquery that short-circuits — the database can stop scanning <code>orders</code> for a given customer the instant it finds one match, rather than counting/collecting all matches. This is usually the most efficient and safest form for "does at least one related row exist" checks, and it is NULL-safe by construction.</li>
</ul>
<h4>Reading EXPLAIN to decide</h4>
<p>Run <code>EXPLAIN ANALYZE</code> on each variant. You are looking for: (1) whether the subquery becomes a <code>Semi Join</code> / <code>Hash Semi Join</code> node (good — it means the optimizer already treats it efficiently) vs materializing the full subquery result first; (2) whether an index is used on the correlation column (<code>orders.customer_id</code>) — without it, <code>EXISTS</code> degrades to a linear scan per outer row; (3) actual row counts vs estimated (a huge mismatch signals stale statistics, which misleads the optimizer's join strategy regardless of which SQL form you chose.</p>
<h4>Rule of thumb</h4>
<table><tr><th>Need</th><th>Prefer</th></tr>
<tr><td>Columns from both tables</td><td>JOIN</td></tr>
<tr><td>Existence check only (no columns needed from the related table)</td><td>EXISTS / NOT EXISTS</td></tr>
<tr><td>Membership against a small, static, non-nullable list</td><td>IN</td></tr>
<tr><td>Membership against a subquery that could return NULLs</td><td>EXISTS/NOT EXISTS over IN/NOT IN</td></tr>
</table>
<p><strong>Interview insight:</strong> the strongest answer is not "always use X" — it's demonstrating you'd verify with <code>EXPLAIN ANALYZE</code> on the actual data distribution, because modern optimizers (Postgres, MySQL 8+) often produce identical plans for JOIN/IN/EXISTS on simple existence checks, and the "EXISTS is always faster" folklore is outdated for those engines — though it remains true, and important, whenever NULLs are in play.</p>`, difficulty: 'hard', tags: ['joins', 'subquery', 'exists', 'query-optimization'] },
      { id: 'sql-16', q: 'Explain the anti-join pattern: LEFT JOIN + IS NULL vs NOT IN vs NOT EXISTS. What is the NULL trap with NOT IN?', a: `<p>An <strong>anti-join</strong> finds rows in table A that have <em>no</em> matching row in table B — e.g. "customers who have never placed an order." There are three common ways to write it, and one of them has a dangerous NULL trap.</p>
<pre><code>-- 1. LEFT JOIN + IS NULL
SELECT c.*
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.customer_id IS NULL;

-- 2. NOT IN (subquery)
SELECT c.*
FROM customers c
WHERE c.id NOT IN (SELECT customer_id FROM orders);

-- 3. NOT EXISTS (correlated subquery)
SELECT c.*
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);</code></pre>
<h4>The NULL trap</h4>
<p>If even a single row in <code>orders.customer_id</code> is <code>NULL</code> (e.g. a guest-checkout order with no linked customer), <strong>option 2 silently returns zero rows</strong> — for every customer, no matter how correct their data is. Why: <code>NOT IN (1, 2, NULL)</code> desugars to <code>x &lt;&gt; 1 AND x &lt;&gt; 2 AND x &lt;&gt; NULL</code>. The last comparison is always <code>UNKNOWN</code>, and <code>TRUE AND UNKNOWN = UNKNOWN</code>, so the whole <code>WHERE</code> clause evaluates to <code>UNKNOWN</code> for every row, and <code>UNKNOWN</code> rows are excluded — the entire result set silently vanishes. This is one of the most common and dangerous bugs in production SQL because it produces no error, just a plausible-looking empty (or wrong) result.</p>
<h4>Why options 1 and 3 are safe</h4>
<ul>
<li><strong>LEFT JOIN + IS NULL:</strong> the join condition <code>o.customer_id = c.id</code> simply never matches NULL rows in <code>orders</code> to anything (NULL never equals a real ID) — those NULL rows just don't produce a match, they don't poison the overall filter logic.</li>
<li><strong>NOT EXISTS:</strong> evaluates the correlated condition per outer row independently; a NULL inside the subquery for an unrelated customer never affects other customers' evaluations.</li>
</ul>
<h4>Which to prefer</h4>
<p>Both <code>LEFT JOIN + IS NULL</code> and <code>NOT EXISTS</code> are safe and typically compile to similar anti-join plans on modern optimizers. <code>NOT EXISTS</code> is generally considered the clearest expression of intent ("prove no such row exists") and is the safest default. <code>NOT IN</code> should be avoided entirely for subqueries unless you can guarantee (e.g. via a <code>NOT NULL</code> constraint) that the subquery column can never be NULL — and even then, defensive engineers just add <code>WHERE customer_id IS NOT NULL</code> inside the subquery, or ban <code>NOT IN</code> with subqueries as a lint rule.</p>
<p><strong>Interview insight:</strong> if you're asked to find "records with no match," lead with <code>NOT EXISTS</code> and proactively mention the <code>NOT IN</code>/NULL trap unprompted — it's one of the highest-signal details you can volunteer in a SQL interview.</p>`, difficulty: 'hard', tags: ['joins', 'anti-join', 'null', 'not-in'] },
      { id: 'sql-17', q: 'What is a semi-join pattern, and how does it differ from a regular join?', a: `<p>A <strong>semi-join</strong> returns rows from table A where a match exists in table B — but, unlike a regular <code>INNER JOIN</code>, it returns each qualifying row from A <strong>at most once</strong>, and never includes any columns from B. Conceptually it answers "which rows in A have at least one counterpart in B," not "give me A joined with B."</p>
<pre><code>-- semi-join via EXISTS (most idiomatic)
SELECT c.*
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.total &gt; 100);

-- semi-join via IN
SELECT c.*
FROM customers c
WHERE c.id IN (SELECT customer_id FROM orders WHERE total &gt; 100);</code></pre>
<p>Compare to the equivalent written as a regular join, which requires an explicit <code>DISTINCT</code> to avoid duplicates from customers with multiple qualifying orders:</p>
<pre><code>-- same result, but must deduplicate manually, and is less efficient
SELECT DISTINCT c.*
FROM customers c
JOIN orders o ON o.customer_id = c.id AND o.total &gt; 100;</code></pre>
<h4>Why it matters</h4>
<ul>
<li><strong>Correctness:</strong> you avoid the row-multiplication trap of a regular join — no risk of accidentally double-counting a customer in a later aggregate because they had multiple matching orders.</li>
<li><strong>Performance:</strong> the database can implement a semi-join efficiently — for each row in A, it needs to know only "does at least one match exist," so it can stop scanning B as soon as one match is found (short-circuit), rather than enumerating every matching pair like a full join would. Query planners (Postgres, MySQL 8+, SQL Server) have a dedicated <code>Semi Join</code> execution plan node that both <code>EXISTS</code> and <code>IN</code> commonly compile down to — it is a first-class join strategy, not just sugar.</li>
</ul>
<p><strong>Semi-join vs anti-join:</strong> they are complements — semi-join is "at least one match exists" (<code>EXISTS</code>/<code>IN</code>), anti-join is "no match exists" (<code>NOT EXISTS</code>/<code>NOT IN</code>/<code>LEFT JOIN ... IS NULL</code>). Recognizing when you actually need a semi/anti-join instead of a regular join (i.e. you don't need any columns from the "other" table, only a yes/no existence signal) is a strong signal of SQL fluency — it produces simpler, more correct, and often faster queries than the equivalent join+DISTINCT.</p>`, difficulty: 'medium', tags: ['joins', 'semi-join', 'exists'] }
    ]},
    { title: 'Normalization & Schema Design', questions: [
      { id: 'sql-18', q: 'What is First Normal Form (1NF)? Show a before/after example.', a: `<p><strong>1NF</strong> requires that every column holds a single atomic value (no repeating groups or arrays packed into one field), and every row is uniquely identifiable.</p>
<h4>Before (violates 1NF)</h4>
<pre><code>orders
id | customer   | products
1  | Alice      | "Widget, Gadget, Gizmo"   -- multiple values crammed into one column</code></pre>
<p>Problems: you cannot query "which orders contain Gadget" without string parsing; you cannot enforce that a product name is valid; counting products per order requires splitting a string.</p>
<h4>After (1NF)</h4>
<pre><code>orders
id | customer
1  | Alice

order_items
order_id | product
1        | Widget
1        | Gadget
1        | Gizmo</code></pre>
<p>Now each cell holds one atomic value, and a separate row exists per product-in-order. You can now filter, join, and aggregate on <code>product</code> directly:</p>
<pre><code>SELECT DISTINCT order_id FROM order_items WHERE product = 'Gadget';</code></pre>
<p><strong>Nuance:</strong> "atomic" is somewhat relative to what your queries need — Postgres's <code>JSONB</code> or array types can hold structured data in a single column and are sometimes a deliberate, pragmatic 1NF exception when the structure is truly opaque to SQL queries (e.g. a UI layout config blob) and you never need to query inside it relationally. The moment you need to filter/join/aggregate on an inner field regularly, that field belongs in its own column or row.</p>`, difficulty: 'easy', tags: ['normalization', '1nf'] },
      { id: 'sql-19', q: 'What is Second Normal Form (2NF)? Show a before/after example.', a: `<p><strong>2NF</strong> = 1NF, plus: every non-key column must depend on the <em>entire</em> primary key, not just part of it. This only matters for tables with a <strong>composite primary key</strong> — if your PK is a single column, 1NF tables are automatically in 2NF.</p>
<h4>Before (1NF but not 2NF)</h4>
<pre><code>order_items (PK: order_id, product_id)
order_id | product_id | quantity | product_name | product_price
1        | 101        | 2        | Widget       | 9.99
1        | 102        | 1        | Gadget       | 19.99
2        | 101        | 3        | Widget       | 9.99</code></pre>
<p><code>quantity</code> depends on the full key (<code>order_id</code> + <code>product_id</code>) — correct. But <code>product_name</code> and <code>product_price</code> depend <em>only</em> on <code>product_id</code>, a partial key — this is a <strong>partial dependency</strong>, and it violates 2NF. The symptom: Widget's price is duplicated in every order row that contains it, and updating the price means updating N rows.</p>
<h4>After (2NF)</h4>
<pre><code>products
product_id | product_name | product_price
101        | Widget       | 9.99
102        | Gadget       | 19.99

order_items (PK: order_id, product_id)
order_id | product_id | quantity
1        | 101        | 2
1        | 102        | 1
2        | 101        | 3</code></pre>
<p>Now <code>product_name</code>/<code>product_price</code> live in one place, keyed by <code>product_id</code> alone, matching their actual dependency. Updating Widget's price is a single-row <code>UPDATE</code>.</p>`, difficulty: 'medium', tags: ['normalization', '2nf'] },
      { id: 'sql-20', q: 'What is Third Normal Form (3NF)? Show a before/after example.', a: `<p><strong>3NF</strong> = 2NF, plus: no <strong>transitive dependencies</strong> — non-key columns must depend on the primary key directly, not on another non-key column.</p>
<h4>Before (2NF but not 3NF)</h4>
<pre><code>employees (PK: id)
id | name  | department_id | department_name | department_floor
1  | Alice | 10             | Engineering     | 3
2  | Bob   | 10             | Engineering     | 3
3  | Carol | 20             | Sales           | 1</code></pre>
<p><code>department_name</code> and <code>department_floor</code> depend on <code>department_id</code>, which is itself a non-key column — not directly on <code>id</code>. This is a transitive dependency: <code>id → department_id → department_name</code>. Symptoms: renaming "Engineering" requires updating every employee row in that department (update anomaly); if the last employee in a new department is deleted before anyone else joins, the department's name/floor information is lost entirely (delete anomaly); you cannot record a department's floor before it has any employees (insert anomaly).</p>
<h4>After (3NF)</h4>
<pre><code>departments
id | name        | floor
10 | Engineering | 3
20 | Sales       | 1

employees
id | name  | department_id
1  | Alice | 10
2  | Bob   | 10
3  | Carol | 20</code></pre>
<p>Now department data lives once, and <code>employees.department_id</code> is a foreign key. Renaming a department is a one-row update; a department can exist with zero employees; deleting the last employee in a department no longer erases the department's own data.</p>
<p><strong>Rule of thumb</strong> commonly quoted for 1NF–3NF together: "every non-key column must depend on the key, the whole key, and nothing but the key, so help me Codd."</p>`, difficulty: 'medium', tags: ['normalization', '3nf'] },
      { id: 'sql-21', q: 'What is Boyce-Codd Normal Form (BCNF)? How does it differ from 3NF, and when does the difference actually matter?', a: `<p><strong>BCNF</strong> is a stricter version of 3NF: for every non-trivial functional dependency <code>X → Y</code> in the table, <code>X</code> must be a <strong>superkey</strong> (a candidate key or a superset of one). 3NF has a small loophole BCNF closes: 3NF allows a dependency <code>X → Y</code> where <code>X</code> is not a superkey, <em>as long as</em> every attribute in <code>Y</code> is part of some candidate key. BCNF disallows that exception.</p>
<p>This distinction only bites in a specific, somewhat rare shape: a table with <strong>multiple overlapping composite candidate keys</strong>.</p>
<h4>Before (3NF but not BCNF)</h4>
<pre><code>-- A student can have multiple tutors, but each tutor teaches only one subject,
-- and for a given subject a student has exactly one tutor.
enrollments
student_id | subject | tutor
1          | Math    | Mr. Lee
1          | Physics | Dr. Kim
2          | Math    | Mr. Lee</code></pre>
<p>Candidate keys here are <code>(student_id, subject)</code> and <code>(student_id, tutor)</code> — either uniquely determines a row given the stated business rule. But there is also the dependency <code>tutor → subject</code> (each tutor teaches one fixed subject), and <code>tutor</code> alone is <em>not</em> a superkey. This passes 3NF (because <code>subject</code> is part of a candidate key), but it violates BCNF (because the determinant <code>tutor</code> is not a superkey). Symptom: if Mr. Lee switches from teaching Math to teaching Chemistry, you must update every row containing "Mr. Lee, Math" — an update anomaly that 3NF failed to catch.</p>
<h4>After (BCNF)</h4>
<pre><code>tutor_subjects
tutor    | subject
Mr. Lee  | Math
Dr. Kim  | Physics

enrollments
student_id | tutor
1          | Mr. Lee
1          | Dr. Kim
2          | Mr. Lee</code></pre>
<p>Now <code>tutor → subject</code> lives in exactly one place, keyed correctly.</p>
<h4>Practical take</h4>
<p>Cases requiring BCNF beyond 3NF are uncommon in typical application schemas (they need multiple overlapping composite candidate keys), which is why most engineering teams normalize to 3NF and stop, treating BCNF as an academic refinement to recognize rather than something to chase by default. It is, however, a favorite theoretical question because it tests whether you actually understand functional dependencies and superkeys rather than reciting "each level fixes an anomaly" by rote.</p>`, difficulty: 'hard', tags: ['normalization', 'bcnf'] },
      { id: 'sql-22', q: 'Why normalize at all? Walk through a concrete update, insert, and delete anomaly.', a: `<p>Normalization exists to eliminate redundant data, and redundancy is the root cause of three classic anomalies. Consider this unnormalized table mixing order, customer, and product data:</p>
<pre><code>orders_flat
order_id | customer_name | customer_email      | product   | price | quantity
1        | Alice Smith   | alice@example.com   | Widget    | 9.99  | 2
2        | Alice Smith   | alice@example.com   | Gadget    | 19.99 | 1
3        | Bob Jones     | bob@example.com     | Widget    | 9.99  | 5</code></pre>
<h4>Update anomaly</h4>
<p>Alice changes her email. You must find and update <em>every</em> row where <code>customer_name = 'Alice Smith'</code> (here, 2 rows). Miss one — a common failure mode with app-code-driven "update everywhere" logic, or a batch job that only updates a page of results — and the data becomes inconsistent: order 1 shows the new email, order 2 shows the old one, and now "what is Alice's email" has two different answers depending which row you read.</p>
<h4>Insert anomaly</h4>
<p>You cannot record that a new product "Gizmo" costs $14.99 until someone actually orders it, because a product only exists in this table as an attribute of an order row — there's no way to insert product data independent of an order.</p>
<h4>Delete anomaly</h4>
<p>If order 3 (Bob's only order) is deleted, all record of Bob Jones — his name, his email — vanishes from the database entirely, even though "delete this specific order" was the only intended action. You've lost customer data as an unintended side effect of an unrelated delete.</p>
<h4>The fix: decompose into normalized tables</h4>
<pre><code>customers(id, name, email)
products(id, name, price)
orders(id, customer_id)
order_items(order_id, product_id, quantity)</code></pre>
<p>Now: updating Alice's email touches exactly one row in <code>customers</code>; a product can exist with zero orders; deleting an order never touches customer or product data. This is the entire practical justification for normalization — it isn't academic purity, it's making each fact true in exactly one place so that inconsistency becomes structurally impossible rather than a discipline problem.</p>`, difficulty: 'medium', tags: ['normalization', 'anomalies'] },
      { id: 'sql-23', q: 'When and why would you denormalize a schema? What are the tradeoffs for read-heavy systems?', a: `<p><strong>Denormalization</strong> deliberately introduces redundancy — duplicating data or pre-computing joins/aggregates — to trade write complexity and storage for read speed. It is a conscious, targeted decision made <em>after</em> starting from a normalized design, not a substitute for understanding normalization.</p>
<h4>When it makes sense</h4>
<ul>
<li><strong>Read-to-write ratio is heavily skewed toward reads</strong> (e.g. 1000:1) and the join cost is measured and real — a product listing page that joins 5 tables on every request at high QPS is a good candidate.</li>
<li><strong>Reporting/analytics workloads</strong> where you can accept slightly stale data via a materialized view or a nightly ETL into a denormalized reporting table (star schema), keeping the OLTP source normalized.</li>
<li><strong>Hot, unchanging derived values</strong> — e.g. storing <code>order_count</code> directly on a <code>customers</code> row, updated via trigger or application code on each new order, instead of running <code>COUNT(*)</code> over <code>orders</code> on every profile page view.</li>
<li><strong>Sharded/NoSQL systems</strong> where cross-shard joins are expensive or impossible — embedding related data (e.g. a product's category name directly in the product document) is often the default, not the exception.</li>
</ul>
<h4>Tradeoffs</h4>
<table><tr><th>Benefit</th><th>Cost</th></tr>
<tr><td>Fewer joins → lower read latency, especially under load</td><td>Every write must update all redundant copies, or a background job must reconcile them — reintroduces the exact anomaly risk normalization removed</td></tr>
<tr><td>Simpler read queries, easier to reason about for consumers</td><td>More storage</td></tr>
<tr><td>Can shape data exactly to a specific access pattern (common in NoSQL)</td><td>Locks the schema to that access pattern — a new query need may require yet another denormalized copy</td></tr>
</table>
<h4>Practical middle ground</h4>
<ul>
<li><strong>Materialized views</strong> — the database (not your application) keeps a denormalized copy in sync, on a refresh schedule or triggers, so you don't hand-roll consistency logic.</li>
<li><strong>Caching layer (Redis) in front of a normalized DB</strong> — often better than denormalizing the source of truth, because cache invalidation is a well-understood, bounded problem, whereas denormalized tables tend to silently drift over years of ad-hoc code changes.</li>
<li><strong>CQRS</strong> — maintain a normalized write model and a separate denormalized read model, updated asynchronously (via events/CDC); read-heavy systems like feeds and dashboards often land here.</li>
</ul>
<p><strong>Rule of thumb for interviews:</strong> normalize first, measure, then denormalize the specific hot path with the specific redundant field or table you can name — never denormalize speculatively "for performance" without a measured bottleneck, because the ongoing consistency tax is paid forever, on every write, whether or not the read savings were ever needed.</p>`, difficulty: 'medium', tags: ['denormalization', 'schema-design', 'performance'] },
      { id: 'sql-24', q: 'What is a functional dependency, and how do composite keys relate to normalization?', a: `<p>A <strong>functional dependency</strong> <code>X → Y</code> means: for any two rows with the same value of <code>X</code>, they must also have the same value of <code>Y</code> — knowing <code>X</code> fully determines <code>Y</code>. This is the formal foundation all normal forms are defined against.</p>
<pre><code>-- employee_id → department_id, name, salary   (each employee has exactly one of each)
-- department_id → department_name              (each department has exactly one name)
-- but department_id does NOT → employee_id     (many employees per department)</code></pre>
<p>Normalization is really just the process of ensuring every functional dependency in a table has its determinant (<code>X</code>) as a key (candidate key for 3NF's exceptions, superkey for BCNF) — every other shape of dependency is a smell that data belongs in a different table.</p>
<h4>Composite keys</h4>
<p>A <strong>composite key</strong> is a primary key made of two or more columns, used when no single column uniquely identifies a row — most commonly for pure association/junction tables in many-to-many relationships:</p>
<pre><code>CREATE TABLE enrollments (
  student_id INT NOT NULL REFERENCES students(id),
  course_id  INT NOT NULL REFERENCES courses(id),
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, course_id)   -- composite key: a student can enroll in a course only once
);</code></pre>
<p>Composite keys are exactly where <strong>2NF</strong> becomes relevant — any non-key column in a composite-keyed table must depend on the <em>combination</em>, not just one part of it (see the 2NF question's <code>order_items</code> example, where <code>product_name</code> depending only on <code>product_id</code>, half the key, was the violation).</p>
<h4>Practical guidance</h4>
<ul>
<li>Junction/association tables for many-to-many relationships are the canonical, idiomatic use of composite primary keys.</li>
<li>Many teams still add a surrogate auto-increment/UUID <code>id</code> even to junction tables, keeping <code>UNIQUE (student_id, course_id)</code> as a constraint instead of the PK — this simplifies foreign keys from a third table that needs to reference a specific enrollment (e.g. a <code>grades</code> table), since referencing a two-column composite FK is clunkier than a single-column one.</li>
<li>Identify functional dependencies by asking, for every non-key column, "if I know the key, is this value forced to be one specific thing, and is there any smaller piece of the key that already forces it?" — that question mechanically walks you through 2NF and 3NF without memorizing definitions.</li>
</ul>`, difficulty: 'medium', tags: ['normalization', 'functional-dependency', 'composite-key'] },
      { id: 'sql-25', q: 'Design a normalized schema for a blog platform (authors, posts, comments, tags) from scratch. Walk through your reasoning.', a: `<p>Requirements: authors write posts; posts have many comments (from registered users or guests); posts can have many tags, and a tag can apply to many posts (many-to-many); comments can reply to other comments (threaded).</p>
<h4>Step 1 — identify entities</h4>
<p>Author, Post, Comment, Tag, User (commenter, if registered) — and a join entity for the Post-Tag many-to-many relationship.</p>
<h4>Step 2 — schema</h4>
<pre><code>CREATE TABLE authors (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  bio TEXT
);

CREATE TABLE posts (
  id BIGSERIAL PRIMARY KEY,
  author_id BIGINT NOT NULL REFERENCES authors(id) ON DELETE RESTRICT,
  title VARCHAR(300) NOT NULL,
  slug VARCHAR(300) NOT NULL UNIQUE,
  body TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_posts_author ON posts(author_id);
CREATE INDEX idx_posts_published ON posts(published_at) WHERE status = 'published';

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  display_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE
);

CREATE TABLE comments (
  id BIGSERIAL PRIMARY KEY,
  post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,   -- NULL = guest / deleted account
  guest_name VARCHAR(255),                                   -- used only if user_id IS NULL
  parent_comment_id BIGINT REFERENCES comments(id) ON DELETE CASCADE,  -- self-referencing, for threading
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_comments_parent ON comments(parent_comment_id);

CREATE TABLE tags (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE post_tags (              -- junction table for many-to-many
  post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id  BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
CREATE INDEX idx_post_tags_tag ON post_tags(tag_id);  -- support "posts for this tag" queries</code></pre>
<h4>Key design decisions and why</h4>
<ul>
<li><strong>Post-Tag as a junction table</strong> is the textbook resolution of many-to-many — neither table can hold a foreign key to the other directly.</li>
<li><strong><code>ON DELETE</code> choices are deliberate</strong>: deleting an author is <code>RESTRICT</code>ed (you must reassign or archive their posts first — losing an author's content silently would be a business-logic disaster); deleting a post <code>CASCADE</code>s to its comments and tag links (comments/tags have no independent meaning without the post); deleting a user <code>SET NULL</code>s their comments' <code>user_id</code> rather than deleting the comments (preserves the comment thread and other people's replies, a common product requirement — "this account has been deleted" placeholders).</li>
<li><strong>Self-referencing <code>parent_comment_id</code></strong> models threaded replies via a self join / recursive CTE, avoiding a separate table per nesting level.</li>
<li><strong><code>slug</code> is unique and indexed separately from <code>id</code></strong> because the public URL looks up by slug, not numeric ID.</li>
<li><strong>Guest comments</strong> are handled with a nullable <code>user_id</code> plus a <code>guest_name</code> column rather than forcing every commenter to have a <code>users</code> row — avoids inventing fake user accounts for anonymous input.</li>
<li><strong>Partial index</strong> on <code>published_at WHERE status = 'published'</code> keeps the index small and fast for the extremely common "list published posts" query, ignoring drafts entirely.</li>
</ul>
<p>This schema is in 3NF: no repeating groups, every column depends on its table's full key, and there are no transitive dependencies (e.g. author name/email live only in <code>authors</code>, never copied onto <code>posts</code>). If the blog later needs a "most-viewed posts" widget under heavy read load, that is the point to consider a denormalized <code>posts.comment_count</code> counter column updated by trigger — not to restructure the base schema.</p>`, difficulty: 'hard', tags: ['schema-design', 'normalization', 'many-to-many'] }
    ]},
    { title: 'Querying & Aggregation', questions: [
      { id: 'sql-26', q: 'Explain GROUP BY mechanics — what actually happens step by step?', a: `<p><code>GROUP BY</code> collapses multiple rows sharing the same value(s) in specified column(s) into one output row per group, and every column in <code>SELECT</code> must then be either part of the grouping key or wrapped in an aggregate function.</p>
<pre><code>-- orders
id | customer_id | total
1  | 100          | 50
2  | 100          | 30
3  | 200          | 20

SELECT customer_id, COUNT(*) AS order_count, SUM(total) AS total_spent
FROM orders
GROUP BY customer_id;</code></pre>
<p>Result:</p>
<pre><code>customer_id | order_count | total_spent
100         | 2           | 80
200         | 1           | 20</code></pre>
<h4>Logical order of operations (why this matters for writing correct queries)</h4>
<ol>
<li><code>FROM</code> / <code>JOIN</code> — build the working row set.</li>
<li><code>WHERE</code> — filter individual rows <em>before</em> grouping (cannot reference aggregates here — they don't exist yet).</li>
<li><code>GROUP BY</code> — partition remaining rows into buckets by the grouping columns.</li>
<li><code>HAVING</code> — filter entire groups, evaluated after aggregation (can reference aggregates).</li>
<li><code>SELECT</code> — compute final expressions/aggregates per group.</li>
<li><code>ORDER BY</code> / <code>LIMIT</code> — sort and cap the grouped result.</li>
</ol>
<p>This is why <code>SELECT customer_id, total FROM orders GROUP BY customer_id</code> is a compile error in strict databases (Postgres) — <code>total</code> is neither in the <code>GROUP BY</code> list nor wrapped in an aggregate, so for a group with 2 rows the engine has no defined single value to return for <code>total</code>. (MySQL historically allowed this in non-strict mode, silently picking an arbitrary row's value — a well-known footgun.)</p>
<h4>Grouping by multiple columns and expressions</h4>
<pre><code>SELECT customer_id, DATE_TRUNC('month', created_at) AS month, SUM(total)
FROM orders
GROUP BY customer_id, DATE_TRUNC('month', created_at);</code></pre>
<p>Each unique combination of <code>(customer_id, month)</code> becomes its own group/row — grouping by more columns produces more, smaller groups.</p>`, difficulty: 'easy', tags: ['group-by', 'aggregation'] },
      { id: 'sql-27', q: 'HAVING vs WHERE — what is the difference and why can you not put an aggregate condition in WHERE?', a: `<p>Both filter rows, but at different stages of query execution (see the logical order in the GROUP BY question):</p>
<table><tr><th></th><th>WHERE</th><th>HAVING</th></tr>
<tr><td>Applies to</td><td>Individual rows, before grouping</td><td>Groups, after aggregation</td></tr>
<tr><td>Can reference aggregates?</td><td>No — <code>COUNT()</code>/<code>SUM()</code> etc. don't exist yet at this stage</td><td>Yes — that's its entire purpose</td></tr>
<tr><td>Can reference raw columns?</td><td>Yes</td><td>Yes, but only ones in <code>GROUP BY</code> (or wrapped in an aggregate) — same rule as <code>SELECT</code></td></tr>
<tr><td>Performance</td><td>Reduces rows early — cheaper, can use indexes</td><td>Runs after grouping — cannot use a simple index seek on the aggregate result</td></tr>
</table>
<pre><code>-- WHERE: filter which orders count, BEFORE grouping
-- HAVING: filter which customers show up, AFTER summing
SELECT customer_id, SUM(total) AS total_spent
FROM orders
WHERE status = 'completed'          -- exclude cancelled/pending orders row-by-row first
GROUP BY customer_id
HAVING SUM(total) &gt; 1000;          -- keep only customers whose completed total exceeds 1000</code></pre>
<p>Attempting <code>WHERE SUM(total) &gt; 1000</code> fails because at the point <code>WHERE</code> runs, rows have not been grouped yet — there is no per-group sum to compare against, only individual row values.</p>
<h4>Performance guidance</h4>
<p>Always push as much filtering into <code>WHERE</code> as possible — it shrinks the row set before the (more expensive) grouping/aggregation step and can use indexes on the filtered columns. Only put conditions in <code>HAVING</code> when the condition genuinely depends on an aggregate result (a sum, count, average) that doesn't exist until after grouping. A common mistake is putting a plain-column filter in <code>HAVING</code> out of habit (<code>HAVING customer_id = 100</code>) — that works but is strictly worse than moving it to <code>WHERE</code>, since it forces the engine to group data that could have been discarded first.</p>`, difficulty: 'easy', tags: ['having', 'where', 'aggregation'] },
      { id: 'sql-28', q: 'Explain the aggregate functions (COUNT, SUM, AVG, MIN, MAX) and their NULL handling in detail.', a: `<p>All standard aggregates operate over a set of rows (the whole table, or one <code>GROUP BY</code> bucket) and collapse them to a single value — with NULL handling that trips people up constantly.</p>
<table><tr><th>Function</th><th>Behavior</th><th>NULL handling</th></tr>
<tr><td><code>COUNT(*)</code></td><td>Counts rows</td><td>Counts every row, including ones where all columns are NULL</td></tr>
<tr><td><code>COUNT(column)</code></td><td>Counts non-null values in that column</td><td>Skips NULLs — can differ from <code>COUNT(*)</code></td></tr>
<tr><td><code>COUNT(DISTINCT column)</code></td><td>Counts distinct non-null values</td><td>Skips NULLs, and duplicates collapse to one</td></tr>
<tr><td><code>SUM(column)</code></td><td>Adds non-null values</td><td>Ignores NULLs; returns NULL (not 0) if every value is NULL or the group is empty</td></tr>
<tr><td><code>AVG(column)</code></td><td>Mean of non-null values</td><td>Divides by the count of <em>non-null</em> values, not total row count</td></tr>
<tr><td><code>MIN</code> / <code>MAX</code></td><td>Smallest/largest non-null value</td><td>Ignores NULLs; returns NULL if all values are NULL</td></tr>
</table>
<pre><code>-- scores: (10), (NULL), (20)
SELECT COUNT(*)         AS all_rows,     -- 3
       COUNT(score)     AS non_null,     -- 2
       SUM(score)        AS total,       -- 30
       AVG(score)        AS average,     -- 15  (30 / 2, NOT 30 / 3 = 10)
       COALESCE(SUM(score), 0) AS safe_total
FROM scores;</code></pre>
<p>The <code>AVG</code> behavior is the most common source of subtle bugs — a report computing "average order value" that silently ignores rows with a NULL total will report a higher average than reality, because those rows don't dilute the denominator. If NULL should count as zero for your business logic, wrap the column: <code>AVG(COALESCE(score, 0))</code> — but be deliberate, since that changes the actual math (NULL-as-unknown vs NULL-as-zero are different semantic claims).</p>
<h4>Aggregates on empty sets</h4>
<pre><code>SELECT COUNT(*), SUM(total), AVG(total) FROM orders WHERE customer_id = 99999; -- no such customer
-- COUNT(*) = 0, SUM(total) = NULL, AVG(total) = NULL</code></pre>
<p><code>COUNT</code> over zero rows is <code>0</code>; every other aggregate over zero rows is <code>NULL</code> — because "the sum of nothing" is arguably undefined, while "the count of nothing" is unambiguously zero. Always wrap non-COUNT aggregates in <code>COALESCE</code> when the result feeds into further arithmetic or is displayed directly to avoid a stray <code>NULL</code> propagating (e.g. <code>NULL * 1.1</code> is <code>NULL</code>, silently zeroing out a downstream calculation).</p>`, difficulty: 'medium', tags: ['aggregation', 'null', 'count', 'sum'] },
      { id: 'sql-29', q: 'Explain window functions: ROW_NUMBER, RANK, DENSE_RANK, and PARTITION BY, with a worked example.', a: `<p>A <strong>window function</strong> computes a value across a set of rows related to the current row ("the window") <strong>without collapsing them</strong> into one output row — unlike <code>GROUP BY</code>, every input row still appears in the output, now with an extra computed column.</p>
<pre><code>-- sales
salesperson | region | amount
Alice       | East   | 500
Bob         | East   | 700
Carol       | West   | 300
Dave        | West   | 300

SELECT
  salesperson, region, amount,
  ROW_NUMBER() OVER (PARTITION BY region ORDER BY amount DESC) AS row_num,
  RANK()       OVER (PARTITION BY region ORDER BY amount DESC) AS rank,
  DENSE_RANK() OVER (PARTITION BY region ORDER BY amount DESC) AS dense_rank
FROM sales;</code></pre>
<p>Result:</p>
<pre><code>salesperson | region | amount | row_num | rank | dense_rank
Bob         | East   | 700    | 1       | 1    | 1
Alice       | East   | 500    | 2       | 2    | 2
Carol       | West   | 300    | 1       | 1    | 1
Dave        | West   | 300    | 2       | 1    | 1</code></pre>
<h4>The three ranking functions, and why they differ on ties</h4>
<ul>
<li><strong><code>ROW_NUMBER()</code></strong>: always unique, sequential (1, 2, 3...) — arbitrarily breaks ties based on physical/undefined order unless the <code>ORDER BY</code> is fully deterministic. Use when you need exactly one row per rank, e.g. "give me the single most recent order per customer."</li>
<li><strong><code>RANK()</code></strong>: ties get the same rank, but the next rank <em>skips</em> — Carol and Dave both tie at rank 1, so the next distinct value would be rank 3 (Olympic-medal style: two golds means no silver, next is bronze).</li>
<li><strong><code>DENSE_RANK()</code></strong>: ties get the same rank, but the next rank does <em>not</em> skip — after two rank-1 ties, the next distinct value is rank 2.</li>
</ul>
<h4>PARTITION BY</h4>
<p><code>PARTITION BY region</code> resets the window per region — East and West are ranked independently, exactly like a separate <code>GROUP BY region</code> would bucket them, except every original row is preserved. Omitting <code>PARTITION BY</code> treats the entire result set as one window.</p>
<h4>Canonical use case: "top N per group"</h4>
<pre><code>SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY region ORDER BY amount DESC) AS rn
  FROM sales
) ranked
WHERE rn &lt;= 1;  -- top salesperson per region</code></pre>
<p>This is the standard, portable way to get "top N per group" — a query shape that is awkward or impossible to express cleanly with <code>GROUP BY</code>/aggregates alone, since you'd need the row's other columns (name), not just the max value.</p>`, difficulty: 'medium', tags: ['window-functions', 'row_number', 'rank'] },
      { id: 'sql-30', q: 'Explain running totals and LAG/LEAD with worked window function examples.', a: `<p>Beyond ranking, window functions compute aggregates and cross-row comparisons <em>without collapsing rows</em> — the two most common patterns are running totals and comparing a row to its neighbor.</p>
<h4>Running total</h4>
<pre><code>-- daily_sales
day        | amount
2026-01-01 | 100
2026-01-02 | 150
2026-01-03 | 80

SELECT
  day, amount,
  SUM(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total
FROM daily_sales;</code></pre>
<pre><code>day        | amount | running_total
2026-01-01 | 100    | 100
2026-01-02 | 150    | 250
2026-01-03 | 80     | 330</code></pre>
<p>The <strong>frame clause</strong> <code>ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code> defines the window as "every row from the start up through the current one" — this is actually the default frame when <code>ORDER BY</code> is present without an explicit frame in most databases, so <code>SUM(amount) OVER (ORDER BY day)</code> alone produces the same running total. A <strong>moving/rolling window</strong> (e.g. 7-day trailing average) just changes the frame bound: <code>ROWS BETWEEN 6 PRECEDING AND CURRENT ROW</code>.</p>
<h4>LAG and LEAD — comparing to neighboring rows</h4>
<pre><code>SELECT
  day, amount,
  LAG(amount) OVER (ORDER BY day)  AS prev_day_amount,
  LEAD(amount) OVER (ORDER BY day) AS next_day_amount,
  amount - LAG(amount) OVER (ORDER BY day) AS day_over_day_change
FROM daily_sales;</code></pre>
<pre><code>day        | amount | prev_day_amount | next_day_amount | day_over_day_change
2026-01-01 | 100    | NULL            | 150              | NULL
2026-01-02 | 150    | 100             | 80               | 50
2026-01-03 | 80     | 150             | NULL             | -70</code></pre>
<p><code>LAG(column, n, default)</code> looks back <code>n</code> rows (default 1) within the ordered window; <code>LEAD</code> looks forward. The first row has no predecessor (<code>LAG</code> returns NULL unless you supply a default value as the third argument), and the last row has no successor for <code>LEAD</code> — this is expected, not a bug.</p>
<h4>Why this beats a self-join</h4>
<p>Before window functions, "day-over-day change" required a self join on <code>a.day = b.day + 1</code>, which is fragile with gaps in dates and much harder to read. <code>LAG</code>/<code>LEAD</code> express the intent directly and let the database compute it in a single efficient pass over sorted data.</p>
<p><strong>Combine with PARTITION BY</strong> for per-group running totals/comparisons — e.g. <code>SUM(amount) OVER (PARTITION BY region ORDER BY day)</code> gives a running total that resets at each region boundary, exactly analogous to how <code>PARTITION BY</code> reset ranking windows in the previous question.</p>`, difficulty: 'hard', tags: ['window-functions', 'lag', 'lead', 'running-total'] },
      { id: 'sql-31', q: 'Explain CTEs (WITH clause) and recursive CTEs, with a worked hierarchy example.', a: `<p>A <strong>CTE</strong> (Common Table Expression) is a named, temporary result set defined with <code>WITH</code>, scoped to a single query — it makes complex queries readable by breaking them into named steps, similar to naming intermediate variables in code.</p>
<pre><code>WITH recent_orders AS (
  SELECT * FROM orders WHERE created_at &gt;= NOW() - INTERVAL '30 days'
),
customer_totals AS (
  SELECT customer_id, SUM(total) AS total_spent
  FROM recent_orders
  GROUP BY customer_id
)
SELECT c.name, ct.total_spent
FROM customer_totals ct
JOIN customers c ON c.id = ct.customer_id
WHERE ct.total_spent &gt; 500
ORDER BY ct.total_spent DESC;</code></pre>
<p>This is logically equivalent to nested subqueries but reads top-to-bottom like a pipeline, and each CTE can be referenced multiple times later in the query without repeating its definition. Note: Postgres treats CTEs as an optimization fence in older versions (materializes them fully) but can inline them since Postgres 12 when beneficial — always verify with <code>EXPLAIN</code> if a CTE-heavy query is slower than expected, since a large intermediate CTE materialized unnecessarily can hurt performance versus writing it as a plain subquery/join.</p>
<h4>Recursive CTE — traversing an org chart</h4>
<pre><code>-- employees(id, name, manager_id)
WITH RECURSIVE org_chart AS (
  -- anchor member: the root(s) of the hierarchy
  SELECT id, name, manager_id, 1 AS depth, name::TEXT AS path
  FROM employees
  WHERE manager_id IS NULL

  UNION ALL

  -- recursive member: join back to org_chart itself, one level at a time
  SELECT e.id, e.name, e.manager_id, oc.depth + 1, oc.path || ' &gt; ' || e.name
  FROM employees e
  JOIN org_chart oc ON e.manager_id = oc.id
)
SELECT * FROM org_chart ORDER BY depth, name;</code></pre>
<p>Execution model: the <strong>anchor member</strong> runs once, seeding the initial rows (here, employees with no manager — the top of the hierarchy). The <strong>recursive member</strong> then repeatedly runs, each time joining against only the rows produced by the <em>previous</em> iteration (not the whole accumulated result), appending new rows to the result set, until an iteration produces zero new rows, at which point recursion stops. <code>UNION ALL</code> (not <code>UNION</code>) is used because it doesn't need to check for duplicates against the growing result on every step, which would be expensive and is usually unnecessary since a tree has no cycles.</p>
<h4>Practical uses</h4>
<ul>
<li>Org charts / management chains (as above).</li>
<li>Category trees (unlimited-depth subcategories).</li>
<li>Bill-of-materials explosion (a part contains sub-parts, which contain sub-sub-parts).</li>
<li>Graph traversal — shortest path in a small graph, dependency resolution.</li>
</ul>
<p><strong>Guardrail:</strong> a malformed recursive CTE (e.g. a cyclic <code>manager_id</code> reference due to bad data) will recurse forever — always cap it defensively with <code>WHERE depth &lt; 100</code> in the recursive member, or set a database-level recursion limit, when the data isn't guaranteed acyclic.</p>`, difficulty: 'hard', tags: ['cte', 'recursive-cte', 'hierarchy'] },
      { id: 'sql-32', q: 'Correlated vs non-correlated subqueries — what is the difference, and what does it mean for performance?', a: `<p>A <strong>subquery</strong> is a query nested inside another. Whether it references columns from the outer query determines its category and, critically, how it must be executed.</p>
<h4>Non-correlated subquery</h4>
<p>Runs completely independently of the outer query — it does not reference any outer table, so the database can evaluate it <strong>once</strong> and reuse the result.</p>
<pre><code>SELECT name, salary
FROM employees
WHERE salary &gt; (SELECT AVG(salary) FROM employees);
-- the AVG(salary) subquery runs exactly once, producing a single scalar value</code></pre>
<h4>Correlated subquery</h4>
<p>References a column from the outer query, so it <strong>cannot</strong> be computed independently — conceptually, it must be re-evaluated once per outer row (though a smart optimizer may rewrite it into a join internally).</p>
<pre><code>SELECT e.name, e.salary, e.department_id
FROM employees e
WHERE e.salary &gt; (
  SELECT AVG(e2.salary) FROM employees e2 WHERE e2.department_id = e.department_id
);
-- "employees earning more than their OWN department's average"
-- the subquery's WHERE clause references e.department_id from the outer row</code></pre>
<h4>Performance implications</h4>
<ul>
<li><strong>Non-correlated:</strong> cheap — one execution regardless of outer row count, though the outer query still scans normally.</li>
<li><strong>Correlated:</strong> naively, O(N × subquery cost) — for every outer row, re-run the whole subquery. On a large outer table with an unindexed correlation column, this is a classic performance disaster (effectively a nested-loop scan). Modern optimizers (Postgres, MySQL 8+, SQL Server) often <strong>decorrelate</strong> such subqueries automatically, rewriting them into a join or semi-join when semantically safe — so real-world performance depends heavily on the specific engine, version, and query shape, not just the correlated/non-correlated label.</li>
</ul>
<h4>How to verify, not guess</h4>
<p>Run <code>EXPLAIN ANALYZE</code>. Look for a <code>SubPlan</code> or <code>Correlated Subquery</code> node re-executed per outer row (bad — check the estimated vs actual loop count) versus the optimizer having flattened it into a single join/hash-aggregate plan (good). If the optimizer hasn't decorrelated it and performance matters, manually rewrite using a <code>JOIN</code> against a pre-aggregated subquery instead:</p>
<pre><code>-- manual decorrelation: compute department averages ONCE, then join
SELECT e.name, e.salary, e.department_id
FROM employees e
JOIN (
  SELECT department_id, AVG(salary) AS avg_salary
  FROM employees
  GROUP BY department_id
) dept_avg ON dept_avg.department_id = e.department_id
WHERE e.salary &gt; dept_avg.avg_salary;</code></pre>
<p>This computes each department's average exactly once, then does a single join — guaranteed to scale linearly regardless of what the optimizer does with the correlated form.</p>`, difficulty: 'medium', tags: ['subquery', 'correlated-subquery', 'performance'] },
      { id: 'sql-33', q: 'UNION vs UNION ALL, and how do CASE expressions work?', a: `<h4>UNION vs UNION ALL</h4>
<p>Both combine the result sets of two or more <code>SELECT</code> statements with the same number/type of columns, stacking rows vertically.</p>
<table><tr><th></th><th>UNION</th><th>UNION ALL</th></tr>
<tr><td>Duplicates</td><td>Removed (implicit <code>DISTINCT</code> across the combined set)</td><td>Kept</td></tr>
<tr><td>Performance</td><td>Slower — must sort/hash the entire combined result to dedupe</td><td>Faster — simple concatenation, no extra pass</td></tr>
<tr><td>Use when</td><td>You genuinely need distinct rows across both sources (e.g. combining "customers" and "leads" emails into one distinct mailing list)</td><td>You know the sources are already disjoint, or duplicates are meaningful/expected (e.g. combining sales from two regions — a $50 sale in each region should count as two rows, not be deduped into one)</td></tr>
</table>
<pre><code>SELECT email FROM customers
UNION
SELECT email FROM newsletter_subscribers;
-- a person who is both gets ONE row

SELECT region, amount FROM q1_sales
UNION ALL
SELECT region, amount FROM q2_sales;
-- every row from both quarters is kept, even if amounts coincidentally match</code></pre>
<p><strong>Default to <code>UNION ALL</code></strong> unless you specifically need deduplication — reaching for <code>UNION</code> out of habit silently pays a sort/hash cost on every query, often for a guarantee (no duplicates) the data model already provides.</p>
<h4>CASE expressions</h4>
<p><code>CASE</code> is SQL's inline conditional — usable anywhere an expression is valid (<code>SELECT</code>, <code>WHERE</code>, <code>ORDER BY</code>, <code>GROUP BY</code>).</p>
<pre><code>SELECT
  order_id,
  total,
  CASE
    WHEN total &gt;= 1000 THEN 'VIP'
    WHEN total &gt;= 100  THEN 'Regular'
    ELSE 'Small'
  END AS customer_tier
FROM orders;</code></pre>
<p>Conditions are evaluated top to bottom; the first match wins, and <code>ELSE</code> (optional — defaults to <code>NULL</code> if omitted and nothing matches) is the fallback.</p>
<h4>Common power pattern: conditional aggregation (a manual pivot)</h4>
<pre><code>SELECT
  customer_id,
  SUM(CASE WHEN status = 'completed' THEN total ELSE 0 END) AS completed_total,
  SUM(CASE WHEN status = 'cancelled' THEN total ELSE 0 END) AS cancelled_total,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_count
FROM orders
GROUP BY customer_id;</code></pre>
<p>This is the standard portable way to pivot rows into columns without a database-specific <code>PIVOT</code> operator — <code>SUM(CASE WHEN ... THEN value ELSE 0 END)</code> for numeric totals per category, and <code>COUNT(CASE WHEN ... THEN 1 END)</code> (note: no <code>ELSE</code>, relying on <code>COUNT</code> ignoring NULLs) for category counts, computed in one pass over the data instead of one query per category.</p>`, difficulty: 'easy', tags: ['union', 'case', 'aggregation'] }
    ]},
    { title: 'Indexes & Performance', questions: [
      { id: 'sql-34', q: 'How do indexes work internally? Explain the B-tree structure.', a: `<p>An index is a separate, auxiliary data structure that lets the database find rows without scanning the whole table — the tradeoff is extra storage and write cost in exchange for fast lookups. The dominant structure in relational databases is the <strong>B-tree</strong> (technically usually a B+tree).</p>
<h4>Structure</h4>
<ul>
<li>A balanced tree of fixed-size pages (typically 4–16 KB each).</li>
<li><strong>Internal (non-leaf) nodes</strong> hold sorted key values plus pointers to child pages — essentially a multi-way decision tree: "if the key you want is less than X, go left; if between X and Y, go to this child," and so on.</li>
<li><strong>Leaf nodes</strong> hold the actual indexed key values plus a pointer to the row (a "row ID"/"ctid" in Postgres, or the primary key in a MySQL/InnoDB secondary index), and leaves are linked together in sorted order for efficient range scans.</li>
<li><strong>High fan-out:</strong> each page can hold hundreds of keys, so even a table with a billion rows typically needs a tree only 3-4 levels deep — a point lookup costs 3-4 page reads, most of which are cached in memory after the first access, making it sub-millisecond.</li>
</ul>
<h4>How a lookup works</h4>
<pre><code>CREATE INDEX idx_orders_customer ON orders(customer_id);

SELECT * FROM orders WHERE customer_id = 42;</code></pre>
<p>The database walks from the root: compare 42 against the keys in the root page, follow the pointer to the correct child, repeat until reaching a leaf page containing the matching key(s), then follow the row pointer(s) to fetch the actual row data (unless it's a covering index — see the composite index question).</p>
<h4>Why B-trees, not a hash table or plain sorted array</h4>
<ul>
<li><strong>Range queries:</strong> because leaves are sorted and linked, <code>WHERE customer_id BETWEEN 10 AND 50</code> or <code>ORDER BY customer_id</code> can be satisfied by finding the start point once and then scanning sequentially along the leaf chain — a hash index cannot do this at all (hash indexes only support exact-match equality).</li>
<li><strong>Balanced writes:</strong> unlike a plain sorted array (which needs O(N) shifting to insert), a B-tree splits a full page into two roughly half-full pages on overflow, keeping the tree balanced with O(log N) insert cost.</li>
<li><strong>Cache/disk friendliness:</strong> page sizes are chosen to match disk block / OS page sizes, so each tree level read is one I/O.</li>
</ul>
<h4>Cost of writes</h4>
<p>Every <code>INSERT</code>/<code>UPDATE</code>/<code>DELETE</code> on an indexed column must also update the index's B-tree (find the leaf, insert/remove the key, possibly split/merge pages) — this is why indexes speed up reads but slow down writes, and why over-indexing a write-heavy table is a real performance mistake (covered in the "when indexes hurt" question).</p>`, difficulty: 'medium', tags: ['indexes', 'b-tree', 'performance'] },
      { id: 'sql-35', q: 'Clustered vs non-clustered index — what is the difference?', a: `<p>The distinction is about <strong>how the table's actual row data is physically stored</strong>, not just what the index structure looks like.</p>
<table><tr><th></th><th>Clustered index</th><th>Non-clustered (secondary) index</th></tr>
<tr><td>Row storage</td><td>The table's rows themselves ARE stored in the leaf pages, in key order — the index <em>is</em> the table</td><td>A separate structure whose leaves hold the key value plus a pointer/reference to the actual row (a "ctid" in Postgres, or the clustered key in InnoDB)</td></tr>
<tr><td>How many per table</td><td>At most one — you can only physically sort the table one way</td><td>As many as you want</td></tr>
<tr><td>Lookup by clustering key</td><td>Very fast — data is right there in the leaf, no extra hop</td><td>Fast to find the pointer, but requires an extra hop ("bookmark lookup"/"heap fetch") to fetch the actual row unless it's covering</td></tr>
<tr><td>Range scans on the key</td><td>Excellent — physically adjacent rows are read sequentially</td><td>Good for the index itself, but the extra row-fetch hop can involve random I/O across the table</td></tr>
</table>
<h4>Database-specific behavior — an important gotcha</h4>
<ul>
<li><strong>MySQL/InnoDB:</strong> the primary key <em>is always</em> the clustered index — table rows are physically organized by PK order. Every secondary index stores the PK value (not a raw disk pointer) as its "row pointer," so secondary index lookups do two B-tree traversals: one on the secondary index to get the PK, one on the clustered index (PK) to get the row.</li>
<li><strong>SQL Server:</strong> similar — you explicitly choose a clustered index (defaults to PK if not specified), and every other index is non-clustered.</li>
<li><strong>Postgres:</strong> has <em>no</em> true clustered index concept — the table (heap) is stored independently of any index, and <em>every</em> index (including the one backing the primary key) is effectively "non-clustered," always requiring a heap fetch to get the row. Postgres does offer a one-time <code>CLUSTER</code> command to physically reorder the heap to match an index for a performance boost, but it does not maintain that ordering automatically on subsequent writes.</li>
</ul>
<h4>Practical implication</h4>
<p>Choosing a good clustering key (in MySQL/SQL Server) matters a lot: an auto-incrementing integer PK means new rows are always appended at the end of the physical structure, which is efficient for inserts; a random UUID PK means new rows scatter across the whole structure, causing page splits and fragmentation — a well-known reason UUID primary keys are sometimes avoided or replaced with sequential UUIDs (like UUIDv7) in high-write systems on these engines.</p>`, difficulty: 'medium', tags: ['indexes', 'clustered-index', 'performance'] },
      { id: 'sql-36', q: 'Explain composite indexes, the leftmost prefix rule, and covering indexes.', a: `<p>A <strong>composite (multi-column) index</strong> indexes several columns together, sorted first by the first column, then by the second within ties on the first, and so on — the same way a phone book sorts by last name, then first name.</p>
<pre><code>CREATE INDEX idx_orders_customer_date ON orders(customer_id, created_at);</code></pre>
<h4>Leftmost prefix rule</h4>
<p>A composite index on <code>(a, b, c)</code> can efficiently serve queries that filter on:</p>
<ul>
<li><code>a</code> alone</li>
<li><code>a AND b</code></li>
<li><code>a AND b AND c</code></li>
</ul>
<p>...but <strong>not</strong> <code>b</code> alone, or <code>b AND c</code> without <code>a</code> — because the index is physically sorted by <code>a</code> first, so without a value for <code>a</code>, the database cannot binary-search into any meaningful starting point; it would have to scan every entry, which the optimizer usually decides isn't worth it (falling back to a full scan or ignoring the index entirely).</p>
<pre><code>-- index on (customer_id, created_at)
WHERE customer_id = 5                                -- uses index (leftmost prefix)
WHERE customer_id = 5 AND created_at &gt; '2026-01-01'  -- uses index fully
WHERE created_at &gt; '2026-01-01'                      -- CANNOT use this index effectively</code></pre>
<p><strong>Column order matters — put the column used for equality filters first, and range/sort columns after.</strong> If you often filter by <code>customer_id</code> alone AND by <code>customer_id + created_at</code> together, <code>(customer_id, created_at)</code> serves both. If you need to query by <code>created_at</code> alone too, you need a <em>separate</em> single-column index on <code>created_at</code> — one composite index cannot serve both leftmost patterns.</p>
<h4>Covering index</h4>
<p>A <strong>covering index</strong> is one that contains <em>every</em> column a query needs — in the <code>SELECT</code>, <code>WHERE</code>, and <code>ORDER BY</code> — so the database can answer the query directly from the index leaf pages, without an extra "heap fetch"/"bookmark lookup" to retrieve the full row from the table. This is called an <strong>index-only scan</strong> and is often dramatically faster.</p>
<pre><code>CREATE INDEX idx_orders_covering ON orders(customer_id, created_at) INCLUDE (total, status);
-- INCLUDE columns are stored in the leaf but not used for sorting/searching — Postgres syntax
-- (MySQL: just add extra columns to the composite index itself to the same effect)

SELECT created_at, total, status
FROM orders
WHERE customer_id = 5
ORDER BY created_at;
-- fully served by the index — no table access needed at all</code></pre>
<h4>Tradeoffs</h4>
<p>Composite and covering indexes are wider, so they cost more disk space and more write overhead (every included column must also be maintained on every insert/update) — reserve them for genuinely hot, latency-sensitive queries rather than adding <code>INCLUDE</code> columns speculatively. Always verify the intended index-only scan is actually happening via <code>EXPLAIN</code> (look for "Index Only Scan" in Postgres) — a stale visibility map or overly broad <code>SELECT *</code> silently defeats it.</p>`, difficulty: 'hard', tags: ['indexes', 'composite-index', 'covering-index'] },
      { id: 'sql-37', q: 'When do indexes hurt performance? What is over-indexing?', a: `<p>Indexes are not free — every one you add is a tradeoff, and past a certain point they actively harm performance.</p>
<h4>Write overhead</h4>
<p>Every <code>INSERT</code> must update every index on the table, not just the table itself — an <code>INSERT</code> into a table with 6 indexes does up to 7 B-tree insertions (1 heap + 6 index updates). <code>UPDATE</code>s that touch an indexed column must remove the old index entry and insert a new one; <code>DELETE</code>s must remove entries from every index. On a write-heavy table, each additional index measurably increases write latency and WAL/redo log volume.</p>
<h4>Storage cost</h4>
<p>Indexes duplicate data — a composite covering index can rival the size of the table itself. This inflates backup size, increases the working set that needs to stay in memory/cache for good performance, and can push a previously memory-resident table into disk-bound territory.</p>
<h4>Diminishing/negative returns on the optimizer</h4>
<p>More indexes give the query planner more choices to evaluate, which can (rarely, but it happens) lead to worse plan selection if statistics are stale, and definitely increases planning time slightly for every query. More materially, redundant indexes (e.g. having both <code>(a)</code> and <code>(a, b)</code> when the latter's leftmost prefix already serves everything the former does) waste maintenance cost for zero read benefit — <code>(a)</code> is fully redundant given <code>(a, b)</code> exists.</p>
<h4>Signs of over-indexing</h4>
<ul>
<li>Multiple indexes with heavy column overlap where a leftmost prefix of a wider index already covers a narrower one.</li>
<li>Indexes on low-cardinality columns (e.g. a boolean <code>is_active</code> flag) used alone — the optimizer often ignores these anyway since a sequential scan can be cheaper when ~50% of rows match (an index lookup plus row fetch per match is not necessarily cheaper than one sequential pass).</li>
<li>Indexes that were added once for a report that no longer runs, or a query pattern that changed — "index rot." Regularly audit unused indexes via <code>pg_stat_user_indexes</code> (Postgres) or <code>sys.dm_db_index_usage_stats</code> (SQL Server) and drop ones with zero scans over a representative time window.</li>
</ul>
<h4>Practical guidance</h4>
<p>Index for your actual, measured query patterns — <code>WHERE</code>, <code>JOIN</code>, and <code>ORDER BY</code> columns that appear in slow, frequent queries (verified via slow query logs or <code>pg_stat_statements</code>) — not speculatively "just in case." A healthy OLTP table typically has a handful of well-chosen indexes, not one per column. The single biggest sign an index is a net negative: dropping it and re-measuring shows write throughput improves noticeably while no query in your workload regresses.</p>`, difficulty: 'medium', tags: ['indexes', 'performance', 'over-indexing'] },
      { id: 'sql-38', q: 'How do you read an EXPLAIN / EXPLAIN ANALYZE query plan? What is the difference between a sequential scan and an index scan?', a: `<p><code>EXPLAIN</code> shows the query planner's chosen execution plan (estimated costs, no actual execution); <code>EXPLAIN ANALYZE</code> actually runs the query and reports real timings and row counts alongside the plan — always prefer <code>ANALYZE</code> when diagnosing a real performance problem, since estimates can be badly wrong when statistics are stale.</p>
<pre><code>EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42 AND status = 'completed';</code></pre>
<h4>Scan types, from worst to best for a selective filter</h4>
<table><tr><th>Node type</th><th>Meaning</th><th>When it's chosen / acceptable</th></tr>
<tr><td><strong>Seq Scan</strong> (Sequential/Table Scan)</td><td>Reads every row in the table, checking the filter on each</td><td>Fine for small tables, or when the filter matches a large fraction of rows (an index wouldn't help — reading the whole table sequentially is cheaper than random-access index lookups for many rows)</td></tr>
<tr><td><strong>Index Scan</strong></td><td>Uses a B-tree index to find matching rows, then fetches each row from the table (heap fetch)</td><td>Good for selective filters (a small fraction of rows match)</td></tr>
<tr><td><strong>Index Only Scan</strong></td><td>Answers the query entirely from the index — no heap fetch needed (covering index)</td><td>Best case — avoids the extra table I/O entirely</td></tr>
<tr><td><strong>Bitmap Index Scan / Bitmap Heap Scan</strong></td><td>Builds an in-memory bitmap of matching row locations from the index, then fetches them in physical (not index) order to reduce random I/O</td><td>Middle ground — used when moderately many rows match, avoiding both a full seq scan and excessive random-access index lookups</td></tr>
</table>
<h4>What to actually look for</h4>
<ul>
<li><strong>Seq Scan on a large table where you expected an index scan</strong> — check: does an index actually exist on that column? Is the column wrapped in a function (<code>WHERE LOWER(email) = ...</code> defeats a plain index on <code>email</code> unless you created a functional index)? Is the filter actually selective, or does it match most rows (in which case Seq Scan is the <em>correct</em> choice, not a bug)?</li>
<li><strong>Estimated rows vs actual rows diverging wildly</strong> — a huge mismatch means outdated table statistics; run <code>ANALYZE tablename</code> (or <code>ANALYZE</code> in Postgres, <code>UPDATE STATISTICS</code> in SQL Server) to refresh them, since the optimizer's every decision (join order, join algorithm, scan type) depends on accurate row estimates.</li>
<li><strong>Nested Loop join with a high row count on the outer side and an unindexed inner side</strong> — this multiplies badly; look for a missing index on the inner join column, which would let the planner switch to a Hash Join or Merge Join, or use an indexed Nested Loop instead.</li>
<li><strong>Sort node consuming significant time</strong> for an <code>ORDER BY</code> — consider an index that already provides the required sort order, letting the planner skip the sort entirely.</li>
<li><strong>Total cost / actual time at the top node</strong> — this is your bottom-line query cost; work from the innermost/most expensive node outward.</li>
</ul>
<p><strong>Interview insight:</strong> narrating "I'd run EXPLAIN ANALYZE, check whether it's doing a Seq Scan where I expect an index scan, verify statistics are fresh, and check the estimated-vs-actual row counts for the join order" is a much stronger answer than guessing at what index to add blind — it shows you optimize from evidence, not folklore.</p>`, difficulty: 'hard', tags: ['explain', 'query-plan', 'performance'] },
      { id: 'sql-39', q: 'What is the N+1 query problem, how do you detect and fix it, and what are full-text search indexes for?', a: `<h4>The N+1 problem</h4>
<p>This happens when code fetches a list of N parent records with one query, then loops over them issuing one additional query per record to fetch related data — 1 + N queries total instead of 1 or 2. It is extremely common with ORMs that lazy-load relationships by default.</p>
<pre><code>-- the N+1 anti-pattern (pseudocode with an ORM)
const posts = await Post.findAll();           // 1 query
for (const post of posts) {
  post.author = await post.getAuthor();        // N additional queries, one per post
}</code></pre>
<p>With 100 posts, that's 101 round trips to the database — each paying full network latency, even if each individual query is fast. This is one of the most common production performance bugs, especially insidious because it looks fine in local testing with a handful of rows and only becomes visible (as a slow endpoint or a spike in DB connections) once real data volume hits production.</p>
<h4>How to detect it</h4>
<ul>
<li>ORM query logging / APM tools (New Relic, Datadog) showing a suspicious repeated identical query pattern with only the ID changing.</li>
<li>A request that's slow despite each underlying query being fast in isolation — the smoking gun is "many small fast queries" rather than "one slow query."</li>
<li>Postgres <code>pg_stat_statements</code> showing a query executed thousands of times with tiny individual duration but large cumulative time.</li>
</ul>
<h4>Fixes</h4>
<ul>
<li><strong>Eager loading / JOIN:</strong> fetch related data in the same query using a <code>JOIN</code>, or the ORM's eager-load feature (<code>.include()</code>/<code>.with()</code>/<code>JOIN FETCH</code>) — turns N+1 into 1 query.</li>
<li><strong>Batch loading:</strong> collect all needed IDs first, then issue one <code>WHERE id IN (...)</code> query instead of N separate ones — this is the core idea behind the DataLoader pattern in GraphQL resolvers, which batches and caches within a single request.</li>
<li><strong>Denormalize the hot field</strong> if the related data rarely changes and is read constantly (e.g. store <code>author_name</code> directly on <code>posts</code>) — a targeted, measured denormalization decision, per the earlier normalization tradeoff discussion.</li>
</ul>
<h4>Full-text search indexes, briefly</h4>
<p>A standard B-tree index supports exact matches and prefix matches (<code>LIKE 'foo%'</code>) but is useless for "find documents containing any of these words, ranked by relevance." <strong>Full-text search indexes</strong> (Postgres <code>GIN</code> index over a <code>tsvector</code>, MySQL <code>FULLTEXT</code> index) build an <strong>inverted index</strong> — a mapping from each normalized word (after stemming/stopword removal) to the list of rows containing it — enabling fast multi-keyword search with relevance ranking (<code>ts_rank</code> in Postgres).</p>
<pre><code>ALTER TABLE articles ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', title || ' ' || body)) STORED;
CREATE INDEX idx_articles_search ON articles USING GIN (search_vector);

SELECT title FROM articles
WHERE search_vector @@ to_tsquery('english', 'database &amp; performance')
ORDER BY ts_rank(search_vector, to_tsquery('english', 'database &amp; performance')) DESC;</code></pre>
<p>For serious search needs (typo tolerance, faceting, very large corpora), a dedicated engine like Elasticsearch/OpenSearch is usually preferred over in-database full-text search, but Postgres's built-in support is often more than sufficient for moderate-scale application search without adding another moving part to the infrastructure.</p>`, difficulty: 'hard', tags: ['n+1', 'orm', 'full-text-search', 'performance'] }
    ]},
    { title: 'Transactions & Concurrency', questions: [
      { id: 'sql-40', q: 'Explain the ACID properties with concrete examples.', a: `<p><strong>ACID</strong> is the set of guarantees a transaction gives you — the reason you can trust a database with money, inventory, and anything else where "partially happened" is unacceptable.</p>
<h4>Atomicity</h4>
<p>A transaction's operations either all succeed or all fail together — there is no partial state. Classic example: a bank transfer.</p>
<pre><code>BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;  -- debit
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;  -- credit
COMMIT;</code></pre>
<p>If the process crashes after the debit but before the credit, atomicity guarantees that on recovery, the debit is rolled back too — you never end up with money vanished from the system. This is implemented via a write-ahead log (WAL) that can undo uncommitted changes on crash recovery.</p>
<h4>Consistency</h4>
<p>A transaction takes the database from one valid state to another, never violating declared constraints (foreign keys, unique constraints, CHECK constraints). If a transaction would violate <code>balance &gt;= 0</code> (a CHECK constraint), the whole transaction is rejected. Note: this is the application/schema-defined notion of "valid," not the "C" in CAP theorem (a different, unrelated use of the word).</p>
<h4>Isolation</h4>
<p>Concurrent transactions do not see each other's uncommitted intermediate states — each transaction behaves (to varying degrees, depending on isolation level) as if it were running alone. Without isolation, one transaction reading account balances mid-transfer could see the debit but not yet the credit, observing an inconsistent total. Isolation levels (Read Committed, Repeatable Read, Serializable) tune exactly how strict this guarantee is, trading strictness for concurrency — covered in depth in the next question.</p>
<h4>Durability</h4>
<p>Once a transaction commits, its changes survive a crash — power loss, OS crash, database restart — even if the change hadn't yet been written to the main data files. This is achieved by fsyncing the write-ahead log to disk before acknowledging <code>COMMIT</code> to the client; on restart, the database replays the WAL to recover any committed-but-not-yet-applied changes.</p>
<h4>Why this matters in system design</h4>
<p>ACID is the reason relational databases are the default choice for financial transactions, inventory management, and anything with multi-step invariants. NoSQL databases historically relaxed some of these (especially cross-document/cross-partition atomicity and isolation) in exchange for horizontal scalability — understanding exactly which guarantee you're giving up, and why your specific use case can tolerate it, is the crux of the SQL-vs-NoSQL decision.</p>`, difficulty: 'easy', tags: ['acid', 'transactions'] },
      { id: 'sql-41', q: 'Explain the isolation levels (Read Uncommitted, Read Committed, Repeatable Read, Serializable) and the anomalies each one prevents.', a: `<p>Isolation levels trade strictness (fewer surprising anomalies) for concurrency (more throughput, less blocking). Each level is defined by which anomalies it prevents.</p>
<h4>The three classic anomalies</h4>
<ul>
<li><strong>Dirty read:</strong> reading another transaction's <em>uncommitted</em> changes — if that transaction rolls back, you read data that never officially existed.</li>
<li><strong>Non-repeatable read:</strong> reading the same row twice within one transaction and getting different values, because another transaction committed an update to it in between your two reads.</li>
<li><strong>Phantom read:</strong> re-running the same range query twice within one transaction and getting a different <em>set of rows</em> (not just changed values), because another transaction inserted/deleted rows matching your filter in between.</li>
</ul>
<table><tr><th>Isolation level</th><th>Dirty read</th><th>Non-repeatable read</th><th>Phantom read</th><th>Notes</th></tr>
<tr><td><strong>Read Uncommitted</strong></td><td>Possible</td><td>Possible</td><td>Possible</td><td>Weakest; rarely used in practice — in Postgres it's actually implemented identically to Read Committed (no true dirty reads)</td></tr>
<tr><td><strong>Read Committed</strong></td><td>Prevented</td><td>Possible</td><td>Possible</td><td><strong>Default in Postgres, Oracle, SQL Server</strong> — each statement sees a fresh snapshot of committed data, but the same statement re-run later in the transaction can see new commits</td></tr>
<tr><td><strong>Repeatable Read</strong></td><td>Prevented</td><td>Prevented</td><td>Possible in the strict standard (Postgres actually prevents phantoms too, via MVCC snapshotting — stricter than the SQL standard requires)</td><td><strong>Default in MySQL/InnoDB</strong>; the whole transaction sees one consistent snapshot taken at its start</td></tr>
<tr><td><strong>Serializable</strong></td><td>Prevented</td><td>Prevented</td><td>Prevented</td><td>Strongest — transactions behave as if run one-at-a-time in some serial order; implemented via aggressive locking or, in Postgres, Serializable Snapshot Isolation (SSI), which detects conflicts and aborts one transaction rather than blocking</td></tr>
</table>
<h4>Worked example: non-repeatable read</h4>
<pre><code>-- Transaction A (Read Committed)          -- Transaction B
BEGIN;
SELECT balance FROM accounts WHERE id=1;   -- reads 500
                                            BEGIN;
                                            UPDATE accounts SET balance=400 WHERE id=1;
                                            COMMIT;
SELECT balance FROM accounts WHERE id=1;   -- reads 400 -- same transaction, different answer!
COMMIT;</code></pre>
<p>Under Repeatable Read or Serializable, Transaction A's second <code>SELECT</code> would still show 500 — its snapshot was fixed at transaction start.</p>
<h4>How this is implemented: MVCC</h4>
<p>Postgres and MySQL/InnoDB use <strong>Multi-Version Concurrency Control</strong> — instead of blocking readers behind writers, every row version carries transaction ID metadata, and each transaction reads the version of each row that was committed as of its own snapshot (or statement start, for Read Committed). Writers create new row versions rather than overwriting in place; old versions are cleaned up later (Postgres's <code>VACUUM</code>). This is why readers essentially never block writers and vice versa under MVCC — a huge concurrency win over pure locking, at the cost of needing garbage collection of old row versions.</p>
<h4>Practical guidance</h4>
<p>Use the database's default (Read Committed for Postgres, Repeatable Read for MySQL) for the vast majority of application code — it's a well-tested sweet spot. Reach for <code>SERIALIZABLE</code> only for specific operations with real correctness requirements under concurrency (e.g. "only one of these two concurrent requests should succeed in booking the last seat") — and be ready to catch and retry serialization failures, since Serializable trades blocking for abort-and-retry.</p>
<p><strong>Interview insight:</strong> the sharpest follow-up here is "what does your database actually default to, and does it match the SQL standard's guarantees?" — Postgres's Repeatable Read already blocks phantom reads via MVCC snapshotting, stricter than the standard technically requires, which trips up people who memorized the table without understanding the underlying mechanism.</p>`, difficulty: 'hard', tags: ['isolation-levels', 'transactions', 'mvcc'] },
      { id: 'sql-42', q: 'Explain locking: shared vs exclusive locks, and row-level vs table-level locking.', a: `<p>Locks are how databases enforce isolation when MVCC snapshotting alone isn't enough — particularly to serialize concurrent <em>writes</em> to the same data.</p>
<h4>Shared (S) vs Exclusive (X) locks</h4>
<table><tr><th></th><th>Shared (read) lock</th><th>Exclusive (write) lock</th></tr>
<tr><td>Compatible with</td><td>Other shared locks — many readers can hold a shared lock on the same row/table simultaneously</td><td>Nothing — an exclusive lock blocks all other locks (shared or exclusive) on that resource</td></tr>
<tr><td>Taken by</td><td>Plain <code>SELECT</code> in some isolation levels/engines (many modern MVCC databases don't take shared locks for plain reads at all — reads see a snapshot instead), or explicit <code>SELECT ... FOR SHARE</code></td><td><code>UPDATE</code>, <code>DELETE</code>, <code>INSERT</code>, or explicit <code>SELECT ... FOR UPDATE</code></td></tr>
<tr><td>Purpose</td><td>Prevent the row from being modified/deleted while you're reading it in a way that requires stability</td><td>Prevent any other transaction from reading (in the locking sense) or modifying the row until you commit/rollback</td></tr>
</table>
<pre><code>BEGIN;
SELECT * FROM inventory WHERE product_id = 10 FOR UPDATE;  -- exclusive lock on this row
-- other transactions trying to UPDATE or FOR UPDATE this same row now block until COMMIT/ROLLBACK
UPDATE inventory SET quantity = quantity - 1 WHERE product_id = 10;
COMMIT;  -- lock released</code></pre>
<p>This <code>SELECT ... FOR UPDATE</code> pattern is the standard way to implement pessimistic concurrency control — e.g. "read the current stock, then decrement it, and don't let anyone else touch this row in between" (covered further in the pessimistic vs optimistic question).</p>
<h4>Row-level vs table-level locking</h4>
<table><tr><th></th><th>Row-level lock</th><th>Table-level lock</th></tr>
<tr><td>Granularity</td><td>Locks only the specific row(s) affected</td><td>Locks the entire table</td></tr>
<tr><td>Concurrency</td><td>High — unrelated rows remain fully accessible to other transactions</td><td>Low — blocks all writers (and sometimes readers) to the whole table</td></tr>
<tr><td>Typical use</td><td>Default behavior for <code>UPDATE</code>/<code>DELETE</code>/<code>SELECT FOR UPDATE</code> in Postgres, MySQL/InnoDB</td><td><code>ALTER TABLE</code>, <code>LOCK TABLE</code> explicitly, or engines/storage types that don't support row locking (older MyISAM)</td></tr>
<tr><td>Overhead</td><td>More bookkeeping (many small locks)</td><td>Less bookkeeping but far more contention</td></tr>
</table>
<p>Modern OLTP databases (Postgres, InnoDB) default to row-level locking specifically because it lets thousands of concurrent transactions touch different rows of the same table without blocking each other — table-level locks are reserved for schema changes and bulk operations where that tradeoff is acceptable.</p>
<h4>Intent locks</h4>
<p>Databases also use <strong>intent locks</strong> at the table level (intent-shared, intent-exclusive) as a fast way to check "does anyone hold or want a table-level lock" without scanning every row lock — this is why a <code>SELECT ... FOR UPDATE</code> on many rows also briefly acquires a lightweight intent-exclusive lock at the table level, purely for internal bookkeeping efficiency, not to block unrelated rows.</p>`, difficulty: 'medium', tags: ['locking', 'concurrency', 'transactions'] },
      { id: 'sql-43', q: 'What causes a deadlock, and how does the database detect and resolve one?', a: `<p>A <strong>deadlock</strong> occurs when two or more transactions each hold a lock the other needs, forming a cycle where none can proceed. Classic minimal example:</p>
<pre><code>-- Transaction A                          -- Transaction B
BEGIN;                                    BEGIN;
UPDATE accounts SET balance=balance-10
  WHERE id=1;   -- locks row 1
                                           UPDATE accounts SET balance=balance-20
                                             WHERE id=2;   -- locks row 2
UPDATE accounts SET balance=balance+10
  WHERE id=2;   -- BLOCKS, waiting for B's lock on row 2
                                           UPDATE accounts SET balance=balance+20
                                             WHERE id=1;   -- BLOCKS, waiting for A's lock on row 1
-- both transactions are now waiting on each other forever</code></pre>
<p>A holds row 1, wants row 2; B holds row 2, wants row 1 — a cycle in the "waits-for" graph.</p>
<h4>Detection</h4>
<p>The database periodically (or on every new lock wait) checks the waits-for graph for cycles. When Postgres or MySQL/InnoDB detects one, it does not let both transactions hang forever — it picks a <strong>victim</strong> (typically the transaction that has done the least work, or the one that would be cheapest to roll back) and aborts it with a deadlock error, releasing its locks so the other transaction can proceed. The aborted transaction's application code must catch this error and decide whether to retry.</p>
<h4>Prevention strategies</h4>
<ul>
<li><strong>Consistent lock ordering:</strong> the single most effective fix — always acquire locks (update rows) in the same order across all transactions (e.g. always by ascending <code>id</code>). If both A and B had updated row 1 then row 2, in that order, no cycle could form.</li>
<li><strong>Keep transactions short:</strong> the shorter a transaction holds locks, the smaller the window for a conflicting cycle to form.</li>
<li><strong>Lower isolation level where safe:</strong> stricter isolation levels take more/longer locks, increasing deadlock likelihood; use the minimum isolation level the correctness requirement actually needs.</li>
<li><strong>Application-level retry logic:</strong> since deadlocks can never be fully eliminated in a system with enough concurrency and complex transactions, wrap transactions in retry logic that catches the deadlock error code and retries with backoff — treat it as an expected, recoverable event, not a bug to eliminate entirely.</li>
<li><strong>Reduce lock scope:</strong> update only the specific rows you need, as late as possible in the transaction, rather than locking broadly early and doing unrelated work before committing.</li>
</ul>
<p><strong>Interview insight:</strong> "consistent lock ordering" is the answer that signals real production experience — most candidates know deadlocks get detected and one side aborted, but far fewer can explain the concrete engineering practice (always touch rows/tables in the same order across every code path) that prevents them from happening in the first place.</p>`, difficulty: 'hard', tags: ['deadlock', 'locking', 'concurrency'] },
      { id: 'sql-44', q: 'Optimistic vs pessimistic concurrency control — what is the difference, and when do you use each?', a: `<p>Both are strategies for handling concurrent modification of the same data — they differ in whether you assume conflicts are rare (optimistic) or common (pessimistic).</p>
<h4>Pessimistic concurrency control</h4>
<p>Acquire a lock <em>before</em> reading/modifying data, assuming a conflict is likely — other transactions must wait.</p>
<pre><code>BEGIN;
SELECT quantity FROM inventory WHERE product_id = 10 FOR UPDATE;  -- lock acquired immediately
-- ... application logic decides new quantity ...
UPDATE inventory SET quantity = quantity - 1 WHERE product_id = 10;
COMMIT;  -- lock released</code></pre>
<p><strong>Good for:</strong> high-contention resources where conflicts are frequent and retrying is expensive (e.g. decrementing the very last unit of limited stock during a flash sale) — better to make the second request wait briefly than to fail and retry repeatedly.</p>
<p><strong>Downside:</strong> holding locks reduces concurrency and risks deadlocks if lock ordering isn't disciplined; a slow or stuck transaction blocks everyone else waiting on that row.</p>
<h4>Optimistic concurrency control</h4>
<p>Read data without locking, do your work, then verify at write time that nothing else changed it in the meantime — if it did, reject and retry. Implemented via a <strong>version column</strong> or timestamp.</p>
<pre><code>-- read
SELECT quantity, version FROM inventory WHERE product_id = 10;
-- suppose quantity=5, version=7

-- application computes new_quantity = 4, then writes conditionally:
UPDATE inventory
SET quantity = 4, version = version + 1
WHERE product_id = 10 AND version = 7;
-- if another transaction already updated this row (version is now 8), this UPDATE affects 0 rows
-- application checks the affected row count; if 0, it re-reads and retries</code></pre>
<p><strong>Good for:</strong> low-contention scenarios where conflicts are rare (e.g. two admins editing the same document at almost the same moment) — you avoid the overhead and blocking of locks entirely for the common case where no conflict happens, at the cost of occasionally needing to detect and retry a genuine conflict.</p>
<p><strong>Downside:</strong> under high contention, many transactions repeatedly fail and retry, potentially wasting more work than pessimistic locking would have (this is sometimes called "livelock" risk under extreme contention); requires every write path to consistently check and bump the version column, which is easy to forget in a large codebase.</p>
<h4>Decision framework</h4>
<table><tr><th>Signal</th><th>Choose</th></tr>
<tr><td>High contention, conflicts frequent, retry is expensive/user-visible</td><td>Pessimistic (<code>SELECT FOR UPDATE</code>)</td></tr>
<tr><td>Low contention, conflicts rare, most operations succeed on first try</td><td>Optimistic (version column)</td></tr>
<tr><td>Long-running "transaction" spanning user think-time (e.g. editing a form over several minutes)</td><td>Optimistic — you cannot hold a database lock across user think-time; that would serialize your entire user base</td></tr>
<tr><td>Short, latency-sensitive critical section (decrementing inventory at checkout)</td><td>Pessimistic, kept as brief as possible</td></tr>
</table>
<p>Most real applications use a mix: optimistic locking (version columns) for user-facing edit flows, pessimistic locking for tight, short, high-value critical sections like payment processing or inventory decrements.</p>`, difficulty: 'medium', tags: ['concurrency', 'optimistic-locking', 'pessimistic-locking'] },
      { id: 'sql-45', q: 'How do transactions work in application code? Explain BEGIN/COMMIT/ROLLBACK and savepoints.', a: `<p>A transaction groups multiple statements into one atomic unit. In application code, this is almost always wrapped explicitly rather than relying on each statement auto-committing individually (the default outside an explicit transaction).</p>
<pre><code>BEGIN;  -- or START TRANSACTION

UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;

COMMIT;  -- both changes become permanent and visible to other transactions
-- or: ROLLBACK;  -- undo everything since BEGIN, as if it never happened</code></pre>
<h4>Typical application pattern (pseudocode)</h4>
<pre><code>const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [100, fromId]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [100, toId]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();  // return the connection to the pool either way
}</code></pre>
<p>The <code>try/catch/finally</code> shape matters: any error mid-transaction (a constraint violation, a network blip, an application-level exception) must trigger a <code>ROLLBACK</code> — otherwise the connection is left in an aborted-but-open transaction state, and in Postgres specifically, every subsequent statement on that connection will error until a rollback happens, which can look like a mysterious cascading failure if the connection is returned to a pool uncleaned.</p>
<h4>Savepoints</h4>
<p>A <strong>savepoint</strong> is a named point within a transaction that you can roll back to <em>without</em> aborting the whole transaction — useful for handling a partial failure within a larger unit of work.</p>
<pre><code>BEGIN;
  INSERT INTO orders (id, customer_id) VALUES (1, 100);

  SAVEPOINT before_discount;
  UPDATE orders SET total = total * 0.9 WHERE id = 1;  -- apply a discount
  -- suppose validation fails: discount code was invalid
  ROLLBACK TO SAVEPOINT before_discount;  -- undo just the discount, keep the order insert

  UPDATE orders SET total = 100 WHERE id = 1;  -- apply the correct, undiscounted total
COMMIT;  -- the order insert AND the corrected total are both committed</code></pre>
<p>Common real use: an ORM applying a batch of operations where one sub-step might legitimately fail and should be skipped/retried without discarding the whole batch, or nested transaction-like semantics in application frameworks that don't support true nested transactions (most databases don't — savepoints are the standard substitute).</p>
<h4>Practical guidance</h4>
<ul>
<li><strong>Keep transactions as short as possible</strong> — every statement inside holds locks and prevents WAL cleanup/vacuum progress; a transaction left open by an idle application bug (a very common production incident) can bloat the database and block other operations.</li>
<li><strong>Never do slow I/O (external API calls, sending emails) inside a database transaction</strong> — it holds locks and a connection for the duration of that external call, which is an availability risk if the external service is slow or down.</li>
<li><strong>Use connection pooling correctly</strong> — always release/return connections in a <code>finally</code> block so a thrown error doesn't leak a connection holding an open transaction.</li>
</ul>`, difficulty: 'medium', tags: ['transactions', 'savepoints', 'application-code'] }
    ]},
    { title: 'Practical & Advanced', questions: [
      { id: 'sql-46', q: 'Views vs materialized views — what is the difference, and when do you use each?', a: `<p>Both give you a saved, named query you can select from like a table — but they differ fundamentally in whether the data is computed on demand or stored.</p>
<table><tr><th></th><th>View</th><th>Materialized view</th></tr>
<tr><td>Storage</td><td>None — just a saved query definition</td><td>Physically stores the query's result set on disk</td></tr>
<tr><td>Freshness</td><td>Always current — re-executes the underlying query every time you select from it</td><td>Stale until explicitly refreshed — reflects data as of the last <code>REFRESH</code></td></tr>
<tr><td>Read performance</td><td>Same cost as running the underlying query directly (it's just a macro/alias)</td><td>Fast — reading pre-computed data, no recomputation</td></tr>
<tr><td>Write cost</td><td>None</td><td>Refresh cost — recomputing the full (or incremental) result</td></tr>
<tr><td>Use case</td><td>Simplifying/hiding complex query logic, restricting column/row access for security, giving a stable interface over a changing schema</td><td>Expensive aggregations/joins queried often, where slightly stale data is acceptable (dashboards, reports)</td></tr>
</table>
<pre><code>-- regular view: just saved SQL, always live
CREATE VIEW active_customers AS
SELECT id, name, email FROM customers WHERE status = 'active';

-- materialized view: computed once, stored, must be refreshed
CREATE MATERIALIZED VIEW monthly_revenue AS
SELECT DATE_TRUNC('month', created_at) AS month, SUM(total) AS revenue
FROM orders
GROUP BY DATE_TRUNC('month', created_at);

REFRESH MATERIALIZED VIEW monthly_revenue;                     -- blocks reads during refresh
REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_revenue;        -- Postgres: allows concurrent reads, requires a unique index on the view</code></pre>
<h4>Refresh strategies for materialized views</h4>
<ul>
<li><strong>Scheduled (cron/job queue):</strong> refresh every N minutes/hours — simplest, appropriate when a known staleness window is acceptable (e.g. an hourly sales dashboard).</li>
<li><strong>Triggered by writes:</strong> refresh (or increment) after relevant underlying data changes — fresher but more complex, and a naive full refresh on every write defeats the purpose if writes are frequent.</li>
<li><strong>Incremental materialized views</strong> (not natively in vanilla Postgres, but available via extensions or other databases): only recompute the delta rather than the whole result — the gold standard for expensive aggregations with frequent updates, though it's meaningfully harder to implement correctly.</li>
</ul>
<p><strong>Interview guidance:</strong> reach for a materialized view when you've confirmed (via <code>EXPLAIN ANALYZE</code>) that a query is genuinely expensive and run frequently, and the product can tolerate the staleness window your refresh schedule implies — it's a targeted performance tool, not a default choice, since every materialized view is another piece of state you must keep synchronized.</p>`, difficulty: 'medium', tags: ['views', 'materialized-views'] },
      { id: 'sql-47', q: 'Stored procedures and triggers — when should you use them, and what are the tradeoffs vs application logic?', a: `<h4>Stored procedures</h4>
<p>Precompiled routines stored and executed inside the database, callable by name, often accepting parameters and containing procedural logic (loops, conditionals) beyond plain SQL.</p>
<pre><code>CREATE OR REPLACE PROCEDURE transfer_funds(from_id INT, to_id INT, amount NUMERIC)
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE accounts SET balance = balance - amount WHERE id = from_id;
  UPDATE accounts SET balance = balance + amount WHERE id = to_id;
  IF (SELECT balance FROM accounts WHERE id = from_id) &lt; 0 THEN
    RAISE EXCEPTION 'Insufficient funds';
  END IF;
END;
$$;

CALL transfer_funds(1, 2, 100);</code></pre>
<h4>Triggers</h4>
<p>Procedures that fire automatically in response to a table event (<code>BEFORE</code>/<code>AFTER</code> <code>INSERT</code>/<code>UPDATE</code>/<code>DELETE</code>), without being explicitly called.</p>
<pre><code>CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION update_updated_at();</code></pre>
<h4>Arguments for</h4>
<ul>
<li><strong>Performance:</strong> logic runs inside the database process — no network round trip per statement, valuable for tight loops of many small operations.</li>
<li><strong>Atomicity guarantee:</strong> a stored procedure can't be "half-called" from a client that crashes mid-flow the way a multi-statement application transaction can leave a connection dangling.</li>
<li><strong>Enforced-everywhere invariants:</strong> a trigger maintaining <code>updated_at</code> or an audit log fires no matter which application, script, or ad-hoc console session writes to the table — even a raw <code>psql</code> session gets the behavior.</li>
</ul>
<h4>Arguments against (the dominant modern view for most application logic)</h4>
<ul>
<li><strong>Poor version control / testability:</strong> stored procedure logic often lives outside the application's normal code review, CI, and testing pipeline, and diffing/migrating procedural SQL changes is clunkier than reviewing a pull request in your primary language.</li>
<li><strong>Hidden business logic:</strong> a trigger silently mutating data on write is a common source of "why did this value change, I never wrote that code" debugging sessions — logic that isn't visible in the application codebase is logic developers forget exists.</li>
<li><strong>Harder to scale horizontally:</strong> heavy procedural logic runs on the database server, which is usually your hardest resource to scale — application-tier logic scales by adding stateless app servers instead.</li>
<li><strong>Vendor lock-in:</strong> PL/pgSQL, T-SQL, and PL/SQL are not portable across database engines.</li>
</ul>
<h4>Practical guidance</h4>
<p>Default to application-layer logic for business rules — it's testable, versioned, and reviewable alongside the rest of your codebase. Reach for triggers/procedures for narrow, mechanical, database-adjacent concerns that should apply universally regardless of caller: maintaining <code>updated_at</code> timestamps, enforcing an invariant no application code path should ever be allowed to bypass (e.g. append-only audit logging), or genuinely performance-critical bulk operations where round-trip latency dominates. Most teams today lean toward "thin database, smart application" — but "smart database, thin application" is a legitimate, deliberate architectural choice in some data-heavy domains (data warehousing, some financial systems), not simply wrong.</p>`, difficulty: 'medium', tags: ['stored-procedures', 'triggers'] },
      { id: 'sql-48', q: 'Explain the main constraint types: CHECK, DEFAULT, UNIQUE, and FOREIGN KEY with ON DELETE options.', a: `<p>Constraints are rules the database enforces automatically on every write, so invalid data becomes structurally impossible rather than a hope enforced only in application code.</p>
<pre><code>CREATE TABLE orders (
  id BIGSERIAL PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','shipped','cancelled')),
  total NUMERIC(10,2) NOT NULL CHECK (total &gt;= 0),
  coupon_code VARCHAR(20) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);</code></pre>
<ul>
<li><strong>CHECK:</strong> an arbitrary boolean expression that every row must satisfy — <code>total &gt;= 0</code> rejects negative order totals at the database level, independent of whichever application code path wrote the row.</li>
<li><strong>DEFAULT:</strong> the value used when an <code>INSERT</code> omits the column — <code>status</code> defaults to <code>'pending'</code>, <code>created_at</code> defaults to the current timestamp. Not a validation rule, purely a convenience/consistency mechanism.</li>
<li><strong>UNIQUE:</strong> no two rows may share the same value in that column (NULLs are exempt and can repeat, as covered in the PK/unique/FK question) — <code>coupon_code</code> being unique prevents the same code from being issued twice.</li>
<li><strong>FOREIGN KEY:</strong> <code>customer_id</code> must reference an existing row in <code>customers</code> — prevents orphaned references.</li>
</ul>
<h4>ON DELETE options for foreign keys</h4>
<table><tr><th>Option</th><th>Behavior when the referenced parent row is deleted</th><th>Use when</th></tr>
<tr><td><strong>CASCADE</strong></td><td>Automatically deletes the child rows too</td><td>Child rows have no independent meaning without the parent (e.g. deleting a post deletes its comments)</td></tr>
<tr><td><strong>SET NULL</strong></td><td>Sets the foreign key column to NULL on child rows</td><td>Child rows should survive but lose the association (e.g. deleting a user account leaves their comments intact but "unattributed")</td></tr>
<tr><td><strong>RESTRICT</strong> (or the database default, often equivalent to <code>NO ACTION</code>)</td><td>Blocks the delete entirely with an error if any child rows still reference the parent</td><td>Deleting the parent should be an explicit, deliberate decision requiring the child rows to be handled first (e.g. don't allow deleting an author who still has published posts)</td></tr>
<tr><td><strong>SET DEFAULT</strong></td><td>Sets the foreign key column to its declared default value</td><td>Rare — useful when there's a well-defined "fallback" parent row (e.g. reassign to a generic "deleted user" placeholder ID)</td></tr>
</table>
<p><strong>Choosing between them is a business-logic decision, not just a technical one</strong> — it should be made deliberately per relationship (see the blog schema design question for worked examples of each choice), and getting it wrong is a common source of either silent data loss (careless <code>CASCADE</code>) or confusing "why can't I delete this" errors in production (unexpected <code>RESTRICT</code>) that surface long after the schema was designed.</p>`, difficulty: 'easy', tags: ['constraints', 'foreign-key', 'check-constraint'] },
      { id: 'sql-49', q: 'How do you perform safe schema migrations for zero downtime? Specifically, how do you add a NOT NULL column to a large production table?', a: `<p>The core risk in migrations on a live, large table is <strong>long-held locks</strong> — a naive migration can hold an exclusive lock on a hot table for the entire duration of a slow operation, blocking all reads/writes and causing an outage, not just a slow deploy.</p>
<h4>Why "just add a NOT NULL column" is dangerous</h4>
<pre><code>-- DANGEROUS on a large, live table:
ALTER TABLE orders ADD COLUMN priority INT NOT NULL DEFAULT 0;</code></pre>
<p>In older Postgres versions (&lt;11) and in many MySQL configurations, this rewrites <em>every existing row</em> to populate the new column, while holding an exclusive lock (<code>ACCESS EXCLUSIVE</code> in Postgres) that blocks all reads and writes for the duration — on a 100M-row table, that could be minutes of total outage. (Postgres 11+ optimized the specific case of a constant <code>DEFAULT</code> to be instant metadata-only for non-generated defaults — but this optimization is version- and case-specific, so never assume it without checking your actual database version and the exact column type.)</p>
<h4>Safe multi-step pattern (works reliably across databases and versions)</h4>
<ol>
<li><strong>Add the column as nullable, no default (or a cheap default):</strong> <code>ALTER TABLE orders ADD COLUMN priority INT;</code> — this is typically a fast, metadata-only change.</li>
<li><strong>Backfill in small batches, in a separate process/migration script, not one giant transaction:</strong>
<pre><code>UPDATE orders SET priority = 0 WHERE priority IS NULL AND id BETWEEN 1 AND 10000;
-- repeat in batches, with a brief pause between batches to avoid saturating I/O and replication lag</code></pre>
</li>
<li><strong>Add the NOT NULL constraint as a separate step, using NOT VALID + VALIDATE where supported:</strong> Postgres lets you add a <code>CHECK (priority IS NOT NULL) NOT VALID</code> first (instant, doesn't scan existing rows) then <code>VALIDATE CONSTRAINT</code> separately (scans but only takes a lighter lock, and can run while the table remains readable/writable) — this avoids ever taking a long exclusive lock in one step. Postgres 12+ genuinely supports adding a real <code>NOT NULL</code> this way efficiently too, via the underlying CHECK-constraint machinery.</li>
<li><strong>Deploy application code that always writes a value for the new column</strong> before or alongside step 2, so no new rows land with a null value that the backfill would need to catch later.</li>
</ol>
<h4>Other zero-downtime migration principles</h4>
<ul>
<li><strong>Never rename or drop a column the running application still reads/writes</strong> — instead: add the new column, dual-write to both old and new in application code, backfill, migrate reads to the new column, then drop the old one once nothing references it — a multi-deploy "expand and contract" pattern.</li>
<li><strong>Adding an index on a large table:</strong> use <code>CREATE INDEX CONCURRENTLY</code> (Postgres) which builds the index without holding a write-blocking lock, at the cost of taking longer and needing a cleanup step if it fails partway.</li>
<li><strong>Set a lock timeout</strong> (<code>SET lock_timeout = '2s'</code>) before running migration DDL in production, so a migration that unexpectedly can't acquire its lock quickly (e.g. blocked behind a long-running query) fails fast and safely instead of queuing behind it and then itself blocking every subsequent query that piles up waiting on it.</li>
<li><strong>Test migrations against a production-sized dataset</strong> (or at least realistic row counts) in staging — a migration that's instant on a 100-row dev table can take 20 minutes and lock up production on a 500M-row table.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest signal here is naming the specific mechanism (<code>NOT VALID</code> + <code>VALIDATE CONSTRAINT</code>, <code>CREATE INDEX CONCURRENTLY</code>, batched backfills, expand-and-contract) rather than a vague "do it carefully" — this is one of the most common real-world senior-engineer interview questions precisely because it separates people who've caused a production incident from people who haven't yet.</p>`, difficulty: 'hard', tags: ['migrations', 'zero-downtime', 'schema-design'] },
      { id: 'sql-50', q: 'What is connection pooling, and why does it matter?', a: `<p>Opening a new database connection is expensive — it involves a TCP handshake, authentication, and (in Postgres specifically) forking an entire new backend process per connection, which costs several milliseconds to tens of milliseconds and a meaningful chunk of memory per connection. <strong>Connection pooling</strong> maintains a set of already-open, reusable connections that application code borrows and returns, instead of opening/closing a fresh connection per request.</p>
<h4>Why it matters</h4>
<ul>
<li><strong>Latency:</strong> reusing an existing connection avoids paying the handshake/auth cost on every request — this can be the difference between single-digit-millisecond and tens-of-milliseconds database access latency under load.</li>
<li><strong>Resource limits:</strong> databases have a hard cap on maximum concurrent connections (Postgres defaults to 100), and each connection consumes real memory on the server (several MB in Postgres, since each connection is its own OS process). A naive application opening a new connection per request can exhaust this limit under moderate load, causing new connection attempts to fail outright — a common cause of "database down" incidents that are actually "database connection limit reached."</li>
<li><strong>Fan-out risk:</strong> in a microservices/serverless architecture, if every one of 50 service instances (or worse, every Lambda invocation) opens its own pool of connections, you can exceed the database's total connection limit even though no single service is misbehaving — this is why serverless deployments often need an external pooler (PgBouncer, RDS Proxy) sitting between the many ephemeral compute instances and the database.</li>
</ul>
<h4>Where pooling happens</h4>
<table><tr><th>Layer</th><th>Example</th><th>Notes</th></tr>
<tr><td>Application-side library pool</td><td>Node <code>pg.Pool</code>, Java HikariCP, Python SQLAlchemy pool</td><td>Pools connections within a single application process/instance — simplest, but doesn't help across many instances</td></tr>
<tr><td>External connection pooler</td><td>PgBouncer, RDS Proxy, pgpool-II</td><td>Sits between many application instances and the database, multiplexing many client connections onto fewer real database connections — solves the fan-out problem</td></tr>
</table>
<h4>PgBouncer pooling modes, briefly</h4>
<ul>
<li><strong>Session pooling:</strong> a client keeps the same backend connection for its whole session — safest, but least connection reuse.</li>
<li><strong>Transaction pooling:</strong> the backend connection is returned to the pool as soon as a transaction ends, and can be reused by a different client's next transaction — much higher reuse, but breaks session-level features (advisory locks held outside a transaction, session-level temp tables, <code>SET</code> commands meant to persist across statements) since the underlying physical connection can change between transactions.</li>
<li><strong>Statement pooling:</strong> returns the connection after every single statement — highest reuse, most restrictive (no multi-statement transactions at all).</li>
</ul>
<p><strong>Practical guidance:</strong> always size the pool deliberately — a common mistake is setting the pool size far larger than the database can actually handle across all application instances combined (pool_size × instance_count &lt; database max_connections, with headroom for admin/migration connections), and a pool that's too small under-utilizes the database while one that's too large risks connection exhaustion during a traffic spike or a slow-query pile-up.</p>`, difficulty: 'medium', tags: ['connection-pooling', 'performance'] },
      { id: 'sql-51', q: 'How does SQL injection happen, and how do parameterized queries/prepared statements fix it? Show a vulnerable vs fixed example.', a: `<p><strong>SQL injection</strong> happens when untrusted user input is concatenated directly into a SQL query string, allowing an attacker to change the query's actual structure — not just its data — by injecting SQL syntax through an input field.</p>
<h4>Vulnerable code</h4>
<pre><code>// DO NOT DO THIS
const username = req.body.username;  // attacker-controlled input
const query = "SELECT * FROM users WHERE username = '" + username + "'";
db.query(query);</code></pre>
<p>If an attacker submits <code>username</code> as:</p>
<pre><code>' OR '1'='1</code></pre>
<p>the resulting query becomes:</p>
<pre><code>SELECT * FROM users WHERE username = '' OR '1'='1'</code></pre>
<p><code>'1'='1'</code> is always true, so this returns <em>every</em> row in the table — a classic authentication bypass (this exact payload has logged attackers into countless real login forms over the years). Worse payloads can exfiltrate other tables (<code>UNION SELECT</code> injections), or even modify/drop data:</p>
<pre><code>'; DROP TABLE users; --</code></pre>
<p>which, if the driver allows statement stacking, turns into <code>SELECT * FROM users WHERE username = ''; DROP TABLE users; --'</code> — the trailing <code>--</code> comments out the rest of the original query so it doesn't cause a syntax error.</p>
<h4>The fix: parameterized queries / prepared statements</h4>
<pre><code>// SAFE
const username = req.body.username;
const query = "SELECT * FROM users WHERE username = $1";  // Postgres placeholder syntax
db.query(query, [username]);</code></pre>
<p>With a parameterized query, the SQL text and the data are sent to the database <strong>separately</strong> — the database parses and compiles the query structure first (<code>WHERE username = $1</code>), and only afterward substitutes the parameter value as pure data, never as executable SQL syntax. Even if the attacker submits <code>' OR '1'='1</code>, it is treated as a literal string being compared against <code>username</code> — it cannot escape the string context to alter the query's structure, because the structure was already fixed before the value was ever substituted in.</p>
<h4>Why this is airtight (when used consistently)</h4>
<p>This isn't just "escaping special characters better" — it is architecturally impossible for a parameter value to change the query's shape, because the database driver and database engine never re-parse the query text after substitution. Escaping-based defenses (manually replacing quotes) are notoriously fragile and have historically been bypassed via encoding tricks, so parameterized queries are the industry-standard fix, not merely one option among several.</p>
<h4>What this does not protect against</h4>
<ul>
<li><strong>Dynamic identifiers</strong> (table/column names, <code>ORDER BY</code> direction) — parameters can only stand in for <em>values</em>, not for column/table names or SQL keywords. If a table name must be dynamic, validate it against a strict allowlist of known-safe names rather than interpolating user input directly.</li>
<li><strong>ORMs/query builders used incorrectly</strong> — most protect you by default, but virtually every ORM has an "escape hatch" for raw SQL (e.g. <code>.raw()</code>/<code>$queryRawUnsafe</code>) where naively concatenating input reintroduces the exact same vulnerability.</li>
<li><strong>Second-order injection</strong> — data safely stored via a parameterized query but later read and concatenated unsafely into a <em>different</em> query.</li>
</ul>
<p><strong>Defense in depth:</strong> use parameterized queries everywhere as the primary defense, apply least-privilege database accounts (the application's DB user should not have <code>DROP TABLE</code> permission if it never needs it), and validate/sanitize input as a secondary layer — but never rely on input validation alone as the fix, since it is much easier to miss an edge case in a blocklist than to simply never concatenate untrusted input into SQL text in the first place.</p>`, difficulty: 'hard', tags: ['sql-injection', 'security', 'parameterized-queries'] },
      { id: 'sql-52', q: 'ORMs vs raw SQL — what are the tradeoffs, and when do ORM-generated queries become a performance problem?', a: `<p>An <strong>ORM</strong> (Object-Relational Mapper — Sequelize, TypeORM, Prisma, ActiveRecord, Hibernate) lets you interact with the database using the host language's objects/methods instead of writing SQL strings directly.</p>
<h4>Arguments for ORMs</h4>
<ul>
<li><strong>Productivity:</strong> CRUD boilerplate, migrations, and model definitions are generated/managed for you; less repetitive SQL to hand-write.</li>
<li><strong>Type safety:</strong> modern ORMs (Prisma, Drizzle, TypeORM) generate types from the schema, catching column-name typos and type mismatches at compile time instead of at runtime.</li>
<li><strong>SQL injection protection by default:</strong> ORM query builders parameterize values automatically, removing an entire class of bugs junior developers are prone to introduce with hand-rolled string concatenation.</li>
<li><strong>Database portability:</strong> abstracts some dialect differences, though this benefit is often overstated — most teams never actually switch databases, and the abstraction can leak anyway (e.g. window function syntax, JSON operators differ across engines regardless of the ORM).</li>
</ul>
<h4>Arguments for raw SQL</h4>
<ul>
<li><strong>Full control and transparency:</strong> you see exactly what query executes and can optimize it directly with <code>EXPLAIN</code>, rather than reverse-engineering what the ORM generated.</li>
<li><strong>Access to database-specific power features:</strong> window functions, recursive CTEs, <code>LATERAL</code> joins, full-text search, and advanced indexing hints are often clunky, partially supported, or entirely unsupported through ORM query builders — many teams drop to raw SQL specifically for these cases.</li>
<li><strong>No abstraction tax:</strong> ORMs sometimes generate genuinely suboptimal SQL (unnecessary subqueries, over-fetching columns, poor join strategies) that a hand-written query would avoid.</li>
</ul>
<h4>Where ORM-generated queries become a real performance problem</h4>
<ul>
<li><strong>N+1 queries from lazy loading</strong> (covered in depth earlier) — by far the most common ORM performance bug, since lazy loading is often the framework default.</li>
<li><strong>Over-fetching:</strong> <code>SELECT *</code>-by-default behavior pulling every column (including large <code>TEXT</code>/<code>JSONB</code> columns you don't need) when only a couple of fields are actually used downstream.</li>
<li><strong>Inefficient generated joins:</strong> ORMs mapping a nested object-graph fetch (e.g. "get this order with its items and each item's product") can generate a single enormous multi-join query that fans out rows badly (see the multi-table join question's fan-out discussion), or the opposite extreme — many separate small queries — depending on the ORM's eager-loading strategy; neither is guaranteed optimal without tuning.</li>
<li><strong>Inability to express set-based operations efficiently:</strong> bulk updates/inserts expressed as a loop of individual ORM <code>.save()</code> calls instead of a single batched <code>INSERT ... ON CONFLICT</code> or bulk <code>UPDATE</code> — turns an O(1) database round trip into O(N).</li>
<li><strong>Hidden query cost at scale:</strong> a query that looks innocuous in ORM code (<code>Model.findAll({ include: [...] })</code>) can compile to a query plan that's fine at 100 rows and catastrophic at 10 million, and the abstraction makes it easy to not notice until production load reveals it.</li>
</ul>
<h4>Practical guidance</h4>
<p>Use the ORM for standard CRUD and simple relational fetches — it is a genuine productivity and safety win there. For anything performance-critical, analytics-heavy, or requiring a database-specific feature, drop to raw SQL (most ORMs support this escape hatch — <code>$queryRaw</code> in Prisma, <code>.query()</code> in Sequelize/TypeORM) while still using parameter binding to keep injection protection. Always verify what the ORM actually generates (enable query logging in development, or check with <code>EXPLAIN</code> in staging) rather than assuming the abstraction produced something reasonable — this is the single habit that most reliably prevents ORM-related production incidents.</p>`, difficulty: 'medium', tags: ['orm', 'raw-sql', 'performance'] }
    ]}
  ]
});
