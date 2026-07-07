window.QB = window.QB || [];
window.QB.push({
  id: 'nodejs', title: 'Node.js', icon: '🟢', order: 7,
  sections: [
    { title: 'Architecture & Fundamentals', questions: [
      { id: 'node-1', q: 'What is Node.js under the hood? Describe its core architecture.', a: `<p>Node.js is not a language or a framework — it is a C++ program that embeds Google's <strong>V8</strong> JavaScript engine and glues it to an async I/O library called <strong>libuv</strong>, plus a set of C++ bindings that expose OS capabilities (filesystem, network, DNS, crypto) to JavaScript.</p>
<ul>
<li><strong>V8:</strong> compiles and executes JavaScript. It provides the heap, garbage collector, and the call stack. V8 alone has no concept of "files" or "sockets" — it only knows JS semantics.</li>
<li><strong>libuv:</strong> a cross-platform C library that provides the event loop, a thread pool, and async wrappers around OS-specific I/O primitives (epoll on Linux, kqueue on macOS, IOCP on Windows). This is what lets a single JS thread issue non-blocking I/O.</li>
<li><strong>C++ bindings / Node API bindings:</strong> the glue layer (historically "node bindings", now largely through the N-API) that exposes libuv and other C/C++ functionality (like OpenSSL for crypto/TLS, zlib for compression, c-ares for DNS) as JS-callable functions.</li>
<li><strong>Node's JS standard library:</strong> \`fs\`, \`http\`, \`stream\`, etc. — written partly in JS, partly delegating to the bindings above.</li>
</ul>
<p>Mental model: <em>your JS code → Node's JS libs → C++ bindings → libuv → OS kernel</em>, and results flow back up through callbacks queued onto the event loop. Understanding this stack is why "single-threaded" is a half-truth (see the next question) and why some operations are cheap (network sockets, backed by OS async primitives) while others quietly consume a thread pool (file I/O, DNS lookups, some crypto).</p>
<p><strong>Interview insight:</strong> when asked "what is Node.js," resist the one-line "a JS runtime built on V8" answer — naming libuv and the thread pool immediately signals you understand why Node behaves the way it does under load, which is what senior interviewers are probing for.</p>` , difficulty: 'easy', tags: ['architecture', 'v8', 'libuv'] },

      { id: 'node-2', q: 'What does "Node.js is single-threaded" actually mean? Is the whole process single-threaded?', a: `<p>This phrase is technically imprecise and interviewers love to probe it. What is actually true:</p>
<ul>
<li>Your <strong>JavaScript execution</strong> runs on a single thread — the "main thread" — with a single call stack. Two pieces of your JS code never run concurrently; there is no data-race risk within JS itself.</li>
<li>The <strong>Node.js process</strong> is emphatically multi-threaded. libuv maintains a thread pool (default 4 threads, tunable via \`UV_THREADPOOL_SIZE\`) used for filesystem operations, DNS lookups (\`dns.lookup\`), and some crypto/zlib functions. V8 itself spins up background threads for garbage collection and JIT compilation. Additionally, \`worker_threads\` let you run actual parallel JS on separate V8 isolates with their own event loops.</li>
</ul>
<p>So the precise statement is: <strong>"Node.js executes your JavaScript on a single thread, but the runtime (V8 + libuv) uses multiple OS threads behind the scenes to make async I/O non-blocking."</strong></p>
<p>Why this matters practically: a CPU-bound synchronous loop (e.g., sorting a huge array, JSON.parsing a huge payload, a bcrypt hash computed synchronously) blocks the single JS thread and therefore blocks every other request being served by that process — there's no OS scheduler stepping in to give another "request" a turn, because there is no other JS thread to switch to. Contrast this with a Java/Go server where each request might get its own thread/goroutine and CPU-bound work in one request doesn't necessarily starve another.</p>
<p><strong>Interview insight:</strong> a strong answer distinguishes "the JS thread" from "the process," and immediately pivots to the implication — blocking that one thread with synchronous CPU work is the single biggest Node.js production anti-pattern, and the fix is offloading to \`worker_threads\`, a child process, or a native addon, not "just use async/await" (async/await doesn't parallelize CPU-bound synchronous code).</p>` , difficulty: 'medium', tags: ['event-loop', 'threading', 'architecture'] },

      { id: 'node-3', q: 'Why is Node.js well-suited for I/O-bound workloads but poorly suited for CPU-bound ones?', a: `<p>Node's concurrency model is <strong>single-threaded event loop + non-blocking I/O</strong>, not <strong>multi-threaded preemptive scheduling</strong>. That single design choice explains both its strength and its weakness.</p>
<p><strong>I/O-bound (Node's sweet spot):</strong> a typical web server spends most of its time waiting — waiting for a database query, waiting for a downstream HTTP call, waiting for a file read. In a thread-per-request model (e.g., classic Java servlets), each waiting request ties up an entire OS thread (megabytes of stack, context-switch overhead) doing nothing. Node instead issues the I/O request to libuv/the OS, immediately frees the JS thread to handle other requests, and only comes back via a callback/promise when the data is ready. One thread can therefore juggle tens of thousands of concurrent connections (the C10K solution) because idle waiting costs almost nothing.</p>
<p><strong>CPU-bound (Node's weak spot):</strong> if a request needs to do heavy synchronous computation — image resizing, large JSON transformation, cryptographic hashing, complex regex — that computation occupies the single JS thread for its entire duration. No other request's JS can run until it finishes, so p99 latency for every concurrent user spikes. A multi-threaded runtime would instead schedule that CPU work on a separate thread/core while other requests proceed.</p>
<pre><code>// Bad: blocks the event loop for ~seconds under load
app.get('/hash', (req, res) =&gt; {
  const hash = crypto.pbkdf2Sync(req.query.pw, 'salt', 100000, 64, 'sha512');
  res.send(hash.toString('hex'));
});

// Better: pbkdf2 (non-Sync) offloads to the libuv thread pool
app.get('/hash', (req, res) =&gt; {
  crypto.pbkdf2(req.query.pw, 'salt', 100000, 64, 'sha512', (err, hash) =&gt; {
    res.send(hash.toString('hex'));
  });
});</code></pre>
<p>For genuinely heavy CPU work, the real fix is \`worker_threads\` (parallel JS execution) or offloading to another service/language entirely.</p>
<p><strong>Interview insight:</strong> be ready to name concrete mitigations — chunking work with \`setImmediate\` between chunks, moving to \`worker_threads\`, or horizontal scaling with \`cluster\` — because "just don't do CPU work in Node" is rarely a real-world option.</p>` , difficulty: 'easy', tags: ['performance', 'architecture', 'cpu-bound'] },

      { id: 'node-4', q: 'Explain V8 basics relevant to Node: JIT compilation and the heap.', a: `<p>V8 is a JIT (Just-In-Time) compiling engine, not a pure interpreter, and understanding its pipeline explains a lot of Node performance folklore.</p>
<p><strong>Compilation pipeline:</strong></p>
<ul>
<li><strong>Ignition</strong> — V8's interpreter. It parses JS to bytecode quickly (fast startup) and starts executing immediately.</li>
<li><strong>Sparkplug</strong> — a fast non-optimizing baseline compiler that turns bytecode into machine code quickly, filling the gap between pure interpretation and full optimization.</li>
<li><strong>Maglev / TurboFan</strong> — optimizing compilers. V8 profiles running code ("hot" functions called many times with stable argument shapes) and recompiles them into highly optimized machine code, using assumptions like consistent object shapes (hidden classes) and monomorphic call sites.</li>
<li><strong>Deoptimization:</strong> if a "hot" function's assumptions break (e.g., a function is suddenly called with an object of a different shape, or a variable's type changes), V8 throws away the optimized code and falls back to the interpreter, then re-optimizes. Repeated deopt/reopt cycles ("deopt loops") are a real performance killer.</li>
</ul>
<p><strong>The heap:</strong> V8 manages its own garbage-collected heap, historically capped by default (~2GB for old space on 64-bit, configurable via \`--max-old-space-size\`) independent of the machine's physical memory — a classic Node gotcha ("why does my container with 16GB RAM still OOM?"). The heap is generational:</p>
<ul>
<li><strong>Young/new generation (Scavenger, "minor GC"):</strong> small, fast, collected frequently — most objects die young.</li>
<li><strong>Old generation ("major GC" / mark-sweep-compact):</strong> objects that survive multiple scavenges get promoted here; collection is more expensive and can cause visible pauses ("stop-the-world" GC), which on the single JS thread means dropped event-loop throughput.</li>
</ul>
<p>Practical implications: keep object shapes consistent (don't add/delete properties dynamically after creation), avoid unnecessary closures capturing large scopes, and be aware that a large old-generation heap means longer (if less frequent) GC pauses.</p>
<p><strong>Interview insight:</strong> mentioning hidden classes / inline caches and deoptimization signals real V8 depth — most candidates stop at "V8 compiles JS to machine code."</p>` , difficulty: 'medium', tags: ['v8', 'performance', 'gc'] },

      { id: 'node-5', q: 'How does Node resolve a module when you call require("foo")?', a: `<p>Node's CommonJS resolution algorithm (the "require algorithm") follows a strict, well-defined order. For \`require('foo')\` from a file at \`/app/src/index.js\`:</p>
<ol>
<li><strong>Core module check:</strong> if \`foo\` matches a built-in module name (\`fs\`, \`path\`, \`http\`, ...), that is returned immediately — core modules always win and cannot be shadowed by \`node_modules\`.</li>
<li><strong>Relative/absolute path:</strong> if the specifier starts with \`./\`, \`../\`, or \`/\`, Node resolves it as a file path directly: tries the exact file, then \`file.js\`, \`file.json\`, \`file.node\`, then as a directory (looks for a \`package.json\` \`"main"\` field, or \`index.js\`).</li>
<li><strong>Bare specifier (\`foo\`, not a core module):</strong> Node walks up the directory tree from the requiring file, checking \`node_modules\` at each level: \`/app/src/node_modules/foo\`, then \`/app/node_modules/foo\`, then \`/node_modules/foo\`, stopping at the filesystem root. This is why installing a package once at the project root makes it \`require\`-able from any nested file — and why duplicate versions can exist nested inside sub-dependencies' own \`node_modules\`.</li>
<li>Inside a resolved package directory, Node reads \`package.json\`: modern packages use the \`"exports"\` field to explicitly whitelist which subpaths are importable (blocking deep-import reach-arounds); older packages fall back to \`"main"\` (defaulting to \`index.js\`).</li>
</ol>
<p>Node also caches resolved modules in \`require.cache\` keyed by absolute resolved path — a second \`require('foo')\` anywhere in the app returns the exact same (already-executed) module object, which is why module-level state behaves like a singleton and why circular requires can return partially-populated \`exports\` objects.</p>
<pre><code>console.log(require.resolve('lodash'));
// /app/node_modules/lodash/lodash.js
console.log(Object.keys(require.cache).length); // grows as you require more</code></pre>
<p><strong>Interview insight:</strong> mention that ESM resolution (import) is different — it's URL-based, requires explicit file extensions, and is asynchronous/spec-driven (see the CJS vs ESM question) — conflating the two resolution algorithms is a common mistake.</p>` , difficulty: 'easy', tags: ['modules', 'commonjs', 'require'] },

      { id: 'node-6', q: 'What is the "module wrapper function" and why does Node use it?', a: `<p>Before executing any CommonJS file, Node wraps its source text in a function, roughly:</p>
<pre><code>(function(exports, require, module, __filename, __dirname) {
  // your file's actual code lives here
});</code></pre>
<p>This single mechanism explains several things that otherwise look like "magic" in every CommonJS file:</p>
<ul>
<li><strong>Module scope, not global scope:</strong> variables and functions you declare at the top level of a file don't leak onto the global object — they're just local variables of the wrapper function. This is why two files can both declare \`const path = ...\` without colliding.</li>
<li><strong>Where \`require\`, \`module\`, \`exports\`, \`__filename\`, \`__dirname\` come from:</strong> they are not globals at all — they're parameters injected into every module's wrapper function call, which is why they differ per file (\`__dirname\` is correct for each file) despite looking like ambient globals.</li>
<li><strong>Why \`exports\` reassignment doesn't work but \`module.exports\` does:</strong> \`exports\` is just a local variable that initially points to the same object as \`module.exports\`. Reassigning \`exports = {...}\` only repoints the local variable, not what \`module.exports\` returns to the caller. Mutating it (\`exports.foo = bar\`) works because both names still reference the same object.</li>
</ul>
<pre><code>// this WORKS - mutates the shared object
exports.add = (a, b) =&gt; a + b;

// this does NOT export anything useful -
// only rebinds the local 'exports' variable
exports = { add: (a, b) =&gt; a + b };

// this WORKS - replaces what module.exports actually points to
module.exports = { add: (a, b) =&gt; a + b };</code></pre>
<p>Node compiles and caches this wrapper via the internal \`Module.wrap()\` function, then runs it with V8's \`vm\` machinery, passing in the resolved \`require\` (bound to the current module for relative resolution), a fresh \`module\` object, and computed \`__filename\`/\`__dirname\`.</p>
<p><strong>Interview insight:</strong> this is one of the most common "explain X" trick questions because it unifies three separate beginner confusions (scoping, exports vs module.exports, where __dirname comes from) into one mechanism — naming the wrapper function shows you understand the "why," not just the "what."</p>` , difficulty: 'easy', tags: ['modules', 'commonjs'] },

      { id: 'node-7', q: 'Compare CommonJS and ESM in Node.js: interop, default exports, and top-level await.', a: `<p>Node supports both module systems, but they have fundamentally different loading semantics, and mixing them is a major source of production bugs.</p>
<table><tr><th></th><th>CommonJS (CJS)</th><th>ESM</th></tr>
<tr><td>File signal</td><td>\`.js\` (default) or \`.cjs\`, or \`"type": "commonjs"\`</td><td>\`.mjs\`, or \`"type": "module"\` in package.json</td></tr>
<tr><td>Loading</td><td>Synchronous, on \`require()\` call</td><td>Asynchronous, resolved/linked before execution</td></tr>
<tr><td>Resolution</td><td>Node's algorithm, extensions optional</td><td>URL-based, explicit extensions required</td></tr>
<tr><td>Top-level await</td><td>Not supported</td><td>Supported natively</td></tr>
<tr><td>\`this\` at top level</td><td>\`module.exports\`</td><td>\`undefined\`</td></tr>
<tr><td>\`__dirname\`/\`__filename\`</td><td>Available</td><td>Not available (use \`import.meta.url\` + \`fileURLToPath\`)</td></tr>
</table>
<p><strong>Interop — importing CJS from ESM:</strong> works well. \`import cjsModule from 'cjs-pkg'\` gives you \`module.exports\` as the default export. Node also attempts "named export detection" via static analysis (cjs-module-lexer) so \`import { foo } from 'cjs-pkg'\` often works if \`foo\` is a statically-analyzable property assignment on \`module.exports\`.</p>
<p><strong>Interop — requiring ESM from CJS:</strong> historically impossible synchronously, because \`require()\` is sync but ESM loading is async. You had to use a dynamic \`import()\` (which returns a Promise) from CJS. Newer Node versions added experimental synchronous \`require(esm)\` support, but relying on it in older/production LTS versions is risky — the safe, portable answer is: <em>CJS cannot synchronously require a "pure ESM-only" package; use dynamic import().</em></p>
<pre><code>// CJS file requiring an ESM-only package
async function main() {
  const { default: chalk } = await import('chalk');
  console.log(chalk.green('hi'));
}
main();</code></pre>
<p><strong>Default exports:</strong> CJS has no real "default export" concept — \`module.exports = fn\` just replaces the whole exports object, and ESM tooling interprets that as \`.default\` when imported. This asymmetry (one export system has a true default, the other simulates it) is the root cause of most "why is my import undefined" bugs when mixing systems.</p>
<p><strong>Top-level await:</strong> only valid in ESM. It lets a module suspend the entire module graph's evaluation until a promise settles (e.g., \`const config = await loadConfig()\` at module scope) — useful for async initialization, but it can slow down app startup if used carelessly deep in a dependency graph, since sibling imports wait for it too.</p>
<p><strong>Interview insight:</strong> a senior-level answer volunteers that \`package.json#exports\` with conditional \`"import"\`/\`"require"\` keys is how library authors ship dual CJS+ESM builds, and that getting this wrong causes the notorious "ERR_REQUIRE_ESM" error.</p>` , difficulty: 'hard', tags: ['modules', 'esm', 'commonjs'] },

      { id: 'node-8', q: 'What are Node.js global objects, and how do they differ from browser globals?', a: `<p>Node exposes a set of objects available in every module without importing them, but the set is different from — and smaller than — the browser's \`window\`-based globals.</p>
<ul>
<li><strong>\`global\`</strong> — the Node equivalent of the browser's \`window\`, the top-level object. Unlike the browser, top-level \`var\`/function declarations in a CommonJS module do NOT attach to \`global\` (because of the module wrapper — see node-6); you must explicitly do \`global.foo = ...\`.</li>
<li><strong>\`process\`</strong> — no browser equivalent; exposes the running Node process (env, argv, exit codes, signals — see node-9).</li>
<li><strong>\`console\`</strong> — same API shape as the browser but writes to stdout/stderr streams, not a devtools panel.</li>
<li><strong>\`setTimeout\`/\`setInterval\`/\`setImmediate\`/\`queueMicrotask\`</strong> — timers exist in both environments, but \`setImmediate\` is Node-only (no browser equivalent), and Node's timer functions return a \`Timeout\` object (with \`.ref()\`/\`.unref()\`) rather than a plain numeric id.</li>
<li><strong>\`Buffer\`</strong> — Node-only global for binary data (see node-10); browsers use \`ArrayBuffer\`/\`Uint8Array\` and have no \`Buffer\`.</li>
<li><strong>\`__dirname\`/\`__filename\`</strong> — CJS-only (not real globals, injected per-module — see node-6), absent in ESM and absent in browsers entirely (no filesystem concept).</li>
<li><strong>\`module\`/\`exports\`/\`require\`</strong> — CJS module-wrapper injections, not real globals, no browser equivalent (browsers use \`import\`/\`export\` only).</li>
</ul>
<p>Notably absent from Node (unlike the browser): \`window\`, \`document\`, \`localStorage\`, \`fetch\` (added natively only in modern Node ≥18, previously required a polyfill like \`node-fetch\`), and no rendering-related globals like \`requestAnimationFrame\`.</p>
<pre><code>// Node
console.log(typeof window);      // undefined
console.log(typeof global);      // object
console.log(typeof process);     // object

// Browser
console.log(typeof window);      // object
console.log(typeof global);      // undefined (unless polyfilled)</code></pre>
<p><strong>Interview insight:</strong> a good answer notes that \`globalThis\` was standardized precisely to give a runtime-agnostic reference (works as \`window\` in browsers, \`global\` in Node) — useful when writing isomorphic code.</p>` , difficulty: 'easy', tags: ['globals', 'fundamentals'] },

      { id: 'node-9', q: 'Describe the Node.js process object: argv, env, and exit codes.', a: `<p>\`process\` is Node's window into the currently running OS process. Key surfaces:</p>
<p><strong>\`process.argv\`</strong> — an array of command-line arguments. Index 0 is always the path to the \`node\` executable, index 1 is the path to the script being run, and index 2+ are user-supplied arguments.</p>
<pre><code>// node script.js --port=3000 verbose
console.log(process.argv);
// ['/usr/bin/node', '/app/script.js', '--port=3000', 'verbose']
const userArgs = process.argv.slice(2);</code></pre>
<p><strong>\`process.env\`</strong> — a plain object snapshot of environment variables (all values are strings, even booleans/numbers — a classic bug source: \`if (process.env.DEBUG)\` is truthy even when \`DEBUG=false\`, because \`"false"\` is a non-empty string). Used for config/secrets (\`process.env.DATABASE_URL\`), and commonly gated by \`NODE_ENV\` (\`'development'\`/\`'production'\`/\`'test'\`) which many libraries (Express, React) key optimizations and logging verbosity off of. Mutating \`process.env.X = 'y'\` at runtime does update the child process's environment (and is inherited by spawned children), but does not affect the parent shell.</p>
<p><strong>Exit codes</strong> — every process ends with a numeric exit code the OS/shell can inspect (\`echo $?\`):</p>
<ul>
<li><strong>0</strong> — success (default when the event loop simply has nothing left to do).</li>
<li><strong>1</strong> — generic uncaught exception (Node's default when an error escapes all handlers).</li>
<li><strong>Other conventions:</strong> 2 (misuse of shell builtins), 130 (terminated by Ctrl+C/SIGINT), 137 (killed, often OOM-killed by SIGKILL — common in containers hitting a memory limit).</li>
</ul>
<pre><code>process.exitCode = 1;      // preferred: lets pending I/O flush, then exits with code 1
// vs
process.exit(1);           // forceful: exits immediately, can truncate unflushed stdout/streams!</code></pre>
<p>Other frequently used members: \`process.on('SIGTERM', ...)\` for graceful shutdown, \`process.cwd()\`, \`process.pid\`, \`process.version\`, \`process.memoryUsage()\`, \`process.hrtime.bigint()\` for high-resolution timing, and \`process.nextTick()\` (covered in depth in the event loop section).</p>
<p><strong>Interview insight:</strong> mention preferring \`process.exitCode = n\` over \`process.exit(n)\` in most code — forcing an immediate exit can cut off in-flight writes to stdout, log files, or open sockets before they flush.</p>` , difficulty: 'easy', tags: ['process', 'fundamentals'] },

      { id: 'node-10', q: 'Why does Node.js have a Buffer type? How does it differ from typed arrays, and what encodings does it support?', a: `<p>Buffer predates typed arrays' prominence in JS engines and exists because Node needed to work with raw binary data (files, TCP sockets, TLS, compression) at a time when JavaScript in general only had text (UTF-16 strings) and numbers. A \`Buffer\` is a fixed-length chunk of raw memory outside the V8 heap (for larger allocations) that lets Node move bytes between the filesystem/network and JS without expensive encoding round-trips for every operation.</p>
<p><strong>Relationship to typed arrays:</strong> modern \`Buffer\` is actually a subclass of \`Uint8Array\` (since Node 4+), so it's fully typed-array-compatible (works with \`ArrayBuffer\`, can be passed to APIs expecting \`Uint8Array\`) but adds Node-specific convenience methods that plain typed arrays lack: \`.toString(encoding)\`, \`.write(string, encoding)\`, \`Buffer.concat()\`, \`Buffer.compare()\`, and direct string encoding/decoding helpers.</p>
<table><tr><th>Buffer</th><th>Typed Array (Uint8Array etc.)</th></tr>
<tr><td>Node-specific, subclass of Uint8Array</td><td>Standard JS/browser API</td></tr>
<tr><td>Built-in string encode/decode methods</td><td>Needs \`TextEncoder\`/\`TextDecoder\`</td></tr>
<tr><td>\`Buffer.allocUnsafe()\` skips zero-filling for speed</td><td>Always zero-initialized</td></tr>
<tr><td>Pooled allocation for small buffers (&lt;4KB, shares an internal ArrayBuffer)</td><td>No pooling</td></tr>
</table>
<p><strong>Encodings</strong> supported by \`.toString(enc)\`/\`Buffer.from(str, enc)\`: \`'utf8'\` (default, variable-width Unicode), \`'ascii'\`, \`'utf16le'\`/\`'ucs2'\`, \`'base64'\` and \`'base64url'\` (common for tokens/binary-in-JSON), \`'hex'\` (common for hashes), and \`'latin1'\`/\`'binary'\`.</p>
<pre><code>const buf = Buffer.from('hello', 'utf8');
console.log(buf);              // &lt;Buffer 68 65 6c 6c 6f&gt;
console.log(buf.toString('hex'));    // 68656c6c6f
console.log(buf.toString('base64')); // aGVsbG8=
console.log(buf.length);       // 5 (bytes, not JS string chars - matters for multi-byte UTF-8!)

// allocUnsafe is fast but may contain old memory - must overwrite fully before reading
const fast = Buffer.allocUnsafe(10);
fast.fill(0); // zero it if you can't guarantee full overwrite</code></pre>
<p><strong>Interview insight:</strong> a strong point to raise is that \`buf.length\` is byte length, not character count — \`Buffer.from('é').length\` is 2 (UTF-8 multi-byte) while \`'é'.length\` is 1, a frequent source of off-by-one bugs when truncating strings by byte length for storage limits.</p>` , difficulty: 'medium', tags: ['buffer', 'binary', 'fundamentals'] }
    ]},

    { title: 'Event Loop & libuv (Flagship)', questions: [
      { id: 'node-11', q: 'What is libuv, and what exactly does it provide to Node.js?', a: `<p>libuv is a cross-platform C library, originally extracted from Node.js, that provides the asynchronous I/O foundation Node is built on. It abstracts over very different OS-level async I/O mechanisms behind one consistent API:</p>
<table><tr><th>OS</th><th>Async I/O primitive libuv wraps</th></tr>
<tr><td>Linux</td><td>epoll</td></tr>
<tr><td>macOS/BSD</td><td>kqueue</td></tr>
<tr><td>Windows</td><td>IOCP (I/O Completion Ports)</td></tr>
</table>
<p>Concretely, libuv provides four things Node depends on:</p>
<ul>
<li><strong>The event loop itself</strong> — the six-phase loop (timers, pending callbacks, idle/prepare, poll, check, close) that repeatedly checks for completed async work and runs the associated JS callbacks.</li>
<li><strong>Non-blocking network I/O</strong> — TCP/UDP sockets are handled by the OS's native async notification system (epoll/kqueue/IOCP) with no dedicated thread per connection; this is what lets Node hold tens of thousands of open sockets cheaply.</li>
<li><strong>A thread pool</strong> (default size 4) for operations that have no good async OS primitive on most platforms — filesystem operations, DNS lookups via \`dns.lookup\`, and some CPU-heavy crypto/zlib functions. These are made "async-looking" from JS by doing the actual blocking work on a background thread and firing a callback on the main loop when done.</li>
<li><strong>Cross-platform abstractions</strong> for things like child processes, signal handling, and high-resolution timers, so the same Node code behaves consistently on Linux/macOS/Windows.</li>
</ul>
<p>Architecturally: <em>your JS → Node bindings → libuv → OS kernel (epoll/kqueue/IOCP) or libuv's thread pool</em>. The event loop lives entirely in libuv (implemented in C); V8 just executes the JS callbacks that the loop decides to run, one at a time, on the single JS thread.</p>
<p><strong>Interview insight:</strong> the single most important thing to communicate is that libuv is <em>not</em> a thread-pool library — the thread pool is only one of several mechanisms it provides, and network I/O deliberately avoids it in favor of OS-native async notification, which is why sockets scale so much better than, say, thousands of concurrent \`fs.readFile\` calls (see node-17).</p>` , difficulty: 'medium', tags: ['libuv', 'event-loop', 'architecture'] },

      { id: 'node-12', q: 'List the six phases of the Node.js event loop in exact order and describe what runs in each.', a: `<p>Each full iteration of the event loop is called a "tick" and moves through six phases in this fixed order, looping back to the top when it completes phase six (subject to conditions that can end the loop early, like no more pending handles):</p>
<table><tr><th>#</th><th>Phase</th><th>What runs here</th></tr>
<tr><td>1</td><td>timers</td><td>Callbacks scheduled by \`setTimeout()\`/\`setInterval()\` whose threshold has elapsed</td></tr>
<tr><td>2</td><td>pending callbacks</td><td>I/O callbacks deferred from the previous loop iteration — e.g., certain TCP errors like \`ECONNREFUSED\` on some platforms</td></tr>
<tr><td>3</td><td>idle, prepare</td><td>Internal-only, used by libuv itself for housekeeping — not exposed to user JS in practice</td></tr>
<tr><td>4</td><td>poll</td><td>Retrieves new I/O events (file/network callbacks fire here); may block here waiting for events if nothing else is scheduled</td></tr>
<tr><td>5</td><td>check</td><td>\`setImmediate()\` callbacks run here, always immediately after the poll phase</td></tr>
<tr><td>6</td><td>close callbacks</td><td>e.g., \`socket.on('close', ...)\`, cleanup for abruptly-closed handles</td></tr>
</table>
<p>Critically, \`process.nextTick()\` and resolved Promise \`.then()\` microtasks are <strong>not one of the six phases</strong> — they form a separate microtask queue that is fully drained <em>between every single callback</em>, not just between phases (see node-14). So the real execution unit is: run one callback → drain nextTick queue → drain microtask queue → run next callback → drain queues again → ... and so on, both within a phase and between phases.</p>
<pre><code>setTimeout(() =&gt; console.log('timer'), 0);
setImmediate(() =&gt; console.log('immediate'));
process.nextTick(() =&gt; console.log('nextTick'));
Promise.resolve().then(() =&gt; console.log('promise'));
console.log('sync');

// Output:
// sync
// nextTick
// promise
// timer        (order vs immediate depends on context - see node-16)
// immediate</code></pre>
<p><strong>Interview insight:</strong> most candidates can recite "timers, poll, check" but forget "pending callbacks" and "close callbacks" exist at all, or wrongly claim nextTick/microtasks are "phase 0" — being precise that they interleave between every callback (not just once per phase) is what separates a memorized answer from real understanding.</p>` , difficulty: 'hard', tags: ['event-loop', 'libuv', 'phases'] },

      { id: 'node-13', q: 'What exactly happens in the poll phase, and how does its blocking/timeout behavior work?', a: `<p>The poll phase is the workhorse of the event loop — it does two things: (1) calculates how long it should block waiting for I/O events, and (2) processes events in its queue (mostly I/O callbacks: completed \`fs\` operations, incoming network data, connection events).</p>
<p><strong>Behavior when poll queue is not empty:</strong> the loop synchronously executes callbacks in that queue until it's empty or a system-dependent hard limit is reached, to avoid starving the rest of the loop's phases.</p>
<p><strong>Behavior when poll queue is empty</strong> — this is where the "should I block, and for how long" logic lives:</p>
<ul>
<li>If \`setImmediate()\` callbacks are scheduled, the loop does <strong>not</strong> block in poll — it ends the poll phase immediately and proceeds to the check phase to run them.</li>
<li>Else if there are timers whose threshold has already elapsed, the loop wraps back to the timers phase to run them (it doesn't wait needlessly in poll if there's real work due).</li>
<li>Else if there are no timers pending at all and no immediates, poll <strong>blocks</strong> (sleeps) waiting for new I/O events to arrive — this is where an idle Node process spends virtually all its time, consuming ~0% CPU.</li>
<li>Otherwise (timers exist but haven't elapsed yet), poll blocks for at most the time remaining until the nearest timer threshold, then moves on so the timers phase can run on schedule.</li>
</ul>
<p>This "block with a computed timeout" design is exactly why \`setTimeout\`'s delay is a <em>minimum</em>, never a guarantee — if poll is busy processing a long queue of I/O callbacks, or GC pauses the thread, or the previous phase's synchronous JS took a while, the timer fires late. Node does not preempt running JS to honor a timer deadline.</p>
<pre><code>const start = Date.now();
setTimeout(() =&gt; {
  console.log('fired after', Date.now() - start, 'ms');
}, 100);

// simulate a slow poll/synchronous block
const busyUntil = Date.now() + 300;
while (Date.now() &lt; busyUntil) {} // blocks everything, including the loop itself

// Output: "fired after ~300ms" (not 100ms) - the timer waited
// behind the synchronous block before the loop could even check it</code></pre>
<p><strong>Interview insight:</strong> tie this back to production monitoring — "event loop lag" tools work by scheduling a timer for a known short delay and measuring how much longer it actually took; consistent overage indicates the poll/other phases are being starved by long-running synchronous or I/O-heavy work (see node-24).</p>` , difficulty: 'hard', tags: ['event-loop', 'libuv', 'poll-phase'] },

      { id: 'node-14', q: 'How do process.nextTick and the microtask (Promise) queue relate to the event loop, and in what order do they drain?', a: `<p>Neither \`process.nextTick()\` nor Promise callbacks are part of the six libuv phases. They live in two separate queues that are processed <strong>after the currently executing operation completes, and before the event loop is allowed to continue to the next phase or the next callback within a phase</strong>.</p>
<p><strong>Order between the two queues:</strong> at each drain point, Node fully empties the \`process.nextTick\` queue <em>first</em>, and only then drains the Promise microtask queue. If a nextTick callback itself schedules another nextTick, that new one is also processed before moving to microtasks — nextTick queue draining is fully recursive/exhaustive before microtasks even get a look-in.</p>
<pre><code>process.nextTick(() =&gt; {
  console.log('nextTick 1');
  process.nextTick(() =&gt; console.log('nextTick 2 (nested)'));
});
Promise.resolve().then(() =&gt; console.log('promise 1'));

// Output:
// nextTick 1
// nextTick 2 (nested)   -- nextTick queue fully drains, including nested ones, before promise
// promise 1</code></pre>
<p><strong>When do these queues drain?</strong> after every single callback returns to the event loop's control — not just once per phase. So within, say, the timers phase running three separate \`setTimeout\` callbacks, the nextTick+microtask queues are drained three separate times, once after each callback, before the next timer callback runs. This is why interleaving async code with synchronous \`.then()\` chains can produce deeply nested-looking execution orders.</p>
<p><strong>nextTick starvation:</strong> because nextTick queue draining is exhaustive (it keeps processing newly-added nextTicks before moving on), a nextTick callback that recursively schedules another nextTick <em>forever</em> will starve the entire event loop — no I/O, no timers, no close callbacks will ever run, because the loop never gets past "drain nextTick queue."</p>
<pre><code>function starve() {
  process.nextTick(starve); // never yields back to the event loop!
}
starve();
setTimeout(() =&gt; console.log('never runs'), 0); // starved forever</code></pre>
<p><strong>Interview insight:</strong> this starvation risk is exactly why the general guidance is "use \`process.nextTick\` sparingly and only for genuinely necessary same-tick ordering (like emitting an error asynchronously right after construction)" — for general async deferral, \`setImmediate\` or a resolved Promise is safer because it doesn't recursively block the loop.</p>` , difficulty: 'hard', tags: ['event-loop', 'nexttick', 'microtasks'] },

      { id: 'node-15', q: 'Give the full ordering of process.nextTick, queueMicrotask, Promise.then, setTimeout(fn, 0), and setImmediate when all are scheduled together at the top level.', a: `<p>At the top level of a script (not inside an I/O callback — that distinction matters, see node-16), the precedence is:</p>
<ol>
<li>All synchronous code runs to completion first.</li>
<li>\`process.nextTick\` queue drains completely (including any nextTicks scheduled by other nextTicks).</li>
<li>Microtask queue drains completely — \`queueMicrotask()\` callbacks and \`Promise.then/catch/finally\` callbacks, in the order they were queued (nextTick and Promise microtasks are technically two distinct queues in Node's implementation, but nextTick always fully drains first).</li>
<li>The event loop proceeds into its phases. \`setTimeout(fn, 0)\` (actually clamped to a 1ms minimum) callbacks run in the <strong>timers</strong> phase; \`setImmediate\` callbacks run in the <strong>check</strong> phase, which comes later in the same loop iteration.</li>
</ol>
<pre><code>console.log('1: sync');

setTimeout(() =&gt; console.log('2: setTimeout'), 0);
setImmediate(() =&gt; console.log('3: setImmediate'));
process.nextTick(() =&gt; console.log('4: nextTick'));
queueMicrotask(() =&gt; console.log('5: queueMicrotask'));
Promise.resolve().then(() =&gt; console.log('6: promise'));

console.log('7: sync');

// Output:
// 1: sync
// 7: sync
// 4: nextTick
// 5: queueMicrotask
// 6: promise
// 2: setTimeout       -- at top level, order vs setImmediate is NOT guaranteed (see node-16)
// 3: setImmediate</code></pre>
<p>Note \`queueMicrotask\` and \`Promise.then\` interleave in strict call order relative to each other (both are "the microtask queue"), but both always run after ALL nextTicks are exhausted, never interleaved with them.</p>
<p><strong>Why setTimeout vs setImmediate is ambiguous here:</strong> both are scheduled before the loop has even started its first full iteration; whichever phase (timers vs check) the loop happens to reach first for these callbacks depends on process startup overhead and OS timer resolution — effectively a coin flip in practice (see node-16 for the deterministic case).</p>
<p><strong>Interview insight:</strong> the two things candidates most often get wrong: (1) claiming \`queueMicrotask\` and \`nextTick\` are "the same queue" (they're not — nextTick always wins), and (2) asserting a fixed setTimeout-vs-setImmediate order at the top level, when the honest, correct answer is "non-deterministic here, deterministic inside I/O callbacks."</p>` , difficulty: 'hard', tags: ['event-loop', 'ordering', 'nexttick', 'microtasks'] },

      { id: 'node-16', q: 'Why is the order of setTimeout(fn, 0) vs setImmediate() non-deterministic at the top level of a script, but deterministic inside an I/O callback?', a: `<p>This is one of the most misunderstood Node interview topics, and the explanation hinges entirely on <em>where in the loop's phases execution currently is</em> when the two timers are scheduled.</p>
<p><strong>At the top level (non-deterministic):</strong> \`setTimeout(fn, 0)\` is internally clamped to a minimum delay of 1ms. When the script starts, Node has to do some initial setup work (module loading, etc.) before the event loop's first iteration truly begins. Depending on how much wall-clock time that setup consumed relative to the OS's timer resolution, the 1ms threshold for the \`setTimeout\` may or may not have already elapsed by the time the loop reaches the timers phase.</p>
<ul>
<li>If the timer's 1ms already elapsed → timers phase runs it, so \`setTimeout\` fires before \`setImmediate\` (check phase comes after timers).</li>
<li>If the timer hasn't elapsed yet → the timers phase skips it (nothing due yet), the loop proceeds to poll (empty, nothing to do) then straight to check, running \`setImmediate\` first, and the \`setTimeout\` fires on the next loop iteration.</li>
</ul>
<p>Which of these happens depends on OS scheduling jitter, machine load, and V8 startup cost — hence "non-deterministic," though in practice \`setImmediate\` fires first slightly more often on many systems because the 1ms often hasn't elapsed yet.</p>
<p><strong>Inside an I/O callback (deterministic — setImmediate always wins):</strong> an I/O callback (e.g., \`fs.readFile\`'s callback) executes during the <strong>poll</strong> phase. From poll, the loop's very next phase is always <strong>check</strong> (where \`setImmediate\` lives), and only after check, close callbacks, and wrapping back around does it reach <strong>timers</strong> again. So any \`setImmediate\` scheduled from within poll is guaranteed to run before any \`setTimeout(fn, 0)\` scheduled at the same moment, every single time.</p>
<pre><code>const fs = require('fs');

fs.readFile(__filename, () =&gt; {
  setTimeout(() =&gt; console.log('timeout'), 0);
  setImmediate(() =&gt; console.log('immediate'));
});
// Output is ALWAYS:
// immediate
// timeout</code></pre>
<p><strong>Interview insight:</strong> this is a favorite "gotcha" question precisely because the "right" answer is conditional — say confidently "non-deterministic at top level due to timer resolution and startup timing, but deterministic and setImmediate-first inside any I/O callback because poll always transitions to check before wrapping back to timers." That nuance is the signal interviewers are fishing for.</p>` , difficulty: 'hard', tags: ['event-loop', 'setimmediate', 'settimeout'] },

      { id: 'node-17', q: 'Which Node.js operations use the libuv thread pool, and which use OS-native async I/O instead? Why does this distinction matter?', a: `<p>Not all async operations in Node work the same way under the hood — this is a critical distinction for reasoning about scalability.</p>
<table><tr><th>Uses libuv thread pool (default 4 threads)</th><th>Uses OS-native async I/O (epoll/kqueue/IOCP, no thread pool)</th></tr>
<tr><td>Most \`fs\` module operations (readFile, writeFile, stat, etc.)</td><td>TCP/UDP network sockets (http, net, dgram)</td></tr>
<tr><td>\`dns.lookup()\` (uses the OS's synchronous getaddrinfo call on a thread)</td><td>\`dns.resolve*()\` family (uses c-ares, async natively, no thread pool)</td></tr>
<tr><td>\`crypto.pbkdf2\`, \`crypto.scrypt\`, \`crypto.randomBytes\` (async forms)</td><td>Most TLS/HTTPS I/O itself (though the crypto math for the handshake may use threads)</td></tr>
<tr><td>\`zlib\` compression (gzip, deflate, brotli)</td><td></td></tr>
</table>
<p><strong>Why this matters:</strong> filesystem and network I/O <em>feel</em> the same from your JS code (both are "just async callbacks/promises"), but they scale completely differently. Network sockets rely on the kernel's native readiness notification (epoll etc.) — the OS itself tells libuv "this socket is ready," with no dedicated thread per connection, so Node can hold tens of thousands of concurrent connections cheaply. But most operating systems don't provide a good native async filesystem API, so libuv fakes async \`fs\` by handing the (blocking) syscall to one of only 4 worker threads. If you fire more concurrent \`fs.readFile\` calls than there are threads in the pool, the extras simply queue and wait — you get thread-pool contention, not infinite concurrency.</p>
<pre><code>const crypto = require('crypto');
console.time('4 calls');
for (let i = 0; i &lt; 4; i++) {
  crypto.pbkdf2('pw', 'salt', 1e6, 64, 'sha512', () =&gt; console.timeLog('4 calls', \`done \${i}\`));
}
// all 4 finish at roughly the same time (each gets its own thread)

console.time('8 calls');
for (let i = 0; i &lt; 8; i++) {
  crypto.pbkdf2('pw', 'salt', 1e6, 64, 'sha512', () =&gt; console.timeLog('8 calls', \`done \${i}\`));
}
// first 4 finish together, then the NEXT 4 finish together roughly 2x later -
// they were queued waiting for a free thread</code></pre>
<p><strong>Interview insight:</strong> a senior-level detail to volunteer: this is precisely why heavy synchronous-feeling "async" filesystem workloads (e.g., a build tool touching thousands of files) benefit from raising \`UV_THREADPOOL_SIZE\`, while a typical HTTP API server serving mostly network I/O rarely needs to touch it at all.</p>` , difficulty: 'hard', tags: ['libuv', 'thread-pool', 'event-loop'] },

      { id: 'node-18', q: 'What is UV_THREADPOOL_SIZE, what is its default, and how do you tune it? Demonstrate the effect with crypto.', a: `<p>\`UV_THREADPOOL_SIZE\` is an environment variable that controls how many worker threads libuv spawns for its thread pool (used by \`fs\`, \`dns.lookup\`, and some \`crypto\`/\`zlib\` functions — see node-17). The <strong>default is 4</strong>, and the practical maximum is 1024 (an internal libuv cap).</p>
<p>It must be set <em>before</em> Node starts (it's read once at startup when the thread pool is first initialized) — setting \`process.env.UV_THREADPOOL_SIZE\` from within your own running script has no effect, because the pool is already created.</p>
<pre><code># correct: set before the process starts
UV_THREADPOOL_SIZE=8 node server.js

# WRONG - too late, pool already initialized with default size
// server.js
process.env.UV_THREADPOOL_SIZE = 8; // no effect on the current process
require('crypto').pbkdf2(...);</code></pre>
<p><strong>When to tune it up:</strong> workloads dominated by thread-pool-bound operations — many concurrent \`fs\` calls (build tools, static file servers under load), heavy \`bcrypt\`/\`pbkdf2\`/\`scrypt\` password hashing under concurrent signups/logins, or bulk \`zlib\` compression. Raising it (e.g., to 16 or higher, capped sensibly relative to CPU core count since threads still contend for CPU time) reduces queuing delay for these operations.</p>
<p><strong>When NOT to bother:</strong> a typical REST API that's mostly proxying network calls to a database or other services barely touches the thread pool at all — network sockets use OS-native async I/O, not the pool — so raising \`UV_THREADPOOL_SIZE\` does nothing for that kind of bottleneck.</p>
<pre><code># demo: default size 4 -&gt; 4 concurrent pbkdf2 calls finish together,
# but with 8 concurrent calls, the last 4 wait for a free thread
node -e "
const crypto = require('crypto');
const start = Date.now();
for (let i = 0; i &lt; 8; i++) {
  crypto.pbkdf2('x','y',1000000,64,'sha512', () =&gt;
    console.log(i, Date.now() - start, 'ms'));
}
"
# Rerun with: UV_THREADPOOL_SIZE=8 node -e "..." (same script)
# -&gt; all 8 now finish at roughly the same time instead of two waves</code></pre>
<p><strong>Interview insight:</strong> flag the common misconception that raising this env var "makes Node multi-threaded for your JS" — it only affects the small set of C++-bound operations that already use the pool; your own JS callbacks still execute one at a time on the single main thread.</p>` , difficulty: 'medium', tags: ['libuv', 'thread-pool', 'tuning'] },

      { id: 'node-19', q: 'Compare the browser event loop and the Node.js event loop. How has this converged over time, and what are the key remaining differences?', a: `<p>Both environments are single-threaded-JS-execution with an event loop, but their loop structures, task sources, and rendering concerns differ substantially.</p>
<table><tr><th></th><th>Browser</th><th>Node.js</th></tr>
<tr><td>Loop structure</td><td>One (per-spec, engine-defined) task queue, plus a microtask checkpoint after each task</td><td>Six explicit libuv phases (timers, pending, idle/prepare, poll, check, close) each with their own queue</td></tr>
<tr><td>Rendering</td><td>Rendering/layout/paint steps interleave with tasks (~once per frame, tied to \`requestAnimationFrame\`)</td><td>No rendering concept at all — no rAF, no frames, no DOM</td></tr>
<tr><td>Macrotask sources</td><td>setTimeout/setInterval, UI events, message channel, network callbacks (all in one conceptual queue, though browsers internally bucket by task source)</td><td>Distinct phases: timers, I/O poll callbacks, setImmediate (check), close callbacks</td></tr>
<tr><td>Microtasks</td><td>Promise \`.then\`, \`queueMicrotask\`, \`MutationObserver\` — drained fully after each task, before rendering</td><td>Promise \`.then\`, \`queueMicrotask\` — drained fully after each callback, but \`process.nextTick\` drains first and takes priority over both</td></tr>
<tr><td>Node-only concept</td><td>—</td><td>\`process.nextTick\` — no browser equivalent whatsoever</td></tr>
<tr><td>Browser-only concept</td><td>rAF, rendering pipeline, user input events</td><td>—</td></tr>
<tr><td>setImmediate</td><td>Not available (some non-standard IE-only history, not portable)</td><td>Available, runs in the check phase</td></tr>
</table>
<p><strong>Convergence:</strong> historically (pre-Node 11), Node had a bug/quirk where, unlike browsers, it did NOT fully drain the microtask queue between every macrotask when multiple timers fired in the same phase — it batched all ready timers in a phase first, then drained microtasks once. Since <strong>Node 11</strong>, this was fixed to match the browser (and WHATWG HTML spec) behavior: microtasks now drain after every individual macrotask/callback, not just once per phase batch. This was actually a breaking change for code that relied on the old batching behavior.</p>
<pre><code>setTimeout(() =&gt; {
  console.log('timeout 1');
  Promise.resolve().then(() =&gt; console.log('promise')); // scheduled from inside the first timer
}, 0);
setTimeout(() =&gt; console.log('timeout 2'), 0);
// Node &lt;11: timeout 1, timeout 2, promise  (old: both ready timers ran, THEN microtasks drained once)
// Node &gt;=11 and browsers: timeout 1, promise, timeout 2  (microtasks drain after each timer callback)</code></pre>
<p><strong>Interview insight:</strong> naming the Node 11 microtask-timing change is a strong signal of depth — it shows awareness that Node's event loop isn't a fixed, unchanging spec but has actively converged toward browser/WHATWG semantics, and that \`process.nextTick\` remains the one genuinely Node-specific concept with zero browser parallel.</p>` , difficulty: 'hard', tags: ['event-loop', 'browser', 'comparison'] },

      { id: 'node-20', q: 'Predict the exact output, in order, of this snippet and explain each line.', a: `<pre><code>console.log('start');

setTimeout(() =&gt; console.log('setTimeout'), 0);

Promise.resolve()
  .then(() =&gt; console.log('promise 1'))
  .then(() =&gt; console.log('promise 2'));

process.nextTick(() =&gt; console.log('nextTick 1'));
process.nextTick(() =&gt; {
  console.log('nextTick 2');
  process.nextTick(() =&gt; console.log('nextTick 3 (nested)'));
});

console.log('end');</code></pre>
<p><strong>Output:</strong></p>
<pre><code>start
end
nextTick 1
nextTick 2
nextTick 3 (nested)
promise 1
promise 2
setTimeout</code></pre>
<p><strong>Trace:</strong></p>
<ol>
<li>Synchronous code runs top to bottom first: \`'start'\` logs immediately. \`setTimeout\` registers its callback for the timers phase (a future loop iteration). \`Promise.resolve().then()\` schedules \`'promise 1'\` as a microtask (its \`.then\` chain for \`'promise 2'\` isn't queued yet — it only queues once \`'promise 1'\`'s callback runs and returns). \`process.nextTick\` schedules \`'nextTick 1'\`, then a second nextTick schedules \`'nextTick 2'\`. \`'end'\` logs.</li>
<li>The synchronous call stack is now empty, so Node drains the \`nextTick\` queue completely, including any newly-added entries, before touching microtasks: \`'nextTick 1'\` runs, then \`'nextTick 2'\` runs — and inside it, a <em>new</em> nextTick is scheduled (\`'nextTick 3'\`). Because the nextTick queue drain is exhaustive/recursive, this new entry is processed before moving on: \`'nextTick 3 (nested)'\` logs.</li>
<li>Only now, with the nextTick queue fully empty, does Node drain the microtask (Promise) queue: \`'promise 1'\` runs, and its \`.then()\` return value queues \`'promise 2'\` as a new microtask, which is processed next since the microtask queue also drains exhaustively.</li>
<li>Finally, the event loop proceeds to its timers phase in a later iteration, running the \`setTimeout\` callback: \`'setTimeout'\` logs last.</li>
</ol>
<p><strong>Interview insight:</strong> the trap here is assuming nextTick and Promise microtasks interleave in schedule order — they don't. All of nextTick (however deeply nested) always finishes before the first Promise microtask runs.</p>` , difficulty: 'medium', tags: ['event-loop', 'predict-output', 'nexttick'] },

      { id: 'node-21', q: 'Predict the output of this snippet mixing fs.readFile, setTimeout, setImmediate, and process.nextTick, and explain why the order is guaranteed.', a: `<pre><code>const fs = require('fs');

console.log('1: sync start');

setTimeout(() =&gt; console.log('2: timeout (top-level)'), 0);
setImmediate(() =&gt; console.log('3: immediate (top-level)'));

fs.readFile(__filename, () =&gt; {
  console.log('4: fs callback (poll phase)');

  setTimeout(() =&gt; console.log('5: timeout (from fs cb)'), 0);
  setImmediate(() =&gt; console.log('6: immediate (from fs cb)'));
  process.nextTick(() =&gt; console.log('7: nextTick (from fs cb)'));
});

process.nextTick(() =&gt; console.log('8: nextTick (top-level)'));

console.log('9: sync end');</code></pre>
<p><strong>Output (guaranteed, deterministic):</strong></p>
<pre><code>1: sync start
9: sync end
8: nextTick (top-level)
4: fs callback (poll phase)
7: nextTick (from fs cb)
6: immediate (from fs cb)
2: timeout (top-level)     -- OR this could print before 4, see note
3: immediate (top-level)   -- OR this could print before 4, see note
5: timeout (from fs cb)</code></pre>
<p><strong>Trace:</strong> synchronous lines 1 and 9 run first. The top-level \`nextTick\` (8) drains before the loop enters its phases. Then the loop proceeds: timers phase checks \`2\` and \`3\`'s underlying setImmediate isn't a timer — only \`2\` (setTimeout) is a timer candidate here, and whether it has "elapsed" by the time the loop starts is timing-dependent, so \`2\` and \`3\` (check phase) could occur before or after step 4 depending on how fast \`fs.readFile\` completes relative to loop startup — this is the same top-level non-determinism from node-16. However, once \`fs.readFile\`'s callback (4) actually fires in the poll phase, everything scheduled inside it IS deterministic: its \`process.nextTick\` (7) drains immediately after callback 4 returns (before the loop moves anywhere), then the loop transitions from poll straight to check, running \`setImmediate\` (6) — guaranteed before the new \`setTimeout\` (5), which must wait for the timers phase on a subsequent loop iteration.</p>
<p>So the only genuinely ambiguous part is the relative order of top-level \`2\`/\`3\` versus \`4\` (whether the file read completes before or after the loop's first pass through timers/check) — everything scheduled from <em>inside</em> the fs callback has a fully deterministic relative order: nextTick(7) → immediate(6) → timeout(5).</p>
<p><strong>Interview insight:</strong> the skill being tested is recognizing which parts of an ordering question are truly deterministic (anything nested inside an I/O callback) versus inherently racy (anything competing with I/O completion timing at the top level) — confidently asserting a single "correct" order for the racy part is actually the wrong answer.</p>` , difficulty: 'hard', tags: ['event-loop', 'predict-output', 'fs', 'poll-phase'] },

      { id: 'node-22', q: 'Predict the output and explain how async/await desugars into the microtask queue in this snippet.', a: `<pre><code>console.log('1');

async function foo() {
  console.log('2');
  await null;
  console.log('3');
}

console.log('4');
foo();
console.log('5');

Promise.resolve().then(() =&gt; console.log('6'));

setTimeout(() =&gt; console.log('7'), 0);

console.log('8');</code></pre>
<p><strong>Output:</strong></p>
<pre><code>1
4
2
5
8
3
6
7</code></pre>
<p><strong>Trace:</strong> \`async function\` bodies run <em>synchronously</em> up to the first \`await\` — calling \`foo()\` is not "scheduled," it executes immediately like a normal function call until it hits \`await\`. So: \`'1'\` and \`'4'\` log synchronously. \`foo()\` is called: it logs \`'2'\` synchronously, then hits \`await null\`. This is the key mechanic: \`await\` (regardless of what's awaited, even a non-Promise value like \`null\`) always suspends the async function and schedules its continuation (\`console.log('3')\` onward) as a microtask — conceptually equivalent to \`Promise.resolve(null).then(() =&gt; { console.log('3') })\`. Control returns to the caller immediately, so \`console.log('5')\` runs next (back in the outer synchronous code), then \`Promise.resolve().then(...)\` queues \`'6'\` as a microtask, \`setTimeout\` queues \`'7'\` for a future loop iteration, and \`'8'\` logs synchronously.</p>
<p>The synchronous call stack is now empty, so the microtask queue drains in FIFO order: \`foo\`'s continuation (\`'3'\`) was queued <em>before</em> \`'6'\`'s \`.then\` (because \`await null\` was hit before the \`Promise.resolve().then()\` line executed), so \`'3'\` logs before \`'6'\`. Finally, once all microtasks are drained, the event loop proceeds to the timers phase and \`'7'\` logs.</p>
<p><strong>Interview insight:</strong> the two things people get wrong: (1) assuming \`async function\` calls are asynchronous from the very first line — they're not, execution is synchronous until the first \`await\`; and (2) assuming \`await\` only yields to the microtask queue for "real" Promises — in reality, \`await\` on any value (even a plain synchronous value) always performs at least one microtask tick, because the spec wraps it in \`Promise.resolve()\` regardless.</p>` , difficulty: 'hard', tags: ['event-loop', 'async-await', 'predict-output', 'microtasks'] },

      { id: 'node-23', q: 'What is process.nextTick "starvation" and how can innocuous-looking code accidentally cause it in production?', a: `<p>"nextTick starvation" refers to the event loop being unable to proceed past microtask/nextTick draining because callbacks keep re-scheduling more nextTicks faster than the queue can empty — starving I/O, timers, and everything else in the six phases from ever running (see node-14 for the mechanics).</p>
<p>The obvious case is an infinite recursive \`process.nextTick(fn)\` call, which nobody writes on purpose. The dangerous, realistic case is more subtle: <strong>a chain of Promise \`.then()\` calls or recursive async operations that never actually reach an I/O boundary.</strong> Since Node 11, Promise microtasks are drained just as exhaustively as nextTick between callbacks — a Promise chain that keeps generating new immediately-resolved promises (e.g., recursively processing an in-memory array one item per tick without ever \`await\`-ing real I/O) can produce the same starving effect, just one queue over.</p>
<pre><code>// Looks like reasonable "batch processing," but starves the loop:
async function processAll(items) {
  if (items.length === 0) return;
  const [item, ...rest] = items;
  await Promise.resolve(); // yields to microtask queue, NOT back to the event loop!
  process(item);
  return processAll(rest); // recurses via microtasks only
}
processAll(hugeArray); // event loop's I/O/timers never get a turn until this fully unwinds

// Fix: actually yield to the event loop's macrotask phases periodically
async function processAllFixed(items) {
  if (items.length === 0) return;
  const [item, ...rest] = items;
  await new Promise(resolve =&gt; setImmediate(resolve)); // real yield to check phase
  process(item);
  return processAllFixed(rest);
}</code></pre>
<p>The critical misconception this exposes: \`await\` does not guarantee "the event loop gets a turn" — it only guarantees a trip through the microtask queue, which is still processed before any I/O, timers, or other phases. Only macrotask-based yields (\`setImmediate\`, \`setTimeout\`, or genuine I/O) actually let other phases run.</p>
<p><strong>Interview insight:</strong> mention monitoring: a starved loop still "looks alive" (the process doesn't crash) but stops responding to any I/O — health checks, timeouts, and incoming requests all hang, which is a nasty production symptom to diagnose without knowing this distinction between microtask yields and real event-loop yields.</p>` , difficulty: 'medium', tags: ['event-loop', 'nexttick', 'starvation'] },

      { id: 'node-24', q: 'How do you detect that the Node.js event loop is being blocked in production, and what are the standard fixes?', a: `<p><strong>Detection techniques:</strong></p>
<ul>
<li><strong>Event loop lag / delay measurement:</strong> schedule a timer for a known short interval and measure how much longer it actually took to fire — the overage is "loop lag." Libraries like \`perf_hooks\`'s built-in \`monitorEventLoopDelay()\` do exactly this with a lightweight native histogram.</li>
<li><strong>Event Loop Utilization (ELU):</strong> \`perf_hooks.performance.eventLoopUtilization()\` reports the fraction of time the loop spent doing actual work vs idle/waiting for I/O since the process started (or between two snapshots). ELU near 1.0 sustained means the loop is saturated with synchronous work and can't keep up with new callbacks.</li>
<li><strong>APM/production tools</strong> (Datadog, New Relic, Clinic.js's \`doctor\`) visualize loop lag and flame graphs over time to correlate spikes with specific endpoints or deploys.</li>
</ul>
<pre><code>const { monitorEventLoopDelay } = require('perf_hooks');
const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();

setInterval(() =&gt; {
  console.log('p50 (ms):', h.mean / 1e6, 'max (ms):', h.max / 1e6);
  h.reset();
}, 5000);

// separately: ELU snapshot diff
const { performance } = require('perf_hooks');
const elu1 = performance.eventLoopUtilization();
setTimeout(() =&gt; {
  const elu2 = performance.eventLoopUtilization(elu1);
  console.log('utilization:', elu2.utilization); // 0..1, near 1 = saturated
}, 1000);</code></pre>
<p><strong>Standard fixes once you've confirmed blocking:</strong></p>
<ul>
<li><strong>Profile first</strong> (\`--prof\` + \`--prof-process\`, or \`clinic flame\`) to find the actual synchronous hotspot rather than guessing.</li>
<li><strong>Move CPU-bound work off the main thread</strong> — \`worker_threads\` for genuine parallel CPU work, or offload to a separate microservice/queue for very heavy jobs.</li>
<li><strong>Chunk large synchronous loops</strong> — break work into batches and yield with \`setImmediate\` between batches so I/O/timers get scheduled turns.</li>
<li><strong>Swap sync APIs for async</strong> — \`fs.readFileSync\` in a hot path → \`fs.promises.readFile\`; \`JSON.parse\` on huge payloads → consider streaming JSON parsers.</li>
<li><strong>Scale horizontally</strong> with \`cluster\`/multiple processes behind a load balancer so one blocked process doesn't sink all traffic.</li>
</ul>
<p><strong>Interview insight:</strong> mention that high ELU + high request latency but low CPU-per-request in APM traces is the classic fingerprint of "loop blocking somewhere you haven't instrumented yet" — often a synchronous regex (ReDoS-prone), a big \`JSON.stringify\`, or a hidden \`Sync\` fs call in a dependency.</p>` , difficulty: 'medium', tags: ['event-loop', 'performance', 'monitoring'] }
    ]},

    { title: 'Streams & Backpressure', questions: [
      { id: 'node-25', q: 'What are the four fundamental stream types in Node.js, and why do streams exist in the first place?', a: `<p>Streams exist to process data <strong>incrementally, in chunks, with bounded memory use</strong>, instead of loading an entire resource (a file, an HTTP body, a DB export) into memory before doing anything with it. Reading a 4GB file with \`fs.readFileSync\` requires 4GB of resident memory and produces no output until the whole read finishes; streaming it processes and forwards small chunks (e.g., 64KB at a time) continuously, keeping memory flat regardless of file size and allowing processing to start before the input finishes arriving.</p>
<p>The four base stream types (\`stream\` module), all \`EventEmitter\`s:</p>
<table><tr><th>Type</th><th>Direction</th><th>Examples</th></tr>
<tr><td>Readable</td><td>Source of data (you read from it)</td><td>\`fs.createReadStream\`, HTTP request (server-side), \`process.stdin\`</td></tr>
<tr><td>Writable</td><td>Destination for data (you write to it)</td><td>\`fs.createWriteStream\`, HTTP response, \`process.stdout\`</td></tr>
<tr><td>Duplex</td><td>Both readable and writable, independent internal buffers</td><td>TCP sockets (\`net.Socket\`)</td></tr>
<tr><td>Transform</td><td>Duplex where output is derived from input</td><td>\`zlib.createGzip()\`, \`crypto.createCipher\`</td></tr>
</table>
<pre><code>const fs = require('fs');
// Memory stays flat (~highWaterMark bytes) regardless of file size:
fs.createReadStream('huge-file.log')
  .pipe(fs.createWriteStream('copy.log'));

// vs loading it all into memory first:
const data = fs.readFileSync('huge-file.log'); // memory = file size</code></pre>
<p>Readable streams operate in two modes: <strong>paused</strong> (default — you call \`.read()\` or attach a \`'data'\` listener which auto-switches to flowing) and <strong>flowing</strong> (data pushed to you continuously via \`'data'\` events, or consumed via \`.pipe()\`/async iteration). Modern code typically uses \`for await (const chunk of readable)\` or \`.pipe()\`/\`pipeline()\` rather than manually managing \`'data'\`/\`'readable'\` events.</p>
<p><strong>Interview insight:</strong> tie streams back to the event loop — they're built on top of the same non-blocking I/O primitives, so streaming isn't "faster" in raw throughput terms, it's fundamentally about bounding memory and enabling pipelined/incremental processing.</p>` , difficulty: 'easy', tags: ['streams', 'fundamentals'] },

      { id: 'node-26', q: 'Explain highWaterMark and the mechanics of backpressure in Node.js streams.', a: `<p>\`highWaterMark\` is the size (in bytes for binary streams, or object count in object mode) of a stream's internal buffer before it stops automatically requesting more data (Readable) or starts telling producers to slow down (Writable). Defaults: 16KB (64KB for \`file\` streams as of newer Node versions) for binary streams, 16 objects in object mode.</p>
<p><strong>Backpressure</strong> is the mechanism that prevents a fast producer from overwhelming a slow consumer's memory. It's the same problem as an assembly line where the packer works faster than the truck can load — without a signal to pause, boxes pile up unboundedly.</p>
<p><strong>The core signal: \`writable.write(chunk)\` returns a boolean.</strong></p>
<ul>
<li>Returns \`true\` — the internal buffer is below \`highWaterMark\`; safe to keep writing.</li>
<li>Returns \`false\` — the internal buffer has reached/exceeded \`highWaterMark\`; the producer should <strong>stop writing</strong> and wait for the \`'drain'\` event before resuming, or it risks unbounded memory growth in the writable's internal buffer.</li>
</ul>
<pre><code>function writeMillionLines(writable) {
  let i = 1_000_000;
  function write() {
    let ok = true;
    while (i-- &gt; 0 &amp;&amp; ok) {
      ok = writable.write(\`line \${i}\\n\`);
      if (!ok) {
        // buffer is full - stop and wait for drain instead of piling up in memory
        writable.once('drain', write);
        return;
      }
    }
  }
  write();
}</code></pre>
<p>Manually managing this with raw \`.write()\`/\`'drain'\` (as above) is exactly the boilerplate \`.pipe()\` and \`pipeline()\` automate for you: when piping a Readable into a Writable, Node automatically pauses the Readable's flow when the Writable signals \`false\`, and resumes it on \`'drain'\`. This is why \`.pipe(dest)\` is almost always preferred over manually forwarding \`'data'\` events with \`dest.write(chunk)\` — the manual version silently drops backpressure handling unless you replicate this logic yourself.</p>
<p><strong>Interview insight:</strong> the classic bug this question is fishing for: \`readable.on('data', chunk =&gt; writable.write(chunk))\` looks correct but ignores \`write()\`'s return value entirely — if the writable (e.g., a slow network socket or disk) can't keep up, the readable keeps blasting data in, and the writable's internal buffer grows without bound, causing a memory leak/OOM under load. \`.pipe()\` or \`stream.pipeline()\` fixes this automatically.</p>` , difficulty: 'medium', tags: ['streams', 'backpressure'] },

      { id: 'node-27', q: 'What is the difference between .pipe() and stream.pipeline(), especially around error handling?', a: `<p>Both connect a Readable to one or more Writable/Transform streams and both automatically manage backpressure. The critical difference is <strong>error handling and cleanup</strong>.</p>
<p><strong>\`.pipe()\`</strong> does NOT automatically forward errors between streams, and does NOT automatically destroy/clean up all streams in the chain if one of them errors or the source closes early. If the source emits \`'error'\`, the destination is not automatically destroyed — the destination stream, and any file descriptors/sockets it holds, can be left open indefinitely, leaking resources.</p>
<pre><code>// Fragile: if 'source' errors, 'dest' is never closed/destroyed,
// and there's no single place to catch the error
fs.createReadStream('missing-file.txt')
  .pipe(fs.createWriteStream('out.txt'));
// unhandled 'error' event on the readable -&gt; crashes the process!

// You'd have to manually wire this up per-stream:
const src = fs.createReadStream('missing-file.txt');
const dest = fs.createWriteStream('out.txt');
src.on('error', err =&gt; { dest.destroy(); console.error(err); });
dest.on('error', err =&gt; { src.destroy(); console.error(err); });
src.pipe(dest);</code></pre>
<p><strong>\`stream.pipeline()\`</strong> (from the \`stream\` module, promisified via \`stream/promises\`) does this correctly by default: it forwards errors from any stream in the chain, and once any stream errors or ends, it automatically calls \`.destroy()\` on every stream in the pipeline, guaranteeing no dangling file descriptors, sockets, or listeners.</p>
<pre><code>const { pipeline } = require('stream/promises');

async function copyFile() {
  try {
    await pipeline(
      fs.createReadStream('missing-file.txt'),
      zlib.createGzip(),
      fs.createWriteStream('out.txt.gz')
    );
    console.log('done, all streams properly closed');
  } catch (err) {
    console.error('pipeline failed, all streams destroyed automatically:', err.message);
  }
}</code></pre>
<p>\`pipeline()\` also accepts an arbitrary chain of Transform streams in the middle (e.g., a gzip compressor, then a Transform that encrypts), unifying compression, encryption, and I/O into one composable, safely-erroring chain.</p>
<p><strong>Interview insight:</strong> the strongest answer states plainly: "in production code, always use \`pipeline()\` (or its promise form) instead of raw \`.pipe()\` chains, specifically because of automatic error propagation and resource cleanup" — this is a widely cited Node.js best practice and a real source of file-descriptor leaks in codebases that only use \`.pipe()\`.</p>` , difficulty: 'medium', tags: ['streams', 'pipeline', 'error-handling'] },

      { id: 'node-28', q: 'Write a simple Transform stream and explain what methods you must implement.', a: `<p>A \`Transform\` stream is a \`Duplex\` stream where the writable side and readable side are linked: data written in is processed and (optionally) pushed out the readable side. You implement it by extending \`Transform\` (or passing options to the constructor) and providing a \`_transform(chunk, encoding, callback)\` method, and optionally \`_flush(callback)\` for any final data once the input ends.</p>
<pre><code>const { Transform } = require('stream');

class UppercaseTransform extends Transform {
  _transform(chunk, encoding, callback) {
    // push() sends data out the readable side; callback() signals "ready for next chunk"
    this.push(chunk.toString().toUpperCase());
    callback(); // must be called, or the stream stalls forever
  }

  _flush(callback) {
    // optional: emit any trailing data after the last chunk, before 'end'
    this.push('---END---\\n');
    callback();
  }
}

process.stdin
  .pipe(new UppercaseTransform())
  .pipe(process.stdout);
// typing "hello" + Enter prints "HELLO" then, on stdin close, "---END---"</code></pre>
<p>Key contract rules:</p>
<ul>
<li><strong>\`callback(err)\`</strong> must always be called exactly once per \`_transform\` invocation — forgetting it silently stalls the stream (no crash, no error, just nothing happens, one of the most maddening stream bugs to debug).</li>
<li>\`this.push(data)\` can be called zero, one, or multiple times per \`_transform\` call — you're not required to produce 1:1 output per input chunk (e.g., a line-splitting transform might push 0 or several lines per chunk).</li>
<li>Passing \`err\` to \`callback(err)\` (instead of calling \`this.emit('error', err)\`) is the idiomatic way to signal a processing error — it properly propagates through \`pipeline()\`.</li>
<li>\`{ objectMode: true }\` in the constructor options lets chunks be arbitrary JS objects instead of Buffers/strings (see node-29).</li>
</ul>
<p><strong>Interview insight:</strong> a common follow-up is "what if my transform logic is async (e.g., calls a database per chunk)?" — the answer is simply to call \`callback()\` inside the async operation's completion handler rather than synchronously; Node.js patiently waits, and backpressure is still respected because the next chunk isn't pulled until \`callback\` fires.</p>` , difficulty: 'medium', tags: ['streams', 'transform'] },

      { id: 'node-29', q: 'What is "object mode" in streams, and when do you need it?', a: `<p>By default, Node streams operate on \`Buffer\`/string chunks — the stream machinery assumes chunks are binary/text data and highWaterMark counts <em>bytes</em>. <strong>Object mode</strong> (\`{ objectMode: true }\` passed to the stream constructor) relaxes this: chunks can be any JavaScript value (objects, arrays, numbers, even \`null\`-free primitives), and \`highWaterMark\` counts <em>number of objects</em> buffered instead of bytes (default 16 in object mode vs 16KB/64KB in binary mode).</p>
<p>Object mode is essential whenever you want to use the streaming/backpressure/pipe machinery to process a sequence of discrete records rather than raw bytes — e.g., streaming rows from a database cursor, processing parsed JSON records one at a time, or building a pipeline of business-object transformations.</p>
<pre><code>const { Transform } = require('stream');

// A transform that parses newline-delimited JSON (NDJSON) into objects
class ParseNDJSON extends Transform {
  constructor() {
    super({ readableObjectMode: true }); // output is objects; input stays as buffers/strings
    this._buffer = '';
  }
  _transform(chunk, enc, callback) {
    this._buffer += chunk;
    const lines = this._buffer.split('\\n');
    this._buffer = lines.pop(); // keep incomplete last line for next chunk
    for (const line of lines) {
      if (line.trim()) this.push(JSON.parse(line)); // pushing OBJECTS, not strings
    }
    callback();
  }
}

fs.createReadStream('events.ndjson')
  .pipe(new ParseNDJSON())
  .on('data', obj =&gt; console.log('parsed record:', obj.id)); // obj is a real JS object
</code></pre>
<p>Note you can independently set \`readableObjectMode\` and \`writableObjectMode\` (as above) when a Transform's input and output shapes differ — e.g., accepting raw bytes/strings but emitting parsed objects, or vice versa when serializing objects back to bytes.</p>
<p><strong>Interview insight:</strong> mention that object mode is what lets constructs like Node's own \`readline\` interface and many database driver "cursor streams" (MongoDB, Postgres) integrate cleanly with \`pipeline()\`/async iteration — it's the bridge between "stream of bytes" and "stream of application-level records."</p>` , difficulty: 'easy', tags: ['streams', 'object-mode'] },

      { id: 'node-30', q: 'What is the correct, memory-safe way to process a very large file line-by-line in Node.js?', a: `<p>The naive approach — \`fs.readFileSync(path, 'utf8').split('\\n')\` — loads the entire file into memory as one string, then again as an array of line strings, easily doubling or tripling peak memory for a large file, and blocks the event loop synchronously for the whole read.</p>
<p>The correct approach streams the file and splits it into lines incrementally, never holding more than a small buffer plus the current partial line in memory. Node's built-in \`readline\` module (paired with a read stream) does exactly this, and as of modern Node it's also async-iterable:</p>
<pre><code>const fs = require('fs');
const readline = require('readline');

async function processLargeFile(path) {
  const rl = readline.createInterface({
    input: fs.createReadStream(path, { encoding: 'utf8' }),
    crlfDelay: Infinity // treat \\r\\n as a single line break
  });

  let count = 0;
  for await (const line of rl) {
    // process one line at a time - memory stays flat regardless of file size
    if (line.includes('ERROR')) count++;
  }
  console.log('error lines:', count);
}

processLargeFile('massive-log.txt').catch(console.error);</code></pre>
<p>For line-oriented <em>writing</em> at scale, the mirror concern applies — accumulate output into reasonably sized chunks (not one \`write()\` per line for millions of lines, which has per-call overhead) and respect the writable's backpressure signal (see node-26) rather than calling \`.write()\` in a tight loop without checking its return value.</p>
<p>For binary/CSV/NDJSON-style large files where you don't need line semantics, \`fs.createReadStream()\` piped directly into a custom \`Transform\` (see node-28) is more efficient than \`readline\`, since \`readline\` has some overhead decoding and buffering text lines.</p>
<p><strong>Interview insight:</strong> a great follow-up point: for files larger than available memory, or when you need random access rather than sequential scanning, streaming line-by-line isn't enough on its own — you'd reach for indexed/chunked reads (\`fs.read\` with explicit offsets) or an actual database/log-processing tool designed for that access pattern.</p>` , difficulty: 'easy', tags: ['streams', 'fs', 'performance'] },

      { id: 'node-31', q: 'How do HTTP request and response objects relate to streams in Node.js, and why does that matter for large payloads?', a: `<p>In Node's \`http\` module, both \`IncomingMessage\` (the request object on the server, or the response object on the client) and \`ServerResponse\`/\`ClientRequest\` (the response you write on the server, or the request you send as a client) are streams:</p>
<ul>
<li><strong>\`req\` (server-side) is a Readable stream</strong> of the incoming request body — it doesn't arrive all at once; it arrives as TCP data chunks, exposed as \`'data'\` events / async iteration, exactly like a file read stream.</li>
<li><strong>\`res\` (server-side) is a Writable stream</strong> — calling \`res.write(chunk)\` sends a chunk over the wire immediately (assuming no backpressure), and \`res.end()\` finalizes the response. You are not required to buffer the whole response before sending; you can stream it out as it's produced.</li>
</ul>
<pre><code>const http = require('http');
const fs = require('fs');

http.createServer((req, res) =&gt; {
  if (req.method === 'POST') {
    // req is a Readable - consume the body as a stream, don't assume it's "already there"
    let body = '';
    req.on('data', chunk =&gt; body += chunk); // for small bodies; large ones should stream to disk/parser
    req.on('end', () =&gt; {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: body.length }));
    });
    return;
  }

  // res is a Writable - stream a large file straight through without loading it into memory
  fs.createReadStream('large-video.mp4')
    .pipe(res); // backpressure automatically applied - won't overrun a slow client's socket
}).listen(3000);</code></pre>
<p>This matters enormously for large payloads: naively doing \`const body = await getRawBody(req)\` for a multi-gigabyte upload, or building a full JSON string in memory before calling \`res.end()\` for a huge export, defeats the entire purpose of Node's streaming I/O model and can OOM the process under concurrent large requests. Streaming directly (file → response, or request → parser → database) keeps memory bounded per-request regardless of payload size.</p>
<p><strong>Interview insight:</strong> mention that this is exactly why body-parsing middleware (Express's \`body-parser\`, \`express.json()\`) enforces a size limit by default — without one, an attacker could stream an unbounded body at your server and exhaust memory before your own validation logic ever runs.</p>` , difficulty: 'medium', tags: ['streams', 'http'] }
    ]},

    { title: 'Workers, Cluster & Scaling', questions: [
      { id: 'node-32', q: 'Compare worker_threads, child_process, and cluster. When would you choose each?', a: `<p>All three let Node do more than "one JS thread, one process" but solve different problems.</p>
<table><tr><th></th><th>worker_threads</th><th>child_process</th><th>cluster</th></tr>
<tr><td>What it creates</td><td>New V8 isolate + own event loop, same OS process</td><td>Entirely separate OS process (any executable, not just Node)</td><td>Multiple full Node.js processes (built on child_process.fork internally)</td></tr>
<tr><td>Memory</td><td>Can share memory via \`SharedArrayBuffer\`; otherwise isolated</td><td>Fully isolated memory, communicate via IPC/stdio only</td><td>Fully isolated memory per worker process</td></tr>
<tr><td>Best for</td><td>CPU-bound JS computation that needs to share large in-memory data</td><td>Running non-Node programs, or isolating untrusted/crash-prone code</td><td>Scaling one HTTP server across CPU cores</td></tr>
<tr><td>Startup cost</td><td>Lower (thread, not process)</td><td>Higher (full process)</td><td>Higher (full process each)</td></tr>
<tr><td>Crash isolation</td><td>A worker crash does not crash the main process</td><td>Fully isolated by OS</td><td>A crashed worker can be auto-respawned by the master</td></tr>
<tr><td>Communication</td><td>\`postMessage\`/\`MessageChannel\`, or shared memory</td><td>\`stdin\`/\`stdout\` pipes or IPC channel (if \`fork\`ed)</td><td>IPC (it's built on \`fork\`) plus automatic port sharing</td></tr>
</table>
<p><strong>Choose \`worker_threads\`</strong> when you have genuine CPU-bound JavaScript (image processing, complex data transforms, cryptographic computation) and want to keep it off the main event loop while possibly sharing large buffers (e.g., a decoded image) without copying, via \`SharedArrayBuffer\`.</p>
<p><strong>Choose \`child_process\`</strong> (\`spawn\`, \`exec\`, or \`fork\` for another Node script) when you need to run a separate program entirely (ffmpeg, a Python script, a shell command), or want hard OS-level isolation so a crash/hang can't take down your main process at all.</p>
<p><strong>Choose \`cluster\`</strong> specifically for horizontally scaling a network server (usually HTTP) across all CPU cores on one machine — it's purpose-built for the "N independent copies of my server process, load-balanced by the OS/master" pattern (see node-33).</p>
<pre><code>const { Worker } = require('worker_threads');
const w = new Worker('./cpu-heavy-task.js', { workerData: { n: 40 } });
w.on('message', result =&gt; console.log('fib result:', result));
w.on('error', err =&gt; console.error('worker crashed:', err));</code></pre>
<p><strong>Interview insight:</strong> a sharp distinction to volunteer: \`cluster\` workers are just full \`child_process.fork()\`ed Node processes with a magic trick for sharing listen sockets (see node-33) — they don't share memory at all, so "scale with cluster" and "share state across workers" are contradictory goals; that's what an external store (Redis) is for.</p>` , difficulty: 'medium', tags: ['worker-threads', 'child-process', 'cluster'] },

      { id: 'node-33', q: 'How does the cluster module distribute incoming connections across workers? What is SO_REUSEPORT and how does round-robin work here?', a: `<p>\`cluster\` lets a single Node.js "master" process fork multiple "worker" processes (typically one per CPU core) that all handle requests for the same server, letting a single-threaded-per-process runtime use all available cores.</p>
<p><strong>The core trick — shared listening socket:</strong> normally, only one process can bind to a given TCP port. \`cluster.fork()\` gets around this by having the master process create the actual listening socket, then pass the file descriptor down to each worker (or, on platforms supporting it, use \`SO_REUSEPORT\` so the OS kernel itself lets multiple processes bind the same port and load-balances between them at the kernel level).</p>
<p><strong>Two distribution strategies, depending on platform:</strong></p>
<ul>
<li><strong>Round-robin (default on Linux/macOS, \`cluster.schedulingPolicy = cluster.SCHED_RR\`):</strong> the master process accepts each incoming connection itself, then hands it off to a worker chosen round-robin (skipping any worker that's overloaded/dead), with some affinity logic to reduce load imbalance.</li>
<li><strong>None / OS-level (\`cluster.SCHED_NONE\`, default on Windows):</strong> the master just shares the raw socket handle to all workers and lets the OS kernel decide which idle worker gets each new connection — this is closer to true \`SO_REUSEPORT\` behavior, avoiding the master-as-bottleneck problem.</li>
</ul>
<pre><code>const cluster = require('cluster');
const http = require('http');
const os = require('os');

if (cluster.isPrimary) {
  const numCPUs = os.cpus().length;
  for (let i = 0; i &lt; numCPUs; i++) cluster.fork();

  cluster.on('exit', (worker, code) =&gt; {
    console.log(\`worker \${worker.process.pid} died, respawning\`);
    cluster.fork(); // auto-restart crashed workers
  });
} else {
  // each worker runs a full, independent copy of the server
  http.createServer((req, res) =&gt; {
    res.end(\`handled by worker \${process.pid}\\n\`);
  }).listen(3000); // all workers "listen" on the same port via the shared handle
}</code></pre>
<p>Each worker is a fully separate process with its own memory, its own V8 heap, its own event loop — cluster does not provide shared state; workers coordinate only via IPC messages the master relays, or (more commonly in real apps) an external store like Redis.</p>
<p><strong>Interview insight:</strong> mention that round-robin's master-mediated accept can itself become a bottleneck under very high connection rates on Linux — this is why many production setups instead run N independent processes each with \`SO_REUSEPORT\` (or put a proper load balancer like nginx/an L4 LB in front) rather than relying on Node's built-in \`cluster\` scheduler.</p>` , difficulty: 'medium', tags: ['cluster', 'scaling', 'load-balancing'] },

      { id: 'node-34', q: 'How do worker_threads share data via SharedArrayBuffer versus regular message passing, and what are the tradeoffs?', a: `<p><strong>Default message passing (\`postMessage\`)</strong> between a main thread and a worker uses the <strong>structured clone algorithm</strong> — data is deep-copied (or, for \`ArrayBuffer\`/certain types, optionally "transferred," see below) across the thread boundary. This is safe (no data races possible — each side has its own independent copy) but costs CPU and memory proportional to the data size for every message, which is expensive for large payloads sent frequently.</p>
<pre><code>const { Worker, isMainThread, parentPort } = require('worker_threads');

if (isMainThread) {
  const worker = new Worker(__filename);
  const bigArray = new Float64Array(1_000_000);
  worker.postMessage(bigArray); // deep-copies 8MB of data across the thread boundary
} else {
  parentPort.on('message', (arr) =&gt; console.log('received', arr.length, 'floats (a copy)'));
}</code></pre>
<p><strong>Transferable objects:</strong> for \`ArrayBuffer\`s specifically, you can pass ownership instead of copying, via the transfer list — zero-copy, but the sender loses access to the buffer afterward (it becomes unusable/detached in the sending thread).</p>
<pre><code>worker.postMessage(bigArrayBuffer, [bigArrayBuffer]); // transferred, not copied - sender can no longer use it</code></pre>
<p><strong>\`SharedArrayBuffer\`</strong> takes a different approach entirely: it's a single block of memory that both the main thread and worker(s) can read/write <em>simultaneously</em>, with no copying at all. This is the only way to get true concurrent access to the same memory in Node.</p>
<pre><code>const sab = new SharedArrayBuffer(4);
const shared = new Int32Array(sab);

// pass 'sab' itself (not a copy) via postMessage - both sides now see the SAME memory
worker.postMessage(sab);
Atomics.add(shared, 0, 1); // safe concurrent increment across threads
console.log(Atomics.load(shared, 0));</code></pre>
<p>The tradeoff: because both threads can mutate the same memory concurrently, you are back in classic multi-threaded territory — <strong>data races are possible</strong> unless you use the \`Atomics\` API (\`Atomics.add\`, \`Atomics.load\`, \`Atomics.wait\`/\`notify\` for locking/signaling patterns) for any shared read-modify-write. \`SharedArrayBuffer\` also only works for fixed-size binary data (typed arrays), not arbitrary JS objects — you can't share a plain object or array without serializing it into a shared binary layout yourself.</p>
<p><strong>Interview insight:</strong> the key tradeoff to articulate: message passing is safe-by-default but has a copy cost that scales with data size and message frequency; \`SharedArrayBuffer\` eliminates the copy cost but reintroduces the exact concurrency hazards (races, need for atomics) that Node's single-threaded JS model normally protects you from — use it only when profiling shows message-copy overhead is the actual bottleneck.</p>` , difficulty: 'hard', tags: ['worker-threads', 'sharedarraybuffer', 'concurrency'] },

      { id: 'node-35', q: 'What is PM2 and what problems does it solve beyond what "node app.js" gives you?', a: `<p>PM2 is a production process manager for Node.js applications. Running \`node app.js\` directly gives you none of the operational guarantees a production service needs — PM2 (or equivalents like systemd + a supervisor, or a container orchestrator) fills that gap:</p>
<ul>
<li><strong>Process supervision / auto-restart:</strong> if the app crashes (uncaught exception, OOM), PM2 automatically restarts it, with configurable backoff to avoid crash-restart-crash loops burning CPU.</li>
<li><strong>Cluster mode built-in:</strong> \`pm2 start app.js -i max\` spins up one worker process per CPU core using Node's \`cluster\` module under the hood, without you writing the fork/master boilerplate yourself.</li>
<li><strong>Zero-downtime reloads:</strong> \`pm2 reload\` restarts workers one at a time (rolling restart) so the service keeps accepting connections throughout a deploy, rather than a hard restart causing a connection-drop window.</li>
<li><strong>Log management:</strong> aggregates stdout/stderr from all workers, with rotation.</li>
<li><strong>Monitoring:</strong> CPU/memory per process, restart counts, uptime, exposed via CLI (\`pm2 monit\`) or a web dashboard.</li>
<li><strong>Startup persistence:</strong> \`pm2 startup\` + \`pm2 save\` generates OS-level (systemd/init) config so the app manager itself restarts on server reboot.</li>
</ul>
<pre><code># ecosystem.config.js
module.exports = {
  apps: [{
    name: 'api',
    script: './server.js',
    instances: 'max',       // one per CPU core, cluster mode
    exec_mode: 'cluster',
    max_memory_restart: '500M', // auto-restart if a worker exceeds this
    env: { NODE_ENV: 'production' }
  }]
};
// pm2 start ecosystem.config.js
// pm2 reload api   -&gt; rolling, zero-downtime restart</code></pre>
<p>In containerized/Kubernetes environments, many teams skip PM2 entirely because the orchestrator (k8s Deployments, health checks, rolling updates, restart policies) already provides equivalent supervision and zero-downtime rollout at the infrastructure layer — running PM2 <em>inside</em> a container that Kubernetes also supervises is often redundant and can mask real crash signals from the orchestrator.</p>
<p><strong>Interview insight:</strong> a nuanced answer notes this containerization tradeoff rather than presenting PM2 as universally necessary — knowing when NOT to use a tool is as valuable as knowing its features.</p>` , difficulty: 'easy', tags: ['pm2', 'production', 'process-management'] },

      { id: 'node-36', q: 'Walk through implementing graceful shutdown for a Node.js HTTP server on SIGTERM.', a: `<p>Graceful shutdown means: stop accepting new requests, let in-flight requests finish, close idle connections and other resources (DB pools, message queue consumers), and only then exit — instead of dropping active connections mid-response when the process is killed (e.g., during a deploy or container rescheduling, both of which send \`SIGTERM\` before eventually escalating to \`SIGKILL\`).</p>
<pre><code>const http = require('http');

const server = http.createServer((req, res) =&gt; {
  setTimeout(() =&gt; res.end('ok'), 2000); // simulate slow handler
});
server.listen(3000);

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(\`\${signal} received, starting graceful shutdown\`);

  // 1. Stop accepting NEW connections/requests immediately
  server.close((err) =&gt; {
    // this callback only fires once ALL existing connections have closed
    console.log('all connections drained, closing DB pool');
    dbPool.end().then(() =&gt; process.exit(err ? 1 : 0));
  });

  // 2. Actively close idle keep-alive sockets so they don't block server.close() forever
  server.closeIdleConnections?.(); // Node 18.2+

  // 3. Safety net: force-exit if shutdown takes too long (hung connections)
  setTimeout(() =&gt; {
    console.error('forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () =&gt; shutdown('SIGTERM'));
process.on('SIGINT', () =&gt; shutdown('SIGINT')); // Ctrl+C locally</code></pre>
<p>Key details:</p>
<ul>
<li>\`server.close()\` stops the server from accepting new connections but does <strong>not</strong> forcibly close existing keep-alive connections — its callback only fires once they naturally close, which can hang indefinitely with persistent keep-alive clients unless you also close idle sockets or track and terminate lingering connections.</li>
<li>A load balancer / orchestrator typically also needs a brief delay before sending SIGTERM (or your app needs to keep responding to health checks as "still up" briefly) so it has time to deregister the pod/instance from routing before traffic stops arriving — otherwise you get a race between "stopped accepting" and "LB still routing here."</li>
<li>Always include a hard timeout fallback (\`process.exit\` after N seconds) — an orchestrator will \`SIGKILL\` you anyway after its own grace period, but exiting cleanly yourself avoids ungraceful log truncation.</li>
</ul>
<p><strong>Interview insight:</strong> mention the LB-deregistration race explicitly — it's the detail that separates "I called server.close()" answers from someone who has actually debugged dropped connections during a real rolling deploy.</p>` , difficulty: 'medium', tags: ['graceful-shutdown', 'sigterm', 'production'] },

      { id: 'node-37', q: 'Why do WebSockets create a "sticky sessions" problem when scaling with cluster/multiple instances, and how do you solve it?', a: `<p>Unlike stateless HTTP requests, a WebSocket connection is a single long-lived, stateful TCP connection between one specific client and one specific server process — once the handshake completes, all further messages for that session flow over that exact same connection.</p>
<p>This clashes with how load balancing and \`cluster\` normally work: round-robin distribution assumes each new request can go to any interchangeable backend. If a client's WebSocket handshake is round-robined to worker A, but application state for that session (e.g., an in-memory room membership, a pub/sub subscription, an in-progress multiplayer game state) also lives only in worker A's memory, then any subsequent HTTP request or a reconnect that happens to land on worker B has no access to that state — the server "forgets" the session.</p>
<p><strong>Sticky sessions</strong> solve the connection-routing half of this: configure the load balancer (nginx \`ip_hash\`, HAProxy, or cloud LB session affinity, often via a cookie) to always route a given client to the <em>same</em> backend process/instance for the lifetime of a session, based on IP hash or a session cookie.</p>
<pre><code># nginx: route by client IP consistently to the same upstream
upstream backend {
  ip_hash;
  server app1:3000;
  server app2:3000;
}</code></pre>
<p>But sticky sessions alone don't solve everything:</p>
<ul>
<li>They break the even load distribution round-robin provides — one instance can get disproportionately more long-lived connections.</li>
<li>They don't help messages that need to reach a client connected to a <em>different</em> server instance (e.g., user A on server 1 sends a chat message that user B, connected to server 2, needs to receive).</li>
</ul>
<p>The complete solution for real multi-instance WebSocket apps is a <strong>shared pub/sub backplane</strong> — e.g., Redis Pub/Sub, or a message broker — where each server instance subscribes to relevant channels and republishes incoming messages to its own locally-connected sockets. Socket.IO's official \`socket.io-redis\`/\`@socket.io/redis-adapter\` implements exactly this pattern, decoupling "which server holds this socket" from "which server needs to deliver this message."</p>
<p><strong>Interview insight:</strong> a senior-level answer distinguishes the two separate problems clearly — sticky sessions solve <em>connection routing</em>, a pub/sub backplane solves <em>cross-instance message delivery</em> — conflating them (or thinking sticky sessions alone are "the fix" for scaling WebSockets) is a common gap.</p>` , difficulty: 'hard', tags: ['websockets', 'scaling', 'sticky-sessions'] },

      { id: 'node-38', q: 'When would you choose worker_threads over horizontally scaling with more cluster instances/containers, and vice versa?', a: `<p>Both approaches use more CPU cores, but they optimize for different things and are not simply interchangeable — this is a common "explain the tradeoff" system-design-adjacent Node question.</p>
<p><strong>Lean toward \`worker_threads\` when:</strong></p>
<ul>
<li>The work is genuinely CPU-bound JavaScript computation (parsing, image/video processing, complex data transforms, cryptography) that needs to happen <em>within a single request's lifecycle</em>, and you want to keep the main event loop free to keep serving other requests concurrently.</li>
<li>You need to share large amounts of data between the parallel units cheaply (via \`SharedArrayBuffer\`) rather than paying serialization/network cost to hand data to a separate process or service.</li>
<li>You want lower per-unit overhead — spinning up a worker thread is far cheaper (memory, startup time) than spinning up a whole new OS process or container.</li>
</ul>
<p><strong>Lean toward horizontal scaling (\`cluster\`, or multiple container/pod replicas behind a load balancer) when:</strong></p>
<ul>
<li>The bottleneck is overall <em>request throughput</em> under I/O-bound load rather than any single request's CPU cost — more independent event loops handling more concurrent connections, each mostly waiting on I/O.</li>
<li>You need process-level fault isolation — a full crash of one replica (e.g., unhandled exception, memory leak hitting a limit) shouldn't be able to affect others; a container orchestrator can also restart failed replicas and handle rolling deploys.</li>
<li>You need to scale beyond a single machine's core count — \`worker_threads\` is bounded by one machine's CPUs and memory; horizontal scaling with a load balancer spans multiple machines entirely.</li>
</ul>
<p>In practice, production Node systems typically combine both: horizontal scaling (multiple pods/instances, each possibly running \`cluster\` internally to use all cores on that instance) for overall throughput and fault isolation, plus \`worker_threads\` inside an individual process for specific CPU-heavy operations that shouldn't block that process's event loop.</p>
<pre><code>// A single request handler offloading only the CPU-heavy part
app.post('/resize-image', async (req, res) =&gt; {
  const worker = new Worker('./resize-worker.js', { workerData: req.body });
  worker.once('message', (result) =&gt; res.json(result));
  worker.once('error', (err) =&gt; res.status(500).json({ error: err.message }));
});</code></pre>
<p><strong>Interview insight:</strong> the strongest answer frames this as "different axes" — worker_threads addresses per-process CPU parallelism, horizontal scaling addresses aggregate throughput and fault isolation across machines — and notes real systems use both layered together rather than picking one exclusively.</p>` , difficulty: 'medium', tags: ['worker-threads', 'scaling', 'architecture'] }
    ]},

    { title: 'HTTP & Servers', questions: [
      { id: 'node-39', q: 'Build a minimal HTTP server without any framework, and explain what the http module gives you for free.', a: `<p>Node's built-in \`http\` module implements a full HTTP/1.1 server on top of \`net\` (raw TCP sockets) — frameworks like Express add routing/middleware conveniences but don't replace this layer, they wrap it.</p>
<pre><code>const http = require('http');
const { URL } = require('url');

const server = http.createServer((req, res) =&gt; {
  const url = new URL(req.url, \`http://\${req.headers.host}\`);

  if (req.method === 'GET' &amp;&amp; url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(3000, () =&gt; console.log('listening on 3000'));</code></pre>
<p>What \`http\` handles for you automatically:</p>
<ul>
<li><strong>HTTP parsing:</strong> reading raw bytes off the TCP socket and parsing the request line, headers, and chunked/content-length-delimited body framing into a usable \`IncomingMessage\` object.</li>
<li><strong>Keep-alive connection management:</strong> by default, HTTP/1.1 connections are persistent (\`Connection: keep-alive\`) — the socket is reused for multiple request/response cycles rather than reconnecting each time; \`http.Agent\` (client-side) and the server's connection pool manage this.</li>
<li><strong>Response framing:</strong> \`res.writeHead()\`/\`res.write()\`/\`res.end()\` handle correct header serialization, chunked transfer-encoding when content-length is unknown upfront, and connection lifecycle.</li>
<li><strong>Streaming semantics:</strong> both \`req\` and \`res\` are streams (see node-31), so large bodies never need to be fully buffered by the framework layer.</li>
</ul>
<p>What it deliberately does NOT give you (why frameworks exist): route matching/params, body parsing into JSON, middleware chaining, static file serving with caching headers, templating. All of these are just conveniences built on top of the primitives above.</p>
<p><strong>Interview insight:</strong> a good way to demonstrate depth is noting that Express's \`req\`/\`res\` objects are the exact same \`http.IncomingMessage\`/\`http.ServerResponse\` instances, just monkey-patched with extra methods (\`req.params\`, \`res.json()\`) — Express doesn't reimplement HTTP, it decorates Node's own objects.</p>` , difficulty: 'easy', tags: ['http', 'server'] },

      { id: 'node-40', q: 'What are the different timeout settings on a Node.js HTTP server, and what production problems does each prevent?', a: `<p>Node's \`http.Server\` exposes several distinct timeouts, each guarding against a different failure mode — conflating them is a common production mistake (e.g., setting only one and assuming you're covered).</p>
<table><tr><th>Timeout</th><th>Default</th><th>Guards against</th></tr>
<tr><td>\`server.timeout\` (socket inactivity)</td><td>0 (disabled) historically; varies by version</td><td>A connection that goes completely idle mid-request/response with no data flowing at all</td></tr>
<tr><td>\`server.headersTimeout\`</td><td>60,000ms</td><td>A slow-loris style client that opens a connection and trickles headers extremely slowly, tying up a socket/worker without ever completing a request</td></tr>
<tr><td>\`server.requestTimeout\`</td><td>300,000ms (Node 18+)</td><td>A client that completes headers but then never finishes sending the body, holding the request open indefinitely</td></tr>
<tr><td>\`server.keepAliveTimeout\`</td><td>5,000ms</td><td>How long an idle keep-alive socket is held open waiting for the next request before the server closes it — too high wastes sockets, too low forces excessive reconnects for legitimate clients</td></tr>
</table>
<pre><code>const server = http.createServer(handler);
server.headersTimeout = 20_000;   // reject clients that stall sending headers
server.requestTimeout = 30_000;   // reject requests whose body never completes
server.keepAliveTimeout = 65_000; // MUST exceed your load balancer's idle timeout (see below)
server.listen(3000);</code></pre>
<p><strong>The classic LB/keep-alive timeout mismatch bug:</strong> if your server's \`keepAliveTimeout\` is <em>shorter</em> than your load balancer's own idle-connection timeout, there's a race: the LB can forward a new request on a connection the server has just decided to close, producing intermittent \`502\`/\`ECONNRESET\` errors under load that are notoriously hard to reproduce locally. The fix is always to set the server's \`keepAliveTimeout\` <em>higher</em> than the LB's timeout (a common recommendation is LB timeout + a few seconds of margin), so the server, not the LB, is always the one that decides to close first.</p>
<p>There's also \`req.setTimeout()\`/\`socket.setTimeout()\` for per-connection overrides, and separately, application-level timeouts you should set yourself for any downstream call (database queries, upstream HTTP calls) — Node's HTTP server timeouts only protect the client-facing connection, not calls your handler makes outward.</p>
<p><strong>Interview insight:</strong> mentioning the keep-alive/LB timeout mismatch as a real production incident pattern (it's an extremely common ALB/nginx/Node gotcha) is a strong differentiator — it shows operational scars, not just API memorization.</p>` , difficulty: 'hard', tags: ['http', 'timeouts', 'production'] },

      { id: 'node-41', q: 'How would you implement CORS by hand in a raw Node HTTP server (without a library)?', a: `<p>CORS (Cross-Origin Resource Sharing) is enforced by the <em>browser</em>, not the server — the server's only job is to send the right response headers telling the browser which cross-origin requests are permitted. Understanding it by hand clarifies what libraries like \`cors\` are actually doing.</p>
<pre><code>const ALLOWED_ORIGINS = new Set(['https://app.example.com', 'https://admin.example.com']);

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (origin &amp;&amp; ALLOWED_ORIGINS.has(origin)) {
    // Echo back the specific allowed origin - do NOT use '*' if you need credentials
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin'); // tell caches the response varies by Origin header
    res.setHeader('Access-Control-Allow-Credentials', 'true'); // if cookies/auth headers are needed
  }

  if (req.method === 'OPTIONS') {
    // Preflight request - browser asks permission before the real request
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400'); // cache preflight result for 24h
    res.writeHead(204); // No Content
    res.end();
    return true; // signal: request fully handled, don't continue to route logic
  }
  return false;
}

http.createServer((req, res) =&gt; {
  if (applyCors(req, res)) return;
  // ... normal route handling
}).listen(3000);</code></pre>
<p>Key correctness details often gotten wrong:</p>
<ul>
<li><strong>Preflight (\`OPTIONS\`)</strong> is triggered automatically by the browser for "non-simple" requests — custom headers (like \`Authorization\`), methods other than GET/POST/HEAD, or \`Content-Type: application/json\`. The server must respond to \`OPTIONS\` itself, before any auth/route logic runs, or the actual request never gets sent.</li>
<li><strong>\`Access-Control-Allow-Origin: *\`</strong> cannot be combined with \`Access-Control-Allow-Credentials: true\` — browsers reject that combination outright, since it would let any site read authenticated responses. You must echo back a specific validated origin when credentials are involved.</li>
<li><strong>\`Vary: Origin\`</strong> is easy to forget and causes a nasty bug: without it, a CDN/proxy cache can serve one origin's CORS-approved response to a different origin's request, since the cache key wouldn't otherwise account for the Origin header.</li>
</ul>
<p><strong>Interview insight:</strong> emphasize that CORS is a browser-enforced trust mechanism, not a server-side security control — a non-browser client (curl, another server) can call your API regardless of CORS headers; CORS only prevents malicious <em>websites</em> from making unauthorized cross-origin requests on a victim's behalf via their browser.</p>` , difficulty: 'medium', tags: ['http', 'cors', 'security'] },

      { id: 'node-42', q: 'How do you implement Server-Sent Events (SSE) in Node, and how does it compare to WebSockets for streaming updates to a client?', a: `<p>SSE is a simple, one-directional (server → client) streaming protocol built directly on top of plain HTTP — no special handshake or protocol upgrade required, unlike WebSockets. It works by keeping an HTTP response open indefinitely and writing specially-formatted text chunks over time.</p>
<pre><code>http.createServer((req, res) =&gt; {
  if (req.url === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });

    const interval = setInterval(() =&gt; {
      const payload = JSON.stringify({ time: Date.now() });
      // SSE wire format: "data: &lt;payload&gt;\\n\\n" - blank line terminates each event
      res.write(\`data: \${payload}\\n\\n\`);
    }, 1000);

    req.on('close', () =&gt; clearInterval(interval)); // client disconnected - clean up!
    return;
  }
  res.end();
}).listen(3000);

// Client side, no library needed:
// const es = new EventSource('/events');
// es.onmessage = (e) =&gt; console.log(JSON.parse(e.data));</code></pre>
<p><strong>SSE vs WebSockets:</strong></p>
<table><tr><th></th><th>SSE</th><th>WebSockets</th></tr>
<tr><td>Direction</td><td>Server → client only</td><td>Full duplex, both directions</td></tr>
<tr><td>Protocol</td><td>Plain HTTP, no upgrade</td><td>Requires an HTTP Upgrade handshake to a different protocol</td></tr>
<tr><td>Reconnection</td><td>Built into the browser's \`EventSource\` (auto-reconnects, sends \`Last-Event-ID\`)</td><td>Must be implemented manually</td></tr>
<tr><td>Proxy/firewall friendliness</td><td>High — it's just HTTP</td><td>Lower — some older proxies mishandle the upgrade</td></tr>
<tr><td>Binary data</td><td>Text only (UTF-8)</td><td>Supports binary frames</td></tr>
<tr><td>Browser connection limits</td><td>Subject to the browser's per-domain HTTP connection cap over HTTP/1.1 (mitigated by HTTP/2 multiplexing)</td><td>Not subject to the same HTTP connection-count cap</td></tr>
</table>
<p>Choose SSE for one-way live updates (notifications, live dashboards, progress bars, streaming LLM tokens) where you don't need the client to push data back over the same channel — it's simpler to implement and operate than WebSockets. Choose WebSockets when you need true bidirectional, low-latency communication (chat, multiplayer, collaborative editing).</p>
<p><strong>Interview insight:</strong> a strong detail to mention: because SSE responses never end, they interact with the HTTP server timeouts discussed in node-40 — you typically need to explicitly disable or extend request/socket timeouts for SSE endpoints, or they'll be killed by a generic "request took too long" timeout meant for normal requests.</p>` , difficulty: 'medium', tags: ['http', 'sse', 'websockets', 'streaming'] },

      { id: 'node-43', q: 'Explain the WebSocket upgrade handshake and how Node handles it at the http module level.', a: `<p>WebSockets start as a normal HTTP request and then "upgrade" the same underlying TCP connection to a different, persistent binary protocol — this is why the handshake happens over plain \`http\`/\`https\` before switching.</p>
<p><strong>Client sends an HTTP GET request with special headers:</strong></p>
<pre><code>GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13</code></pre>
<p><strong>Server responds with HTTP 101 Switching Protocols</strong> if it accepts the upgrade, computing \`Sec-WebSocket-Accept\` by concatenating the client's key with a fixed magic GUID (\`258EAFA5-E914-47DA-95CA-C5AB0DC85B11\`), SHA-1 hashing it, and base64-encoding the result — this proves the server actually understands the WebSocket protocol (not just blindly echoing) and prevents caching proxies from accidentally answering the request.</p>
<p><strong>Node's \`http\` module exposes this transition via the server's \`'upgrade'\` event</strong> — after this event fires, the raw TCP socket is handed to your code directly; Node's normal request/response machinery steps aside entirely, and from this point on you're speaking raw WebSocket frames over that socket (which is why almost nobody implements this by hand — libraries like \`ws\` handle framing, masking, ping/pong, and fragmentation).</p>
<pre><code>const http = require('http');
const crypto = require('crypto');

const server = http.createServer((req, res) =&gt; res.end('http ok'));

server.on('upgrade', (req, socket, head) =&gt; {
  const key = req.headers['sec-websocket-key'];
  const acceptKey = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\\r\\n' +
    'Upgrade: websocket\\r\\n' +
    'Connection: Upgrade\\r\\n' +
    \`Sec-WebSocket-Accept: \${acceptKey}\\r\\n\\r\\n\`
  );
  // from here on, 'socket' carries raw WebSocket frames - real code uses 'ws' for this part
});

server.listen(3000);</code></pre>
<p>In practice you'd use the \`ws\` npm package (or a framework's built-in support) which listens for \`'upgrade'\` internally and gives you a clean \`WebSocket\` object with \`.send()\`/\`.on('message')\` rather than hand-parsing frames.</p>
<p><strong>Interview insight:</strong> knowing that WebSockets are "just" an HTTP-initiated protocol switch on the same TCP socket (rather than a wholly separate connection) explains why load balancers/proxies need explicit WebSocket support to forward the upgrade correctly, and ties directly into the sticky-sessions discussion in node-37.</p>` , difficulty: 'hard', tags: ['websockets', 'http', 'upgrade'] },

      { id: 'node-44', q: 'Does Node.js support HTTP/2? What changes for server implementation and what benefits does it bring?', a: `<p>Yes — Node has built-in HTTP/2 support via the \`http2\` core module (stable since Node 10), supporting both the full HTTP/2 API and a compatibility API designed to be a near-drop-in replacement for \`http\`/\`https\` code.</p>
<p><strong>Key HTTP/2 benefits over HTTP/1.1:</strong></p>
<ul>
<li><strong>Multiplexing:</strong> many requests/responses share a single TCP connection concurrently, with no head-of-line blocking at the HTTP layer (unlike HTTP/1.1 where pipelining is barely used in practice and browsers cap concurrent connections per host).</li>
<li><strong>Header compression (HPACK):</strong> repeated header fields across requests on the same connection are compressed, reducing overhead for chatty APIs.</li>
<li><strong>Server push</strong> (largely deprecated/removed from browsers now, but was part of the spec): server proactively sends resources before the client asks.</li>
<li><strong>Binary framing</strong> instead of HTTP/1.1's text-based protocol, reducing parsing overhead and ambiguity.</li>
</ul>
<pre><code>const http2 = require('http2');
const fs = require('fs');

// Full HTTP/2 API (typically requires TLS in browsers, though h2c/cleartext works server-to-server)
const server = http2.createSecureServer({
  key: fs.readFileSync('key.pem'),
  cert: fs.readFileSync('cert.pem')
});

server.on('stream', (stream, headers) =&gt; {
  console.log('requested:', headers[':path']);
  stream.respond({ ':status': 200, 'content-type': 'text/plain' });
  stream.end('hello over http/2');
});

server.listen(3000);

// Compatibility API - looks almost exactly like the http module
const compatServer = http2.createSecureServer(options, (req, res) =&gt; {
  res.writeHead(200);
  res.end('works like http.Server');
});</code></pre>
<p>Practical caveats: most browsers only speak HTTP/2 over TLS (\`h2\`), so you effectively need certificates even in development to test real browser HTTP/2 behavior; plaintext HTTP/2 (\`h2c\`) exists but has near-zero browser support and is mainly used for server-to-server or gRPC-style communication. Many production setups still terminate HTTP/2 at a reverse proxy/CDN (nginx, a cloud load balancer) and speak HTTP/1.1 internally to the Node app, since the biggest multiplexing win is on the public, high-latency client-facing hop.</p>
<p><strong>Interview insight:</strong> mention that Express historically has had rougher HTTP/2 support (it wasn't designed around the \`http2\` stream-based API) — many teams get HTTP/2's benefits "for free" by putting a CDN/LB in front rather than adopting the \`http2\` module directly inside their app server.</p>` , difficulty: 'medium', tags: ['http2', 'server'] },

      { id: 'node-45', q: 'Why should you stream a large API response (e.g., a big JSON export or file download) instead of building it fully in memory first?', a: `<p>Building a large response fully in memory (\`res.end(JSON.stringify(hugeArray))\` for tens of thousands of records, or reading an entire file with \`fs.readFile\` before sending it) has three compounding costs that streaming avoids: peak memory, time-to-first-byte, and vulnerability to slow clients.</p>
<ul>
<li><strong>Peak memory:</strong> the full response (plus, for JSON, the in-memory JS object it was serialized from, often 2-5x larger than its serialized size) must fit in memory simultaneously — for many concurrent requests each doing this, memory scales with (response size × concurrent requests), a classic OOM cause under load.</li>
<li><strong>Time-to-first-byte:</strong> the client waits for the entire response to be assembled server-side before receiving any bytes at all, even though HTTP and the client could start processing partial data immediately.</li>
<li><strong>Slow-client amplification:</strong> if a client reads slowly (mobile network, slow disk write), an unstreamed response is already fully resident in server memory regardless — but a streamed response that respects backpressure (see node-26) only keeps a small buffer in flight, so many slow clients don't multiply server memory pressure the way many "already fully buffered" responses would while waiting to be flushed out.</li>
</ul>
<pre><code>// Bad: builds a potentially huge string and array fully in memory first
app.get('/export', async (req, res) =&gt; {
  const rows = await db.query('SELECT * FROM huge_table'); // all rows in memory
  res.json(rows); // full JSON string built in memory before sending
});

// Better: stream rows as they're read from the DB, serialize incrementally
app.get('/export', (req, res) =&gt; {
  res.setHeader('Content-Type', 'application/json');
  res.write('[');
  let first = true;
  const cursor = db.queryCursor('SELECT * FROM huge_table'); // DB driver cursor/stream
  cursor.on('data', (row) =&gt; {
    res.write((first ? '' : ',') + JSON.stringify(row));
    first = false;
  });
  cursor.on('end', () =&gt; res.end(']'));
});

// For static files, always prefer streaming straight to res over readFile+send:
app.get('/download', (req, res) =&gt; {
  fs.createReadStream('big-report.csv').pipe(res);
});</code></pre>
<p><strong>Interview insight:</strong> connect this back to node-26/node-31 — streaming responses only actually protects memory if you also respect \`res.write()\`'s backpressure signal or use \`pipeline()\`; a naive streaming loop that ignores backpressure reintroduces the same unbounded-buffer risk it was meant to solve.</p>` , difficulty: 'medium', tags: ['http', 'streaming', 'performance'] }
    ]},

    { title: 'Error Handling & Debugging', questions: [
      { id: 'node-46', q: 'What is the error-first callback convention, and why did Node adopt it before Promises/async-await existed?', a: `<p>The error-first (or "Node-style") callback convention is: every async callback's first parameter is reserved for an error (\`null\` if none occurred), and the actual result comes as the second (or later) parameter.</p>
<pre><code>fs.readFile('config.json', 'utf8', (err, data) =&gt; {
  if (err) {
    // handle/propagate the error - MUST check this first, every time
    return console.error('failed to read config:', err);
  }
  console.log(JSON.parse(data));
});</code></pre>
<p><strong>Why this convention exists:</strong> JavaScript's \`try/catch\` only works for synchronous throw/catch within the same call stack — it cannot catch an exception thrown inside a callback that runs later, on a different turn of the event loop (by the time the callback runs, the original try/catch's stack frame is long gone). Before Promises were standardized and widely supported, there was no language-level mechanism to propagate an async failure back to the caller — so Node adopted a plain, uniform convention: pass the error as data, as the first argument, and make checking it a manual, explicit responsibility of the callback.</p>
<pre><code>// This does NOT work - the try/catch cannot catch an async error:
try {
  fs.readFile('missing.json', 'utf8', (err, data) =&gt; {
    if (err) throw err; // throwing here is NOT caught by the outer try/catch!
  });
} catch (e) {
  console.log('never reached for the readFile error');
}</code></pre>
<p>This convention's biggest weakness — famously, "callback hell" — is that composing multiple sequential async steps requires deep nesting, and forgetting a single \`if (err)\` check silently swallows errors (execution just continues with \`data\` undefined/garbage). Promises solved both: errors propagate automatically through a \`.catch()\`/\`try/catch\` around \`await\`, and chains are flatter.</p>
<p>Node has largely moved its own APIs to dual-support this — most core modules with callback APIs also expose a Promise-based version (\`fs.promises\`, or \`util.promisify\` to wrap any error-first callback function into a Promise-returning one).</p>
<pre><code>const { promisify } = require('util');
const readFile = promisify(fs.readFile); // now returns a Promise, awaitable, throws catchably
async function loadConfig() {
  try {
    const data = await readFile('config.json', 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('failed to read config:', err);
  }
}</code></pre>
<p><strong>Interview insight:</strong> mention that the error-first convention isn't obsolete — it's still how the underlying C++/libuv-bound bindings surface results into JS, and \`util.promisify\`/\`fs.promises\` are thin wrappers around exactly this pattern, not a different underlying mechanism.</p>` , difficulty: 'easy', tags: ['error-handling', 'callbacks'] },

      { id: 'node-47', q: 'What is the difference between an unhandledRejection and an uncaughtException, and why is "just log and continue" the wrong response to either?', a: `<p><strong>\`uncaughtException\`</strong> fires when a synchronous error (or an error thrown inside a callback) propagates all the way up without being caught by any \`try/catch\`. <strong>\`unhandledRejection\`</strong> fires when a Promise rejects and no \`.catch()\`/\`try-catch-around-await\` ever handles that rejection before the event loop notices (by microtask-queue-drain time).</p>
<pre><code>process.on('uncaughtException', (err, origin) =&gt; {
  console.error('uncaught exception:', err, origin);
});
process.on('unhandledRejection', (reason, promise) =&gt; {
  console.error('unhandled rejection:', reason);
});

setTimeout(() =&gt; { throw new Error('boom'); }); // -&gt; uncaughtException
Promise.reject(new Error('boom2'));               // -&gt; unhandledRejection</code></pre>
<p><strong>Why you should not "just log and keep running":</strong> by the time either event fires, your process is in an <em>unknown state</em>. The error interrupted execution at some arbitrary point — a database transaction might be half-committed, a mutex/lock might never be released, a cache might hold partially-updated data, in-flight requests might be stuck waiting on a promise that will now never resolve. Continuing to serve traffic from this process risks corrupting data or serving bad responses that look successful. The official Node.js guidance (and general Erlang/"let it crash" wisdom Node borrowed) is: <strong>log the error with full context, then exit the process</strong>, and let your process supervisor (PM2, systemd, Kubernetes) restart it into a known-clean state.</p>
<pre><code>process.on('uncaughtException', (err) =&gt; {
  logger.fatal({ err }, 'uncaught exception - shutting down');
  // attempt graceful shutdown (drain connections, node-36 pattern), then:
  process.exit(1);
});</code></pre>
<p>For \`unhandledRejection\` specifically, Node's default behavior has changed across versions — modern Node treats unhandled rejections as seriously as uncaught exceptions and can be configured to crash the process by default (\`--unhandled-rejections=strict\`), because an unhandled rejection is just as much a sign of a logic bug as an uncaught throw — historically it only logged a warning, which let real bugs hide in production silently.</p>
<p><strong>Interview insight:</strong> the strongest answer states plainly: these handlers exist for <em>observability and clean shutdown</em>, not for "catching and recovering" — using them as a global try/catch to keep serving traffic after an unknown-state error is treating a symptom while ignoring the actual bug, and risks worse failures (silent data corruption) than a clean crash-and-restart would.</p>` , difficulty: 'medium', tags: ['error-handling', 'uncaughtexception', 'unhandledrejection'] },

      { id: 'node-48', q: 'What happened to Node.js domains, and what replaced them?', a: `<p>\`domain\` was Node's original (circa Node 0.8) attempt at solving a real problem: propagating errors from arbitrary async operations (timers, I/O callbacks, nested async work) to a single centralized error handler, similar in spirit to a "context" that follows async execution across callback boundaries — conceptually close to what \`try/catch\` gives you for sync code.</p>
<pre><code>// domain - DEPRECATED, do not use in new code
const domain = require('domain');
const d = domain.create();
d.on('error', (err) =&gt; console.error('domain caught:', err));
d.run(() =&gt; {
  setTimeout(() =&gt; { throw new Error('boom'); }); // domain catches this
});</code></pre>
<p><strong>Why it was deprecated:</strong> domains had a fundamentally leaky implementation — they worked by monkey-patching \`EventEmitter\` and core async APIs to tag callbacks with the "active domain," which was fragile (third-party code and native bindings didn't always propagate domain context correctly), had real performance overhead, and encouraged exactly the "catch and keep running in an unknown state" anti-pattern discussed in node-47. The Node.js team formally deprecated it and explicitly recommends against using it in new code.</p>
<p><strong>What replaced it, conceptually:</strong></p>
<ul>
<li><strong>Promises/async-await</strong> now handle the vast majority of what domains were used for — errors propagate naturally through an \`await\` chain and are catchable with ordinary \`try/catch\`, without any monkey-patching.</li>
<li><strong>\`AsyncLocalStorage\`</strong> (part of the \`async_hooks\` module) is the modern replacement for domains' other use case — propagating request-scoped <em>context</em> (like a request ID or user session) across async boundaries, e.g., for logging/tracing — without needing to thread a parameter through every function call.</li>
</ul>
<pre><code>const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();

http.createServer((req, res) =&gt; {
  const requestId = crypto.randomUUID();
  als.run({ requestId }, () =&gt; {
    handleRequest(req, res); // any nested async call can read als.getStore().requestId
  });
}).listen(3000);

function logSomewhereDeepInTheCallStack(msg) {
  const store = als.getStore();
  console.log(\`[\${store?.requestId}] \${msg}\`); // context "just follows" the async chain
}</code></pre>
<p><strong>Interview insight:</strong> knowing domains exist historically but are deprecated — and naming \`AsyncLocalStorage\` as the modern context-propagation tool actually used in production logging/tracing (e.g., correlating all logs for one request) — is exactly the kind of "knows the history and the current best practice" answer senior interviews reward.</p>` , difficulty: 'medium', tags: ['domains', 'asynclocalstorage', 'deprecated'] },

      { id: 'node-49', q: 'How do EventEmitter error events work, and what happens if you forget to handle one?', a: `<p>\`EventEmitter\` treats the \`'error'\` event as special-cased, unlike every other event name. If an \`'error'\` event is emitted and there is <strong>no listener registered</strong> for it, Node throws that error synchronously (re-throwing it up the call stack, which typically then surfaces as an \`uncaughtException\` if nothing else catches it) — crashing the process by default.</p>
<pre><code>const { EventEmitter } = require('events');
const emitter = new EventEmitter();

emitter.emit('error', new Error('oops'));
// Uncaught Error: oops
//     (thrown because there is no 'error' listener registered)
// -&gt; crashes the process</code></pre>
<p>This is a deliberate design choice: many core Node objects are EventEmitters (streams, sockets, child processes, HTTP servers), and errors on them (a broken socket, a failed write, a stream that errors mid-pipe) are common and easy to silently ignore if the API just let them vanish. Making unhandled \`'error'\` events fatal forces you to acknowledge them somewhere.</p>
<pre><code>const net = require('net');
const socket = net.createConnection(9999, 'unreachable-host.invalid');

// WITHOUT this listener, a connection failure crashes the whole process:
socket.on('error', (err) =&gt; {
  console.error('connection failed:', err.message);
});</code></pre>
<p>Practical implications this creates:</p>
<ul>
<li>Every stream, socket, or EventEmitter-based resource you create that can plausibly fail needs an \`'error'\` listener — this is why libraries and linters often flag missing error handlers on streams as a real bug, not just style.</li>
<li>When composing streams with \`.pipe()\`, errors on the source are NOT automatically forwarded to the destination's listeners (see node-27) — each stream in a manually-piped chain needs its own \`'error'\` handling, which is exactly why \`pipeline()\` is preferred; it centralizes this.</li>
<li>\`emitter.listenerCount('error')\` or checking \`emitter.listeners('error').length\` before emitting is sometimes used defensively in library code that isn't sure whether the consumer attached a handler.</li>
</ul>
<p><strong>Interview insight:</strong> a great concrete example to cite: forgetting \`.on('error', ...)\` on a \`net.Socket\` or a database client's connection object is one of the most common causes of a Node service that "randomly" crashes in production only under specific network conditions (a downstream host being briefly unreachable) — because locally, that error path is rarely exercised.</p>` , difficulty: 'medium', tags: ['eventemitter', 'error-handling'] },

      { id: 'node-50', q: 'How do you diagnose a memory leak in a running Node.js process?', a: `<p>Memory leak diagnosis in Node follows a repeatable process: confirm growth, capture heap snapshots, diff them, and trace retained objects back to a root cause.</p>
<p><strong>1. Confirm it's actually growing, not just GC being lazy:</strong></p>
<pre><code>setInterval(() =&gt; {
  const mem = process.memoryUsage();
  console.log('rss:', (mem.rss / 1e6).toFixed(1), 'MB, heapUsed:', (mem.heapUsed / 1e6).toFixed(1), 'MB');
}, 5000);
// steadily increasing heapUsed across many GC cycles (not just sawtooth) = real leak</code></pre>
<p><strong>2. Capture heap snapshots</strong> via the \`--inspect\` flag and Chrome DevTools, or programmatically:</p>
<pre><code>node --inspect server.js
// open chrome://inspect in Chrome, connect, use the Memory tab to take heap snapshots

// or programmatically, e.g., triggered by a debug endpoint (NEVER expose in production unauthenticated!)
const v8 = require('v8');
const fs = require('fs');
app.get('/debug/heapdump', (req, res) =&gt; {
  const snapshotStream = v8.getHeapSnapshot();
  const file = fs.createWriteStream(\`/tmp/heap-\${Date.now()}.heapsnapshot\`);
  snapshotStream.pipe(file);
  file.on('finish', () =&gt; res.send('done'));
});</code></pre>
<p><strong>3. Take two snapshots under load, separated by time</strong> (e.g., 10 minutes apart while traffic continues), and load both into Chrome DevTools' Memory panel using the <strong>"Comparison"</strong> view — this shows exactly which object types/constructors grew in count between the two snapshots, which is far more actionable than a single snapshot's static view.</p>
<p><strong>4. Trace retainers:</strong> for a growing object type, DevTools' "retainers" tree shows the reference chain keeping those objects alive — the leak is almost always something still holding a reference that should have been released.</p>
<p><strong>Common leak sources to check first:</strong></p>
<ul>
<li>Event listeners added repeatedly without removal (\`emitter.on()\` in a loop/per-request without a matching \`.off()\`/\`.removeListener()\`) — Node even warns about this via \`MaxListenersExceededWarning\`.</li>
<li>Closures capturing large objects unintentionally (e.g., a cache callback capturing the entire request object).</li>
<li>Unbounded caches/maps (a \`Map\` used as a cache with no eviction policy or TTL, keyed by something unbounded like user IDs or request IDs).</li>
<li>Timers/intervals never cleared (\`setInterval\` without a matching \`clearInterval\` when the associated resource is torn down).</li>
<li>Global arrays/objects accumulating entries (e.g., pushing every processed item to an in-memory log array "for debugging").</li>
</ul>
<p><strong>Interview insight:</strong> mention \`clinic.js\`'s \`heapprofiler\` or \`0x\` as higher-level tools that automate snapshot diffing, and that in containerized production environments, correlating a slow RSS climb with \`OOMKilled\` pod restarts in Kubernetes events is often the first real signal that triggers this whole investigation.</p>` , difficulty: 'hard', tags: ['debugging', 'memory-leak', 'inspect'] },

      { id: 'node-51', q: 'Name the most common real-world sources of memory leaks in Node.js applications.', a: `<p>Beyond the general diagnosis process (node-50), certain leak patterns recur constantly across real Node codebases:</p>
<ul>
<li><strong>Unbounded in-memory caches:</strong> a \`Map\`/plain object used as a cache (memoized results, session data, rate-limit counters) with no max size and no TTL eviction. Every unique key ever seen accumulates forever. Fix: use an LRU cache with a max size (e.g., \`lru-cache\`) or move to an external store (Redis) with TTLs.</li>
<li><strong>Forgotten event listeners:</strong> attaching a listener to a long-lived emitter (e.g., a shared \`EventEmitter\`, a process-wide event bus, \`process\` itself) inside a per-request or per-connection handler without ever removing it — each request adds one more listener that outlives the request.</li>
<pre><code>// leak: a new listener is added on every request, never removed
app.get('/subscribe', (req, res) =&gt; {
  sharedEmitter.on('update', (data) =&gt; res.write(data)); // accumulates forever across requests
});</code></pre>
<li><strong>Closures over large scopes:</strong> a callback (especially one stored long-term, like a cache value or a timer callback) that captures an entire outer object/request by closure when it only needed one field from it — the whole object graph stays reachable.</li>
<li><strong>Uncanceled timers:</strong> \`setInterval\` created per-connection/per-session but never \`clearInterval\`'d when that connection/session ends — especially easy to introduce in WebSocket "heartbeat" or polling logic.</li>
<li><strong>Global arrays used as logs/queues:</strong> pushing items to a module-level array (for retry queues, deferred processing, "just in case" debug logging) without ever removing processed entries.</li>
<li><strong>Detached DOM-like patterns in server-side contexts:</strong> less common than in browsers, but analogous — holding references to large buffers/streams (e.g., an entire file's Buffer) in a long-lived object after they're no longer needed.</li>
<li><strong>Native addon leaks:</strong> memory allocated by a native (C++) addon that isn't tracked by V8's GC at all — shows up as high RSS with a <em>flat</em> \`heapUsed\` in \`process.memoryUsage()\`, a strong signal to look outside the JS heap entirely (image processing libraries, certain database drivers).</li>
</ul>
<pre><code>// Distinguishing JS-heap leaks from native/off-heap leaks:
const mem = process.memoryUsage();
console.log({
  rss: mem.rss,               // total resident memory (JS heap + native + buffers)
  heapUsed: mem.heapUsed,     // V8 JS heap only
  external: mem.external,     // memory used by C++ objects bound to JS (e.g., Buffers)
});
// rss growing while heapUsed stays flat -&gt; look at 'external'/native code, not JS objects</code></pre>
<p><strong>Interview insight:</strong> the \`rss\` vs \`heapUsed\` vs \`external\` distinction in \`process.memoryUsage()\` is a great fact to volunteer — it immediately tells you whether to go looking in JS object graphs (heap snapshots) or in native/Buffer-heavy code paths, cutting investigation time significantly.</p>` , difficulty: 'medium', tags: ['memory-leak', 'debugging'] }
    ]},

    { title: 'Security & Production Practice', questions: [
      { id: 'node-52', q: 'What are best practices for managing environment variables and secrets in a Node.js application?', a: `<p>Secrets (API keys, database credentials, signing keys) must never live in source control, and how you supply them differs meaningfully between local development and production.</p>
<ul>
<li><strong>Never commit \`.env\` files with real secrets</strong> — commit a \`.env.example\` with placeholder keys/structure instead, and add \`.env\` to \`.gitignore\`. Locally, \`dotenv\` (or Node's native \`--env-file\` flag in modern versions) loads a \`.env\` file into \`process.env\`.</li>
<li><strong>In production, use a real secrets manager</strong> rather than \`.env\` files on disk — AWS Secrets Manager/Parameter Store, GCP Secret Manager, HashiCorp Vault, or your orchestrator's native secret objects (Kubernetes \`Secret\`s mounted as env vars or files). These provide access auditing, rotation, and encryption-at-rest that a flat file on a server does not.</li>
<li><strong>Validate required env vars at startup, fail fast:</strong> don't let a missing \`DATABASE_URL\` surface as a confusing runtime error three requests in — check and crash immediately with a clear message if required config is absent.</li>
</ul>
<pre><code>const required = ['DATABASE_URL', 'JWT_SECRET', 'REDIS_URL'];
const missing = required.filter((k) =&gt; !process.env[k]);
if (missing.length) {
  console.error('Missing required env vars:', missing.join(', '));
  process.exit(1);
}</code></pre>
<ul>
<li><strong>Remember \`process.env\` values are always strings</strong> — \`process.env.PORT\` is \`"3000"\` not \`3000\`, and \`process.env.FEATURE_FLAG === false\` is never true because it's the string \`"false"\`; always explicitly coerce/parse (\`Number(process.env.PORT)\`, \`process.env.FLAG === 'true'\`).</li>
<li><strong>Never log \`process.env\` wholesale</strong> or include it in error reports/crash dumps sent to third-party services — a stack trace or debug log that accidentally serializes the full environment is a common accidental secret leak vector.</li>
<li><strong>Rotate and scope credentials narrowly</strong> — a database user used by the app should have only the privileges the app actually needs (no \`DROP TABLE\` rights for a read-mostly API), limiting blast radius if a secret does leak.</li>
<li><strong>Use different secrets per environment</strong> (dev/staging/prod) so a leaked staging credential can't be used against production.</li>
</ul>
<p><strong>Interview insight:</strong> mention that many real incidents come not from someone reading a \`.env\` file directly, but from secrets leaking indirectly — committed by accident, printed in CI logs, embedded in a client-side bundle because an env var without a build-tool-specific prefix (e.g., \`NEXT_PUBLIC_\`/\`REACT_APP_\`) got inlined into frontend code.</p>` , difficulty: 'easy', tags: ['security', 'secrets', 'production'] },

      { id: 'node-53', q: 'What is npm supply-chain risk, and what practices mitigate it (npm audit and beyond)?', a: `<p>Every \`npm install\` pulls in not just your direct dependencies but their entire transitive dependency tree — often hundreds or thousands of packages maintained by strangers, any one of which can be compromised (via a maintainer account takeover, a malicious version publish, or a dependency confusion attack) and have its code run with full privileges inside your application/build process.</p>
<p><strong>\`npm audit\`</strong> checks your installed dependency tree against the npm/GitHub advisory database for known vulnerabilities, reporting severity and suggesting fixes (\`npm audit fix\`, which upgrades within semver ranges; \`npm audit fix --force\` can bump major versions and break things, use carefully).</p>
<pre><code>npm audit                 # report vulnerabilities in the dependency tree
npm audit --production    # only check deps that ship to production (skip devDependencies)
npm audit fix             # auto-upgrade to patched versions within semver ranges</code></pre>
<p>\`npm audit\` alone is necessary but not sufficient — it only catches <em>known, disclosed</em> vulnerabilities, not zero-days, and not intentionally malicious packages that haven't been flagged yet. Broader mitigations:</p>
<ul>
<li><strong>Lockfiles committed and used in CI</strong> (\`package-lock.json\`, \`npm ci\` instead of \`npm install\` in CI/deploy) — pins exact resolved versions so a build isn't silently using a different (possibly compromised) transitive version than what was tested.</li>
<li><strong>Minimize dependency count</strong> — every added package (and its own dependencies) is added attack surface; prefer a well-audited small utility or a few lines of your own code over pulling in a large package for a trivial task.</li>
<li><strong>Pin exact versions for critical/sensitive dependencies</strong> rather than broad semver ranges, and review diffs before bumping.</li>
<li><strong>Use automated dependency update tooling with review gates</strong> (Dependabot, Renovate) so upgrades are visible PRs, not silent \`npm install\` drift.</li>
<li><strong>Consider a private registry proxy/allowlist</strong> (Artifactory, npm's own private registry features) for organizations wanting to vet packages before they're installable at all.</li>
<li><strong>Be wary of postinstall scripts</strong> — a package can run arbitrary code during \`npm install\` itself, before your application code ever executes; \`npm install --ignore-scripts\` (or CI-level policies restricting this) reduces this specific vector, though it can break packages that legitimately need to build native bindings.</li>
</ul>
<p><strong>Interview insight:</strong> cite a known real-world example if asked (e.g., the \`event-stream\` incident, where a popular package's maintainer handed control to an attacker who added a bitcoin-wallet-stealing payload targeting a specific downstream app) — it demonstrates the risk isn't theoretical and grounds the "why" behind lockfiles and audit tooling.</p>` , difficulty: 'medium', tags: ['security', 'npm', 'supply-chain'] },

      { id: 'node-54', q: 'What are eval/deserialization risks and ReDoS in Node.js, and how do you avoid them?', a: `<p>These are three related classes of "your own code becomes the attack" vulnerabilities, all stemming from treating untrusted input as executable logic in some form.</p>
<p><strong>\`eval\`/\`Function\`/\`vm\` risks:</strong> \`eval(userInput)\`, \`new Function(userInput)()\`, or naive template-engine implementations that interpolate user input directly into executable code let an attacker run arbitrary JavaScript with your process's full privileges (reading env vars/secrets, making outbound network calls, reading the filesystem). Node's \`vm\` module ("sandboxing") is <strong>not a real security boundary</strong> despite the name — it's well-documented and widely exploited that \`vm\` contexts can escape to the surrounding process's globals via prototype pollution tricks; true untrusted-code execution needs OS-level isolation (a separate process with restricted privileges, a container, or a proper sandboxing service), not \`vm\`.</p>
<pre><code>// Never do this with untrusted input:
const result = eval(req.body.expression);         // arbitrary code execution
const config = new Function('return ' + req.body.config)(); // same risk

// Safer: use a real, restricted parser/evaluator for the specific need
// e.g., a math-expression-only library, or JSON.parse for data (never eval for JSON!)</code></pre>
<p><strong>Deserialization risks:</strong> deserializing untrusted data with a format/library that can reconstruct arbitrary objects or trigger code execution as a side effect (historically, some \`node-serialize\`-style libraries let a crafted payload execute code during deserialization via an "immediately invoked function" trick embedded in the serialized string) is dangerous. \`JSON.parse\` itself is safe (it only produces plain data, never executes code), but always validate the resulting shape (with a schema validator like \`zod\`/\`joi\`) before trusting it, since "safe from code execution" isn't the same as "safe to use unchecked."</p>
<p><strong>ReDoS (Regular Expression Denial of Service):</strong> certain regex patterns have catastrophic backtracking on specific crafted inputs — the engine's matching time grows exponentially with input length for some patterns, so a small malicious string (a few dozen characters) can pin a CPU core at 100% for seconds to minutes, and because JS regex execution is synchronous, it blocks the entire event loop, taking down the whole process's request handling, not just the one bad request.</p>
<pre><code>// Vulnerable pattern: nested quantifiers cause catastrophic backtracking
const evilRegex = /^(a+)+$/;
evilRegex.test('a'.repeat(30) + '!'); // hangs for a very long time, blocking the event loop

// Mitigations:
// 1. Avoid nested/ambiguous quantifiers like (a+)+ or (a|a)*
// 2. Use a ReDoS-detection linter (eslint-plugin-security, safe-regex)
// 3. For untrusted input, enforce a max length before regex matching
// 4. Consider RE2-based engines (no backtracking, linear time) for user-supplied patterns
if (input.length &gt; 1000) throw new Error('input too long');
</code></pre>
<p><strong>Interview insight:</strong> the strongest point to make across all three: the common thread is "untrusted input reaching a code path with more power than plain data handling" — eval executes it as code, unsafe deserialization can trigger code execution as a side effect, and ReDoS weaponizes computation itself as a denial-of-service vector; the fix is always to minimize the power given to untrusted input (validate, sandbox properly, bound computation).</p>` , difficulty: 'hard', tags: ['security', 'redos', 'eval', 'deserialization'] },

      { id: 'node-55', q: 'What production hygiene practices (rate limiting, security headers, input validation, running as non-root, health checks) should every Node service have?', a: `<p>These are the baseline operational/security practices expected of any production Node HTTP service, regardless of framework.</p>
<p><strong>Rate limiting:</strong> protects against brute-force auth attempts, scraping, and simple denial-of-service from a single client. Implement per-IP/per-user/per-API-key limits (e.g., \`express-rate-limit\` backed by Redis for multi-instance consistency, since in-memory counters don't share state across cluster workers/replicas — see node-33/node-37 for why a shared store matters here too).</p>
<pre><code>const rateLimit = require('express-rate-limit');
app.use('/api/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 5 })); // 5 attempts / 15 min</code></pre>
<p><strong>Security headers:</strong> \`helmet\` sets a bundle of defensive HTTP response headers in one call — \`Content-Security-Policy\` (restricts what scripts/resources a page may load, mitigating XSS impact), \`Strict-Transport-Security\` (forces HTTPS), \`X-Content-Type-Options: nosniff\` (prevents MIME-sniffing attacks), \`X-Frame-Options\`/\`frame-ancestors\` (clickjacking protection).</p>
<pre><code>const helmet = require('helmet');
app.use(helmet());</code></pre>
<p><strong>Input validation:</strong> validate every external input (body, query, params, headers) against an explicit schema (\`zod\`, \`joi\`, \`yup\`) before it reaches business logic — reject unexpected shapes early rather than trusting TypeScript types (which are erased at runtime and provide zero runtime protection against malformed actual input).</p>
<p><strong>Running as non-root:</strong> containers/servers should run the Node process as an unprivileged user, so a remote code execution vulnerability doesn't hand an attacker root on the host/container. In Docker: \`USER node\` (the official Node images ship a non-root \`node\` user) rather than the default root.</p>
<pre><code># Dockerfile
FROM node:20-slim
USER node
WORKDIR /app
COPY --chown=node:node . .
CMD ["node", "server.js"]</code></pre>
<p><strong>Health checks:</strong> expose a lightweight \`/healthz\`/\`/readyz\` endpoint an orchestrator can poll — distinguish <strong>liveness</strong> (is the process alive at all, restart if not) from <strong>readiness</strong> (is it able to serve traffic right now, e.g., DB connection established — remove from load-balancer rotation if not, without necessarily restarting).</p>
<pre><code>app.get('/healthz', (req, res) =&gt; res.sendStatus(200)); // liveness - just "am I running"
app.get('/readyz', async (req, res) =&gt; {
  try {
    await db.query('SELECT 1');
    res.sendStatus(200);
  } catch {
    res.sendStatus(503); // not ready - stop routing traffic here
  }
});</code></pre>
<p><strong>Interview insight:</strong> tie rate limiting and health checks back to statefulness — both are correctness traps in a horizontally-scaled deployment unless backed by shared state (Redis for rate-limit counters) or properly scoped per-instance (readiness reflecting that specific instance's actual dependencies), a detail many candidates miss when they've only tested locally with one process.</p>` , difficulty: 'medium', tags: ['security', 'production', 'rate-limiting', 'health-checks'] },

      { id: 'node-56', q: 'What does "structured logging" mean, and why does it matter more in Node.js production systems than console.log-style output?', a: `<p>Structured logging means emitting logs as machine-parseable data (almost always JSON, one object per line) with consistent fields, rather than free-form human-readable strings. The difference matters enormously at production scale because logs are consumed by log aggregation/search systems (Datadog, ELK/OpenSearch, CloudWatch Logs Insights, Loki), not read line-by-line by a human tailing a terminal.</p>
<pre><code>// Unstructured - hard to query/filter/aggregate at scale:
console.log('User ' + userId + ' failed login from ' + ip + ' at ' + new Date());

// Structured - every field is independently queryable/filterable/aggregatable:
logger.warn({
  event: 'login_failed',
  userId,
  ip,
  requestId,
  timestamp: new Date().toISOString()
}, 'login attempt failed');
// -&gt; {"level":"warn","event":"login_failed","userId":"u_123","ip":"1.2.3.4","requestId":"r_abc","msg":"login attempt failed","time":"..."}</code></pre>
<p>With structured logs you can trivially ask "show me all \`login_failed\` events for \`ip=1.2.3.4\` in the last hour" as a direct query against indexed fields — with unstructured string logs, you're stuck writing fragile regexes against free text, and every developer tends to format similar log lines slightly differently, defeating aggregation entirely.</p>
<p><strong>Key structured logging practices:</strong></p>
<ul>
<li><strong>Use a real logging library</strong> (\`pino\`, \`winston\`) rather than raw \`console.log\` — they handle log levels, JSON serialization, and are significantly faster than \`console.log\` at high volume (\`pino\` in particular is designed to minimize serialization overhead).</li>
<li><strong>Include a correlation/request ID</strong> on every log line for a given request (propagated via \`AsyncLocalStorage\`, see node-48) so you can pull every log entry related to one request across multiple services/log lines.</li>
<li><strong>Never log secrets/PII directly</strong> — redact tokens, passwords, full credit card numbers before logging (many logging libraries support redaction paths configured up front).</li>
<li><strong>Log levels used consistently</strong> (\`debug\`/\`info\`/\`warn\`/\`error\`/\`fatal\`) so alerting/dashboards can filter by severity rather than parsing message text to guess importance.</li>
<li><strong>Write to stdout/stderr, not directly to files</strong> in containerized environments — let the container runtime/orchestrator handle log collection and shipping (the "logs as event streams" principle from the twelve-factor app methodology), rather than each app instance managing its own file rotation.</li>
</ul>
<p><strong>Interview insight:</strong> mention that \`pino\`'s design philosophy (minimal synchronous work in the hot path, offloading formatting/transport to a separate worker/transport step) is itself a direct application of "don't block the event loop" — even your logging library choice can become an event-loop-blocking bottleneck at high log volume if chosen naively.</p>` , difficulty: 'easy', tags: ['logging', 'production', 'observability'] },

      { id: 'node-57', q: 'What does "zero-downtime deployment" mean for a Node.js service, and what has to be true for it to actually work?', a: `<p>Zero-downtime deployment means rolling out a new version of your service without any window where incoming requests are refused or dropped — users never see a connection error or a 502 during a deploy. Achieving this requires several pieces to work together; missing any one of them reintroduces a downtime window.</p>
<ul>
<li><strong>Multiple running instances</strong> (at least 2, ideally more) — a single-instance deploy can never be zero-downtime, since restarting the only instance necessarily has a gap. This is the baseline requirement for a rolling deploy.</li>
<li><strong>Rolling restart, not restart-all-at-once</strong> — the orchestrator (Kubernetes rolling update, PM2 \`reload\`, a load-balancer-driven blue/green swap) brings up new instances and only removes old ones once new ones are confirmed healthy, keeping total capacity above zero throughout.</li>
<li><strong>Readiness checks gating traffic</strong> (see node-55) — a newly started instance must not receive traffic until it has actually finished initializing (DB connections established, caches warmed) — without this, the orchestrator might route requests to an instance that's "up" but not actually ready, causing errors right after each rollout step.</li>
<li><strong>Graceful shutdown on the old instances</strong> (see node-36) — \`SIGTERM\` must trigger draining in-flight requests before the old instance actually stops, not an abrupt \`process.exit()\`, or requests in flight at the moment of rollout are dropped.</li>
<li><strong>Deregistration-before-shutdown ordering</strong> — the load balancer must stop routing new requests to an instance <em>before</em> that instance starts refusing them, with enough overlap time; getting this ordering backward causes a burst of connection errors right at the handoff moment even with otherwise-correct graceful shutdown code.</li>
<li><strong>Backward-compatible changes across the deploy window</strong> — during a rolling deploy, old and new code versions run <em>simultaneously</em> for a period. Database migrations, message formats, and API contracts must be compatible with both the old and new code during that overlap (e.g., add a new column with a default rather than renaming/dropping a column the old code still reads), or you'll get errors from whichever version encounters data/requests it doesn't understand.</li>
</ul>
<pre><code># Kubernetes rolling update strategy - the orchestrator handles the "how"
spec:
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0   # never drop below full desired capacity
      maxSurge: 1         # bring up one extra new pod before removing an old one
  template:
    spec:
      containers:
      - name: app
        readinessProbe:
          httpGet: { path: /readyz, port: 3000 }
        livenessProbe:
          httpGet: { path: /healthz, port: 3000 }
        terminationGracePeriodSeconds: 30 # time allowed for SIGTERM-triggered graceful shutdown</code></pre>
<p><strong>Interview insight:</strong> the backward-compatibility-during-overlap point is the one most candidates miss — they focus entirely on the Node process's own shutdown code and forget that a rolling deploy is, by definition, a period where two versions of your application (and possibly two versions of your understanding of the database schema) are live at the same time.</p>` , difficulty: 'hard', tags: ['deployment', 'production', 'zero-downtime'] }
    ]}
  ]
});
