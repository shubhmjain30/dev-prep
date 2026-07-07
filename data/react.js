window.QB = window.QB || [];
window.QB.push({
  id: 'react', title: 'React.js', icon: '⚛️', order: 5,
  sections: [
    { title: 'Core & Rendering Model', questions: [
      { id: 'react-1', q: 'What does JSX actually compile to? What is the difference between the old and new JSX transform?', a: `<p>JSX is syntactic sugar — the browser never sees it. A compiler (Babel or the TypeScript compiler) transforms it into plain function calls before the code ships.</p>
<h4>Classic transform</h4>
<p>Historically, JSX like <code>&lt;div className="a"&gt;{msg}&lt;/div&gt;</code> compiled to:</p>
<pre><code>React.createElement('div', { className: 'a' }, msg);</code></pre>
<p><code>createElement</code> returns a plain JS object (the "element") shaped roughly like <code>{ type: 'div', props: { className: 'a', children: msg }, key, ref }</code>. This meant every file using JSX had to <code>import React from 'react'</code> even if <code>React</code> was never referenced directly — the import existed purely so <code>React.createElement</code> resolved.</p>
<h4>New (automatic) transform — React 17+</h4>
<p>The compiler instead imports special functions from <code>react/jsx-runtime</code> and emits:</p>
<pre><code>import { jsx as _jsx } from 'react/jsx-runtime';
_jsx('div', { className: 'a', children: msg });</code></pre>
<p>Key differences: (1) no manual <code>React</code> import needed just for JSX; (2) <code>jsx()</code> takes props as a single object rather than variadic children args, which is a minor perf win and simplifies key handling (key is extracted separately from props so it can't leak into <code>props.key</code> ambiguity); (3) there's a separate <code>jsxDEV</code> in development that adds source location info for better error stack traces and the "Add debug info" experience in DevTools.</p>
<p>Either way, the output is still just objects — JSX itself has no runtime behavior; React's reconciler is what interprets these element objects. This is why you can write <code>const el = &lt;Foo /&gt;</code> and pass it around like data, store it in a variable, or return an array of elements — it's inert until rendered.</p>
<p><strong>Interview insight:</strong> a sharp follow-up is "why doesn't JSX support arbitrary statements like if/for?" — because it compiles to an *expression* (a function call), and function calls can't contain statements. That's why you use ternaries/<code>&amp;&amp;</code>/<code>.map()</code> inside JSX instead of if/for.</p>`, difficulty: 'easy', tags: ['jsx', 'compiler'] },
      { id: 'react-2', q: 'What is the virtual DOM? What is it not?', a: `<p>The virtual DOM (VDOM) is a lightweight in-memory representation of the UI — a tree of plain JavaScript objects (the elements produced by <code>createElement</code>/<code>jsx</code>) that mirrors the shape of the real DOM but carries none of its weight (no layout, style resolution, or browser APIs).</p>
<p>On every render, React builds a new element tree describing "what the UI should look like now." It then compares (diffs) this tree against the previous one and computes the minimal set of real DOM mutations needed, applying them in a single batch during the commit phase.</p>
<h4>What it is NOT</h4>
<ul>
<li><strong>Not inherently "fast."</strong> Diffing plus committing is often more total work than a hand-optimized imperative DOM update for a specific known case. The VDOM's value is developer ergonomics — you write declarative "what" code, not imperative "how to mutate" code — and it happens to enable batching and cross-platform rendering (React Native, react-three-fiber use the same reconciler with different renderers/hosts).</li>
<li><strong>Not a full DOM clone with all APIs.</strong> It's just <code>{type, props, key}</code> objects, not real nodes.</li>
<li><strong>Not the same thing as Fiber.</strong> The element tree is regenerated fresh every render; Fiber nodes are a persistent, mutable data structure that React reuses and updates across renders. Elements are lightweight and cheap to create; fibers are the internal scheduling unit that tracks state, effects, and priority.</li>
</ul>
<p>A useful mental model: <em>elements are descriptions, fibers are the stateful "instances" React uses to reconcile those descriptions over time, and the real DOM is the final, expensive-to-touch output.</em> React's whole design philosophy is minimizing the last one.</p>
<p><strong>Interview insight:</strong> candidates often claim "virtual DOM is always faster than direct DOM manipulation" — push back on this in an interview; the honest answer is "faster than naive full re-renders, and it trades a small diffing cost for predictability and batched, minimal commits," not a categorical speed guarantee over hand-tuned imperative code.</p>`, difficulty: 'easy', tags: ['virtual-dom', 'fundamentals'] },
      { id: 'react-3', q: "Explain React's reconciliation algorithm — what heuristics does it use to make diffing tractable?", a: `<p>A generic tree-diff algorithm is O(n³) in the number of nodes — far too slow for UI. React's reconciler instead uses two heuristics that reduce this to O(n), trading some correctness for speed (it can produce suboptimal or wrong-looking results if you fight the heuristics, which is why keys matter).</p>
<h4>Heuristic 1: Different element types produce different trees</h4>
<p>If the root element type changes between renders (e.g. <code>&lt;div&gt;</code> becomes <code>&lt;span&gt;</code>, or <code>&lt;ComponentA/&gt;</code> becomes <code>&lt;ComponentB/&gt;</code>), React does not try to diff the children — it tears down the old subtree entirely (unmounting components, running cleanup, destroying DOM nodes) and builds a brand new one from scratch. This is why swapping component types is expensive and why conditionally rendering different component types at the same position resets all state underneath.</p>
<h4>Heuristic 2: Keys identify stable identity across renders within a list</h4>
<p>When diffing a list of children, React by default matches children positionally (index 0 vs index 0, etc.) unless you provide a <code>key</code> prop. Keys tell React "this specific child is the same logical item across renders even if its position changed," enabling React to reorder/reuse existing DOM nodes and component state instead of destroying and recreating them.</p>
<h4>The algorithm, step by step for a given fiber</h4>
<ol>
<li>Compare <code>type</code> — if different, replace the subtree.</li>
<li>If same type, keep the underlying DOM node/component instance and just update changed props/attributes.</li>
<li>For host components (DOM elements), diff the props object and issue only the attribute/style updates that changed.</li>
<li>For children arrays, walk both lists; match by key (or index if no key) to decide insert/update/move/delete per child.</li>
<li>Recurse into children.</li>
</ol>
<p>This is a single top-down pass (not the exhaustive tree-edit-distance algorithm), which is what makes it O(n) instead of O(n³) — at the cost of missing some minimal-edit-distance optimizations a perfect diff might find (e.g. it won't detect that a subtree moved wholesale if the type differs, even if content is identical).</p>
<p><strong>Interview insight:</strong> being able to say "it's O(n) because of two specific heuristics, not because it's magic" separates candidates who've read source/blog posts from those who memorized "virtual DOM diffing is fast."</p>`, difficulty: 'medium', tags: ['reconciliation', 'diffing', 'algorithm'] },
      { id: 'react-4', q: 'Why do keys matter in lists, and what specifically goes wrong when you use array index as a key?', a: `<p>Keys give React a stable identity for each item in a list so it can correctly match old children to new children across renders — independent of position. Without correct keys (or with index-as-key when the list can reorder/filter/insert), React's positional diffing can mismatch items, causing three classes of bugs.</p>
<h4>1. Wrong state sticking to the wrong row</h4>
<p>Component state (via <code>useState</code>, uncontrolled input values, etc.) is associated with the fiber at a given position, not with "the data" conceptually. If you delete item 0 from a keyed-by-index list, React sees "index 0 still exists" and reuses that fiber's state for what is now logically item 1's data — an input the user typed into can end up displaying the wrong value, a checked checkbox can jump to a different row, an open accordion can appear on the wrong item.</p>
<h4>2. Unnecessary DOM mutation / lost transitions</h4>
<p>Reordering a list where every item shares the same index-derived key means React thinks every position "updated its content" rather than "moved," so it patches every DOM node's text/attrs instead of just moving nodes — worse performance and it breaks CSS transitions tied to DOM node identity (e.g. animating a reordering list).</p>
<h4>3. Broken focus/scroll/animation state</h4>
<p>Since the underlying DOM node isn't actually moved (just its content patched), focus outlines, video-playback position, or scroll position inside a list item can visibly "stay in place" instead of following the item.</p>
<h4>When index-as-key IS fine</h4>
<p>If the list is static (never reordered, filtered, or has items inserted/removed in the middle) and items have no internal state, index keys are harmless and avoid needing a synthetic ID.</p>
<h4>The fix</h4>
<p>Use a stable, unique identifier from the data itself (database id, UUID) — never an array index for dynamic lists, and never <code>Math.random()</code> (that defeats the purpose entirely since it changes every render, guaranteeing full remounts).</p>
<pre><code>{items.map(item =&gt; &lt;Row key={item.id} data={item} /&gt;)}</code></pre>
<p><strong>Interview insight:</strong> a strong answer connects this back to the reconciliation heuristics (react-3) rather than reciting "keys help React identify items" as a slogan — explain the *mechanism* (positional matching) and the *failure mode* (state attaches to fiber position, not data identity).</p>`, difficulty: 'easy', tags: ['keys', 'lists', 'reconciliation'] },
      { id: 'react-5', q: 'What is the difference between the render phase and the commit phase?', a: `<p>React 16+ splits work into two distinct phases with very different rules about what's safe to do.</p>
<h4>Render phase (a.k.a. "reconciliation")</h4>
<p>React calls your components (function bodies, or <code>render()</code> for class components) to figure out what changed. This phase:</p>
<ul>
<li>Is <strong>pure</strong> and must have no side effects — no DOM mutation, no network calls directly in the render body.</li>
<li>Can be <strong>paused, aborted, or restarted</strong> by React (concurrent rendering) — e.g. a higher-priority update can interrupt an in-progress low-priority render.</li>
<li>Can run <strong>more than once</strong> per commit in some cases (Strict Mode double-invoking in dev, or when React discards work and retries).</li>
<li>Produces a new work-in-progress fiber tree with the computed changes, but touches nothing visible yet.</li>
</ul>
<h4>Commit phase</h4>
<p>React takes the computed changes and actually applies them to the host environment (the real DOM). This phase:</p>
<ul>
<li>Is <strong>synchronous and cannot be interrupted</strong> — once commit starts, it runs to completion so the user never sees a half-updated UI.</li>
<li>Is where DOM mutations happen, where <code>ref.current</code> is attached/updated, and where lifecycle methods/effects tied to "after DOM update" run: <code>componentDidMount</code>/<code>componentDidUpdate</code>, and <strong>layout effects</strong> (<code>useLayoutEffect</code>) run synchronously right after mutations, before the browser paints.</li>
<li><strong>Passive effects</strong> (<code>useEffect</code>) are scheduled to run *after* the browser has painted, asynchronously — this is why <code>useEffect</code> doesn't block visual updates but <code>useLayoutEffect</code> can.</li>
</ul>
<h4>Why the split matters practically</h4>
<p>Because render can run multiple times or be thrown away, anything with side effects (analytics calls, mutating external variables, starting subscriptions) must live in an effect or event handler, never in the component body — otherwise it can fire extra times or fire for work that gets discarded, which is exactly what Strict Mode's double-invoke is designed to surface.</p>
<p><strong>Interview insight:</strong> mention that render "may not lead to a commit" (React can bail out or discard a render entirely under concurrent features) — this is the deepest reason side effects don't belong in the render body, beyond just "it's a rule."</p>`, difficulty: 'medium', tags: ['render-phase', 'commit-phase', 'internals'] },
      { id: 'react-6', q: 'What actually triggers a React re-render, and what does not?', a: `<h4>Triggers a re-render</h4>
<ul>
<li><strong>State change</strong> — calling a <code>useState</code>/<code>useReducer</code> setter with a new value (React compares with <code>Object.is</code> for <code>useState</code>; if the value is identical, React bails out and skips re-rendering that component, though it may still re-run in Strict Mode dev checks).</li>
<li><strong>Parent re-renders</strong> — by default, when a parent re-renders, <em>all</em> of its children re-render too, regardless of whether their props changed, unless the child is wrapped in <code>React.memo</code> (or is a class extending <code>PureComponent</code>).</li>
<li><strong>Context value changes</strong> — every component calling <code>useContext</code> for a provider whose value changed re-renders, even if that component doesn't use the specific changed field (if the value is an object created fresh each render).</li>
<li><strong>Force update</strong> — <code>forceUpdate()</code> in class components (rare, escape hatch).</li>
</ul>
<h4>Does NOT trigger a re-render</h4>
<ul>
<li>Mutating a ref's <code>.current</code> — refs are explicitly designed to hold mutable data across renders without triggering one.</li>
<li>Mutating an object/array in place and not creating a new reference — <code>state.push(x)</code> then calling the setter with the same reference does nothing, because React's bailout check is reference equality.</li>
<li>Props/state changing in a component that isn't currently mounted, or in a sibling subtree unrelated to the update.</li>
<li>Calling a state setter with the exact same primitive value it already holds (React bails out post-render-phase-check for functional components since React 18, or even pre-render in some paths).</li>
</ul>
<h4>Common misconception</h4>
<p>"Re-render" does not mean "the DOM updates." A component can re-render (its function body runs again) yet produce an identical element tree, in which case reconciliation determines there's nothing to commit — no real DOM mutation happens. Re-render = your function ran again; commit = the DOM actually changed. They're often conflated but are genuinely different phases (see react-5).</p>
<p><strong>Interview insight:</strong> a great follow-up demonstration is explaining why <code>&lt;Child /&gt;</code> passed as <code>children</code> from a grandparent doesn't re-render even when an intermediate parent re-renders due to its own local state — because the element for <code>&lt;Child/&gt;</code> was created once by the grandparent and passed down as a prop reference, so the intermediate component's re-render doesn't recreate that element; this is the basis of the "move state down / lift content up" performance pattern.</p>`, difficulty: 'easy', tags: ['re-render', 'fundamentals'] },
      { id: 'react-7', q: 'What is React Strict Mode, and why does it double-invoke functions in development?', a: `<p><code>&lt;React.StrictMode&gt;</code> is a development-only wrapper component that opts a subtree into extra checks designed to surface bugs before they hit production — it renders nothing itself and has zero effect on production builds.</p>
<h4>What it does</h4>
<ul>
<li><strong>Double-invokes</strong> component function bodies, <code>useState</code>/<code>useMemo</code>/<code>useReducer</code> initializer functions, and (in React 18+) effect setup+cleanup, all in development only.</li>
<li>Warns about legacy/unsafe lifecycle methods (<code>componentWillMount</code>, etc.) and deprecated APIs like string refs and the legacy context API.</li>
<li>Detects unexpected side effects by running things twice and checking outputs are consistent.</li>
</ul>
<h4>Why double-invoke effects specifically (React 18+)</h4>
<p>This simulates what will *actually* happen under concurrent features in the future (or already happens today with things like fast component remounts, offscreen/activity boundaries, or the browser bfcache-style reuse): a component can be <strong>unmounted and immediately remounted</strong> while preserving state. If your effect's cleanup function doesn't properly tear down what setup created (e.g. you subscribe to a WebSocket in <code>useEffect</code> but forget to close it in the cleanup, or you set up an interval without clearing it), double-invocation in dev will manifest as duplicate subscriptions, doubled network calls, or duplicated event listeners — bugs that would otherwise only appear intermittently in production under specific remount scenarios.</p>
<p>The sequence in dev is: <em>mount → run effect → run cleanup → run effect again</em>. If your effect is properly idempotent (cleanup fully undoes setup), the double run is invisible to the user and functionally harmless.</p>
<h4>What it doesn't do</h4>
<p>It does not run in production builds at all — <code>NODE_ENV !== 'development'</code> skips all of this, so it's purely a diagnostic tool, not a runtime behavior change for real users.</p>
<p><strong>Interview insight:</strong> if a candidate says "Strict Mode causes bugs by calling my API twice," the correct response is that Strict Mode *revealed* a pre-existing bug (missing/incorrect cleanup) rather than caused one — this is one of the most common React interview gotchas and shows whether someone understands effect cleanup semantics.</p>`, difficulty: 'medium', tags: ['strict-mode', 'development'] },
      { id: 'react-8', q: 'Controlled vs uncontrolled components — what is the tradeoff, and when would you choose each?', a: `<h4>Controlled</h4>
<p>The form element's value is driven entirely by React state — the DOM node has no memory of its own value; React is the single source of truth.</p>
<pre><code>const [value, setValue] = useState('');
&lt;input value={value} onChange={e =&gt; setValue(e.target.value)} /&gt;</code></pre>
<p>Every keystroke triggers a state update and a re-render. Benefits: you can validate/transform/reject input synchronously as it's typed, conditionally disable submit, mirror the value elsewhere in the UI instantly, and the value is always readable from state for other logic.</p>
<h4>Uncontrolled</h4>
<p>The DOM manages its own internal state; React reads the value imperatively via a ref only when needed (e.g. on submit).</p>
<pre><code>const inputRef = useRef(null);
&lt;input defaultValue="" ref={inputRef} /&gt;
// later: inputRef.current.value</code></pre>
<p>Benefits: no re-render on every keystroke (relevant for very large forms or low-power devices), simpler for "just grab it on submit" cases, easier integration with non-React code or file inputs (<code>&lt;input type="file"&gt;</code> is *always* uncontrolled since its value can't be set programmatically for security reasons).</p>
<h4>Tradeoffs table</h4>
<table><tr><th></th><th>Controlled</th><th>Uncontrolled</th></tr>
<tr><td>Source of truth</td><td>React state</td><td>DOM</td></tr>
<tr><td>Re-renders per keystroke</td><td>Yes</td><td>No</td></tr>
<tr><td>Instant validation</td><td>Easy</td><td>Requires manual event listeners</td></tr>
<tr><td>Performance at scale</td><td>Can lag on huge forms</td><td>Better</td></tr>
<tr><td>Testing/predictability</td><td>Easier (state is inspectable)</td><td>Harder</td></tr>
</table>
<p>In practice, most production forms use libraries like <strong>react-hook-form</strong>, which register uncontrolled inputs via refs but expose a controlled-feeling API — subscribing to value changes without forcing a re-render of the whole form on every keystroke. This gets the ergonomics of controlled forms with the performance of uncontrolled ones (see the forms question in the state-management section for more).</p>
<p><strong>Interview insight:</strong> the sharpest framing is "controlled vs uncontrolled is really about who owns state — React or the DOM — and that choice cascades into performance and validation-timing tradeoffs," rather than treating it as a binary style preference.</p>`, difficulty: 'easy', tags: ['forms', 'controlled-components'] },
      { id: 'react-9', q: 'What is "lifting state up," and how does it relate to composition vs inheritance in React?', a: `<p><strong>Lifting state up</strong> means moving state from a child component to their closest common ancestor when two or more sibling components need to share or stay in sync with that state. Instead of duplicating state in each child, the parent owns it and passes the value down as props plus a callback for children to request updates.</p>
<pre><code>function Parent() {
  const [value, setValue] = useState('');
  return (
    &lt;&gt;
      &lt;Input value={value} onChange={setValue} /&gt;
      &lt;Display value={value} /&gt;
    &lt;/&gt;
  );
}</code></pre>
<p>This is React's canonical answer to "how do siblings communicate" — data flows down via props, events flow up via callbacks; there's no sibling-to-sibling channel by design, which keeps data flow predictable (unidirectional).</p>
<h4>Composition over inheritance</h4>
<p>React explicitly favors composition: instead of building a class hierarchy (<code>SpecialButton extends Button extends Component</code>) to share behavior, you build components that accept other components as props/children and compose behavior by nesting.</p>
<pre><code>function Dialog({ title, children }) {
  return (
    &lt;div className="dialog"&gt;
      &lt;h2&gt;{title}&lt;/h2&gt;
      {children}
    &lt;/div&gt;
  );
}
// usage: &lt;Dialog title="Confirm"&gt;&lt;ConfirmBody /&gt;&lt;/Dialog&gt;</code></pre>
<p>The React team found no valid use case for component inheritance in years of internal usage — anything you'd reach for inheritance to solve (sharing UI, sharing non-UI logic) is better solved by composition (children/render props/slots) for UI sharing, and custom hooks for logic sharing. Inheritance couples components to a rigid hierarchy and makes overriding behavior implicit and hard to trace; composition keeps relationships explicit in the JSX tree, which you can see and reason about directly.</p>
<p><strong>Interview insight:</strong> connect the two ideas — lifting state up is itself a composition pattern (the parent "composes" behavior by owning shared state and injecting it into children), which is why React never needed a shared-state-via-inheritance mechanism the way some older UI frameworks did.</p>`, difficulty: 'easy', tags: ['composition', 'state-lifting'] },
      { id: 'react-10', q: 'What are Fragments and Portals for? How does event bubbling behave through a portal?', a: `<h4>Fragments</h4>
<p><code>&lt;&gt;...&lt;/&gt;</code> (shorthand for <code>&lt;React.Fragment&gt;</code>) lets a component return multiple children without adding an extra wrapper DOM node. This matters because JSX requires a single root element; before fragments existed, you were forced to wrap sibling elements in a <code>&lt;div&gt;</code>, which could break CSS layouts relying on direct-child selectors (flex/grid) or produce invalid HTML (e.g. wrapping <code>&lt;tr&gt;</code> elements in a <code>&lt;div&gt;</code> inside a <code>&lt;table&gt;</code>). The keyed form <code>&lt;React.Fragment key={id}&gt;</code> is needed when returning fragments from a <code>.map()</code> since the shorthand <code>&lt;&gt;&lt;/&gt;</code> can't take a key.</p>
<h4>Portals</h4>
<p><code>createPortal(children, domNode)</code> renders children into a DOM node that lives outside the parent component's DOM hierarchy — typically <code>document.body</code> — while keeping it inside the React component tree. This is the standard solution for modals, tooltips, and dropdowns that need to escape a parent's <code>overflow: hidden</code> or <code>z-index</code> stacking context, since they render to a different literal DOM location but are still normal React children as far as React is concerned.</p>
<pre><code>function Modal({ children }) {
  return createPortal(
    &lt;div className="modal"&gt;{children}&lt;/div&gt;,
    document.getElementById('modal-root')
  );
}</code></pre>
<h4>Event bubbling through portals</h4>
<p>This is the subtle, frequently-tested part: even though a portal's DOM node is physically elsewhere in the document, <strong>React events still bubble according to the React tree, not the DOM tree</strong>. If a portal's content is logically nested inside a parent component in JSX, a click inside the portal will bubble up and trigger the parent's <code>onClick</code> handler in React — even though in raw DOM terms the portal's node isn't a descendant of that parent's DOM node at all. This is because React's synthetic event system attaches one listener at the application root and tracks bubbling via the React fiber tree, not native DOM traversal.</p>
<p>Practical implication: a common modal bug is an outer component listening for "click outside to close" via a document-level click listener that also incidentally catches clicks *inside* the portal-rendered modal, because although the DOM is separate, the React-level bubbling still connects them — you typically need to check <code>event.target</code> against a ref rather than relying on stopPropagation assumptions based on DOM structure alone.</p>
<p><strong>Interview insight:</strong> stating "portals break out of the DOM tree but not the React tree" concisely is exactly the kind of precise, testable claim interviewers look for on this topic.</p>`, difficulty: 'medium', tags: ['fragments', 'portals', 'events'] }
    ]},
    { title: 'React Fiber & Internals', questions: [
      { id: 'react-11', q: 'What is Fiber? Why did React replace the old "stack reconciler" with it?', a: `<p>Fiber is React's reconciliation engine, introduced in React 16, and also the name for the core internal data structure it operates on — a plain JS object representing a unit of work for one component/element instance.</p>
<h4>The old stack reconciler's problem</h4>
<p>Pre-Fiber (React 15 and earlier), reconciliation was a synchronous, recursive walk of the tree using the native JS call stack. Once started, this recursion could not be paused — the JS call stack has no way to save "where you are" and yield control back to the browser mid-recursion. For large trees, this meant a single render could block the main thread for tens of milliseconds, causing dropped frames, janky animations, and unresponsive input — because layout, paint, and user input all had to wait for the entire recursive tree walk to finish.</p>
<h4>Fiber's fix: reify the call stack as data</h4>
<p>Fiber re-implements the recursive tree walk as an explicit, incremental linked-list traversal that lives in a data structure instead of the JS call stack. Each fiber node corresponds to a component/element and has pointers: <code>child</code> (first child), <code>sibling</code> (next sibling), and <code>return</code> (parent) — forming a linked-list-like tree that can be walked iteratively, one fiber at a time, in a loop that can stop after any unit of work and hand control back to the browser (e.g. to handle an input event or repaint), then resume later exactly where it left off.</p>
<h4>What a fiber stores</h4>
<p>Beyond tree pointers, each fiber holds: the component type, current props/state, the list of hooks (for function components), pending effects, priority/"lane" information, and a pointer to its <em>alternate</em> — the corresponding fiber from the other tree in the double-buffering scheme (see react-13).</p>
<h4>Why this enables everything else in modern React</h4>
<p>Because work is now a resumable, interruptible unit-by-unit walk rather than an atomic recursive call, React can: pause low-priority rendering to handle urgent updates (time slicing), assign different priorities to different updates (lanes), throw work away and restart it (Suspense, transitions), and split rendering from committing so a paused render never shows a half-finished screen.</p>
<p><strong>Interview insight:</strong> the crisp one-line answer is "Fiber turns the recursive call stack into an interruptible linked list so React can pause and resume rendering" — everything else (concurrent features, time slicing, priorities) is built on top of that one architectural change.</p>`, difficulty: 'hard', tags: ['fiber', 'internals', 'architecture'] },
      { id: 'react-12', q: 'Explain the Fiber work loop and time slicing / lanes-based priority.', a: `<p>The <strong>work loop</strong> is the function that walks the fiber tree one unit of work (one fiber) at a time, checking after each unit whether it should yield back to the browser.</p>
<pre><code>while (workInProgress !== null &amp;&amp; !shouldYield()) {
  workInProgress = performUnitOfWork(workInProgress);
}</code></pre>
<p><code>shouldYield()</code> asks the scheduler "has this render exceeded its time budget (roughly one frame, ~5ms slices historically) or is there higher-priority pending work?" If so, the loop exits and control returns to the browser's event loop, which can process input, run other scheduled callbacks, or paint — then React resumes the loop from where it stopped. This is <strong>time slicing</strong>: chopping a big render into small chunks so the main thread is never blocked for a whole tree's worth of work in one go.</p>
<h4>Lanes: how priority is represented</h4>
<p>React 18 replaced the older "expiration time" priority model with <strong>lanes</strong> — a bitmask (a 31-bit integer) where each bit represents a priority "lane." Multiple updates can be batched into the same lane, and lanes can be combined/compared efficiently with bitwise operations, which is much cheaper than comparing numeric timestamps and allows expressing "this update entangles with that one" relationships.</p>
<p>Rough priority tiers (from highest to lowest): <strong>SyncLane</strong> (discrete user input like clicks, handled synchronously), <strong>InputContinuousLane</strong> (drag, scroll), <strong>DefaultLane</strong> (normal <code>setState</code> calls, network responses), <strong>TransitionLanes</strong> (updates wrapped in <code>startTransition</code>, several available so multiple transitions can be tracked independently), and <strong>IdleLane</strong> (offscreen/background work).</p>
<h4>How this plays out</h4>
<p>If a transition-priority render is in progress and the user types into an input (sync priority), React will abandon or pause the in-progress low-priority work, handle the urgent update first (keeping typing responsive), and then re-render the transition update afterward — recomputing from scratch since the interrupted work-in-progress tree is discarded, not resumed from the interruption point. This is intentional: a render must correspond to one consistent snapshot of state, so partially-computed work under old props/state cannot simply be resumed once newer state exists.</p>
<p><strong>Interview insight:</strong> the interview trap is claiming "React can pause and resume rendering the same update" — it can pause and yield, but if a higher-priority update supersedes it, the lower-priority render is discarded and restarted, not resumed mid-way, because reconciliation must be based on one consistent set of props/state.</p>`, difficulty: 'hard', tags: ['fiber', 'lanes', 'scheduler', 'concurrent'] },
      { id: 'react-13', q: 'What is "double buffering" in React — the current tree vs the work-in-progress tree?', a: `<p>React maintains <strong>two</strong> fiber trees simultaneously, borrowing the double-buffering technique from graphics rendering (where you draw the next frame to an off-screen buffer, then swap it in atomically once complete, so the user never sees a half-drawn frame).</p>
<ul>
<li><strong><code>current</code> tree:</strong> reflects what's currently committed and visible on screen. This is what the browser's real DOM matches right now.</li>
<li><strong><code>workInProgress</code> tree:</strong> built during the render phase, representing the *next* state of the UI being computed. It's constructed by cloning fibers from the <code>current</code> tree (via <code>createWorkInProgress</code>) and reusing as much of the old fiber's fields as possible to minimize allocation.</li>
</ul>
<p>Each fiber has an <code>alternate</code> pointer linking it to its counterpart in the other tree — <code>currentFiber.alternate === workInProgressFiber</code> and vice versa. There are never more than two versions of a given fiber alive at once; React ping-pongs between them, reusing the "old current" object as the next workInProgress on the following render rather than allocating fresh objects every time (a garbage-collection optimization).</p>
<h4>Why this design</h4>
<p>Because rendering (building the workInProgress tree) can be paused, aborted, and restarted at will (see react-12), it must never touch or corrupt the <code>current</code> tree — the one thing actually driving what the user sees. By building entirely separate objects and only swapping the root pointer (<code>root.current = workInProgressRoot</code>) atomically at the end of the commit phase, React guarantees the UI is always either the old complete state or the new complete state — never a partially-mutated hybrid, even if rendering was interrupted and restarted multiple times along the way.</p>
<p>This same mechanism is also how React implements features like reverting a Suspense boundary to its previous content if a new render suspends — the current tree is still fully intact and can simply keep being displayed while the workInProgress tree for the new attempt is thrown away.</p>
<p><strong>Interview insight:</strong> connecting double buffering to "why concurrent rendering doesn't show a torn or half-updated UI" is the key insight — the trees are decoupled precisely so the in-progress (possibly abandoned) work can never leak into what's on screen.</p>`, difficulty: 'hard', tags: ['fiber', 'internals', 'double-buffering'] },
      { id: 'react-14', q: 'How are hooks stored internally? Why do the Rules of Hooks (no conditionals/loops, only call at top level) exist?', a: `<p>Each fiber for a function component holds a <strong>linked list</strong> of "hook" objects in its <code>memoizedState</code> field. Every call to <code>useState</code>, <code>useEffect</code>, <code>useRef</code>, etc. inside that component appends one node to this list, in the exact order those hooks are called. There is no key, name, or identifier tying a hook call to its data — the <em>only</em> thing associating <code>useState(0)</code> on line 3 with its stored value is that it's the 3rd hook call during that render, matched by position/call order against the same fiber's hook list from the previous render.</p>
<pre><code>// simplified internal shape
{ memoizedState: value, queue: updateQueue, next: nextHookNode }</code></pre>
<h4>Why this forces the Rules of Hooks</h4>
<p>Because matching is purely positional, if the number or order of hook calls changes between renders, React reads the wrong node's state for a given call — hook #2 might return what used to be hook #3's value.</p>
<pre><code>// BROKEN — conditional hook call
if (isLoggedIn) {
  const [user, setUser] = useState(null); // hook #2 only sometimes
}
const [count, setCount] = useState(0); // hook #2 or #3 depending on above!</code></pre>
<p>If <code>isLoggedIn</code> flips between renders, the position of the <code>count</code> hook shifts in the list, so React attaches the wrong stored state to it — corrupting state silently or throwing "Rendered more hooks than during the previous render."</p>
<h4>The two rules, restated in terms of the mechanism</h4>
<ul>
<li><strong>Only call hooks at the top level</strong> (not inside conditionals, loops, or nested functions) — guarantees the same number of hooks are called, in the same order, on every render for a given component, keeping positional matching valid.</li>
<li><strong>Only call hooks from React function components or custom hooks</strong> — ensures hooks are always invoked in the context of a fiber that has a hook list to append to/read from; calling from a regular function means there's no fiber and no render cycle to associate state with.</li>
</ul>
<p>This is also exactly why custom hooks can freely call other hooks internally — each component's hook list is flat and per-fiber, so a custom hook's internal <code>useState</code> calls just become more entries in the *calling* component's single linked list, in call order.</p>
<p><strong>Interview insight:</strong> if you can explain "positional linked list on the fiber" as the mechanism, you can derive every hooks rule from first principles instead of memorizing an ESLint rule — this is one of the highest-signal internals questions in a React interview.</p>`, difficulty: 'hard', tags: ['hooks', 'fiber', 'internals'] },
      { id: 'react-15', q: "What is automatic batching in React 18, and how is it different from React 17's batching behavior?", a: `<p><strong>Batching</strong> means grouping multiple state updates into a single re-render + commit, instead of re-rendering once per <code>setState</code> call — critical for both performance and consistency (avoiding showing intermediate, half-updated states).</p>
<h4>React 17 and earlier: batching only inside React event handlers</h4>
<pre><code>function handleClick() {
  setCount(c =&gt; c + 1);
  setFlag(f =&gt; !f);
  // React 17: batched into ONE re-render (inside a React event handler)
}

fetch('/api').then(() =&gt; {
  setCount(c =&gt; c + 1);
  setFlag(f =&gt; !f);
  // React 17: NOT batched — TWO separate re-renders,
  // because this runs outside React's event handling (in a promise callback)
});</code></pre>
<p>Updates inside promises, <code>setTimeout</code>, native DOM event listeners, or any callback not directly triggered by a React-managed synthetic event were each flushed synchronously and separately in React 17.</p>
<h4>React 18: automatic batching everywhere</h4>
<p>With <code>createRoot</code> (the new React 18 root API), React batches state updates regardless of where they originate — event handlers, promises, <code>setTimeout</code>, native event listeners, and anywhere else — collapsing them into a single re-render. This is enabled purely by opting into the new root API; apps still using the legacy <code>ReactDOM.render</code> keep the old React 17 batching behavior even on React 18.</p>
<h4>Escape hatch: flushSync</h4>
<p>When you deliberately need a synchronous, unbatched update — e.g. you need the DOM to reflect a change immediately before measuring it (like scrolling to a newly added list item) — wrap the update in <code>flushSync</code>:</p>
<pre><code>import { flushSync } from 'react-dom';
flushSync(() =&gt; {
  setCount(c =&gt; c + 1);
});
// DOM is guaranteed updated synchronously here
readSomeLayoutValue();</code></pre>
<p><code>flushSync</code> forces React to flush and commit before returning, bypassing batching for that specific update — use it sparingly since it defeats the performance benefits and can cause extra layout thrashing if overused.</p>
<p><strong>Interview insight:</strong> the classic trick question is "if I call <code>setCount</code> twice in a row with the same value, does it re-render twice?" — the answer combines batching (one render pass) with the <code>Object.is</code> bailout (if the final computed value equals the current state, React skips the render for functional updates checked at the end of the batch).</p>`, difficulty: 'easy', tags: ['batching', 'react-18', 'flushSync'] }
    ]},
    { title: 'Hooks in Depth', questions: [
      { id: 'react-16', q: 'Explain useState functional updates and lazy initialization — when do you need each?', a: `<h4>Functional updates</h4>
<p><code>setState(newValue)</code> vs <code>setState(prev =&gt; newValue)</code> matter whenever the next state depends on the previous state and multiple updates might be batched or queued before a re-render happens.</p>
<pre><code>// BROKEN if called multiple times before re-render (e.g. in a loop or batched handler)
setCount(count + 1);
setCount(count + 1);
setCount(count + 1);
// count is stale — all three read the SAME closed-over value; result: +1, not +3

// CORRECT — each updater receives the latest queued value
setCount(c =&gt; c + 1);
setCount(c =&gt; c + 1);
setCount(c =&gt; c + 1);
// result: +3</code></pre>
<p>React queues state updates and processes them in order at the end of a batch. Direct-value updates (<code>setCount(count + 1)</code>) all close over the same <code>count</code> from the render that scheduled them, so redundant calls collapse. Functional updates instead receive the result of the previous updater in the queue, so they compose correctly — this is essential inside event handlers that call a setter multiple times, and especially inside <code>setInterval</code>/<code>setTimeout</code> callbacks and effects where the closure would otherwise capture a stale value (see react-17 on stale closures).</p>
<h4>Lazy initialization</h4>
<p><code>useState(initialValue)</code> re-evaluates <code>initialValue</code> on every single render (the expression is computed even though React only uses it on the first render) — expensive if it involves heavy computation like parsing localStorage, filtering a big array, or building an initial data structure.</p>
<pre><code>// BAD — expensiveComputation() runs on EVERY render, result discarded after the first
const [data, setData] = useState(expensiveComputation());

// GOOD — lazy initializer: React calls this function ONLY on the first render
const [data, setData] = useState(() =&gt; expensiveComputation());</code></pre>
<p>Passing a function instead of a value tells React "only call this once, to compute the initial state" — on every subsequent render, React ignores the argument entirely and returns the already-stored state, so the function is never invoked again.</p>
<p><strong>Interview insight:</strong> a strong candidate will note both are about avoiding stale/wasted computation from the *same* root cause — closures capturing a fixed value at render time — and will spontaneously mention that <code>useReducer</code>'s initializer (third-argument lazy init) works the same way for the same reason.</p>`, difficulty: 'easy', tags: ['useState', 'hooks'] },
      { id: 'react-17', q: 'What is a "stale closure" bug in React, and how does it typically show up with useEffect or event handlers?', a: `<p>A stale closure happens when a function (an effect callback, event handler, or timer callback) captures a variable from a particular render's scope, and that variable's value used inside the callback never updates even though the component re-rendered with new state afterward — because closures capture the *specific* value bound at the time the function was created, not a live reference to "current state."</p>
<pre><code>function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() =&gt; {
    const id = setInterval(() =&gt; {
      console.log(count); // always logs 0 — the closure from the FIRST render
      setCount(count + 1); // always sets to 1, repeatedly
    }, 1000);
    return () =&gt; clearInterval(id);
  }, []); // empty deps: effect runs once, closes over count=0 forever
}</code></pre>
<p>Because the effect has an empty dependency array, it runs exactly once, and the <code>count</code> variable inside its closure is permanently bound to <code>0</code> from that first render — subsequent re-renders create new closures for the component body, but the interval callback keeps referencing the old one.</p>
<h4>Fixes</h4>
<ul>
<li><strong>Functional updates</strong> — <code>setCount(c =&gt; c + 1)</code> reads the latest state at update time rather than relying on the closed-over variable, sidestepping the staleness entirely for the write side.</li>
<li><strong>Correct dependency array</strong> — include <code>count</code> in the deps so the effect re-runs (tearing down the old interval, creating a new one that closes over the fresh value) whenever it changes. The <code>eslint-plugin-react-hooks</code> exhaustive-deps rule exists specifically to catch this class of bug.</li>
<li><strong>Refs for "latest value without re-running effect"</strong> — store the value in a ref (<code>useRef</code>) updated every render, and read <code>ref.current</code> inside the callback; this avoids re-triggering the effect while still seeing fresh data (used internally by many custom hook implementations, e.g. <code>useEventCallback</code> patterns).</li>
</ul>
<p>Stale closures also bite in async data-fetching handlers (a fetch started with an old filter value resolves and overwrites newer results — see the race-condition question) and in event handlers passed down memoized with <code>useCallback</code> and an incomplete dependency array.</p>
<p><strong>Interview insight:</strong> being able to name the root cause precisely — "the callback closes over the render's variable bindings, not a mutable reference to current state" — rather than vaguely saying "React didn't update in time" shows real understanding of JS closures plus React's render model.</p>`, difficulty: 'medium', tags: ['useEffect', 'closures', 'stale-state'] },
      { id: 'react-18', q: 'Explain useEffect dependency semantics and cleanup timing in detail.', a: `<h4>When effects run</h4>
<p><code>useEffect(fn, deps)</code> runs <code>fn</code> after the browser has painted the committed DOM changes — asynchronously, so it never blocks visual updates. The <code>deps</code> array controls whether it re-runs:</p>
<ul>
<li><strong>No deps array</strong> — runs after every render, no exceptions.</li>
<li><strong><code>[]</code></strong> — runs once after the initial mount only (assuming Strict Mode's dev double-invoke aside).</li>
<li><strong><code>[a, b]</code></strong> — runs after mount, and again after any render where <code>a</code> or <code>b</code> differs from its previous value, compared via <code>Object.is</code>.</li>
</ul>
<h4>Cleanup timing</h4>
<p>If <code>fn</code> returns a function, React treats it as cleanup and calls it: (1) right before the effect re-runs due to a dependency change, and (2) when the component unmounts. Crucially, cleanup for the *previous* run happens before the setup for the *next* run — React never runs two "live" copies of the same effect simultaneously.</p>
<pre><code>useEffect(() =&gt; {
  const controller = new AbortController();
  fetch(\`/api/user/\${id}\`, { signal: controller.signal })
    .then(r =&gt; r.json())
    .then(setUser);
  return () =&gt; controller.abort(); // cleanup: cancel in-flight request
}, [id]);</code></pre>
<p>Here, if <code>id</code> changes rapidly (e.g. the user clicks through a list quickly), each change first calls the previous cleanup (aborting the stale request) before starting the new fetch — this is the correct pattern for avoiding race conditions in data fetching (see react-19).</p>
<h4>Common mistakes</h4>
<ul>
<li><strong>Missing dependencies</strong> — omitting a value the effect reads causes stale closures (react-17). The exhaustive-deps ESLint rule flags this, and disabling it without understanding why is a common source of production bugs.</li>
<li><strong>Object/array/function literals as deps</strong> — <code>{ id }</code> or <code>() =&gt; {}</code> created fresh every render are never <code>Object.is</code>-equal to the previous render's version, causing the effect to re-run every render regardless of whether the "real" underlying data changed. Fix with <code>useMemo</code>/<code>useCallback</code>, or depend on primitive fields instead (<code>[obj.id]</code> not <code>[obj]</code>).</li>
<li><strong>Using useEffect to derive state from props</strong> — if you can compute a value directly during render, do that instead of syncing it into state via an effect; this avoids an extra render pass and a whole class of synchronization bugs (React docs call this "You Might Not Need an Effect").</li>
<li><strong>Forgetting cleanup for subscriptions/timers/listeners</strong> — causes leaks and duplicate handlers on remount, exactly what Strict Mode's double-invoke in dev is designed to catch.</li>
</ul>
<p><strong>Interview insight:</strong> a senior-level distinction is knowing effects are for <em>synchronizing with external systems</em> (DOM APIs, subscriptions, network, third-party widgets) — not a general-purpose "run this when something changes" hook for pure computation, which is a mental model shift the React docs pushed hard in recent years.</p>`, difficulty: 'medium', tags: ['useEffect', 'hooks', 'dependencies'] },
      { id: 'react-19', q: 'How do race conditions happen in data fetching with useEffect, and how do you fix them?', a: `<p>A race condition occurs when multiple asynchronous requests are in flight and they resolve <strong>out of order</strong> — a newer request's response arrives before an older one, but the older one finishes last and overwrites the newer, correct result with stale data.</p>
<pre><code>function Search({ query }) {
  const [results, setResults] = useState([]);
  useEffect(() =&gt; {
    fetch(\`/search?q=\${query}\`)
      .then(r =&gt; r.json())
      .then(setResults); // BUG: no guard against stale responses
  }, [query]);
}</code></pre>
<p>If the user types "re" then quickly "react", two requests fire. If the "re" request (returning broader, less relevant results) happens to resolve *after* the "react" request due to network variance, <code>setResults</code> is called last with the wrong, stale data — the UI shows results for a query the user no longer has typed.</p>
<h4>Fix 1 — cleanup flag (ignore stale responses)</h4>
<pre><code>useEffect(() =&gt; {
  let ignore = false;
  fetch(\`/search?q=\${query}\`)
    .then(r =&gt; r.json())
    .then(data =&gt; { if (!ignore) setResults(data); });
  return () =&gt; { ignore = true; }; // marks THIS effect's response as stale
}, [query]);</code></pre>
<p>When <code>query</code> changes, cleanup runs first, flipping <code>ignore</code> to true for the in-flight request from the previous render — so even if it resolves later, its <code>.then</code> callback checks the flag and discards the result. This is the pattern recommended directly in the React docs for effects that fetch data without a library.</p>
<h4>Fix 2 — AbortController (also frees up network/server resources)</h4>
<pre><code>useEffect(() =&gt; {
  const controller = new AbortController();
  fetch(\`/search?q=\${query}\`, { signal: controller.signal })
    .then(r =&gt; r.json())
    .then(setResults)
    .catch(err =&gt; { if (err.name !== 'AbortError') throw err; });
  return () =&gt; controller.abort();
}, [query]);</code></pre>
<p>This additionally cancels the actual network request instead of just ignoring its result, which is strictly better when the backend/browser supports it.</p>
<h4>Fix 3 — let a data-fetching library handle it</h4>
<p>React Query, SWR, and RTK Query all handle request de-duplication, cancellation, and out-of-order response guarding internally, keyed by the query key — this is one of the strongest arguments for not hand-rolling fetch-in-useEffect for anything beyond a toy example.</p>
<p><strong>Interview insight:</strong> mentioning that React 19's <code>use()</code> hook plus Suspense, or a proper server-state library, eliminates this entire bug class by design shows awareness of where the ecosystem has moved, not just how to patch the old pattern.</p>`, difficulty: 'hard', tags: ['useEffect', 'data-fetching', 'race-condition'] },
      { id: 'react-20', q: 'What is the difference between useEffect, useLayoutEffect, and useInsertionEffect?', a: `<p>All three schedule a callback tied to the commit lifecycle, but they differ in exactly *when* they fire relative to the browser painting — which determines what each is appropriate for.</p>
<table><tr><th>Hook</th><th>Timing</th><th>Blocks paint?</th><th>Typical use</th></tr>
<tr><td><code>useInsertionEffect</code></td><td>Before DOM mutations are even applied for style-related work</td><td>Yes (but should do minimal work)</td><td>CSS-in-JS libraries injecting <code>&lt;style&gt;</code> tags before layout is read</td></tr>
<tr><td><code>useLayoutEffect</code></td><td>Synchronously, immediately after DOM mutations, before the browser paints</td><td>Yes</td><td>Reading layout (<code>getBoundingClientRect</code>) and synchronously adjusting DOM/state before the user sees a flicker</td></tr>
<tr><td><code>useEffect</code></td><td>Asynchronously, after the browser has painted</td><td>No</td><td>Data fetching, subscriptions, analytics, anything not visually blocking</td></tr>
</table>
<h4>Why useLayoutEffect exists</h4>
<p>If you need to measure the DOM (e.g. get an element's height to position a tooltip) and then synchronously apply a state change based on that measurement, using regular <code>useEffect</code> would let the browser paint the *unadjusted* layout first, causing a visible flicker before the corrected layout appears on the next paint. <code>useLayoutEffect</code> runs before that first paint, so the correction is invisible to the user.</p>
<pre><code>useLayoutEffect(() =&gt; {
  const { height } = ref.current.getBoundingClientRect();
  setTooltipOffset(height); // applied before paint — no flicker
}, []);</code></pre>
<p>The tradeoff: because it's synchronous and blocks painting, heavy work in <code>useLayoutEffect</code> directly delays the frame — overusing it hurts perceived performance, which is why <code>useEffect</code> is the default recommendation unless you specifically need pre-paint layout reads/writes.</p>
<h4>Why useInsertionEffect exists</h4>
<p>Added specifically for CSS-in-JS library authors (Emotion, styled-components) to inject dynamic <code>&lt;style&gt;</code> rules into the DOM *before* <code>useLayoutEffect</code> callbacks run and before layout is read — otherwise, injecting styles inside <code>useLayoutEffect</code> could invalidate layout that a sibling's <code>useLayoutEffect</code> already read, causing extra layout thrashing. Application code essentially never needs this hook directly.</p>
<h4>SSR caveat</h4>
<p><code>useLayoutEffect</code> does nothing useful on the server (no DOM to measure) and React warns if used in an SSR context without a client-only guard, since it can't run during server rendering — a common reason libraries expose a <code>useIsomorphicLayoutEffect</code> that falls back to <code>useEffect</code> when <code>window</code> is undefined.</p>
<p><strong>Interview insight:</strong> the crisp differentiator to state is "these all answer 'when does my code run relative to the browser painting the screen' — insertion effect before mutations, layout effect after mutations but before paint, and passive effect after paint," ordered exactly by how early/blocking they are.</p>`, difficulty: 'medium', tags: ['useEffect', 'useLayoutEffect', 'hooks'] },
      { id: 'react-21', q: 'useRef vs useState — when do you reach for a ref instead of state, and what is a callback ref?', a: `<h4>Core difference</h4>
<table><tr><th></th><th>useState</th><th>useRef</th></tr>
<tr><td>Triggers re-render on change</td><td>Yes</td><td>No</td></tr>
<tr><td>Value persists across renders</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Mutable synchronously (no batching)</td><td>No (goes through setter/queue)</td><td>Yes (<code>ref.current = x</code> is immediate)</td></tr>
<tr><td>Read during render is safe/expected</td><td>Yes</td><td>Discouraged (can be stale/inconsistent under concurrent rendering)</td></tr>
</table>
<h4>When to use a ref instead of state</h4>
<ul>
<li>Holding a mutable value that the component needs to remember but that should <em>never</em> cause a re-render on its own — e.g. a timer ID to clear later, a previous value for comparison, a mutable "instance variable" equivalent to what a class component would put on <code>this</code>.</li>
<li>Accessing/imperatively manipulating a DOM node directly — focusing an input, measuring dimensions, integrating an imperative third-party library (a charting library, a map widget) that needs a real DOM node handle.</li>
<li>Storing the latest value of a prop/state for use inside a callback without forcing that callback's closure to update (a common way to dodge stale closures without adding a dependency that would re-trigger an effect).</li>
</ul>
<h4>Callback refs</h4>
<p>Instead of passing a ref object to the <code>ref</code> prop, you can pass a function; React calls it with the DOM node when it's attached, and with <code>null</code> when detached/unmounted.</p>
<pre><code>&lt;div ref={node =&gt; {
  if (node) {
    // mount: node is the DOM element
    observerRef.current = new ResizeObserver(cb);
    observerRef.current.observe(node);
  }
}} /&gt;</code></pre>
<p>Callback refs are useful when you need to run logic exactly at attach/detach time — e.g. setting up a <code>ResizeObserver</code>/<code>IntersectionObserver</code> on a specific node, or measuring a node the instant it mounts, which a plain <code>useEffect</code> reading <code>ref.current</code> can miss timing subtleties on (an inline arrow function passed as a callback ref runs on every render since it's a new function reference each time, so for stability wrap it in <code>useCallback</code> if the attach/detach logic is nontrivial).</p>
<p><strong>Interview insight:</strong> the single sentence that captures this well: "state is for anything the UI needs to react to; refs are for anything you need to remember or reach into the DOM for, without React caring."</p>`, difficulty: 'easy', tags: ['useRef', 'useState', 'hooks'] },
      { id: 'react-22', q: 'When does useMemo/useCallback actually help performance, and when is it wasted or even harmful?', a: `<h4>What they do</h4>
<p><code>useMemo(fn, deps)</code> caches the *result* of calling <code>fn</code> across renders, recomputing only when deps change. <code>useCallback(fn, deps)</code> caches the function *reference* itself (equivalent to <code>useMemo(() =&gt; fn, deps)</code>).</p>
<h4>When they help</h4>
<ul>
<li><strong>Expensive computation</strong> — filtering/sorting/transforming large arrays, heavy math — where recomputing on every render would be measurably slow.</li>
<li><strong>Referential stability for dependency arrays</strong> — if a value/function is a dependency of another hook (<code>useEffect</code>, another <code>useMemo</code>), memoizing it prevents that hook from re-running every render just because a new object/function reference was created.</li>
<li><strong>Preventing child re-renders through React.memo</strong> — if a child is wrapped in <code>React.memo</code> and receives a function or object prop, that prop must be referentially stable (via <code>useCallback</code>/<code>useMemo</code>) or the memoization is defeated, since a new reference every render always fails the shallow-equality check.</li>
</ul>
<h4>When they're wasted (or harmful)</h4>
<ul>
<li><strong>Cheap computations</strong> — memoizing <code>a + b</code> or a short string concatenation costs more (the memoization bookkeeping, dependency comparison, cache storage) than just recomputing it; the overhead of <code>useMemo</code> itself is not free.</li>
<li><strong>No downstream consumer that cares about referential identity</strong> — if the value/function is only used in JSX directly (not passed to a memoized child or a dependency array), memoizing it does nothing for performance since the component re-renders anyway regardless of whether that one value's reference is stable.</li>
<li><strong>Over-memoizing hurts readability and adds cognitive/maintenance overhead</strong> — every <code>useMemo</code>/<code>useCallback</code> is a dependency array that must be kept correct, and an incorrect dependency array is one of the most common sources of subtle bugs (stale values in the memoized result).</li>
<li><strong>React's own bailout is often enough</strong> — for cheap components, letting React re-render and re-diff is frequently faster in total than the memoization machinery, especially since React re-render for a component whose output is unchanged just does a cheap diff that produces no DOM mutation anyway.</li>
</ul>
<h4>How to decide, practically</h4>
<p>Profile first (React DevTools Profiler). Default to *not* memoizing; add <code>useMemo</code>/<code>useCallback</code> when you have evidence of an actual expensive computation or a measured re-render cascade through <code>React.memo</code> boundaries that memoization would fix. React 19's Compiler (react-31) is designed to auto-insert this memoization so hand-written <code>useMemo</code>/<code>useCallback</code> becomes largely unnecessary going forward.</p>
<p><strong>Interview insight:</strong> the strongest signal answer explicitly says "memoization is a tradeoff between compute-time cost and memory/comparison cost, not a free performance button" — interviewers specifically probe for candidates who sprinkle <code>useCallback</code> everywhere without understanding when it's a net negative.</p>`, difficulty: 'medium', tags: ['useMemo', 'useCallback', 'performance'] },
      { id: 'react-23', q: 'How does useContext trigger re-renders, and how do you avoid unnecessary re-renders from context?', a: `<p>Every component that calls <code>useContext(MyContext)</code> subscribes to that context's Provider. Whenever the Provider's <code>value</code> prop changes (compared via <code>Object.is</code>), <strong>every</strong> subscribed consumer re-renders — regardless of whether the specific piece of data that consumer actually reads from the context object changed. Context has no built-in selector mechanism; it's all-or-nothing per Provider value.</p>
<h4>The classic pitfall</h4>
<pre><code>function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('light');
  // BAD: new object literal every render — even if only theme changed,
  // EVERY consumer of AppContext re-renders because the value reference is new
  return (
    &lt;AppContext.Provider value={{ user, theme, setUser, setTheme }}&gt;
      &lt;Rest /&gt;
    &lt;/AppContext.Provider&gt;
  );
}</code></pre>
<p>Even without the "new object every render" issue, a component consuming <code>{ user, theme }</code> just to read <code>theme</code> still re-renders when <code>user</code> changes, because it's subscribed to the *whole* value, not a slice of it.</p>
<h4>Mitigations</h4>
<ul>
<li><strong>Split contexts by concern/update frequency</strong> — separate <code>UserContext</code> and <code>ThemeContext</code> so a component only re-renders when the data it actually cares about changes.</li>
<li><strong>Memoize the value object</strong> — wrap the provider value in <code>useMemo</code> so identical renders don't produce a new reference, avoiding re-renders triggered purely by object identity churn (though this doesn't solve the "reads unrelated field" problem, only the "same data, new reference" problem).</li>
<li><strong>Split state and dispatch into separate contexts</strong> — components that only need to *trigger* updates (via a dispatch function or setter) can subscribe to a context whose value never changes, so they never re-render due to context regardless of how often the actual state changes.</li>
<li><strong>Use a selector-based state library</strong> (Zustand, Jotai, Redux with <code>useSelector</code>) when re-render granularity really matters — these implement fine-grained subscriptions so a component only re-renders when the specific slice it reads actually changes, which plain Context cannot do without extra machinery.</li>
<li><strong>Push state down / wrap in React.memo</strong> — combine with memoized children below the provider so a context change still causes the direct consumer to re-render, but doesn't cascade into unrelated memoized descendants that don't consume that context.</li>
</ul>
<p><strong>Interview insight:</strong> the line "Context is a dependency-injection mechanism for avoiding prop drilling, not a reactive state-management/store solution with selectors" is the crux distinction interviewers want to hear — it's why Context-heavy apps at scale often introduce Zustand/Redux/Jotai specifically for the selector capability.</p>`, difficulty: 'medium', tags: ['useContext', 'context', 're-render'] },
      { id: 'react-24', q: "useReducer vs useState — when do you reach for useReducer, and how does it relate to Redux's design?", a: `<p><code>useReducer(reducer, initialState)</code> manages state via a pure function <code>(state, action) =&gt; newState</code> instead of direct setter calls — it's <code>useState</code> generalized to arbitrarily complex state-transition logic.</p>
<h4>When useReducer is the better choice</h4>
<ul>
<li><strong>Multiple sub-values that change together / depend on each other</strong> — e.g. a form with fields, validation errors, and submission status that all need to update consistently in response to one event; a reducer expresses this as one atomic transition instead of several separate <code>setX</code> calls that could get out of sync or trigger extra intermediate renders.</li>
<li><strong>Next state depends on complex logic based on previous state</strong> — reducers centralize the "how does this state change" logic in one testable, pure function rather than scattering it across many event handlers.</li>
<li><strong>You want to pass "dispatch" down instead of many individual setters</strong> — <code>dispatch</code> is referentially stable across renders (React guarantees it), so passing it deep via props or context never causes re-renders due to identity changes, unlike passing several inline setter-wrapping callbacks.</li>
<li><strong>Testability</strong> — a reducer is a pure function you can unit test directly with <code>(state, action) =&gt; expectedState</code> assertions, with no React rendering involved at all.</li>
</ul>
<h4>Relation to Redux</h4>
<p><code>useReducer</code> is literally the same mental model as Redux, scoped to one component instead of a whole app: actions are plain objects describing "what happened," the reducer is a pure function computing the next state, and dispatch is the only way to trigger a transition. Redux essentially lifts this pattern to a single global store shared across the entire component tree, adds middleware (for side effects like async actions), and adds devtools (time-travel debugging via serializable action logs). Understanding <code>useReducer</code> deeply is genuinely transferable — anyone who understands local reducers understands Redux's core loop already; the added complexity in Redux is store architecture, middleware, and ecosystem tooling, not the state-transition concept itself.</p>
<pre><code>function reducer(state, action) {
  switch (action.type) {
    case 'increment': return { ...state, count: state.count + 1 };
    case 'reset': return { ...state, count: 0 };
    default: throw new Error('Unknown action: ' + action.type);
  }
}
const [state, dispatch] = useReducer(reducer, { count: 0 });</code></pre>
<p><strong>Interview insight:</strong> mentioning that <code>useReducer</code>'s third argument (lazy init function) mirrors <code>useState</code>'s lazy initializer, and that combining <code>useReducer</code> with Context is the classic "roll your own lightweight Redux" pattern for small-to-medium apps, shows you understand the design lineage rather than treating these as unrelated APIs.</p>`, difficulty: 'medium', tags: ['useReducer', 'hooks', 'redux'] },
      { id: 'react-25', q: 'What problem does useSyncExternalStore solve? What is "tearing" in concurrent rendering?', a: `<p><code>useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)</code> is the official, safe way for a component to read and subscribe to state that lives *outside* React (a third-party store like Redux, a browser API like <code>window.innerWidth</code>, or any external mutable data source) without risking inconsistency under React 18's concurrent rendering.</p>
<h4>What is tearing?</h4>
<p>Tearing is when different parts of the UI, rendered during the *same* update, end up showing inconsistent, mismatched snapshots of what should be a single consistent value — because concurrent rendering can pause a render, let the external store mutate in the interim, and resume with some components having already read the old value and others reading the new one, all within what the user perceives as one screen.</p>
<p>Before <code>useSyncExternalStore</code>, subscribing to external stores was typically done via <code>useEffect</code> + <code>useState</code> (subscribe on mount, call a setter when the store notifies of a change). This is subtly unsafe under concurrent rendering: if the external store mutates *while* React is in the middle of a (potentially paused/resumed) render pass, different components reading that store at different points in the same render pass could read different values — producing a torn, internally inconsistent UI for that single commit.</p>
<h4>How useSyncExternalStore fixes it</h4>
<pre><code>const width = useSyncExternalStore(
  (callback) =&gt; {
    window.addEventListener('resize', callback);
    return () =&gt; window.removeEventListener('resize', callback);
  },
  () =&gt; window.innerWidth,          // client snapshot
  () =&gt; 0                             // server snapshot for SSR (no window)
);</code></pre>
<p>React uses this hook's contract to guarantee tear-free reads: it forces a synchronous re-check of <code>getSnapshot()</code> before committing if the store changed mid-render, ensuring every component reading the same external store within one commit sees the same value — effectively opting external stores into the same consistency guarantees React's own state has natively.</p>
<h4>Why library authors care more than app authors</h4>
<p>Most application code never calls this directly — it's primarily meant for library authors building state-management or subscription libraries (Redux's <code>useSelector</code>, Zustand, Jotai, and similar all use <code>useSyncExternalStore</code> internally under React 18+ to be concurrent-safe). If you're just using <code>useState</code>/<code>useReducer</code>/Context, you're already safe by construction.</p>
<p><strong>Interview insight:</strong> knowing that this hook exists specifically *because* of concurrent rendering's pause/resume semantics (react-12) — not as a general convenience API — demonstrates you understand how concurrent features ripple into requirements for the whole ecosystem, not just React's own internals.</p>`, difficulty: 'hard', tags: ['useSyncExternalStore', 'concurrent', 'tearing'] },
      { id: 'react-26', q: 'What do useTransition and useDeferredValue do? How do they differ?', a: `<p>Both are concurrent-rendering APIs for keeping the UI responsive when an update is expensive to render — but they solve it from opposite ends: one marks the *update* as low priority, the other marks the *value being read* as allowed to lag.</p>
<h4>useTransition — mark a state update as non-urgent</h4>
<pre><code>const [isPending, startTransition] = useTransition();

function handleChange(e) {
  setQuery(e.target.value);      // urgent: keep the input responsive
  startTransition(() =&gt; {
    setResults(filterHugeList(e.target.value)); // non-urgent: can be interrupted
  });
}</code></pre>
<p>Updates inside <code>startTransition</code> are given "transition" priority (a lower lane — see react-12): React renders them in the background and can interrupt/discard the in-progress transition render if a more urgent update (like more typing) comes in, always keeping urgent updates (typing, clicks) snappy. <code>isPending</code> lets you show a loading indicator while the transition is still computing.</p>
<h4>useDeferredValue — get a lagging copy of a value</h4>
<pre><code>const deferredQuery = useDeferredValue(query);
const results = useMemo(() =&gt; filterHugeList(deferredQuery), [deferredQuery]);</code></pre>
<p>Instead of wrapping the *state update*, you wrap the *value* being consumed downstream. React renders with the old (stale) value first at high priority, then attempts a background re-render with the new value at low priority, letting expensive consumers "catch up" without blocking urgent renders. This is useful when you don't control where the state update originates (e.g. it comes from a prop or a third-party source you can't wrap in <code>startTransition</code>).</p>
<h4>Key differences</h4>
<table><tr><th></th><th>useTransition</th><th>useDeferredValue</th></tr>
<tr><td>What's marked low priority</td><td>A state update (you call the setter)</td><td>A value (you don't control the update)</td></tr>
<tr><td>Gives a pending flag</td><td>Yes (<code>isPending</code>)</td><td>No (compare deferred vs current value yourself to infer staleness)</td></tr>
<tr><td>Typical trigger</td><td>Your own event handler</td><td>Props/external state you're just consuming</td></tr>
</table>
<p>Both ultimately rely on the same lanes/scheduling mechanism — they're two different ergonomic entry points into "let this be interrupted by anything more urgent," not fundamentally different scheduling primitives.</p>
<p><strong>Interview insight:</strong> a good example to have ready is a search-as-you-type UI with an expensive results list — <code>useDeferredValue</code> on the search term for the results computation keeps the input itself perfectly responsive while the (possibly janky) list rendering happens in the background, without needing to touch how the input's state is set.</p>`, difficulty: 'hard', tags: ['useTransition', 'useDeferredValue', 'concurrent'] },
      { id: 'react-27', q: "What is useId for, and why can't you just use a counter or Math.random() for generating unique IDs?", a: `<p><code>useId()</code> generates a stable, unique string ID per component instance, primarily for associating form elements with labels via <code>htmlFor</code>/<code>id</code>, or ARIA attributes (<code>aria-describedby</code>, <code>aria-labelledby</code>) that require matching IDs between elements.</p>
<pre><code>function Field({ label }) {
  const id = useId();
  return (
    &lt;&gt;
      &lt;label htmlFor={id}&gt;{label}&lt;/label&gt;
      &lt;input id={id} /&gt;
    &lt;/&gt;
  );
}</code></pre>
<h4>Why not a module-level counter?</h4>
<pre><code>let counter = 0;
function useBadId() { return useRef(++counter).current; }</code></pre>
<p>This breaks under <strong>server-side rendering with hydration</strong>. The server renders the whole tree once (counter increments 0, 1, 2...), producing HTML with those IDs baked in. But the client then re-renders during hydration, and if the render order or component tree differs even slightly (conditional rendering, code-split components loading asynchronously, Strict Mode's double-render in dev), the counter sequence on the client won't match the server's — causing a <strong>hydration mismatch</strong> where server-rendered HTML IDs don't match what the client expects, breaking label associations and throwing React hydration warnings/errors.</p>
<h4>Why not Math.random()?</h4>
<p>Even worse — it's guaranteed to differ between server and client (different random calls entirely), guaranteeing a hydration mismatch on every single render that uses it. It also changes on every re-render unless memoized, which is wrong for something meant to be a stable per-instance identity.</p>
<h4>How useId actually solves this</h4>
<p><code>useId</code> derives its value from the component's <strong>position in the tree</strong> (an internal path-like identifier reflecting nesting depth and sibling order), which is deterministic and identical between server-render and client-hydration passes as long as the tree structure matches — which React's hydration process already requires anyway. It also supports a shared prefix (via the <code>identifierPrefix</code> root option) so IDs don't collide when multiple independent React roots exist on the same page (e.g. micro-frontends).</p>
<p><strong>Interview insight:</strong> the key phrase to land is "useId is deterministic across server and client renders because it's based on tree position, not a mutable counter or randomness" — this is precisely the property that makes it safe for SSR/hydration, which a naive counter or <code>Math.random()</code> fundamentally cannot provide.</p>`, difficulty: 'medium', tags: ['useId', 'ssr', 'hydration'] },
      { id: 'react-28', q: 'Explain useImperativeHandle and forwardRef — when would you break the "refs are for the DOM only" convention?', a: `<p>By default, a ref attached to a custom function component doesn't "just work" the way it does on a host element (<code>&lt;div ref={r}&gt;</code>) — function components don't have an instance to attach a ref to. <code>forwardRef</code> lets a component accept a ref from its parent and forward it somewhere (typically to an inner DOM node), and <code>useImperativeHandle</code> lets you customize exactly *what* the parent's ref exposes instead of exposing the raw DOM node directly.</p>
<pre><code>const FancyInput = forwardRef(function FancyInput(props, ref) {
  const inputRef = useRef(null);

  useImperativeHandle(ref, () =&gt; ({
    focus: () =&gt; inputRef.current.focus(),
    clear: () =&gt; { inputRef.current.value = ''; },
    // deliberately NOT exposing the raw DOM node
  }));

  return &lt;input ref={inputRef} {...props} /&gt;;
});

// parent:
const ref = useRef(null);
&lt;FancyInput ref={ref} /&gt;
// ref.current.focus() and ref.current.clear() work; ref.current is NOT the &lt;input&gt; DOM node</code></pre>
<h4>Why restrict the exposed API instead of just forwarding the raw node?</h4>
<p>Exposing the full DOM node lets any parent mutate arbitrary attributes/styles directly, bypassing React's render cycle and creating an uncontrolled escape hatch that's hard to reason about and easy to abuse. <code>useImperativeHandle</code> lets a component author define a deliberate, minimal imperative API surface — "you can call <code>.focus()</code> and <code>.clear()</code>, nothing else" — keeping the component's internals encapsulated the same way you'd design a class's public methods vs private fields.</p>
<h4>When this is legitimately the right tool</h4>
<p>Refs (and this imperative-handle pattern) are appropriate specifically for actions that don't map naturally to a declarative prop: focusing an element, scrolling to a position, triggering a video to play/pause, starting a CSS animation, or measuring layout. These are inherently "do this action now" commands rather than "the UI should look like this" state — the exact boundary case where React's declarative model steps aside deliberately.</p>
<h4>React 19 update</h4>
<p>React 19 allows passing <code>ref</code> as a regular prop directly to function components without needing <code>forwardRef</code> at all — simplifying this pattern going forward, though <code>useImperativeHandle</code> is still needed whenever you want to customize the exposed handle rather than forward the raw node.</p>
<p><strong>Interview insight:</strong> a candidate who says "I'd reach for this only for genuinely imperative actions — never to sync data that could instead flow through props/state" demonstrates they understand refs as a deliberate escape hatch, not a general alternative to props.</p>`, difficulty: 'medium', tags: ['forwardRef', 'useImperativeHandle', 'refs'] },
      { id: 'react-29', q: 'Write a useDebounce and a usePrevious custom hook, and explain the design decisions.', a: `<h4>usePrevious</h4>
<pre><code>function usePrevious(value) {
  const ref = useRef();
  useEffect(() =&gt; {
    ref.current = value; // runs AFTER render, so during render ref still holds the OLD value
  });
  return ref.current;
}

// usage
function Component({ count }) {
  const prevCount = usePrevious(count);
  // during this render, prevCount is count's value from the previous render
}</code></pre>
<p>The subtlety: the effect (no dependency array, so it runs after every render) updates <code>ref.current</code> to the *current* value, but it does so <em>after</em> the render/commit — so when the component's body reads <code>ref.current</code> during the current render (before the effect for this render has run), it still sees the value assigned during the *previous* render's effect. This ordering is exactly what makes it "previous" rather than "current."</p>
<h4>useDebounce</h4>
<pre><code>function useDebounce(value, delayMs) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() =&gt; {
    const timer = setTimeout(() =&gt; setDebounced(value), delayMs);
    return () =&gt; clearTimeout(timer); // cancel the pending update if value changes again before delay elapses
  }, [value, delayMs]);

  return debounced;
}

// usage
function Search() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  useEffect(() =&gt; {
    if (debouncedQuery) fetchResults(debouncedQuery);
  }, [debouncedQuery]);
  return &lt;input value={query} onChange={e =&gt; setQuery(e.target.value)} /&gt;;
}</code></pre>
<p>Design decisions worth calling out: the cleanup function is what implements the "debounce" behavior — every time <code>value</code> changes, the previous pending <code>setTimeout</code> is cancelled before a new one is scheduled, so <code>debounced</code> only updates once the value has stopped changing for the full <code>delayMs</code> window. Returning a *new state value* (rather than a ref) is deliberate — components need to re-render when the debounced value settles, which requires state, not a ref (which wouldn't notify consumers of the change).</p>
<p><strong>Interview insight:</strong> being asked to write these live is common — the two things interviewers watch for are (1) correctly using the effect's cleanup for cancellation (not a naive "just setTimeout, no cleanup" version that leaks timers and races), and (2) explaining precisely why <code>usePrevious</code>'s ref update must happen in an effect rather than directly in the render body (writing to a ref during render is technically allowed only if it doesn't affect what's rendered, but doing the update in an effect makes the "previous vs current" timing unambiguous and correct).</p>`, difficulty: 'medium', tags: ['custom-hooks', 'useDebounce', 'usePrevious'] },
      { id: 'react-30', q: 'Design and implement a useFetch custom hook. What edge cases does a production-quality version need to handle?', a: `<pre><code>function useFetch(url, options) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() =&gt; {
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });

    fetch(url, { ...options, signal: controller.signal })
      .then(res =&gt; {
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        return res.json();
      })
      .then(data =&gt; setState({ data, error: null, loading: false }))
      .catch(err =&gt; {
        if (err.name === 'AbortError') return; // ignore cancellation, not a real error
        setState({ data: null, error: err, loading: false });
      });

    return () =&gt; controller.abort();
  }, [url]); // re-fetch when url changes; options intentionally omitted (see caveat below)

  return state;
}</code></pre>
<h4>Edge cases a naive version misses</h4>
<ul>
<li><strong>Race conditions</strong> — if <code>url</code> changes before the previous fetch resolves, the stale response must not overwrite fresher state; the <code>AbortController</code> cleanup handles this by cancelling the outdated request (see react-19 for the full explanation).</li>
<li><strong>Unmount during in-flight request</strong> — calling <code>setState</code> after the component has unmounted is a no-op with a console warning in older React, and just wasted work in newer React; the same abort-on-cleanup handles this since cleanup fires on unmount too.</li>
<li><strong>Combined loading/error/data as one state object, not three separate <code>useState</code> calls</strong> — three separate setters mean three sequential intermediate renders with inconsistent combinations (e.g. a brief render where <code>loading</code> is already false but <code>data</code> is still null) unless carefully batched; one object updated atomically avoids ever exposing an inconsistent snapshot.</li>
<li><strong>Options object as a dependency</strong> — if callers pass an inline <code>{ headers: {...} }</code> object, it's a new reference every render, so naively including <code>options</code> in the dependency array causes an infinite fetch loop; production hooks either omit it from deps deliberately (with a documented caveat that callers must memoize options) or deep-compare/serialize relevant fields.</li>
<li><strong>Caching / de-duplication across components</strong> — a naive hook re-fetches independently per component instance even if two components request the same URL simultaneously; this is precisely the gap that React Query/SWR fill with a shared cache keyed by URL/query key, request de-duplication, and background revalidation.</li>
<li><strong>No retry/backoff or stale-while-revalidate semantics</strong> — this hook fetches once per URL change with no automatic retry on failure and no "show stale data while refetching in the background," both of which production data-fetching needs.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest answer explicitly concludes "this is roughly 30% of what React Query does, and that remaining 70% (caching, dedup, retries, background refetch, cancellation-by-key) is exactly why teams reach for a library instead of hand-rolling this for a real app" — showing judgment about build-vs-adopt, not just the ability to write the hook.</p>`, difficulty: 'hard', tags: ['custom-hooks', 'useFetch', 'data-fetching'] }
    ]},
    { title: 'Concurrent React (18/19)', questions: [
      { id: 'react-31', q: 'What does "concurrent rendering" actually mean? It is not multithreading — so what is it?', a: `<p>Concurrent rendering does <strong>not</strong> mean React runs multiple things in parallel on separate threads — JavaScript in the browser is still single-threaded (Web Workers aside, and React doesn't use them for this). "Concurrent" here means <strong>interruptible</strong>: React can start rendering an update, pause partway through to handle something more urgent, and either resume or discard and restart that work — all on the same thread, cooperatively yielding via the Fiber work loop (react-12).</p>
<h4>The key capabilities this unlocks</h4>
<ul>
<li><strong>Interruptibility</strong> — a low-priority render (e.g. a big list update wrapped in <code>startTransition</code>) can be paused mid-way if the user clicks or types, letting React handle the urgent update first and keep the app responsive, then resume/redo the lower-priority work.</li>
<li><strong>Multiple versions of the UI "in flight" conceptually</strong> — React can prepare a new screen in the background (via <code>useTransition</code>/Suspense) while still showing the current, fully-interactive screen, only swapping to the new one when it's ready — the double-buffering pattern (react-13) is what makes this safe.</li>
<li><strong>Rendering can be abandoned entirely</strong> — if newer state arrives before an in-progress low-priority render finishes, React can throw away the half-done work-in-progress tree without ever showing it, since it never committed.</li>
</ul>
<h4>Why this required an opt-in root API</h4>
<p>React 18 introduced <code>createRoot</code> specifically because concurrent behavior is a big enough behavioral change (batching everywhere, renders that can be interrupted/discarded/retried, effects potentially running against props that got superseded) that shipping it as the automatic default under the old <code>ReactDOM.render</code> API would have silently broken assumptions some apps relied on (e.g. code assuming a render, once started, always fully completes and commits exactly once).</p>
<h4>What it is not</h4>
<p>It is not "React runs your components on a background thread" (no Web Worker offloading of component logic happens automatically), and it does not make any individual render computation itself faster — it changes *scheduling*, not raw computational speed. The performance win is entirely about keeping the main thread responsive to urgent work, not about doing less total work.</p>
<p><strong>Interview insight:</strong> the phrase to anchor on is "concurrent means interruptible, not parallel" — many candidates conflate this with multithreading, and cleanly correcting that misconception is a strong signal of genuine understanding versus buzzword familiarity.</p>`, difficulty: 'hard', tags: ['concurrent-rendering', 'react-18'] },
      { id: 'react-32', q: 'How does Suspense work for data fetching and lazy-loaded components? What does "throwing a promise" mean mechanically?', a: `<p><code>&lt;Suspense fallback={...}&gt;</code> lets a component tree declare "if something inside me isn't ready yet, show this fallback instead" — a declarative way to handle loading states without manually threading <code>isLoading</code> booleans through every level.</p>
<h4>React.lazy — code-splitting</h4>
<pre><code>const Chart = React.lazy(() =&gt; import('./Chart'));

&lt;Suspense fallback={&lt;Spinner /&gt;}&gt;
  &lt;Chart /&gt;
&lt;/Suspense&gt;</code></pre>
<p>The dynamic <code>import()</code> returns a promise for the module. Until that promise resolves, rendering <code>&lt;Chart/&gt;</code> "suspends," and React shows the nearest ancestor Suspense boundary's fallback instead.</p>
<h4>The "throwing a promise" mechanism</h4>
<p>This is the actual low-level protocol Suspense is built on: if a component, during render, is not ready to produce output (data not yet loaded, module not yet fetched), it <strong>throws a Promise</strong> instead of throwing an Error or returning JSX. React's renderer catches thrown values during the render phase and specifically checks: is this a thenable (has a <code>.then</code> method)? If so, React treats it as "suspend here," walks up the tree to find the nearest Suspense boundary, renders its fallback, and — critically — attaches a <code>.then()</code> callback to the thrown promise so that when it resolves, React schedules a re-render attempt of the suspended subtree.</p>
<pre><code>// simplified mental model of what a Suspense-compatible resource does
function readData(promise) {
  if (promise.status === 'fulfilled') return promise.value;
  if (promise.status === 'rejected') throw promise.reason;
  throw promise; // not ready — "suspend"
}</code></pre>
<p>This is exactly why naive <code>fetch()</code> calls directly inside a component body don't "just work" with Suspense — you need a caching wrapper (what React Query, Relay, or React 19's <code>use()</code> hook provide) that can be called synchronously during render, checked for status, and thrown as a promise if pending; a bare <code>fetch()</code> call has no way to be "checked" synchronously since promises don't expose their resolved value synchronously.</p>
<h4>Suspense for data (React 19 / frameworks)</h4>
<p>React 19's <code>use()</code> hook formalizes this: <code>use(promise)</code> inside a component will suspend if the promise is pending, unwrap the value if resolved, or throw if rejected — giving first-class, ergonomic Suspense-for-data support without needing a separate library's magic cache wrapper (though a cache is still needed to avoid re-creating the promise every render).</p>
<p><strong>Interview insight:</strong> explaining "Suspense isn't a data-fetching library — it's a protocol based on throwing promises that any properly-integrated cache/resource can plug into" separates candidates who've used <code>React.lazy</code> as a black box from those who understand what makes something "Suspense-compatible."</p>`, difficulty: 'hard', tags: ['suspense', 'lazy-loading', 'concurrent'] },
      { id: 'react-33', q: 'What is streaming SSR and selective hydration in React 18? How is it better than traditional SSR?', a: `<h4>Traditional (pre-18) SSR limitations</h4>
<p>Classic <code>renderToString</code> SSR had two "all-or-nothing" bottlenecks: (1) the server had to finish rendering the <em>entire</em> page to HTML before sending any of it to the browser — one slow data-dependent component (e.g. waiting on a slow API) blocked the whole response; (2) hydration on the client also had to attach event handlers to the <em>entire</em> tree before any part of the page became interactive — one huge component tree meant a long "visible but unresponsive" window.</p>
<h4>Streaming SSR</h4>
<p>React 18's <code>renderToPipeableStream</code> (Node) / <code>renderToReadableStream</code> (edge/web runtimes) lets the server send HTML in chunks as it becomes ready, using <code>&lt;Suspense&gt;</code> boundaries as the streaming units. The shell (layout, nav, above-the-fold content not wrapped in Suspense) streams immediately; a slow data-dependent section wrapped in <code>&lt;Suspense fallback={...}&gt;</code> is sent as a fallback first, and when its data resolves server-side, React streams the real HTML plus a small inline script that swaps the fallback for real content in place — all without blocking the rest of the page or requiring a full round trip.</p>
<h4>Selective hydration</h4>
<p>On the client, instead of hydrating the whole tree in one synchronous block, React hydrates Suspense-bounded chunks independently and <strong>prioritizes hydrating whichever part the user actually interacts with first</strong> — if a user clicks a button inside a section that hasn't hydrated yet, React detects that interaction and jumps the queue to hydrate that section before others, even if it arrived later in the stream. This means a page can become partially interactive far sooner, and the parts users actually touch get prioritized automatically rather than hydrating strictly top-to-bottom.</p>
<h4>Why this matters for real metrics</h4>
<table><tr><th>Metric</th><th>Traditional SSR</th><th>Streaming + selective hydration</th></tr>
<tr><td>Time to first byte of HTML</td><td>Waits for slowest data</td><td>Shell streams immediately</td></tr>
<tr><td>Time to interactive (any part)</td><td>Whole tree at once</td><td>Per-boundary, prioritized by interaction</td></tr>
<tr><td>Blocking on one slow component</td><td>Blocks everything</td><td>Isolated to its own Suspense boundary</td></tr>
</table>
<p>Frameworks like Next.js (App Router) build directly on these primitives — server components, streaming, and Suspense boundaries are the mechanism behind Next's loading.js/streaming UI features.</p>
<p><strong>Interview insight:</strong> the key upgrade to articulate is "Suspense boundaries became the unit of both streaming AND hydration granularity" — before React 18, both were monolithic; after, both are chunked and independently prioritized, which is the real architectural shift, not just "SSR got faster."</p>`, difficulty: 'hard', tags: ['ssr', 'streaming', 'hydration', 'react-18'] },
      { id: 'react-34', q: 'What is the use() hook in React 19, and how is it different from a normal hook?', a: `<p><code>use()</code> reads the value of a resource — a Promise or a Context — and integrates with Suspense and error boundaries automatically. It looks like a hook but deliberately breaks the Rules of Hooks in one specific way: <strong>it can be called conditionally, inside loops, and after early returns</strong>.</p>
<pre><code>function Comments({ commentsPromise }) {
  // can be called conditionally — NOT a rules-of-hooks violation for use()
  if (!commentsPromise) return null;
  const comments = use(commentsPromise); // suspends until resolved
  return comments.map(c =&gt; &lt;Comment key={c.id} data={c} /&gt;);
}</code></pre>
<h4>Why use() can be conditional when other hooks can't</h4>
<p>Regular hooks rely on positional call-order matching against a per-fiber linked list (react-14) — that's the fundamental constraint forcing the "always call unconditionally" rule. <code>use()</code> is different: it's not stateful in that same sense; it doesn't need to preserve identity across renders via list position the way <code>useState</code> does. It simply reads a value from a passed-in resource each time it's called, so calling it zero or more times, conditionally, doesn't corrupt any positional state — React implements it more like a special primitive that integrates with Suspense/context reading machinery rather than the hook-list mechanism.</p>
<h4>use() with promises — suspending</h4>
<p>If passed a pending promise, the component suspends (same throw-a-promise protocol as react-32) until it resolves; if rejected, the nearest error boundary catches it. Unlike <code>useEffect</code> + <code>useState</code> data fetching, this reads data <em>during render</em>, which is what makes it Suspense-compatible.</p>
<h4>use() with Context — replacing useContext in some cases</h4>
<pre><code>function Button() {
  if (someCondition) {
    const theme = use(ThemeContext); // conditional context read — impossible with useContext
    return &lt;button className={theme}&gt;Click&lt;/button&gt;;
  }
  return &lt;button&gt;Click&lt;/button&gt;;
}</code></pre>
<h4>Caveat: you still need a cache</h4>
<p><code>use()</code> doesn't cache promises for you — calling <code>use(fetch(url))</code> directly inside a component body creates a new promise (and a new network request) on every render, since the fetch call itself isn't memoized. In practice, <code>use()</code> is paired with a framework-level cache (Next.js's <code>fetch</code> deduping, React Query, or a manual cache) that hands back the *same* promise reference across renders for the same key.</p>
<p><strong>Interview insight:</strong> the sharpest point to make is "use() intentionally violates the Rules of Hooks because it isn't backed by the same per-fiber positional list that makes those rules necessary in the first place" — connecting back to react-14 shows deep, not surface-level, knowledge.</p>`, difficulty: 'hard', tags: ['react-19', 'use-hook', 'suspense'] },
      { id: 'react-35', q: "What are React 19's Actions, useActionState, and useOptimistic for?", a: `<p>React 19 formalizes handling async form submissions/mutations (the "write" side of an app, as opposed to Suspense/<code>use()</code> for the "read" side) with a set of APIs collectively called Actions — functions that can be passed directly to <code>&lt;form action={...}&gt;</code> or button handlers and that integrate with pending states, error handling, and optimistic UI automatically.</p>
<h4>Actions — async transitions with built-in pending state</h4>
<pre><code>&lt;form action={async (formData) =&gt; {
  await updateName(formData.get('name'));
}}&gt;
  &lt;input name="name" /&gt;
  &lt;button type="submit"&gt;Save&lt;/button&gt;
&lt;/form&gt;</code></pre>
<p>React automatically manages a pending state for the transition wrapping this action, resets uncontrolled form fields on success, and handles sequential submissions correctly (queuing rather than racing) without you writing manual <code>isSubmitting</code> state.</p>
<h4>useActionState — action state as a reducer-like hook</h4>
<pre><code>const [state, formAction, isPending] = useActionState(
  async (previousState, formData) =&gt; {
    const error = await updateName(formData.get('name'));
    return error ? { error } : { error: null };
  },
  { error: null }
);

&lt;form action={formAction}&gt;
  &lt;input name="name" /&gt;
  {state.error &amp;&amp; &lt;p&gt;{state.error}&lt;/p&gt;}
  &lt;button disabled={isPending}&gt;Save&lt;/button&gt;
&lt;/form&gt;</code></pre>
<p>This gives you the returned result of the last action call as state, plus an automatic <code>isPending</code> flag — collapsing what used to require manual <code>useState</code> + <code>useTransition</code> wiring into one hook purpose-built for form-like async state.</p>
<h4>useOptimistic — instant UI feedback before the server confirms</h4>
<pre><code>const [optimisticName, setOptimisticName] = useOptimistic(name);

async function formAction(formData) {
  const newName = formData.get('name');
  setOptimisticName(newName); // shows immediately
  const updated = await updateName(newName); // actual server call
  // once the action's transition resolves, React reconciles back to real state
}</code></pre>
<p><code>useOptimistic</code> shows a temporary, "optimistic" value immediately while the real async update is in flight, then automatically reverts to the real state once the action settles (or the parent state updates) — handling the "assume success, then reconcile" UX pattern that previously required manual rollback logic on failure.</p>
<h4>Why this matters</h4>
<p>Together these replace a huge amount of boilerplate that used to require manually combining <code>useState</code> for pending/error/optimistic values with <code>useTransition</code>, and they standardize patterns that every serious app was hand-rolling slightly differently before.</p>
<p><strong>Interview insight:</strong> frame these as "React's answer to the 'write side' of app state, mirroring what Suspense/use() did for the 'read side'" — this positions you as tracking where the framework is heading (server-state-first, less manual boilerplate) rather than just listing new hook names.</p>`, difficulty: 'medium', tags: ['react-19', 'actions', 'useOptimistic'] },
      { id: 'react-36', q: 'React 19 allows passing ref as a regular prop — what changed, and what is the React Compiler?', a: `<h4>ref as a prop</h4>
<p>Before React 19, <code>ref</code> was a special prop that React intercepted — it never appeared in a function component's <code>props</code> object, which is exactly why <code>forwardRef</code> existed: it was the required wrapper to receive a ref as a second argument separately from props.</p>
<pre><code>// React 19 — no forwardRef needed
function Input({ placeholder, ref }) {
  return &lt;input placeholder={placeholder} ref={ref} /&gt;;
}
// usage: &lt;Input ref={myRef} placeholder="..." /&gt; just works</code></pre>
<p>React 19 makes <code>ref</code> a regular prop for function components, so it's accessible directly via destructuring like any other prop — removing an entire category of "why do I need forwardRef for this" friction and simplifying component library code substantially. <code>forwardRef</code> still exists for backward compatibility but is considered legacy going forward; <code>useImperativeHandle</code> is still needed when you want to expose a curated API instead of the raw node (react-28).</p>
<h4>The React Compiler</h4>
<p>The React Compiler (formerly "React Forget") is a build-time tool that automatically inserts memoization — the equivalent of <code>useMemo</code>/<code>useCallback</code>/<code>React.memo</code> — by statically analyzing your component code, without you writing those hooks by hand.</p>
<h4>How it works, conceptually</h4>
<p>It analyzes a component's dependency graph — which values are derived from which props/state — and automatically wraps expensive computations and JSX subtrees in the equivalent of manual memoization, using the same "reactivity" rules a careful engineer would apply by hand, but exhaustively and correctly (no missed dependency arrays, no over- or under-memoization from human error). It only applies its optimization when it can statically prove correctness (e.g. respecting the Rules of Hooks and avoiding mutation of values it doesn't own); code that violates those rules causes it to bail out for that component rather than produce incorrect optimized code.</p>
<h4>Practical implications</h4>
<ul>
<li>You largely stop needing to hand-write <code>useMemo</code>/<code>useCallback</code>/<code>React.memo</code> for standard cases — the compiler does it automatically and more consistently than most teams do manually.</li>
<li>It still requires your code to follow the Rules of Hooks and treat props/state as immutable — the compiler's guarantees depend on being able to statically reason about your component, so mutating props or state directly can still cause bugs or cause the compiler to skip optimizing that component.</li>
<li>It's an opt-in build step (a Babel plugin) rather than a runtime change — existing correctly-written idiomatic React code benefits without rewrites.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest framing is "the compiler doesn't change React's runtime model — it automates a discipline (memoization) that good engineers already practiced manually, and does it exhaustively," which shows you understand it's a build-time optimization layered on the existing mental model, not a new paradigm.</p>`, difficulty: 'medium', tags: ['react-19', 'react-compiler', 'ref-as-prop'] }
    ]},
    { title: 'Performance', questions: [
      { id: 'react-37', q: 'How does React.memo work, and why does it "break" with children or inline object/function props?', a: `<p><code>React.memo(Component, arePropsEqual?)</code> wraps a component so React skips re-rendering it if its props are shallowly equal to the previous render's props — a shallow comparison meaning each top-level prop is compared with <code>Object.is</code>, not a deep comparison.</p>
<pre><code>const Row = React.memo(function Row({ item }) {
  return &lt;li&gt;{item.name}&lt;/li&gt;;
});</code></pre>
<p>If the parent re-renders but passes the exact same <code>item</code> reference, <code>Row</code> skips re-rendering entirely (React reuses its previous output). This only helps if the parent re-renders more often than the child's actual data changes — memoizing a component whose props change every time the parent does is pure overhead (the comparison itself costs something).</p>
<h4>Why it breaks with inline objects/functions</h4>
<pre><code>// Parent re-renders for ANY reason (e.g. unrelated local state)
&lt;Row item={item} style={{ color: 'red' }} onClick={() =&gt; handleClick(item.id)} /&gt;</code></pre>
<p><code>{ color: 'red' }</code> and <code>() =&gt; handleClick(item.id)</code> are new object/function literals created on every single render of the parent — even though they're "the same" conceptually, they're different references every time. <code>Object.is</code> comparison sees a new reference and considers the prop changed, so <code>React.memo</code>'s shallow check fails every time, defeating the memoization completely — <code>Row</code> re-renders exactly as often as if it weren't memoized at all.</p>
<h4>Why it breaks with children</h4>
<pre><code>&lt;Row&gt;&lt;span&gt;static text&lt;/span&gt;&lt;/Row&gt; // looks identical every render...</code></pre>
<p><code>children</code> is just another prop — JSX like <code>&lt;span&gt;static text&lt;/span&gt;</code> written inline creates a brand-new element object on every render of the parent (recall react-1: JSX compiles to function calls that return new objects), so even visually-identical-looking children fail the reference check unless the child element itself was created once and passed down as a stable reference (e.g. hoisted to a variable, or passed from a grandparent that isn't re-rendering).</p>
<h4>The fix</h4>
<p>Wrap object/function props in <code>useMemo</code>/<code>useCallback</code> with correct dependencies so their references stay stable across renders where the underlying data hasn't changed — or use a custom comparator as the second argument to <code>React.memo</code> for cases where you want to compare specific fields rather than every prop:</p>
<pre><code>React.memo(Row, (prev, next) =&gt; prev.item.id === next.item.id);</code></pre>
<p><strong>Interview insight:</strong> the concise diagnosis to offer is "React.memo and useCallback/useMemo are a matched pair — memo alone does nothing if the parent keeps handing it fresh references every render," which is precisely why these three APIs are almost always discussed together, not independently.</p>`, difficulty: 'medium', tags: ['react-memo', 'performance', 'memoization'] },
      { id: 'react-38', q: 'What is list virtualization (windowing), and when do you actually need it?', a: `<p>List virtualization renders only the DOM nodes for items currently visible in the viewport (plus a small overscan buffer), instead of rendering every item in a long list — regardless of whether the list has 100 or 100,000 items, the DOM node count stays roughly constant, bounded by viewport size rather than data size.</p>
<h4>Why long lists are slow without it</h4>
<p>Rendering 10,000 DOM nodes is expensive on multiple fronts: initial render/mount time, memory footprint per node, layout/reflow cost when anything changes, and scroll performance (the browser still has to composite/paint a huge subtree even if most of it is offscreen). React's diffing also has to walk all 10,000 fiber nodes on any update that touches the list.</p>
<h4>How it works</h4>
<p>A virtualization library (react-window, react-virtualized, TanStack Virtual) tracks scroll position and calculates which items fall within the visible range using item height (fixed or measured/estimated for variable heights). It renders only those items, absolutely positioned at their correct offset within a container sized to the *total* scrollable height (so the scrollbar behaves correctly as if all items existed), and swaps which items are rendered as the user scrolls.</p>
<pre><code>&lt;FixedSizeList height={600} itemCount={10000} itemSize={35} width="100%"&gt;
  {({ index, style }) =&gt; &lt;div style={style}&gt;Row {index}&lt;/div&gt;}
&lt;/FixedSizeList&gt;</code></pre>
<h4>When you actually need it</h4>
<table><tr><th>Scenario</th><th>Virtualize?</th></tr>
<tr><td>List of &lt;~100 simple rows</td><td>No — overhead of virtualization outweighs benefit</td></tr>
<tr><td>List of 1,000+ rows, especially with rich per-row content</td><td>Yes</td></tr>
<tr><td>Infinite-scroll feeds</td><td>Yes — combine with pagination/incremental loading</td></tr>
<tr><td>Table/grid with many columns and rows</td><td>Yes, ideally virtualize both axes</td></tr>
</table>
<h4>Tradeoffs to be aware of</h4>
<ul>
<li><strong>Ctrl+F / browser find-in-page breaks</strong> — offscreen items don't exist in the DOM, so native browser search can't find them.</li>
<li><strong>Accessibility complexity</strong> — screen readers relying on DOM structure need careful ARIA handling (e.g. <code>aria-rowcount</code>) since the full list isn't literally in the DOM.</li>
<li><strong>Variable-height items are harder</strong> — require measuring or estimating heights, which adds complexity and can cause layout jumps if estimates are wrong.</li>
</ul>
<p><strong>Interview insight:</strong> a senior answer notes virtualization solves a *rendering/DOM-size* problem, not a data-fetching problem — you still need pagination or incremental loading on the backend/network side; virtualizing a list you've already fully fetched into memory doesn't reduce network or memory cost, only DOM node count.</p>`, difficulty: 'easy', tags: ['virtualization', 'performance', 'lists'] },
      { id: 'react-39', q: 'How does React.lazy + Suspense enable code splitting? What are the tradeoffs?', a: `<p>Code splitting breaks a single large JavaScript bundle into multiple smaller chunks that load on demand, rather than shipping the entire application's code upfront — directly improving initial page load time (less JS to parse/execute before the app becomes interactive).</p>
<pre><code>// instead of a static import (bundled into the main chunk):
// import Settings from './Settings';

const Settings = React.lazy(() =&gt; import('./Settings'));

function App() {
  return (
    &lt;Suspense fallback={&lt;Spinner /&gt;}&gt;
      {showSettings &amp;&amp; &lt;Settings /&gt;}
    &lt;/Suspense&gt;
  );
}</code></pre>
<p>The bundler (webpack, Vite/Rollup) recognizes the dynamic <code>import()</code> syntax and automatically splits <code>Settings</code> and its dependencies into a separate chunk file, fetched over the network only when <code>&lt;Settings/&gt;</code> is actually rendered for the first time. <code>Suspense</code> shows the fallback while that chunk downloads and evaluates.</p>
<h4>Common splitting strategies</h4>
<ul>
<li><strong>Route-based splitting</strong> — the most common and highest-impact: each page/route is its own chunk, since users typically only need the code for the route they're currently on.</li>
<li><strong>Component-based splitting</strong> — for heavy, conditionally-rendered components (rich text editors, charting libraries, modals with complex content) that aren't needed on initial load.</li>
<li><strong>Vendor/library splitting</strong> — separating large third-party dependencies into their own cacheable chunk so app code changes don't invalidate the vendor chunk's browser cache.</li>
</ul>
<h4>Tradeoffs</h4>
<ul>
<li><strong>Waterfall risk</strong> — if a lazy component itself needs to fetch data after its chunk loads, you get a "load JS, then load data" waterfall instead of parallel fetching; frameworks with route-level data loading (Next.js, Remix) mitigate this by kicking off data fetches in parallel with the code chunk.</li>
<li><strong>Flash of loading state</strong> — if the chunk loads very fast (cached, fast connection), the fallback can flash briefly, which feels worse than no loading state at all; some implementations add a minimum-display-time or delay before showing the fallback.</li>
<li><strong>Error handling required</strong> — a failed chunk load (network failure, deploy that invalidated an old chunk hash while a user's tab is still open) throws and must be caught by an error boundary, or the app crashes with an unhandled chunk-load error — a very common real-world production bug after deployments.</li>
<li><strong>More network requests</strong> — over HTTP/2 this is cheap, but too-granular splitting can add overhead that offsets the benefit; there's a sweet spot in chunk size/count.</li>
</ul>
<p><strong>Interview insight:</strong> mentioning the "stale chunk after deploy" failure mode (a user's app tries to lazy-load a chunk whose filename hash no longer exists on the server because a new deploy happened) and that it needs to be handled via an error boundary with a "reload the page" fallback is a detail that distinguishes production experience from textbook knowledge.</p>`, difficulty: 'medium', tags: ['code-splitting', 'react-lazy', 'performance'] },
      { id: 'react-40', q: 'How would you diagnose why a component is re-rendering too often, using React DevTools Profiler?', a: `<p>The React DevTools Profiler records a timeline of renders (a "commit" per render event) and shows, per commit, which components rendered, how long each took, and — most usefully — <em>why</em> each one rendered.</p>
<h4>Step-by-step diagnostic workflow</h4>
<ol>
<li><strong>Enable "Record why each component rendered"</strong> in the Profiler settings before recording — this annotates each render with its cause: "props changed," "state changed," "hooks changed," or "parent re-rendered."</li>
<li><strong>Record a session</strong> covering the suspicious interaction (typing, scrolling, a specific click) rather than profiling the whole app lifecycle, to keep the flame graph readable.</li>
<li><strong>Read the flame graph / ranked chart</strong> — width represents render duration; color intensity (yellow/orange) highlights slower components. Look for components rendering far more often than the interaction should warrant, or single components with disproportionately long render times.</li>
<li><strong>Click a specific commit and inspect a specific component</strong> — the sidebar shows exactly which props/state changed and, when using the "why did this render" annotation, whether it re-rendered only because its parent did (not because its own data changed) — this is the single most common finding: unnecessary cascades from parent re-renders through non-memoized children.</li>
<li><strong>Use the "Highlight updates when components render" browser overlay</strong> (a Profiler feature, or the separate visual flash-on-render option) to see renders happening live on the actual page, useful for catching renders that correlate with unrelated interactions (e.g. a whole page flashing on every keystroke in one unrelated input).</li>
</ol>
<h4>Common root causes it reveals</h4>
<ul>
<li>Context value changing on every render (react-23) — cascades to every consumer regardless of relevance.</li>
<li>Non-memoized child receiving new inline object/function props every render, defeating a <code>React.memo</code> that looked correct on paper (react-37).</li>
<li>State colocated too high in the tree — a single keystroke in a search box causing a re-render of a large unrelated subtree because both live under the same state-holding parent.</li>
<li>Expensive computation running in the render body without <code>useMemo</code>, visible as one component's bar being disproportionately wide relative to its tree depth/complexity.</li>
</ul>
<h4>Fixing based on findings</h4>
<p>The fix follows directly from the cause: split context, memoize props passed to memoized children, move state down (colocation, react-42), or memoize the specific expensive computation — profiling should always precede optimization since guessing which of these applies without data leads to wasted effort or premature memoization elsewhere in the tree.</p>
<p><strong>Interview insight:</strong> the discipline to emphasize is "profile first, then fix the specific cause the data points to" — interviewers are wary of candidates who reflexively reach for <code>useMemo</code>/<code>React.memo</code> everywhere without ever having measured whether it was needed.</p>`, difficulty: 'medium', tags: ['profiling', 'devtools', 'performance'] },
      { id: 'react-41', q: 'Explain context re-render pitfalls in a large app and how a "selector" pattern fixes them.', a: `<p>At scale, a single global Context (e.g. one big <code>AppContext</code> holding user, theme, cart, notifications, feature flags) becomes a performance liability: any change to any field re-renders every consumer anywhere in the tree, because Context has no concept of "give me updates only when this specific slice changes" — it's fundamentally a broadcast mechanism, not a fine-grained subscription system (this connects directly to react-23).</p>
<h4>Why this gets worse as apps grow</h4>
<p>Each new consumer added anywhere in the tree adds one more component that unconditionally re-renders on every Provider value change, even if 95% of those changes are irrelevant to it. Splitting into many small contexts helps but doesn't scale indefinitely — you end up with dozens of providers wrapping the app, and cross-cutting derived state (e.g. "is the cart empty AND is the user logged in") still requires either combining contexts (re-introducing coupling) or reading multiple contexts (spreading re-render sensitivity across all of them).</p>
<h4>The selector pattern</h4>
<p>State libraries built for this (Zustand, Jotai, Redux's <code>useSelector</code>, Recoil) implement fine-grained subscriptions: a component declares exactly which derived slice of state it cares about via a selector function, and the library tracks (often via reference equality checks per selector result, sometimes via proxy-based dependency tracking) whether that <em>specific derived value</em> changed — re-rendering the component only if its own selected slice actually changed, regardless of how much unrelated state in the store also changed.</p>
<pre><code>// Zustand — component only re-renders when cartCount specifically changes,
// even if other parts of the store (user, theme, etc.) update constantly
const cartCount = useStore(state =&gt; state.cart.items.length);</code></pre>
<p>This works because the subscription lives *outside* React's Context mechanism entirely — the store notifies subscribed selectors directly (often via a plain pub-sub under the hood, made concurrent-safe via <code>useSyncExternalStore</code>, react-25), bypassing the "every consumer of this Provider re-renders" broadcast model altogether.</p>
<h4>When Context is still fine</h4>
<p>Context works well for state that changes rarely (theme, locale, auth status) or where the consumer set is small and re-rendering all of them is genuinely cheap. The pitfall is specifically high-frequency-changing state consumed broadly across a large, performance-sensitive tree.</p>
<p><strong>Interview insight:</strong> the sharpest one-liner: "Context re-renders are all-or-nothing per Provider; selector-based stores re-render per selected slice — that granularity difference is the entire reason apps outgrow Context for frequently-changing, widely-consumed state."</p>`, difficulty: 'hard', tags: ['context', 'selectors', 'performance', 'state-management'] },
      { id: 'react-42', q: 'What is "state colocation," and why does moving state down the tree improve performance?', a: `<p>State colocation means placing state as close as possible to the components that actually use it, rather than defaulting to lifting everything to a high common ancestor "just in case" something else might need it someday. It's a direct performance and maintainability lever, not just a stylistic preference.</p>
<h4>The performance mechanism</h4>
<p>Recall react-6: by default, when a component re-renders, all of its descendants re-render too (absent memoization). If state lives high in the tree — say, a search input's value stored in the app's root component — then every keystroke re-renders the <em>entire</em> subtree under that root, including large, unrelated sections of the UI that have nothing to do with the search input, purely because they're descendants of the component holding that state.</p>
<pre><code>// BAD — search state lives at the top, re-renders the WHOLE page per keystroke
function App() {
  const [query, setQuery] = useState('');
  return (
    &lt;&gt;
      &lt;SearchBox value={query} onChange={setQuery} /&gt;
      &lt;HugeUnrelatedDashboard /&gt; {/* re-renders on every keystroke too */}
    &lt;/&gt;
  );
}

// GOOD — state colocated inside the component that owns the concern
function App() {
  return (
    &lt;&gt;
      &lt;SearchBox /&gt; {/* owns its own query state internally */}
      &lt;HugeUnrelatedDashboard /&gt; {/* never re-renders due to search typing */}
    &lt;/&gt;
  );
}</code></pre>
<p>By moving the <code>useState</code> call down into <code>SearchBox</code> itself, a keystroke only re-renders <code>SearchBox</code> and its own children — <code>HugeUnrelatedDashboard</code> is structurally untouched by this state change since it isn't a descendant of the component holding the state at all.</p>
<h4>The related "move content up" trick</h4>
<p>When a parent genuinely needs to hold state that affects layout around an expensive child, passing that expensive child down as <code>children</code> (an element created once by a grandparent) rather than rendering it directly inside the state-holding component avoids re-rendering it, since the <code>children</code> prop is just a reference passed down, not recreated by the parent's own re-render (this is the mechanism behind react-6's grandparent example).</p>
<h4>When you deliberately lift instead</h4>
<p>State should only live higher than its "natural" location when multiple sibling components genuinely need to share or synchronize it (react-9) — colocation and lifting aren't in tension, they're the same principle applied in the right direction: state should live at the lowest common ancestor that actually needs it, no higher.</p>
<p><strong>Interview insight:</strong> framing this as "the default should be local state; lifting is a deliberate, justified exception, not the starting assumption" reflects how experienced engineers actually structure component trees, versus over-lifting state defensively.</p>`, difficulty: 'medium', tags: ['state-colocation', 'performance', 'architecture'] },
      { id: 'react-43', q: 'How do you diagnose an "expensive render" — a component that is slow even though it does not re-render too often?', a: `<p>This is a different problem from react-40 (too-frequent renders): here, the render *count* might be reasonable, but a single render pass itself takes too long — the fix is about reducing per-render cost, not render frequency.</p>
<h4>Diagnostic approach</h4>
<ol>
<li><strong>Confirm it's render cost, not render frequency</strong> — in the Profiler, check the duration of individual commits for this component specifically; if a single render consistently takes, say, 50ms+ regardless of how often it happens, that's a per-render cost problem.</li>
<li><strong>Use the browser Performance tab, not just React DevTools</strong> — React's Profiler shows component-level timing, but the browser's flame graph shows what's actually consuming time *inside* that render: is it JS execution (a heavy computation), layout thrashing (reading <code>getBoundingClientRect</code> interleaved with DOM writes), or a huge number of DOM nodes being created/updated?</li>
<li><strong>Look for O(n) or worse computation running directly in the render body</strong> — sorting/filtering/transforming a large array on every render without <code>useMemo</code> is the single most common cause; verify by temporarily commenting out the suspicious computation and re-measuring.</li>
<li><strong>Check for accidental synchronous layout thrashing</strong> — alternating reads (<code>offsetHeight</code>, <code>getBoundingClientRect</code>) and writes (style changes) in a loop forces the browser to recalculate layout repeatedly instead of batching it once; this is a DOM-level issue that shows up as long tasks even in a "correct" React component.</li>
<li><strong>Check DOM node count</strong> — an render producing an enormous number of DOM nodes (a huge unvirtualized table, deeply nested markup) is expensive purely from the browser's reconciliation/paint/layout cost, independent of anything React-specific — this points toward virtualization (react-38) rather than memoization.</li>
<li><strong>Check for synchronous expensive work that could be deferred</strong> — is this render doing work that's actually urgent, or could it be wrapped in <code>useDeferredValue</code>/<code>startTransition</code> so it doesn't block interaction responsiveness even if the total work is unavoidable?</li>
</ol>
<h4>Fixes mapped to causes</h4>
<table><tr><th>Cause</th><th>Fix</th></tr>
<tr><td>Expensive computation, same inputs often</td><td><code>useMemo</code></td></tr>
<tr><td>Huge list/table</td><td>Virtualization</td></tr>
<tr><td>Layout thrashing</td><td>Batch reads before writes; use <code>useLayoutEffect</code> carefully</td></tr>
<tr><td>Unavoidable heavy work, not urgent</td><td><code>startTransition</code>/<code>useDeferredValue</code></td></tr>
<tr><td>Work that could move off the main thread</td><td>Web Worker for pure computation, post result back via state</td></tr>
</table>
<p><strong>Interview insight:</strong> the key distinction to state upfront is "render happening too often" (fixed via memoization/colocation/context-splitting) vs "render itself is too slow" (fixed via reducing per-render work, virtualization, or deferring priority) — conflating the two leads to applying the wrong tool, like memoizing a component that only ever renders once but does something O(n²) inside that one render.</p>`, difficulty: 'hard', tags: ['performance', 'profiling', 'diagnostics'] },
      { id: 'react-44', q: 'What is key-based remounting, and when is it a deliberate performance/correctness technique rather than a bug?', a: `<p>Changing a component's <code>key</code> prop forces React to treat it as an entirely different element — tearing down the old instance completely (unmounting, running cleanup, discarding all internal state) and mounting a fresh instance from scratch, even if the component type is identical. This falls directly out of the reconciliation heuristics (react-3/react-4): key mismatch means "not the same logical item," triggering full remount regardless of type match.</p>
<h4>Deliberate uses — "reset by remount"</h4>
<pre><code>// Force a full form reset (all internal state, uncontrolled inputs, etc.)
// whenever the user being edited changes, without manually resetting every field
&lt;UserForm key={selectedUser.id} initialData={selectedUser} /&gt;</code></pre>
<p>Rather than writing a <code>useEffect</code> that watches for <code>selectedUser.id</code> changing and manually resets every piece of internal state (error messages, touched fields, uncontrolled input DOM values, any internal timers/animations), changing the <code>key</code> gets React to do the reset for you for free — a fresh component instance means fresh initial state everywhere, guaranteed, with zero risk of forgetting to reset one specific piece of state.</p>
<h4>Other legitimate cases</h4>
<ul>
<li><strong>Restarting an animation or transition</strong> — remounting a component restarts CSS animations/transitions tied to mount, which is sometimes exactly the desired effect (e.g. a "shake" animation that should replay on each new error, even the same error message twice).</li>
<li><strong>Discarding a broken/corrupted subtree</strong> — combined with an error boundary, changing a key on retry forces a truly clean remount rather than trying to recover in place, avoiding lingering corrupted internal state from before the error.</li>
<li><strong>Forcing a third-party imperative library to fully reinitialize</strong> — some libraries (certain map/chart widgets) don't cleanly handle prop changes after initialization; remounting via key is a pragmatic way to force a clean re-init instead of fighting the library's update API.</li>
</ul>
<h4>The cost</h4>
<p>Remounting is strictly more expensive than an in-place update — full unmount (cleanup, effect teardown) plus full mount (fresh DOM node creation, fresh effect setup) versus a targeted diff/patch. Using key-changes as a routine pattern for things that could be handled with a normal effect/state reset is often a code smell indicating you're fighting the framework rather than using an effect dependency correctly — reserve it for cases where "I genuinely want a completely fresh instance" is the actual intent, not a workaround for not tracking a dependency properly.</p>
<p><strong>Interview insight:</strong> being able to articulate both sides — "this is a legitimate, first-class React pattern for full-reset semantics, but it's meaningfully more expensive than an in-place update, so it should be a deliberate choice, not a reflexive one" — shows balanced judgment rather than presenting it as either always-bad or a universal hammer.</p>`, difficulty: 'medium', tags: ['keys', 'remounting', 'performance'] }
    ]},
    { title: 'State Management & Data', questions: [
      { id: 'react-45', q: 'What is "prop drilling," and what are the actual solutions beyond just "use Context"?', a: `<p>Prop drilling is passing data through several layers of intermediate components that don't use the data themselves, purely so it reaches a deeply nested descendant that does. It's a maintainability problem (every intermediate component's signature is polluted with props it doesn't care about, and adding a new piece of drilled data means touching every layer in between) rather than a performance problem per se.</p>
<h4>Solutions, roughly in order of how "heavy" they are</h4>
<ul>
<li><strong>Component composition</strong> — often the simplest real fix and frequently overlooked: instead of drilling a value down through <code>Layout &gt; Sidebar &gt; Panel &gt; Widget</code>, pass the already-configured <code>&lt;Widget data={x}/&gt;</code> down as <code>children</code> from the top, so intermediate components (<code>Layout</code>, <code>Sidebar</code>) never need to know about <code>data</code> at all — they just render <code>{children}</code>. This solves a surprising fraction of "drilling" without introducing any state-management tool.</li>
<li><strong>Context</strong> — appropriate for data that's genuinely global-ish to a subtree (theme, current user, locale) and doesn't change at high frequency; avoids threading props but comes with the re-render caveats in react-23/react-41.</li>
<li><strong>Component libraries with compound-component APIs</strong> — e.g. a <code>&lt;Tabs&gt;&lt;Tabs.List&gt;&lt;Tabs.Panel&gt;</code> pattern that uses Context internally so consumers of the library never manually thread state — this is prop drilling solved at the library-design level rather than the app level (see react-51).</li>
<li><strong>External state stores (Zustand, Jotai, Redux)</strong> — appropriate when the data is true shared application state accessed from many unrelated parts of the tree, not just "needs to skip a few layers" — these let any component read/write directly without any threading at all, at the cost of introducing a dependency and a mental model beyond plain React.</li>
</ul>
<h4>The judgment call</h4>
<p>Prop drilling through 2-3 layers is often completely fine and even preferable — it keeps data flow explicit and traceable by reading the component tree, whereas Context/global stores make data flow implicit (you have to know a component reads from a store rather than seeing it in the parent's JSX). The React docs explicitly warn against reaching for Context too early: "passing props is fine" is a legitimate default, not something to always engineer around.</p>
<p><strong>Interview insight:</strong> a nuanced answer distinguishes "drilling is annoying" from "drilling is wrong" — the strongest engineers push back on introducing Context/Redux for 2-level prop passing and reserve those tools for genuinely widely-shared or independently-updated state, since implicit data flow has its own long-term cost (harder to trace where a value comes from).</p>`, difficulty: 'easy', tags: ['prop-drilling', 'state-management'] },
      { id: 'react-46', q: 'Redux: walk through the full data flow, and explain why immutability is a hard requirement, not a style preference.', a: `<h4>The flow</h4>
<ol>
<li><strong>UI dispatches an action</strong> — a plain object describing what happened: <code>{ type: 'cart/addItem', payload: { id: 5 } }</code>.</li>
<li><strong>Middleware intercepts (optional)</strong> — e.g. <code>redux-thunk</code> lets an "action" actually be a function that performs async work and dispatches real actions when it resolves; other middleware can log, block, or transform actions.</li>
<li><strong>The root reducer runs</strong> — a pure function <code>(state, action) =&gt; newState</code> that combines all slice reducers; each slice reducer looks at <code>action.type</code> and returns either unchanged state (no matching case) or a new state object reflecting the update.</li>
<li><strong>The store updates its internal state</strong> and notifies all subscribers that state changed.</li>
<li><strong>Connected components re-render</strong> — via <code>useSelector</code> (which subscribes and does a reference-equality check on the selected slice) or the older <code>connect()</code> HOC — only components whose selected slice actually changed re-render.</li>
</ol>
<h4>Why immutability is mandatory, not stylistic</h4>
<p>The entire re-render optimization in step 5 depends on <strong>cheap reference-equality checks</strong> (<code>prevState.cart === nextState.cart</code>) instead of expensive deep comparison. This only works if reducers <em>never mutate</em> the existing state object and instead always return a new object reference when something inside actually changed — and, just as importantly, return the exact same reference when nothing changed (so unaffected slices don't trigger re-renders).</p>
<pre><code>// BROKEN — mutates state directly; reference stays the same
function reducer(state, action) {
  state.items.push(action.payload); // mutation!
  return state; // same reference — useSelector's check thinks NOTHING changed
}

// CORRECT — returns a new reference reflecting the change
function reducer(state, action) {
  return { ...state, items: [...state.items, action.payload] };
}</code></pre>
<p>Mutating directly breaks reference-equality-based change detection at every level (Redux's <code>useSelector</code>, React's own reconciliation bailouts) — components silently fail to re-render even though the data "changed," because nothing about the object's identity signaled that a change happened. Immutability is also what makes time-travel debugging possible (Redux DevTools) — each past state is a genuinely separate, unmutated snapshot you can jump back to, which would be impossible if reducers mutated a single shared object in place.</p>
<h4>reselect / memoized selectors</h4>
<p><code>reselect</code>'s <code>createSelector</code> memoizes derived/computed data (e.g. "total cart price" computed from the items array) so it's only recalculated when its specific inputs change, avoiding both wasted recomputation and — because the memoized result keeps the same reference when inputs are unchanged — avoiding spurious re-renders in components that select that derived value.</p>
<p><strong>Interview insight:</strong> the crisp technical reason to state is "immutability enables O(1) reference-equality change detection instead of O(n) deep comparison" — this is the actual engineering justification, not merely "immutability is a good functional programming practice."</p>`, difficulty: 'easy', tags: ['redux', 'immutability', 'state-management'] },
      { id: 'react-47', q: 'What does Redux Toolkit (RTK) change compared to "classic" hand-written Redux?', a: `<p>Redux Toolkit is the now-official, opinionated way to write Redux — it doesn't change Redux's core flow (react-46) but eliminates most of the boilerplate and footguns that made classic Redux notoriously verbose.</p>
<h4>createSlice — reducers, action creators, and action types in one place</h4>
<pre><code>const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    addItem: (state, action) =&gt; {
      state.items.push(action.payload); // looks like mutation but ISN'T (see below)
    },
    removeItem: (state, action) =&gt; {
      state.items = state.items.filter(i =&gt; i.id !== action.payload);
    },
  },
});
export const { addItem, removeItem } = cartSlice.actions; // action creators auto-generated
export default cartSlice.reducer;</code></pre>
<p>Classic Redux required manually writing action type constants, action creator functions, and a switch-statement reducer separately — three things RTK collapses into one declarative definition, with action types auto-generated as <code>'cart/addItem'</code>.</p>
<h4>Immer under the hood — "mutating" syntax that's actually safe</h4>
<p>RTK bundles Immer, which lets you write reducer logic that *looks* like direct mutation (<code>state.items.push(...)</code>) but Immer intercepts these operations via a Proxy and produces a proper new immutable state object behind the scenes — you get the immutability guarantees Redux needs (react-46) without manually spreading nested objects, which was a major source of bugs in classic Redux (forgetting to spread one level of nesting, accidentally mutating anyway).</p>
<h4>configureStore — sane defaults out of the box</h4>
<p>Automatically wires up <code>redux-thunk</code> for async logic, enables Redux DevTools integration, and adds development-mode checks that warn if you accidentally mutate state outside a slice reducer or put non-serializable values (functions, class instances) into the store — both common classic-Redux bugs that used to fail silently.</p>
<h4>createAsyncThunk — standardized async action lifecycle</h4>
<pre><code>const fetchUser = createAsyncThunk('user/fetch', async (id) =&gt; {
  const res = await fetch(\`/api/users/\${id}\`);
  return res.json();
});
// automatically dispatches user/fetch/pending, /fulfilled, /rejected</code></pre>
<p>This standardizes the pending/fulfilled/rejected pattern that every classic Redux codebase used to hand-roll slightly differently, reducing boilerplate for the extremely common "fetch data, track loading/error state" case.</p>
<h4>RTK Query</h4>
<p>A data-fetching/caching layer built on top of RTK (comparable to React Query/SWR) that auto-generates hooks from an API definition, handling caching, invalidation, and loading states without manually writing thunks and reducers per endpoint.</p>
<p><strong>Interview insight:</strong> the concise summary — "RTK doesn't change what Redux fundamentally is, it removes the boilerplate and unsafe-mutation footguns that made classic Redux painful, largely via Immer and code generation" — shows you understand it's an ergonomics layer over the same core architecture, not a different state management paradigm.</p>`, difficulty: 'medium', tags: ['redux-toolkit', 'redux', 'state-management'] },
      { id: 'react-48', q: 'Zustand and Jotai take different mental models from Redux/Context — explain "subscription-based" vs "top-down" state and how these two libraries differ from each other.', a: `<h4>Top-down (Context/Redux via React bindings)</h4>
<p>State lives conceptually "above" the components that read it, and updates flow down through the component tree via React's own render mechanism — a state change causes a re-render starting from wherever the state is read, propagating down through children unless memoization intervenes. Change detection is fundamentally tied to React's render cycle.</p>
<h4>Subscription-based (Zustand)</h4>
<p>Zustand keeps state in a plain store *outside* React entirely — a simple object with a <code>getState</code>/<code>setState</code>/<code>subscribe</code> API, much like a minimal Redux store without the action/reducer ceremony. Components subscribe directly to the store via a hook with a selector:</p>
<pre><code>const useStore = create((set) =&gt; ({
  count: 0,
  increment: () =&gt; set((s) =&gt; ({ count: s.count + 1 })),
}));

function Counter() {
  const count = useStore((state) =&gt; state.count); // subscribes ONLY to count
  return &lt;button onClick={() =&gt; useStore.getState().increment()}&gt;{count}&lt;/button&gt;;
}</code></pre>
<p>Only components whose selector result actually changed re-render — this is the selector pattern from react-41, and it's Zustand's core design, not an add-on. State can also be read/updated outside React components entirely (<code>useStore.getState()</code>), since the store isn't tied to React's tree at all.</p>
<h4>Atomic, bottom-up (Jotai)</h4>
<p>Jotai inverts the model further: instead of one big store object, state is composed of many small independent "atoms," each a tiny unit of state that components subscribe to individually, and atoms can derive from other atoms (computed/derived atoms that auto-update when their dependencies change).</p>
<pre><code>const countAtom = atom(0);
const doubledAtom = atom((get) =&gt; get(countAtom) * 2); // derived atom

function Counter() {
  const [count, setCount] = useAtom(countAtom); // subscribes only to this atom
  const doubled = useAtomValue(doubledAtom);
  return &lt;button onClick={() =&gt; setCount(c =&gt; c + 1)}&gt;{count} / {doubled}&lt;/button&gt;;
}</code></pre>
<p>Because each atom is independently subscribable, there's no need for manual selector functions to carve out a slice from one big object — the granularity is baked into how you model state in the first place (many small atoms vs one big store with selectors pulling slices out).</p>
<h4>Comparing the three mental models</h4>
<table><tr><th></th><th>Context</th><th>Zustand</th><th>Jotai</th></tr>
<tr><td>Where state lives</td><td>React tree (Provider)</td><td>External plain object</td><td>External atom graph</td></tr>
<tr><td>Re-render granularity</td><td>Whole Provider value</td><td>Per-selector</td><td>Per-atom</td></tr>
<tr><td>Readable outside React</td><td>No</td><td>Yes</td><td>Limited</td></tr>
<tr><td>Boilerplate</td><td>Provider wiring</td><td>Minimal</td><td>Minimal, atom-per-value</td></tr>
</table>
<p><strong>Interview insight:</strong> the key mental shift to articulate is that Context ties subscription granularity to the React tree structure (Provider boundaries), while Zustand/Jotai decouple state storage from React entirely and reintroduce fine-grained subscriptions via selectors/atoms — which is precisely the capability Context structurally lacks (react-41).</p>`, difficulty: 'medium', tags: ['zustand', 'jotai', 'state-management'] },
      { id: 'react-49', q: 'What is "stale-while-revalidate," and how do React Query/SWR use it for cache invalidation?', a: `<p>Stale-while-revalidate (SWR — also the name of the library popularizing this in the React ecosystem) is a caching strategy: serve the cached (possibly stale) data <em>immediately</em> for a fast perceived response, while simultaneously firing a background request to fetch fresh data and silently updating the UI when it arrives — the user never sees a blocking loading spinner for data that's already cached, even if that cached data might be outdated.</p>
<h4>How React Query/SWR apply this</h4>
<pre><code>const { data, isLoading, isFetching } = useQuery({
  queryKey: ['user', userId],
  queryFn: () =&gt; fetchUser(userId),
  staleTime: 60_000, // data considered "fresh" for 60s after fetching
});</code></pre>
<ul>
<li><strong>Cache keyed by query key</strong> — <code>['user', userId]</code> uniquely identifies this data; any component anywhere in the app calling <code>useQuery</code> with the same key shares the exact same cached data and in-flight request (automatic request de-duplication — two components mounting simultaneously with the same key trigger only one network call).</li>
<li><strong>staleTime vs cacheTime (gcTime)</strong> — <code>staleTime</code> is how long data is considered fresh enough to serve without refetching at all; after that, the cached data is still shown immediately (avoiding a loading state) but a background refetch is triggered. <code>cacheTime</code>/<code>gcTime</code> is how long unused data stays in memory before being garbage collected entirely.</li>
<li><strong>Automatic revalidation triggers</strong> — window refocus, network reconnect, component remount, or a manual <code>invalidateQueries</code> call after a mutation — each can trigger a background refetch without the UI ever fully clearing to a loading state if cached data already exists.</li>
</ul>
<h4>Cache invalidation after mutations</h4>
<pre><code>const mutation = useMutation({
  mutationFn: updateUser,
  onSuccess: () =&gt; {
    queryClient.invalidateQueries({ queryKey: ['user', userId] });
    // marks that cache entry stale — triggers a background refetch
    // for any currently-mounted component using that key
  },
});</code></pre>
<p>Invalidation marks specific cache entries as stale (rather than deleting them outright), so consumers immediately see the still-cached-but-now-stale data while a fresh fetch happens transparently in the background — combining instant perceived responsiveness with eventual consistency.</p>
<h4>Why this matters vs hand-rolled fetch-in-useEffect</h4>
<p>Hand-rolled data fetching typically shows a loading spinner on every mount, has no cross-component cache sharing (two components fetching the same resource duplicate the network call), and requires manually tracking when to refetch — SWR-style libraries solve all three as a first-class design goal, not an afterthought.</p>
<p><strong>Interview insight:</strong> the phrase "stale-while-revalidate treats slightly-out-of-date data as acceptable in exchange for instant perceived load time, then reconciles in the background" captures the actual UX tradeoff being made, which is the crux of why this pattern feels so much snappier than naive fetch-on-mount.</p>`, difficulty: 'medium', tags: ['react-query', 'swr', 'caching', 'data-fetching'] },
      { id: 'react-50', q: 'What is the distinction between "server state" and "client state," and why does conflating them cause problems?', a: `<p>This distinction, popularized heavily by the React Query/TanStack Query ecosystem, is one of the most useful architectural framings in modern React apps.</p>
<h4>Client state</h4>
<p>State that originates and lives entirely within the client — UI state like "is this modal open," "which tab is selected," form input values before submission, theme preference. You own this state fully; nothing external can change it out from under you, and there's no "server version" to reconcile with.</p>
<h4>Server state</h4>
<p>Data that actually lives on a server/database and is merely <em>cached</em> on the client — a user profile, a list of orders, search results. Critically, this data:</p>
<ul>
<li>Can become stale/outdated at any moment because something else (another user, another tab, a background job) can change it on the server without your client knowing.</li>
<li>Is fetched asynchronously and can fail, need retries, or need pagination.</li>
<li>Is often shared/needed by multiple, unrelated components across the app, requiring de-duplication if fetched independently.</li>
<li>Needs a notion of "freshness" (is this still valid, or should I refetch) that client state simply doesn't have — client state is always "correct" by definition since you're the sole owner of it.</li>
</ul>
<h4>Why conflating them causes problems</h4>
<p>Putting server state into a general-purpose client state manager (plain Redux, plain Context, component <code>useState</code>) means you have to hand-build all the machinery server-state inherently needs — loading/error tracking, cache invalidation, de-duplication across components, background refetching, retry logic, pagination — none of which general state managers provide out of the box, because they were designed for state <em>you</em> own and control synchronously.</p>
<pre><code>// Treating server state like client state — missing: caching, dedup,
// staleness tracking, retry, background refetch, cross-component sharing
const [user, setUser] = useState(null);
useEffect(() =&gt; { fetchUser(id).then(setUser); }, [id]);</code></pre>
<h4>The resulting architecture</h4>
<p>Modern React apps increasingly use two separate tools for the two separate concerns: React Query/SWR/RTK Query specifically for server state (they exist to solve exactly this list of needs), and something lighter — <code>useState</code>, <code>useReducer</code>, Zustand, or plain Context — purely for client state. Trying to make one tool (Redux, Context) handle both well requires reimplementing large parts of what dedicated server-state libraries already solved.</p>
<p><strong>Interview insight:</strong> a candidate who says "I default to React Query for anything that came from an API, and Zustand/local state for everything else" is signaling they've internalized this distinction as an architectural default, which is exactly the kind of pragmatic judgment senior interviews probe for.</p>`, difficulty: 'easy', tags: ['server-state', 'client-state', 'architecture'] },
      { id: 'react-51', q: 'Controlled forms can be slow at scale — what specifically causes this, and how does react-hook-form avoid it?', a: `<p>A fully controlled form — every input's value driven by React state, updated via <code>onChange</code> on every keystroke — re-renders the entire form component (and everything below it that isn't memoized) on every single keystroke in every field, because each keystroke calls a state setter, which schedules a re-render of the component owning that state.</p>
<pre><code>function Form() {
  const [values, setValues] = useState({ name: '', email: '', address: '', /* ...20 more fields */ });
  // ANY keystroke in ANY field re-renders this whole component and re-evaluates
  // every field's JSX, even though only one field's value actually changed
  return (
    &lt;&gt;
      &lt;input value={values.name} onChange={e =&gt; setValues(v =&gt; ({...v, name: e.target.value}))} /&gt;
      {/* ...19 more inputs, all re-rendering on every keystroke anywhere */}
    &lt;/&gt;
  );
}</code></pre>
<p>For a small form this is imperceptible; for large forms (20+ fields, complex validation, conditional field rendering, or fields with expensive per-keystroke logic like formatting/masking) this becomes visibly janky — every keystroke pays the cost of re-rendering and re-diffing the whole form tree.</p>
<h4>react-hook-form's approach: uncontrolled by default, subscription-based updates</h4>
<pre><code>const { register, handleSubmit, formState: { errors } } = useForm();

&lt;form onSubmit={handleSubmit(onSubmit)}&gt;
  &lt;input {...register('name', { required: true })} /&gt;
  &lt;input {...register('email')} /&gt;
&lt;/form&gt;</code></pre>
<p><code>register</code> attaches a ref and native event listeners directly to the DOM input rather than driving its value through React state — the input manages its own value natively (uncontrolled, react-8), and react-hook-form reads values imperatively via refs only when needed (on submit, or when a watched field is explicitly subscribed to via <code>watch()</code>). This means typing in one field does <strong>not</strong> trigger a React re-render of the form at all in the common case — the DOM input just updates itself natively, and React is only consulted when you actually need reactivity (displaying a validation error, conditionally showing a field).</p>
<h4>Selective re-rendering for validation feedback</h4>
<p>When validation does need to trigger a re-render (e.g. showing an error message under a field), react-hook-form uses a subscription model internally (each field's error state is its own subscribable slice) so only the components actually consuming that specific error re-render — not the whole form — mirroring the same selector-based fine-grained subscription idea from react-48.</p>
<h4>The tradeoff</h4>
<p>Because values live in the DOM rather than React state by default, reading the "current value" for immediate cross-field logic (e.g. "show field B only if field A currently equals X") requires explicitly subscribing via <code>watch()</code>, which does reintroduce re-renders for that specific subscribed field — a deliberate opt-in cost rather than the default behavior.</p>
<p><strong>Interview insight:</strong> the precise technical claim to make is "react-hook-form trades the ergonomics of always-synced React state for performance, by keeping inputs uncontrolled and only pulling values into React's world on demand (submit, explicit watch) rather than on every keystroke" — this is the same controlled-vs-uncontrolled tradeoff from react-8, applied deliberately at form-library scale.</p>`, difficulty: 'medium', tags: ['forms', 'react-hook-form', 'performance'] }
    ]},
    { title: 'Patterns & Architecture', questions: [
      { id: 'react-52', q: 'HOCs vs render props vs custom hooks — how did the "share logic between components" pattern evolve, and why did hooks largely win?', a: `<h4>Higher-Order Components (HOCs)</h4>
<p>A function that takes a component and returns a new, enhanced component — the original way to share cross-cutting logic (data fetching, subscriptions, auth checks) before hooks existed.</p>
<pre><code>function withUser(Component) {
  return function Wrapped(props) {
    const [user, setUser] = useState(null);
    useEffect(() =&gt; { fetchUser().then(setUser); }, []);
    return &lt;Component {...props} user={user} /&gt;;
  };
}
const ProfileWithUser = withUser(Profile);</code></pre>
<p>Problems: <strong>"wrapper hell"</strong> — composing several HOCs (<code>withUser(withTheme(withRouter(Component)))</code>) produces deep component tree nesting visible in DevTools, making debugging harder; <strong>prop name collisions</strong> — two HOCs both injecting a <code>data</code> prop silently clash; <strong>indirect, hard-to-trace data flow</strong> — you can't tell what props a component receives just by reading its own file, since injected props come from wherever it's wrapped.</p>
<h4>Render props</h4>
<p>A component takes a function as a prop (often <code>children</code>) and calls it with the shared data, letting the consumer decide what to render.</p>
<pre><code>&lt;UserFetcher&gt;
  {(user) =&gt; user ? &lt;Profile user={user} /&gt; : &lt;Spinner /&gt;}
&lt;/UserFetcher&gt;</code></pre>
<p>Fixes the prop-collision problem (the consumer explicitly destructures what it needs) but introduces its own nesting problem — combining several render-prop components produces deeply indented "pyramid of doom" JSX, and it's still an indirect way to share logic compared to just calling a function.</p>
<h4>Custom hooks — why they won</h4>
<pre><code>function useUser() {
  const [user, setUser] = useState(null);
  useEffect(() =&gt; { fetchUser().then(setUser); }, []);
  return user;
}
function Profile() {
  const user = useUser(); // no wrapper component, no nesting, no prop injection
  return user ? &lt;div&gt;{user.name}&lt;/div&gt; : &lt;Spinner /&gt;;
}</code></pre>
<p>Hooks share logic via plain function composition — no extra components in the tree at all, no wrapper hell, no prop collisions (you name the returned values yourself at the call site), and you can freely combine as many custom hooks as needed in one component without any nesting cost. Because hooks only became possible once function components could hold state (React 16.8), this pattern simply didn't exist before — HOCs and render props were the best available solutions given the constraints of the time (only class components could hold state, and sharing behavior across classes without inheritance required these tree-composition tricks).</p>
<h4>Where HOCs/render props still show up</h4>
<p>HOCs remain reasonable for cases that must wrap a component from the outside (e.g. <code>React.memo</code>, <code>connect()</code> from react-redux for legacy reasons, error boundaries — which cannot be expressed as hooks since they rely on class-only lifecycle methods, react-53), and render props still appear in some library APIs that predate widespread hooks adoption or need to render conditionally based on internal library state without assuming hooks usage.</p>
<p><strong>Interview insight:</strong> explaining the "wrapper hell" and "prop collision" failure modes concretely (not just "hooks are newer and better") shows you understand *why* the ecosystem moved, not just that it did — and correctly noting that error boundaries are the one prominent case hooks genuinely cannot replace is a strong specific detail.</p>`, difficulty: 'medium', tags: ['hocs', 'render-props', 'custom-hooks', 'patterns'] },
      { id: 'react-53', q: 'How do error boundaries work? What can they NOT catch, and why is componentDidCatch a class-only feature?', a: `<p>An error boundary is a component that catches JavaScript errors thrown anywhere in its child component tree during rendering, in lifecycle methods, and in constructors — logging the error and rendering a fallback UI instead of letting the error propagate and unmount the entire application (React's default behavior for an uncaught render error, since React 16, is to unmount the whole tree to avoid leaving the UI in a corrupted, partially-rendered state).</p>
<pre><code>class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    // called during the render phase — must be pure, used to set fallback state
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // called during the commit phase — side effects OK here (logging, reporting)
    logErrorToService(error, info.componentStack);
  }

  render() {
    if (this.state.hasError) return &lt;h1&gt;Something went wrong.&lt;/h1&gt;;
    return this.props.children;
  }
}</code></pre>
<h4>Why two separate methods?</h4>
<p>This mirrors React's render/commit phase split (react-5): <code>getDerivedStateFromError</code> runs during the render phase and must be a pure function (no side effects) since render can be discarded/retried — it exists purely to compute the fallback UI state. <code>componentDidCatch</code> runs during the commit phase, after the fallback has actually been committed, which is the safe place to perform side effects like logging to an error-reporting service (Sentry, Bugsnag) or triggering analytics.</p>
<h4>What error boundaries do NOT catch</h4>
<ul>
<li><strong>Errors in event handlers</strong> — a <code>throw</code> inside an <code>onClick</code> handler is just a regular synchronous JS error in that callback's execution context, not something React's render/commit machinery is involved in; use a plain <code>try/catch</code> in the handler itself.</li>
<li><strong>Errors in asynchronous code</strong> — <code>setTimeout</code> callbacks, promise rejections, <code>async/await</code> code — these execute outside of React's call stack for a render, so React has no opportunity to intercept them; handle with <code>.catch()</code>/<code>try-catch</code> directly.</li>
<li><strong>Errors during server-side rendering</strong> — error boundaries only work for client-side rendering errors caught during React's own render/commit cycle in the browser; SSR error handling requires separate server-side try/catch around the render call.</li>
<li><strong>Errors thrown in the error boundary itself</strong> — an error boundary can't catch its own errors; you need a parent boundary above it for that.</li>
</ul>
<h4>Why no hook equivalent exists</h4>
<p>There is currently no hook-based way to implement an error boundary — <code>componentDidCatch</code> and <code>getDerivedStateFromError</code> remain class-only. This is because catching an error requires React's internal machinery to associate a fiber with "the component whose subtree should be replaced by a fallback on error," a capability tied to how class component instances are recognized in the commit process; no equivalent hook lifecycle for "did an error occur in one of my descendants" has been introduced. In practice, most teams use the small <code>react-error-boundary</code> library rather than writing this class boilerplate themselves.</p>
<p><strong>Interview insight:</strong> the fact that error boundaries remain the one place classes are still effectively required is a well-known, specific gap — mentioning it unprompted signals real hands-on experience rather than textbook familiarity.</p>`, difficulty: 'easy', tags: ['error-boundaries', 'class-components', 'error-handling'] },
      { id: 'react-54', q: "Explain React's synthetic event system — why does React wrap native events, and how does event delegation work?", a: `<p>React doesn't attach event listeners directly to each DOM node you write <code>onClick={...}</code> on. Instead, it attaches a small number of listeners at the root of the app (historically at <code>document</code>; since React 17, at the root DOM container React renders into — the element passed to <code>ReactDOM.render</code> in React 17, or to <code>createRoot</code> in React 18+) and uses <strong>event delegation</strong> — relying on native DOM event bubbling to catch events at the root and then figuring out, via React's own fiber tree, which component(s) should handle it.</p>
<h4>SyntheticEvent — a cross-browser wrapper</h4>
<p>The object your handler receives (<code>e</code> in <code>onClick={e =&gt; ...}</code>) is a <code>SyntheticEvent</code> — a wrapper around the native browser event that normalizes inconsistent browser behavior (historically a bigger deal pre-evergreen-browsers) and exposes a consistent API (<code>e.target</code>, <code>e.preventDefault()</code>, <code>e.stopPropagation()</code>) regardless of underlying browser quirks. You can still access the real native event via <code>e.nativeEvent</code> if needed.</p>
<h4>Why delegate to one root listener instead of per-node listeners?</h4>
<ul>
<li><strong>Memory efficiency</strong> — a list of 10,000 clickable rows needs one listener total instead of 10,000 individual DOM listener registrations, meaningfully reducing memory overhead and setup/teardown cost as elements mount/unmount.</li>
<li><strong>Consistent handling regardless of DOM mutation</strong> — since the listener lives at the root, not on individual nodes, React doesn't need to re-attach/detach listeners as elements are added/removed from the DOM by reconciliation — it only needs to keep its internal fiber-to-handler mapping updated.</li>
<li><strong>Enables consistent behavior across portals</strong> — this is exactly the mechanism behind react-10's portal bubbling behavior: because delegation is based on the React tree (which the fiber-based dispatch logic tracks), not raw DOM ancestry, events bubble according to component nesting even when the actual DOM nodes are physically elsewhere in the document.</li>
</ul>
<h4>Event pooling — history (removed in React 17)</h4>
<p>In React 16 and earlier, <code>SyntheticEvent</code> objects were <strong>pooled</strong> — reused across multiple event dispatches for performance, meaning all fields were nulled out immediately after the handler finished executing synchronously. Accessing <code>e.target</code> asynchronously (e.g. inside a <code>setTimeout</code> or after an <code>await</code>) would return <code>null</code> unless you explicitly called <code>e.persist()</code> to opt that specific event instance out of pooling. React 17 removed event pooling entirely (modern JS engines handle object allocation/GC efficiently enough that the optimization was no longer worth the confusion), so <code>e.persist()</code> is now a no-op kept only for backward compatibility.</p>
<p><strong>Interview insight:</strong> knowing that pooling existed and was removed — and explaining *why* it's no longer needed (V8/modern engines' GC improvements outweighing the pooling optimization's benefit) — is a specific historical detail that separates candidates who've worked with React across multiple major versions from those who only know the current API surface.</p>`, difficulty: 'hard', tags: ['synthetic-events', 'event-delegation', 'internals'] },
      { id: 'react-55', q: 'What is hydration, what causes hydration mismatch errors, and how do you fix or avoid them?', a: `<p><strong>Hydration</strong> is the process of "activating" server-rendered HTML on the client — React walks the existing DOM (already rendered as static HTML by the server) and, instead of creating new DOM nodes from scratch, attaches event listeners and internal fiber state to the existing nodes, reusing them in place. The end goal is a page that appeared instantly (server HTML) and becomes interactive without a visible re-render/flash once React "takes over."</p>
<h4>What causes a hydration mismatch</h4>
<p>React's hydration process assumes the HTML the server sent matches <em>exactly</em> what the client-side render would produce, given the same props/state. A mismatch — the client's first render producing different markup than what's already in the DOM — triggers a hydration error (a warning in dev, and React will discard the mismatched DOM subtree and re-render it client-side to correct it, which causes a visible flash/layout shift and defeats the point of SSR for that section).</p>
<h4>Common causes</h4>
<ul>
<li><strong>Using browser-only APIs during the initial render</strong> — reading <code>window.innerWidth</code>, <code>localStorage</code>, or <code>navigator.userAgent</code> directly in the render body produces different output on the server (no <code>window</code>, so you'd need a guard) versus the client, causing mismatched output for anything derived from those values.</li>
<li><strong>Rendering timestamps or random values directly</strong> — <code>&lt;p&gt;{new Date().toLocaleString()}&lt;/p&gt;</code> or content derived from <code>Math.random()</code>/<code>Date.now()</code> will almost certainly differ between when the server rendered and when the client hydrates, even a few hundred milliseconds later.</li>
<li><strong>Invalid HTML nesting</strong> — e.g. a <code>&lt;div&gt;</code> inside a <code>&lt;p&gt;</code>, which the browser's HTML parser silently "corrects" by restructuring the DOM as it parses the server's HTML string — so the actual DOM the browser produces from your server HTML differs from what React's client-side render would produce for that same JSX, even though the JSX itself never changed.</li>
<li><strong>Browser extensions mutating the DOM before hydration</strong> (e.g. Grammarly injecting attributes into the body) — outside your control, but a well-known real-world source of hydration warnings.</li>
<li><strong>Conditionally rendering based on <code>typeof window !== 'undefined'</code> without care</strong> — deliberately rendering different content server vs client for legitimate reasons (e.g. showing a client-only widget) needs an explicit two-pass approach, not a naive conditional that mismatches on the very first hydration pass.</li>
</ul>
<h4>Fixes</h4>
<ul>
<li>Guard browser-only API access so it only runs after mount (inside <code>useEffect</code>, which never runs during SSR), and render a server-safe default/placeholder on the first pass — accepting a deliberate one-time client-side update after hydration rather than a mismatch.</li>
<li>Use <code>suppressHydrationWarning</code> sparingly and only for known, intentional, and cosmetically harmless differences (a classic example: rendering a live-updating "time ago" string where a few-hundred-millisecond mismatch is expected and irrelevant).</li>
<li>Fix invalid HTML nesting to match what the browser's parser will actually produce.</li>
<li>Use <code>useSyncExternalStore</code> with a server snapshot (react-25) for any value that legitimately differs between server and client environments, since it has a first-class API for exactly this (a separate <code>getServerSnapshot</code>).</li>
</ul>
<p><strong>Interview insight:</strong> the mental model to state clearly is "hydration mismatches happen because React trusts the server HTML and merely attaches behavior to it — it doesn't re-verify every node against a fresh render by default for performance reasons — so any server/client output difference surfaces as a correctness bug, not just a warning to ignore," which explains why these errors deserve to be taken seriously rather than suppressed reflexively.</p>`, difficulty: 'hard', tags: ['hydration', 'ssr', 'debugging'] },
      { id: 'react-56', q: 'What is the core philosophy behind React Testing Library, and how does it differ from testing implementation details with Enzyme-style shallow rendering?', a: `<p>React Testing Library (RTL) is built around one guiding principle, stated directly in its own documentation: <strong>"the more your tests resemble the way your software is used, the more confidence they can give you."</strong> Concretely, this means tests should interact with components the way a real user would — finding elements by visible text, label, or ARIA role, and firing real user-like events — rather than reaching into component internals.</p>
<h4>Contrast with Enzyme's shallow-rendering, implementation-focused approach</h4>
<pre><code>// Enzyme-style — testing IMPLEMENTATION details
const wrapper = shallow(&lt;Counter /&gt;);
expect(wrapper.state('count')).toBe(0); // reaches into internal state directly
wrapper.instance().increment(); // calls an internal method directly
expect(wrapper.find('.count-display').text()).toBe('1');</code></pre>
<pre><code>// RTL — testing BEHAVIOR, the way a user experiences it
render(&lt;Counter /&gt;);
expect(screen.getByText('0')).toBeInTheDocument();
fireEvent.click(screen.getByRole('button', { name: /increment/i }));
expect(screen.getByText('1')).toBeInTheDocument();</code></pre>
<p>The Enzyme test knows about internal state shape (<code>count</code>) and internal method names (<code>increment</code>) — if you refactor <code>Counter</code> to use a reducer instead of <code>useState</code>, or rename the internal method, the test breaks even though the component's actual user-facing behavior is completely unchanged. This is the core problem RTL's philosophy targets: <strong>tests coupled to implementation details give false negatives on refactors</strong> (breaking when internals change even though behavior is correct) and can give false positives (passing even when the actual rendered output is broken, since they never really assert on what the user sees).</p>
<h4>Querying priorities RTL encourages</h4>
<p>RTL's own query priority guide pushes you toward accessible queries first: <code>getByRole</code> (matches what assistive technology sees — the strongest signal since it verifies both behavior and accessibility simultaneously), then <code>getByLabelText</code>/<code>getByPlaceholderText</code>/<code>getByText</code>, and only as a last resort <code>getByTestId</code> (an explicit escape hatch for elements with no accessible way to query them, added deliberately rather than as the default). This ordering has the side effect of nudging developers toward writing more accessible markup, since tests become harder to write for inaccessible components.</p>
<h4>What this buys you in practice</h4>
<ul>
<li><strong>Refactor resilience</strong> — switching from class to function components, changing internal state shape, or restructuring hooks doesn't break tests as long as user-visible behavior is preserved.</li>
<li><strong>Real confidence</strong> — a passing test means a real user interaction produces the expected visible outcome, not just that an internal method was called correctly.</li>
<li><strong>Accessibility as a side effect</strong> — querying by role/label pushes toward semantic HTML and proper ARIA usage, since inaccessible components are painful to test with RTL by design.</li>
</ul>
<p><strong>Interview insight:</strong> the line that captures RTL's philosophy best for an interview: "test the contract your component has with its user, not the contract it has with itself" — this single sentence explains why shallow rendering, internal state assertions, and testing private methods are all discouraged under this model.</p>`, difficulty: 'medium', tags: ['testing', 'react-testing-library', 'best-practices'] }
    ]}
  ]
});
