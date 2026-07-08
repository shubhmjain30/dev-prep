window.QB = window.QB || [];
window.QB.push({
  id: 'express', title: 'Express.js', icon: '🚂', order: 8,
  sections: [
    { title: 'Middleware Fundamentals', questions: [
      { id: 'exp-1', q: 'What is middleware in Express, and what is its exact function signature? How does next() work?', a: `<p>An Express application is fundamentally a pipeline of <strong>middleware functions</strong> — functions that receive the request and response objects, and a handle to invoke the next function in the chain. Every route handler is itself just middleware.</p>
<pre><code>function myMiddleware(req, res, next) {
  // read/mutate req, res
  // ...
  next(); // hand off to the next middleware
}
app.use(myMiddleware);</code></pre>
<p>The signature is <code>(req, res, next)</code>. Inside, a middleware can do one of three things:</p>
<ul>
<li><strong>Call <code>next()</code></strong> — control passes to the next matching middleware/route in the stack. Nothing is returned by <code>next()</code> itself; it just invokes the next function synchronously in the current call.</li>
<li><strong>End the response</strong> — call <code>res.send()</code>, <code>res.json()</code>, <code>res.end()</code>, etc. The chain stops; no further middleware runs for this request (unless it was already scheduled via listeners).</li>
<li><strong>Call <code>next(err)</code></strong> — Express detects an argument was passed and skips all remaining regular middleware/routes, jumping directly to the nearest error-handling middleware (4-arg signature).</li>
</ul>
<p>Internally, Express keeps an array of registered layers per app/router. Dispatch is a recursive function (<code>next</code> is that function bound to an index cursor) that pops the next matching layer, executes it, and passes itself as the <code>next</code> callback. If you forget to call <code>next()</code> and don't send a response, the request hangs forever — client sees a timeout, not an error.</p>
<p>Middleware can be mounted globally (<code>app.use(fn)</code>), per-path (<code>app.use('/api', fn)</code>), or per-route (<code>app.get('/x', mw1, mw2, handler)</code>) — an array of functions runs left to right.</p>`, difficulty: 'easy', tags: ['middleware', 'fundamentals'] },
      { id: 'exp-2', q: 'Why does the order in which middleware is registered matter? Give a concrete example of a bug caused by wrong ordering.', a: `<p>Express executes middleware in the exact order they were <code>app.use()</code>'d or attached to a route — there is no reordering, priority, or dependency resolution. Because each middleware decides whether to call <code>next()</code>, ordering determines both <em>whether</em> later code runs and <em>what state</em> (parsed body, auth info, etc.) is available to it.</p>
<h4>Classic ordering bugs</h4>
<pre><code>// BUG: auth runs before body is parsed — req.body is undefined
app.use(authMiddleware);
app.use(express.json());
app.post('/login', (req, res) =&gt; {
  console.log(req.body); // undefined if authMiddleware also needed req.body
});

// BUG: error handler defined before routes never catches anything
app.use(errorHandler); // 4-arg middleware
app.get('/users', getUsers); // errors thrown here never reach errorHandler above it

// BUG: static middleware after routes means a route matching "/index.html" would
// shadow the static file, or vice versa depending on which is registered first
app.get('*', catchAllHandler);
app.use(express.static('public')); // never reached — catch-all already responded
</code></pre>
<h4>Correct conventional order</h4>
<ol>
<li>Security/parsing middleware: <code>helmet</code>, <code>cors</code>, <code>express.json()</code>, <code>cookie-parser</code></li>
<li>Logging (<code>morgan</code>) — early, so it logs even requests that later fail</li>
<li>Session/auth middleware that later routes depend on</li>
<li>Static file serving (often before routes, so assets bypass business logic)</li>
<li>Application routes</li>
<li>404 handler (a catch-all middleware with no matching route)</li>
<li>Centralized error-handling middleware — always <strong>last</strong>, because <code>next(err)</code> searches forward through the stack from the point it was called, not backward</li>
</ol>
<p>The general rule: middleware that produces data another middleware depends on must be registered first; the error handler and 404 handler must be registered last since Express only looks "downstream" of the current position for the next matching layer.</p>`, difficulty: 'easy', tags: ['middleware', 'ordering'] },
      { id: 'exp-3', q: 'Write a custom logging middleware and a request-timing middleware from scratch.', a: `<p>Both are plain middleware functions that wrap the request/response lifecycle without altering the response body — a good example of the "decorator" role middleware plays.</p>
<h4>Logging middleware</h4>
<pre><code>function logger(req, res, next) {
  const { method, originalUrl, ip } = req;
  console.log(\`[\${new Date().toISOString()}] \${method} \${originalUrl} from \${ip}\`);
  next();
}
app.use(logger);</code></pre>
<h4>Timing middleware</h4>
<p>To measure total request duration you must hook the <code>res</code> <strong>finish</strong> event, because <code>next()</code> only marks the start of downstream processing — it returns long before the response is actually sent. High-resolution time comes from <code>process.hrtime.bigint()</code> to avoid clock-drift issues with <code>Date.now()</code>.</p>
<pre><code>function timing(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () =&gt; {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(\`\${req.method} \${req.originalUrl} \${res.statusCode} - \${durationMs.toFixed(2)}ms\`);
  });
  next();
}
app.use(timing);</code></pre>
<p>Key details interviewers probe:</p>
<ul>
<li><code>res.on('finish')</code> fires after the response has been fully flushed to the socket; <code>res.on('close')</code> fires if the connection was terminated early (client aborted) — use both if you need to distinguish completed vs aborted requests.</li>
<li>Register timing/logging middleware as early as possible so it wraps everything downstream, including errors (status codes set by the error handler are still visible in <code>res.statusCode</code> at 'finish' time).</li>
<li>Avoid doing this work synchronously inside the handler itself — middleware composition keeps cross-cutting concerns out of business logic.</li>
</ul>`, difficulty: 'medium', tags: ['middleware', 'logging'] },
      { id: 'exp-4', q: 'Write a custom authentication middleware. What are the important edge cases?', a: `<p>Auth middleware validates a credential (typically a Bearer JWT), attaches identity to <code>req</code>, and either calls <code>next()</code> or short-circuits with a 401/403 — it never lets a request without a next() proceed to route logic.</p>
<pre><code>const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const header = req.headers.authorization; // "Bearer &lt;token&gt;"
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, roles: payload.roles };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
}

app.get('/profile', requireAuth, (req, res) =&gt; res.json(req.user));</code></pre>
<h4>Edge cases interviewers expect you to name</h4>
<ul>
<li><strong>Always <code>return</code> after sending an error response</strong> — otherwise execution falls through to <code>next()</code> as well, causing "headers already sent" errors.</li>
<li><strong>jwt.verify throws synchronously</strong> for invalid/expired tokens — must be inside try/catch (this is <em>not</em> the async-handler problem since it's synchronous).</li>
<li><strong>Differentiate 401 (unauthenticated) vs 403 (authenticated but forbidden)</strong> — a separate authorization/roles middleware layered after this one.</li>
<li><strong>Constant-time comparison</strong> isn't relevant for JWT verify (HMAC/RSA already handles this) but matters for API-key string comparisons — use <code>crypto.timingSafeEqual</code> to avoid timing attacks.</li>
<li>Make the middleware composable: export it so it can be applied per-router (<code>router.use(requireAuth)</code>) rather than duplicated per-route.</li>
</ul>`, difficulty: 'medium', tags: ['middleware', 'auth', 'jwt'] },
      { id: 'exp-5', q: 'How does error-handling middleware differ from regular middleware? Why must it have exactly 4 arguments?', a: `<p>Error-handling middleware is declared with <strong>four</strong> parameters instead of three:</p>
<pre><code>app.use((err, req, res, next) =&gt; {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({ error: err.message });
});</code></pre>
<p>Express identifies it purely by <strong>arity</strong> — it inspects <code>fn.length</code> (the number of declared parameters) when the layer is registered. If <code>fn.length === 4</code>, Express marks that layer as an error handler and it will only be invoked when the dispatcher is walking the stack in "error mode" (i.e. someone called <code>next(err)</code> or a synchronous handler threw). Regular 3-arg (or fewer) middleware is skipped entirely while in error mode, and error-handling middleware is skipped entirely during normal dispatch.</p>
<p>This has a subtle but critical consequence: <strong>you cannot omit the unused parameter</strong>, even though linters flag it as unused. Writing <code>(err, req, res) =&gt; {}</code> (3 args) makes Express treat it as ordinary middleware — it will never run for errors. The convention is to disable the lint rule or prefix unused args, but the arity must stay exactly 4.</p>
<h4>Rules for placement and chaining</h4>
<ul>
<li>Error handlers must be registered <strong>after</strong> all routes and regular middleware — Express only searches forward from the point <code>next(err)</code> was called.</li>
<li>You can have multiple error handlers in sequence (e.g. one that logs, calling <code>next(err)</code> to pass it to a second one that formats the response) — same mental model as regular middleware chaining.</li>
<li>If no custom error handler is registered, Express's built-in default handler sends a stack trace (in development) or a generic 500 (in production, when <code>NODE_ENV=production</code>), and sets response headers itself.</li>
<li>If headers were already sent before the error occurred, Express delegates to Node's default behavior and closes the connection rather than trying to send a second response — the default handler explicitly checks <code>res.headersSent</code>.</li>
</ul>
<p><strong>Interview insight:</strong> this arity-based dispatch is a good example to bring up when asked "what's a gotcha in Express" — many production bugs are "my error handler never fires" traced back to an accidental 3-parameter signature or an error handler placed above a route.</p>`, difficulty: 'medium', tags: ['middleware', 'error-handling'] }
    ]},
    { title: 'Async Errors & Error Architecture', questions: [
      { id: 'exp-6', q: 'Why do errors thrown inside async route handlers need explicit try/catch (or a wrapper) in Express 4, when synchronous throws are caught automatically?', a: `<p>Express 4's dispatcher wraps the synchronous invocation of each middleware/handler in a <code>try/catch</code>. If your handler throws <em>synchronously</em>, that catch block calls <code>next(err)</code> for you automatically:</p>
<pre><code>app.get('/sync', (req, res) =&gt; {
  throw new Error('boom'); // caught by Express's internal try/catch → error middleware runs
});</code></pre>
<p>But when the handler is <code>async</code>, the function returns a <strong>Promise</strong> immediately — Express's synchronous try/catch has already exited successfully by the time the promise rejects. The rejection happens on a microtask that Express is not listening to at all:</p>
<pre><code>app.get('/broken', async (req, res) =&gt; {
  const user = await db.findUser(req.params.id); // if this rejects...
  res.json(user);
  // ...the rejection becomes an unhandled promise rejection.
  // Express never calls next(err); the client's request just hangs until timeout,
  // and Node logs an "UnhandledPromiseRejection" warning (or crashes the process
  // if unhandledRejection is set to throw).
});</code></pre>
<h4>Fix 1 — manual try/catch</h4>
<pre><code>app.get('/fixed', async (req, res, next) =&gt; {
  try {
    const user = await db.findUser(req.params.id);
    res.json(user);
  } catch (err) {
    next(err); // now routed to the error-handling middleware
  }
});</code></pre>
<h4>Fix 2 — a wrapper (e.g. express-async-handler)</h4>
<pre><code>const asyncHandler = fn =&gt; (req, res, next) =&gt; Promise.resolve(fn(req, res, next)).catch(next);

app.get('/fixed2', asyncHandler(async (req, res) =&gt; {
  const user = await db.findUser(req.params.id);
  res.json(user);
}));</code></pre>
<p>The wrapper works because it always has a synchronous <code>.catch(next)</code> attached to whatever promise the async function returns, guaranteeing rejections are forwarded. Writing this yourself (as above) is a common live-coding exercise.</p>
<p><strong>Interview insight:</strong> this is one of the most common production incidents in Express 4 codebases — a single unguarded <code>await</code> in a route handler that, under a specific error condition, silently hangs requests instead of returning a 500. Always ask in code review: "is every async route wrapped?"</p>`, difficulty: 'hard', tags: ['async', 'error-handling'] },
      { id: 'exp-7', q: 'What changed about async error handling in Express 5?', a: `<p>Express 5 (stable as of late 2024) removes the need for manual try/catch or wrapper libraries for async route handlers and middleware. The router now recognizes when a handler returns a <strong>Promise</strong> and automatically attaches a rejection handler that forwards the error into <code>next(err)</code>:</p>
<pre><code>// Express 5 — no wrapper needed
app.get('/users/:id', async (req, res) =&gt; {
  const user = await db.findUser(req.params.id); // rejection is auto-forwarded
  if (!user) throw new NotFoundError('user not found'); // thrown error is also caught
  res.json(user);
});</code></pre>
<p>This applies uniformly to route handlers, regular middleware, and even error-handling middleware if they are declared as <code>async</code> functions. Internally, Express 5's <code>Layer.handle_request</code> checks whether the return value of the invoked function is thenable and, if so, calls <code>.catch(next)</code> on it — essentially baking the <code>express-async-handler</code> pattern directly into the framework.</p>
<h4>Other Express 5 changes worth knowing</h4>
<ul>
<li><strong>path-to-regexp v8</strong> is used for routing, which removed support for bare wildcards like <code>*</code> and optional characters like <code>?</code> in path strings in favor of named wildcards (<code>/files/*splat</code>) and explicit regex.</li>
<li>Dropped support for old Node versions; requires Node 18+.</li>
<li><code>req.query</code> is no longer settable/mutable by default (parsing is done via a getter) in some configurations, and several deprecated APIs (<code>res.send(status)</code>, <code>app.del()</code>) were removed.</li>
</ul>
<p><strong>Migration caveat:</strong> if your app still runs Express 4 (the overwhelming majority of production code as of 2026), you still need the try/catch or wrapper pattern — the auto-forwarding is not available. This is a frequent trick question: candidates who only know Express 5's behavior will write handlers that silently hang in an Express 4 codebase.</p>`, difficulty: 'medium', tags: ['async', 'express5'] },
      { id: 'exp-8', q: 'Design a centralized error-handling architecture: custom AppError classes, operational vs programmer errors, and a 404 handler.', a: `<p>A robust error architecture distinguishes <strong>operational errors</strong> (expected failure modes: bad input, not found, unauthorized, third-party timeout — safe to report to the client with a clean message) from <strong>programmer errors</strong> (bugs: undefined is not a function, failed assertions — should never leak details to the client, must be logged loudly and often should crash/restart the process since state may be corrupted).</p>
<h4>AppError base class</h4>
<pre><code>class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = \`\${statusCode}\`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true; // marks this as a known, safe-to-expose error
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') { super(\`\${resource} not found\`, 404); }
}
class ValidationError extends AppError {
  constructor(message) { super(message, 400); }
}
class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') { super(message, 401); }
}</code></pre>
<h4>404 handler (unmatched routes)</h4>
<pre><code>app.use((req, res, next) =&gt; {
  next(new NotFoundError(\`Route \${req.originalUrl}\`));
});</code></pre>
<h4>Centralized error middleware (last in the stack)</h4>
<pre><code>app.use((err, req, res, next) =&gt; {
  const statusCode = err.statusCode || 500;
  if (!err.isOperational) {
    // unknown/programmer error — log full detail, hide it from the client
    logger.error('UNEXPECTED ERROR', err);
    return res.status(500).json({ status: 'error', message: 'Something went wrong' });
  }
  res.status(statusCode).json({ status: err.status, message: err.message });
});</code></pre>
<p>Additional production considerations:</p>
<ul>
<li><strong>process-level safety nets:</strong> listen for <code>process.on('uncaughtException')</code> and <code>process.on('unhandledRejection')</code> to log and gracefully shut down — these indicate programmer errors that escaped Express entirely (e.g. thrown inside a callback or timer, not a request handler).</li>
<li><strong>Don't leak stack traces</strong> to clients in production; do log them (with request ID correlation) to your observability stack.</li>
<li><strong>Validation errors</strong> from libraries like Zod/Joi should be caught centrally and mapped to a consistent <code>ValidationError</code> shape rather than each route reformatting them.</li>
</ul>
<p><strong>Interview insight:</strong> senior candidates are expected to volunteer the operational-vs-programmer distinction unprompted — it directly informs whether to retry, alert, or just return a 4xx, and whether the process should keep running afterward.</p>`, difficulty: 'hard', tags: ['error-handling', 'architecture'] }
    ]},
    { title: 'Routing', questions: [
      { id: 'exp-9', q: 'Explain express.Router() — how it is mounted, and the difference between route params and query params.', a: `<p><code>express.Router()</code> creates a mini, self-contained instance of Express's routing (and middleware) system — it is not a separate app, but a modular "sub-stack" of layers you can mount onto a parent app or another router with a path prefix.</p>
<pre><code>// routes/users.js
const router = require('express').Router();
router.get('/', listUsers);          // GET /api/users
router.get('/:id', getUser);         // GET /api/users/42
router.post('/', createUser);        // POST /api/users
module.exports = router;

// app.js
app.use('/api/users', require('./routes/users'));</code></pre>
<p>Mounting concatenates paths, and inside the router's handlers <code>req.baseUrl</code> holds the mount path (<code>/api/users</code>) while <code>req.path</code> holds the remainder. Routers can be nested arbitrarily deep and can carry their own middleware via <code>router.use()</code>, scoping cross-cutting logic (e.g. auth) to just that feature area.</p>
<h4>Route params vs query params</h4>
<table><tr><th></th><th>Route param</th><th>Query param</th></tr>
<tr><td>Syntax</td><td><code>/users/:id</code></td><td><code>/users?role=admin&amp;page=2</code></td></tr>
<tr><td>Access</td><td><code>req.params.id</code></td><td><code>req.query.role</code></td></tr>
<tr><td>Semantics</td><td>Identifies a specific resource (part of the URL path)</td><td>Filters, sorts, or paginates a collection; optional by nature</td></tr>
<tr><td>Presence</td><td>Required to match the route at all</td><td>Always optional; missing keys are simply <code>undefined</code></td></tr>
<tr><td>Type</td><td>Always a string</td><td>String or array of strings (repeated keys), also string by default — must be parsed/validated manually</td></tr>
</table>
<p>A common mistake is putting things that should be query params into the path (e.g. <code>/users/:page/:sortBy</code>) which breaks RESTful semantics and makes optional filters mandatory; conversely, resource identifiers should never be optional query params.</p>`, difficulty: 'easy', tags: ['routing', 'router'] },
      { id: 'exp-10', q: 'How do wildcard and regex routes work in Express? What changed in Express 5 path matching?', a: `<p>Express compiles route path strings into regular expressions under the hood using the <strong>path-to-regexp</strong> library, so you can use named parameters, wildcards, and raw regex objects directly as routes.</p>
<h4>Express 4 syntax</h4>
<pre><code>app.get('/files/*', handler);        // matches /files/a/b/c, captured in req.params[0]
app.get('/ab?cd', handler);          // "b" optional → matches /acd or /abcd
app.get('/a(bc)?d', handler);        // group is optional
app.get(/.*fly$/, handler);          // raw RegExp — matches "butterfly", "dragonfly"</code></pre>
<h4>Express 5 syntax (path-to-regexp v8)</h4>
<p>Bare <code>*</code> and the <code>?</code>/<code>()</code> optional-character syntax in path <em>strings</em> were removed because they were a common source of ReDoS-style ambiguity and were hard to reason about. Wildcards must now be named:</p>
<pre><code>app.get('/files/*splat', handler);   // req.params.splat is an array of segments
app.get('/files/{*splat}', handler); // braces make the whole group optional</code></pre>
<p>Raw <code>RegExp</code> objects as the route path are still fully supported in both versions and are the escape hatch for anything path-to-regexp's mini-language can't express cleanly — e.g. matching a specific file extension:</p>
<pre><code>app.get(/^\\/report-(\\d{4})\\.pdf$/, (req, res) =&gt; {
  const year = req.params[0]; // capture groups become numeric params
});</code></pre>
<p><strong>Practical guidance:</strong> prefer named params and explicit routes over wildcards wherever possible — wildcard routes are harder to document (no clear OpenAPI shape), easier to accidentally shadow other routes, and (pre-v8) were the source of a real ReDoS CVE in path-to-regexp when malicious input caused catastrophic backtracking. If migrating to Express 5, grep the codebase for bare <code>*</code>, <code>?</code>, and <code>()</code> in route strings — they are breaking changes, not just deprecations.</p>`, difficulty: 'medium', tags: ['routing', 'regex', 'express5'] },
      { id: 'exp-11', q: 'How does Express decide which route handles an incoming request when multiple routes could match?', a: `<p>Express does <strong>not</strong> pick the "best" or "most specific" match — it walks its internal middleware/route stack strictly in <strong>registration order</strong> and executes the first layer whose path pattern and HTTP method match the request. If that handler calls <code>next()</code> instead of ending the response, Express continues scanning from where it left off for the <em>next</em> matching layer — so more than one route/middleware can run for a single request.</p>
<pre><code>app.get('/users/:id', (req, res, next) =&gt; {
  if (req.params.id === 'me') return next(); // delegate to the next matching route
  res.json(getUserById(req.params.id));
});
app.get('/users/me', (req, res) =&gt; {
  res.json(getCurrentUser(req)); // never reached! Express matched /users/:id first
});</code></pre>
<p>This is a very common bug: <code>/users/me</code> registered <em>after</em> <code>/users/:id</code> is effectively dead code, because <code>:id</code> matches the literal string "me" first and, unless that handler explicitly calls <code>next()</code>, the more specific route is never reached. The fix is to register more specific/literal routes <strong>before</strong> more general/parameterized ones.</p>
<h4>Rules to internalize</h4>
<ul>
<li>Order is everything — Express performs no automatic specificity ranking (unlike, say, CSS selectors).</li>
<li><code>app.use()</code> matches by path <em>prefix</em> (and any method) — a broad <code>app.use('/', mw)</code> registered early runs for every request.</li>
<li>Trailing behavior: by default routing is case-insensitive and ignores a trailing slash difference unless <code>strict routing</code> is enabled.</li>
<li>Multiple handlers for the exact same method+path are legal and all run in sequence as long as each calls <code>next()</code> — useful for composing validation → controller as separate registrations.</li>
</ul>
<p><strong>Interview insight:</strong> when debugging "my route isn't being hit," the first thing to check is whether an earlier, broader route matched and swallowed the request without calling <code>next()</code> — <code>console.log</code> at the top of each candidate handler is the fastest way to confirm.</p>`, difficulty: 'medium', tags: ['routing', 'matching'] },
      { id: 'exp-12', q: 'What is the difference between app.use, app.all, and app.METHOD (app.get/app.post/...)?', a: `<table><tr><th></th><th>app.use(path, fn)</th><th>app.all(path, fn)</th><th>app.get/post/put/...(path, fn)</th></tr>
<tr><td>HTTP method matching</td><td>Any method</td><td>Any method</td><td>Only the named method</td></tr>
<tr><td>Path matching</td><td><strong>Prefix</strong> match — <code>/api</code> matches <code>/api</code>, <code>/api/users</code>, <code>/api/users/1</code></td><td><strong>Exact</strong> path match (respects params/wildcards like other routes)</td><td>Exact path match</td></tr>
<tr><td>Typical use</td><td>Mounting middleware or sub-routers</td><td>Cross-method logic for one exact path (e.g. auth-gate every verb on <code>/admin/*</code>)</td><td>Actual business-logic route handlers</td></tr>
<tr><td>Path optional?</td><td>Yes — <code>app.use(fn)</code> applies to every request</td><td>No, path required</td><td>No, path required</td></tr>
</table>
<pre><code>app.use('/api', apiRouter);          // prefix: handles anything under /api/*
app.all('/admin/*splat', requireAdmin); // any verb, but only under /admin
app.get('/users', listUsers);        // GET only, exact path
app.post('/users', createUser);      // POST only, exact path</code></pre>
<p>A subtlety: because <code>app.use</code> is a <strong>prefix</strong> match, <code>app.use('/api', mw)</code> also matches <code>GET /api</code> itself (no trailing content) as well as everything nested beneath it — this is different from <code>app.all('/api', mw)</code>, which only matches the exact <code>/api</code> path, not <code>/api/users</code>.</p>
<p><strong>Common use case combining all three:</strong> mount a router with <code>app.use('/orders', ordersRouter)</code>, inside that router use <code>router.all('/:id', checkOwnership)</code> to enforce access control regardless of verb, then define <code>router.get('/:id', getOrder)</code> and <code>router.delete('/:id', cancelOrder)</code> for the actual actions — <code>checkOwnership</code> runs first for both because of registration order, then only the method-specific handler executes.</p>`, difficulty: 'medium', tags: ['routing', 'app.use', 'app.all'] },
      { id: 'exp-13', q: 'How can you validate or constrain a route parameter before it reaches your handler, using router.param()?', a: `<p><code>router.param(name, callback)</code> registers middleware that runs automatically whenever a route on that router contains a parameter with the given name — regardless of which specific route matched. It centralizes lookup/validation logic that would otherwise be duplicated across every handler that takes that param.</p>
<pre><code>router.param('id', (req, res, next, id) =&gt; {
  if (!/^[0-9]+$/.test(id)) {
    return next(new ValidationError('id must be numeric'));
  }
  req.userId = Number(id);
  next();
});

router.get('/users/:id', (req, res) =&gt; {
  // req.userId is already validated and coerced by the time we get here
  res.json(getUser(req.userId));
});
router.delete('/users/:id', (req, res) =&gt; {
  deleteUser(req.userId);
  res.status(204).end();
});</code></pre>
<p>The callback receives <code>(req, res, next, value)</code> — note the extra <code>value</code> argument holding the raw param string, distinguishing this from regular middleware. A very common pattern is doing the actual database fetch here (e.g. loading a document by ID once) and attaching it to <code>req</code>, so every route using <code>:id</code> gets a consistent 404 if the resource doesn't exist, without repeating the lookup in each handler.</p>
<p><strong>Alternative — regex constraints directly in the path:</strong> <code>router.get('/users/:id(\\\\d+)', handler)</code> constrains matching itself (the route won't match non-numeric IDs at all, falling through to other routes or a 404) rather than validating after the fact. Use path constraints when you want a genuinely different route to handle non-matching input; use <code>router.param</code> when you want a consistent 400/404 error for invalid input to a single logical route.</p>`, difficulty: 'easy', tags: ['routing', 'validation'] }
    ]},
    { title: 'Request Lifecycle & req/res API', questions: [
      { id: 'exp-14', q: 'Walk through the entire lifecycle of an HTTP request in an Express app, from the client opening a connection to the response being sent.', a: `<p>Express sits on top of Node's core <code>http</code> module, so the lifecycle spans the OS network stack, Node's event loop, and Express's own dispatch logic.</p>
<ol>
<li><strong>TCP/TLS handshake:</strong> the OS accepts the connection (three-way TCP handshake; if HTTPS, a TLS handshake negotiates the cipher and certificate). Node's <code>net</code>/<code>tls</code> layer hands the socket to the <code>http.Server</code>.</li>
<li><strong>HTTP parsing:</strong> Node's HTTP parser (llhttp) reads bytes off the socket and incrementally parses the request line, headers, and (as it arrives) the body, emitting a <code>request</code> event once headers are fully parsed — the body may still be streaming in.</li>
<li><strong>Express app invocation:</strong> the function passed to <code>http.createServer(app)</code> — which is the Express <code>app</code> itself — is called with <code>(req, res)</code>. Express decorates the raw Node <code>req</code>/<code>res</code> objects with its extra methods (<code>req.params</code>, <code>res.json</code>, etc.) via prototype augmentation, so no separate objects are constructed.</li>
<li><strong>Middleware dispatch:</strong> Express walks its layer stack in order, matching each layer's path/method against the request, invoking matches, and waiting for each to call <code>next()</code> (synchronously or via callback/promise).</li>
<li><strong>Body parsing:</strong> if <code>express.json()</code>/<code>express.urlencoded()</code> is in the stack, it streams and buffers the request body (respecting the configured size limit), parses it, and assigns <code>req.body</code>.</li>
<li><strong>Route handler executes:</strong> business logic runs, typically awaiting DB/network calls (these yield to the event loop, allowing Node to service other requests concurrently — Express itself is single-threaded per process).</li>
<li><strong>Response construction:</strong> calls like <code>res.json()</code> set headers (<code>Content-Type</code>, <code>Content-Length</code>), serialize the body, and call the underlying <code>res.end()</code>, writing bytes back to the socket.</li>
<li><strong>Socket lifecycle:</strong> with HTTP keep-alive (default in HTTP/1.1), the socket stays open for the next request from the same client; otherwise it closes. <code>res</code> emits <code>finish</code> once all data is flushed to the OS, and <code>close</code> when the underlying connection closes.</li>
</ol>
<p><strong>Interview insight:</strong> emphasize that Node's event loop means step 6 (awaiting I/O) does not block other requests — this is why a single Express process can serve thousands of concurrent connections despite being single-threaded, as long as handlers don't do CPU-heavy synchronous work (which <em>would</em> block the loop for everyone).</p>`, difficulty: 'hard', tags: ['lifecycle', 'internals'] },
      { id: 'exp-15', q: 'How do req and res behave as Node streams? Show how to stream a large file response efficiently.', a: `<p><code>req</code> is a <strong>Readable</strong> stream (an instance of <code>http.IncomingMessage</code>) — the request body arrives as chunks you can read/pipe rather than only via a fully-buffered <code>req.body</code>. <code>res</code> is a <strong>Writable</strong> stream (an instance of <code>http.ServerResponse</code>) — anything piped into it is sent to the client incrementally rather than assembled in memory first.</p>
<h4>Streaming a file response (memory-efficient)</h4>
<pre><code>const fs = require('fs');

app.get('/download/:file', (req, res) =&gt; {
  const filePath = resolveSafePath(req.params.file);
  const stat = fs.statSync(filePath);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Content-Type', 'application/octet-stream');

  const stream = fs.createReadStream(filePath);
  stream.on('error', (err) =&gt; res.status(500).end());
  stream.pipe(res); // backpressure-aware — pauses reading if res's buffer is full
});</code></pre>
<p>Compare this to <code>res.send(fs.readFileSync(filePath))</code>, which loads the entire file into process memory before sending anything — fine for a 2 KB JSON payload, disastrous for a 2 GB video, where it would spike memory per concurrent download and delay the first byte until the whole file is read.</p>
<h4>Streaming a large request body (e.g. file upload without buffering)</h4>
<pre><code>app.post('/upload', (req, res) =&gt; {
  const out = fs.createWriteStream('/tmp/upload.bin');
  req.pipe(out); // req is already a readable stream — no body-parser needed here
  out.on('finish', () =&gt; res.status(201).end());
});</code></pre>
<h4>Key points</h4>
<ul>
<li><code>.pipe()</code> automatically manages <strong>backpressure</strong> — if the client is slow to receive data, the readable side pauses rather than buffering unboundedly in memory.</li>
<li>Once you use <code>express.json()</code>/<code>express.urlencoded()</code>, the body stream has already been consumed for you — you cannot both use those global body parsers <em>and</em> manually read <code>req</code> as a stream for the same request.</li>
<li>Always attach an <code>error</code> listener to source streams — an unhandled stream error can crash the process.</li>
</ul>`, difficulty: 'medium', tags: ['streams', 'performance'] },
      { id: 'exp-16', q: 'What is the difference between res.json(), res.send(), and res.end()?', a: `<table><tr><th></th><th>res.end()</th><th>res.send()</th><th>res.json()</th></tr>
<tr><td>Level</td><td>Raw Node <code>http.ServerResponse</code> method</td><td>Express convenience wrapper</td><td>Express convenience wrapper</td></tr>
<tr><td>Accepts</td><td>String/Buffer or nothing</td><td>String, Buffer, Object, Array, <code>null</code></td><td>Any JSON-serializable value (object, array, string, number, boolean, <code>null</code>)</td></tr>
<tr><td>Content-Type</td><td>Not set automatically</td><td>Inferred: string → <code>text/html</code>, Buffer → <code>application/octet-stream</code>, object/array → delegates to <code>res.json()</code></td><td>Always <code>application/json</code></td></tr>
<tr><td>Serialization</td><td>None — you must pass a string/Buffer</td><td>Calls <code>JSON.stringify</code> internally if given a non-string/Buffer</td><td>Always <code>JSON.stringify</code>s the argument, even strings/numbers (so <code>res.json('ok')</code> sends <code>"ok"</code> with quotes)</td></tr>
<tr><td>Sets Content-Length</td><td>No</td><td>Yes</td><td>Yes</td></tr>
</table>
<pre><code>res.end();                      // just close the connection, empty body
res.end('plain text');          // raw text, no Content-Type header set
res.send('hello');              // text/html, "hello"
res.send({ ok: true });         // internally calls res.json({ ok: true })
res.json({ ok: true });         // application/json, '{"ok":true}'
res.json('ok');                 // application/json, '"ok"' — quoted string!
</code></pre>
<p><strong>Practical guidance:</strong> use <code>res.json()</code> for all API responses — it is explicit about intent and content type regardless of the payload's shape, avoiding the ambiguity of <code>res.send()</code> silently branching on argument type. Reach for raw <code>res.end()</code> only when you need precise control (e.g. sending an already-fully-formed buffer with a header set differently) or are streaming, where <code>res.write()</code>/<code>res.end()</code> are the actual primitives that <code>res.send</code>/<code>res.json</code> ultimately call.</p>`, difficulty: 'easy', tags: ['response', 'api'] },
      { id: 'exp-17', q: 'What causes the "Cannot set headers after they are sent to the client" error, and how do you prevent it?', a: `<p>This error is thrown by Node's HTTP layer (not Express) when code tries to write headers or call <code>res.end()</code>/<code>res.send()</code>/<code>res.json()</code> a <strong>second time</strong> on the same response — headers can only be sent once, at the start of the response, and any attempt to modify them (or send a new body) after that point is rejected.</p>
<h4>Common causes</h4>
<pre><code>// 1. Missing return after sending a response — code falls through to a second send
app.get('/user/:id', (req, res) =&gt; {
  if (!req.params.id) {
    res.status(400).json({ error: 'id required' }); // no return!
  }
  res.json(getUser(req.params.id)); // still runs, second response attempt
});

// 2. Calling next(err) after already responding
app.get('/x', (req, res, next) =&gt; {
  res.send('done');
  next(new Error('oops')); // error handler tries to send again → crash
});

// 3. Async callback firing after a timeout/earlier response already completed
app.get('/slow', (req, res) =&gt; {
  const timer = setTimeout(() =&gt; res.status(504).send('timeout'), 5000);
  slowOperation().then((data) =&gt; {
    clearTimeout(timer); // if you forget this, both handlers may fire
    res.json(data);
  });
});</code></pre>
<h4>Prevention checklist</h4>
<ul>
<li><strong>Always <code>return</code> immediately after any res.send/json/end/redirect</strong> inside conditional branches.</li>
<li>Guard against duplicate sends defensively: check <code>if (res.headersSent) return next(err);</code> at the top of shared error paths.</li>
<li>Clear timers/cancel other pending callbacks once a response path is chosen.</li>
<li>In centralized error middleware, always check <code>res.headersSent</code> before attempting to send — if true, delegate to Node's default handler instead: <code>if (res.headersSent) return next(err);</code> (Express's own default error handler does exactly this).</li>
</ul>
<p><strong>Interview insight:</strong> this error is almost always a symptom of a control-flow bug (missing return, race between a timeout and an async callback, or double error-forwarding) rather than an Express bug — debugging it means tracing every code path that can call a res.* terminal method for that request.</p>`, difficulty: 'medium', tags: ['response', 'debugging'] }
    ]},
    { title: 'Built-in & Common Middleware', questions: [
      { id: 'exp-18', q: 'How do express.json() and express.urlencoded() work, and why is setting a body size limit important?', a: `<p>Both are built into Express (since v4.16, no longer requiring the separate <code>body-parser</code> package) and work by consuming the request's readable stream, buffering it, and parsing the result into <code>req.body</code> before your route handlers run.</p>
<pre><code>app.use(express.json({ limit: '100kb' }));               // Content-Type: application/json
app.use(express.urlencoded({ extended: true, limit: '100kb' })); // form submissions</code></pre>
<ul>
<li><code>express.json()</code> only activates for requests with <code>Content-Type: application/json</code> (configurable via the <code>type</code> option); otherwise it calls <code>next()</code> immediately, leaving <code>req.body</code> undefined.</li>
<li><code>express.urlencoded({ extended: true })</code> uses the <code>qs</code> library (supports nested objects/arrays in form data); <code>extended: false</code> uses Node's built-in <code>querystring</code> (flat key-value only). <code>extended: true</code> is standard today.</li>
</ul>
<h4>Why the limit option matters</h4>
<p>Without a size limit, a malicious (or buggy) client can send an enormous request body, and Express will happily buffer the entire thing into memory before parsing — this is a straightforward <strong>denial-of-service vector</strong>: a handful of concurrent multi-gigabyte POSTs can exhaust process memory and crash the server, taking down every other in-flight request on that instance.</p>
<pre><code>app.use(express.json({ limit: '10kb' })); // typical API default
app.use('/uploads', express.raw({ limit: '25mb', type: 'application/octet-stream' })); // route-specific override
</code></pre>
<p>Best practice: set a conservative global default (e.g. 10–100 KB depending on your typical payloads) and override per-route for the rare endpoints that legitimately need larger bodies (e.g. file upload endpoints, which are often better handled by <code>multer</code> streaming to disk/S3 rather than buffering in memory at all). If the limit is exceeded, Express responds with a <code>413 Payload Too Large</code> automatically — you should still verify this is caught by your error middleware (it arrives as an error with a <code>.status</code>/<code>.type === 'entity.too.large'</code>).</p>`, difficulty: 'easy', tags: ['middleware', 'body-parser', 'security'] },
      { id: 'exp-19', q: 'How does express.static() work, and how do you configure caching correctly for static assets?', a: `<p><code>express.static(root, options)</code> serves files directly from a directory, handling range requests (video/audio seeking), conditional requests (<code>If-Modified-Since</code>/ETag), and directory index files — all without writing a route per file.</p>
<pre><code>app.use(express.static('public', {
  maxAge: '1y',       // Cache-Control: max-age
  etag: true,          // default true — enables conditional GETs
  lastModified: true,  // default true
  immutable: true,      // tells browsers to never revalidate within maxAge
  index: 'index.html'
}));</code></pre>
<h4>How caching headers interact</h4>
<ul>
<li><strong>ETag:</strong> a hash/fingerprint of the file. On repeat requests the browser sends <code>If-None-Match</code>; if it matches, the server responds <code>304 Not Modified</code> with no body, saving bandwidth but still costing a round trip.</li>
<li><strong>Last-Modified / If-Modified-Since:</strong> a coarser, timestamp-based fallback to the same conditional-GET mechanism.</li>
<li><strong>Cache-Control: max-age:</strong> lets the browser skip the network entirely for the given duration — no round trip at all, which is strictly faster than a 304.</li>
<li><strong>immutable:</strong> combined with a long max-age, tells the browser it never needs to revalidate, even on a hard refresh (supported by modern browsers) — appropriate only for content-hashed filenames (e.g. <code>app.a3f9c1.js</code>) that never change in place.</li>
</ul>
<h4>The production pattern: cache-bust via filename hashing</h4>
<p>Set a very long <code>maxAge</code> (e.g. 1 year) with <code>immutable: true</code> for build-hashed static assets (bundlers like Webpack/Vite emit a new filename whenever content changes), but a <em>short</em> or <code>no-cache</code> max-age for <code>index.html</code> itself (since it references the hashed asset names and must always be revalidated). Mixing this up — long-caching an HTML entry point — is a classic bug where users get stuck on stale deployed versions until a hard refresh.</p>
<p><strong>Interview insight:</strong> in real production setups, a CDN typically serves static assets directly (bypassing the Node process entirely), and <code>express.static</code> is more relevant for local dev or small apps — but the caching semantics (ETag, immutable, hashed filenames) transfer directly to CDN configuration too.</p>`, difficulty: 'medium', tags: ['middleware', 'static', 'caching'] },
      { id: 'exp-20', q: 'How does the cors middleware work, and what triggers a CORS preflight request?', a: `<p>CORS (Cross-Origin Resource Sharing) is a <em>browser-enforced</em> security mechanism — the server can't stop a cross-origin request from being made, but it controls, via response headers, whether the browser <em>exposes the response</em> to the calling JavaScript. The <code>cors</code> npm package is Express middleware that sets these headers based on configuration.</p>
<pre><code>const cors = require('cors');
app.use(cors({
  origin: ['https://app.example.com'],   // whitelist, or a function for dynamic checks
  credentials: true,                       // allow cookies / Authorization header
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400                            // cache preflight result for 1 day
}));</code></pre>
<h4>Simple vs preflighted requests</h4>
<p>A request qualifies as a <strong>"simple request"</strong> (no preflight) only if it uses GET/HEAD/POST, has no custom headers, and its <code>Content-Type</code> is one of <code>text/plain</code>, <code>multipart/form-data</code>, or <code>application/x-www-form-urlencoded</code>. Anything else — including virtually every real API call, since <code>Content-Type: application/json</code> alone disqualifies it — triggers a <strong>preflight</strong>: the browser automatically sends an <code>OPTIONS</code> request first, with <code>Access-Control-Request-Method</code> and <code>Access-Control-Request-Headers</code>, asking permission before sending the real request.</p>
<pre><code>OPTIONS /api/users HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type, authorization

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET,POST,PUT,DELETE
Access-Control-Allow-Headers: Content-Type,Authorization
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 86400</code></pre>
<p>The <code>cors</code> middleware must respond to this <code>OPTIONS</code> request itself (short-circuiting before it reaches your route) — forgetting to mount it, or mounting it after auth middleware that rejects unauthenticated OPTIONS requests, is a very common bug ("CORS error" in the browser console that is actually "my auth middleware is blocking the preflight, which never carries credentials").</p>
<p><strong>Gotcha:</strong> <code>Access-Control-Allow-Origin: *</code> cannot be combined with <code>credentials: true</code> — browsers reject that combination outright, so cookie/Authorization-based cross-origin auth requires an explicit origin whitelist, never a wildcard.</p>`, difficulty: 'medium', tags: ['middleware', 'cors', 'security'] },
      { id: 'exp-21', q: 'What security headers does helmet set by default, and why do they matter?', a: `<p><code>helmet</code> is a collection of small middleware functions that set HTTP response headers hardening against common web vulnerabilities. It's essentially "seatbelt" middleware — near-zero cost, should be in every production Express app.</p>
<pre><code>const helmet = require('helmet');
app.use(helmet()); // applies a sensible default set</code></pre>
<table><tr><th>Header</th><th>Purpose</th></tr>
<tr><td><code>Content-Security-Policy</code></td><td>Restricts which sources scripts/styles/images can load from — the strongest defense against XSS, since even injected <code>&lt;script&gt;</code> tags won't execute if they violate the policy</td></tr>
<tr><td><code>Strict-Transport-Security</code> (HSTS)</td><td>Forces browsers to only ever connect over HTTPS for this domain, even if the user types <code>http://</code>, preventing SSL-stripping downgrade attacks</td></tr>
<tr><td><code>X-Content-Type-Options: nosniff</code></td><td>Stops browsers from MIME-sniffing a response into an executable type (e.g. treating a user-uploaded "image" as HTML/JS)</td></tr>
<tr><td><code>X-Frame-Options: SAMEORIGIN</code></td><td>Restricts embedding the page in an <code>&lt;iframe&gt;</code> to the same origin (Helmet's default action), mitigating clickjacking</td></tr>
<tr><td><code>Referrer-Policy</code></td><td>Limits how much of the URL is leaked to third parties via the <code>Referer</code> header on outgoing links</td></tr>
<tr><td><code>X-DNS-Prefetch-Control</code></td><td>Disables browser DNS prefetching, reducing passive leakage of visited-site info</td></tr>
<tr><td><code>X-Powered-By</code> removal</td><td>Helmet strips Express's default <code>X-Powered-By: Express</code> header, so attackers can't trivially fingerprint the stack for targeted exploits</td></tr>
</table>
<p><strong>Practical guidance:</strong> the default CSP helmet applies is intentionally conservative and often needs tuning per app (e.g. allowing your own CDN, inline styles from a UI library, or a specific analytics script) — a misconfigured CSP either does nothing (too permissive) or breaks the app (too strict), so it should be tested explicitly rather than left on defaults for anything beyond a prototype. Helmet is not a substitute for input validation, output encoding, or parameterized queries — it closes a different, complementary set of gaps at the transport/header level.</p>`, difficulty: 'easy', tags: ['middleware', 'helmet', 'security'] },
      { id: 'exp-22', q: 'What other middleware would you add to a production Express app, and what does each do (compression, cookie-parser, morgan)?', a: `<p>Beyond body parsing, CORS, and helmet, a typical production stack includes:</p>
<h4>compression</h4>
<pre><code>const compression = require('compression');
app.use(compression()); // gzip/deflate-encodes responses above a size threshold</code></pre>
<p>Transparently compresses response bodies (JSON, HTML, JS/CSS if not already served by a CDN) based on the client's <code>Accept-Encoding</code> header, dramatically reducing payload size for text-based responses (often 60–80% smaller). Costs CPU per request — for very high-throughput APIs this is often instead offloaded to a reverse proxy (Nginx) or CDN in front of Node, since Node's single-threaded compression can become a bottleneck under heavy load.</p>
<h4>cookie-parser</h4>
<pre><code>const cookieParser = require('cookie-parser');
app.use(cookieParser(process.env.COOKIE_SECRET)); // secret enables signed cookies
</code></pre>
<p>Parses the <code>Cookie</code> header into <code>req.cookies</code> (and <code>req.signedCookies</code> for signed ones, verified via HMAC against tampering). Needed whenever you read cookies manually (e.g. a refresh token cookie) rather than relying entirely on a session middleware that manages cookies internally.</p>
<h4>morgan</h4>
<pre><code>const morgan = require('morgan');
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));</code></pre>
<p>HTTP request logger — writes one line per request (method, path, status, response time, and in 'combined' format, user agent/referrer, similar to Apache/Nginx access logs). In production this is usually piped to a log aggregator (not stdout directly) and paired with a request-ID middleware so logs can be correlated with upstream/downstream traces.</p>
<h4>Typical assembly order</h4>
<pre><code>app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(rateLimiter);
// ...routes</code></pre>
<p><strong>Interview insight:</strong> being able to name not just the middleware but the reasoning for its position (compression before or after morgan affects logged response size; rate limiting typically comes after body parsing so you can rate-limit on parsed fields, but before expensive business logic) signals real production experience versus copy-pasted boilerplate.</p>`, difficulty: 'medium', tags: ['middleware', 'production'] }
    ]},
    { title: 'Security', questions: [
      { id: 'exp-23', q: 'How would you implement rate limiting in Express, and why does a naive in-memory approach break down at scale?', a: `<p>Rate limiting caps how many requests a client (by IP, API key, or user ID) can make in a time window, protecting against brute force, scraping, and accidental retry storms.</p>
<pre><code>const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                   // 100 requests per window per key
  standardHeaders: true,      // sends RateLimit-* headers
  legacyHeaders: false,
  keyGenerator: (req) =&gt; req.user?.id || req.ip,
  message: { error: 'Too many requests, try again later' }
});

app.use('/api', limiter);
app.post('/login', rateLimit({ windowMs: 60_000, max: 5 }), loginHandler); // stricter for sensitive routes
</code></pre>
<h4>Algorithms</h4>
<ul>
<li><strong>Fixed window:</strong> simplest — count resets every N minutes. Weakness: allows a burst of 2×max right at the window boundary (max requests at the end of one window, immediately followed by max at the start of the next).</li>
<li><strong>Sliding window / sliding log:</strong> tracks timestamps (or a weighted blend of current + previous window) — smooths out the boundary-burst problem at the cost of more memory/computation.</li>
<li><strong>Token bucket:</strong> a bucket refills at a steady rate and each request consumes a token; naturally allows short bursts up to the bucket size while enforcing a long-term average rate — the algorithm most CDNs/API gateways (AWS, Stripe) actually use.</li>
</ul>
<h4>Why in-memory (the default store) breaks at scale</h4>
<p><code>express-rate-limit</code>'s default store keeps counters in the Node process's own memory. This fails as soon as you run more than one instance (horizontal scaling, which is the normal production setup): each instance has its own independent counter, so a client is effectively allowed <code>max × instanceCount</code> requests — a client hitting a 3-instance fleet round-robined by a load balancer gets 3× the intended limit. It's also lost entirely on every restart/deploy.</p>
<pre><code>const RedisStore = require('rate-limit-redis');
const limiter = rateLimit({
  store: new RedisStore({ sendCommand: (...args) =&gt; redisClient.sendCommand(args) }),
  windowMs: 15 * 60 * 1000,
  max: 100
});</code></pre>
<p>The fix is a shared external store (Redis is standard) so all instances see the same counters — Redis's atomic <code>INCR</code>+<code>EXPIRE</code> (or a Lua script for exact sliding-window semantics) makes this both consistent and fast.</p>
<p><strong>Interview insight:</strong> this is a favorite "gotcha" question — many candidates correctly implement rate limiting but never mention that it silently stops working correctly the moment the app scales past one instance, which is precisely when rate limiting matters most (higher traffic).</p>`, difficulty: 'hard', tags: ['security', 'rate-limiting', 'scaling'] },
      { id: 'exp-24', q: 'How do you defend an Express API against XSS, NoSQL/SQL injection, and CSRF?', a: `<p>These are three distinct attack classes with different mitigations, often confused with each other.</p>
<h4>XSS (Cross-Site Scripting)</h4>
<p>Happens when untrusted input is rendered as HTML/JS in a browser. An API server's main responsibility is to <strong>never assume its JSON responses are HTML-safe when consumed by a browser-rendered page</strong>, and to sanitize any user content that is later rendered (e.g. a comment field), typically with a library like <code>sanitize-html</code> or by relying on the frontend framework's default escaping (React/Vue escape by default — the danger is explicit "raw HTML" opt-outs like <code>dangerouslySetInnerHTML</code>). Helmet's CSP header is a strong defense-in-depth layer even if a sanitization bug slips through.</p>
<h4>NoSQL / SQL injection</h4>
<pre><code>// VULNERABLE: MongoDB query operator injection via JSON body
// { "username": "admin", "password": { "$ne": null } } bypasses password check entirely
db.users.findOne({ username: req.body.username, password: req.body.password });

// FIX 1: sanitize operators out of user input
const mongoSanitize = require('express-mongo-sanitize');
app.use(mongoSanitize()); // strips keys starting with '$' or containing '.'

// FIX 2 (SQL): always use parameterized queries, never string concatenation
db.query('SELECT * FROM users WHERE email = $1', [req.body.email]); // safe
// db.query(\`SELECT * FROM users WHERE email = '\${req.body.email}'\`) — never do this</code></pre>
<p>The root cause in both cases is treating user input as executable query structure rather than a plain value — parameterized queries (SQL) and stripping operator-like keys or using strict schema validation (NoSQL) close this off.</p>
<h4>CSRF (Cross-Site Request Forgery)</h4>
<p>Exploits the browser automatically attaching cookies to any request to your domain, even from a malicious third-party page. Relevant only for <strong>cookie-based session auth</strong> — a pure Bearer-token API (token sent manually in an <code>Authorization</code> header by JS) is inherently immune, since a forged cross-site form can't read/attach that header.</p>
<ul>
<li><strong>SameSite cookies:</strong> setting <code>SameSite=Lax</code> or <code>Strict</code> on session cookies prevents them from being sent on cross-site requests in the first place — the single most effective, low-effort mitigation today.</li>
<li><strong>Double-submit / synchronizer token pattern:</strong> server issues a CSRF token embedded in the page and expected back in a header/body field; since a third-party site can't read cookies or the page to extract that token, forged requests fail validation.</li>
<li><code>csurf</code> (now deprecated but conceptually standard) or a modern equivalent implements the synchronizer-token pattern as middleware.</li>
</ul>
<p><strong>Interview insight:</strong> a senior answer explicitly states that CSRF defenses are unnecessary (and a red herring) for token-based APIs with no cookie auth — conflating "we use JWTs" with "we still need CSRF tokens" is a common junior mistake.</p>`, difficulty: 'hard', tags: ['security', 'xss', 'csrf', 'injection'] },
      { id: 'exp-25', q: 'Design a JWT authentication middleware with an access/refresh token flow. Why not just use one long-lived token?', a: `<p>A single long-lived JWT is a security liability: JWTs are <strong>stateless and can't be revoked</strong> before expiry (there's no server-side session to delete), so a stolen long-lived token remains valid for its full lifetime. The standard mitigation is a two-token scheme.</p>
<table><tr><th></th><th>Access token</th><th>Refresh token</th></tr>
<tr><td>Lifetime</td><td>Short (5–15 min)</td><td>Long (days–weeks)</td></tr>
<tr><td>Storage</td><td>Memory or Authorization header (never localStorage if avoidable — XSS-exposed)</td><td><strong>httpOnly, Secure, SameSite cookie</strong> — inaccessible to JS, mitigating XSS theft</td></tr>
<tr><td>Sent on</td><td>Every API request</td><td>Only to the token-refresh endpoint</td></tr>
<tr><td>Contains</td><td>User id, roles, minimal claims</td><td>Just enough to identify the session (often just a token id, looked up server-side)</td></tr>
</table>
<pre><code>function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    req.user = jwt.verify(token, process.env.ACCESS_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Access token invalid or expired' });
  }
}

app.post('/auth/refresh', async (req, res) =&gt; {
  const rt = req.cookies.refreshToken;
  if (!rt) return res.status(401).end();
  const stored = await db.refreshTokens.findOne({ token: rt, revoked: false });
  if (!stored || stored.expiresAt &lt; Date.now()) return res.status(401).end();

  // rotate: invalidate the used refresh token, issue a new pair (detects token reuse/theft)
  await db.refreshTokens.update(stored.id, { revoked: true });
  const newRefresh = await issueRefreshToken(stored.userId);
  res.cookie('refreshToken', newRefresh, { httpOnly: true, secure: true, sameSite: 'strict' });
  const accessToken = jwt.sign({ sub: stored.userId }, process.env.ACCESS_SECRET, { expiresIn: '10m' });
  res.json({ accessToken });
});</code></pre>
<h4>Why rotation matters</h4>
<p><strong>Refresh token rotation</strong> — issuing a brand-new refresh token on every use and revoking the old one — lets you detect theft: if a revoked/already-used refresh token is ever presented again, that's a strong signal of a stolen token, and the server can respond by revoking the <em>entire</em> token family for that user (forcing re-login everywhere).</p>
<p><strong>Interview insight:</strong> the access/refresh split is really about limiting the <em>blast radius</em> of a stolen access token (it expires in minutes) while keeping the long-lived credential (refresh token) in the one place that's hardest for JS-based attacks to reach — an httpOnly cookie — and revocable server-side, unlike the access token itself.</p>`, difficulty: 'hard', tags: ['security', 'jwt', 'auth'] },
      { id: 'exp-26', q: 'Compare session-based authentication with JWT-based authentication. When would you choose each?', a: `<table><tr><th>Dimension</th><th>Sessions (server-side, cookie ID)</th><th>JWT (stateless token)</th></tr>
<tr><td>State</td><td>Stateful — session data lives in a store (Redis, DB); cookie holds only an opaque ID</td><td>Stateless — all claims are embedded and cryptographically signed in the token itself</td></tr>
<tr><td>Revocation</td><td>Trivial — delete the session server-side, effective immediately</td><td>Hard — token remains valid until expiry unless you maintain a denylist (which reintroduces state, defeating the point)</td></tr>
<tr><td>Scaling across servers</td><td>Requires a shared session store (Redis) so any instance can validate any session</td><td>Any instance can verify a token independently with just the shared secret/public key — no shared store needed for validation</td></tr>
<tr><td>Payload size</td><td>Small cookie (just an ID)</td><td>Larger — the cookie/header carries the full encoded claims on every request</td></tr>
<tr><td>Cross-domain / mobile / third-party APIs</td><td>Awkward — cookies are domain-scoped and browser-centric</td><td>Natural fit — a bearer token works identically for web, mobile, server-to-server</td></tr>
<tr><td>CSRF exposure</td><td>Vulnerable by default (cookie auto-attached) — needs SameSite/CSRF tokens</td><td>Immune if sent via Authorization header (not auto-attached by the browser)</td></tr>
<tr><td>XSS exposure</td><td>Lower if cookie is httpOnly — JS can't read the session ID even if compromised</td><td>Higher if stored in localStorage/JS-accessible storage; mitigated by keeping it in memory or an httpOnly cookie</td></tr>
</table>
<p><strong>Choose sessions when:</strong> you control a single (or small, tightly-coupled) backend, need instant revocation (e.g. banking, admin panels), or want the simplicity of "logout actually logs out everywhere immediately."</p>
<p><strong>Choose JWT when:</strong> you have multiple independent services/APIs that need to verify identity without a shared session store (microservices, third-party API consumers, mobile apps hitting multiple backends), or horizontal scaling simplicity matters more than instant revocation.</p>
<p><strong>Hybrid (most real systems):</strong> short-lived JWT access tokens (stateless, fast to verify) plus a server-side-tracked refresh token (stateful, revocable) — this is the access/refresh pattern, getting JWT's scaling benefits for the hot path while retaining sessions' revocability for the one operation (refresh) that needs it.</p>`, difficulty: 'medium', tags: ['security', 'sessions', 'jwt'] }
    ]},
    { title: 'Architecture & Scaling', questions: [
      { id: 'exp-27', q: 'How would you structure a production Express codebase (layers), version its API, and validate input at the boundary?', a: `<h4>Layered architecture</h4>
<pre><code>src/
  routes/       // define paths + attach middleware, delegate to controllers
  controllers/  // parse req, call services, shape res — no business logic
  services/     // business logic, orchestration, transaction boundaries
  repositories/ // data access only (SQL/ORM calls) — no business logic
  middleware/
  validators/   // joi/zod schemas
  errors/</code></pre>
<p>Each layer only calls downward (routes → controllers → services → repositories), never sideways or upward — this keeps business logic (services) testable without an HTTP context or a real database, since repositories can be mocked. A controller should be thin: extract/validate input, call one service method, translate the result into a response — no SQL, no cross-entity orchestration.</p>
<h4>API versioning strategies</h4>
<table><tr><th>Strategy</th><th>Example</th><th>Tradeoff</th></tr>
<tr><td>URI path</td><td><code>/v1/users</code>, <code>/v2/users</code></td><td>Most explicit and cacheable; clutters the URL; most widely used in practice</td></tr>
<tr><td>Header</td><td><code>Accept-Version: 2</code></td><td>Clean URLs; harder to test in a browser; easy to overlook in client code</td></tr>
<tr><td>Media type</td><td><code>Accept: application/vnd.myapi.v2+json</code></td><td>"Most RESTful" per HATEOAS purists; rarely used in practice, adds friction</td></tr>
</table>
<p>URI versioning is the pragmatic default for most teams — mount two routers (<code>app.use('/v1', v1Router); app.use('/v2', v2Router)</code>) and share underlying services/repositories between them wherever behavior hasn't changed.</p>
<h4>Boundary validation with Zod</h4>
<pre><code>const { z } = require('zod');
const createUserSchema = z.object({
  email: z.string().email(),
  age: z.number().int().min(13).optional()
});

function validate(schema) {
  return (req, res, next) =&gt; {
    const result = schema.safeParse(req.body);
    if (!result.success) return next(new ValidationError(result.error.message));
    req.body = result.data; // parsed/coerced, safe to trust downstream
    next();
  };
}

router.post('/users', validate(createUserSchema), controller.createUser);</code></pre>
<p>Validating at the boundary (before the controller even runs) means every layer beneath can trust the shape of <code>req.body</code> — no defensive null-checks scattered through services. Joi is the older, equally valid alternative with a similar schema-first API; Zod's advantage is TypeScript type inference directly from the schema.</p>
<p><strong>Interview insight:</strong> the biggest real-world payoff of layering isn't aesthetics — it's that services/repositories become unit-testable without spinning up Express or a real database, and swapping the HTTP framework (or adding a gRPC/CLI entry point later) only touches the routes/controllers layer.</p>`, difficulty: 'hard', tags: ['architecture', 'validation', 'versioning'] },
      { id: 'exp-28', q: 'How do you implement graceful shutdown in an Express service, and how do you test routes with supertest?', a: `<h4>Graceful shutdown</h4>
<p>When an orchestrator (Kubernetes, ECS) redeploys or scales down, it sends <code>SIGTERM</code> and then waits a grace period before <code>SIGKILL</code>. Exiting immediately drops in-flight requests and can leave DB connections/transactions dangling. Graceful shutdown means: stop accepting new connections, let in-flight requests finish, close resources, then exit.</p>
<pre><code>const server = app.listen(PORT);

async function shutdown(signal) {
  console.log(\`\${signal} received, shutting down gracefully\`);
  server.close(async (err) =&gt; {
    // stops accepting new connections; waits for in-flight ones to finish
    if (err) { console.error(err); process.exit(1); }
    try {
      await dbPool.end();      // close DB connections cleanly
      await redisClient.quit();
      console.log('Shutdown complete');
      process.exit(0);
    } catch (e) {
      console.error('Error during shutdown', e);
      process.exit(1);
    }
  });

  // safety net: force-exit if shutdown hangs (e.g. a stuck connection)
  setTimeout(() =&gt; process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () =&gt; shutdown('SIGTERM'));
process.on('SIGINT', () =&gt; shutdown('SIGINT'));</code></pre>
<p>Additional production nuance: readiness probes should flip to "not ready" the instant <code>SIGTERM</code> is received (before <code>server.close</code> even finishes) so the load balancer stops routing new traffic to this instance during the drain window — <code>server.close()</code> alone doesn't communicate that to anything outside the process.</p>
<h4>Testing with supertest</h4>
<p><code>supertest</code> wraps your Express <code>app</code> object directly (no need to actually bind a port) and provides a fluent assertion API over HTTP semantics:</p>
<pre><code>const request = require('supertest');
const app = require('../app');

describe('POST /users', () =&gt; {
  it('creates a user and returns 201', async () =&gt; {
    const res = await request(app)
      .post('/users')
      .send({ email: 'a@b.com', password: 'secret123' })
      .set('Accept', 'application/json');

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: 'a@b.com' });
    expect(res.body.password).toBeUndefined(); // never leak password hashes
  });

  it('rejects invalid email with 400', async () =&gt; {
    const res = await request(app).post('/users').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });
});</code></pre>
<p>Because supertest talks to the app in-process (it starts an ephemeral server internally per request), tests run fast and don't require managing ports/cleanup — but for true integration confidence, pair it with a real (containerized, e.g. via Testcontainers) database rather than mocking the repository layer, reserving mocks for pure unit tests of services.</p>`, difficulty: 'hard', tags: ['architecture', 'testing', 'graceful-shutdown'] }
    ]}
  ]
});
window.QB.push({
  id: 'nestjs', title: 'Nest.js', icon: '🐈', order: 9,
  sections: [
    { title: 'Philosophy & Architecture', questions: [
      { id: 'nest-1', q: 'Why would a team choose Nest.js over plain Express? What philosophy does it bring?', a: `<p>Express is deliberately unopinionated — it gives you routing and middleware and leaves structure, dependency management, and testing conventions entirely up to you. That flexibility is great for small services but becomes a liability as a codebase and team grow: every developer/team invents their own folder structure, DI approach (or none at all), and testing strategy, and large Express codebases tend to converge on inconsistent, hard-to-navigate patterns.</p>
<p>Nest is an <strong>opinionated, batteries-included framework</strong> built on top of Express (or Fastify) that borrows heavily from Angular's architecture: modules, dependency injection, decorators, and a clear separation of concerns (controllers handle HTTP, providers hold logic, modules organize both). It is TypeScript-first (though plain JS is supported), which gives you compile-time safety for DI wiring, DTOs, and interfaces that Express + plain JS cannot.</p>
<h4>Concrete benefits over raw Express</h4>
<ul>
<li><strong>Built-in dependency injection (IoC container):</strong> services declare their dependencies via constructor parameters; Nest resolves and injects them, making unit testing trivial (swap real dependencies for mocks without touching the class).</li>
<li><strong>Consistent modularity:</strong> every feature is a <code>@Module</code> with explicit imports/exports, so boundaries between features are enforced by the framework, not just convention.</li>
<li><strong>First-class cross-cutting concerns:</strong> guards, interceptors, pipes, and exception filters give a standard vocabulary for auth, logging, validation, and error handling — instead of every team reinventing ad hoc Express middleware for the same needs.</li>
<li><strong>Testability by construction:</strong> <code>Test.createTestingModule</code> lets you build a real DI container in tests and override any single provider, which is far more ergonomic than manually mocking <code>require()</code> calls in Express.</li>
<li><strong>Ecosystem consistency:</strong> official packages for config, TypeORM/Mongoose, GraphQL, microservices, WebSockets, task scheduling all follow the same module/provider/decorator conventions, so learning one part of Nest transfers to the rest.</li>
</ul>
<p><strong>When plain Express still wins:</strong> tiny services, prototypes, or teams that value minimal abstraction and don't need enforced structure — Nest's DI container, decorator metadata, and module resolution add real (if usually acceptable) startup overhead and a learning curve that isn't worth it below a certain complexity threshold.</p>`, difficulty: 'easy', tags: ['architecture', 'philosophy'] },
      { id: 'nest-2', q: 'How does Nest.js relate to Express/Fastify under the hood? What is the platform abstraction?', a: `<p>Nest does not reimplement an HTTP server — it is a layer of architecture (modules, DI, decorators, request-handling pipeline) sitting on top of an underlying HTTP framework, called a <strong>platform</strong>. Out of the box Nest supports two platforms: <strong>Express</strong> (default, <code>@nestjs/platform-express</code>) and <strong>Fastify</strong> (<code>@nestjs/platform-fastify</code>, generally 2–3x faster for raw request throughput due to Fastify's more efficient routing and JSON serialization).</p>
<pre><code>// Express (default)
import { NestFactory } from '@nestjs/core';
const app = await NestFactory.create(AppModule);

// Fastify
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
const app = await NestFactory.create&lt;NestFastifyApplication&gt;(AppModule, new FastifyAdapter());</code></pre>
<p>Nest achieves this via the <strong>HttpAdapterHost</strong> abstraction — an interface (<code>AbstractHttpAdapter</code>) that normalizes the differences between Express's and Fastify's APIs (route registration, middleware application, response methods) so that the rest of Nest's code (controllers, guards, interceptors) never talks to Express or Fastify directly. Your controller code is written against Nest's decorators and is largely platform-agnostic; switching platforms mostly just means swapping the adapter and dealing with any platform-specific middleware you've added directly.</p>
<h4>Escaping to the underlying platform when needed</h4>
<pre><code>@Get()
handler(@Req() req: Request, @Res() res: Response) {
  // req/res here are the raw Express (or Fastify) request/response objects
  res.status(200).send({ ok: true });
}</code></pre>
<p>Nest also exposes the raw underlying instance for advanced configuration (e.g. registering an Express-specific middleware package that has no Nest wrapper):</p>
<pre><code>const app = await NestFactory.create(AppModule);
const expressApp = app.getHttpAdapter().getInstance(); // raw Express app
expressApp.set('trust proxy', 1);</code></pre>
<p><strong>Interview insight:</strong> the platform abstraction is a good example of Nest's broader design principle — favor a stable, framework-agnostic API in your business code (controllers/services), and treat the underlying HTTP server as a swappable implementation detail, mirroring how Nest's DI abstracts your database/cache provider from the business logic that consumes it.</p>`, difficulty: 'medium', tags: ['architecture', 'platform', 'fastify'] },
      { id: 'nest-3', q: 'Walk through what happens when a Nest application boots — from main.ts to being ready to serve requests.', a: `<p>Booting a Nest app is fundamentally about building and resolving a <strong>dependency graph</strong> before the HTTP server ever starts accepting connections.</p>
<pre><code>// main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe());
  await app.listen(3000);
}
bootstrap();</code></pre>
<ol>
<li><strong>Module graph construction:</strong> <code>NestFactory.create(AppModule)</code> starts at the root module and recursively scans its <code>imports</code> array, building a complete graph of every module the app depends on (including deeply nested and re-exported modules). Circular module references are detected here.</li>
<li><strong>Provider registration:</strong> for each module, Nest registers every class in its <code>providers</code> array (and any custom-token providers) into the IoC container, without instantiating them yet — this is a lazy registration pass.</li>
<li><strong>Dependency resolution &amp; instantiation:</strong> Nest reads each provider's constructor parameter types (via <code>reflect-metadata</code>, emitted by the TypeScript compiler when <code>emitDecoratorMetadata</code> is on) to determine what to inject. It performs a topological instantiation — a provider's dependencies are instantiated before the provider itself — detecting and throwing on unresolved or circular dependencies that aren't explicitly handled with <code>forwardRef()</code>.</li>
<li><strong>Controller instantiation and route registration:</strong> for each module's <code>controllers</code>, Nest instantiates the controller (injecting its providers) and reads its route decorators (<code>@Get</code>, <code>@Post</code>, etc.) to register actual routes with the underlying HTTP adapter (Express/Fastify).</li>
<li><strong>Global enhancers applied:</strong> globally-registered pipes, guards, interceptors, and filters (via <code>app.useGlobalPipes()</code> or <code>APP_GUARD</code>/<code>APP_INTERCEPTOR</code> tokens) are wired into the request pipeline for every route.</li>
<li><strong>Lifecycle hooks fire:</strong> providers implementing <code>OnModuleInit</code>, <code>OnApplicationBootstrap</code> have their hooks called in dependency order — a good place for warmup logic (e.g. verifying a DB connection) that should block startup on failure.</li>
<li><strong>app.listen():</strong> only now does Nest bind the underlying HTTP server to a port and start accepting connections.</li>
</ol>
<p><strong>Interview insight:</strong> because the entire graph is resolved eagerly at startup (except REQUEST-scoped providers, resolved per-request), a missing or misconfigured provider fails fast at boot time with a clear "Nest can't resolve dependencies" error — rather than surfacing as a runtime null-pointer deep inside a request handler, which is a deliberate and valuable tradeoff versus a more dynamic, resolve-on-demand DI system.</p>`, difficulty: 'medium', tags: ['architecture', 'bootstrap', 'lifecycle'] }
    ]},
    { title: 'Modules', questions: [
      { id: 'nest-4', q: 'Explain the @Module decorator — what do imports, exports, providers, and controllers each do?', a: `<p>A module is the fundamental organizational unit in Nest — every application has at least a root <code>AppModule</code>, and non-trivial apps split into feature modules (one per domain area: users, orders, auth).</p>
<pre><code>@Module({
  imports: [TypeOrmModule.forFeature([User]), AuthModule],
  controllers: [UsersController],
  providers: [UsersService, UsersRepository],
  exports: [UsersService]
})
export class UsersModule {}</code></pre>
<table><tr><th>Property</th><th>Purpose</th></tr>
<tr><td><code>controllers</code></td><td>Classes handling incoming HTTP requests for this module — instantiated by Nest with their dependencies injected; not injectable elsewhere</td></tr>
<tr><td><code>providers</code></td><td>Services, repositories, factories, guards, etc. registered in this module's slice of the IoC container — injectable into any controller/provider <em>within this module</em> by default</td></tr>
<tr><td><code>imports</code></td><td>Other modules whose <strong>exported</strong> providers this module needs to consume — this is how modules compose without every provider being globally visible</td></tr>
<tr><td><code>exports</code></td><td>The subset of this module's own providers that are made available to any module that <code>imports</code> this one — providers not listed here are private to the module even if another module imports it</td></tr>
</table>
<p>This creates real <strong>encapsulation</strong>: a provider is only visible where it's either declared or explicitly exported-and-imported — unlike a global registry, you cannot accidentally inject a provider from an unrelated module just because it exists somewhere in the app. This is the single most common source of "Nest can't resolve dependency" errors for newcomers: forgetting to export a provider, or forgetting to import the module that exports it.</p>
<p>Nest deduplicates module instances — if module B and module C both import module A, only one instance of A (and its providers) is created and shared, not two separate copies; this is what makes providers effectively act as singletons by default across the whole import graph, not per import site.</p>`, difficulty: 'easy', tags: ['modules', 'fundamentals'] },
      { id: 'nest-5', q: 'What is the difference between a feature module, a shared module, and a global module? When should you use @Global()?', a: `<table><tr><th>Type</th><th>Purpose</th><th>Example</th></tr>
<tr><td><strong>Feature module</strong></td><td>Encapsulates one business domain — its controllers, services, and repositories</td><td><code>UsersModule</code>, <code>OrdersModule</code>, <code>PaymentsModule</code></td></tr>
<tr><td><strong>Shared module</strong></td><td>Exports providers meant to be reused by multiple feature modules; each consumer explicitly imports it</td><td><code>DatabaseModule</code> exporting a configured repository, a <code>LoggerModule</code></td></tr>
<tr><td><strong>Global module</strong></td><td>Registered once (typically in the root module) with <code>@Global()</code>; its exports become available to <em>every</em> module without those modules needing to import it explicitly</td><td><code>ConfigModule.forRoot({ isGlobal: true })</code>, a request-tracing/correlation-id module</td></tr>
</table>
<pre><code>@Global()
@Module({
  providers: [ConfigService],
  exports: [ConfigService]
})
export class ConfigModule {}

// registered once in AppModule's imports — now ConfigService is injectable anywhere,
// no other module needs to list ConfigModule in its own imports</code></pre>
<h4>Why global modules should be used sparingly</h4>
<p>Global registration is convenient but erodes the module system's core benefit: <strong>explicit, traceable dependencies</strong>. When you see <code>ConfigService</code> injected into some deeply nested service, a shared/feature module forces you to trace an explicit <code>imports</code> chain back to its source; a global module lets it appear "from nowhere," which becomes harder to reason about as the app grows and makes it easy to accidentally create tight coupling to something everyone can silently reach for.</p>
<p><strong>Practical guidance:</strong> reserve <code>@Global()</code> for truly cross-cutting, foundational concerns used by nearly every module regardless of domain — configuration, logging, and (sometimes) a database connection module are the canonical legitimate uses. Anything domain-specific (even if used by several modules) should be a regular shared module that consumers import explicitly, preserving the dependency graph as documentation of what actually depends on what.</p>`, difficulty: 'medium', tags: ['modules', 'global-module'] },
      { id: 'nest-6', q: 'Explain dynamic modules (forRoot/forRootAsync/forFeature) and how to resolve a circular dependency between two modules with forwardRef().', a: `<p>A <strong>dynamic module</strong> is a module whose provider configuration is determined at runtime by arguments passed to a static factory method, rather than being fixed at class-declaration time — this is how libraries like <code>@nestjs/config</code>, <code>@nestjs/typeorm</code>, and <code>@nestjs/jwt</code> let you parameterize their setup.</p>
<pre><code>@Module({})
export class DatabaseModule {
  static forRoot(options: DbOptions): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [{ provide: 'DB_OPTIONS', useValue: options }, DatabaseService],
      exports: [DatabaseService],
      global: options.isGlobal ?? false
    };
  }

  static forRootAsync(options: { useFactory: (...args: any[]) =&gt; Promise&lt;DbOptions&gt;; inject?: any[] }): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [
        { provide: 'DB_OPTIONS', useFactory: options.useFactory, inject: options.inject || [] },
        DatabaseService
      ],
      exports: [DatabaseService]
    };
  }
}

// usage
imports: [DatabaseModule.forRootAsync({
  useFactory: async (config: ConfigService) =&gt; ({ url: config.get('DB_URL') }),
  inject: [ConfigService]
})]</code></pre>
<ul>
<li><code>forRoot()</code> — synchronous, static configuration known at compile time; typically called once at the application root.</li>
<li><code>forRootAsync()</code> — configuration depends on something resolved asynchronously (e.g. reading from <code>ConfigService</code>, which itself may load a <code>.env</code> file or a remote secrets manager); supports <code>useFactory</code>, <code>useClass</code>, or <code>useExisting</code> to produce the options.</li>
<li><code>forFeature()</code> — used per-feature-module to register a narrower slice of configuration against an already-<code>forRoot</code>-configured module, e.g. <code>TypeOrmModule.forFeature([User])</code> registers the <code>User</code> repository using the connection already set up by <code>TypeOrmModule.forRoot()</code> in the app root.</li>
</ul>
<h4>Circular dependency with forwardRef()</h4>
<p>If <code>UsersModule</code> imports <code>AuthModule</code> and <code>AuthModule</code> imports <code>UsersModule</code> (a legitimate need — auth needs to look up users, users module needs an auth guard), Nest's module graph resolution fails with a circular-reference error unless you explicitly break the cycle:</p>
<pre><code>// users.module.ts
@Module({
  imports: [forwardRef(() =&gt; AuthModule)],
  ...
})
export class UsersModule {}

// auth.module.ts
@Module({
  imports: [forwardRef(() =&gt; UsersModule)],
  ...
})
export class AuthModule {}

// and in the providers that inject each other:
constructor(@Inject(forwardRef(() =&gt; AuthService)) private authService: AuthService) {}</code></pre>
<p><code>forwardRef()</code> wraps the reference in a lazy-evaluated function, letting Nest defer resolving the actual class reference until both modules/providers have started initializing, breaking the otherwise infinite resolution loop. <strong>Interview insight:</strong> circular dependencies are usually a design smell — before reaching for <code>forwardRef()</code>, consider whether the shared logic belongs in a third module both can depend on one-directionally (e.g. extracting a narrow <code>TokenService</code> that both <code>AuthModule</code> and <code>UsersModule</code> import, instead of depending on each other).</p>`, difficulty: 'hard', tags: ['modules', 'dynamic-modules', 'circular-dependency'] }
    ]},
    { title: 'Dependency Injection', questions: [
      { id: 'nest-7', q: 'How does Nest’s IoC container perform constructor injection under the hood? What role does reflect-metadata play?', a: `<p>Nest's dependency injection is built on the same core idea as Angular's: classes declare what they need as <strong>constructor parameters</strong>, annotated with types, and the container resolves and supplies them automatically — you never call <code>new SomeService()</code> yourself for an injectable class.</p>
<pre><code>@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly logger: LoggerService
  ) {}
}</code></pre>
<h4>How Nest knows what to inject</h4>
<p>TypeScript, when compiled with <code>"emitDecoratorMetadata": true</code> (required in <code>tsconfig.json</code> alongside <code>experimentalDecorators</code>), emits metadata about a class's constructor parameter types using the <strong>reflect-metadata</strong> polyfill. At class-definition time, the compiler attaches a <code>design:paramtypes</code> metadata key listing the actual type references (<code>[UsersRepository, LoggerService]</code>) as an array on the class.</p>
<p>When Nest instantiates <code>UsersService</code>, it calls <code>Reflect.getMetadata('design:paramtypes', UsersService)</code> to read that array, then looks up each type in its provider registry (matching by class reference, since a class is itself usable as an injection token), recursively resolving and instantiating each dependency first (or reusing an already-instantiated singleton), and finally calls <code>new UsersService(resolvedRepo, resolvedLogger)</code>.</p>
<h4>Why @Injectable() is required</h4>
<p>The <code>@Injectable()</code> decorator itself does very little functionally — its main job is to trigger <code>emitDecoratorMetadata</code> to actually run for that class (decorators are what cause TypeScript to emit the metadata at all) and to mark the class discoverable by Nest's provider scanner. Without it, a class can still technically be a constructor function, but Nest won't have the metadata needed to know its dependencies or register it as a provider.</p>
<p><strong>Consequence worth knowing:</strong> because resolution is based on the parameter's <em>type</em>, interfaces don't work as injection tokens (TypeScript interfaces are erased at compile time — there's no runtime value to reflect on) — this is precisely why Nest supports custom string/symbol tokens with <code>@Inject()</code> for injecting things that aren't concrete classes (config values, third-party clients, or an abstraction you want swappable).</p>`, difficulty: 'medium', tags: ['dependency-injection', 'internals'] },
      { id: 'nest-8', q: 'Explain the different custom provider types in Nest: useValue, useClass, useFactory, useExisting — with examples of when to use each, including optional injection.', a: `<p>A "provider" in Nest's <code>providers</code> array can be more than a bare class — the object form gives you full control over how a token resolves to a value.</p>
<table><tr><th>Type</th><th>Use case</th><th>Example</th></tr>
<tr><td><code>useValue</code></td><td>Inject a plain constant/object — config values, a pre-built third-party client, or a mock in tests</td><td><code>{ provide: 'API_KEY', useValue: process.env.API_KEY }</code></td></tr>
<tr><td><code>useClass</code></td><td>Bind a token to a class, often to swap implementations per environment</td><td><code>{ provide: CacheService, useClass: isProd ? RedisCacheService : InMemoryCacheService }</code></td></tr>
<tr><td><code>useFactory</code></td><td>Compute the value at runtime, optionally injecting other providers via <code>inject</code></td><td><code>{ provide: 'DB_CONNECTION', useFactory: (config: ConfigService) =&gt; createConnection(config.get('DB_URL')), inject: [ConfigService] }</code></td></tr>
<tr><td><code>useExisting</code></td><td>Create an alias — a second token that resolves to the exact same instance as an existing provider</td><td><code>{ provide: 'LEGACY_LOGGER', useExisting: LoggerService }</code></td></tr>
</table>
<h4>Non-class tokens require @Inject()</h4>
<pre><code>@Injectable()
export class PaymentService {
  constructor(@Inject('API_KEY') private readonly apiKey: string) {}
}</code></pre>
<p>Since string/symbol tokens carry no compile-time type information for <code>reflect-metadata</code> to pick up automatically, you must explicitly tell Nest which token to resolve for that parameter with <code>@Inject(token)</code>. Class tokens don't need this because the class itself is both the token and the type.</p>
<h4>Optional injection</h4>
<pre><code>@Injectable()
export class NotificationService {
  constructor(@Optional() @Inject('SLACK_WEBHOOK') private readonly slackWebhook?: string) {}

  notify(msg: string) {
    if (this.slackWebhook) sendToSlack(this.slackWebhook, msg);
    // gracefully degrade if the optional dependency wasn't provided
  }
}</code></pre>
<p><code>@Optional()</code> tells Nest not to throw if no provider is registered for that token — the parameter is simply <code>undefined</code> instead. This is useful for genuinely optional integrations (a Slack webhook only configured in some environments) versus a hard dependency that should fail fast at boot if missing.</p>
<p><strong>Interview insight:</strong> <code>useFactory</code> is the workhorse for anything requiring async setup or composing other providers (DB connections, third-party SDK clients that need config) — it's the mechanism underneath most libraries' <code>forRootAsync()</code> implementations, so understanding it directly explains how those "async module configuration" patterns work rather than treating them as magic.</p>`, difficulty: 'hard', tags: ['dependency-injection', 'custom-providers'] },
      { id: 'nest-9', q: 'Explain Nest’s injection scopes (DEFAULT, REQUEST, TRANSIENT). What are the performance implications of REQUEST scope?', a: `<table><tr><th>Scope</th><th>Instantiation</th><th>Sharing</th></tr>
<tr><td><strong>DEFAULT</strong> (singleton)</td><td>Once, at application startup</td><td>The same instance is shared across every request and every consumer for the lifetime of the process</td></tr>
<tr><td><strong>REQUEST</strong></td><td>A fresh instance created for every incoming request</td><td>Shared only within that single request's dependency graph; garbage-collected after the response completes</td></tr>
<tr><td><strong>TRANSIENT</strong></td><td>A fresh instance every time it is injected</td><td>Never shared — even two different providers injecting the same transient provider get separate instances</td></tr>
</table>
<pre><code>@Injectable({ scope: Scope.REQUEST })
export class RequestContextService {
  constructor(@Inject(REQUEST) private readonly request: Request) {}
  // e.g. holds the authenticated user or a request-scoped correlation ID
}

@Injectable({ scope: Scope.TRANSIENT })
export class TransientLoggerService {
  // gets a fresh instance per injection site — useful if the logger needs to
  // capture which class it was injected into for contextual log labels
}</code></pre>
<h4>Why REQUEST scope hurts performance — and why it's viral</h4>
<p>DEFAULT-scoped providers are resolved once at boot and reused forever — essentially free at request time. REQUEST-scoped providers must be re-instantiated (and their entire dependency subtree re-resolved) on <strong>every single request</strong>, which adds real overhead, especially at high request volume.</p>
<p>Worse, scope is <strong>contagious upward</strong>: if a DEFAULT-scoped service injects a REQUEST-scoped provider anywhere in its dependency chain, Nest is forced to promote that consuming service to REQUEST scope as well — otherwise the singleton instance would be stuck holding onto a stale request-scoped dependency from whichever request happened to instantiate it first. This can silently degrade a large swath of "should be singleton" providers to per-request instantiation if a REQUEST-scoped provider is injected carelessly deep in a shared module.</p>
<h4>Practical guidance</h4>
<ul>
<li>Use REQUEST scope sparingly and as close to the controller as possible — typically only for something that genuinely needs per-request state, like a request-scoped audit/correlation context.</li>
<li>Prefer passing request-specific data explicitly as method arguments (e.g. from a decorator extracting <code>req.user</code>) over injecting the whole request object into a deep service — it avoids the scope-promotion cascade entirely.</li>
<li>TRANSIENT scope is comparatively cheap since it doesn't cascade the same way (it's resolved fresh per injection site, not shared/promoted through the graph), but still costs an extra instantiation versus a singleton.</li>
</ul>
<p><strong>Interview insight:</strong> a senior candidate should proactively mention the scope-promotion / "contagion" behavior — it's the single most common real-world performance regression tied to Nest's DI system, often discovered only after a profiler shows unexpectedly high object allocation rates in production.</p>`, difficulty: 'hard', tags: ['dependency-injection', 'scopes', 'performance'] }
    ]},
    { title: 'The Request Lifecycle', questions: [
      { id: 'nest-10', q: 'What is the exact order of execution for a single incoming request in Nest, across middleware, guards, interceptors, pipes, and exception filters?', a: `<p>Nest processes every request through a fixed pipeline of "enhancers" wrapped around the actual route handler. The order is deterministic and worth memorizing precisely:</p>
<ol>
<li><strong>Middleware</strong> — plain Express/Fastify-style middleware (global via <code>app.use()</code>, or module-scoped via <code>configure(consumer)</code> implementing <code>NestModule</code>). Runs first, before Nest's own request context is fully built; has no access to <code>ExecutionContext</code>.</li>
<li><strong>Guards</strong> — <code>canActivate()</code> runs next, deciding whether the request is allowed to proceed at all (authn/authz). Runs in order: global guards → controller-level guards → route-level guards.</li>
<li><strong>Interceptors (pre-controller phase)</strong> — the code in an interceptor <em>before</em> it calls <code>next.handle()</code> runs here (e.g. starting a timer, logging "request received").</li>
<li><strong>Pipes</strong> — transform/validate each route parameter (<code>@Body()</code>, <code>@Param()</code>, <code>@Query()</code>) immediately before the handler is invoked. Runs in order: global pipes → controller-level → route-level → per-parameter pipes.</li>
<li><strong>Route handler</strong> — your actual controller method executes with fully validated/transformed arguments.</li>
<li><strong>Interceptors (post-controller phase)</strong> — after the handler returns (or its Observable emits), interceptor code <em>after</em> <code>next.handle()</code> runs, in <strong>reverse</strong> order of the pre-phase (like middleware "onion" wrapping) — this is where response transformation, caching writes, or logging response time happens.</li>
<li><strong>Exception filters</strong> — if anything in steps 2–6 throws (or an Observable errors), execution jumps directly to the nearest matching exception filter, skipping any remaining interceptors/pipes/handler code. Order: route-level filters → controller-level → global filters.</li>
</ol>
<p>As an ASCII sketch of the "onion" for a single successful request:</p>
<pre><code>Middleware
  → Guard.canActivate()
    → Interceptor (before next.handle())
      → Pipes (transform args)
        → Route Handler
      → Interceptor (after next.handle(), reverse order)
  ← Response sent
(Exception Filter only invoked if an error is thrown anywhere in the inner layers)</code></pre>
<p><strong>Interview insight:</strong> the two facts candidates most often get wrong are (1) interceptors wrap <em>both</em> before and after the handler in a single class (it's not two separate constructs), and (2) middleware has no access to route/handler metadata or <code>ExecutionContext</code> — it runs too early, before Nest resolves which controller/handler will even be matched, which is exactly why guards (not middleware) are the correct place for anything needing <code>@SetMetadata</code>-based decisions like role checks.</p>`, difficulty: 'hard', tags: ['lifecycle', 'guards', 'interceptors', 'pipes'] },
      { id: 'nest-11', q: 'Compare middleware, guards, interceptors, pipes, and exception filters in Nest — what each is for, what it can access, and whether it can short-circuit the request.', a: `<table><tr><th></th><th>Middleware</th><th>Guards</th><th>Interceptors</th><th>Pipes</th><th>Exception filters</th></tr>
<tr><td>Purpose</td><td>Generic request/response processing (logging, CORS, raw body handling)</td><td>Authorization — should this request proceed at all?</td><td>Wrap the handler call — transform response, add logging/timing/caching around it</td><td>Validate/transform individual arguments before they reach the handler</td><td>Catch thrown exceptions and shape the error response</td></tr>
<tr><td>Access to ExecutionContext</td><td>No — raw req/res/next only</td><td>Yes — full <code>ExecutionContext</code> (class, handler, args)</td><td>Yes — <code>ExecutionContext</code> + <code>CallHandler</code></td><td>Yes — <code>ArgumentMetadata</code> (type, metatype, data)</td><td>Yes — <code>ArgumentsHost</code></td></tr>
<tr><td>Can read route metadata (@SetMetadata)</td><td>No</td><td>Yes, via <code>Reflector</code></td><td>Yes, via <code>Reflector</code></td><td>No (only the specific argument's metadata)</td><td>No</td></tr>
<tr><td>Can short-circuit the request</td><td>Yes (not calling next())</td><td>Yes — return <code>false</code>/throw to block</td><td>Yes — can return early without calling <code>next.handle()</code> (e.g. cache hit)</td><td>Yes — throw to reject invalid input</td><td>N/A — it's the endpoint of the error path</td></tr>
<tr><td>Runs relative to handler</td><td>Before everything</td><td>Before interceptors/pipes/handler</td><td>Wraps handler (before and after)</td><td>Immediately before handler, after interceptor's pre-phase</td><td>Only on error, from anywhere in the chain</td></tr>
<tr><td>Underlying mechanism</td><td>Plain Express/Fastify middleware function</td><td><code>CanActivate</code> interface, <code>canActivate()</code> returns boolean/Promise/Observable</td><td><code>NestInterceptor</code> interface, RxJS operators over the handler's Observable</td><td><code>PipeTransform</code> interface, <code>transform()</code> method</td><td><code>ExceptionFilter</code> interface, <code>@Catch()</code> decorator, <code>catch()</code> method</td></tr>
<tr><td>Typical use</td><td>Body parsing, request ID assignment, third-party Express middleware</td><td>JWT auth check, role-based access control</td><td>Response wrapping (<code>{ data, meta }</code>), logging duration, caching, timeout</td><td>class-validator DTO validation, <code>ParseIntPipe</code>, default values</td><td>Mapping a DB error to a clean 500, formatting all errors consistently</td></tr>
</table>
<p><strong>Why the distinction matters in practice:</strong> a request that fails authorization should never reach a pipe that might do expensive validation work — this is exactly why guards run before pipes. Likewise, if validation logic lived in middleware instead of a pipe, it would have no access to the DTO's class metadata (needed by <code>class-validator</code>) since middleware only sees the raw, unparsed request. Choosing the right construct for a given concern (rather than cramming everything into middleware, as Express developers often instinctively do) is one of the clearest signals of genuine Nest experience versus surface familiarity.</p>`, difficulty: 'hard', tags: ['lifecycle', 'comparison'] }
    ]},
    { title: 'Guards', questions: [
      { id: 'nest-12', q: 'How do Guards work in Nest? What is the CanActivate interface?', a: `<p>A guard is a class implementing the <code>CanActivate</code> interface with a single method, <code>canActivate()</code>, that returns (or resolves/emits) a boolean deciding whether the current request is permitted to reach the route handler.</p>
<pre><code>@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];
    return apiKey === process.env.API_KEY; // false → 403 Forbidden, no reason detail leaked
  }
}</code></pre>
<p><code>ExecutionContext</code> extends <code>ArgumentsHost</code> and gives the guard access to the underlying request/response (via <code>switchToHttp()</code>, or <code>switchToRpc()</code>/<code>switchToWs()</code> for non-HTTP transports) plus metadata about which class and handler method is being invoked (<code>getClass()</code>, <code>getHandler()</code>) — this handler/class reference is what lets a guard read custom metadata attached via <code>@SetMetadata()</code> (e.g. required roles) using the <code>Reflector</code> service.</p>
<h4>Applying guards at different scopes</h4>
<pre><code>@UseGuards(ApiKeyGuard)              // route-level
@Get('secure')
getSecureData() { ... }

@UseGuards(ApiKeyGuard)              // controller-level — applies to all routes in the class
@Controller('admin')
export class AdminController {}

// global — applies to every route in the app
app.useGlobalGuards(new ApiKeyGuard());
// or, so it participates in DI (can inject other providers):
providers: [{ provide: APP_GUARD, useClass: ApiKeyGuard }]</code></pre>
<p>Returning <code>false</code> (or throwing) causes Nest to automatically respond with <code>403 Forbidden</code> (or the specific exception thrown, e.g. <code>UnauthorizedException</code> for a 401) — the route handler, and any pipes/interceptors that would run after the guard, never execute at all.</p>
<p><strong>Interview insight:</strong> guards intentionally run <em>before</em> interceptors and pipes precisely because authorization should be the cheapest, earliest possible rejection point — there's no reason to validate a request body or start a response-timing interceptor for a request that's going to be rejected outright.</p>`, difficulty: 'easy', tags: ['guards', 'authorization'] },
      { id: 'nest-13', q: 'Implement a JWT authentication guard in Nest using Passport’s JWT strategy.', a: `<p>Nest's official integration with Passport (<code>@nestjs/passport</code>) lets you define a strategy once and reuse it as a guard anywhere via <code>AuthGuard('jwt')</code>, rather than hand-rolling token verification in every guard.</p>
<h4>1. Define the strategy</h4>
<pre><code>@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly config: ConfigService,
    private readonly usersService: UsersService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET')
    });
  }

  // called automatically by Passport after the token signature/expiry is verified;
  // its return value becomes req.user
  async validate(payload: { sub: string; roles: string[] }) {
    const user = await this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException('User no longer exists');
    return { id: user.id, roles: payload.roles };
  }
}</code></pre>
<h4>2. Register it in a module</h4>
<pre><code>@Module({
  imports: [PassportModule, ConfigModule, UsersModule], // UsersModule exports UsersService
  providers: [JwtStrategy],
  exports: [PassportModule]
})
export class AuthModule {}</code></pre>
<h4>3. Create a reusable guard and apply it</h4>
<pre><code>@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@Req() req) {
  return req.user; // populated by JwtStrategy.validate()
}</code></pre>
<p>Under the hood, <code>AuthGuard('jwt')</code> generates a guard class whose <code>canActivate()</code> delegates to Passport's middleware machinery: it extracts the token (per <code>jwtFromRequest</code>), verifies the signature and expiry against <code>secretOrKey</code>, and — only if valid — invokes your strategy's <code>validate()</code> method, attaching its return value to <code>request.user</code>. If verification fails at any step, Passport throws, which Nest surfaces as a <code>401 Unauthorized</code> automatically, and <code>validate()</code> is never called.</p>
<h4>Making the guard global with selective public routes</h4>
<pre><code>providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }]

// then explicitly opt out of specific routes:
@SetMetadata('isPublic', true)
@Get('health')
health() { return 'ok'; }

// and check it in a wrapper guard:
canActivate(context: ExecutionContext) {
  const isPublic = this.reflector.getAllAndOverride&lt;boolean&gt;('isPublic', [context.getHandler(), context.getClass()]);
  if (isPublic) return true;
  return super.canActivate(context);
}</code></pre>
<p><strong>Interview insight:</strong> the "secure by default, opt-out for public routes" pattern (global guard + <code>@Public()</code> decorator) is considered best practice over "insecure by default, opt-in per route" — it means a developer forgetting to add a guard to a new endpoint fails safe (still protected) rather than failing open (accidentally exposed).</p>`, difficulty: 'hard', tags: ['guards', 'jwt', 'passport', 'auth'] },
      { id: 'nest-14', q: 'How do you build a roles-based authorization guard using the Reflector and a custom @SetMetadata decorator? How do global, controller, and route-level guards combine?', a: `<p>Role-based access control needs a way to attach declarative metadata ("this route requires the admin role") to a handler, and a guard that reads that metadata at request time. Nest's <code>Reflector</code> service bridges the two.</p>
<h4>1. Custom decorator wrapping @SetMetadata</h4>
<pre><code>export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) =&gt; SetMetadata(ROLES_KEY, roles);</code></pre>
<h4>2. The guard, reading metadata via Reflector</h4>
<pre><code>@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride&lt;string[]&gt;(ROLES_KEY, [
      context.getHandler(), // route-level metadata takes precedence
      context.getClass()     // falls back to controller-level metadata
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true; // no roles required

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) =&gt; user?.roles?.includes(role));
  }
}</code></pre>
<h4>3. Usage</h4>
<pre><code>@Roles('admin')
@UseGuards(JwtAuthGuard, RolesGuard) // auth guard MUST run before the roles guard
@Delete(':id')
deleteUser(@Param('id') id: string) { ... }</code></pre>
<p><code>getAllAndOverride</code> checks the handler first, then the class, returning the first defined value — this lets a controller-wide default (e.g. <code>@Roles('admin')</code> on the whole class) be overridden by a more permissive route-level decorator, mirroring how CSS specificity or config overrides typically work.</p>
<h4>Combining guards at multiple scopes</h4>
<p>When guards are applied at global, controller, and route level simultaneously, Nest runs them all — <strong>global guards first</strong>, then controller-level, then route-level — and <strong>all must return true</strong> for the request to proceed (logical AND, not OR). Within a single <code>@UseGuards(A, B)</code> call, guards run left to right, and the first one to return <code>false</code>/throw short-circuits the rest.</p>
<pre><code>providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }]; // global: everyone must be authenticated
@UseGuards(RolesGuard)  // controller-level: additionally must have the right role
@Controller('admin')
export class AdminController { ... }</code></pre>
<p><strong>Interview insight:</strong> ordering within <code>@UseGuards()</code> matters operationally, not just semantically — <code>RolesGuard</code> depends on <code>request.user</code> already being populated, so it must always run after an authentication guard; declaring them in the wrong order is a subtle bug where the roles guard silently sees <code>user</code> as <code>undefined</code> and denies everyone (or, worse, is written defensively to allow everyone when <code>user</code> is missing).</p>`, difficulty: 'medium', tags: ['guards', 'roles', 'reflector', 'decorators'] }
    ]},
    { title: 'Interceptors', questions: [
      { id: 'nest-15', q: 'What is the NestInterceptor interface, and how do RxJS operators like map, tap, catchError, and timeout get used inside one?', a: `<p>An interceptor implements <code>NestInterceptor</code> with a single method, <code>intercept(context, next)</code>, that must return an <code>Observable</code>. Calling <code>next.handle()</code> invokes the rest of the pipeline (remaining interceptors, then the route handler) and returns an Observable of its eventual result — this is what lets a single class wrap logic both <em>before</em> and <em>after</em> the handler runs.</p>
<pre><code>@Injectable()
export class ExampleInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable&lt;any&gt; {
    console.log('Before handler runs'); // pre-phase

    return next.handle().pipe(
      map((data) =&gt; ({ data })),                 // transform the handler's return value
      tap((result) =&gt; console.log('Response:', result)), // side effect, doesn't alter the value
      timeout(5000),                                // abort if the handler takes too long
      catchError((err) =&gt; {
        console.error('Handler threw:', err);
        return throwError(() =&gt; new InternalServerErrorException());
      })
    );
  }
}</code></pre>
<table><tr><th>Operator</th><th>Role in an interceptor</th></tr>
<tr><td><code>map</code></td><td>Reshape the emitted value — e.g. wrap every response in <code>{ data, meta }</code></td></tr>
<tr><td><code>tap</code></td><td>Run a side effect (logging, metrics) without changing the emitted value</td></tr>
<tr><td><code>catchError</code></td><td>Intercept an error from downstream and rethrow a different one, or recover with a fallback value</td></tr>
<tr><td><code>timeout</code></td><td>Force an error if the handler hasn't emitted within N ms — paired with <code>catchError</code> to convert the RxJS <code>TimeoutError</code> into a proper <code>RequestTimeoutException</code></td></tr>
</table>
<p>Because the whole pipeline is built on Observables (not just Promises), interceptors compose naturally with RxJS's full operator set — you can debounce, retry, or race handler execution against other sources, which is considerably more powerful than what plain Express middleware or Promise chains allow.</p>
<p><strong>Interview insight:</strong> the key mental model is "interceptor = middleware that has already-executed handler result available to transform" — unlike middleware, which can only act before the handler, an interceptor's post-phase runs after the handler resolves and can still change what the client ultimately receives, or convert an error into a different one.</p>`, difficulty: 'easy', tags: ['interceptors', 'rxjs'] },
      { id: 'nest-16', q: 'Write a logging interceptor and a response-transformation interceptor.', a: `<h4>Logging interceptor (timing + status)</h4>
<pre><code>@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable&lt;any&gt; {
    const req = context.switchToHttp().getRequest();
    const { method, originalUrl } = req;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () =&gt; {
          const res = context.switchToHttp().getResponse();
          this.logger.log(\`\${method} \${originalUrl} \${res.statusCode} - \${Date.now() - start}ms\`);
        },
        error: (err) =&gt; {
          this.logger.error(\`\${method} \${originalUrl} failed after \${Date.now() - start}ms: \${err.message}\`);
        }
      })
    );
  }
}

// applied globally so every route gets consistent logging
providers: [{ provide: APP_INTERCEPTOR, useClass: LoggingInterceptor }]</code></pre>
<h4>Response-transformation interceptor</h4>
<p>A very common pattern: wrap every successful controller response in a consistent envelope, without every controller having to build that shape manually.</p>
<pre><code>export interface Response&lt;T&gt; { data: T; timestamp: string; }

@Injectable()
export class TransformInterceptor&lt;T&gt; implements NestInterceptor&lt;T, Response&lt;T&gt;&gt; {
  intercept(context: ExecutionContext, next: CallHandler): Observable&lt;Response&lt;T&gt;&gt; {
    return next.handle().pipe(
      map((data) =&gt; ({ data, timestamp: new Date().toISOString() }))
    );
  }
}

// GET /users/1 controller returns { id: 1, name: 'Ana' }
// client actually receives:
// { "data": { "id": 1, "name": "Ana" }, "timestamp": "2026-07-07T10:00:00.000Z" }</code></pre>
<p>This keeps controllers focused on returning domain data (easy to unit test — assert on the plain return value) while the envelope shape is defined once, centrally, and applied consistently across every endpoint. It also composes cleanly with the logging interceptor above — both run in the same pipeline, wrapped around the handler in the order they're registered (first-registered runs outermost).</p>
<p><strong>Interview insight:</strong> a subtlety worth naming — interceptors registered later run "closer" to the handler (innermost), so if <code>TransformInterceptor</code> should see the raw domain object and <code>LoggingInterceptor</code> should log the already-transformed envelope, their registration order matters and should be called out explicitly rather than assumed.</p>`, difficulty: 'medium', tags: ['interceptors', 'logging', 'response-transform'] },
      { id: 'nest-17', q: 'How would you implement a caching interceptor in Nest?', a: `<p>A caching interceptor short-circuits the pipeline entirely on a cache hit — it never calls <code>next.handle()</code> at all, returning a cached Observable instead — and on a miss, lets the handler run and pipes its result into the cache before returning it to the client.</p>
<pre><code>@Injectable()
export class HttpCacheInterceptor implements NestInterceptor {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache, private readonly reflector: Reflector) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise&lt;Observable&lt;any&gt;&gt; {
    const req = context.switchToHttp().getRequest();
    if (req.method !== 'GET') return next.handle(); // only cache idempotent reads

    const ttl = this.reflector.get&lt;number&gt;('cache-ttl', context.getHandler()) ?? 60;
    const key = \`route:\${req.originalUrl}\`;

    const cached = await this.cache.get(key);
    if (cached !== undefined &amp;&amp; cached !== null) {
      return of(cached); // short-circuit — handler never runs, response returned immediately
    }

    return next.handle().pipe(
      tap(async (response) =&gt; {
        await this.cache.set(key, response, ttl * 1000);
      })
    );
  }
}

// usage
@UseInterceptors(HttpCacheInterceptor)
@SetMetadata('cache-ttl', 30)
@Get('products')
getProducts() { return this.productsService.findAll(); } // expensive query, cached for 30s</code></pre>
<p>Key design points an interviewer will probe:</p>
<ul>
<li><strong>Only cache safe, idempotent methods</strong> (GET, sometimes HEAD) — caching a POST/PUT result would serve stale or incorrect data for what should be a fresh mutation.</li>
<li><strong>Cache key must capture everything that affects the response</strong> — query params, and if responses vary per user (auth-scoped data), the user ID must be part of the key, or you risk leaking one user's cached data to another.</li>
<li><strong>Invalidation</strong> is the hard part: a write to the underlying resource (e.g. <code>POST /products</code>) should actively evict or update the relevant cache keys — Nest doesn't do this automatically; you must wire invalidation into the corresponding write-path service/controller.</li>
<li>Nest ships a built-in <code>CacheInterceptor</code> (<code>@nestjs/cache-manager</code>) that implements a simpler version of this same pattern (keying by URL) — worth mentioning as the "don't reinvent it unless you need custom key logic" answer, then explaining why you might still write a custom one (per-user keys, selective invalidation, cache stampede protection).</li>
</ul>
<p><strong>Interview insight:</strong> the fact that an interceptor can <em>skip</em> <code>next.handle()</code> entirely (rather than only wrapping it) is the detail most candidates miss — it's what makes interceptors suitable for caching and short-circuit patterns, not just logging/transformation.</p>`, difficulty: 'medium', tags: ['interceptors', 'caching'] }
    ]},
    { title: 'Pipes', questions: [
      { id: 'nest-18', q: 'How does ValidationPipe work with class-validator and class-transformer DTOs? Explain whitelist, forbidNonWhitelisted, and transform options.', a: `<p>Nest's <code>ValidationPipe</code> bridges two libraries: <strong>class-transformer</strong> converts a plain JSON request body into an instance of your DTO class, and <strong>class-validator</strong> runs decorator-based validation rules against that instance.</p>
<pre><code>export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsInt()
  @Min(13)
  @IsOptional()
  age?: number;
}

@Post()
createUser(@Body() dto: CreateUserDto) {
  // dto is guaranteed to satisfy every decorator constraint by the time this runs
  return this.usersService.create(dto);
}

app.useGlobalPipes(new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true }
}));</code></pre>
<table><tr><th>Option</th><th>Effect</th></tr>
<tr><td><code>whitelist: true</code></td><td>Strips any property from the incoming payload that has <strong>no</strong> validation decorator on the DTO — protects against clients sneaking in unexpected fields (e.g. <code>{ isAdmin: true }</code> on a signup DTO that never declared that property)</td></tr>
<tr><td><code>forbidNonWhitelisted: true</code></td><td>Instead of silently stripping unknown properties, throws a <code>400</code> if any are present — useful when you want to surface client bugs loudly rather than mask them</td></tr>
<tr><td><code>transform: true</code></td><td>Actually converts the plain object into a real instance of the DTO class (running class-transformer), and coerces primitive types (e.g. a route param string <code>"5"</code> becomes the number <code>5</code> if the DTO field is typed <code>number</code>) — without this, <code>dto</code> is validated but remains a plain object, and type coercion for path/query params doesn't happen</td></tr>
<tr><td><code>enableImplicitConversion</code></td><td>Lets class-transformer infer the target primitive type from TypeScript metadata rather than requiring an explicit <code>@Type(() =&gt; Number)</code> decorator on every field</td></tr>
</table>
<p>The <code>whitelist</code> option is a genuine security control, not just a convenience — it's the standard defense against <strong>mass assignment vulnerabilities</strong>, where an attacker includes extra fields in a request body hoping the server naively assigns them (e.g. a "create profile" endpoint that also has an internal <code>role</code> field the API never intended to accept from users).</p>
<p><strong>Interview insight:</strong> a common production incident is forgetting <code>whitelist: true</code> globally and instead relying on "the DTO type will protect us" — TypeScript types are erased at runtime and provide zero protection against extra JSON fields; only <code>class-validator</code>/<code>class-transformer</code> running at request time actually enforces that boundary.</p>`, difficulty: 'medium', tags: ['pipes', 'validation', 'dto'] },
      { id: 'nest-19', q: 'How do you write a custom pipe implementing PipeTransform? Give an example beyond simple validation.', a: `<p>A pipe implements <code>PipeTransform</code> with a single <code>transform(value, metadata)</code> method — it receives the raw argument value and returns the value that should actually be passed to the route handler (or throws to reject the request).</p>
<pre><code>@Injectable()
export class ParseObjectIdPipe implements PipeTransform&lt;string, Types.ObjectId&gt; {
  transform(value: string, metadata: ArgumentMetadata): Types.ObjectId {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(\`\${metadata.data} must be a valid MongoDB ObjectId\`);
    }
    return new Types.ObjectId(value);
  }
}

@Get(':id')
findOne(@Param('id', ParseObjectIdPipe) id: Types.ObjectId) {
  // id is already a real ObjectId instance, not a raw string, and guaranteed valid
  return this.service.findById(id);
}</code></pre>
<p><code>ArgumentMetadata</code> tells the pipe what kind of argument it's transforming (<code>type</code>: 'body' | 'query' | 'param' | 'custom', the DTO/primitive type expected, and <code>data</code>: the specific decorator key, e.g. <code>'id'</code> for <code>@Param('id')</code>) — useful for writing generic, reusable pipes that behave slightly differently depending on context.</p>
<h4>A trim-and-normalize pipe (transformation, not just validation)</h4>
<pre><code>@Injectable()
export class TrimPipe implements PipeTransform {
  transform(value: any) {
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'object' &amp;&amp; value !== null) {
      for (const key of Object.keys(value)) {
        if (typeof value[key] === 'string') value[key] = value[key].trim();
      }
    }
    return value;
  }
}

@Post()
create(@Body(TrimPipe) dto: CreateUserDto) { ... } // whitespace-only email typos no longer break @IsEmail()
</code></pre>
<p>Pipes are applied in order when stacked (<code>@Body(TrimPipe, new ValidationPipe())</code>), so a normalization pipe should run <em>before</em> a validation pipe to avoid rejecting input that would have been valid after trimming.</p>
<p><strong>Interview insight:</strong> pipes are not limited to validation — the framework's design deliberately unifies "check this value" and "transform this value" into one construct because in practice they're almost always paired (parse-then-validate, or validate-then-coerce), and separating them into two different constructs (as some frameworks do) usually just duplicates the same parsing logic twice.</p>`, difficulty: 'medium', tags: ['pipes', 'custom-pipe'] },
      { id: 'nest-20', q: 'What built-in pipes does Nest provide (ParseIntPipe, ParseUUIDPipe, DefaultValuePipe, etc.), and when would you use each?', a: `<table><tr><th>Pipe</th><th>Behavior</th></tr>
<tr><td><code>ParseIntPipe</code></td><td>Converts a string param/query value to an integer; throws <code>400</code> if not a valid integer</td></tr>
<tr><td><code>ParseFloatPipe</code></td><td>Same, for floating-point numbers</td></tr>
<tr><td><code>ParseBoolPipe</code></td><td>Converts <code>"true"</code>/<code>"false"</code> strings to actual booleans; rejects anything else</td></tr>
<tr><td><code>ParseUUIDPipe</code></td><td>Validates the value is a well-formed UUID (optionally a specific version); throws <code>400</code> otherwise</td></tr>
<tr><td><code>ParseArrayPipe</code></td><td>Splits/validates a comma-separated query string into an array, optionally validating each item against a given type</td></tr>
<tr><td><code>ParseEnumPipe</code></td><td>Validates the value is one of a given TypeScript enum's values</td></tr>
<tr><td><code>DefaultValuePipe</code></td><td>Supplies a fallback when the incoming value is <code>undefined</code> — commonly paired with another pipe for optional query params</td></tr>
<tr><td><code>ValidationPipe</code></td><td>The DTO-based class-validator/class-transformer pipe covered separately — the most heavily used pipe in real apps</td></tr>
</table>
<pre><code>@Get()
findAll(
  @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
  @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  @Query('status', new ParseEnumPipe(OrderStatus)) status?: OrderStatus
) {
  return this.ordersService.findAll({ page, limit, status });
}

@Get(':id')
findOne(@Param('id', ParseUUIDPipe) id: string) {
  return this.ordersService.findOne(id); // guaranteed a valid UUID string, or a 400 already happened
}</code></pre>
<p>Notice the chaining pattern: <code>@Query('page', new DefaultValuePipe(1), ParseIntPipe)</code> applies pipes left to right — first supplying a default if the param is missing, then parsing whatever value (default or client-supplied) into an integer. This is the idiomatic way to handle "optional, but typed" query parameters without manual <code>if (!page) page = 1</code> boilerplate scattered across controllers.</p>
<p><strong>Interview insight:</strong> built-in pipes are deliberately narrow and composable rather than one giant configurable pipe — this mirrors Unix-style tool design, and knowing to reach for <code>ParseUUIDPipe</code> on a route param instead of writing a custom regex check (or worse, validating inside the service layer, where a bad ID has already made it past the HTTP boundary) is a quick signal of framework fluency.</p>`, difficulty: 'easy', tags: ['pipes', 'built-in-pipes'] }
    ]},
    { title: 'Exception Filters', questions: [
      { id: 'nest-21', q: 'Explain the built-in HttpException hierarchy in Nest and how it maps to HTTP status codes.', a: `<p>Nest's base <code>HttpException</code> class takes a response body and an HTTP status code, and Nest's default exception handling automatically catches any thrown <code>HttpException</code>, serializing it into a JSON error response with the matching status — no custom filter needed for standard cases.</p>
<pre><code>throw new HttpException('Custom message', HttpStatus.BAD_REQUEST);
// → 400 { "statusCode": 400, "message": "Custom message" }</code></pre>
<p>For the common cases, Nest provides pre-built subclasses so you rarely construct <code>HttpException</code> directly:</p>
<table><tr><th>Class</th><th>Status</th><th>Typical use</th></tr>
<tr><td><code>BadRequestException</code></td><td>400</td><td>Malformed input, failed validation</td></tr>
<tr><td><code>UnauthorizedException</code></td><td>401</td><td>Missing/invalid credentials</td></tr>
<tr><td><code>ForbiddenException</code></td><td>403</td><td>Authenticated but not permitted</td></tr>
<tr><td><code>NotFoundException</code></td><td>404</td><td>Resource doesn't exist</td></tr>
<tr><td><code>ConflictException</code></td><td>409</td><td>Duplicate resource, version conflict</td></tr>
<tr><td><code>UnprocessableEntityException</code></td><td>422</td><td>Semantically invalid despite well-formed syntax</td></tr>
<tr><td><code>InternalServerErrorException</code></td><td>500</td><td>Unexpected server-side failure</td></tr>
<tr><td><code>ServiceUnavailableException</code></td><td>503</td><td>Downstream dependency down, maintenance mode</td></tr>
</table>
<pre><code>@Get(':id')
async findOne(@Param('id') id: string) {
  const user = await this.usersService.findById(id);
  if (!user) throw new NotFoundException(\`User \${id} not found\`);
  return user;
}</code></pre>
<p>Every one of these extends <code>HttpException</code> and simply pre-fills the status code, so the default global exception handling picks them all up identically — the response shape is consistently <code>{ statusCode, message, error }</code>, where <code>error</code> is the standard HTTP reason phrase for that status (e.g. "Not Found").</p>
<p>Any error thrown that is <strong>not</strong> an <code>HttpException</code> (a plain <code>Error</code>, a database driver error, a TypeError from a bug) is caught by Nest's default handler and converted to a generic <code>500 Internal Server Error</code> with a deliberately non-descriptive message — protecting against leaking stack traces or internal details to clients by default.</p>
<p><strong>Interview insight:</strong> throwing the specific subclass (<code>NotFoundException</code>) rather than a bare <code>HttpException(..., 404)</code> is preferred not just for readability but because it's more greppable and self-documenting across a large codebase, and some tooling/linters can enforce "always use typed exceptions" as a rule.</p>`, difficulty: 'easy', tags: ['exception-filters', 'http-exception'] },
      { id: 'nest-22', q: 'How do you write a custom exception filter with @Catch()? Show one that handles a specific database error type.', a: `<p>An exception filter implements <code>ExceptionFilter</code> with a <code>catch(exception, host)</code> method and is associated with specific exception types via the <code>@Catch()</code> decorator — <code>@Catch()</code> with no arguments catches everything, while <code>@Catch(SpecificError)</code> only intercepts that type (and lets others fall through to the next filter or Nest's default).</p>
<pre><code>@Catch(QueryFailedError) // a TypeORM-specific error class
export class QueryFailedFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse&lt;Response&gt;();

    // Postgres unique_violation error code
    if ((exception as any).code === '23505') {
      return response.status(409).json({
        statusCode: 409,
        message: 'A record with this value already exists'
      });
    }

    // fall back to a generic 500 for other query errors, without leaking SQL details
    response.status(500).json({ statusCode: 500, message: 'Database error' });
  }
}</code></pre>
<p><code>ArgumentsHost</code> is the transport-agnostic counterpart to <code>ExecutionContext</code> — <code>switchToHttp()</code> gives you the Express/Fastify request/response; the same filter interface also supports <code>switchToRpc()</code>/<code>switchToWs()</code> if your app also handles microservice or WebSocket transports, letting one filter class handle errors consistently across transports if written generically.</p>
<h4>Applying the filter</h4>
<pre><code>@UseFilters(QueryFailedFilter)      // route or controller level
@Post()
createUser(@Body() dto: CreateUserDto) { ... }

// or globally, with DI support:
providers: [{ provide: APP_FILTER, useClass: QueryFailedFilter }]</code></pre>
<p>Translating low-level infrastructure errors (a raw Postgres error code) into a clean, stable HTTP response at the filter layer keeps that translation logic in exactly one place, rather than every service method needing its own try/catch around a database call to handle the same unique-constraint violation. It also means the controller/service code can stay focused on business logic and simply let the exception propagate.</p>
<p><strong>Interview insight:</strong> a common design question is "where should database-error-to-HTTP-status translation live?" — the correct answer is an exception filter (or a thin wrapping layer just above it), not scattered try/catch blocks in services, because filters are the framework's designated seam for exactly this kind of cross-cutting error-shape translation.</p>`, difficulty: 'medium', tags: ['exception-filters', 'custom-filter'] },
      { id: 'nest-23', q: 'How would you build a catch-all global exception filter, and why is it important for production apps?', a: `<p>A catch-all filter uses bare <code>@Catch()</code> (no arguments) so it intercepts <em>every</em> unhandled exception, including plain JavaScript errors that aren't <code>HttpException</code> instances — this is your last line of defense before an error would otherwise crash the process or return an inconsistent response shape.</p>
<pre><code>@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse&lt;Response&gt;();
    const request = ctx.getRequest&lt;Request&gt;();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const message = isHttpException
      ? exception.getResponse()
      : 'Internal server error';

    if (!isHttpException) {
      // unknown/programmer error — log full detail with stack, never expose it to the client
      this.logger.error(\`Unhandled exception on \${request.method} \${request.url}\`, (exception as Error)?.stack);
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message
    });
  }
}

// registered globally, typically in main.ts
app.useGlobalFilters(new AllExceptionsFilter());</code></pre>
<h4>Why this matters in production</h4>
<ul>
<li><strong>Consistent response shape:</strong> without a catch-all, an uncaught <code>TypeError</code> deep in a service produces Nest's bare default 500 response, which may differ subtly from your <code>HttpException</code>-based error shape — clients/monitoring that parse error responses need one predictable contract.</li>
<li><strong>Guaranteed logging with context:</strong> operational errors (400s, 404s) are usually expected and low-value to alert on; unexpected errors are exactly what you want centrally logged with a stack trace and request context (method, URL, possibly a correlation/request ID) for debugging and alerting — a catch-all filter is the one place that's guaranteed to see every such error.</li>
<li><strong>Never leak internals:</strong> the filter explicitly distinguishes known <code>HttpException</code>s (safe to expose their message) from everything else (generic message only) — this is the same operational-vs-programmer-error distinction that matters in any backend framework, expressed here as one <code>instanceof</code> check.</li>
<li><strong>Order with multiple filters:</strong> more specific filters (e.g. <code>QueryFailedFilter</code>) registered at a narrower scope run first for exceptions they match; the global catch-all is the fallback for everything else, so ordering from specific to general (narrow scope first, global last) is important to get right.</li>
</ul>
<p><strong>Interview insight:</strong> pairing this global filter with <code>process.on('uncaughtException')</code>/<code>process.on('unhandledRejection')</code> handlers at the Node process level covers the (rare) cases where an error occurs entirely outside Nest's request pipeline (e.g. inside a raw timer callback) — the exception filter alone only covers errors thrown within the request lifecycle.</p>`, difficulty: 'medium', tags: ['exception-filters', 'global-filter', 'production'] }
    ]},
    { title: 'Advanced & Ecosystem', questions: [
      { id: 'nest-24', q: 'How do you create a custom parameter decorator in Nest with createParamDecorator? Give a real example.', a: `<p><code>createParamDecorator</code> lets you define your own <code>@Something()</code> decorator for extracting and shaping data from the request, exactly like Nest's built-in <code>@Body()</code>, <code>@Param()</code>, <code>@Query()</code> — useful for eliminating repeated boilerplate that appears in many handlers.</p>
<pre><code>export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) =&gt; {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user; // populated earlier by an auth guard/strategy
    return data ? user?.[data] : user; // supports @CurrentUser('id') to grab one field
  }
);

@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@CurrentUser() user: User) {
  return user;
}

@Get('my-orders')
getMyOrders(@CurrentUser('id') userId: string) {
  return this.ordersService.findByUser(userId);
}</code></pre>
<p>The factory function receives <code>(data, ctx)</code> — <code>data</code> is whatever argument was passed to the decorator when used (<code>@CurrentUser('id')</code> → <code>data === 'id'</code>), and <code>ctx</code> is the same <code>ExecutionContext</code> available to guards/interceptors, giving access to the raw request/response for any transport.</p>
<h4>Combining with existing pipes</h4>
<pre><code>@Get(':id')
findOne(@Param('id', ParseUUIDPipe) id: string) { ... } // pipes still work on custom decorators too:

export const PaginationParams = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) =&gt; {
    const req = ctx.switchToHttp().getRequest();
    return {
      page: Number(req.query.page) || 1,
      limit: Math.min(Number(req.query.limit) || 20, 100) // enforce a max page size
    };
  }
);

@Get()
findAll(@PaginationParams() { page, limit }: { page: number; limit: number }) {
  return this.service.findAll(page, limit);
}</code></pre>
<p>This second example shows the real value: instead of every list endpoint repeating "parse page/limit from query, clamp limit, default page" logic, that's centralized in one decorator used across every paginated controller.</p>
<p><strong>Interview insight:</strong> custom param decorators are a good example of Nest's broader philosophy — surfacing a repeated cross-cutting pattern (pulling the authenticated user off the request) as a first-class, typed, declarative construct rather than a comment saying "remember to do <code>req.user</code> here," which is easy to forget or get subtly wrong per-handler.</p>`, difficulty: 'medium', tags: ['decorators', 'custom-decorator'] },
      { id: 'nest-25', q: 'How do you configure and validate environment variables using @nestjs/config?', a: `<p><code>@nestjs/config</code> wraps <code>dotenv</code> to load <code>.env</code> files and exposes a typed <code>ConfigService</code> for reading values, but its more important job in a serious app is <strong>validating configuration at startup</strong> so a missing or malformed environment variable fails the boot process immediately, rather than surfacing as a mysterious runtime error hours or days later.</p>
<pre><code>import * as Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: \`.env.\${process.env.NODE_ENV}\`,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
        PORT: Joi.number().default(3000),
        DATABASE_URL: Joi.string().uri().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        REDIS_URL: Joi.string().uri().optional()
      }),
      validationOptions: { abortEarly: false } // report ALL invalid vars, not just the first
    })
  ]
})
export class AppModule {}</code></pre>
<p>If validation fails, Nest throws during <code>NestFactory.create()</code> — the app never reaches <code>listen()</code>, and the deploy fails fast with a clear list of missing/invalid variables, instead of e.g. silently connecting to <code>undefined</code> as a database URL and failing mysteriously on the first query.</p>
<h4>Type-safe, namespaced configuration</h4>
<pre><code>// config/database.config.ts
export default registerAs('database', () =&gt; ({
  url: process.env.DATABASE_URL,
  maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS, 10) || 10
}));

// app.module.ts
ConfigModule.forRoot({ load: [databaseConfig] })

// usage, fully typed with ConfigType
@Injectable()
export class DbService {
  constructor(@Inject(databaseConfig.KEY) private dbConfig: ConfigType&lt;typeof databaseConfig&gt;) {}
}</code></pre>
<p><code>registerAs</code> namespaces related config values under a single key (<code>'database'</code>), avoiding a flat, ever-growing bag of unrelated environment variables and giving you a strongly-typed object to inject instead of stringly-typed <code>configService.get('DATABASE_URL')</code> calls scattered everywhere.</p>
<p><strong>Interview insight:</strong> the validation schema is the detail junior engineers most often skip — without it, <code>@nestjs/config</code> is just a convenience wrapper around <code>process.env</code>, and a typo'd environment variable name in a Kubernetes deployment manifest silently produces <code>undefined</code> at runtime instead of a loud, immediate startup failure that points straight at the misconfiguration.</p>`, difficulty: 'easy', tags: ['config', 'env-validation'] },
      { id: 'nest-26', q: 'How does Nest integrate with TypeORM/Prisma, and what does the repository pattern look like in practice?', a: `<p>Nest doesn't ship its own ORM — it provides thin, idiomatic integration modules (<code>@nestjs/typeorm</code>, <code>@nestjs/mongoose</code>) that wire an ORM's connection/repository objects into Nest's DI container, so they can be injected into services exactly like any other provider. Prisma is used slightly differently since it doesn't have a per-entity "repository" concept out of the box, but the same layering principle applies.</p>
<h4>TypeORM — the built-in repository pattern</h4>
<pre><code>@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column() passwordHash: string;
}

@Module({
  imports: [TypeOrmModule.forFeature([User])], // registers the User repository as a provider
  providers: [UsersService],
  exports: [UsersService]
})
export class UsersModule {}

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly usersRepo: Repository&lt;User&gt;) {}

  findByEmail(email: string) {
    return this.usersRepo.findOne({ where: { email } });
  }

  async create(dto: CreateUserDto) {
    const user = this.usersRepo.create(dto);
    return this.usersRepo.save(user);
  }
}</code></pre>
<p><code>TypeOrmModule.forFeature([User])</code> is itself a dynamic module: it registers a provider under the injection token <code>getRepositoryToken(User)</code>, and <code>@InjectRepository(User)</code> is sugar for <code>@Inject(getRepositoryToken(User))</code> — the same custom-provider-token mechanism covered elsewhere in Nest's DI system.</p>
<h4>Prisma — a service-wrapper pattern instead</h4>
<pre><code>@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }
}</code></pre>
<p>Since Prisma's generated client already exposes a fully-typed, model-scoped API (<code>prisma.user.findUnique</code>), Nest's role reduces to lifecycle management (connect on module init, disconnect on shutdown via <code>OnModuleInit</code>/<code>OnModuleDestroy</code> hooks) rather than wrapping each model in its own injectable repository class.</p>
<h4>Why keep a repository/service boundary regardless of ORM</h4>
<p>Even though <code>UsersService</code> above talks to TypeORM/Prisma directly, best practice in larger apps introduces a further <strong>repository interface</strong> the service depends on (rather than the concrete ORM type), so the persistence technology can be swapped or mocked in unit tests without touching business logic — this is the classic hexagonal/ports-and-adapters argument applied to Nest's DI: define an abstract token, provide a concrete <code>useClass</code> binding, and the service never imports TypeORM/Prisma types directly.</p>
<p><strong>Interview insight:</strong> a strong answer distinguishes "Nest gives you DI-friendly access to the ORM" from "Nest enforces a repository pattern" — it does the former; the latter (a true persistence-agnostic repository abstraction) is an architectural choice you layer on top yourself using custom providers.</p>`, difficulty: 'hard', tags: ['typeorm', 'prisma', 'repository-pattern'] },
      { id: 'nest-27', q: 'Give an overview of Nest microservices: available transports, and the difference between @MessagePattern and @EventPattern.', a: `<p>Nest's microservices package (<code>@nestjs/microservices</code>) lets the same Nest application (controllers, providers, DI, pipes/guards/filters) run over a non-HTTP transport, or expose additional message-based endpoints alongside a regular HTTP API — the request-handling constructs stay conceptually the same, only the transport underneath changes.</p>
<h4>Available transports</h4>
<table><tr><th>Transport</th><th>Typical use</th></tr>
<tr><td><strong>TCP</strong></td><td>Default, simplest — direct service-to-service calls, good for internal traffic within a trusted network</td></tr>
<tr><td><strong>Redis</strong></td><td>Pub/sub-style messaging via a Redis instance as the broker</td></tr>
<tr><td><strong>NATS</strong></td><td>Lightweight, high-throughput pub/sub messaging system</td></tr>
<tr><td><strong>Kafka</strong></td><td>Durable, partitioned event streaming — the standard choice for high-volume event pipelines and replayable logs</td></tr>
<tr><td><strong>RabbitMQ</strong></td><td>Mature message broker with rich routing (exchanges, queues, dead-letter queues)</td></tr>
<tr><td><strong>gRPC</strong></td><td>Strongly-typed, high-performance RPC via Protocol Buffers — good for internal service contracts needing strict schemas</td></tr>
</table>
<h4>Request-response: @MessagePattern</h4>
<pre><code>@Controller()
export class MathController {
  @MessagePattern({ cmd: 'sum' })
  sum(data: number[]): number {
    return data.reduce((a, b) =&gt; a + b, 0); // caller receives this return value back
  }
}

// caller side, using ClientProxy
const result = await firstValueFrom(this.client.send({ cmd: 'sum' }, [1, 2, 3])); // waits for a reply</code></pre>
<h4>Fire-and-forget: @EventPattern</h4>
<pre><code>@Controller()
export class OrdersController {
  @EventPattern('order_created')
  handleOrderCreated(data: { orderId: string }) {
    // no return value is sent back — the emitter doesn't wait or care about a response
    this.notificationsService.sendConfirmation(data.orderId);
  }
}

// caller side — emit(), not send()
this.client.emit('order_created', { orderId: order.id }); // doesn't await a reply</code></pre>
<table><tr><th></th><th>@MessagePattern</th><th>@EventPattern</th></tr>
<tr><td>Semantics</td><td>Request/response (RPC-like)</td><td>Publish/subscribe (fire-and-forget)</td></tr>
<tr><td>Caller method</td><td><code>client.send()</code> — returns an Observable of the reply</td><td><code>client.emit()</code> — returns immediately, no reply expected</td></tr>
<tr><td>Coupling</td><td>Caller depends on getting a specific answer back</td><td>Caller doesn't know or care who (if anyone) is listening</td></tr>
<tr><td>Typical use</td><td>"Compute this and give me the result" — a synchronous-feeling operation</td><td>"This happened" — notify any interested subscribers, decoupled</td></tr>
</table>
<p><strong>Interview insight:</strong> the choice between message and event patterns is really the classic RPC-vs-event-driven-architecture tradeoff, just expressed as two decorators — overusing <code>@MessagePattern</code> (request/response) between services reintroduces the tight coupling and cascading-failure risk of synchronous call chains that event-driven architectures are meant to avoid; reach for <code>@EventPattern</code> whenever the caller genuinely doesn't need to wait for or depend on the result.</p>`, difficulty: 'hard', tags: ['microservices', 'message-pattern', 'event-pattern'] },
      { id: 'nest-28', q: 'How do WebSocket gateways work in Nest?', a: `<p>A <strong>gateway</strong> is Nest's abstraction for WebSocket handling — a class decorated with <code>@WebSocketGateway()</code> that participates in the same DI system as controllers/providers, but handles socket connections and events instead of HTTP requests. By default it uses <strong>Socket.IO</strong> under the hood (a raw <code>ws</code> adapter is also available for lower overhead without Socket.IO's extra protocol features like automatic reconnection and room support).</p>
<pre><code>@WebSocketGateway({ cors: { origin: '*' }, namespace: 'chat' })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server; // the underlying Socket.IO server instance

  private readonly logger = new Logger(ChatGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(\`Client connected: \${client.id}\`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(\`Client disconnected: \${client.id}\`);
  }

  @SubscribeMessage('sendMessage')
  handleMessage(@MessageBody() body: { room: string; text: string }, @ConnectedSocket() client: Socket) {
    // broadcast to everyone in the room except the sender
    client.to(body.room).emit('newMessage', { text: body.text, from: client.id });
  }

  @SubscribeMessage('joinRoom')
  handleJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    this.server.to(room).emit('userJoined', { socketId: client.id });
  }
}</code></pre>
<h4>Key building blocks</h4>
<ul>
<li><code>@SubscribeMessage(eventName)</code> — analogous to <code>@Get()</code>/<code>@Post()</code> for HTTP: maps an incoming socket event name to a handler method.</li>
<li><code>@MessageBody()</code> / <code>@ConnectedSocket()</code> — parameter decorators extracting the event payload and the socket instance, mirroring <code>@Body()</code>/<code>@Req()</code> for HTTP controllers.</li>
<li><code>OnGatewayConnection</code> / <code>OnGatewayDisconnect</code> lifecycle interfaces — hooks for connection/disconnection bookkeeping (e.g. tracking online users, cleaning up subscriptions).</li>
<li>Guards, interceptors, and pipes all still work on gateway handlers via the same <code>ExecutionContext</code> abstraction (using <code>context.switchToWs()</code> instead of <code>switchToHttp()</code>), so an auth guard validating a JWT passed during the socket handshake can protect gateway methods exactly like it protects REST routes.</li>
</ul>
<p><strong>Scaling consideration:</strong> Socket.IO connections are stateful and pinned to whichever server instance accepted them — horizontally scaling a gateway requires a shared adapter (the official Redis adapter for Socket.IO) so that <code>server.emit()</code>/room broadcasts reach clients connected to <em>other</em> instances, not just the local process's in-memory client list.</p>
<p><strong>Interview insight:</strong> a common oversight is applying HTTP-style rate limiting/guards only to the initial connection handshake and forgetting that individual <code>@SubscribeMessage</code> handlers are effectively separate "endpoints" each needing their own authorization checks — a compromised or malicious client can send arbitrary events on an already-authenticated socket.</p>`, difficulty: 'medium', tags: ['websockets', 'gateways'] },
      { id: 'nest-29', q: 'How do you implement task scheduling in Nest (cron jobs, intervals)?', a: `<p><code>@nestjs/schedule</code> wraps the <code>cron</code> npm package to let you declare scheduled jobs as decorated methods on any provider, fully integrated with DI (a scheduled method can inject and use any other service, unlike a bare standalone cron script).</p>
<pre><code>@Injectable()
export class ReportsService {
  constructor(private readonly reportsRepo: ReportsRepository, private readonly mailer: MailerService) {}

  @Cron('0 0 * * *') // every day at midnight, standard cron syntax
  async generateDailyReport() {
    const report = await this.reportsRepo.generateForYesterday();
    await this.mailer.send('ops@company.com', report);
  }

  @Cron(CronExpression.EVERY_HOUR) // named constants for common schedules
  async cleanupExpiredSessions() {
    await this.reportsRepo.deleteExpiredSessions();
  }

  @Interval(30000) // every 30 seconds, regardless of wall-clock alignment
  checkHealthOfExternalService() { ... }

  @Timeout(5000) // once, 5 seconds after application startup
  warmUpCache() { ... }
}

// registration — just import the module once
@Module({ imports: [ScheduleModule.forRoot()] })
export class AppModule {}</code></pre>
<h4>Dynamic (runtime-configured) jobs</h4>
<pre><code>@Injectable()
export class DynamicSchedulerService {
  constructor(private readonly schedulerRegistry: SchedulerRegistry) {}

  addCronJob(name: string, cronExpression: string, callback: () =&gt; void) {
    const job = new CronJob(cronExpression, callback);
    this.schedulerRegistry.addCronJob(name, job);
    job.start();
  }

  removeCronJob(name: string) {
    this.schedulerRegistry.deleteCronJob(name);
  }
}</code></pre>
<p><code>SchedulerRegistry</code> lets you register/remove cron jobs, intervals, and timeouts programmatically at runtime — useful when schedules are user-configurable (e.g. a SaaS product letting each customer set their own report time) rather than fixed at deploy time.</p>
<h4>Critical production caveat: multi-instance deployments</h4>
<p><code>@nestjs/schedule</code> runs entirely in-process — if you deploy multiple replicas of the same service (the normal setup for horizontal scaling/high availability), <strong>every replica independently fires the same cron job</strong> at the scheduled time, potentially sending the daily report N times or racing to process the same cleanup task. The standard fixes are: (1) use a distributed lock (Redis-based, e.g. via <code>redlock</code>) around the job body so only one instance's execution actually proceeds, (2) delegate scheduling entirely to an external, singleton scheduler (a Kubernetes CronJob, or a dedicated queue-based worker) rather than in-process <code>@Cron</code>, or (3) designate exactly one replica (e.g. via a leader-election mechanism or a dedicated "scheduler" deployment with a single replica) to run scheduled tasks.</p>
<p><strong>Interview insight:</strong> this in-process duplication problem is directly analogous to the earlier in-memory rate-limiter scaling issue — both are examples of state (a counter, a schedule) implicitly assumed to be singleton-per-app that silently breaks once you have more than one process, a recurring theme worth recognizing across different parts of a system.</p>`, difficulty: 'easy', tags: ['scheduling', 'cron'] },
      { id: 'nest-30', q: 'How do you test a Nest application — unit tests with Test.createTestingModule/overrideProvider, and e2e tests with supertest?', a: `<p>Nest's testing utilities build a real (but scoped-down) instance of its DI container in tests, so you get the same dependency-resolution behavior as production while substituting real dependencies (databases, external APIs) with mocks or stubs.</p>
<h4>Unit test — isolating a service with overrideProvider</h4>
<pre><code>describe('UsersService', () =&gt; {
  let service: UsersService;
  let repo: jest.Mocked&lt;Repository&lt;User&gt;&gt;;

  beforeEach(async () =&gt; {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: { findOne: jest.fn(), save: jest.fn(), create: jest.fn() }
        }
      ]
    })
    // alternative to declaring the mock provider directly:
    // .overrideProvider(getRepositoryToken(User)).useValue({ ... })
    .compile();

    service = module.get(UsersService);
    repo = module.get(getRepositoryToken(User));
  });

  it('throws NotFoundException when user does not exist', async () =&gt; {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findById('1')).rejects.toThrow(NotFoundException);
  });
});</code></pre>
<p><code>Test.createTestingModule</code> accepts the same shape as <code>@Module()</code> — you declare exactly the providers under test and mock everything else, either by directly providing a fake implementation for a token, or by building the module from a real feature module and calling <code>.overrideProvider(RealDependency).useValue(mock).compile()</code> to substitute one specific dependency without redeclaring the whole provider list.</p>
<h4>E2E test — full HTTP pipeline with supertest</h4>
<pre><code>describe('UsersController (e2e)', () =&gt; {
  let app: INestApplication;

  beforeAll(async () =&gt; {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule] // the real module graph, wired exactly like production
    })
      .overrideProvider(MailerService) // swap only the one thing we don't want to actually run
      .useValue({ send: jest.fn() })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe()); // must mirror main.ts's global setup
    await app.init();
  });

  afterAll(() =&gt; app.close());

  it('POST /users creates a user and returns 201', () =&gt; {
    return request(app.getHttpServer())
      .post('/users')
      .send({ email: 'a@b.com', password: 'longenough123' })
      .expect(201)
      .expect((res) =&gt; {
        expect(res.body.email).toBe('a@b.com');
        expect(res.body.password).toBeUndefined();
      });
  });

  it('POST /users rejects an invalid email with 400', () =&gt; {
    return request(app.getHttpServer()).post('/users').send({ email: 'nope' }).expect(400);
  });
});</code></pre>
<p>The e2e test boots the <em>entire</em> real module graph (guards, pipes, interceptors, filters all actually run), exercising the full request pipeline exactly as production would — this is what distinguishes it from a unit test, which deliberately isolates one class and stubs everything around it. <code>app.getHttpServer()</code> exposes the underlying Express/Fastify instance that supertest needs to issue real HTTP requests against.</p>
<p><strong>Interview insight:</strong> a mature test suite explicitly separates these two layers — fast, numerous unit tests (mocking repositories/external services) verifying business logic in isolation, plus a smaller set of e2e tests verifying that the wiring (guards, pipes, DTO validation, route paths) actually holds together end-to-end; relying on only one or the other misses either logic bugs or integration/wiring bugs.</p>`, difficulty: 'hard', tags: ['testing', 'unit-test', 'e2e', 'supertest'] }
    ]}
  ]
});
