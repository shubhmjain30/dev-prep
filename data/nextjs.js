window.QB = window.QB || [];
window.QB.push({
  id: 'nextjs', title: 'Next.js', icon: '▲', order: 6,
  sections: [
    { title: 'Rendering Strategies', questions: [
      { id: 'next-1', q: 'Compare CSR, SSR, SSG, and ISR. When would you pick each?', a: `<p>These four strategies differ in <em>when</em> HTML is generated and <em>how fresh</em> the data is. Next.js is unique in letting you mix all four per-route in the same app.</p>
<table><tr><th>Strategy</th><th>HTML generated</th><th>TTFB</th><th>SEO</th><th>Data freshness</th><th>Infra cost</th></tr>
<tr><td><strong>CSR</strong> (Client-Side Rendering)</td><td>In the browser, after JS loads</td><td>Fast (static shell) but blank until hydration + fetch</td><td>Poor — crawlers see empty div unless they execute JS</td><td>Always fresh (fetched on load)</td><td>Cheapest — static file hosting/CDN only</td></tr>
<tr><td><strong>SSR</strong> (Server-Side Rendering)</td><td>Per request, on the server</td><td>Slower — server does work before responding</td><td>Excellent — full HTML in response</td><td>Always fresh (recomputed every request)</td><td>Highest — a server/function runs on every request</td></tr>
<tr><td><strong>SSG</strong> (Static Site Generation)</td><td>At build time</td><td>Fastest — pure CDN static file</td><td>Excellent</td><td>Stale until next build/deploy</td><td>Cheapest to serve (CDN), but rebuild needed for updates</td></tr>
<tr><td><strong>ISR</strong> (Incremental Static Regeneration)</td><td>At build time, then regenerated in the background</td><td>Fast — serves cached static HTML</td><td>Excellent</td><td>Eventually fresh — controlled by a revalidate window or on-demand trigger</td><td>Low — regeneration only happens occasionally, not per request</td></tr>
</table>
<p><strong>Decision heuristic:</strong></p>
<ul>
<li>Marketing pages, docs, blogs → <strong>SSG</strong> (content rarely changes, maximize speed/SEO).</li>
<li>E-commerce product pages, news → <strong>ISR</strong> (thousands of pages, data changes hourly-ish, can't rebuild constantly).</li>
<li>Dashboards, personalized/authenticated content, request-specific data (cookies, geo) → <strong>SSR</strong>.</li>
<li>Highly interactive, behind-auth apps where SEO doesn't matter (internal tools, SPA-like admin panels) → <strong>CSR</strong>, often via client components fetching with SWR/React Query.</li>
</ul>
<p>In the App Router these aren't separate APIs you opt into explicitly — SSG/SSR/ISR fall out of how a route is built (see the "static vs dynamic rendering" question), and CSR happens whenever data fetching is pushed into a client component with <code>useEffect</code> or a client fetch library.</p>`, difficulty: 'easy', tags: ['ssr', 'ssg', 'isr', 'csr', 'fundamentals'] },
      { id: 'next-2', q: 'Walk through what happens end-to-end when a Next.js App Router page is server-rendered on a request.', a: `<p>For a dynamic route (say a user profile page reading <code>cookies()</code>):</p>
<ol>
<li><strong>Request hits the server</strong> (Node.js server, or a serverless/edge function depending on deployment).</li>
<li><strong>Next matches the route</strong> to the file-system route tree and identifies the chain of layouts + the page component that must render, plus any parallel/intercepted segments.</li>
<li><strong>React renders Server Components to a special RSC payload</strong> (not plain HTML yet) — a serialized description of the component tree, including which parts are Client Component "holes" to be hydrated later. During this render, <code>fetch()</code> calls happen on the server; request memoization dedupes identical fetches within the same render pass.</li>
<li><strong>React streams that payload into an HTML representation</strong> using <code>renderToReadableStream</code> (or Node's pipeable stream API) — this is why streaming is fundamental in App Router, not bolted on.</li>
<li><strong>The server sends HTML to the client incrementally.</strong> Suspense boundaries let Next flush the shell first, then stream in slower chunks as they resolve, using out-of-order streaming (inlined &lt;script&gt; tags patch content into place client-side without full document swap).</li>
<li><strong>The browser paints HTML immediately</strong> — this gives fast First Contentful Paint even before JS loads.</li>
<li><strong>Client JS bundle loads</strong> and React "hydrates": it attaches event listeners to the existing DOM using the RSC payload embedded in the page, reconciling Client Components rather than re-rendering everything from scratch.</li>
<li><strong>Page becomes interactive</strong> (Time to Interactive) once hydration completes.</li>
</ol>
<p>Key distinction from Pages Router SSR: the old model rendered a complete HTML string synchronously via <code>getServerSideProps</code> then sent it in one piece. The App Router model is streaming-first end to end — the server doesn't wait for the slowest data before sending anything, and Suspense boundaries in your JSX directly control the flush points.</p>`, difficulty: 'medium', tags: ['ssr', 'streaming', 'architecture'] },
      { id: 'next-3', q: 'In the App Router, what makes a route "static" vs "dynamic"? List everything that forces dynamic rendering.', a: `<p>By default, Next.js tries to render a route <strong>statically</strong> at build time — it evaluates the route once and caches the resulting HTML/RSC payload, serving that cached output to every visitor (like SSG). A route becomes <strong>dynamic</strong> (rendered fresh per request, like SSR) the moment it depends on request-time information Next cannot know ahead of time.</p>
<p><strong>Things that opt a route into dynamic rendering:</strong></p>
<ul>
<li>Reading <code>cookies()</code> or <code>headers()</code> from <code>next/headers</code> — these only exist per-request.</li>
<li>Reading <code>searchParams</code> in a Server Component (query strings aren't known at build time).</li>
<li>Using <code>fetch(url, { cache: 'no-store' })</code>, or setting <code>export const dynamic = 'force-dynamic'</code> / <code>export const fetchCache = 'force-no-store'</code>.</li>
<li>Using <code>export const revalidate = 0</code>.</li>
<li>Calling <code>connection()</code> (Next 15) or accessing <code>draftMode()</code> when enabled.</li>
<li>Using dynamic functions like <code>unstable_noStore()</code>.</li>
<li>Any Server Component reading from a Client Component context that requires runtime data (indirectly, via passed props).</li>
</ul>
<p>Conversely, you can force a route to stay static despite dynamic-looking code with <code>export const dynamic = 'force-static'</code> (cookies/headers then just return empty values instead of triggering dynamic rendering).</p>
<p><strong>How Next decides in practice:</strong> during the build, Next attempts to statically render every route. If it detects one of the above during that attempt, it bails out and marks the route dynamic (you'll see "ƒ (Dynamic)" vs "○ (Static)" in the build output). This is why a single <code>cookies()</code> call deep in a shared layout can silently make an entire subtree dynamic — a common production surprise. The fix is usually to isolate the dynamic part behind a Suspense boundary so only that slice opts out of the static shell, enabling Partial Prerendering.</p>`, difficulty: 'medium', tags: ['app-router', 'static', 'dynamic-rendering'] },
      { id: 'next-4', q: 'Explain ISR in depth: the revalidate window, on-demand revalidation, and stale-while-revalidate behavior.', a: `<p>ISR lets statically generated pages update <em>after</em> deployment without a full rebuild. There are two triggers: time-based and on-demand.</p>
<h4>Time-based (revalidate window)</h4>
<pre><code>export const revalidate = 60; // seconds

export default async function Page() {
  const data = await fetch('https://api.example.com/posts');
  return &lt;PostList data={data} /&gt;;
}</code></pre>
<p>Behavior is <strong>stale-while-revalidate</strong>: the first request after the 60s window elapses still gets the <em>old cached page instantly</em> (no one waits on a rebuild) — but that request triggers a background regeneration. Once regeneration finishes, the cache is atomically swapped, and every subsequent request gets the new version. If regeneration fails, the stale page keeps serving and Next retries later. This means real freshness is "up to revalidate seconds stale," never worse, and users never see a loading spinner or a failed page due to a broken data source (fail-safe).</p>
<h4>On-demand revalidation</h4>
<p>Time-based revalidation is coarse — for events like "an editor just published a post," you want immediate invalidation:</p>
<pre><code>// in a Server Action or Route Handler after a mutation
import { revalidatePath, revalidateTag } from 'next/cache';

await savePost(data);
revalidatePath('/blog/my-post');   // bust one path
revalidateTag('posts');            // bust every fetch tagged 'posts'</code></pre>
<p><code>revalidatePath</code> invalidates the Full Route Cache entry for that exact path (and Data Cache entries used to build it). <code>revalidateTag</code> is more powerful — tag any <code>fetch</code> with <code>{ next: { tags: ['posts'] } }</code>, and one call invalidates every page that used that data, regardless of how many routes consumed it. This is how large sites (e.g. thousands of product pages) do CMS-driven instant updates while still being statically served 99.9% of the time.</p>
<p><strong>Interview insight:</strong> a common wrong answer is "ISR polls the CMS every N seconds" — it doesn't. It's purely request-triggered: no traffic, no regeneration, no wasted compute. This lazy, traffic-driven regeneration is the core efficiency win over plain SSR.</p>`, difficulty: 'hard', tags: ['isr', 'revalidation', 'caching'] },
      { id: 'next-5', q: 'What is streaming SSR and how do Suspense boundaries control it in Next.js?', a: `<p>Streaming SSR sends HTML to the browser in multiple chunks as they become ready, instead of waiting for the entire page's data to resolve before sending anything. Next.js (via React's streaming renderer) flushes a fast "shell" immediately and fills in slow parts as they finish.</p>
<pre><code>export default function Page() {
  return (
    &lt;div&gt;
      &lt;Header /&gt;
      &lt;Suspense fallback={&lt;Skeleton /&gt;}&gt;
        &lt;SlowRecommendations /&gt; {/* async Server Component, awaits a slow API */}
      &lt;/Suspense&gt;
      &lt;Footer /&gt;
    &lt;/div&gt;
  );
}</code></pre>
<p>Here <code>Header</code> and <code>Footer</code> (and the <code>Skeleton</code> fallback) are sent in the initial HTML flush immediately. When <code>SlowRecommendations</code>' data resolves, React streams a small inline <code>&lt;script&gt;</code> chunk containing the real markup plus JS that swaps it into the DOM in place of the fallback — no client-side re-fetch, no full page reload, and it works even before hydration/JS has loaded (progressive enhancement of content, not just interactivity).</p>
<p><strong>Why this matters:</strong></p>
<ul>
<li><strong>TTFB stays low</strong> even if one part of the page depends on a slow, unrelated data source — the slow part no longer blocks everything else.</li>
<li><strong>Perceived performance improves</strong>: users see a shell + skeletons quickly rather than a blank white screen.</li>
<li><strong>loading.js</strong> in the App Router is sugar for wrapping an entire route segment in a Suspense boundary automatically at the layout/page boundary.</li>
</ul>
<p>Requirement: the route must not be forced into <code>await</code>-everything-first behavior — each independent slow data dependency should get its own Suspense boundary so they stream in parallel rather than waterfall. A common mistake is awaiting all data at the top of a Server Component before returning JSX, which defeats streaming entirely by serializing what could have streamed concurrently.</p>`, difficulty: 'medium', tags: ['streaming', 'suspense', 'ssr'] },
      { id: 'next-6', q: 'What is Partial Prerendering (PPR)? What problem does it solve?', a: `<p>Before PPR, a route was <em>entirely</em> static or <em>entirely</em> dynamic — one dynamic API call (e.g. reading <code>cookies()</code> for a personalized banner) forced the whole page to skip static generation and pay full per-request SSR latency, even if 95% of the page was identical for every visitor.</p>
<p><strong>PPR renders a single route as a hybrid</strong>: a static shell (pre-rendered at build time, served instantly from cache like SSG) with dynamic "holes" — Suspense-wrapped segments — that are rendered per-request and streamed into the shell.</p>
<pre><code>export const experimental_ppr = true;

export default function ProductPage() {
  return (
    &lt;div&gt;
      &lt;ProductInfo /&gt;        {/* static: prerendered at build */}
      &lt;Suspense fallback={&lt;CartSkeleton /&gt;}&gt;
        &lt;Cart /&gt;              {/* dynamic: reads cookies(), rendered per-request */}
      &lt;/Suspense&gt;
    &lt;/div&gt;
  );
}</code></pre>
<p>On request: Next serves the static shell (including the Cart fallback) immediately from the edge/CDN — near-zero TTFB — then streams in the real <code>&lt;Cart /&gt;</code> once it's computed on the server, in the same single HTTP response (no client-side round trip needed).</p>
<p><strong>Why it matters:</strong> it removes the binary all-static-or-all-dynamic tradeoff that plagued highly personalized-but-mostly-static pages (e-commerce PDPs with a static description + dynamic price/cart, dashboards with a static shell + dynamic widgets). You get SSG-grade TTFB for the majority of the page and SSR-grade freshness only where actually needed.</p>
<p><strong>Interview insight:</strong> PPR is a build/runtime technique, not a new mental model — you still write the same Suspense-based streaming code as in question next-5. What changes is that the static parts are now prerendered once and cached at the edge instead of recomputed per request, which is the piece that used to be all-or-nothing. As of Next 14/15 this is still experimental/incremental-adoption (<code>experimental_ppr</code>), gating it per-route.</p>`, difficulty: 'hard', tags: ['ppr', 'streaming', 'rendering'] },
      { id: 'next-7', q: 'What is hydration, and why can it fail? What is "hydration mismatch"?', a: `<p>Hydration is the process where React takes server-rendered static HTML already in the DOM and "attaches" itself to it — rebuilding its internal virtual tree and wiring up event handlers — without re-creating DOM nodes from scratch, assuming the client render produces the exact same output as the server render.</p>
<p>A <strong>hydration mismatch</strong> happens when the HTML React expects to see (from re-rendering the same components client-side) differs from what the server actually sent. React detects the mismatch, logs a warning/error, and in most cases discards the server HTML for that subtree and re-renders it client-side to "fix" it — losing the fast-paint benefit and sometimes causing a visible flash.</p>
<p><strong>Common causes (Next.js specific):</strong></p>
<ul>
<li>Using <code>Date.now()</code>, <code>Math.random()</code>, or locale-dependent formatting directly in render — server and client compute different values.</li>
<li>Reading browser-only globals (<code>window</code>, <code>localStorage</code>) during initial render in code that isn't properly guarded, producing different markup than the server (which has no <code>window</code>).</li>
<li>Browser extensions injecting DOM attributes before React hydrates (classic false-positive — not your bug).</li>
<li>Invalid HTML nesting (e.g. <code>&lt;p&gt;</code> inside <code>&lt;p&gt;</code>) causing the browser to silently restructure the DOM differently than React's virtual tree expects.</li>
<li>Conditionally rendering based on <code>typeof window !== 'undefined'</code> without deferring to an effect.</li>
</ul>
<p><strong>Fixes:</strong> move browser-only reads into <code>useEffect</code> and render a consistent placeholder first; use <code>suppressHydrationWarning</code> only for genuinely unavoidable, intentionally-different content (like a timestamp); ensure any randomness/date logic is deterministic between server and client (e.g. pass server-computed values as props); fix invalid HTML nesting.</p>`, difficulty: 'medium', tags: ['hydration', 'ssr', 'debugging'] },
      { id: 'next-8', q: 'How does the App Router differ fundamentally from the Pages Router in its rendering model?', a: `<p>This is more than a routing convention change — it's a different rendering architecture.</p>
<table><tr><th>Aspect</th><th>Pages Router</th><th>App Router</th></tr>
<tr><td>Default component model</td><td>All components are Client Components (shipped as JS, hydrated)</td><td>All components are Server Components by default; opt into client with <code>'use client'</code></td></tr>
<tr><td>Data fetching</td><td>Special exported functions per page: <code>getServerSideProps</code>, <code>getStaticProps</code>, <code>getStaticPaths</code></td><td><code>fetch()</code> directly inside async Server Components, colocated with the component that needs it</td></tr>
<tr><td>Rendering unit</td><td>Whole page rendered/sent as one blocking unit</td><td>Streaming by default, per-Suspense-boundary granularity</td></tr>
<tr><td>Layouts</td><td>Manual — wrap pages yourself, re-renders fully on navigation unless hand-optimized with <code>_app</code></td><td>Nested layouts persist across navigations, don't re-render/remount</td></tr>
<tr><td>Loading/error UI</td><td>Manual state management</td><td>File conventions: <code>loading.js</code>, <code>error.js</code> automatically wrap segments</td></tr>
<tr><td>Static optimization</td><td>Page-level (whole page static or whole page SSR)</td><td>Sub-tree level (Partial Prerendering can mix static + dynamic in one route)</td></tr>
</table>
<p><strong>Practical implication:</strong> in Pages Router, every KB of a page's component tree ships to the client as JS by default. In App Router, only Client Components (and their subtrees) ship JS — Server Components never reach the client bundle at all, which is why App Router apps can have dramatically smaller client bundles for content-heavy pages. Migration is incremental — both routers can coexist in the same project (<code>pages/</code> and <code>app/</code> directories), which is how most real migrations are done.</p>`, difficulty: 'medium', tags: ['app-router', 'pages-router', 'architecture'] }
    ]},
    { title: 'React Server Components', questions: [
      { id: 'next-9', q: 'What can Server Components do that Client Components cannot, and vice versa?', a: `<p>Server Components (RSC) and Client Components are two different execution environments compiled into one tree — mixing them correctly is the core App Router skill.</p>
<table><tr><th>Capability</th><th>Server Component</th><th>Client Component</th></tr>
<tr><td>Run on</td><td>Server only, never shipped to browser</td><td>Server (for initial SSR HTML) then hydrated and re-run in browser</td></tr>
<tr><td>Direct DB/filesystem access</td><td>Yes — can <code>import</code> an ORM, read files, use server-only secrets</td><td>No — would leak credentials/bundle huge libraries to the client</td></tr>
<tr><td>async/await component function</td><td>Yes, natively</td><td>No (must use hooks like <code>use()</code> or <code>useEffect</code> for async)</td></tr>
<tr><td>useState / useEffect / useReducer</td><td>No — no client lifecycle exists</td><td>Yes</td></tr>
<tr><td>Event handlers (onClick, onChange)</td><td>No — nothing to attach them to at render time</td><td>Yes</td></tr>
<tr><td>Browser APIs (window, localStorage, geolocation)</td><td>No</td><td>Yes</td></tr>
<tr><td>Context (useContext, Provider consumption)</td><td>No</td><td>Yes</td></tr>
<tr><td>Bundle size impact</td><td>Zero — code never ships to client</td><td>Ships full component + deps to client JS bundle</td></tr>
<tr><td>Fetching data close to where it's used</td><td>Yes, trivially with fetch/await (fetch caching is opt-in as of Next 15)</td><td>Needs a client-fetching library (SWR, React Query) or props from parent</td></tr>
</table>
<p><strong>Rule of thumb:</strong> default to Server Components for anything that doesn't need interactivity or browser APIs — most of the "read and display data" surface of an app. Push <code>'use client'</code> down to the smallest leaf that actually needs state/effects/handlers (a button, a form, a dropdown) rather than marking whole pages client, so the majority of the tree stays server-only and out of the JS bundle.</p>`, difficulty: 'easy', tags: ['rsc', 'server-components', 'client-components'] },
      { id: 'next-10', q: 'What does the "use client" directive actually do? Common misconception: does it mean only that file runs on the client?', a: `<p>The common misconception is that <code>'use client'</code> marks a single file as client-only. What it actually does is mark a <strong>module boundary</strong>: everything <em>imported into</em> that file (its component tree, as JSX children) still executes according to its own rules, but everything the client-marked module <em>itself defines and exports</em> — plus every module <em>it imports directly</em> that doesn't have its own separate server context — becomes part of the client bundle and can run in the browser.</p>
<pre><code>// Layout.tsx (Server Component, no directive)
import ClientNav from './ClientNav';
import ServerContent from './ServerContent';

export default function Layout() {
  return (
    &lt;div&gt;
      &lt;ClientNav&gt;
        {/* passed as children — ServerContent stays a Server Component
            even though it's rendered "inside" a Client Component */}
        &lt;ServerContent /&gt;
      &lt;/ClientNav&gt;
    &lt;/div&gt;
  );
}

// ClientNav.tsx
'use client';
export default function ClientNav({ children }) {
  const [open, setOpen] = useState(false);
  return &lt;nav&gt;{children}&lt;/nav&gt;;
}</code></pre>
<p>Here <code>ServerContent</code> is passed as <code>children</code> — a prop — from a Server Component parent, so it's rendered on the server and its resulting output (already-rendered RSC payload, not source code) is what's handed to <code>ClientNav</code> as an opaque React element. <code>ClientNav</code> never actually re-renders <code>ServerContent</code>'s logic; it just slots the already-produced element into place.</p>
<p><strong>What actually crosses the boundary:</strong> once you cross into a file with <code>'use client'</code>, every component <em>directly defined in that file's module graph</em> (not passed in as children/props) becomes a client component, and all imports it pulls in are bundled for the browser too. This is why putting <code>'use client'</code> at the top of a large shared file can accidentally pull a lot of code into the client bundle — the directive marks the start of the client module graph, not "this component only."</p>`, difficulty: 'hard', tags: ['use-client', 'rsc', 'boundaries'] },
      { id: 'next-11', q: 'What is the RSC payload, and what actually crosses the network in an App Router response?', a: `<p>When a Server Component tree renders, React doesn't produce plain HTML as its primary artifact — it produces the <strong>RSC payload</strong>, a compact serialized representation of the rendered tree (a special streaming format, not JSON, but conceptually similar to a serialized React element tree). On the initial page load, Next converts this into HTML for fast paint, but the RSC payload itself is <em>also</em> embedded in the page (in inline <code>&lt;script&gt;</code> tags) so the client has enough information to hydrate and to handle subsequent client-side navigations without a full page reload.</p>
<p><strong>What's inside the payload:</strong></p>
<ul>
<li>Rendered output of Server Components — already resolved to primitive values/JSX, not their source code or the data-fetching logic that produced them.</li>
<li>References ("holes") for each Client Component: essentially "mount ClientButton from chunk X with these serialized props," not the Client Component's own rendered output (the client renders that itself).</li>
<li>Serialized props being passed from Server to Client Components — these must be serializable (see next-12).</li>
</ul>
<p><strong>What does NOT cross the network:</strong> Server Component source code, any server-only imports (DB clients, API keys used inside them), or data-fetching logic — only the <em>result</em> of executing them. This is a real security/perf boundary: a Server Component can safely import a secret-holding module because that module's code and the secret never serialize into the payload.</p>
<p><strong>On subsequent navigations</strong> (via <code>&lt;Link&gt;</code> or <code>router.push</code>), Next re-requests just the RSC payload for the new route (not a full HTML document) and merges it into the current tree client-side — this is faster than a full reload and is what powers the Router Cache.</p>`, difficulty: 'medium', tags: ['rsc', 'payload', 'network'] },
      { id: 'next-12', q: 'Why do props passed from a Server Component to a Client Component need to be serializable? What breaks, and how do you work around it?', a: `<p>The Server → Client boundary is a real process/runtime boundary, similar to a network call — Server Components run only on the server and their output must be serialized to cross into the client bundle's rendering, exactly like the RSC payload described above. Anything passed as a prop from a Server Component into a <code>'use client'</code> component must survive that serialization.</p>
<p><strong>What works:</strong> plain objects/arrays, strings, numbers, booleans, null/undefined, and React elements (including Server Components passed as <code>children</code>).</p>
<p><strong>What breaks:</strong></p>
<ul>
<li><strong>Functions</strong> (except Server Actions, which are special-cased and serialized as a reference) — you cannot pass an arbitrary callback like <code>onSave={() =&gt; saveToDb()}</code> from server to client, because the client has no way to invoke server-only code as a plain function.</li>
<li><strong>Class instances</strong> (custom classes, Maps/Sets in older Next versions, though Map/Set are now supported) lose their prototype during serialization.</li>
<li><strong>Dates</strong> serialize into a plain value across the boundary and must be re-hydrated as a proper <code>Date</code> on the client if you need Date methods — passing a raw <code>Date</code> object works with modern React/Next serialization but is easy to get subtly wrong across timezones if not careful; safest is to serialize explicitly (e.g. ISO string) and construct the Date client-side.</li>
<li><strong>Symbols, undefined class methods, circular references</strong> — all fail.</li>
</ul>
<pre><code>// Won't work: passing a function
&lt;ClientButton onClick={() =&gt; console.log('server-side!')} /&gt;

// Works: use a Server Action reference instead
async function handleClick() {
  'use server';
  await doServerWork();
}
&lt;ClientButton onClick={handleClick} /&gt;</code></pre>
<p><strong>Workaround pattern:</strong> if a Client Component needs behavior, either (1) implement the logic entirely client-side, (2) pass a Server Action (which Next specially serializes as an invocable reference), or (3) fetch the data client-side instead of receiving it as a prop.</p>`, difficulty: 'medium', tags: ['rsc', 'serialization', 'server-actions'] },
      { id: 'next-13', q: 'Explain the "Server Component as children of a Client Component" composition pattern and why it matters.', a: `<p>A very common mistake is thinking that once you add <code>'use client'</code> to a component, everything nested inside its JSX also becomes client-rendered. That's false when the nested content is passed via <code>children</code> (or any prop) from a parent Server Component, rather than imported and rendered directly inside the client file.</p>
<pre><code>// page.tsx — Server Component (no directive)
import ExpensiveServerChart from './ExpensiveServerChart'; // hits DB directly
import CollapsiblePanel from './CollapsiblePanel'; // 'use client'

export default function Page() {
  return (
    &lt;CollapsiblePanel&gt;
      &lt;ExpensiveServerChart /&gt; {/* stays server-rendered! */}
    &lt;/CollapsiblePanel&gt;
  );
}

// CollapsiblePanel.tsx
'use client';
export default function CollapsiblePanel({ children }) {
  const [open, setOpen] = useState(true);
  return (
    &lt;div&gt;
      &lt;button onClick={() =&gt; setOpen(!open)}&gt;Toggle&lt;/button&gt;
      {open &amp;&amp; children}
    &lt;/div&gt;
  );
}</code></pre>
<p><code>Page</code> (a Server Component) renders <code>ExpensiveServerChart</code> on the server first, producing a finished element/RSC payload, and hands that <em>result</em> to <code>CollapsiblePanel</code> as <code>children</code>. <code>CollapsiblePanel</code> never imports or executes <code>ExpensiveServerChart</code>'s code — it just decides whether to display the already-rendered output. So a database-hitting, dependency-heavy component can sit "inside" client-side interactive UI (accordions, modals, tabs) without becoming part of the client bundle or re-running on the client.</p>
<p><strong>Why this matters practically:</strong> it lets you keep interactivity wrappers (things needing <code>useState</code> for open/closed, hover, tabs) thin and client-only, while all the actual data-heavy content underneath stays server-rendered — avoiding the common anti-pattern of slapping <code>'use client'</code> on a whole page just because one small piece needs a toggle. The rule: this only works when the Server Component is passed as a prop (typically <code>children</code>) from an ancestor Server Component — a Client Component can never directly <code>import</code> and render a Server Component itself.</p>`, difficulty: 'hard', tags: ['rsc', 'composition', 'children-pattern'] },
      { id: 'next-14', q: 'Are Server Components the same thing as SSR? How do they differ?', a: `<p>No — they are orthogonal concepts that are easy to conflate because Next.js uses both together, and both existed independently before RSC.</p>
<table><tr><th></th><th>SSR</th><th>React Server Components</th></tr>
<tr><td>What it is</td><td>A rendering <em>technique</em>: run React on the server to produce HTML for the initial request</td><td>A component <em>type/architecture</em>: some components execute only on the server, ever — never re-run on the client, even after hydration</td></tr>
<tr><td>Client involvement</td><td>The same component code also runs again on the client (hydration re-renders it)</td><td>Server Component code and its imports never ship to the client at all</td></tr>
<tr><td>Existed before Next 13</td><td>Yes — Pages Router <code>getServerSideProps</code> was SSR without RSC</td><td>No — RSC is what App Router introduced</td></tr>
<tr><td>Data fetching model</td><td>Fetch happens once, in a special lifecycle function, before render</td><td>Fetch happens inline in any Server Component via async/await, arbitrarily nested</td></tr>
<tr><td>Bundle size effect</td><td>None by itself — component still ships to client</td><td>Reduces client bundle — server-only code/deps never sent</td></tr>
</table>
<p><strong>Concretely:</strong> you could have SSR without RSC (Pages Router, or any traditional React SSR setup with <code>renderToString</code>) — the whole tree is plain React components, rendered once on the server for the first paint, then the identical code re-executes on the client during hydration and on every subsequent re-render. You could also (in theory) have RSC without SSR — render Server Components to a payload and send it to a client that builds the DOM itself without ever generating HTML server-side (some frameworks explored this) — though Next always pairs them for the initial load.</p>
<p><strong>Interview insight:</strong> the sharpest way to state it — SSR answers "where does the first render happen?" RSC answers "which components ever run on the client at all?" Next.js App Router uses SSR to produce fast initial HTML from a tree that is a mix of Server Components (RSC, never re-run client-side) and Client Components (hydrated and capable of re-rendering in the browser).</p>`, difficulty: 'hard', tags: ['rsc', 'ssr', 'fundamentals'] },
      { id: 'next-15', q: 'When would you deliberately choose a Client Component over a Server Component, beyond "it needs useState"?', a: `<p>Beyond the obvious (state, effects, event handlers, browser APIs), there are several practical reasons to reach for <code>'use client'</code>:</p>
<ul>
<li><strong>Third-party libraries built on hooks/context</strong> — many UI libraries (component libraries using React Context for theming, animation libraries relying on refs/effects) only work as Client Components; you're forced across the boundary at their entry point.</li>
<li><strong>Immediate interactivity feedback</strong> — anything needing instant client-side response before a server round-trip makes sense: form input validation-as-you-type, optimistic UI toggles, drag-and-drop.</li>
<li><strong>Using React Context</strong> — Context providers/consumers require a Client Component (Server Components can't subscribe to context), so any app-wide theme/locale/auth-context provider must be a client boundary near the root, though it can still wrap Server Component children (per next-13's pattern).</li>
<li><strong>Browser-only data</strong> — reading <code>localStorage</code>, <code>window.innerWidth</code>, geolocation, or anything not available during server rendering.</li>
<li><strong>Fine-grained client-side data fetching/caching</strong> — when you want SWR/React Query's client cache, revalidate-on-focus, or optimistic mutations rather than server-driven fetch/cache.</li>
</ul>
<p><strong>Conversely, resist making something a Client Component just because it's convenient</strong> — e.g., a component that only needs to format and display server-fetched data should stay a Server Component even if that means passing data down as props instead of fetching client-side. Each unnecessary client boundary adds to the JS bundle and delays interactivity for a component that didn't need the client runtime.</p>
<p><strong>Practical pattern:</strong> most real apps end up with client-boundary "islands" — a handful of small interactive components (search bar, add-to-cart button, comment form) — inside an otherwise fully server-rendered page shell.</p>`, difficulty: 'easy', tags: ['client-components', 'when-to-use'] }
    ]},
    { title: 'App Router & Routing', questions: [
      { id: 'next-16', q: 'Explain the special file conventions in the App Router: layout, page, template, loading, error, not-found, route, default.', a: `<p>Each folder under <code>app/</code> is a route segment. Special files in that folder define behavior for that segment; they compose from the root down.</p>
<table><tr><th>File</th><th>Purpose</th></tr>
<tr><td><code>page.tsx</code></td><td>Makes the segment a publicly reachable route and defines its UI. Without it, the folder isn't a page (useful for organizing without exposing a URL).</td></tr>
<tr><td><code>layout.tsx</code></td><td>Shared UI wrapping the page and nested segments. <strong>Persists across navigations within it</strong> — doesn't remount or reset state when navigating between child routes.</td></tr>
<tr><td><code>template.tsx</code></td><td>Like layout, but creates a <strong>new instance</strong> on every navigation — state resets, effects re-run. Useful for enter/exit animations or resetting a form on route change.</td></tr>
<tr><td><code>loading.tsx</code></td><td>Automatic Suspense fallback for the segment and everything below it while the page (and its data) loads — shown instantly on navigation.</td></tr>
<tr><td><code>error.tsx</code></td><td>Client Component Error Boundary automatically wrapping the segment; catches rendering errors in itself and children, offers a <code>reset()</code> function to retry.</td></tr>
<tr><td><code>not-found.tsx</code></td><td>Rendered when <code>notFound()</code> is called or a segment doesn't match any route; can be defined per-subtree.</td></tr>
<tr><td><code>route.ts</code></td><td>Defines an API endpoint (Route Handler) for the segment instead of a page — exports <code>GET</code>/<code>POST</code>/etc. Cannot coexist with <code>page.tsx</code> in the same segment.</td></tr>
<tr><td><code>default.tsx</code></td><td>Fallback UI for a parallel route slot when no matching segment is active on direct navigation/refresh (see parallel routes).</td></tr>
</table>
<p><strong>Composition order on a request</strong> for e.g. <code>/dashboard/settings</code>: root <code>layout</code> → <code>dashboard/layout</code> → <code>dashboard/settings/layout</code> (if any) → <code>error</code>/<code>loading</code> boundaries wrap their segment → finally <code>page</code>. Errors and loading states are scoped: an error thrown in <code>settings/page.tsx</code> is caught by the nearest <code>error.tsx</code> above it, not by the whole app, so the rest of the UI (root layout, nav) stays interactive.</p>
<p><strong>Interview insight:</strong> the layout/template distinction is one people forget — reach for <code>template.tsx</code> only when you specifically need fresh state per navigation (e.g., a page-transition animation keyed to entry), since it's the less common, more expensive default.</p>`, difficulty: 'easy', tags: ['app-router', 'file-conventions'] },
      { id: 'next-17', q: 'How do nested layouts work, and what re-renders (or does not) when navigating between sibling routes?', a: `<p>Layouts nest based on folder structure and wrap their child segment's UI. Critically, a layout receives a <code>children</code> prop and does <strong>not</strong> re-render when navigating between routes it wraps — React preserves the layout's component state across the navigation because, from React's perspective, the layout component instance doesn't unmount; only the <code>children</code> subtree it's rendering changes.</p>
<pre><code>// app/dashboard/layout.tsx
export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true); // persists!
  return (
    &lt;div&gt;
      &lt;Sidebar open={sidebarOpen} /&gt;
      &lt;main&gt;{children}&lt;/main&gt;
    &lt;/div&gt;
  );
}</code></pre>
<p>Navigating from <code>/dashboard/analytics</code> to <code>/dashboard/settings</code>: <code>DashboardLayout</code> is shared by both routes, so it stays mounted — <code>sidebarOpen</code> state is preserved, no flash, no re-fetch of any data the layout itself fetched. Only the <code>page.tsx</code> content (and any layouts unique to the new path) unmounts and remounts.</p>
<p><strong>What does trigger a layout re-render:</strong> if the layout itself is a Server Component reading dynamic data affected by navigation (rare, since layouts don't receive params by default unless they declare a dynamic segment themselves), or if you use <code>template.tsx</code> instead of <code>layout.tsx</code> (always remounts). Also, a hard navigation (full page reload — e.g., clicking a plain <code>&lt;a&gt;</code>, or the browser back/forward in some edge cases with changed layouts) remounts everything, including layouts, because the whole document reloads.</p>
<p><strong>Practical implication:</strong> put anything expensive-to-reinitialize (a WebSocket connection, an open modal, scroll position of a persistent nav) in a layout rather than a page, specifically to benefit from this persistence. This is also why layouts can't access <code>searchParams</code> directly (they don't know which specific page triggered the render) — only Pages and Client Components reading <code>useSearchParams()</code> can.</p>`, difficulty: 'medium', tags: ['layouts', 'app-router', 'navigation'] },
      { id: 'next-18', q: 'What are route groups, and what problem do they solve?', a: `<p>A route group is a folder wrapped in parentheses, e.g. <code>app/(marketing)/about/page.tsx</code>. The parentheses tell Next to <strong>exclude that segment from the URL path</strong> — the route is still just <code>/about</code>, not <code>/marketing/about</code> — while still letting you organize files and, more importantly, apply a different layout to a subset of routes without affecting the URL structure.</p>
<pre><code>app/
  (marketing)/
    layout.tsx      // marketing nav/footer
    about/page.tsx  // → /about
    pricing/page.tsx // → /pricing
  (app)/
    layout.tsx      // dashboard shell, auth-gated
    dashboard/page.tsx // → /dashboard
  layout.tsx        // root layout wrapping both groups</code></pre>
<p><strong>Use cases:</strong></p>
<ul>
<li><strong>Multiple root layouts</strong> — e.g., a marketing site with a public nav vs. an authenticated app shell with a sidebar, both under the same domain without a shared URL prefix.</li>
<li><strong>Organizing large route trees</strong> by feature/team without polluting URLs (e.g. grouping <code>(admin)</code> vs <code>(customer)</code> routes).</li>
<li><strong>Scoping loading.tsx/error.tsx</strong> to a logical section without a URL segment forcing it.</li>
</ul>
<p><strong>Gotcha:</strong> two route groups can't resolve to the same URL — if <code>(marketing)/about</code> and <code>(app)/about</code> both exist, that's a conflict Next will error on at build time, since the parentheses are purely organizational and invisible to the router's URL matching.</p>`, difficulty: 'easy', tags: ['route-groups', 'app-router', 'layouts'] },
      { id: 'next-19', q: 'How do dynamic segments and catch-all routes work? Show the folder naming conventions.', a: `<p>Square-bracket folder names create dynamic route parameters, available via the <code>params</code> prop in Server Components or <code>useParams()</code> in Client Components.</p>
<table><tr><th>Convention</th><th>Example path</th><th>Matches</th><th>params shape</th></tr>
<tr><td><code>[slug]</code></td><td><code>app/blog/[slug]/page.tsx</code></td><td><code>/blog/hello-world</code></td><td><code>{ slug: 'hello-world' }</code></td></tr>
<tr><td><code>[...slug]</code> (catch-all)</td><td><code>app/docs/[...slug]/page.tsx</code></td><td><code>/docs/a/b/c</code></td><td><code>{ slug: ['a', 'b', 'c'] }</code></td></tr>
<tr><td><code>[[...slug]]</code> (optional catch-all)</td><td><code>app/shop/[[...slug]]/page.tsx</code></td><td><code>/shop</code> AND <code>/shop/a/b</code></td><td><code>{}</code> or <code>{ slug: ['a','b'] }</code></td></tr>
</table>
<pre><code>// app/blog/[slug]/page.tsx
export default async function BlogPost({ params }: { params: { slug: string } }) {
  const post = await getPost(params.slug);
  return &lt;article&gt;{post.title}&lt;/article&gt;;
}

// Pre-render known slugs at build time (SSG for dynamic segments)
export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((p) =&gt; ({ slug: p.slug }));
}</code></pre>
<p><code>generateStaticParams</code> is the App Router equivalent of Pages Router's <code>getStaticPaths</code> — it tells Next which dynamic values to pre-render at build time. Paths not returned are handled per the route's dynamic params setting: by default they're rendered on-demand at request time and then cached (similar to <code>fallback: 'blocking'</code> + ISR), or you can force a 404 for unlisted params with <code>export const dynamicParams = false</code> (equivalent to old <code>fallback: false</code>).</p>
<p><strong>Ordering note:</strong> a plain catch-all (<code>[...slug]</code>) requires at least one segment and 404s on the bare parent path; the optional double-bracket form (<code>[[...slug]]</code>) also matches the parent path with an empty params object — pick based on whether the "index" case should be valid.</p>`, difficulty: 'easy', tags: ['dynamic-routes', 'catch-all', 'app-router'] },
      { id: 'next-20', q: 'Explain parallel routes and intercepting routes. Walk through how they combine to build a modal pattern (e.g. Instagram-style photo modal).', a: `<p><strong>Parallel routes</strong> (<code>@slot</code> folders) let you render multiple independent pages in the same layout simultaneously, each with its own loading/error state and independent navigation.</p>
<pre><code>app/
  layout.tsx
  @modal/
    (.)photo/[id]/page.tsx   // intercepted route
    default.tsx
  photo/[id]/page.tsx        // actual full page
  page.tsx</code></pre>
<pre><code>// layout.tsx
export default function Layout({ children, modal }) {
  return (
    &lt;&gt;
      {children}
      {modal}   {/* @modal slot renders alongside children */}
    &lt;/&gt;
  );
}</code></pre>
<p><strong>Intercepting routes</strong> (the <code>(.)</code>, <code>(..)</code>, <code>(...)</code> convention) let a route "intercept" navigation to another route and render different UI for it <em>while keeping the current page mounted underneath</em> — but only when navigated to via client-side transition (e.g. clicking a <code>&lt;Link&gt;</code>), not on a hard load/refresh.</p>
<ul>
<li><code>(.)</code> — intercept a route at the <strong>same</strong> level.</li>
<li><code>(..)</code> — intercept <strong>one level above</strong>.</li>
<li><code>(...)</code> — intercept from the <strong>root</strong>.</li>
</ul>
<p><strong>The Instagram modal pattern combines both:</strong> clicking a photo thumbnail from the feed navigates client-side to <code>/photo/3</code>; because <code>(.)photo/[id]</code> intercepts that navigation from the feed level, Next renders the photo <em>as a modal in the <code>@modal</code> slot</em> on top of the still-mounted feed — URL updates to <code>/photo/3</code>, shareable and bookmarkable, without a full page transition. If the user directly loads <code>/photo/3</code> (refresh, shared link, no client-side nav to intercept), Next instead renders the real <code>photo/[id]/page.tsx</code> as a standalone full page — same URL, two different UIs depending on navigation origin. <code>default.tsx</code> in the <code>@modal</code> slot renders nothing (or a fallback) when no photo is active, since parallel route slots must always render something.</p>
<p><strong>Interview insight:</strong> this is the highest-complexity App Router feature and a strong signal question — most candidates only know layouts/dynamic segments; explaining the interception convention correctly (same-level vs. above vs. root) shows real depth.</p>`, difficulty: 'hard', tags: ['parallel-routes', 'intercepting-routes', 'modal-pattern'] },
      { id: 'next-21', q: 'How does prefetching work with next/link, and what is the difference between soft and hard navigation?', a: `<p><code>&lt;Link&gt;</code> automatically prefetches the linked route when it enters the viewport (using an Intersection Observer), so the RSC payload (and for static routes, the full page) is already cached client-side by the time the user clicks — making the subsequent navigation feel instant.</p>
<table><tr><th>Route type</th><th>Default prefetch behavior</th></tr>
<tr><td>Static route</td><td>Entire route (including data) is prefetched and cached</td></tr>
<tr><td>Dynamic route</td><td>Only the shared layout(s) down to the first <code>loading.js</code> boundary are prefetched — not the full dynamic data, to avoid over-fetching per-request content</td></tr>
</table>
<p>You can override with <code>&lt;Link prefetch={false}&gt;</code> (disable — useful for huge lists of links where prefetching everything would be wasteful) or <code>prefetch={true}</code> to force full prefetching even for dynamic routes (use sparingly — cost/benefit tradeoff).</p>
<h4>Soft vs hard navigation</h4>
<ul>
<li><strong>Soft navigation</strong> (client-side transition via <code>&lt;Link&gt;</code> or <code>router.push</code>): reuses already-fetched/cached segments from the Router Cache, only re-renders changed segments, preserves React and browser state (scroll restoration handled explicitly), no full-document reload, no white flash.</li>
<li><strong>Hard navigation</strong>: full browser page load — triggered by a plain <code>&lt;a href&gt;</code>, an external link, or a full reload. Discards all client state, re-downloads and re-parses the whole JS bundle, resets the Router Cache.</li>
</ul>
<p><code>useRouter()</code> (from <code>next/navigation</code> in App Router, distinct from the old <code>next/router</code>) exposes <code>router.push()</code>/<code>router.replace()</code> for soft navigation, plus <code>router.refresh()</code> which re-fetches the current route's Server Components from the server without losing client-side state elsewhere (useful after a mutation to get fresh data without a full reload).</p>
<p><strong>Interview insight:</strong> the dynamic-route prefetch nuance (only prefetching down to the loading boundary) is a common gap — it's the mechanism that keeps prefetching cheap: Next prefetches the fast, shared shell but defers the expensive, per-user data fetch until actual navigation.</p>`, difficulty: 'medium', tags: ['prefetching', 'navigation', 'link', 'router-cache'] },
      { id: 'next-22', q: 'What is Next.js Middleware? Where does it run, and what are common use cases?', a: `<p>Middleware is code that runs <strong>before a request completes</strong>, matched against paths via a config, letting you inspect/modify the request or response before it hits a route. It's defined in a single <code>middleware.ts</code> file at the project root.</p>
<pre><code>// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('session')?.value;
  if (!token &amp;&amp; request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*'] };</code></pre>
<p><strong>Runs on the Edge runtime by default</strong> (a lightweight V8-isolate environment, not full Node.js) — this means it executes extremely close to the user geographically and with very low cold-start latency, but it cannot use Node-only APIs (no <code>fs</code>, limited npm package compatibility, no raw TCP sockets). Since Next 15, Node.js runtime for Middleware is available as an option for cases needing full Node APIs.</p>
<h4>Common use cases</h4>
<ul>
<li><strong>Authentication/authorization gating</strong> — redirect unauthenticated users before they reach a protected page (cheaper than checking in every page component).</li>
<li><strong>Geo/locale-based routing</strong> — read <code>request.geo</code>/headers to redirect <code>/</code> → <code>/en</code> or <code>/fr</code> based on <code>Accept-Language</code> or country.</li>
<li><strong>Rewrites for A/B testing</strong> — rewrite a percentage of traffic to a <code>/variant-b</code> path transparently (URL stays the same) based on a cookie assigned on first visit.</li>
<li><strong>Bot detection / rate limiting</strong> at the edge before it consumes backend resources.</li>
<li><strong>Header injection</strong> — adding security headers, or a request ID for tracing, uniformly.</li>
</ul>
<p><strong>Caveat to raise in an interview:</strong> Middleware runs on <em>every matched request</em> including prefetches, so expensive logic (e.g. a full DB lookup for auth) belongs in the page/layout, not Middleware — use it for cheap, fast decisions (cookie/header checks), and defer heavier verification downstream.</p>`, difficulty: 'medium', tags: ['middleware', 'edge-runtime', 'auth'] },
      { id: 'next-23', q: 'Legacy Pages Router: explain getServerSideProps, getStaticProps, and getStaticPaths with its fallback modes.', a: `<p>Before the App Router, data fetching was done via special functions exported from a page file — Next calls them at build time or per-request depending on which one you use, then passes the result as props to the page component.</p>
<table><tr><th>Function</th><th>When it runs</th><th>Equivalent today</th></tr>
<tr><td><code>getStaticProps</code></td><td>Build time (and again on ISR revalidation)</td><td>A Server Component with a cached <code>fetch</code> (default caching pre-15; explicit <code>force-cache</code> in Next 15)</td></tr>
<tr><td><code>getServerSideProps</code></td><td>Every request, on the server</td><td>A Server Component using <code>fetch(url, { cache: 'no-store' })</code> or reading <code>cookies()</code>/<code>headers()</code></td></tr>
<tr><td><code>getStaticPaths</code></td><td>Build time, alongside <code>getStaticProps</code>, to enumerate dynamic paths to pre-render</td><td><code>generateStaticParams</code></td></tr>
</table>
<pre><code>// pages/blog/[slug].tsx
export async function getStaticPaths() {
  const posts = await getAllSlugs();
  return {
    paths: posts.map((slug) =&gt; ({ params: { slug } })),
    fallback: 'blocking',
  };
}

export async function getStaticProps({ params }) {
  const post = await getPost(params.slug);
  if (!post) return { notFound: true };
  return { props: { post }, revalidate: 60 }; // ISR
}</code></pre>
<h4>fallback modes</h4>
<ul>
<li><strong><code>false</code>:</strong> any path not returned by <code>getStaticPaths</code> 404s immediately — all valid paths must be known at build time.</li>
<li><strong><code>true</code>:</strong> unknown paths render a fallback (loading) page instantly, while Next generates the real page in the background on the server; the client then re-renders once data arrives. You must handle <code>router.isFallback</code> in the component.</li>
<li><strong><code>'blocking'</code>:</strong> unknown paths wait server-side (like SSR) for generation to finish before responding — no fallback flash, but slower first response for that path; subsequent requests get the now-cached static page. This is the closest match to App Router's default on-demand static generation behavior.</li>
</ul>
<p><strong>Why this matters for interviews:</strong> plenty of production codebases are still Pages Router or mid-migration — being able to translate fluently between both models (and explain <em>why</em> App Router replaced this with simpler <code>fetch</code>-based caching config) is a strong signal.</p>`, difficulty: 'medium', tags: ['pages-router', 'getStaticProps', 'getServerSideProps', 'legacy'] },
      { id: 'next-24', q: 'What is the difference between next/router (Pages Router) and next/navigation (App Router) hooks?', a: `<p>These are two separate, non-interchangeable APIs — a common source of confusing errors when copy-pasting code between router types or during migration.</p>
<table><tr><th></th><th><code>next/router</code> (Pages Router)</th><th><code>next/navigation</code> (App Router)</th></tr>
<tr><td>Main hook</td><td><code>useRouter()</code> — returns <code>{ pathname, query, push, replace, ... }</code></td><td><code>useRouter()</code> — returns only navigation methods: <code>{ push, replace, back, forward, refresh }</code></td></tr>
<tr><td>Get current path</td><td><code>router.pathname</code>, <code>router.query</code></td><td><code>usePathname()</code>, <code>useSearchParams()</code> — separate hooks</td></tr>
<tr><td>Route params</td><td><code>router.query</code> (mixes path params and query string)</td><td><code>useParams()</code> for path params; <code>useSearchParams()</code> for query string — kept distinct</td></tr>
<tr><td>Works in Server Components</td><td>N/A (Pages Router has no Server Components)</td><td>No — all of these are Client Component hooks (<code>'use client'</code> required); Server Components get <code>params</code>/<code>searchParams</code> as plain props instead</td></tr>
<tr><td>Refresh current data</td><td>Manual re-fetch / <code>router.replace(router.asPath)</code> hacks</td><td><code>router.refresh()</code> — re-runs Server Components for the current route without losing client state</td></tr>
</table>
<p><strong>Practical trap:</strong> importing <code>useRouter</code> from <code>next/router</code> inside an <code>app/</code> directory component throws at runtime ("NextRouter was not mounted") because that context provider doesn't exist in the App Router tree — always import from <code>next/navigation</code> in <code>app/</code>. During incremental migration, both can be present in the same codebase simultaneously, one per directory.</p>`, difficulty: 'medium', tags: ['pages-router', 'app-router', 'useRouter', 'migration'] }
    ]},
    { title: 'Data & Caching', questions: [
      { id: 'next-25', q: 'Next.js has four distinct caching layers. Name them, and for each: what it stores, its scope/duration, and how to invalidate it.', a: `<p>This is the single most confused topic in the App Router, and interviewers use it to separate people who've only skimmed docs from people who've debugged a stale-data production incident.</p>
<table><tr><th>Cache</th><th>What it stores</th><th>Scope / duration</th><th>Where</th><th>How to invalidate</th></tr>
<tr><td><strong>Request Memoization</strong></td><td>Return values of identical <code>fetch()</code> calls (same URL + options)</td><td>Single render pass only — cleared after the request/render finishes</td><td>Server, memory</td><td>Automatic — nothing to do; not persisted between requests</td></tr>
<tr><td><strong>Data Cache</strong></td><td>Results of <code>fetch()</code> calls, persisted</td><td>Persists across requests and deployments until invalidated or its <code>revalidate</code> time elapses</td><td>Server (can be backed by a persistent store on some platforms)</td><td><code>revalidatePath()</code>, <code>revalidateTag()</code>, time-based <code>revalidate</code>, or <code>cache: 'no-store'</code> to skip entirely</td></tr>
<tr><td><strong>Full Route Cache</strong></td><td>The rendered HTML + RSC payload of a route, produced at build time (or on first request for dynamic-params)</td><td>Persists until the next build/deploy or explicit invalidation</td><td>Server</td><td><code>revalidatePath()</code>/<code>revalidateTag()</code> (also invalidates underlying Data Cache entries), or opting the route into dynamic rendering</td></tr>
<tr><td><strong>Router Cache</strong> (client-side, a.k.a. Full Route Cache's client twin)</td><td>RSC payload of recently visited/prefetched segments</td><td>Session-scoped: static routes ~5 min; dynamic routes ~30s in Next ≤14 but <strong>0 by default in Next 15</strong> (tunable via <code>staleTimes</code>), cleared on full reload</td><td>Browser, memory</td><td><code>router.refresh()</code>, automatic expiry, or a hard navigation</td></tr>
</table>
<p><strong>Mental model for the chain on a page load:</strong> Request Memoization dedupes fetches <em>within</em> one render → Data Cache persists fetch results <em>across</em> renders/requests/deploys → Full Route Cache persists the <em>rendered output</em> that used that data → Router Cache lets the <em>client</em> skip asking the server again for segments it already has.</p>
<p><strong>Interview insight:</strong> the trap question is "I called <code>revalidateTag</code> but the page still shows old data" — the usual culprit is the Router Cache: even after the server-side Data/Route caches are invalidated, the client's Router Cache may still serve the old RSC payload for a soft navigation until it expires or <code>router.refresh()</code> is called. Server Actions handle this correctly by default (they trigger a Router Cache refresh), but manually calling <code>revalidateTag</code> from, say, a webhook handler, does not touch already-open clients' Router Cache.</p>`, difficulty: 'hard', tags: ['caching', 'data-cache', 'router-cache', 'full-route-cache'] },
      { id: 'next-26', q: 'What is Request Memoization specifically, and how is it different from the Data Cache?', a: `<p>These two are easy to conflate because both relate to <code>fetch()</code>, but they solve different problems and operate at different lifetimes.</p>
<p><strong>Request Memoization</strong> deduplicates identical <code>fetch</code> calls (same URL and options) made <em>during a single render pass</em> on the server. If your root layout, a nested layout, and the page component all independently call <code>fetch('/api/user')</code> to get the current user, React only actually executes the network request once — the other calls receive the memoized in-flight promise's resolved value. This exists purely so that co-locating data fetching in every component that needs it (rather than fetching once at the top and drilling props) doesn't cause redundant network calls. It resets on every new request/render — nothing survives between requests.</p>
<pre><code>// components can each independently call this — only 1 network request happens
async function getUser() {
  const res = await fetch('https://api.example.com/user', { cache: 'force-cache' });
  return res.json();
}
// Called in layout.tsx, Sidebar.tsx, and page.tsx — deduped automatically within one render</code></pre>
<p><strong>Data Cache</strong> persists the actual fetched <em>data</em> across separate requests and even across deployments, similar to a server-side HTTP cache with tags. It's what makes SSG/ISR possible for fetch-driven data — the first request populates it, subsequent requests (even from different users, potentially days later) reuse it until revalidated.</p>
<table><tr><th></th><th>Request Memoization</th><th>Data Cache</th></tr>
<tr><td>Lifetime</td><td>One render/request</td><td>Persists indefinitely until invalidated</td></tr>
<tr><td>Shared across requests?</td><td>No</td><td>Yes</td></tr>
<tr><td>Applies to</td><td>Any duplicate fetch call, regardless of cache option</td><td>Only fetches not marked <code>no-store</code></td></tr>
<tr><td>Purpose</td><td>Avoid redundant calls within one render for cleaner code</td><td>Enable static generation / ISR-style freshness control</td></tr>
</table>
<p>Both layer on the same <code>fetch()</code> call — Request Memoization is the fast, ephemeral top layer; Data Cache is the slower, durable layer beneath it.</p>`, difficulty: 'medium', tags: ['request-memoization', 'data-cache', 'fetch'] },
      { id: 'next-27', q: 'Explain the extended fetch API in Next.js: the cache option, next.revalidate, and next.tags.', a: `<p>Next.js patches the global <code>fetch</code> to accept extra options that plug directly into the Data Cache, letting you control caching per-call without a separate data-fetching library.</p>
<pre><code>// 1. Cache indefinitely (default in Next &lt;15; explicit opt-in in Next 15+)
fetch(url, { cache: 'force-cache' });

// 2. Never cache — always hit the network, forces dynamic rendering
fetch(url, { cache: 'no-store' });

// 3. Time-based revalidation (ISR-style) — cached, but refreshed in the background
//    after 60s using stale-while-revalidate semantics
fetch(url, { next: { revalidate: 60 } });

// 4. Tag-based invalidation — cached until revalidateTag('posts') is called
fetch(url, { next: { tags: ['posts'] } });

// Combine: cache for up to 1 hour OR until explicitly busted by tag
fetch(url, { next: { revalidate: 3600, tags: ['posts'] } });</code></pre>
<ul>
<li><strong><code>cache: 'force-cache'</code></strong> — cache indefinitely (until manually invalidated); makes the route eligible for static rendering.</li>
<li><strong><code>cache: 'no-store'</code></strong> — opt out of the Data Cache entirely; also forces the route into dynamic rendering, since the data can't be known ahead of time.</li>
<li><strong><code>next: { revalidate: N }</code></strong> — cache the result but treat it as stale after N seconds, triggering the ISR-style background regeneration on next access (see next-4). Setting this on a route segment via <code>export const revalidate = N</code> applies it to every fetch in that segment that doesn't override it.</li>
<li><strong><code>next: { tags: [...] }</code></strong> — attach one or more invalidation tags so <code>revalidateTag('posts')</code> from anywhere in the app (typically a Server Action or webhook Route Handler) busts exactly this cache entry, regardless of which route or component made the call.</li>
</ul>
<p><strong>Interview insight:</strong> tags are more powerful than paths because one tag can span many routes fetching the same underlying resource (e.g. a product used on both a listing page and a detail page) — one <code>revalidateTag('product-42')</code> call invalidates all of them, whereas <code>revalidatePath</code> requires knowing every URL that needs busting.</p>`, difficulty: 'medium', tags: ['fetch', 'caching', 'revalidate', 'tags'] },
      { id: 'next-28', q: 'What changed about caching defaults in Next.js 15 compared to Next 14 and earlier?', a: `<p>This is one of the most consequential (and interview-relevant) changes in recent Next.js history, because it flips a default that surprised a lot of teams.</p>
<table><tr><th></th><th>Next.js ≤14</th><th>Next.js 15</th></tr>
<tr><td><code>fetch()</code> default caching</td><td><code>cache: 'force-cache'</code> by default — fetches were cached unless you explicitly opted out</td><td><code>cache: 'no-store'</code> by default (uncached) — you must explicitly opt in to caching</td></tr>
<tr><td>GET Route Handlers</td><td>Cached by default (static) unless dynamic APIs used</td><td>Uncached by default — treated as dynamic unless explicitly configured</td></tr>
<tr><td>Client Router Cache for Pages</td><td>Static pages cached ~5 min automatically</td><td><code>staleTime</code> for pages defaults to 0 (Client Router Cache no longer caches page segments by default; layout segments still cached) — configurable via <code>staleTimes</code> in <code>next.config.js</code></td></tr>
</table>
<p><strong>Why the change:</strong> the old "cache by default" behavior was a frequent source of confusing bugs — developers would call <code>fetch</code> expecting fresh data (e.g. inside a Server Action or a webhook handler) and silently get stale cached results, requiring them to remember to add <code>{ cache: 'no-store' }</code> everywhere freshness mattered. The team decided explicit opt-in caching is a safer default, aligning fetch's behavior with normal expectations (a fetch call, by default, fetches).</p>
<pre><code>// Next 15: to get the old "cache indefinitely" behavior back, opt in explicitly
fetch(url, { cache: 'force-cache' });
// or per-segment:
export const fetchCache = 'default-cache';</code></pre>
<p><strong>Migration impact:</strong> upgrading a Next 14 app to 15 can silently make previously-static, fast routes dynamic and slower (more server load, worse TTFB) because fetches that were implicitly cached now aren't — this is a real, common post-upgrade performance regression teams hit, and knowing to explicitly audit and add <code>cache: 'force-cache'</code>/<code>revalidate</code> options after upgrading is exactly the kind of practical knowledge that separates candidates who've actually shipped on Next 15 from those who've only read the release notes.</p>`, difficulty: 'hard', tags: ['next-15', 'caching', 'breaking-changes'] },
      { id: 'next-29', q: 'Explain Server Actions: the "use server" directive, progressive enhancement, and how to revalidate data after a mutation.', a: `<p>Server Actions are async functions that run exclusively on the server but can be called directly from Client (or Server) Components as if they were normal functions — Next handles serializing the call into a POST request under the hood.</p>
<pre><code>// actions.ts
'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';

export async function createPost(formData: FormData) {
  const title = formData.get('title') as string;
  await db.post.create({ data: { title } });
  revalidatePath('/blog'); // refresh the cached list after the mutation
}</code></pre>
<pre><code>// form.tsx — Server or Client Component
import { createPost } from './actions';

export default function NewPostForm() {
  return (
    &lt;form action={createPost}&gt;
      &lt;input name="title" /&gt;
      &lt;button type="submit"&gt;Create&lt;/button&gt;
    &lt;/form&gt;
  );
}</code></pre>
<h4>Progressive enhancement</h4>
<p>Because the action is wired to the native <code>&lt;form action={...}&gt;</code> attribute, the form works even before JavaScript loads/hydrates — the browser submits it as a standard form POST, Next handles it server-side, and (in a Client Component context) React still intercepts it for a JS-enhanced experience (no full page reload, pending states via <code>useFormStatus</code>) once hydrated. This is meaningfully different from a typical SPA <code>onSubmit</code> handler that hard-depends on JS having loaded.</p>
<h4>Revalidation after mutation</h4>
<p>A Server Action that mutates data must explicitly call <code>revalidatePath()</code> or <code>revalidateTag()</code> — Next does not automatically know which cached routes depend on the data you just changed. Forgetting this is the most common Server Action bug: the mutation succeeds but the UI shows stale data until a manual refresh.</p>
<h4>Security considerations</h4>
<ul>
<li>Server Actions are exposed as callable HTTP endpoints (a POST to an obfuscated action ID) — treat them like any public API endpoint: <strong>always re-validate auth/authorization inside the action itself</strong>, never trust that "only my form calls this."</li>
<li>Validate/sanitize all inputs server-side (e.g. with Zod) — client-side validation is UX only, not a security boundary.</li>
<li>Don't leak sensitive data via the action's return value, since it flows back through the same serialization boundary as any Server → Client payload.</li>
<li>Next automatically uses encrypted, per-build action IDs and POST-only requests to reduce CSRF-style risk, but it's not a substitute for auth checks in the handler.</li>
</ul>`, difficulty: 'hard', tags: ['server-actions', 'use-server', 'mutations', 'security'] },
      { id: 'next-30', q: 'Route Handlers (route.ts) vs traditional API routes vs Server Actions — when do you use each?', a: `<p>Next.js now offers three distinct ways to run server-side logic, and picking the right one is a real architectural decision, not just style preference.</p>
<table><tr><th></th><th>API Routes (Pages Router, <code>pages/api/*</code>)</th><th>Route Handlers (App Router, <code>route.ts</code>)</th><th>Server Actions</th></tr>
<tr><td>Location</td><td><code>pages/api/users.ts</code></td><td><code>app/api/users/route.ts</code></td><td>Any file with <code>'use server'</code>, called directly from components</td></tr>
<tr><td>Shape</td><td>Single default export handling all methods via <code>req.method</code> switch</td><td>Named exports per HTTP verb: <code>GET</code>, <code>POST</code>, <code>PUT</code>, <code>DELETE</code></td><td>Plain async functions, invoked like normal JS calls</td></tr>
<tr><td>Best for</td><td>Legacy codebases; being phased out</td><td>Public APIs consumed by external clients (mobile apps, webhooks, third parties), or when you need a real REST/JSON endpoint</td><td>Form submissions and mutations triggered directly from your own UI — no need for a separate documented endpoint</td></tr>
<tr><td>Caching</td><td>Not cached by default</td><td><code>GET</code> handlers can be cached (pre-15) similar to static routes; explicit config needed in 15+</td><td>Not cacheable themselves — they trigger revalidation of other caches</td></tr>
<tr><td>Type safety client↔server</td><td>None automatic — must hand-write fetch + types</td><td>None automatic — same as above</td><td>End-to-end — it's just a typed function call, no serialization boilerplate</td></tr>
</table>
<pre><code>// app/api/users/route.ts
export async function GET(request: Request) {
  const users = await db.user.findMany();
  return Response.json(users);
}
export async function POST(request: Request) {
  const body = await request.json();
  const user = await db.user.create({ data: body });
  return Response.json(user, { status: 201 });
}</code></pre>
<p><strong>Decision rule:</strong> if the caller is your own app's UI doing a mutation → <strong>Server Action</strong> (less boilerplate, progressive enhancement, no manual fetch/JSON wiring). If the caller is external (a mobile app, a third-party integration, a public webhook receiver, or you need a stable versioned contract) → <strong>Route Handler</strong>. Pages Router API routes are purely a legacy concern at this point — new code shouldn't use them unless the project hasn't migrated to App Router.</p>`, difficulty: 'medium', tags: ['route-handlers', 'api-routes', 'server-actions'] }
    ]},
    { title: 'Performance & Production', questions: [
      { id: 'next-31', q: 'What does next/image actually do under the hood, and why does it help Core Web Vitals?', a: `<p><code>&lt;Image&gt;</code> wraps a plain <code>&lt;img&gt;</code> with automatic optimization handled by a built-in image API (self-hosted or via the platform's image optimization service in production).</p>
<pre><code>import Image from 'next/image';

export default function Hero() {
  return (
    &lt;Image
      src="/hero.jpg"
      alt="Product hero shot"
      width={1200}
      height={600}
      priority
      sizes="(max-width: 768px) 100vw, 1200px"
    /&gt;
  );
}</code></pre>
<ul>
<li><strong>Automatic resizing:</strong> generates and serves multiple sizes via <code>srcset</code>, matched to the device's viewport/DPR via the <code>sizes</code> prop, so mobile devices don't download a 1200px-wide image.</li>
<li><strong>Modern format conversion:</strong> serves WebP/AVIF to browsers that support them, falling back to the original format otherwise — smaller payloads with no manual conversion pipeline.</li>
<li><strong>Lazy loading by default:</strong> images outside the viewport get <code>loading="lazy"</code> automatically, deferring their network request until they're about to scroll into view — cuts initial page weight.</li>
<li><strong>CLS (Cumulative Layout Shift) prevention:</strong> requiring explicit <code>width</code>/<code>height</code> (or <code>fill</code> with a sized parent) lets the browser reserve the correct aspect-ratio space before the image loads, so surrounding content doesn't jump when it arrives — this is the single biggest CLS fix <code>next/image</code> provides over a naive <code>&lt;img&gt;</code>.</li>
<li><strong><code>priority</code> prop:</strong> for above-the-fold/LCP (Largest Contentful Paint) images, this disables lazy loading and adds a preload hint so the image starts fetching immediately rather than waiting to be discovered mid-render — directly improves LCP, a Core Web Vital.</li>
<li><strong>Caching:</strong> optimized variants are cached (on Vercel, at the CDN edge; self-hosted, on disk) so the resize/convert cost is paid once per unique size/format combination, not per request.</li>
</ul>
<p><strong>Tradeoffs to mention:</strong> the optimization pipeline needs either the platform's image service or a Node.js server (<code>next start</code>) — pure static export (<code>output: 'export'</code>) can't run the optimizer and needs a custom loader or an external image CDN instead. Also, <code>next/image</code> doesn't help if you skip the <code>width</code>/<code>height</code>/<code>sizes</code> props correctly — misconfiguration is the most common reason teams don't see the expected CLS/LCP wins.</p>`, difficulty: 'medium', tags: ['next-image', 'performance', 'core-web-vitals'] },
      { id: 'next-32', q: 'How does next/font eliminate layout shift from web fonts, and how is it different from a normal Google Fonts <link> tag?', a: `<p>A traditional <code>&lt;link href="https://fonts.googleapis.com/..."&gt;</code> approach causes two performance problems: (1) an extra round trip to Google's servers before the font can even start downloading, and (2) FOUT/FOIT (flash of unstyled/invisible text) — text renders in a fallback font first, then swaps to the web font once it loads, shifting layout if the metrics differ (a real, measurable CLS hit).</p>
<pre><code>import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export default function RootLayout({ children }) {
  return (
    &lt;html lang="en" className={inter.className}&gt;
      &lt;body&gt;{children}&lt;/body&gt;
    &lt;/html&gt;
  );
}</code></pre>
<p><strong>What next/font does differently:</strong></p>
<ul>
<li><strong>Self-hosts the font files at build time</strong> — it downloads the font from Google Fonts (or uses your local files via <code>next/font/local</code>) during the build and serves them from your own domain/CDN, eliminating the extra DNS lookup + connection + request round trip to fonts.googleapis.com entirely. No external network request happens at runtime at all.</li>
<li><strong>Automatic <code>size-adjust</code> fallback font metrics:</strong> Next computes a fallback font (e.g. a metrics-matched system font) with matching ascent/descent/line-gap to the target web font, so even before the real font loads, text occupies the exact same space — this is what actually eliminates the layout shift, not just faster loading.</li>
<li><strong>Zero layout shift by design</strong>, not just "less" — combined with the self-hosting, there's no visible swap-induced reflow.</li>
<li><strong>Privacy:</strong> no requests to Google's servers means no user data/IP sent to a third party for font loading — relevant for GDPR-conscious deployments.</li>
</ul>
<p><strong>Interview insight:</strong> the mechanism people usually miss is the automatic fallback metric matching — it's not just "fonts load faster," it's that Next computes a font substitute with identical box metrics so the swap is visually invisible, directly targeting CLS rather than just load performance.</p>`, difficulty: 'easy', tags: ['next-font', 'performance', 'cls'] },
      { id: 'next-33', q: 'What are the next/script loading strategies, and when should you use each?', a: `<p><code>&lt;Script&gt;</code> from <code>next/script</code> controls exactly when and how third-party scripts (analytics, ads, chat widgets, tag managers) load relative to page rendering, via the <code>strategy</code> prop.</p>
<table><tr><th>Strategy</th><th>Behavior</th><th>Use for</th></tr>
<tr><td><code>beforeInteractive</code></td><td>Injected and executed before any page JS (Next itself injects it into the initial HTML, blocking hydration until it runs)</td><td>Critical scripts needed before the page is interactive: bot detection, polyfills, consent-management scripts that must run before anything else</td></tr>
<tr><td><code>afterInteractive</code> (default)</td><td>Loads and executes soon after the page becomes interactive, but doesn't block initial render</td><td>Most analytics (GA, segment), tag managers — needs to run soon but shouldn't delay first paint</td></tr>
<tr><td><code>lazyOnload</code></td><td>Loads during idle browser time, after everything else</td><td>Low-priority scripts: chat widgets, social share buttons, non-critical ads</td></tr>
<tr><td><code>worker</code> (experimental)</td><td>Offloads script execution to a web worker via Partytown</td><td>Heavy third-party scripts you want fully off the main thread to protect Total Blocking Time</td></tr>
</table>
<pre><code>&lt;Script
  src="https://analytics.example.com/script.js"
  strategy="afterInteractive"
  onLoad={() =&gt; console.log('loaded')}
/&gt;</code></pre>
<p><strong>Why this matters for performance:</strong> a naive <code>&lt;script src="..."&gt;</code> tag placed carelessly in <code>&lt;head&gt;</code> blocks HTML parsing until it downloads and executes — a classic render-blocking resource that tanks First Contentful Paint. <code>next/script</code>'s strategies let you be deliberate: keep the main thread free during the critical rendering path, and defer anything not needed for the user's first interaction. Choosing <code>lazyOnload</code> for a chat widget instead of the default can measurably improve Time to Interactive on content-heavy pages with many third-party embeds.</p>`, difficulty: 'easy', tags: ['next-script', 'performance', 'third-party-scripts'] },
      { id: 'next-34', q: 'How does automatic code splitting work per-route in Next.js, and how would you analyze and reduce bundle size?', a: `<p>Next.js splits your JS bundle automatically at the route level — each page/route only ships the code it (and its layouts) actually need, rather than one monolithic bundle for the whole app. This happens without any manual <code>React.lazy</code>/dynamic import configuration for route boundaries — it's a build-time consequence of the file-system router.</p>
<p><strong>What's shared vs per-route:</strong> common code used by 50%+ of routes (framework runtime, shared layout, commonly imported libraries) gets hoisted into a shared chunk cached once; route-specific code loads only when that route is visited/prefetched. In the App Router, this granularity extends further — Server Components never enter the client bundle at all (zero-cost), and only Client Component subtrees contribute to the per-route JS.</p>
<h4>Manual splitting beyond automatic route splitting</h4>
<pre><code>import dynamic from 'next/dynamic';

const HeavyChart = dynamic(() =&gt; import('./HeavyChart'), {
  loading: () =&gt; &lt;Skeleton /&gt;,
  ssr: false, // skip server rendering for client-only libs (e.g. relying on window)
});</code></pre>
<p>Use this for large, conditionally-rendered, or below-the-fold components (rich text editors, charting libraries, modals) so their JS isn't in the initial route bundle at all.</p>
<h4>Analyzing bundle size</h4>
<ul>
<li><code>@next/bundle-analyzer</code> — wraps the webpack/Turbopack build to produce a visual treemap of what's in each chunk; the standard first step to find unexpectedly large dependencies.</li>
<li><code>next build</code> output itself prints a per-route "First Load JS" size table — the fastest way to spot a route that's bloated relative to its siblings.</li>
<li>Look for accidental full-library imports (<code>import _ from 'lodash'</code> instead of <code>import debounce from 'lodash/debounce'</code>), moment.js/date-fns-with-all-locales, or a client-only library imported into a Server Component's dependency chain unnecessarily.</li>
</ul>
<p><strong>Interview insight:</strong> the biggest bundle-size lever in App Router isn't manual splitting at all — it's correctly minimizing the number and size of Client Component boundaries, since everything under a <code>'use client'</code> boundary (and its imports) ships to the browser regardless of how "small" it looks in the source file.</p>`, difficulty: 'medium', tags: ['code-splitting', 'bundle-size', 'performance'] },
      { id: 'next-35', q: 'Edge runtime vs Node.js runtime in Next.js — what are the tradeoffs, and how do you choose per-route?', a: `<p>Next.js can execute Route Handlers, Middleware, and (in App Router) individual page/layout segments on one of two runtimes, configurable via <code>export const runtime = 'edge' | 'nodejs'</code>.</p>
<table><tr><th></th><th>Edge Runtime</th><th>Node.js Runtime</th></tr>
<tr><td>Environment</td><td>Lightweight V8 isolate (similar to Cloudflare Workers), not full Node</td><td>Full Node.js process</td></tr>
<tr><td>Cold start</td><td>Near-zero (milliseconds) — isolates are pre-warmed and tiny</td><td>Slower cold starts (hundreds of ms to seconds) on serverless platforms, especially with large dependency trees</td></tr>
<tr><td>Geographic distribution</td><td>Runs at edge locations close to the user globally</td><td>Runs in specific regions (wherever the serverless function is deployed)</td></tr>
<tr><td>API compatibility</td><td>Restricted — Web-standard APIs only (<code>fetch</code>, <code>Request</code>/<code>Response</code>, <code>crypto.subtle</code>); no <code>fs</code>, no raw TCP/native modules, no arbitrary npm packages that assume Node</td><td>Full Node API surface — <code>fs</code>, native modules, most npm packages, database drivers with TCP connections</td></tr>
<tr><td>Memory/CPU limits</td><td>Tighter (smaller memory ceiling, shorter max execution time on most platforms)</td><td>More generous, closer to a traditional server</td></tr>
<tr><td>Use cases</td><td>Middleware, auth checks, redirects, geo-routing, simple API responses, streaming SSR of latency-sensitive pages</td><td>Anything touching a traditional DB driver (e.g. Postgres over TCP), heavy computation, large dependencies, file system access</td></tr>
</table>
<pre><code>// app/api/geo/route.ts
export const runtime = 'edge';

export async function GET(request: Request) {
  const country = request.headers.get('x-vercel-ip-country');
  return Response.json({ country });
}</code></pre>
<p><strong>Practical decision rule:</strong> default to Node.js unless you have a specific reason to need Edge's latency/distribution characteristics — most backend work (DB queries via traditional drivers, ORMs like Prisma with a TCP connection, heavier compute) either doesn't work on Edge or doesn't need to. Reach for Edge specifically for Middleware (it's the only option pre-Next 15, and still the sensible default), and for latency-critical, compute-light logic that benefits from running physically close to users worldwide (auth token validation, feature-flag evaluation, redirects).</p>
<p><strong>Interview insight:</strong> a common mistake is assuming Edge is strictly "better/faster" — it's a narrower environment with real API constraints, not a free performance upgrade; picking it for a route that needs a Node-only database driver will simply break.</p>`, difficulty: 'medium', tags: ['edge-runtime', 'nodejs-runtime', 'deployment'] },
      { id: 'next-36', q: 'Describe the Next.js build output and deployment model: serverless functions vs self-hosting with output: "standalone".', a: `<p>Running <code>next build</code> produces a <code>.next/</code> directory containing distinct artifact types, and how those get deployed depends on the target.</p>
<h4>Build output breakdown</h4>
<ul>
<li><strong>Static assets</strong> (<code>.next/static</code>) — JS/CSS chunks, optimized images, fingerprinted for long-term CDN caching.</li>
<li><strong>Prerendered pages</strong> — fully static HTML for SSG routes, served directly from a CDN with no server involvement.</li>
<li><strong>Server functions</strong> — the rendering logic for SSR/dynamic routes, Route Handlers, Middleware, and Server Actions, packaged so they can run per-request.</li>
</ul>
<h4>Deployment models</h4>
<table><tr><th>Model</th><th>How it works</th><th>Platform examples</th></tr>
<tr><td><strong>Managed serverless</strong> (the default assumption on Vercel)</td><td>Each dynamic route/Route Handler becomes an individually deployed serverless function, auto-scaled, static assets go straight to a global CDN, Middleware runs on the platform's edge network</td><td>Vercel (native), also achievable via adapters on Netlify, AWS (via OpenNext/SST), Cloudflare</td></tr>
<tr><td><strong>Self-hosted Node server</strong></td><td><code>next start</code> runs a persistent Node.js server handling all rendering — simplest mental model, but you manage scaling, load balancing, and process supervision yourself</td><td>Any VM, container host, Docker</td></tr>
<tr><td><strong>Self-hosted standalone output</strong></td><td><code>output: 'standalone'</code> in <code>next.config.js</code> produces a minimal, self-contained folder with only the necessary <code>node_modules</code> traced from actual usage (not the full dependency tree) plus a lightweight server file — dramatically smaller Docker images and faster cold starts than shipping full <code>node_modules</code></td><td>Docker/Kubernetes deployments where image size and startup time matter</td></tr>
<tr><td><strong>Static export</strong></td><td><code>output: 'export'</code> produces pure static HTML/JS/CSS with no server at all — but disables SSR, Route Handlers, Middleware, ISR, Image Optimization API, and Server Actions</td><td>Any static file host (S3, GitHub Pages)</td></tr>
</table>
<pre><code>// next.config.js
module.exports = {
  output: 'standalone',
};
// Then: cp -r .next/static .next/standalone/.next/static
// and:  cp -r public .next/standalone/public
// Dockerfile CMD: node .next/standalone/server.js</code></pre>
<p><strong>Interview insight:</strong> "standalone" is the option that trips people up in a self-hosting/Docker interview question — without it, a naive Docker image bundling the whole project's <code>node_modules</code> can be 5-10× larger and slower to cold-start than the traced standalone output, which only includes what's actually imported by the server code paths.</p>`, difficulty: 'medium', tags: ['deployment', 'standalone', 'serverless', 'self-hosting'] },
      { id: 'next-37', q: 'Explain the Metadata API: generateMetadata, sitemap.ts, robots.ts, and dynamic OG image generation.', a: `<p>The App Router replaces manually managing <code>&lt;head&gt;</code> tags (e.g. via <code>next/head</code> in Pages Router) with a declarative, file/function-based Metadata API that's SSR-safe and streaming-compatible by construction.</p>
<pre><code>// Static metadata: app/blog/page.tsx
export const metadata = {
  title: 'Blog',
  description: 'Engineering posts',
};

// Dynamic metadata, e.g. per-post title from fetched data
export async function generateMetadata({ params }) {
  const post = await getPost(params.slug);
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { images: [post.coverImage] },
  };
}</code></pre>
<p><code>generateMetadata</code> runs on the server before the page renders and its result is merged with parent layouts' metadata (child overrides parent per-field) — Next automatically deduplicates the underlying data fetch if the page component fetches the same data via Request Memoization.</p>
<h4>sitemap.ts and robots.ts</h4>
<pre><code>// app/sitemap.ts
export default async function sitemap() {
  const posts = await getAllPosts();
  return posts.map((post) =&gt; ({
    url: \`https://example.com/blog/\${post.slug}\`,
    lastModified: post.updatedAt,
  }));
}

// app/robots.ts
export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    sitemap: 'https://example.com/sitemap.xml',
  };
}</code></pre>
<p>These generate <code>/sitemap.xml</code> and <code>/robots.txt</code> at request time (or statically if data allows), replacing hand-maintained static files with code that stays in sync with actual content.</p>
<h4>Dynamic OG images</h4>
<pre><code>// app/blog/[slug]/opengraph-image.tsx
import { ImageResponse } from 'next/og';

export default async function Image({ params }) {
  const post = await getPost(params.slug);
  return new ImageResponse(
    (&lt;div style={{ fontSize: 64, background: 'white' }}&gt;{post.title}&lt;/div&gt;),
    { width: 1200, height: 630 }
  );
}</code></pre>
<p>This generates a per-page social-share image on the fly using JSX/CSS rendered to an image (via Satori under the hood), rather than requiring designers to manually create static OG images for every post — hugely valuable for content sites where each article needs a unique preview card.</p>
<p><strong>SEO interview insight:</strong> because this all runs server-side and is present in the initial HTML response, it's fully crawlable — unlike client-side-injected <code>&lt;head&gt;</code> tags (a classic CSR SEO failure mode), search engines and social crawlers see correct metadata without executing JS.</p>`, difficulty: 'medium', tags: ['metadata', 'seo', 'og-image', 'sitemap'] },
      { id: 'next-38', q: 'How do environment variables work in Next.js? Explain the NEXT_PUBLIC_ prefix and the security implications of getting it wrong.', a: `<p>Next.js reads <code>.env</code>/<code>.env.local</code> files and exposes variables differently depending on naming, because server code and client code have fundamentally different trust boundaries.</p>
<table><tr><th>Variable form</th><th>Available on server</th><th>Available in browser bundle</th><th>Use for</th></tr>
<tr><td><code>DATABASE_URL</code> (no prefix)</td><td>Yes</td><td>No — stripped out, inlined only where read server-side</td><td>Secrets: API keys, DB credentials, tokens</td></tr>
<tr><td><code>NEXT_PUBLIC_API_URL</code></td><td>Yes</td><td>Yes — inlined directly into the client JS bundle at build time</td><td>Non-secret config the client genuinely needs: public API base URLs, analytics IDs, feature flags meant to be visible</td></tr>
</table>
<pre><code>// Server Component or Route Handler — safe
const secret = process.env.STRIPE_SECRET_KEY;

// Client Component — must be NEXT_PUBLIC_ prefixed to work at all
'use client';
const apiUrl = process.env.NEXT_PUBLIC_API_URL;</code></pre>
<p><strong>Security implication of getting it wrong:</strong> if you accidentally prefix a real secret with <code>NEXT_PUBLIC_</code> (e.g. <code>NEXT_PUBLIC_STRIPE_SECRET_KEY</code>), Next dutifully inlines it into the publicly shipped JS bundle at build time — anyone can open devtools, view source, or just fetch the bundle file and read it in plaintext. This is a real, recurring production incident class, not a theoretical concern; it has leaked API keys, database credentials, and internal service tokens in real companies.</p>
<p><strong>Key build-time vs runtime nuance:</strong> <code>NEXT_PUBLIC_*</code> values are inlined <em>at build time</em>, not read at runtime in the browser — meaning if you change one after building a Docker image, you must rebuild (not just restart) for the new value to take effect, which surprises teams used to runtime env var injection in traditional containers. Non-prefixed server variables, by contrast, are read at runtime on the server and can be changed without a rebuild (just a restart), since they're evaluated when server code executes, not baked into a static bundle.</p>
<p><strong>Interview insight:</strong> a strong answer explicitly calls out that the split isn't just a naming convention — it's the entire mechanism Next uses to decide what's safe to statically inline into a public artifact versus what must stay confined to a process that never ships to the client.</p>`, difficulty: 'easy', tags: ['env-vars', 'security', 'next-public'] },
      { id: 'next-39', q: 'You are debugging a hydration error in production that only happens for some users. Walk through your debugging process and the most likely root causes.', a: `<p>Hydration errors that are intermittent (not 100% reproducible) are among the trickiest Next.js production bugs because they often depend on environment differences between server and client render, not a deterministic code bug.</p>
<h4>Debugging process</h4>
<ol>
<li><strong>Read the exact React warning</strong> — modern React (18+) hydration warnings usually name the specific mismatch (text content, attribute, or "did not expect server HTML to contain X"), which narrows the search dramatically versus older vague warnings.</li>
<li><strong>Reproduce with view-source vs rendered DOM</strong> — compare the raw server HTML (curl the URL or view-source) against what the client eventually renders; diff them to find exactly what differs.</li>
<li><strong>Check for user-specific/environment-specific inputs</strong> — since it's not universal, suspect: locale/timezone-dependent formatting (<code>Date</code>, <code>Intl.NumberFormat</code> differing between server's assumed locale and the user's actual browser locale), A/B test or feature-flag cookies read differently server vs client, or user-agent-based conditional rendering (mobile vs desktop layouts computed differently).</li>
<li><strong>Check for browser extensions</strong> — ad blockers, password managers, and grammar checkers commonly inject attributes/elements into the DOM before React hydrates (e.g. Grammarly adding attributes to <code>&lt;body&gt;</code> or input fields) — genuinely not your bug, and best mitigated with <code>suppressHydrationWarning</code> on the affected element rather than chasing a phantom cause.</li>
<li><strong>Check third-party scripts</strong> loaded via <code>next/script</code> with <code>beforeInteractive</code> that might mutate the DOM before hydration completes.</li>
</ol>
<h4>Most likely root causes, ranked by frequency in real incidents</h4>
<ul>
<li><strong>Locale/timezone-dependent date or number formatting</strong> rendered without pinning a fixed locale/timezone on the server — by far the most common in international apps.</li>
<li><strong>Reading <code>window</code>/<code>localStorage</code>/<code>navigator</code> during initial render</strong> in code paths only some users hit (e.g. a feature that checks screen width before rendering).</li>
<li><strong>Browser extensions</strong> — very common, easy to misdiagnose as a code bug because it "only happens for some users."</li>
<li><strong>Non-deterministic IDs</strong> (e.g. <code>Math.random()</code> or a non-seeded UUID generator used for <code>key</code> or <code>id</code> attributes) computed independently on server and client.</li>
</ul>
<p><strong>Practical fix pattern:</strong> for anything genuinely different between server and client by design (a client-only widget, a timestamp meant to show local time), render a stable placeholder during SSR, then swap to the real value inside a <code>useEffect</code> after mount — this guarantees the first client render matches the server exactly, and the "real" content appears in a second, expected re-render rather than causing a hydration mismatch.</p>`, difficulty: 'hard', tags: ['hydration', 'debugging', 'production'] },
      { id: 'next-40', q: 'When would you NOT use Next.js? Give concrete scenarios where it is the wrong choice.', a: `<p>Next.js is an excellent default for content-driven and hybrid apps, but it's not universally the right tool — a senior engineer should be able to argue against their own favorite framework.</p>
<ul>
<li><strong>Pure, highly interactive SPAs with no SEO/SSR need</strong> (internal admin dashboards, complex data-grid tools, design tools like a Figma-style canvas app) — the entire value proposition of Next (SSR, streaming, file-based routing, RSC) is optimized for content delivery and mixed rendering needs. A tool like Vite + React Router (or even plain CRA-successor tooling) has less framework overhead, faster dev server rebuilds, and no need to reason about server/client component boundaries for an app that's 100% behind auth and 100% client-rendered anyway.</li>
<li><strong>Teams without Node.js server operational experience who need pure static hosting</strong> — if the entire site is genuinely static content, a simpler static site generator (Astro, plain Vite, even Eleventy) avoids the operational surface area of a Next server/serverless deployment, the caching-layer complexity (four caches!), and the App Router's learning curve, for no functional gain.</li>
<li><strong>Very small, simple apps/landing pages</strong> — a single marketing page doesn't need App Router, RSC, Middleware, or ISR; the cognitive overhead of Next's conventions can exceed the problem's actual complexity. Plain static HTML/CSS or a minimal templating tool is faster to build and reason about.</li>
<li><strong>Non-JS/TS backend-heavy teams</strong> — if your backend is primarily Python/Go/Java and the frontend team is small, introducing a full Node.js-based meta-framework with its own deployment model, caching semantics, and server runtime adds an entire second backend-like system to operate and keep patched/updated, when a simpler client-rendered app talking to the existing backend might suffice.</li>
<li><strong>Extreme control over caching/rendering internals</strong> — some teams with very specific, non-standard caching or edge logic requirements find Next's opinionated caching layers (especially pre-15's implicit caching) fight against what they're trying to do, and reach for a lower-level framework (Remix, or a custom Express/Fastify + React SSR setup) that exposes more direct control.</li>
<li><strong>Native mobile-first products</strong> — if the primary platform is React Native, sharing logic with a React Native codebase, a Next.js web layer, is possible, but teams optimizing purely for mobile often don't need or want a heavy web meta-framework at all in their stack.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest answer here isn't "Next is always great" — it's demonstrating that framework choice is a tradeoff against team size, operational maturity, actual SEO/SSR needs, and app shape, not a default reached for reflexively. Naming Astro/Remix/Vite as concrete alternatives (and being specific about which of Next's core value props — SSR, RSC, file routing, image/font optimization — you'd be giving up) signals real production experience rather than framework loyalty.</p>`, difficulty: 'medium', tags: ['architecture', 'tradeoffs', 'when-not-to-use'] }
    ]}
  ]
});
