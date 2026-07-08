window.QB = window.QB || [];
window.QB.push({
  id: 'javascript', title: 'JavaScript', icon: '⚡', order: 3,
  sections: [
    { title: 'Execution Model & Scope', questions: [
      { id: 'js-1', q: 'What is an execution context, and what exactly happens during the creation phase vs the execution phase?', a: `<p>An <strong>execution context (EC)</strong> is the environment in which JS code is evaluated — it tracks variables, function declarations, and the value of <code>this</code>. There are three kinds: the <strong>Global EC</strong> (one per program), <strong>Function ECs</strong> (one per function call), and <strong>Eval EC</strong>. Every function call pushes a new EC onto the call stack.</p>
<p>Each EC is created in two phases:</p>
<h4>1. Creation phase (a.k.a. "hoisting")</h4>
<ul>
<li>The <strong>Variable Environment</strong> and <strong>Lexical Environment</strong> are set up.</li>
<li><code>this</code> binding is determined (based on how the function was called).</li>
<li>The engine scans the code for <code>var</code> declarations and <strong>function declarations</strong>, allocating memory for them up front. <code>var</code>s are initialized to <code>undefined</code>; function declarations are fully initialized with the function object (so they're callable before their line runs).</li>
<li><code>let</code>/<code>const</code> are also registered but placed in the <strong>Temporal Dead Zone (TDZ)</strong> — memory exists, but accessing them throws a <code>ReferenceError</code> until their actual declaration line executes.</li>
<li>A reference to the outer lexical environment is stored, forming the <strong>scope chain</strong>.</li>
</ul>
<h4>2. Execution phase</h4>
<ul>
<li>Code runs top to bottom, line by line.</li>
<li>Assignments now actually happen — <code>var x = 5</code> assigns <code>5</code> (creation phase only declared <code>x</code> as <code>undefined</code>).</li>
<li>Function calls create and push new function ECs.</li>
</ul>
<pre><code>console.log(a); // undefined (declared, not yet assigned)
console.log(foo()); // "hi" — function declarations are fully hoisted
console.log(b); // ReferenceError: Cannot access 'b' before initialization (TDZ)

var a = 1;
let b = 2;
function foo() { return "hi"; }
</code></pre>
<p><strong>Interview insight:</strong> Interviewers use this to test whether you understand that hoisting isn't "moving code to the top" — it's a two-pass allocation process. Being able to explain <em>why</em> <code>let</code> throws instead of returning <code>undefined</code> (TDZ, not "no hoisting") is a strong signal.</p>` , difficulty: 'medium', tags: ['execution-context', 'hoisting'] },

      { id: 'js-2', q: 'Explain the call stack. What causes a "Maximum call stack size exceeded" error?', a: `<p>The <strong>call stack</strong> is a LIFO (last-in, first-out) data structure the JS engine uses to track function invocations. When a function is called, a new <strong>stack frame</strong> is pushed containing its local variables, arguments, and return address. When the function returns, its frame is popped.</p>
<pre><code>function multiply(a, b) { return a * b; }
function square(n) { return multiply(n, n); }
function printSquare(n) { console.log(square(n)); }

printSquare(5);
// Stack grows: [printSquare] -&gt; [printSquare, square] -&gt; [printSquare, square, multiply]
// Then unwinds as each returns.
</code></pre>
<p>Since JS is <strong>single-threaded</strong>, there is exactly one call stack, and it has a finite size (browser-dependent, typically a few thousand to ~15,000 frames depending on frame size). A <strong>"Maximum call stack size exceeded"</strong> (RangeError) happens when frames are pushed faster than they're popped — classically from unbounded recursion with no base case, or a base case that's never reached:</p>
<pre><code>function recurse(n) { return recurse(n + 1); } // no base case
recurse(0); // RangeError: Maximum call stack size exceeded
</code></pre>
<p>Fixes: add a correct base case, convert to iteration, or use a <strong>trampoline</strong> (see the recursion/trampoline question) to flatten recursive calls into a loop. Note that JS engines historically do <em>not</em> guarantee tail-call optimization even where the spec allows it (only Safari/JavaScriptCore implements proper tail calls) — so "just make it tail-recursive" is not a reliable fix in general JS code.</p>
<p><strong>Interview insight:</strong> Mention that the call stack is also what powers stack traces (<code>Error.stack</code>) and that async callbacks (via the event loop) get their own fresh, shallow stack — which is why async stack traces look so different (and why <code>async_hooks</code>/long-stack-trace libraries exist).</p>`, difficulty: 'easy', tags: ['call-stack', 'recursion'] },

      { id: 'js-3', q: 'Compare var, let, and const: hoisting behavior, scope, and the Temporal Dead Zone.', a: `<table><tr><th></th><th>var</th><th>let</th><th>const</th></tr>
<tr><td>Scope</td><td>function-scoped</td><td>block-scoped</td><td>block-scoped</td></tr>
<tr><td>Hoisted?</td><td>yes, initialized to <code>undefined</code></td><td>yes, but in TDZ</td><td>yes, but in TDZ</td></tr>
<tr><td>Re-declaration</td><td>allowed</td><td>SyntaxError</td><td>SyntaxError</td></tr>
<tr><td>Re-assignment</td><td>allowed</td><td>allowed</td><td>TypeError</td></tr>
<tr><td>Global object property?</td><td>yes (<code>window.x</code>)</td><td>no</td><td>no</td></tr>
</table>
<p>The <strong>Temporal Dead Zone (TDZ)</strong> is the span from the start of a block to the point where a <code>let</code>/<code>const</code> declaration is actually executed. The binding exists (that's why it shadows outer scope) but touching it throws:</p>
<pre><code>{
  console.log(typeof x); // 'undefined' -&gt; var, no TDZ issue
  console.log(typeof y); // ReferenceError (TDZ) -&gt; accessing y itself throws
  var x = 1;
  let y = 2;
}
</code></pre>
<p>Note <code>typeof</code> normally never throws for undeclared variables — the TDZ is the one exception where <code>typeof</code> <em>does</em> throw, because the identifier is declared but unusable.</p>
<p><strong>const</strong> does not mean immutable — it means the <em>binding</em> can't be reassigned. Object/array contents are still mutable:</p>
<pre><code>const arr = [1, 2];
arr.push(3);      // fine — mutating contents
arr = [4, 5];     // TypeError: Assignment to constant variable.
</code></pre>
<p>The classic <code>var</code> pitfall — function-scoping leaking loop variables — is why <code>let</code> was introduced; see the closure/loop question for a full trace.</p>
<p><strong>Interview insight:</strong> A sharp follow-up is "is <code>let</code> hoisted?" — many candidates say no. The correct answer is yes, it's hoisted to the top of the block, just left uninitialized (TDZ), which is observably different from "not hoisted at all" (which would make it a normal, non-shadowing global lookup instead of a ReferenceError).</p>`, difficulty: 'medium', tags: ['hoisting', 'tdz', 'var-let-const'] },

      { id: 'js-4', q: 'What is the scope chain, and how does lexical scoping determine it?', a: `<p><strong>Lexical scoping</strong> means a variable's scope is determined by <em>where it is written in the source code</em>, not by how or where the function is called (that would be dynamic scoping, which JS does not use for variables — only <code>this</code> behaves somewhat dynamically). When a function is defined, it captures a reference to the lexical environment it was defined in.</p>
<p>The <strong>scope chain</strong> is the ordered list of lexical environments the engine walks when resolving an identifier: local scope → enclosing function scope(s) → module/global scope. Resolution stops at the first match found.</p>
<pre><code>const x = 'global';

function outer() {
  const x = 'outer';
  function inner() {
    console.log(x); // 'outer' — found in the nearest enclosing scope
  }
  inner();
}
outer();
</code></pre>
<p>Crucially, the scope chain is fixed at <strong>definition time</strong>, not call time:</p>
<pre><code>function a() {
  const x = 'from a';
  b();
}
function b() {
  console.log(x); // ReferenceError — b's lexical parent is the global scope,
                   // not wherever it happened to be called from.
}
a();
</code></pre>
<p>If <code>b</code> were defined inside <code>a</code>, it would see <code>a</code>'s <code>x</code>; because it's defined at the top level, its scope chain is <code>b → global</code>, regardless of who calls it. This distinction — lookup based on write-time location, not call-time location — is exactly what makes closures predictable and is the mechanism closures rely on.</p>
<p><strong>Interview insight:</strong> Contrast with <code>this</code>, which (for regular functions) <em>is</em> resolved dynamically based on the call site — a common trap is assuming <code>this</code> follows lexical rules like variables do. Only arrow functions make <code>this</code> lexical.</p>`, difficulty: 'easy', tags: ['scope', 'lexical-scoping'] },

      { id: 'js-5', q: 'What is a closure? Give a practical use case beyond the textbook counter example.', a: `<p>A <strong>closure</strong> is formed when a function "remembers" the variables from its enclosing lexical scope even after that outer function has finished executing. Technically, every function in JS forms a closure over its lexical environment — the term just becomes interesting when the outer function has returned but its variables are still kept alive because an inner function references them.</p>
<pre><code>function makeCounter() {
  let count = 0; // captured by reference, not copied
  return {
    increment: () =&gt; ++count,
    reset: () =&gt; { count = 0; },
  };
}
const c = makeCounter();
c.increment(); c.increment();
console.log(c.increment()); // 3
// 'count' lives on in memory, privately, tied only to this closure instance.
</code></pre>
<p><strong>Practical uses beyond counters:</strong></p>
<ul>
<li><strong>Memoization</strong> — a closure over a <code>Map</code> cache (see the memoize question).</li>
<li><strong>Partial application / currying</strong> — <code>const add5 = curry(add)(5)</code> closes over the first argument.</li>
<li><strong>Event handler state</strong> without polluting global scope, e.g. each rendered list-row's click handler closes over that row's id.</li>
<li><strong>Data privacy / the module pattern</strong> — variables inaccessible from outside except through returned accessor functions (true encapsulation before <code>#privateFields</code> existed, and still common for factory functions).</li>
<li><strong>Debounce/throttle implementations</strong> — closing over a <code>timerId</code> across calls.</li>
<li><strong>Once-only initialization</strong>: <code>function once(fn) { let called = false, result; return (...args) =&gt; { if (!called) { called = true; result = fn(...args); } return result; }; }</code></li>
</ul>
<p>Under the hood, the engine keeps the outer function's variable environment alive on the heap (rather than popping it off the stack) as long as any inner function retains a reference to it — this is precisely why closures are also a common source of <strong>memory leaks</strong> if the captured scope holds large objects or DOM references that never get released.</p>
<p><strong>Interview insight:</strong> A strong answer distinguishes "closures capture variables by reference, not by value" — this is exactly the mechanism behind the classic loop bug, which is worth bringing up proactively.</p>`, difficulty: 'medium', tags: ['closures'] },

      { id: 'js-6', q: 'Predict the output: a for-loop with var and setTimeout inside. Then show four different ways to fix it to log 0,1,2 instead of 3,3,3.', a: `<pre><code>for (var i = 0; i &lt; 3; i++) {
  setTimeout(() =&gt; console.log(i), 0);
}
// Output: 3, 3, 3
</code></pre>
<p><strong>Why:</strong> <code>var</code> is function-scoped, so there is only <em>one</em> <code>i</code> shared across all three loop iterations — it lives in the enclosing function (or global) scope, not a fresh binding per iteration. The loop finishes synchronously (incrementing <code>i</code> to <code>3</code> and failing the <code>i &lt; 3</code> check) <em>before</em> the event loop ever gets a chance to run the queued <code>setTimeout</code> callbacks (macrotasks always run after the current synchronous script finishes). By the time any callback executes, all three closures look up the same <code>i</code>, which is now <code>3</code>.</p>
<h4>Fix 1 — use let (per-iteration binding)</h4>
<pre><code>for (let i = 0; i &lt; 3; i++) {
  setTimeout(() =&gt; console.log(i), 0);
} // 0, 1, 2
</code></pre>
<p>The spec special-cases <code>for(let ...)</code>: a <em>new</em> lexical binding of <code>i</code> is created for each iteration, and its value is copied from the previous iteration's binding before the loop body runs. Each closure captures its own distinct <code>i</code>.</p>
<h4>Fix 2 — IIFE to create a new scope per iteration</h4>
<pre><code>for (var i = 0; i &lt; 3; i++) {
  (function (j) {
    setTimeout(() =&gt; console.log(j), 0);
  })(i);
} // 0, 1, 2
</code></pre>
<h4>Fix 3 — pass the value as an extra setTimeout argument</h4>
<pre><code>for (var i = 0; i &lt; 3; i++) {
  setTimeout((j) =&gt; console.log(j), 0, i);
} // 0, 1, 2 — the 3rd+ args to setTimeout are forwarded to the callback
</code></pre>
<h4>Fix 4 — .bind to snapshot the current value</h4>
<pre><code>for (var i = 0; i &lt; 3; i++) {
  setTimeout(console.log.bind(null, i), 0);
} // 0, 1, 2
</code></pre>
<p><strong>Interview insight:</strong> The strongest answers explain the mechanism (per-iteration lexical environment for <code>let</code>) rather than just memorizing "use let." Also mention this bug is entirely about closures + scoping, not about <code>setTimeout</code> or async timing — replacing <code>setTimeout</code> with a synchronous callback (e.g. array <code>.forEach</code>) shows the same var/let contrast.</p>`, difficulty: 'hard', tags: ['closures', 'var-let-const', 'setTimeout'] },

      { id: 'js-7', q: 'What is the module pattern, and how does it use closures and IIFEs to achieve encapsulation?', a: `<p>Before ES modules, JS had no native way to hide implementation details — every top-level <code>var</code> polluted the global namespace. The <strong>module pattern</strong> solves this by wrapping code in an IIFE, which creates a private closure scope; only what's explicitly returned becomes public.</p>
<pre><code>const Counter = (function () {
  // private state — inaccessible from outside
  let count = 0;
  const MAX = 100;

  function validate(n) {
    return n &gt;= 0 &amp;&amp; n &lt;= MAX;
  }

  // public API — the only things exposed
  return {
    increment() {
      if (validate(count + 1)) count++;
      return count;
    },
    get value() {
      return count;
    },
  };
})();

Counter.increment();
console.log(Counter.value); // 1
console.log(Counter.count); // undefined — truly private, not just convention
</code></pre>
<p>This gives real information hiding: <code>count</code>, <code>MAX</code>, and <code>validate</code> only exist inside the closure created by the IIFE's execution; the returned object literal is the sole doorway in. This predates (and is functionally similar in intent to) ES class <code>#privateFields</code> and native ES modules (whose top-level scope is private by default, with <code>export</code> playing the role of the returned object).</p>
<p><strong>Revealing module pattern</strong> is a variant where all functions are defined privately first and then a map of references is returned at the bottom, keeping the "public API" readable in one place:</p>
<pre><code>const Module = (function () {
  function privateFn() { /* ... */ }
  function publicFn() { privateFn(); }
  return { publicFn }; // reveals only what's needed
})();
</code></pre>
<p><strong>Interview insight:</strong> Be ready to compare this to native ESM — with real modules, each file already has its own scope and <code>export</code>/<code>import</code> replace the manual IIFE-and-return-object dance, so the module pattern today is mostly seen in legacy code, UMD bundles, or when you deliberately want a singleton factory with private state inside a single script.</p>`, difficulty: 'medium', tags: ['closures', 'modules', 'iife'] },

      { id: 'js-8', q: 'What is an IIFE, why is it used, and what are the syntax variations?', a: `<p>An <strong>Immediately Invoked Function Expression (IIFE)</strong> is a function that is defined and executed in one step. It exists to create an isolated scope immediately, without leaving a named function reference lying around.</p>
<pre><code>(function () {
  console.log('runs immediately');
})();

(() =&gt; {
  console.log('arrow IIFE');
})();

(async () =&gt; {
  const data = await fetch('/api'); // top-level await inside an IIFE,
})();                               // useful before native TLA in ESM

!function () { console.log('unary-operator IIFE'); }();
+function () { console.log('also valid'); }();
</code></pre>
<p>The wrapping parens (or a leading unary operator) are necessary because <code>function</code> at the start of a statement is parsed as a <strong>function declaration</strong>, which requires a name and cannot be immediately invoked with trailing <code>()</code> — the parens force the parser to treat it as an expression instead.</p>
<p><strong>Historical/practical uses:</strong></p>
<ul>
<li><strong>Avoiding global namespace pollution</strong> — pre-module-bundler libraries (jQuery, Lodash builds) wrap their entire source in an IIFE so internal helpers don't leak as globals.</li>
<li><strong>The module pattern</strong> (see above) — private state via closure.</li>
<li><strong>Fixing the var-in-loop closure bug</strong> before <code>let</code> existed — creating a fresh scope per iteration.</li>
<li><strong>Top-level async work</strong> in environments without top-level <code>await</code> (older ESM/CommonJS, or inside a non-async outer function).</li>
</ul>
<p>Today, ES modules (each file already has its own top-level scope) and block-scoped <code>let</code>/<code>const</code> have removed most of the historical need for IIFEs, but they still appear in bundler output, UMD wrappers, and any snippet that needs a disposable scope inline.</p>
<p><strong>Interview insight:</strong> Know the "why parens" detail cold — it's a favorite quick-fire follow-up ("what happens if you remove the parens?" → <code>SyntaxError: Function statements require a function name</code>).</p>`, difficulty: 'easy', tags: ['iife', 'closures'] }
    ]},
    { title: 'The Event Loop (Deep Dive)', questions: [
      { id: 'js-9', q: 'Explain the JavaScript event loop end-to-end: call stack, Web APIs, task queue, microtask queue.', a: `<p>JS runs on a <strong>single thread</strong> with one call stack, yet the browser handles timers, network requests, and user input without blocking. The <strong>event loop</strong> is the mechanism that makes this possible by coordinating four pieces:</p>
<ol>
<li><strong>Call stack</strong> — where synchronous code executes, one frame at a time.</li>
<li><strong>Web APIs</strong> (browser-provided, outside the JS engine) — <code>setTimeout</code>, <code>fetch</code>, DOM events, <code>XMLHttpRequest</code>. When you call these, the browser handles the waiting <em>off</em> the JS thread and schedules a callback once the work is done.</li>
<li><strong>Macrotask (task) queue</strong> — completed <code>setTimeout</code>/<code>setInterval</code> callbacks, DOM events, <code>MessageChannel</code>, I/O, script execution itself, land here, one discrete "task" at a time.</li>
<li><strong>Microtask queue</strong> — Promise <code>.then</code>/<code>.catch</code>/<code>.finally</code> callbacks, <code>queueMicrotask</code>, and <code>MutationObserver</code> callbacks land here.</li>
</ol>
<p>The <strong>event loop algorithm</strong>, repeated forever:</p>
<pre><code>while (true) {
  task = macrotaskQueue.dequeue();  // 1. run ONE macrotask (or wait if empty)
  run(task);
  while (microtaskQueue.notEmpty()) { // 2. drain ALL microtasks completely
    run(microtaskQueue.dequeue());    //    (including new ones queued during this drain)
  }
  if (shouldRender()) {                // 3. maybe render (rAF callbacks, style/layout/paint)
    render();
  }
}
</code></pre>
<p>The critical rule: <strong>after every single macrotask, the entire microtask queue is fully drained before the next macrotask runs</strong> — even if new microtasks are added while draining. Rendering can only happen between macrotasks, never in the middle of one, and never while microtasks are still pending.</p>
<pre><code>console.log('1: sync');
setTimeout(() =&gt; console.log('2: macrotask'), 0);
Promise.resolve().then(() =&gt; console.log('3: microtask'));
console.log('4: sync');
// Output: 1: sync, 4: sync, 3: microtask, 2: macrotask
// Sync code (the initial script IS a macrotask) finishes first,
// then microtasks drain, THEN the next macrotask (the timeout) runs.
</code></pre>
<p><strong>Interview insight:</strong> Say explicitly that "the initial script execution is itself the first macrotask" — this resolves the common confusion of "wait, isn't sync code not in a queue at all?" It is a task, just one that's already running.</p>`, difficulty: 'hard', tags: ['event-loop'] },

      { id: 'js-10', q: 'What is the exact difference between microtasks and macrotasks, and what determines their relative ordering?', a: `<table><tr><th></th><th>Macrotasks (tasks)</th><th>Microtasks</th></tr>
<tr><td>Examples</td><td><code>setTimeout</code>, <code>setInterval</code>, <code>setImmediate</code> (Node), I/O, UI events, <code>postMessage</code>, initial script run</td><td>Promise callbacks, <code>queueMicrotask</code>, <code>MutationObserver</code>, <code>process.nextTick</code> (Node, even higher priority)</td></tr>
<tr><td>Per event-loop turn</td><td>exactly ONE is dequeued and run</td><td>ALL currently queued ones run, and any microtasks they enqueue ALSO run before returning</td></tr>
<tr><td>Rendering</td><td>can occur after, between tasks</td><td>never interrupts a microtask drain</td></tr>
<tr><td>Starvation risk</td><td>can be starved by microtasks</td><td>can starve macrotasks (see js-13)</td></tr>
</table>
<p>The ordering rule that trips people up: microtasks queued <em>during</em> a microtask drain are <strong>not</strong> deferred to the next loop turn — they run in the <em>same</em> drain, before control returns to the macrotask queue.</p>
<pre><code>Promise.resolve().then(() =&gt; {
  console.log('A');
  Promise.resolve().then(() =&gt; console.log('B')); // queued mid-drain
});
Promise.resolve().then(() =&gt; console.log('C'));
setTimeout(() =&gt; console.log('D'), 0);
// Output: A, C, B, D
// A and C were queued first (FIFO), so they run first.
// B is queued while draining, but the drain isn't over — it still runs before D.
// D (macrotask) only runs after the ENTIRE microtask queue is empty.
</code></pre>
<p>This is why a chain of recursively-resolving promises can delay a <code>setTimeout(fn, 0)</code> indefinitely — the queue never becomes empty long enough for the loop to move to the next macrotask (see the starvation question).</p>
<p><strong>Interview insight:</strong> Node.js has an extra wrinkle worth naming: <code>process.nextTick</code> queue drains even before the microtask (Promise) queue, and between every phase of Node's libuv event loop (timers, I/O callbacks, etc.) — the browser has no equivalent of <code>nextTick</code>.</p>`, difficulty: 'hard', tags: ['event-loop', 'microtasks', 'macrotasks'] },

      { id: 'js-11', q: 'Where exactly do Promise callbacks, queueMicrotask, and MutationObserver get scheduled, versus setTimeout, setInterval, and DOM events?', a: `<p>Everything ultimately funnels into one of two queues, but it's easy to misremember which API goes where:</p>
<table><tr><th>API</th><th>Queue</th><th>Notes</th></tr>
<tr><td><code>promise.then/catch/finally</code></td><td>Microtask</td><td>Runs as soon as the promise settles and the stack is clear</td></tr>
<tr><td><code>queueMicrotask(fn)</code></td><td>Microtask</td><td>Direct, explicit way to schedule a microtask without creating a Promise</td></tr>
<tr><td><code>MutationObserver</code> callback</td><td>Microtask</td><td>Batches DOM mutations; fires once per microtask checkpoint, not per mutation</td></tr>
<tr><td><code>async function</code> code after <code>await</code></td><td>Microtask</td><td>Desugars to a <code>.then()</code> continuation — see js-38</td></tr>
<tr><td><code>setTimeout / setInterval</code></td><td>Macrotask</td><td>Minimum delay only, never guaranteed exact timing</td></tr>
<tr><td>DOM events (click, input, etc.)</td><td>Macrotask</td><td>Each dispatched event is its own task</td></tr>
<tr><td><code>requestAnimationFrame</code></td><td>Neither — its own rendering-pipeline step</td><td>Runs right before a repaint, not via either queue (see js-12)</td></tr>
<tr><td><code>requestIdleCallback</code></td><td>Macrotask-like, runs when the loop is otherwise idle</td><td>No timing guarantee; runs after rendering if there's idle time left</td></tr>
</table>
<p>A quick mental model: <strong>"Promise-flavored" async → microtask; "timer/event-flavored" async → macrotask.</strong> The one true exception to memorize is <code>async/await</code> — it looks synchronous but is 100% microtask-based once it hits an <code>await</code>.</p>
<pre><code>setTimeout(() =&gt; console.log('timeout'), 0);
queueMicrotask(() =&gt; console.log('microtask'));
new MutationObserver(() =&gt; console.log('mutation')).observe(document.body, { childList: true });
document.body.appendChild(document.createElement('div')); // triggers the mutation
Promise.resolve().then(() =&gt; console.log('promise'));
// Output order: microtask, mutation, promise, timeout
// (all three microtask-queue items drain before the timeout macrotask)
</code></pre>
<p><strong>Interview insight:</strong> Bring up <code>MutationObserver</code> unprompted — it's the historically clever "microtask hack" (e.g. old versions of Zone.js / Angular) used to schedule a microtask in engines before <code>queueMicrotask</code> existed, by mutating a dummy text node purely to trigger the observer callback.</p>`, difficulty: 'medium', tags: ['event-loop', 'microtasks', 'mutationobserver'] },

      { id: 'js-12', q: "How does requestAnimationFrame fit into the event loop, and what are the browser's rendering steps around it?", a: `<p><code>requestAnimationFrame(callback)</code> schedules <code>callback</code> to run <strong>right before the browser's next repaint</strong> — typically synced to the display's refresh rate (60Hz → ~16.7ms per frame). It is neither a microtask nor a macrotask; it's a distinct step in the browser's per-frame rendering pipeline.</p>
<p>A simplified per-frame sequence in the browser's main loop:</p>
<pre><code>1. Run one macrotask from the task queue (or handle an input event)
2. Drain the ENTIRE microtask queue
3. If it's time to render (~every 16.7ms, and there IS something to paint):
   a. Run resize/scroll event handlers
   b. Run rAF callbacks (in the order they were requested)
   c. Recalculate style
   d. Layout (reflow)
   e. Paint
   f. Composite
4. If idle time remains, run requestIdleCallback callbacks
5. Go back to step 1
</code></pre>
<p>Key implications:</p>
<ul>
<li><strong>rAF callbacks run before layout/paint of the current frame</strong>, so DOM changes made inside a rAF callback are batched into the same paint — this is why rAF is the right tool for JS-driven animation (read layout, mutate, and it's reflected in the very next frame) instead of <code>setTimeout</code>, which has no relationship to the paint cycle and can cause jank or dropped frames.</li>
<li>Microtasks queued inside a rAF callback still drain before the browser moves on to style/layout/paint for that frame.</li>
<li>If a tab is backgrounded/hidden, browsers throttle or fully pause rAF (unlike <code>setInterval</code>, which keeps firing, just heavily throttled) — a reason rAF is preferred for animation loops.</li>
<li>Rendering is opportunistic — the browser will skip the render step entirely if nothing changed or if the main thread is too busy, meaning rAF callbacks can be skipped/coalesced under load.</li>
</ul>
<p><strong>Interview insight:</strong> A great way to demonstrate depth: "reading <code>offsetHeight</code> inside a rAF callback right after mutating a style forces a synchronous layout ('layout thrashing') — batch your DOM reads before your writes within the callback to avoid forced reflows."</p>`, difficulty: 'medium', tags: ['event-loop', 'requestAnimationFrame', 'rendering'] },

      { id: 'js-13', q: 'What is microtask starvation? Show an example where a promise chain blocks rendering and timers.', a: `<p><strong>Microtask starvation</strong> happens because the event loop's contract is "drain the ENTIRE microtask queue before doing anything else" (moving to the next macrotask, or rendering). If code keeps enqueueing new microtasks faster than they can be drained to zero, the loop never proceeds — starving <code>setTimeout</code> callbacks, user input handling, and rendering indefinitely.</p>
<pre><code>function loopForever() {
  Promise.resolve().then(loopForever); // recursively re-queues a microtask
}
loopForever();

setTimeout(() =&gt; console.log('never runs'), 0);
// The page will completely freeze: no repaint, no timer, no click handler
// ever fires, because the microtask queue is never empty long enough
// for the event loop to advance to the macrotask/render step.
</code></pre>
<p>This is subtly different from a classic infinite <code>while(true)</code> loop (which blocks the single stack frame synchronously and is easy to spot in profiling as "one long task"). A microtask starvation bug looks like a series of very short, individually fast tasks — the stack keeps emptying and refilling — but the loop conceptually never reaches the "next macrotask" step, so from the outside it looks identical to a frozen tab. DevTools Performance traces show it as an unbroken train of tiny "Promise.then" / "run microtasks" entries with zero gaps for rendering.</p>
<p><strong>Realistic causes:</strong> a recursive retry-on-promise-rejection loop with no delay, a "poll for condition" implemented via recursive <code>.then()</code> instead of <code>setTimeout</code>, or chaining <code>.then()</code> unboundedly over a very large array without ever yielding.</p>
<p><strong>Fix:</strong> periodically yield back to the macrotask queue, e.g. replace a step of the recursive chain with <code>await new Promise(r =&gt; setTimeout(r, 0))</code>, or use <code>requestIdleCallback</code>/chunked processing so the browser gets a chance to run other tasks and repaint between chunks.</p>
<p><strong>Interview insight:</strong> This question tests whether a candidate actually understands "drain fully" vs "run one" — many people can recite that microtasks run before macrotasks but don't realize that property can be weaponized into a total freeze, unlike a single slow macrotask which merely delays (but doesn't structurally block) the next task.</p>`, difficulty: 'hard', tags: ['event-loop', 'microtasks', 'performance'] },

      { id: 'js-14', q: 'Predict the output, with a step-by-step trace: sync code, setTimeout, and two chained promises.', a: `<pre><code>console.log('1');

setTimeout(() =&gt; console.log('2'), 0);

Promise.resolve()
  .then(() =&gt; console.log('3'))
  .then(() =&gt; console.log('4'));

Promise.resolve().then(() =&gt; console.log('5'));

console.log('6');
</code></pre>
<p><strong>Output: 1, 6, 3, 5, 4, 2</strong></p>
<p>Step-by-step:</p>
<ol>
<li>The initial script runs synchronously as a macrotask. <code>console.log('1')</code> executes → prints <strong>1</strong>.</li>
<li><code>setTimeout</code> registers its callback with the Web API/timer subsystem; after the (0ms, but practically ~≥1ms) delay it will be placed on the <strong>macrotask queue</strong>. Nothing runs yet.</li>
<li><code>Promise.resolve()</code> is already-resolved, so <code>.then(() =&gt; console.log('3'))</code> immediately queues its callback on the <strong>microtask queue</strong>. <code>.then(() =&gt; console.log('4'))</code> is chained onto the promise returned by the first <code>.then</code> — it can't run until that first callback (3) actually executes and settles, so it is NOT queued yet.</li>
<li>The second <code>Promise.resolve().then(() =&gt; console.log('5'))</code> queues its callback on the microtask queue, after (3)'s callback.</li>
<li><code>console.log('6')</code> runs synchronously → prints <strong>6</strong>.</li>
<li>Synchronous script is done. The engine now drains the microtask queue fully: first the callback logging <strong>3</strong> runs — this settles that <code>.then()</code>'s returned promise, which immediately queues the "4" callback onto the microtask queue (append to the end, since we're mid-drain). Next in queue is the "5" callback → prints <strong>5</strong>. Queue still isn't empty (the newly-added "4" callback is there) → it runs → prints <strong>4</strong>.</li>
<li>Microtask queue is now empty. The event loop proceeds to the macrotask queue and runs the <code>setTimeout</code> callback → prints <strong>2</strong>.</li>
</ol>
<p><strong>Interview insight:</strong> The subtlety interviewers are probing for is step 6: candidates often guess <strong>3, 4, 5</strong> in order because they read the source top-to-bottom, missing that "4" has to wait for "3" to actually settle its own promise and get freshly re-queued — it does NOT jump the line ahead of "5", which was already queued first.</p>`, difficulty: 'hard', tags: ['event-loop', 'predict-output', 'promises'] },

      { id: 'js-15', q: 'Predict the output, with a step-by-step trace: async/await mixed with setTimeout and console.log.', a: `<pre><code>console.log('start');

async function asyncFn() {
  console.log('async start');
  await null;
  console.log('async end');
}

setTimeout(() =&gt; console.log('timeout'), 0);

asyncFn();

Promise.resolve().then(() =&gt; console.log('promise'));

console.log('end');
</code></pre>
<p><strong>Output: start, async start, end, async end, promise, timeout</strong></p>
<p>Step-by-step:</p>
<ol>
<li><code>console.log('start')</code> runs → <strong>start</strong>.</li>
<li><code>setTimeout</code> schedules its callback onto the macrotask queue for later; nothing runs now.</li>
<li><code>asyncFn()</code> is called. Code inside an <code>async function</code> runs <strong>synchronously</strong> until the first <code>await</code> — so <code>console.log('async start')</code> runs immediately → <strong>async start</strong>. Then <code>await null</code> is hit: the value is wrapped as a resolved promise, and the rest of the function (<code>console.log('async end')</code> onward) is suspended and scheduled as a microtask continuation. Control returns to the caller <em>immediately</em> — <code>asyncFn()</code>'s call itself doesn't block.</li>
<li>Back in the outer script, <code>Promise.resolve().then(...)</code> queues the "promise" callback onto the microtask queue (after the "async end" continuation, which was queued first in step 3).</li>
<li><code>console.log('end')</code> runs synchronously → <strong>end</strong>.</li>
<li>Synchronous script finishes. Microtask queue is drained in order: the suspended <code>asyncFn</code> continuation resumes first → prints <strong>async end</strong>; then the "promise" callback runs → prints <strong>promise</strong>.</li>
<li>Microtask queue empty → event loop proceeds to the macrotask queue → <code>setTimeout</code> callback runs → prints <strong>timeout</strong>.</li>
</ol>
<p>The key insight: <strong>an <code>async function</code> call is synchronous up to its first <code>await</code></strong> — this is why "async start" prints before "end", but everything after the <code>await</code> is deferred behind the currently-executing synchronous script and anything already queued as a microtask ahead of it.</p>
<p><strong>Interview insight:</strong> A common wrong answer swaps "async end" and "promise" — remind yourself that whichever microtask was <em>enqueued first</em> wins, and <code>await</code> enqueues its continuation the moment it's reached, which in this trace happens before the explicit <code>Promise.resolve().then()</code> line executes.</p>`, difficulty: 'hard', tags: ['event-loop', 'predict-output', 'async-await'] },

      { id: 'js-16', q: 'Predict the output, with a step-by-step trace: nested setTimeouts, nested promises, and queueMicrotask together.', a: `<pre><code>console.log('A');

setTimeout(() =&gt; {
  console.log('B');
  Promise.resolve().then(() =&gt; console.log('C'));
}, 0);

queueMicrotask(() =&gt; console.log('D'));

Promise.resolve().then(() =&gt; {
  console.log('E');
  setTimeout(() =&gt; console.log('F'), 0);
});

console.log('G');
</code></pre>
<p><strong>Output: A, G, D, E, B, C, F</strong></p>
<p>Step-by-step:</p>
<ol>
<li><code>console.log('A')</code> → <strong>A</strong>.</li>
<li><code>setTimeout(...)</code> #1 registers; its callback (which logs B and later queues a promise for C) goes to the macrotask queue after its delay elapses.</li>
<li><code>queueMicrotask(() =&gt; console.log('D'))</code> queues directly onto the microtask queue.</li>
<li><code>Promise.resolve().then(...)</code> queues its callback (E, which itself will schedule setTimeout #2) onto the microtask queue, after D.</li>
<li><code>console.log('G')</code> → <strong>G</strong>.</li>
<li>Synchronous script ends. Drain microtasks: D's callback runs → <strong>D</strong>. Next, E's callback runs → <strong>E</strong>, and inside it, <code>setTimeout(() =&gt; console.log('F'), 0)</code> registers a NEW macrotask (call it timeout #2) — this does not affect the current microtask drain since it's a macrotask, not a microtask. Microtask queue is now empty.</li>
<li>Event loop moves to the macrotask queue. Timeout #1 (registered before timeout #2) runs first — FIFO among macrotasks with equal delay: prints <strong>B</strong>, and inside it, queues a new microtask for C.</li>
<li>Before the event loop can take the NEXT macrotask, it must drain microtasks again — the C callback runs now → prints <strong>C</strong>.</li>
<li>Microtask queue empty again → event loop takes the next macrotask: timeout #2 → prints <strong>F</strong>.</li>
</ol>
<p>This demonstrates the full "one macrotask, then drain all microtasks, repeat" cycle across multiple rounds, including a macrotask that spawns another macrotask (F runs last, after everything spawned by B/C has resolved) and a microtask that spawns a macrotask (E → registers F, but F still has to wait its turn in the queue behind the already-registered timeout #1/B).</p>
<p><strong>Interview insight:</strong> This is the kind of question senior candidates should be able to trace on a whiteboard queue-by-queue — draw two boxes (macrotask queue, microtask queue) and physically move items between them as you narrate; it's far less error-prone than trying to hold it all in your head.</p>`, difficulty: 'hard', tags: ['event-loop', 'predict-output'] }
    ]},
    { title: 'this, Prototypes & OOP', questions: [
      { id: 'js-17', q: 'Explain the rules that determine what "this" is bound to, in order of precedence.', a: `<p>Unlike lexically-scoped variables, <code>this</code> for a regular function is determined <strong>dynamically, by the call site</strong> — how the function is invoked, not where it's defined. There are five rules, checked in this precedence order (highest wins):</p>
<ol>
<li><strong>New binding</strong> — <code>new Fn()</code>: <code>this</code> is a brand-new object linked to <code>Fn.prototype</code>.</li>
<li><strong>Explicit binding</strong> — <code>fn.call(obj)</code>, <code>fn.apply(obj)</code>, or a function pre-bound with <code>fn.bind(obj)</code>: <code>this</code> is forced to be <code>obj</code>. A <code>bind</code>-created function's <code>this</code> is permanently locked and cannot be overridden even by <code>new</code>-calling it in most engines' primitive sense (actually, calling a bound function with <code>new</code> ignores the bound <code>this</code> and follows normal <code>new</code> semantics — a common gotcha).</li>
<li><strong>Implicit binding</strong> — <code>obj.method()</code>: <code>this</code> is whatever object appears immediately to the left of the dot at the call site.</li>
<li><strong>Default binding</strong> — a bare function call <code>fn()</code>: <code>this</code> is <code>undefined</code> in strict mode, or the global object (<code>window</code>/<code>globalThis</code>) in sloppy mode.</li>
<li><strong>Arrow functions have no <code>this</code> of their own</strong> — they don't participate in the above rules at all. They lexically inherit <code>this</code> from their enclosing scope at definition time, permanently, and cannot be re-bound by <code>call</code>/<code>apply</code>/<code>bind</code>.</li>
</ol>
<pre><code>const obj = {
  name: 'obj',
  regular() { console.log(this.name); },
  arrow: () =&gt; console.log(this.name), // 'this' comes from enclosing (module/global) scope
};
obj.regular();          // 'obj' — implicit binding
const detached = obj.regular;
detached();              // undefined (strict) — default binding; the object is lost!
detached.call(obj);      // 'obj' — explicit binding wins over default
obj.arrow();              // undefined/global name — arrow ignored implicit binding entirely

function Foo() { this.x = 1; }
const f = new Foo();     // new binding — this = fresh object
</code></pre>
<p>The classic real-world bug is <strong>"losing this"</strong> when passing a method as a callback (<code>detached</code> above, or <code>setTimeout(obj.regular, 100)</code>, or <code>btn.addEventListener('click', obj.regular)</code>) — the function is invoked as a bare call by the caller, so default binding applies, not implicit binding. Fixes: <code>.bind(obj)</code>, an arrow-function wrapper, or defining the method as a class field arrow function.</p>
<p><strong>Interview insight:</strong> Memorize the precedence order and demonstrate it with the "detached method" bug — it's the single most common <code>this</code> question in real interviews.</p>`, difficulty: 'medium', tags: ['this', 'binding'] },

      { id: 'js-18', q: 'What is the difference between call, apply, and bind? Write a polyfill for Function.prototype.bind.', a: `<p>All three let you explicitly set what <code>this</code> refers to inside a function, but differ in argument passing and timing:</p>
<table><tr><th></th><th>call</th><th>apply</th><th>bind</th></tr>
<tr><td>Arguments</td><td>comma-separated: <code>fn.call(ctx, a, b)</code></td><td>array: <code>fn.apply(ctx, [a, b])</code></td><td>comma-separated, partially applicable</td></tr>
<tr><td>Invocation</td><td>immediate</td><td>immediate</td><td>returns a NEW function, invoked later</td></tr>
<tr><td>Use case</td><td>known, fixed arg list</td><td>args already in an array (e.g. <code>Math.max.apply(null, arr)</code>)</td><td>event handlers, partial application, currying</td></tr>
</table>
<pre><code>function greet(greeting, punct) { return greeting + ', ' + this.name + punct; }
const person = { name: 'Ada' };
greet.call(person, 'Hi', '!');    // 'Hi, Ada!'
greet.apply(person, ['Hi', '!']); // 'Hi, Ada!'
const bound = greet.bind(person, 'Hi');
bound('!');                        // 'Hi, Ada!' — extra args at call time are appended
</code></pre>
<h4>Polyfill for bind</h4>
<pre><code>Function.prototype.myBind = function (ctx, ...boundArgs) {
  if (typeof this !== 'function') {
    throw new TypeError('myBind must be called on a function');
  }
  const targetFn = this; // the function myBind was called on

  function boundFn(...callArgs) {
    // If invoked with 'new', 'this' inside boundFn is the new instance —
    // ignore the bound context in that case (real bind() has this behavior).
    const isNewCall = this instanceof boundFn;
    return targetFn.apply(
      isNewCall ? this : ctx,
      [...boundArgs, ...callArgs]
    );
  }

  // Preserve the prototype chain so 'instanceof' still works
  // when the bound function is used as a constructor.
  if (targetFn.prototype) {
    boundFn.prototype = Object.create(targetFn.prototype);
  }
  return boundFn;
};

function Person(name) { this.name = name; }
const BoundPerson = Person.myBind(null, );
const p = new BoundPerson('Ada');
console.log(p.name, p instanceof Person); // 'Ada' true
</code></pre>
<p>Key correctness details a real polyfill must handle: forwarding all arguments (bound + call-time, via rest/spread), supporting the function being used as a constructor with <code>new</code> (in which case the bound <code>this</code> is discarded), and preserving the prototype chain for <code>instanceof</code>.</p>
<p><strong>Interview insight:</strong> The "what if the bound function is called with <code>new</code>" edge case is exactly what separates a memorized answer from real understanding — most naive polyfills fail this without the <code>instanceof boundFn</code> check.</p>`, difficulty: 'hard', tags: ['this', 'bind', 'polyfill'] },

      { id: 'js-19', q: 'What is the prototype chain, and how does the engine resolve a property lookup like obj.foo?', a: `<p>Every JS object has an internal, hidden link — <code>[[Prototype]]</code> — to another object (or <code>null</code>). When you access <code>obj.foo</code>, the engine:</p>
<ol>
<li>Checks if <code>obj</code> has an <strong>own property</strong> called <code>foo</code>. If yes, returns it (whether it's a value or an accessor).</li>
<li>If not, follows <code>obj.[[Prototype]]</code> and checks that object's own properties.</li>
<li>Repeats up the chain until either <code>foo</code> is found, or the chain ends at <code>null</code> (the prototype of <code>Object.prototype</code> is <code>null</code>) — in which case the result is <code>undefined</code>.</li>
</ol>
<pre><code>const animal = { eats: true };
const rabbit = Object.create(animal); // rabbit.[[Prototype]] === animal
rabbit.jumps = true;

console.log(rabbit.jumps); // true — own property
console.log(rabbit.eats);  // true — found on animal via the chain
console.log(rabbit.toString); // [Function] — found even further up, on Object.prototype

// The full chain here: rabbit -&gt; animal -&gt; Object.prototype -&gt; null
console.log(Object.getPrototypeOf(Object.prototype)); // null
</code></pre>
<p>This is exactly how methods "inherit": array instances don't each carry their own copy of <code>.map</code>/<code>.filter</code> — they all share a single <code>Array.prototype</code> object found one hop up the chain. Writing to a property (<code>rabbit.eats = false</code>) never walks the chain — it always creates/updates an <strong>own</strong> property on <code>rabbit</code>, shadowing the inherited one, which is why mutation and lookup have asymmetric behavior.</p>
<p>Lookups walk the <em>entire</em> chain on every access unless the engine's inline caches have memoized the shape — this is one reason very deep prototype chains (or objects transitioning shapes a lot) can hurt performance in hot paths.</p>
<p><strong>Interview insight:</strong> Mention <code>hasOwnProperty</code> (or the safer <code>Object.hasOwn</code>) vs the <code>in</code> operator — <code>'eats' in rabbit</code> is <code>true</code> (walks the chain) while <code>rabbit.hasOwnProperty('eats')</code> is <code>false</code> (own properties only). Confusing these is a common bug source in <code>for...in</code> loops that don't filter with <code>hasOwnProperty</code>.</p>`, difficulty: 'easy', tags: ['prototype', 'inheritance'] },

      { id: 'js-20', q: 'What is the difference between __proto__ and prototype?', a: `<p>These are two completely different things that happen to share the word "proto," and confusing them is one of the most common sources of prototype confusion.</p>
<table><tr><th></th><th><code>prototype</code></th><th><code>__proto__</code> (and <code>[[Prototype]]</code>)</th></tr>
<tr><td>Exists on</td><td>Functions only (specifically, functions usable as constructors)</td><td>Every object</td></tr>
<tr><td>Purpose</td><td>The object that will become the <code>[[Prototype]]</code> of instances created via <code>new Fn()</code></td><td>The actual internal link to this object's own prototype — used during property lookup</td></tr>
<tr><td>Standard access</td><td><code>Fn.prototype</code></td><td><code>Object.getPrototypeOf(obj)</code> / <code>Object.setPrototypeOf(obj, p)</code> (preferred over the legacy <code>__proto__</code> accessor)</td></tr>
</table>
<pre><code>function Dog(name) { this.name = name; }
Dog.prototype.bark = function () { return this.name + ' says woof'; };

const rex = new Dog('Rex');

console.log(rex.__proto__ === Dog.prototype); // true — this IS the actual link
console.log(Dog.prototype.constructor === Dog); // true — back-reference
console.log(rex.prototype); // undefined — instances don't have a .prototype property
console.log(typeof Dog.prototype); // 'object'
</code></pre>
<p>In short: <strong><code>Fn.prototype</code></strong> is a plan/blueprint object that lives on the constructor function and is used only at the moment <code>new</code> creates an instance (it becomes that instance's <code>[[Prototype]]</code>). <strong><code>obj.__proto__</code></strong> is the live, already-established link on any given object, used on every property lookup. <code>__proto__</code> itself is technically a legacy getter/setter (standardized for web compatibility, defined on <code>Object.prototype</code>) — modern code should use <code>Object.getPrototypeOf</code>/<code>Object.create</code>/<code>Object.setPrototypeOf</code> instead of touching <code>__proto__</code> directly, both for clarity and because <code>Object.setPrototypeOf</code> avoids deoptimizing every object that shares the modified prototype the way reassigning <code>__proto__</code> at random can.</p>
<p><strong>Interview insight:</strong> A precise one-liner that shows mastery: "<code>prototype</code> is a property of constructor functions; <code>__proto__</code> is the accessor for the internal <code>[[Prototype]]</code> slot that every object has — <code>new</code> is the bridge that assigns the former to become the latter on new instances."</p>`, difficulty: 'medium', tags: ['prototype', '__proto__'] },

      { id: 'js-21', q: 'Compare classical inheritance and prototypal inheritance. How do you implement inheritance with Object.create?', a: `<p><strong>Classical inheritance</strong> (Java, C++, Python) is based on <strong>classes as blueprints</strong>: a class defines the shape of its instances, and subclasses extend classes at design time, copying/defining behavior through a fixed hierarchy resolved at compile time.</p>
<p><strong>Prototypal inheritance</strong> (JS's native model) has no classes at the mechanism level — <strong>objects inherit directly from other objects</strong> via the live <code>[[Prototype]]</code> link. ES6 <code>class</code> syntax is sugar over this — under the hood it's still prototype-linking, just with cleaner syntax and some spec-level guarantees (TDZ for the class body, no hoisting of the class binding itself, methods non-enumerable by default).</p>
<pre><code>// Pure prototypal inheritance with Object.create — no 'class' or 'function' constructor needed
const animal = {
  init(name) { this.name = name; return this; },
  speak() { return this.name + ' makes a sound.'; },
};

const dog = Object.create(animal, {
  speak: { value() { return this.name + ' barks.'; }, writable: true, configurable: true },
});

const rex = Object.create(dog).init('Rex');
console.log(rex.speak()); // 'Rex barks.' — found on 'dog', shadowing 'animal.speak'
console.log(Object.getPrototypeOf(rex) === dog); // true
</code></pre>
<p><code>Object.create(proto)</code> creates a brand-new object whose <code>[[Prototype]]</code> is set directly to <code>proto</code> — no constructor function, no <code>new</code>, no intermediate function's <code>.prototype</code> object required. This is more flexible than classical inheritance: any object can become the prototype of any other object at runtime, chains can be restructured dynamically, and you can build inheritance hierarchies that don't map cleanly onto a class taxonomy (e.g. mixing in behavior conditionally).</p>
<p><strong>Where class-based JS still uses this under the hood:</strong> <code>class Dog extends Animal</code> ultimately does <code>Dog.prototype = Object.create(Animal.prototype)</code> (plus wiring the constructor's own <code>[[Prototype]]</code> to <code>Animal</code> for static inheritance) — so understanding <code>Object.create</code> is understanding what <code>extends</code> compiles down to.</p>
<p><strong>Interview insight:</strong> A strong distinguishing statement: "classical inheritance is about classes inheriting from classes; prototypal inheritance is about objects inheriting directly from objects — JS's <code>class</code> keyword is just ergonomic syntax layered on top of the latter, not a different mechanism."</p>`, difficulty: 'medium', tags: ['prototype', 'inheritance', 'object-create'] },

      { id: 'js-22', q: 'Explain ES6 class fields, private fields (#), and static members. How do they desugar to prototype-based code?', a: `<pre><code>class BankAccount {
  #balance = 0;              // private instance field — real, enforced privacy
  static #bankName = 'Chase'; // private static field
  accountType = 'checking';   // public instance field

  constructor(initial) {
    this.#balance = initial;
  }

  deposit(amount) {
    this.#balance += amount;
    return this;
  }

  get balance() { return this.#balance; } // public accessor exposing private state

  static create(initial) {                 // static factory method
    return new BankAccount(initial);
  }

  #logTransaction(msg) {                    // private method
    console.log(\`[\${BankAccount.#bankName}] \${msg}\`);
  }
}

const acc = BankAccount.create(100);
acc.deposit(50);
console.log(acc.balance);      // 150
console.log(acc.#balance);      // SyntaxError at parse time — # fields aren't just convention
console.log(acc.accountType);   // 'checking'
</code></pre>
<p><strong>Class fields</strong> (<code>accountType = 'checking'</code>) are installed as <strong>own properties directly on each instance</strong> during construction (effectively at the very top of the constructor, before any explicit constructor body code runs), unlike methods defined in the class body, which live once on <code>BankAccount.prototype</code> and are shared/non-enumerable.</p>
<p><strong>Private fields (<code>#name</code>)</strong> are a genuinely new, hard-privacy mechanism (not present in the pre-ES2022 world, which only had closures or naming conventions like <code>_balance</code> for "soft privacy"). They are enforced at the syntax level — <code>acc.#balance</code> outside the class body is a <em>parse-time SyntaxError</em>, not just <code>undefined</code>. They are not on the prototype and not reachable via <code>Object.keys</code>, <code>JSON.stringify</code>, <code>Reflect.ownKeys</code>, or the prototype chain — full encapsulation, closer to Java's <code>private</code> than closures ever gave you (and without the memory overhead of a closure per instance).</p>
<p><strong>Static members</strong> (<code>static #bankName</code>, <code>static create()</code>) live on the <strong>class/constructor function itself</strong>, not on instances or <code>prototype</code> — analogous to <code>Fn.someProp = value</code> on a plain constructor function, just with private-field support added.</p>
<p><strong>Interview insight:</strong> Contrast with the old convention (<code>this._balance</code>) — explain that underscore-prefixing was never actually private (fully accessible, just a social contract), whereas <code>#</code> fields are enforced by the engine and even <code>in</code>-checkable safely via the <code>#field in obj</code> ergonomic brand check added later, without triggering the SyntaxError that direct access would.</p>`, difficulty: 'medium', tags: ['classes', 'private-fields', 'static'] },

      { id: 'js-23', q: 'What does the "new" operator actually do internally? Implement your own myNew function.', a: `<p>When you write <code>new Fn(args)</code>, the engine performs four steps ([[Construct]] internal behavior):</p>
<ol>
<li>Create a brand-new, empty plain object.</li>
<li>Set that new object's internal <code>[[Prototype]]</code> to <code>Fn.prototype</code> (linking it into the prototype chain).</li>
<li>Call <code>Fn</code> with <code>this</code> bound to the new object, passing along the given arguments.</li>
<li>If <code>Fn</code>'s return value is an object, return that object instead; otherwise (primitive or no explicit return), return the newly created object from step 1.</li>
</ol>
<pre><code>function myNew(Constructor, ...args) {
  if (typeof Constructor !== 'function') {
    throw new TypeError('myNew requires a constructor function');
  }

  // Step 1 &amp; 2: create object, link its [[Prototype]] to Constructor.prototype
  const instance = Object.create(Constructor.prototype);

  // Step 3: invoke the constructor with 'this' bound to the new instance
  const result = Constructor.apply(instance, args);

  // Step 4: honor an explicit object return value; otherwise use the instance
  return (typeof result === 'object' &amp;&amp; result !== null) || typeof result === 'function'
    ? result
    : instance;
}

function Person(name) { this.name = name; }
Person.prototype.greet = function () { return 'Hi, ' + this.name; };

const p = myNew(Person, 'Ada');
console.log(p.greet());          // 'Hi, Ada'
console.log(p instanceof Person); // true

function WeirdCtor() { return { overridden: true }; } // explicit object return
console.log(myNew(WeirdCtor)); // { overridden: true } — step 4 in action
</code></pre>
<p>This is also exactly why arrow functions cannot be used as constructors: they have no internal <code>[[Construct]]</code> slot at all — <code>new (() =&gt; {})()</code> throws <code>TypeError: is not a constructor</code>, because arrows deliberately opt out of steps 1–3 (they also have no own <code>this</code> to bind, no <code>prototype</code> property, and no <code>arguments</code> object).</p>
<p><strong>Interview insight:</strong> The subtle "trap" step is #4 — many candidates forget that returning a primitive from a constructor is silently ignored (the new instance still wins), while returning an object silently replaces the new instance. Demonstrating both cases in your polyfill is what separates a memorized answer from genuine understanding.</p>`, difficulty: 'hard', tags: ['new', 'prototype', 'polyfill'] },

      { id: 'js-24', q: 'How does instanceof work internally? Write a polyfill for it.', a: `<p><code>obj instanceof Ctor</code> checks whether <code>Ctor.prototype</code> appears <strong>anywhere in <code>obj</code>'s prototype chain</strong> — it does not check the object's "type" or constructor name; it purely walks <code>[[Prototype]]</code> links comparing object identity at each step.</p>
<pre><code>function myInstanceOf(obj, Ctor) {
  if (typeof Ctor !== 'function') {
    throw new TypeError('Right-hand side of instanceof is not callable');
  }
  if (obj === null || (typeof obj !== 'object' &amp;&amp; typeof obj !== 'function')) {
    return false; // primitives are never instances of anything
  }

  const target = Ctor.prototype;
  let current = Object.getPrototypeOf(obj);

  while (current !== null) {
    if (current === target) return true;
    current = Object.getPrototypeOf(current);
  }
  return false;
}

class Animal {}
class Dog extends Animal {}
const rex = new Dog();

console.log(myInstanceOf(rex, Dog));    // true
console.log(myInstanceOf(rex, Animal)); // true — walks past Dog.prototype up to Animal.prototype
console.log(myInstanceOf(rex, Array));  // false
console.log(myInstanceOf(5, Number));   // false — primitive, not a Number object
</code></pre>
<p>Because <code>instanceof</code> only cares about the <em>current</em> value of <code>Ctor.prototype</code>, reassigning it after instances were already created breaks the check for those pre-existing instances (they still point to the old prototype object):</p>
<pre><code>function Foo() {}
const f = new Foo();
Foo.prototype = {}; // swap the prototype object entirely
console.log(f instanceof Foo); // false! f's [[Prototype]] still points to the OLD object
</code></pre>
<p>This also explains why <code>instanceof</code> fails across <strong>iframe/realm boundaries</strong> — an array created in another iframe has a different <code>Array.prototype</code> object (a different realm's global), so <code>arr instanceof Array</code> is <code>false</code> even though it's genuinely an array; <code>Array.isArray(arr)</code> is the realm-safe alternative, which is why library code prefers dedicated <code>isX</code> checks over <code>instanceof</code> for cross-frame safety.</p>
<p><strong>Interview insight:</strong> Classes can customize this via <code>Symbol.hasInstance</code> — <code>class Even { static [Symbol.hasInstance](n) { return Number(n) % 2 === 0; } }</code> lets <code>4 instanceof Even</code> return <code>true</code>. Mentioning this shows you know <code>instanceof</code> is itself an overridable protocol, not hardwired language magic.</p>`, difficulty: 'hard', tags: ['instanceof', 'prototype', 'polyfill'] },

      { id: 'js-25', q: 'What are the key differences between arrow functions and regular functions?', a: `<table><tr><th>Feature</th><th>Regular function</th><th>Arrow function</th></tr>
<tr><td><code>this</code></td><td>dynamic — set by call site (see js-17)</td><td>lexical — inherited from enclosing scope, fixed forever</td></tr>
<tr><td><code>arguments</code> object</td><td>yes, own local</td><td>no — refers to enclosing scope's <code>arguments</code>, if any</td></tr>
<tr><td>Usable with <code>new</code></td><td>yes (has <code>[[Construct]]</code>)</td><td>no — <code>TypeError: not a constructor</code></td></tr>
<tr><td><code>prototype</code> property</td><td>yes</td><td>no</td></tr>
<tr><td>Can be a generator (<code>function*</code>)</td><td>yes</td><td>no such syntax exists</td></tr>
<tr><td>Implicit return</td><td>no (needs explicit <code>return</code>)</td><td>yes, for concise (no-brace) bodies: <code>x =&gt; x * 2</code></td></tr>
<tr><td><code>call/apply/bind</code> effect on <code>this</code></td><td>rebinds <code>this</code></td><td>no effect on <code>this</code> (args still passed through)</td></tr>
</table>
<pre><code>const obj = {
  items: [1, 2, 3],
  regularSum() {
    // 'this' here is 'obj' (implicit binding) — needed for the arrow inside to inherit it
    return this.items.reduce((acc, cur) =&gt; acc + cur, 0); // arrow: no own 'this', fine here since unused
  },
  brokenSum() {
    return this.items.map(function (item) {
      return item * this.multiplier; // 'this' is undefined/window — regular function, default binding!
    });
  },
};
</code></pre>
<p>The practical rule of thumb: use <strong>arrow functions</strong> for callbacks where you want to inherit the surrounding <code>this</code> (event handlers written as class fields, array method callbacks, promise <code>.then</code> chains), and use <strong>regular functions/methods</strong> when you need dynamic <code>this</code> (object methods called as <code>obj.method()</code>), need <code>arguments</code>, need to be a constructor, or need to be a generator.</p>
<p><strong>Interview insight:</strong> A precise phrasing that reads as senior: "arrow functions don't have their own <code>this</code> binding at all — they're not 'a function whose <code>this</code> is the outer <code>this</code>'; they simply don't participate in the <code>this</code>-binding mechanism, so any reference to <code>this</code> inside one is resolved via the normal scope chain, exactly like any other free variable."</p>`, difficulty: 'easy', tags: ['arrow-functions', 'this'] },

      { id: 'js-26', q: 'How do you implement mixins in JavaScript, since it doesn\\u2019t support multiple inheritance?', a: `<p>JS classes support only single inheritance (<code>extends</code> takes exactly one parent), so multiple inheritance is achieved via <strong>mixins</strong> — functions that take a base class and return a new subclass augmented with additional behavior. This is sometimes called the "mixin factory" or "subclass factory" pattern.</p>
<pre><code>const Serializable = (Base) =&gt; class extends Base {
  serialize() { return JSON.stringify(this); }
};

const Comparable = (Base) =&gt; class extends Base {
  equals(other) { return this.serialize() === other.serialize(); }
};

class Point {
  constructor(x, y) { this.x = x; this.y = y; }
}

// Compose mixins by chaining function calls — order matters for method resolution
class ComparablePoint extends Comparable(Serializable(Point)) {}

const p1 = new ComparablePoint(1, 2);
const p2 = new ComparablePoint(1, 2);
console.log(p1.equals(p2)); // true — serialize() came from the Serializable mixin
console.log(p1 instanceof Point); // true — the whole chain is preserved
</code></pre>
<p>Each mixin function creates an <strong>anonymous intermediate class</strong> inserted into the prototype chain between <code>Point</code> and the final class, so <code>p1</code>'s chain is <code>ComparablePoint → (Comparable mixin class) → (Serializable mixin class) → Point → Object</code>. Method resolution walks this chain normally, so a mixin applied later (further from the base) can override one applied earlier.</p>
<p><strong>Object.assign-based mixins</strong> (pre-class-mixin-factory style) simply copy methods onto a prototype directly — simpler, but loses <code>instanceof</code> relationships and can't call <code>super</code>:</p>
<pre><code>const serializableMixin = { serialize() { return JSON.stringify(this); } };
Object.assign(Point.prototype, serializableMixin);
</code></pre>
<p><strong>Tradeoffs vs multiple inheritance in other languages:</strong> mixins avoid the "diamond problem" (ambiguous method resolution when two parents define the same method) because JS always has one single, linear prototype chain — later-applied mixins simply shadow earlier ones, no ambiguity, but also no compiler-enforced conflict detection.</p>
<p><strong>Interview insight:</strong> Be ready to name real-world usage: this exact pattern (a function returning a class extending its argument) is how libraries like Immutable.js- or MDN's own mixin examples compose optional feature sets onto a base class without deep, rigid inheritance hierarchies.</p>`, difficulty: 'medium', tags: ['mixins', 'inheritance', 'classes'] }
    ]},
    { title: 'Functions & Functional Patterns', questions: [
      { id: 'js-27', q: 'What does it mean that functions are "first-class citizens" in JavaScript, and what is a higher-order function?', a: `<p><strong>First-class functions</strong> means functions are treated like any other value: they can be assigned to variables, stored in data structures, passed as arguments, and returned from other functions — no special syntax required to "use" a function as data, unlike languages where functions/procedures are a separate category from values.</p>
<pre><code>const fns = [() =&gt; 1, () =&gt; 2];          // stored in an array
const obj = { greet: () =&gt; 'hi' };         // stored as a property
function apply(fn, x) { return fn(x); }    // passed as an argument
function multiplier(n) { return (x) =&gt; x * n; } // returned from a function
</code></pre>
<p>A <strong>higher-order function (HOF)</strong> is any function that either <strong>takes a function as an argument</strong>, <strong>returns a function</strong>, or both. This is only possible because functions are first-class values in the first place.</p>
<pre><code>// Takes a function: Array.prototype.map, filter, reduce, sort(compareFn)
[1, 2, 3].map(x =&gt; x * 2);

// Returns a function: factories, currying, decorators
function withLogging(fn) {
  return (...args) =&gt; {
    console.log('calling with', args);
    return fn(...args);
  };
}
const loggedAdd = withLogging((a, b) =&gt; a + b);
loggedAdd(2, 3); // logs 'calling with [2, 3]', returns 5
</code></pre>
<p>HOFs are the foundation of functional patterns in JS: <code>map/filter/reduce</code>, <code>debounce/throttle</code>, <code>curry/compose</code>, middleware chains (Express, Redux), decorators/wrappers, and event handler factories all rely on functions being ordinary, passable values.</p>
<p><strong>Interview insight:</strong> A good way to show depth is naming the tradeoff: HOFs improve composability and reduce duplication, but each wrapping layer adds a stack frame and (for things like debounce/memoize) closure-captured state — worth mentioning if asked about performance-sensitive hot paths where excessive function wrapping shows up in profiles.</p>`, difficulty: 'easy', tags: ['higher-order-functions', 'first-class-functions'] },

      { id: 'js-28', q: 'What is currying? Implement a generic curry function that works for any arity.', a: `<p><strong>Currying</strong> transforms a function that takes multiple arguments into a sequence of functions that each take a single argument (or a subset), returning a new function until all arguments have been supplied, at which point the original function finally executes. It enables partial application and highly composable, reusable pipelines.</p>
<pre><code>function add(a, b, c) { return a + b + c; }
const curriedAdd = curry(add);

curriedAdd(1)(2)(3);     // 6
curriedAdd(1, 2)(3);     // 6 — also supports supplying multiple args at once
curriedAdd(1)(2, 3);     // 6
curriedAdd(1, 2, 3);     // 6 — even fully applied in one call
</code></pre>
<h4>Generic implementation (works for any arity)</h4>
<pre><code>function curry(fn) {
  return function curried(...args) {
    // fn.length = number of declared (non-rest, non-default) parameters
    if (args.length &gt;= fn.length) {
      return fn.apply(this, args);
    }
    // Not enough args yet — return a function that collects more
    return function (...moreArgs) {
      return curried.apply(this, [...args, ...moreArgs]);
    };
  };
}

const curriedAdd = curry((a, b, c) =&gt; a + b + c);
console.log(curriedAdd(1)(2)(3));   // 6
console.log(curriedAdd(1, 2)(3));   // 6
console.log(curriedAdd(1)(2, 3));   // 6
</code></pre>
<p>The key trick is using <code>fn.length</code> (the function's declared arity) to know how many arguments are still needed, and recursively returning a new collector function until that threshold is met, at which point the real function fires with all accumulated arguments merged.</p>
<p><strong>Practical use cases:</strong> pre-configuring a function with fixed early arguments (<code>const multiplyBy2 = curry(multiply)(2)</code>), building composable pipelines where each stage needs only one more piece of data (Redux's <code>connect(mapStateToProps)(Component)</code> is a curried HOF), and point-free functional-style code (<code>data.map(curry(prop)('id'))</code>).</p>
<p><strong>Interview insight:</strong> Note the limitation: <code>fn.length</code> doesn't count rest parameters, default parameters, or parameters after the first default — so naive arity-based curry breaks on <code>function f(a, b = 1, ...rest) {}</code> (its <code>.length</code> is <code>1</code>). Mentioning this edge case is a strong signal.</p>`, difficulty: 'medium', tags: ['currying', 'functional-programming'] },

      { id: 'js-29', q: 'Implement compose and pipe. What is the difference between them?', a: `<p>Both <code>compose</code> and <code>pipe</code> combine multiple single-argument functions into one function that runs them in sequence, threading each function's output into the next function's input. The only difference is the <strong>order of execution</strong>:</p>
<ul>
<li><strong>compose</strong> — right to left (mathematical composition order: <code>compose(f, g, h)(x) === f(g(h(x)))</code>)</li>
<li><strong>pipe</strong> — left to right (reads like a Unix pipe: <code>pipe(f, g, h)(x) === h(g(f(x)))</code>)</li>
</ul>
<pre><code>const compose = (...fns) =&gt; (x) =&gt; fns.reduceRight((acc, fn) =&gt; fn(acc), x);
const pipe    = (...fns) =&gt; (x) =&gt; fns.reduce((acc, fn) =&gt; fn(acc), x);

const double = (n) =&gt; n * 2;
const inc    = (n) =&gt; n + 1;
const square = (n) =&gt; n * n;

compose(square, inc, double)(3); // square(inc(double(3))) = square(inc(6)) = square(7) = 49
pipe(square, inc, double)(3);    // double(inc(square(3))) = double(inc(9)) = double(10) = 20
</code></pre>
<p>Notice <code>compose</code> uses <code>reduceRight</code> (folds from the end of the array) while <code>pipe</code> uses <code>reduce</code> (folds from the start) — that single difference in fold direction is the entire implementation delta.</p>
<h4>Async-aware pipe (common follow-up)</h4>
<pre><code>const pipeAsync = (...fns) =&gt; (x) =&gt;
  fns.reduce((accPromise, fn) =&gt; accPromise.then(fn), Promise.resolve(x));

const fetchUser = (id) =&gt; fetch('/users/' + id).then(r =&gt; r.json());
const getName = (user) =&gt; user.name;
const shout = (name) =&gt; name.toUpperCase();

pipeAsync(fetchUser, getName, shout)(42).then(console.log);
</code></pre>
<p>Because <code>.then()</code> auto-unwraps returned promises, mixing sync and async functions in the same <code>pipeAsync</code> chain "just works" — each stage's return value (promise or plain value) is normalized by the next <code>.then()</code>.</p>
<p><strong>Where these show up in real code:</strong> Redux middleware composition (<code>compose(logger, thunk, crashReporter)</code>), Express/Koa-style middleware pipelines, functional data-transformation chains (<code>pipe(parseCSV, filterValid, groupByCategory, sortByDate)</code>), and functional-programming libraries like Ramda/lodash/fp which export both.</p>
<p><strong>Interview insight:</strong> If asked "why does Redux use compose but data pipelines often read better with pipe?" — the answer is purely readability convention: <code>compose</code> mirrors mathematical function notation <code>f∘g</code>, while <code>pipe</code> mirrors the order a human reads left-to-right processing steps.</p>`, difficulty: 'medium', tags: ['compose', 'pipe', 'functional-programming'] },

      { id: 'js-30', q: 'Implement debounce. What is the difference between leading and trailing edge execution?', a: `<p><strong>Debounce</strong> ensures a function only runs after a burst of calls has settled — it delays execution and <strong>resets the timer</strong> on every new call, so the function only actually fires once the caller has stopped calling for the specified delay. Classic uses: search-as-you-type (wait for the user to pause), window resize handlers, form validation-on-input.</p>
<pre><code>function debounce(fn, delay, { leading = false, trailing = true } = {}) {
  let timerId = null;

  return function debounced(...args) {
    const isFirstCallInBurst = !timerId;

    clearTimeout(timerId);
    timerId = setTimeout(() =&gt; {
      timerId = null;
      // Only fire on the trailing edge if trailing is enabled, and avoid a
      // duplicate call when this was already fired on the leading edge of
      // a burst that turned out to contain just one call.
      if (trailing &amp;&amp; !(leading &amp;&amp; isFirstCallInBurst)) {
        fn.apply(this, args);
      }
    }, delay);

    if (leading &amp;&amp; isFirstCallInBurst) {
      fn.apply(this, args);
    }
  };
}

// Simpler, most common case: trailing-only debounce
function debounceTrailing(fn, delay) {
  let timerId;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() =&gt; fn.apply(this, args), delay);
  };
}
</code></pre>
<ul>
<li><strong>Trailing edge (default):</strong> the function runs <em>after</em> the calls stop, at the end of the quiet period. If the user types "hello" quickly, only one search fires, after the last keystroke plus the delay.</li>
<li><strong>Leading edge:</strong> the function runs <em>immediately</em> on the first call, then ignores subsequent calls until the quiet period elapses. Good for "prevent double-submit" on a button — you want the very first click to register instantly, not after a delay.</li>
<li><strong>Both (leading + trailing):</strong> fires immediately on the first call AND once more after the burst ends (useful when you want instant feedback plus a guaranteed final, up-to-date call).</li>
</ul>
<p><strong>Interview insight:</strong> Be ready to explain <em>why</em> debounce resets its timer on every call (that's what distinguishes it from throttle, which fires at a regular cadence regardless of new calls) — see the throttle question for the direct comparison and a combined implementation pattern.</p>`, difficulty: 'medium', tags: ['debounce', 'performance'] },

      { id: 'js-31', q: 'Implement throttle. How does it differ from debounce, and when would you choose one over the other?', a: `<p><strong>Throttle</strong> guarantees a function runs at most once per fixed time interval, no matter how many times it's called — unlike debounce, it does NOT wait for calls to stop; it fires on a regular cadence during continuous activity. Classic uses: scroll handlers, mouse-move tracking, rate-limiting API calls, resize-driven layout recalculation during active dragging.</p>
<pre><code>function throttle(fn, interval, { leading = true, trailing = true } = {}) {
  let lastCallTime = 0;
  let timerId = null;
  let pendingArgs = null;

  function invoke(args, ctx) {
    lastCallTime = Date.now();
    fn.apply(ctx, args);
  }

  return function throttled(...args) {
    const now = Date.now();
    if (!lastCallTime &amp;&amp; !leading) lastCallTime = now;
    const remaining = interval - (now - lastCallTime);

    if (remaining &lt;= 0) {
      clearTimeout(timerId);
      timerId = null;
      invoke(args, this);
    } else if (trailing &amp;&amp; !timerId) {
      pendingArgs = args;
      timerId = setTimeout(() =&gt; {
        timerId = null;
        invoke(pendingArgs, this);
      }, remaining);
    }
  };
}
</code></pre>
<table><tr><th></th><th>Debounce</th><th>Throttle</th></tr>
<tr><td>Behavior</td><td>waits for a quiet period, then fires once</td><td>fires at most once per fixed interval, continuously</td></tr>
<tr><td>Under continuous input</td><td>never fires until input stops</td><td>fires repeatedly, evenly spaced</td></tr>
<tr><td>Typical use</td><td>search-as-you-type, autosave, validation</td><td>scroll/mousemove tracking, rate limiting, drag updates</td></tr>
<tr><td>Guarantee</td><td>at most 1 call after the burst ends</td><td>at least periodic execution during a sustained burst</td></tr>
</table>
<p>A useful mental model: <strong>debounce = "wait until it's quiet"; throttle = "no more than once every N ms, keep going."</strong> If a user scrolls continuously for 5 seconds with a 200ms window: throttle fires roughly every 200ms (~25 times) throughout; debounce fires exactly once, 200ms after scrolling stops.</p>
<p><strong>Interview insight:</strong> A strong follow-up answer is knowing that both leading and trailing flags matter for throttle too — <code>{ leading: false, trailing: true }</code> is the "no burst at the very start, but always a final update" mode often desired for scroll-position-driven UI (avoids an immediate jump on the very first pixel of scroll, but still guarantees a final settle event).</p>`, difficulty: 'medium', tags: ['throttle', 'debounce', 'performance'] },

      { id: 'js-32', q: 'What is memoization? Implement a generic memoize function, including handling multiple arguments.', a: `<p><strong>Memoization</strong> is a caching optimization: store the result of an expensive, <strong>pure</strong> function call keyed by its input(s), so that subsequent calls with the same input(s) return the cached result instantly instead of recomputing. It only works correctly for pure functions — the same input must always yield the same output, with no reliance on external mutable state.</p>
<pre><code>function memoize(fn, resolver) {
  const cache = new Map();

  return function memoized(...args) {
    // resolver lets the caller customize the cache key (default: JSON-based on all args)
    const key = resolver ? resolver(...args) : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

let calls = 0;
const slowSquare = (n) =&gt; { calls++; return n * n; };
const fastSquare = memoize(slowSquare);

fastSquare(5); // computes, calls = 1
fastSquare(5); // cached, calls stays 1
fastSquare(6); // computes, calls = 2
console.log(calls); // 2
</code></pre>
<h4>Single-argument, higher-performance variant (avoids JSON.stringify cost)</h4>
<pre><code>function memoizeSingleArg(fn) {
  const cache = new Map();
  return (arg) =&gt; {
    if (cache.has(arg)) return cache.get(arg);
    const result = fn(arg);
    cache.set(arg, result);
    return result;
  };
}
</code></pre>
<p><strong>Classic application — memoized recursive Fibonacci:</strong></p>
<pre><code>const fib = memoize(function (n) {
  if (n &lt;= 1) return n;
  return fib(n - 1) + fib(n - 2); // note: calls the MEMOIZED fib, not itself directly
});
fib(40); // near-instant instead of exponential-time naive recursion
</code></pre>
<p><strong>Real-world caveats:</strong> the default <code>JSON.stringify</code> key strategy breaks for non-serializable arguments (functions, DOM nodes, circular objects) and is slow for large objects — a custom <code>resolver</code> or a <code>WeakMap</code>-keyed cache (for single object arguments, which also avoids memory leaks since <code>WeakMap</code> keys are garbage-collectable) is often better. Also, an unbounded cache is itself a memory leak risk for functions called with many distinct inputs over a long-running process — production memoizers (like lodash's <code>_.memoize</code> or an LRU cache) typically cap cache size.</p>
<p><strong>Interview insight:</strong> Be ready to explain why memoizing an <em>impure</em> function (e.g. one reading <code>Date.now()</code> or global mutable state) silently produces stale, wrong results — this is the #1 real bug caused by over-eager memoization in production code.</p>`, difficulty: 'medium', tags: ['memoization', 'performance', 'caching'] },

      { id: 'js-33', q: 'What is a pure function? What is referential transparency, and why do pure functions matter for maintainable code?', a: `<p>A <strong>pure function</strong> satisfies two properties:</p>
<ol>
<li><strong>Deterministic:</strong> given the same inputs, it always returns the same output.</li>
<li><strong>No side effects:</strong> it doesn't mutate external state, arguments, global variables, the DOM, do I/O, or depend on anything outside its own arguments (no reading <code>Date.now()</code>, <code>Math.random()</code>, network calls, or ambient mutable state).</li>
</ol>
<pre><code>// Pure
function add(a, b) { return a + b; }
function addItem(arr, item) { return [...arr, item]; } // returns a new array, doesn't mutate

// Impure
let total = 0;
function addToTotal(n) { total += n; return total; } // mutates external state
function addItemMutating(arr, item) { arr.push(item); return arr; } // mutates the argument
function getRandom() { return Math.random(); } // non-deterministic
function fetchUser(id) { return fetch('/users/' + id); } // I/O side effect
</code></pre>
<p><strong>Referential transparency</strong> is the property that an expression can be replaced by its evaluated value everywhere in the program without changing behavior. <code>add(2, 3)</code> can always be replaced by <code>5</code> — pure functions are referentially transparent by definition, because there's no hidden state that would make the substitution unsafe. Impure functions are not: replacing <code>addToTotal(5)</code> with its first return value would break subsequent calls, since the function's behavior depends on (and changes) external state across calls.</p>
<p><strong>Why this matters for maintainable code:</strong></p>
<ul>
<li><strong>Testability</strong> — no mocking of globals/time/network needed; assert output for given input.</li>
<li><strong>Memoizability</strong> — only pure functions can be safely memoized/cached (see js-32).</li>
<li><strong>Predictability &amp; debugging</strong> — a bug can't be "some other code path mutated shared state three calls ago"; the function's behavior is fully explained by its arguments.</li>
<li><strong>Parallelizability</strong> — no shared mutable state means no race conditions between calls.</li>
<li><strong>React/Redux specifically rely on this</strong>: reducers must be pure (same state + action → same new state, always) so time-travel debugging, undo/redo, and React's reconciliation (which may call render functions multiple times, e.g. under Concurrent Mode/StrictMode double-invoking) work correctly.</li>
</ul>
<p><strong>Interview insight:</strong> A sharp point to raise unprompted: pure functions don't mean "no mutation ever happens in the program" — they mean side effects are pushed to the <em>edges</em> of the system (I/O boundaries, explicit effect handlers like React's <code>useEffect</code>), while the core business logic stays pure and easy to reason about. This is the practical version of functional programming most teams actually apply.</p>`, difficulty: 'easy', tags: ['pure-functions', 'functional-programming'] },

      { id: 'js-34', q: 'What is a trampoline, and how does it prevent stack overflow in recursive functions?', a: `<p>Deep recursion risks <strong>"Maximum call stack size exceeded"</strong> because each recursive call adds a new stack frame that isn't popped until the call returns (see js-2). JS engines generally do not guarantee tail-call optimization (only Safari/JSC implements it in practice, despite it being in the ES6 spec), so writing "tail-recursive" code doesn't reliably save you.</p>
<p>A <strong>trampoline</strong> solves this by converting recursion into iteration at the "driver" level: instead of a function calling itself directly (growing the stack), it returns a <em>thunk</em> — a lightweight function representing "the next step to perform" — and a trampoline loop repeatedly calls whatever thunk it receives until a plain (non-function) value comes back. Each step happens inside the same, single stack frame of the trampoline loop, so the call stack never grows regardless of recursion depth.</p>
<pre><code>function trampoline(fn) {
  return function (...args) {
    let result = fn.apply(this, args);
    while (typeof result === 'function') {
      result = result(); // call the next step; stack does NOT grow here
    }
    return result;
  };
}

// Rewritten to return a thunk instead of recursing directly
function sumRec(n, acc = 0) {
  if (n === 0) return acc;
  return () =&gt; sumRec(n - 1, acc + n); // return a function, don't call it yet
}

const sum = trampoline(sumRec);
console.log(sum(100000)); // works fine — would stack-overflow with naive recursion
</code></pre>
<p>Contrast with the naive version, which blows the stack for large <code>n</code>:</p>
<pre><code>function sumNaive(n, acc = 0) {
  if (n === 0) return acc;
  return sumNaive(n - 1, acc + n); // real recursive call — stack grows every time
}
sumNaive(1000000); // RangeError: Maximum call stack size exceeded
</code></pre>
<p>The transformation required: every recursive call site must be rewritten to <code>return () =&gt; recurse(...)</code> instead of <code>return recurse(...)</code> directly — deferring the call rather than making it. The trampoline function then owns a simple <code>while</code> loop that keeps invoking returned thunks until it gets an actual value.</p>
<p><strong>Interview insight:</strong> Trampolining trades stack depth for heap-allocated closures (each thunk is a new function object) — it's a practical technique for algorithms naturally expressed recursively (deep tree traversal, mutual recursion, recursive-descent parsers) on data whose depth isn't bounded by the call stack limit, without rewriting the algorithm as an explicit iterative stack-based version.</p>`, difficulty: 'hard', tags: ['recursion', 'trampoline', 'performance'] }
    ]},
    { title: 'Async Deep-Dive', questions: [
      { id: 'js-35', q: 'What is "callback hell"? What specific problems does it cause beyond just nested indentation?', a: `<p><strong>Callback hell</strong> (the "pyramid of doom") occurs when asynchronous operations are chained by nesting callbacks inside callbacks, each dependent on the previous one's result:</p>
<pre><code>getUser(userId, (err, user) =&gt; {
  if (err) return handleError(err);
  getOrders(user.id, (err, orders) =&gt; {
    if (err) return handleError(err);
    getOrderDetails(orders[0].id, (err, details) =&gt; {
      if (err) return handleError(err);
      renderDetails(details, (err) =&gt; {
        if (err) return handleError(err);
        console.log('done');
      });
    });
  });
});
</code></pre>
<p>The indentation is the visible symptom, but the real problems are structural:</p>
<ul>
<li><strong>Inversion of control</strong> — you hand your callback to a third-party function and simply trust it to call it exactly once, with the right arguments, at the right time. A buggy or malicious library can call it zero times, multiple times, synchronously (breaking assumed ordering), or swallow errors.</li>
<li><strong>Error handling duplication</strong> — every single level needs its own <code>if (err) return ...</code> check (the Node.js "error-first callback" convention); forgetting one anywhere silently swallows an error.</li>
<li><strong>No composability</strong> — you can't easily run steps in parallel, race them, or retry one step in isolation; each pattern (parallel, sequence, race) needs a hand-rolled control-flow library (this is literally what libraries like <code>async.js</code> existed to solve).</li>
<li><strong>Non-linear control flow</strong> — <code>try/catch</code> around the whole thing doesn't catch errors from inside the callbacks (they run later, on a different turn of the event loop, after the surrounding <code>try</code> block has already exited).</li>
<li><strong>Hard to abstract</strong> — you can't easily assign an intermediate "future value" to a variable and pass it around; the entire continuation is baked into nested closures.</li>
</ul>
<p><strong>Promises fixed this</strong> by making "a value that will exist later" a first-class object you can chain (<code>.then</code>), combine (<code>Promise.all</code>), and catch centrally (<code>.catch</code> at the end of a chain, not at every step) — and <code>async/await</code> further flattened the syntax back to look linear while still being non-blocking underneath.</p>
<p><strong>Interview insight:</strong> A precise answer distinguishes "callback hell is bad ergonomics" from "inversion of control is a correctness/trust problem" — Promises solve both by (a) flattening syntax and (b) guaranteeing a callback registered via <code>.then</code> is called exactly once, asynchronously, no matter what, which callbacks alone never guaranteed.</p>`, difficulty: 'easy', tags: ['callbacks', 'promises'] },

      { id: 'js-36', q: 'Explain the three Promise states, how chaining works, and how errors propagate through a chain.', a: `<p>A Promise is a state machine with exactly three states, and the transition is <strong>one-way and permanent</strong>:</p>
<ul>
<li><strong>pending</strong> — initial state, neither fulfilled nor rejected.</li>
<li><strong>fulfilled</strong> — the operation completed successfully; has a resulting value. Once here, it never changes.</li>
<li><strong>rejected</strong> — the operation failed; has a reason (usually an Error). Once here, it never changes.</li>
</ul>
<p>Once <strong>settled</strong> (fulfilled or rejected), a promise's value/reason is locked forever — calling <code>resolve</code> or <code>reject</code> again has no effect. This is what makes promises trustworthy compared to raw callbacks (guaranteed single settlement).</p>
<h4>Chaining</h4>
<p>Every <code>.then()</code>/<code>.catch()</code>/<code>.finally()</code> call <strong>returns a brand-new promise</strong>, which is what enables chaining. The new promise's eventual state depends on what the handler does:</p>
<pre><code>Promise.resolve(1)
  .then(v =&gt; v + 1)          // returns 2 -&gt; next promise fulfills with 2
  .then(v =&gt; { throw new Error('boom ' + v); }) // throws -&gt; next promise rejects
  .then(v =&gt; console.log('never runs', v))       // skipped — fulfillment handler on a rejected chain
  .catch(err =&gt; console.log('caught:', err.message)) // 'caught: boom 3'... wait, v was 3? let's trace exactly below
  .finally(() =&gt; console.log('cleanup runs regardless'));
</code></pre>
<p>Trace precisely: <code>Promise.resolve(1)</code> → first <code>.then</code> receives <code>1</code>, returns <code>2</code> → next promise fulfills with <code>2</code>. Second <code>.then</code> receives <code>2</code>, throws <code>Error('boom 2')</code> → that promise <strong>rejects</strong> with this error. The third <code>.then</code> only has a fulfillment handler, so a rejected input <strong>skips straight through it</strong> unchanged (the rejection propagates to the next stage that actually handles rejection). <code>.catch(err =&gt; ...)</code> is sugar for <code>.then(undefined, err =&gt; ...)</code> — it catches the propagated rejection, logs <code>'caught: boom 2'</code>, and because the catch handler doesn't throw, it <strong>returns undefined and fulfills</strong> the next link. <code>.finally()</code> then runs regardless of fulfilled/rejected state, and passes through the previous result unchanged (it can't alter the value except by throwing).</p>
<h4>Error propagation rules</h4>
<ul>
<li>A <code>throw</code> inside any handler, or a promise that rejects, converts the chain's next link to rejected.</li>
<li>Rejections skip over <code>.then()</code> calls that only supply a fulfillment handler, "falling through" until a rejection handler (<code>.catch</code>, or the second argument to <code>.then</code>) is found — exactly like a synchronous exception skipping over code until a <code>catch</code> block.</li>
<li>An <strong>unhandled rejection</strong> (no <code>.catch</code> anywhere downstream by the time the microtask queue is checked) fires the <code>unhandledrejection</code> event (browser) / <code>process.on('unhandledRejection')</code> (Node) — see js-43.</li>
</ul>
<p><strong>Interview insight:</strong> A sharp point: put a single <code>.catch()</code> at the <em>end</em> of a chain to centrally handle any failure from any prior step — this is strictly better than wrapping every individual async call in its own try/catch, because it mirrors how synchronous exception propagation naturally "bubbles" to the nearest handler.</p>`, difficulty: 'medium', tags: ['promises', 'error-handling'] },

      { id: 'js-37', q: 'Implement Promise.all and Promise.allSettled from scratch.', a: `<p>Both take an iterable of promises (or plain values) and return a single promise that resolves once all inputs have settled — they differ only in how they handle rejections.</p>
<ul>
<li><strong>Promise.all</strong> — resolves with an array of values <em>only if every promise fulfills</em>; rejects immediately with the reason of the <strong>first</strong> promise to reject (fail-fast), ignoring the outcome of the rest.</li>
<li><strong>Promise.allSettled</strong> — always resolves (never rejects), with an array of <code>{ status, value }</code> or <code>{ status, reason }</code> objects describing every input's outcome — useful when you need results from independent operations even if some fail.</li>
</ul>
<pre><code>function promiseAll(iterable) {
  return new Promise((resolve, reject) =&gt; {
    const promises = Array.from(iterable);
    const results = new Array(promises.length);
    let remaining = promises.length;

    if (remaining === 0) return resolve([]); // edge case: empty input

    promises.forEach((p, i) =&gt; {
      Promise.resolve(p).then(
        (value) =&gt; {
          results[i] = value;         // preserve original order, not completion order
          if (--remaining === 0) resolve(results);
        },
        (reason) =&gt; reject(reason)     // fail fast — first rejection wins
      );
    });
  });
}

function promiseAllSettled(iterable) {
  return new Promise((resolve) =&gt; {
    const promises = Array.from(iterable);
    const results = new Array(promises.length);
    let remaining = promises.length;

    if (remaining === 0) return resolve([]);

    promises.forEach((p, i) =&gt; {
      Promise.resolve(p).then(
        (value) =&gt; {
          results[i] = { status: 'fulfilled', value };
          if (--remaining === 0) resolve(results);
        },
        (reason) =&gt; {
          results[i] = { status: 'rejected', reason };
          if (--remaining === 0) resolve(results); // NOTE: still resolve, never reject
        }
      );
    });
  });
}
</code></pre>
<p>Key implementation details: wrapping each item in <code>Promise.resolve(p)</code> handles plain (non-promise) values in the iterable transparently; results are written into a pre-sized array by index (not pushed in completion order) so the output order always matches input order regardless of which promise settles first; a counter of <code>remaining</code> promises (rather than checking array length) correctly tracks completion since array slots start out empty but conceptually "already there."</p>
<p><strong>Interview insight:</strong> The empty-array edge case is a common miss — <code>Promise.all([])</code> must resolve immediately with <code>[]</code>, not hang forever; without the explicit early-return guard, <code>remaining</code> would start at <code>0</code> and the promise would never settle since the <code>forEach</code> body (which decrements it) never runs.</p>`, difficulty: 'hard', tags: ['promises', 'polyfill'] },

      { id: 'js-38', q: 'Implement Promise.race and Promise.any from scratch. How do their failure semantics differ?', a: `<p>Both settle based on whichever promise finishes <em>first</em>, but they treat rejections oppositely:</p>
<ul>
<li><strong>Promise.race</strong> — settles (fulfills OR rejects) with the outcome of whichever input promise settles first, period. If the fastest promise happens to reject, <code>race</code> rejects.</li>
<li><strong>Promise.any</strong> — fulfills with the value of the first promise to <em>fulfill</em>, ignoring rejections along the way; only rejects if <strong>all</strong> promises reject, with an <code>AggregateError</code> wrapping every individual rejection reason.</li>
</ul>
<pre><code>function promiseRace(iterable) {
  return new Promise((resolve, reject) =&gt; {
    for (const p of iterable) {
      Promise.resolve(p).then(resolve, reject); // first to call either wins — rest are no-ops
    }
  });
}

function promiseAny(iterable) {
  return new Promise((resolve, reject) =&gt; {
    const promises = Array.from(iterable);
    const errors = new Array(promises.length);
    let remaining = promises.length;

    if (remaining === 0) {
      return reject(new AggregateError([], 'All promises were rejected'));
    }

    promises.forEach((p, i) =&gt; {
      Promise.resolve(p).then(
        resolve, // first fulfillment wins immediately
        (err) =&gt; {
          errors[i] = err;
          if (--remaining === 0) {
            reject(new AggregateError(errors, 'All promises were rejected'));
          }
        }
      );
    });
  });
}
</code></pre>
<p><code>race</code>'s implementation is strikingly simple because a native promise's executor <code>resolve</code>/<code>reject</code> functions are idempotent after the first call — calling <code>resolve</code> or <code>reject</code> multiple times on the same promise silently ignores every call after the first, so racing is just "attach the same two callbacks to everything and let the platform's settle-once guarantee pick a winner."</p>
<table><tr><th>Method</th><th>Resolves when</th><th>Rejects when</th></tr>
<tr><td><code>all</code></td><td>every promise fulfills</td><td>any one rejects (fail-fast)</td></tr>
<tr><td><code>allSettled</code></td><td>always (once all settle)</td><td>never</td></tr>
<tr><td><code>race</code></td><td>first promise fulfills</td><td>first promise rejects (if it's the fastest)</td></tr>
<tr><td><code>any</code></td><td>first promise fulfills</td><td>all promises reject</td></tr>
</table>
<p><strong>Practical use cases:</strong> <code>race</code> for implementing timeouts (<code>Promise.race([fetchData(), timeout(5000)])</code>); <code>any</code> for querying multiple redundant mirrors/CDNs and taking whichever responds first successfully, ignoring transient failures from the others.</p>
<p><strong>Interview insight:</strong> A great follow-up to volunteer: implementing a fetch timeout with <code>race</code> requires manually clearing the loser's timer/abort controller — <code>race</code> settles the wrapping promise but doesn't cancel the underlying work, which is a common source of "phantom" network requests still running after a race-based timeout has already resolved.</p>`, difficulty: 'hard', tags: ['promises', 'polyfill'] },

      { id: 'js-39', q: 'How does async/await desugar internally? Explain it in terms of generators and promises.', a: `<p><code>async/await</code> is syntactic sugar over <strong>generators + an automatic promise-driving runner</strong>. Conceptually, the compiler/engine transforms an async function into a generator function whose <code>yield</code> points are the <code>await</code> expressions, plus a driver that steps the generator forward each time a yielded promise settles.</p>
<pre><code>// What you write:
async function fetchUserName(id) {
  const res = await fetch('/users/' + id);
  const user = await res.json();
  return user.name;
}

// Roughly what it desugars to:
function fetchUserNameGen(id) {
  return spawn(function* () {
    const res = yield fetch('/users/' + id);
    const user = yield res.json();
    return user.name;
  });
}

// The generic 'async runner' that drives ANY such generator to completion
function spawn(genFn) {
  const gen = genFn();
  return new Promise((resolve, reject) =&gt; {
    function step(key, arg) {
      let result;
      try {
        result = gen[key](arg); // gen.next(arg) or gen.throw(arg)
      } catch (err) {
        return reject(err);
      }
      const { value, done } = result;
      if (done) return resolve(value);
      // 'value' is whatever was yielded (awaited) — normalize to a promise
      Promise.resolve(value).then(
        (v) =&gt; step('next', v),
        (e) =&gt; step('throw', e)
      );
    }
    step('next');
  });
}
</code></pre>
<p>Walking through it: calling the generator's <code>.next()</code> runs code up to the next <code>yield</code>/<code>await</code>, pausing execution and handing back the yielded value (here, a promise). The <code>spawn</code> runner wraps that value in <code>Promise.resolve(...)</code> (so even a non-promise yield works) and attaches <code>.then</code> — when it settles successfully, the runner calls <code>gen.next(resolvedValue)</code> to resume the generator with that value as the result of the <code>await</code> expression; if it rejects, the runner calls <code>gen.throw(error)</code>, which makes the error surface at the <code>await</code> point as a real thrown exception (catchable with a normal <code>try/catch</code> inside the async function).</p>
<p>This explains several observed behaviors: why <code>await</code> pauses without blocking the thread (the generator simply yields control back to the runner, which returns to the event loop until the promise settles); why errors from a rejected awaited promise can be caught with ordinary <code>try/catch</code> (the runner converts rejection into <code>gen.throw()</code>); and why the return value of an async function is always a promise (the <code>spawn</code> wrapper always returns one, resolved with whatever the generator eventually <code>return</code>s).</p>
<p><strong>Interview insight:</strong> This mental model is exactly what libraries like <code>co</code> (the predecessor to native async/await) literally implemented before the feature was native — knowing this history and being able to sketch the <code>spawn</code> runner from memory is a strong senior signal.</p>`, difficulty: 'hard', tags: ['async-await', 'generators', 'promises'] },

      { id: 'js-40', q: 'Explain generators and iterators. Implement Symbol.iterator to make a custom object iterable.', a: `<p>The <strong>iterator protocol</strong> defines a standard way to produce a sequence of values: an object is an iterator if it has a <code>.next()</code> method returning <code>{ value, done }</code>. The <strong>iterable protocol</strong> defines how a value exposes iterators: an object is iterable if it has a method at the well-known key <code>Symbol.iterator</code> that returns an iterator. This is what powers <code>for...of</code>, spread (<code>...</code>), destructuring, and <code>Array.from</code>.</p>
<pre><code>class Range {
  constructor(start, end, step = 1) {
    this.start = start; this.end = end; this.step = step;
  }
  [Symbol.iterator]() {
    let current = this.start;
    const { end, step } = this;
    return {
      next() {
        if (current &lt; end) {
          const value = current;
          current += step;
          return { value, done: false };
        }
        return { value: undefined, done: true };
      },
      [Symbol.iterator]() { return this; }, // iterators are typically also iterable
    };
  }
}

const r = new Range(0, 10, 2);
console.log([...r]);            // [0, 2, 4, 6, 8]
for (const n of r) console.log(n); // 0, 2, 4, 6, 8 — for...of just calls [Symbol.iterator]()
</code></pre>
<h4>Generators — ergonomic sugar for writing iterators</h4>
<p>A <strong>generator function</strong> (<code>function*</code>) automatically implements the iterator protocol: calling it returns a generator object that is both iterable and an iterator, and <code>yield</code> pauses execution, handing a value out to whoever called <code>.next()</code>, resuming exactly where it left off on the next call.</p>
<pre><code>class RangeWithGenerator {
  constructor(start, end, step = 1) { Object.assign(this, { start, end, step }); }
  *[Symbol.iterator]() { // generator method — no manual { value, done } bookkeeping needed
    for (let i = this.start; i &lt; this.end; i += this.step) {
      yield i;
    }
  }
}
console.log([...new RangeWithGenerator(0, 6, 2)]); // [0, 2, 4]
</code></pre>
<p>Generators can also receive values back via <code>.next(arg)</code> (the argument becomes the result of the paused <code>yield</code> expression) and can be terminated early with <code>.return(value)</code> or have an error injected with <code>.throw(err)</code> — this two-way communication channel is exactly the mechanism the async/await desugaring (js-39) depends on.</p>
<p><strong>Interview insight:</strong> Mention that infinite sequences are trivially expressible with generators (<code>function* naturals() { let n = 0; while (true) yield n++; }</code>) precisely because values are produced lazily, one at a time, on demand — something an eagerly-computed array could never represent.</p>`, difficulty: 'medium', tags: ['generators', 'iterators', 'symbol-iterator'] },

      { id: 'js-41', q: 'What are async generators, and how does for-await-of work with them?', a: `<p>An <strong>async generator</strong> (<code>async function*</code>) combines both protocols: each call to <code>.next()</code> returns a <strong>promise</strong> that resolves to <code>{ value, done }</code>, and the function body can use both <code>yield</code> and <code>await</code>. This models a sequence of values that arrive <em>over time</em> — paginated API results, streamed file reads, WebSocket messages — as opposed to a regular generator's synchronously-available sequence.</p>
<pre><code>async function* fetchAllPages(url) {
  let nextUrl = url;
  while (nextUrl) {
    const res = await fetch(nextUrl);           // async work INSIDE the generator
    const page = await res.json();
    yield page.items;                             // yield the resolved data
    nextUrl = page.nextUrl;
  }
}

// for-await-of automatically awaits each yielded promise before binding it
async function printAll() {
  for await (const items of fetchAllPages('/api/items?page=1')) {
    console.log(items);
  }
}
</code></pre>
<p><code>for await...of</code> is the async counterpart of <code>for...of</code>: on each iteration it calls <code>.next()</code>, automatically <code>await</code>s the returned promise, and unwraps <code>{ value, done }</code> — it works with both async iterables (objects with <code>[Symbol.asyncIterator]</code>) and, as a convenience, with plain iterables of promises (each item gets awaited individually).</p>
<h4>Custom async iterable without a generator</h4>
<pre><code>const asyncRange = {
  from: 1, to: 3,
  [Symbol.asyncIterator]() {
    let current = this.from;
    const last = this.to;
    return {
      async next() {
        await new Promise(r =&gt; setTimeout(r, 100)); // simulate async delay per item
        if (current &lt;= last) return { value: current++, done: false };
        return { value: undefined, done: true };
      },
    };
  },
};

(async () =&gt; {
  for await (const n of asyncRange) console.log(n); // 1, 2, 3 — each ~100ms apart
})();
</code></pre>
<p><strong>Real-world use cases:</strong> Node.js streams implement <code>Symbol.asyncIterator</code> natively (so <code>for await (const chunk of readableStream)</code> just works), the Fetch API's <code>ReadableStream</code> can be adapted similarly, and paginated REST/GraphQL API wrappers are commonly modeled as async generators so consumers can iterate over "all pages" without manually managing cursor state.</p>
<p><strong>Interview insight:</strong> Point out the key structural difference from a plain <code>async function</code> returning an array of all results: an async generator yields items incrementally as they become available, so a consumer can start processing page 1 while page 2 is still being fetched, and can <code>break</code> out early (calling the iterator's <code>.return()</code>) without ever fetching remaining pages — impossible if you eagerly awaited everything into one array first.</p>`, difficulty: 'medium', tags: ['async-generators', 'iterators', 'async-await'] },

      { id: 'js-42', q: 'How does AbortController work? Show how to cancel a fetch request and a custom async operation.', a: `<p><code>AbortController</code> provides a standard, composable way to signal cancellation to one or more async operations. It has two parts: the <strong>controller</strong> (which you call <code>.abort()</code> on) and its <code>.signal</code> (an <code>AbortSignal</code> you pass to any cancellation-aware API, which fires an <code>'abort'</code> event and flips <code>signal.aborted</code> to <code>true</code>).</p>
<pre><code>const controller = new AbortController();

fetch('/api/data', { signal: controller.signal })
  .then(res =&gt; res.json())
  .then(data =&gt; console.log(data))
  .catch(err =&gt; {
    if (err.name === 'AbortError') {
      console.log('fetch was cancelled');
    } else {
      throw err;
    }
  });

// Cancel after 3 seconds, or immediately on some other event (e.g. route change)
setTimeout(() =&gt; controller.abort(), 3000);
</code></pre>
<p>Crucially, <code>fetch</code> doesn't just stop delivering the result to your code — aborting actually <strong>terminates the underlying network request</strong>, freeing the connection, unlike merely ignoring a promise's resolution (which the request would still complete in the background, wasting bandwidth).</p>
<h4>Making your own async function cancellation-aware</h4>
<pre><code>function cancellableDelay(ms, signal) {
  return new Promise((resolve, reject) =&gt; {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));

    const timerId = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () =&gt; {
      clearTimeout(timerId);                         // actually free the resource
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

const controller = new AbortController();
cancellableDelay(5000, controller.signal)
  .then(() =&gt; console.log('completed'))
  .catch((e) =&gt; console.log(e.name)); // 'AbortError' if aborted before 5s
controller.abort(); // cancels immediately
</code></pre>
<p>The pattern generalizes to any custom async work: accept a <code>signal</code> parameter, check <code>signal.aborted</code> up front for already-cancelled cases, and register an <code>'abort'</code> listener to both clean up resources (timers, sockets, in-flight subscriptions) and reject your promise with a conventional <code>AbortError</code>.</p>
<p><strong>Practical uses:</strong> cancelling stale requests in a search-as-you-type UI (abort the previous request when a new keystroke fires), cancelling a request when a React component unmounts (in <code>useEffect</code>'s cleanup function), and reusing a single controller/signal to cancel multiple related operations at once (e.g. abort all requests tied to a page navigation).</p>
<p><strong>Interview insight:</strong> Emphasize that a single <code>AbortSignal</code> can be passed to multiple concurrent operations, and calling <code>.abort()</code> once cancels all of them — this is more composable than passing around a boolean "cancelled" flag or a manually tracked array of cleanup functions.</p>`, difficulty: 'medium', tags: ['abortcontroller', 'fetch', 'async'] },

      { id: 'js-43', q: 'What causes an unhandled promise rejection, and how do you detect and handle them properly?', a: `<p>An <strong>unhandled rejection</strong> occurs when a promise rejects and, by the time the current microtask queue is drained (specifically, checked at the end of the current turn), no <code>.catch()</code> or rejection handler has been attached anywhere in its chain. This most commonly happens from:</p>
<ul>
<li>Forgetting a <code>.catch()</code> at the end of a promise chain.</li>
<li>An <code>async function</code> whose returned promise (which rejects if the function throws or an awaited call rejects) is never awaited or <code>.catch()</code>'d by its caller — "fire and forget" async calls are a frequent source.</li>
<li>A typo/logic bug inside a <code>.then()</code> handler that itself throws, with no subsequent <code>.catch()</code> in the chain.</li>
</ul>
<pre><code>async function riskyOperation() {
  throw new Error('failed');
}
riskyOperation(); // fire-and-forget — no .catch, no await — triggers unhandledrejection

// Browser: listen globally
window.addEventListener('unhandledrejection', (event) =&gt; {
  console.error('Unhandled rejection:', event.reason);
  event.preventDefault(); // suppress the default browser console error/crash-report noise
});

// Node.js
process.on('unhandledRejection', (reason, promise) =&gt; {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
});
</code></pre>
<p>Note the event can be "un-fired" retroactively: if a <code>.catch()</code> is attached <em>later</em> in the same microtask-draining window (e.g. asynchronously via another microtask before the check happens), the browser also fires a <code>rejectionhandled</code> event to signal the rejection was in fact handled, just late — this is why the detection is a heuristic based on timing, not an absolute guarantee.</p>
<h4>Proper handling patterns</h4>
<ul>
<li><strong>Always terminate promise chains with <code>.catch()</code></strong>, even if just to log: <code>doAsyncWork().catch(console.error)</code>.</li>
<li><strong>Always <code>await</code> or explicitly <code>.catch()</code> "fire and forget" async calls</strong> — if you truly don't care about the result, still attach <code>.catch(() =&gt; {})</code> or a logger so failures are visible, not silent.</li>
<li><strong>Wrap top-level async entry points</strong> (event handlers, route handlers) in try/catch or ensure the framework does — Express 5+/most modern frameworks now catch rejected handler promises automatically; older Express 4 required manual <code>.catch(next)</code>.</li>
<li><strong>In Node.js production code</strong>, treat <code>unhandledRejection</code> as a bug to fix, not just log — as of modern Node versions, an unhandled rejection by default <strong>crashes the process</strong> (throws), matching how an uncaught synchronous exception behaves, rather than silently warning as in older Node versions.</li>
</ul>
<p><strong>Interview insight:</strong> A sharp distinguishing point: unhandled rejections are NOT caught by a surrounding synchronous <code>try/catch</code> if the promise rejects on a later microtask turn outside that try block's synchronous execution window — only <code>await</code>ing inside the <code>try</code> (or a <code>.catch()</code> directly on the promise) actually intercepts it.</p>`, difficulty: 'medium', tags: ['promises', 'error-handling'] },

      { id: 'js-44', q: 'Implement a simplified version of the Promise class from scratch, supporting then/catch/finally and correct async settlement.', a: `<p>A minimal but behaviorally-correct Promise needs: three states with one-way transitions, a queue of pending callbacks (since <code>.then()</code> can be called before or after settlement), and — critically — <strong>callbacks must always run asynchronously</strong> (as microtasks), even if the promise is already settled, per spec, so that <code>.then()</code> handlers never run synchronously with the code that called <code>.then()</code>.</p>
<pre><code>class MyPromise {
  static PENDING = 'pending';
  static FULFILLED = 'fulfilled';
  static REJECTED = 'rejected';

  #state = MyPromise.PENDING;
  #value = undefined;
  #callbacks = []; // { onFulfilled, onRejected, resolveNext, rejectNext }

  constructor(executor) {
    const resolve = (value) =&gt; this.#settle(MyPromise.FULFILLED, value);
    const reject = (reason) =&gt; this.#settle(MyPromise.REJECTED, reason);
    try {
      executor(resolve, reject);
    } catch (err) {
      reject(err);
    }
  }

  #settle(state, value) {
    if (this.#state !== MyPromise.PENDING) return; // one-way transition only
    // If resolving with a thenable, chain onto it instead of settling immediately
    if (state === MyPromise.FULFILLED &amp;&amp; value &amp;&amp; typeof value.then === 'function') {
      value.then(
        (v) =&gt; this.#settle(MyPromise.FULFILLED, v),
        (e) =&gt; this.#settle(MyPromise.REJECTED, e)
      );
      return;
    }
    this.#state = state;
    this.#value = value;
    this.#flush();
  }

  #flush() {
    queueMicrotask(() =&gt; {
      this.#callbacks.forEach((cb) =&gt; this.#run(cb));
      this.#callbacks = [];
    });
  }

  #run({ onFulfilled, onRejected, resolveNext, rejectNext }) {
    try {
      if (this.#state === MyPromise.FULFILLED) {
        resolveNext(typeof onFulfilled === 'function' ? onFulfilled(this.#value) : this.#value);
      } else {
        if (typeof onRejected === 'function') {
          resolveNext(onRejected(this.#value));
        } else {
          rejectNext(this.#value); // no handler — propagate rejection downstream
        }
      }
    } catch (err) {
      rejectNext(err);
    }
  }

  then(onFulfilled, onRejected) {
    return new MyPromise((resolveNext, rejectNext) =&gt; {
      const callback = { onFulfilled, onRejected, resolveNext, rejectNext };
      if (this.#state === MyPromise.PENDING) {
        this.#callbacks.push(callback);
      } else {
        this.#callbacks.push(callback);
        this.#flush(); // already settled — still defer via microtask, per spec
      }
    });
  }

  catch(onRejected) { return this.then(undefined, onRejected); }

  finally(onFinally) {
    return this.then(
      (v) =&gt; { onFinally(); return v; },
      (e) =&gt; { onFinally(); throw e; }
    );
  }
}

new MyPromise((resolve) =&gt; setTimeout(() =&gt; resolve(42), 100))
  .then((v) =&gt; v * 2)
  .then((v) =&gt; console.log(v)); // 84, after ~100ms
</code></pre>
<p>The two subtlest correctness requirements: (1) <strong>always defer callback execution via <code>queueMicrotask</code></strong>, even for an already-settled promise (so <code>promise.then(cb); console.log('sync')</code> always logs 'sync' first — synchronous invocation would violate the Promises/A+ spec and surprise every caller); and (2) <strong>thenable assimilation</strong> — if you resolve a promise with another promise/thenable, you must chain onto it rather than treating it as a plain value, which is what allows nested/returned promises in <code>.then()</code> callbacks to "flatten" automatically.</p>
<p><strong>Interview insight:</strong> This is a genuinely hard "write it from memory" question — the strongest signal is correctly handling the always-async callback requirement and thenable chaining without being prompted, since both are easy to silently get wrong while still passing a superficial "does .then work" smoke test.</p>`, difficulty: 'hard', tags: ['promises', 'polyfill'] }
    ]},
    { title: 'Objects, Types & Coercion', questions: [
      { id: 'js-45', q: 'What is the difference between primitive and reference types in JavaScript? How does this affect assignment and function arguments?', a: `<p>JS has seven <strong>primitive</strong> types — <code>string</code>, <code>number</code>, <code>bigint</code>, <code>boolean</code>, <code>undefined</code>, <code>symbol</code>, <code>null</code> — and everything else is an <strong>object</strong> (including arrays, functions, dates, maps). The distinction matters for how values are stored, compared, and passed:</p>
<ul>
<li><strong>Primitives are immutable and compared by value.</strong> Assignment copies the value itself; two primitives with the same value are always <code>===</code> equal.</li>
<li><strong>Objects are mutable and compared by reference.</strong> A variable holding an object actually holds a reference (pointer) to it; assignment copies the reference, not the object — so two variables can point to the same underlying object.</li>
</ul>
<pre><code>let a = 10;
let b = a;   // value 10 is copied
b = 20;
console.log(a); // 10 — unaffected, a and b are independent

const obj1 = { x: 1 };
const obj2 = obj1;   // reference is copied — both point to the SAME object
obj2.x = 99;
console.log(obj1.x); // 99 — obj1 sees the mutation through the shared reference

console.log({ x: 1 } === { x: 1 }); // false — different objects, even with identical contents
console.log(obj1 === obj2);          // true — same reference
</code></pre>
<h4>Function arguments: JS is always "pass by value" — but the value can be a reference</h4>
<pre><code>function reassign(o) { o = { x: 'new' }; }     // reassigns the LOCAL copy of the reference
function mutate(o) { o.x = 'mutated'; }         // mutates the object THROUGH the shared reference

const original = { x: 'original' };
reassign(original);
console.log(original.x); // 'original' — unaffected; only the local parameter was reassigned

mutate(original);
console.log(original.x); // 'mutated' — the object itself was changed via the shared reference
</code></pre>
<p>This is technically always "pass by value" (the reference itself is copied into the parameter), which is why reassigning the parameter never affects the caller's variable, but mutating the object it points to does — a subtlety that trips up even experienced developers coming from languages with true pass-by-reference semantics.</p>
<p><strong>Interview insight:</strong> Precisely say "JavaScript is pass-by-value, but for objects, the value being passed is a reference" — this single sentence resolves the common false dichotomy of "is JS pass by value or pass by reference?"</p>`, difficulty: 'easy', tags: ['primitives', 'reference-types'] },

      { id: 'js-46', q: 'What are the quirks of the typeof operator? Why does typeof null return "object"?', a: `<pre><code>typeof 42;             // 'number'
typeof 'str';           // 'string'
typeof true;            // 'boolean'
typeof undefined;       // 'undefined'
typeof Symbol();        // 'symbol'
typeof 10n;             // 'bigint'
typeof function(){};    // 'function'
typeof {};              // 'object'
typeof [];               // 'object'  — arrays are objects; use Array.isArray for arrays specifically
typeof null;             // 'object'  — famous, long-standing bug (see below)
typeof NaN;               // 'number'  — NaN IS a number type, just an invalid numeric value
typeof undeclaredVar;      // 'undefined' — does NOT throw, unlike directly referencing it
</code></pre>
<p><strong>Why <code>typeof null === 'object'</code>:</strong> in the original 1995 JS implementation, values were represented as a type tag plus a value, stored in a fixed-width representation. Objects were tagged with <code>0</code>, and <code>null</code> was represented as the all-zero machine word (the null pointer, <code>0x00</code>) — so it accidentally shared the object tag. This was recognized as a bug almost immediately, but by the time anyone could propose fixing it, enough production code was already checking <code>typeof x === 'object'</code> as an (incorrect but working) null-check that fixing it would have broken the web — so it was permanently enshrined into the spec for backward compatibility.</p>
<p><strong>Correct type checks that avoid the pitfalls:</strong></p>
<pre><code>Array.isArray([]);               // true — proper array check, works across realms/iframes
val === null;                     // proper null check
Object.prototype.toString.call(val); // '[object Array]', '[object Null]', '[object RegExp]', etc.
                                       // — the most reliable general-purpose type check
</code></pre>
<p><code>Object.prototype.toString.call(x)</code> is the most robust way to distinguish object subtypes (arrays, dates, regexes, null, plain objects) because it reads the internal <code>[[Class]]</code>/<code>Symbol.toStringTag</code> slot directly, rather than relying on prototype chain walks that <code>instanceof</code> depends on (which breaks across realms/iframes).</p>
<p><strong>typeof on a function is special:</strong> functions are technically objects (callable objects, with their own internal <code>[[Call]]</code> slot) but <code>typeof</code> carves out <code>'function'</code> as its own distinct category — this is the one place <code>typeof</code> gives more granular information than the underlying object/primitive split would suggest.</p>
<p><strong>Interview insight:</strong> Being able to explain the <em>historical reason</em> for <code>typeof null</code> (not just that it's a "known quirk") signals real depth — plenty of candidates can recite the fact, far fewer can explain the type-tagging origin.</p>`, difficulty: 'easy', tags: ['typeof', 'types'] },

      { id: 'js-47', q: 'Explain the == vs === coercion algorithm in detail, with tricky examples.', a: `<p><code>===</code> (strict equality) never coerces: if the operand types differ, it's immediately <code>false</code>. <code>==</code> (loose equality) applies the <strong>Abstract Equality Comparison Algorithm</strong>, which coerces operands to a common type before comparing, following a specific set of rules (simplified from the ECMA-262 spec):</p>
<ol>
<li>If types are the same, <code>==</code> behaves exactly like <code>===</code>.</li>
<li><code>null == undefined</code> is <code>true</code> — and <code>null</code>/<code>undefined</code> are <code>==</code> to <strong>nothing else at all</strong>, not even <code>0</code>, <code>false</code>, or <code>''</code>.</li>
<li>If comparing a <code>number</code> and a <code>string</code>: the string is converted to a number.</li>
<li>If comparing a <code>boolean</code> to anything: the boolean is first converted to a number (<code>true</code> → 1, <code>false</code> → 0), then the comparison re-runs with the new types.</li>
<li>If comparing an <code>object</code> to a <code>number</code> or <code>string</code>: the object is converted to a primitive via <code>ToPrimitive</code> (tries <code>valueOf()</code> then <code>toString()</code> by default).</li>
</ol>
<pre><code>console.log(1 == '1');        // true — string '1' -&gt; number 1
console.log(0 == false);       // true — false -&gt; 0
console.log(0 == '');           // true — '' -&gt; number 0
console.log(0 == '0');           // true — '0' -&gt; number 0
console.log('' == '0');           // false — same type (string), compared directly, no coercion
console.log(null == undefined);    // true — special rule, no further coercion
console.log(null == 0);             // false — null is ONLY == to undefined, nothing else
console.log(undefined == 0);         // false — same rule
console.log(NaN == NaN);              // false — NaN is never equal to anything, including itself
console.log([] == '');                 // true — [] -&gt; '' via toString(), then '' == ''
console.log([] == 0);                   // true — [] -&gt; '' -&gt; 0 (ToNumber('') is 0)
console.log([1] == 1);                   // true — [1] -&gt; '1' -&gt; 1
console.log([1,2] == '1,2');              // true — Array.toString() joins with commas
console.log('  42 ' == 42);                // true — ToNumber trims whitespace: '  42 ' -&gt; 42
console.log([] == ![]);                     // true! ![] is false (objects are truthy, negated -&gt; false)
                                              // then [] == false -&gt; [] -&gt; '' -&gt; 0, false -&gt; 0, 0 == 0
</code></pre>
<p>The <code>[] == ![]</code> example is the canonical "gotcha" that demonstrates why loose equality is dangerous: it chains TWO coercions (unary <code>!</code> on the right operand, then the full abstract equality algorithm) that are individually sensible but combine into something deeply unintuitive.</p>
<p><strong>Practical guidance:</strong> use <code>===</code> by default, always. The only conventionally accepted use of <code>==</code> is the idiom <code>value == null</code> to check for <em>both</em> <code>null</code> and <code>undefined</code> in one comparison (relying on rule #2 above) — this is intentional and appears in many production codebases and linter allowlists (e.g. ESLint's <code>eqeqeq</code> rule has an <code>"smart"</code>/<code>"always" with null exception</code> mode specifically for this).</p>
<p><strong>Interview insight:</strong> Rather than memorizing every coercion table cell, explain the <em>algorithm shape</em> ("same type → no coercion; null/undefined → special-cased to only equal each other; otherwise convert toward number") — that lets you derive any specific case live instead of guessing from memory.</p>`, difficulty: 'medium', tags: ['coercion', 'equality'] },

      { id: 'js-48', q: 'Explain NaN: why is NaN !== NaN, how do you correctly check for it, and what other special numeric values exist?', a: `<p><code>NaN</code> ("Not a Number") is a special <code>number</code>-type value representing the result of an invalid or indeterminate mathematical operation (<code>0/0</code>, <code>Math.sqrt(-1)</code>, <code>parseInt('abc')</code>, <code>undefined + 1</code>). Per the IEEE 754 floating-point standard (which JS numbers follow), <strong><code>NaN</code> is defined to be unequal to every value, including itself</strong> — this isn't a JS-specific bug, it's a deliberate part of the floating-point spec, meant to signal "this value is not a well-defined number, so no equality claim about it can be trusted."</p>
<pre><code>console.log(NaN === NaN);         // false
console.log(NaN == NaN);           // false
console.log([NaN].includes(NaN));   // true — Array.includes uses SameValueZero, not ===
console.log([NaN].indexOf(NaN));     // -1 — indexOf uses strict equality, so it FAILS to find it

console.log(isNaN('abc'));            // true — but coerces its argument to a number first!
console.log(isNaN(undefined));          // true — undefined -&gt; NaN -&gt; "is NaN" -&gt; true (misleading)
console.log(Number.isNaN('abc'));        // false — does NOT coerce; 'abc' is not of type number at all
console.log(Number.isNaN(NaN));           // true — the only reliable, type-safe check
</code></pre>
<p>The global <code>isNaN()</code> is a legacy footgun: it coerces its argument to a number before checking, so <code>isNaN('hello')</code> returns <code>true</code> not because <code>'hello'</code> "is NaN" but because converting it to a number produces <code>NaN</code>. <strong><code>Number.isNaN()</code></strong> (ES2015) is the correct, type-strict check — it only returns <code>true</code> if the argument is literally the value <code>NaN</code>, with no coercion.</p>
<h4>Other special numeric values</h4>
<ul>
<li><strong><code>Infinity</code> / <code>-Infinity</code></strong> — results of overflow or division by zero (<code>1/0 === Infinity</code>), behave per IEEE 754 rules (<code>Infinity + 1 === Infinity</code>).</li>
<li><strong><code>-0</code></strong> — a signed zero distinct from <code>+0</code> at the bit level. <code>-0 === 0</code> is <code>true</code> (strict equality doesn't distinguish sign), but <code>Object.is(-0, 0)</code> is <code>false</code>, and <code>1 / -0 === -Infinity</code> reveals the difference.</li>
<li><strong><code>Number.EPSILON</code></strong> — the smallest representable difference between 1 and the next float, used for safe floating-point comparisons (<code>Math.abs(0.1 + 0.2 - 0.3) &lt; Number.EPSILON</code>).</li>
<li><strong><code>Number.MAX_SAFE_INTEGER</code> / <code>MIN_SAFE_INTEGER</code></strong> — the 2^53 boundary beyond which integer precision is no longer guaranteed (use <code>BigInt</code> beyond this range).</li>
</ul>
<p><strong>Interview insight:</strong> <code>Object.is(NaN, NaN)</code> returns <code>true</code> (unlike <code>===</code>) — <code>Object.is</code> implements the spec's "SameValue" algorithm, which is used internally by things like <code>Map</code>/<code>Set</code> key comparisons and explains why <code>new Set([NaN, NaN]).size === 1</code> even though <code>NaN !== NaN</code>.</p>`, difficulty: 'easy', tags: ['nan', 'numbers'] },

      { id: 'js-49', q: 'What is a Symbol, and what practical problems does it solve?', a: `<p><code>Symbol</code> is a primitive type introduced in ES6 whose defining property is <strong>guaranteed uniqueness</strong> — every call to <code>Symbol()</code> produces a completely new, unique value, even with an identical description string, and it can never collide with any other key (string or symbol).</p>
<pre><code>const s1 = Symbol('id');
const s2 = Symbol('id');
console.log(s1 === s2); // false — description is just a debug label, not an identity
</code></pre>
<h4>Problem 1: collision-free object keys</h4>
<pre><code>const id = Symbol('id');
const user = { name: 'Ada', [id]: 12345 };
console.log(Object.keys(user));        // ['name'] — symbol keys are hidden from normal enumeration
console.log(JSON.stringify(user));      // '{"name":"Ada"}' — symbols are skipped by JSON.stringify
console.log(Object.getOwnPropertySymbols(user)); // [Symbol(id)] — explicit opt-in access
</code></pre>
<p>This makes symbols ideal for attaching metadata to an object without any risk of clashing with existing or future string keys (including third-party library extension points) — the classic use case is defining semi-private or "protocol" properties that shouldn't show up in normal iteration, serialization, or accidental overwrites.</p>
<h4>Problem 2: implementing language-level protocols</h4>
<p>JS itself uses <strong>well-known symbols</strong> as hooks for customizing built-in behavior: <code>Symbol.iterator</code> (makes an object iterable — see js-40), <code>Symbol.asyncIterator</code>, <code>Symbol.hasInstance</code> (customizes <code>instanceof</code> — see js-24), <code>Symbol.toPrimitive</code> (customizes coercion), <code>Symbol.toStringTag</code> (customizes <code>Object.prototype.toString</code> output).</p>
<pre><code>class Money {
  constructor(amount) { this.amount = amount; }
  [Symbol.toPrimitive](hint) {
    if (hint === 'number') return this.amount;
    if (hint === 'string') return \`$\${this.amount.toFixed(2)}\`;
    return \`Money(\${this.amount})\`; // 'default' hint
  }
}
const price = new Money(9.5);
console.log(+price);        // 9.5 — hint: 'number'
console.log(\`\${price}\`);   // '$9.50' — hint: 'string'
console.log(price + '');    // 'Money(9.5)' — hint: 'default'
</code></pre>
<h4>Global symbol registry</h4>
<p><code>Symbol.for('key')</code> looks up (or creates) a symbol in a <strong>global registry</strong> shared across the entire realm (even across iframes/workers in the same origin) — unlike <code>Symbol('key')</code>, calling <code>Symbol.for('key')</code> twice returns the <em>same</em> symbol, useful when independent code needs to agree on a shared unique key without a direct module import.</p>
<p><strong>Interview insight:</strong> Note that symbols are NOT fully "private" — <code>Object.getOwnPropertySymbols</code> and <code>Reflect.ownKeys</code> can still discover them, unlike true private class fields (<code>#field</code>) which are unreachable by any reflection API. Symbols give collision-avoidance and cleaner default serialization, not hard security.</p>`, difficulty: 'medium', tags: ['symbol'] },

      { id: 'js-50', q: 'Compare deep vs shallow copy. How does structuredClone work, and what are the pitfalls of JSON-based deep cloning?', a: `<p>A <strong>shallow copy</strong> duplicates only the top-level structure — nested objects/arrays are still shared by reference with the original. A <strong>deep copy</strong> recursively duplicates every nested level, so the copy is fully independent.</p>
<pre><code>const original = { a: 1, nested: { b: 2 } };

// Shallow copy — several equivalent ways
const shallow1 = { ...original };
const shallow2 = Object.assign({}, original);
shallow1.nested.b = 99;
console.log(original.nested.b); // 99 — nested object was shared, not copied!
console.log(shallow1.a === original.a); // true, but that's just primitive equality
</code></pre>
<h4>Deep cloning options</h4>
<pre><code>// 1. structuredClone — native, modern, handles most real-world cases correctly
const deep = structuredClone(original);
deep.nested.b = 'changed';
console.log(original.nested.b); // 99 — fully independent

// 2. JSON round-trip — the old, widely-used but flawed approach
const jsonDeep = JSON.parse(JSON.stringify(original));
</code></pre>
<h4>Why the JSON.parse/stringify trick is dangerous</h4>
<ul>
<li>Silently <strong>drops</strong> <code>undefined</code>, functions, and symbols (keys are removed entirely from objects, replaced with <code>null</code> inside arrays).</li>
<li>Converts <code>Date</code> objects into strings (losing the <code>Date</code> type — you get back an ISO string, not a Date instance).</li>
<li>Throws on <code>BigInt</code> (<code>TypeError: Do not know how to serialize a BigInt</code>).</li>
<li>Cannot handle circular references (<code>TypeError: Converting circular structure to JSON</code>).</li>
<li>Loses <code>Map</code>, <code>Set</code>, <code>RegExp</code>, <code>ArrayBuffer</code> — they serialize to <code>{}</code> or incorrectly.</li>
<li>Loses the object's prototype — everything becomes a plain object.</li>
</ul>
<p><code>structuredClone</code> (available natively in browsers and Node 17+) implements the <strong>structured clone algorithm</strong> — the same mechanism used internally by <code>postMessage</code> and IndexedDB — which correctly handles <code>Date</code>, <code>Map</code>, <code>Set</code>, <code>RegExp</code>, typed arrays, <code>ArrayBuffer</code>, and circular references, but still cannot clone functions, DOM nodes, or class instances with private fields/methods (it throws a <code>DataCloneError</code> for genuinely non-cloneable values, and silently drops functions/symbols like JSON does).</p>
<pre><code>const withCircular = {};
withCircular.self = withCircular;
structuredClone(withCircular); // works fine — preserves the circular reference in the clone
JSON.parse(JSON.stringify(withCircular)); // throws TypeError
</code></pre>
<p>For cases <code>structuredClone</code> can't handle (functions, class instances needing custom logic, or environments without it), a manual recursive deep-clone function or a library like Lodash's <code>_.cloneDeep</code> remains the fallback.</p>
<p><strong>Interview insight:</strong> A senior-level point: reach for <code>structuredClone</code> by default now that it's broadly available — recommending the JSON trick without caveats in 2024+ is a signal of outdated knowledge, since its failure modes (dropped Dates, thrown BigInts, lost circular refs) are exactly the kind of silent data-corruption bugs that are painful to trace in production.</p>`, difficulty: 'medium', tags: ['deep-copy', 'shallow-copy', 'structuredclone'] },

      { id: 'js-51', q: 'Explain Object.freeze vs Object.seal vs Object.preventExtensions, and property descriptors/getters/setters.', a: `<table><tr><th></th><th>Add new props</th><th>Delete props</th><th>Modify existing values</th><th>Reconfigure descriptors</th></tr>
<tr><td><code>preventExtensions</code></td><td>❌</td><td>✅</td><td>✅</td><td>✅</td></tr>
<tr><td><code>seal</code></td><td>❌</td><td>❌</td><td>✅</td><td>❌ (sets <code>configurable: false</code>)</td></tr>
<tr><td><code>freeze</code></td><td>❌</td><td>❌</td><td>❌ (sets <code>writable: false</code> too)</td><td>❌</td></tr>
</table>
<pre><code>const obj = { x: 1 };
Object.freeze(obj);
obj.x = 2;          // silently fails (throws in strict mode)
obj.y = 3;           // silently fails — can't add
delete obj.x;         // silently fails — can't delete
console.log(obj.x);   // 1 — unchanged
console.log(Object.isFrozen(obj)); // true
</code></pre>
<p><strong>Critical gotcha: <code>freeze</code> is shallow.</strong> Nested objects are NOT frozen — only the top-level property bindings are locked:</p>
<pre><code>const shallow = Object.freeze({ nested: { a: 1 } });
shallow.nested.a = 999; // WORKS — 'nested' itself wasn't frozen, only the outer object
console.log(shallow.nested.a); // 999
</code></pre>
<p>A real "deep freeze" requires recursively calling <code>Object.freeze</code> on every nested object.</p>
<h4>Property descriptors</h4>
<p>Every object property has an underlying descriptor controlling its behavior, invisible in normal object-literal syntax:</p>
<pre><code>Object.defineProperty(obj, 'x', {
  value: 42,
  writable: false,     // can the value be reassigned?
  enumerable: false,    // does it show up in for...in / Object.keys / JSON.stringify?
  configurable: false,   // can the descriptor itself be changed, or the property deleted?
});
console.log(Object.getOwnPropertyDescriptor(obj, 'x'));
// { value: 42, writable: false, enumerable: false, configurable: false }
</code></pre>
<p>Normal <code>obj.x = 42</code> assignment implicitly creates a descriptor with all three flags <code>true</code>; <code>defineProperty</code> defaults them all to <code>false</code> if unspecified — a frequent gotcha (defining a property via <code>defineProperty</code> without <code>enumerable: true</code> silently makes it invisible to <code>Object.keys</code>/<code>for...in</code>).</p>
<h4>Getters and setters (accessor descriptors)</h4>
<pre><code>const person = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  get fullName() { return \`\${this.firstName} \${this.lastName}\`; },
  set fullName(value) { [this.firstName, this.lastName] = value.split(' '); },
};
console.log(person.fullName);   // 'Ada Lovelace' — computed on access, not stored
person.fullName = 'Grace Hopper';
console.log(person.firstName);  // 'Grace'
</code></pre>
<p>Accessor descriptors (<code>get</code>/<code>set</code>) are mutually exclusive with data descriptors (<code>value</code>/<code>writable</code>) — a property is either a plain value slot or a computed accessor, never both. Getters/setters are the foundation of reactive frameworks (Vue 2's reactivity system is built entirely on <code>Object.defineProperty</code> getters/setters intercepting reads/writes) and of validation-on-assignment patterns.</p>
<p><strong>Interview insight:</strong> Mention <code>Object.freeze</code>'s shallow limitation unprompted — it's the single most common production bug related to freeze (developers assume "frozen" means "fully immutable," then mutate a nested object and are confused why it worked).</p>`, difficulty: 'medium', tags: ['object-freeze', 'property-descriptors', 'getters-setters'] },

      { id: 'js-52', q: 'What are Proxy and Reflect? Show a practical example combining both.', a: `<p>A <strong>Proxy</strong> wraps a target object and lets you intercept fundamental operations on it (property reads/writes, deletion, enumeration, function calls, and more) via a <strong>handler</strong> object of "trap" functions. <strong>Reflect</strong> is a companion built-in providing the default implementation of those same operations as plain functions — used inside traps to forward the operation to the target with correct default semantics, rather than reimplementing them by hand.</p>
<pre><code>const target = { name: 'Ada', age: 30 };

const handler = {
  get(obj, prop, receiver) {
    console.log(\`Reading "\${String(prop)}"\`);
    return Reflect.get(obj, prop, receiver); // forwards with correct 'this'/receiver handling
  },
  set(obj, prop, value, receiver) {
    if (prop === 'age' &amp;&amp; typeof value !== 'number') {
      throw new TypeError('age must be a number');
    }
    console.log(\`Setting "\${String(prop)}" = \${value}\`);
    return Reflect.set(obj, prop, value, receiver); // returns true/false per spec, unlike obj[prop]=value
  },
  has(obj, prop) {
    console.log(\`Checking "in" for "\${String(prop)}"\`);
    return Reflect.has(obj, prop);
  },
  deleteProperty(obj, prop) {
    console.log(\`Deleting "\${String(prop)}"\`);
    return Reflect.deleteProperty(obj, prop);
  },
};

const proxy = new Proxy(target, handler);
proxy.name;            // logs 'Reading "name"', returns 'Ada'
proxy.age = 31;          // logs 'Setting "age" = 31'
proxy.age = 'thirty';     // throws TypeError — validation trap
'name' in proxy;           // logs the has-trap message, returns true
delete proxy.name;          // logs the deleteProperty-trap message
</code></pre>
<p><strong>Why use <code>Reflect.get/set</code> instead of <code>obj[prop]</code>/<code>obj[prop] = value</code> inside traps?</strong> Reflect methods correctly propagate the <code>receiver</code> argument (important when the target itself has getters/setters or is part of a prototype chain involving other proxies) and return a boolean success value for <code>set</code>/<code>deleteProperty</code> as the spec expects, rather than throwing or silently doing nothing — using Reflect inside traps is the idiomatic, spec-correct default rather than a stylistic choice.</p>
<h4>Common real-world uses</h4>
<ul>
<li><strong>Validation</strong> — reject invalid property assignments before they land (as above).</li>
<li><strong>Reactivity systems</strong> — Vue 3's entire reactivity engine is built on <code>Proxy</code> (replacing Vue 2's <code>Object.defineProperty</code> approach), because Proxy can intercept property <em>addition</em> and array index/length changes that <code>defineProperty</code> cannot observe.</li>
<li><strong>Negative array indexing / virtual properties</strong> — a <code>get</code> trap can compute <code>arr[-1]</code> as the last element.</li>
<li><strong>API usage logging/auditing, auto-memoizing accessors, "revocable" access</strong> — <code>Proxy.revocable()</code> creates a proxy that can be permanently disabled later, useful for revoking access to a module after a certain lifecycle point.</li>
</ul>
<p><strong>Interview insight:</strong> Explain concretely why Vue 3 moved from <code>defineProperty</code> to <code>Proxy</code>: <code>defineProperty</code> can only intercept operations on properties that already exist at setup time (so Vue 2 needed <code>Vue.set()</code> for new reactive properties and couldn't detect array index assignment or <code>length</code> changes) — a <code>Proxy</code>'s <code>get</code>/<code>set</code>/<code>has</code>/<code>deleteProperty</code> traps intercept the operation itself, regardless of whether the property previously existed.</p>`, difficulty: 'hard', tags: ['proxy', 'reflect'] },

      { id: 'js-53', q: 'What do optional chaining (?.) and nullish coalescing (??) do, and how do they differ from manual checks and the || operator?', a: `<p><strong>Optional chaining (<code>?.</code>)</strong> short-circuits a property access, method call, or array index expression to <code>undefined</code> the moment it encounters <code>null</code> or <code>undefined</code>, instead of throwing a <code>TypeError</code>.</p>
<pre><code>const user = { profile: { address: null } };

user.profile.address.city;    // TypeError: Cannot read properties of null
user.profile?.address?.city;  // undefined — short-circuits safely at the null 'address'
user.profile?.address?.city?.toUpperCase(); // undefined — chain continues to short-circuit
user.nonExistentMethod?.();    // undefined — safely calls only if it's a function; no error if absent
user.items?.[0];                // undefined — safe array/computed-property access

// Short-circuits the ENTIRE chain, not just the failing link:
let calls = 0;
function sideEffect() { calls++; return 1; }
const result = user.missing?.[sideEffect()]; // sideEffect() is NEVER called — short-circuit happens first
console.log(calls); // 0
</code></pre>
<p><strong>Nullish coalescing (<code>??</code>)</strong> returns its right-hand operand only when the left-hand operand is specifically <code>null</code> or <code>undefined</code> — unlike <code>||</code>, which falls through for <em>any</em> falsy value (<code>0</code>, <code>''</code>, <code>NaN</code>, <code>false</code>, <code>null</code>, <code>undefined</code>).</p>
<pre><code>const count = 0;
console.log(count || 10);  // 10 — WRONG if 0 is a legitimate value! || treats 0 as falsy
console.log(count ?? 10);   // 0  — CORRECT — 0 is neither null nor undefined, so it's kept

const name = '';
console.log(name || 'Anonymous'); // 'Anonymous' — treats '' as "missing"
console.log(name ?? 'Anonymous');  // ''  — treats '' as a legitimately provided value
</code></pre>
<p>This is precisely why <code>??</code> was introduced: the extremely common bug pattern <code>options.timeout || 30000</code> silently overrides an intentionally-provided <code>0</code> (e.g. "no timeout") with the default — <code>options.timeout ?? 30000</code> fixes exactly that class of bug.</p>
<p>They combine naturally for safe defaults on deeply nested, possibly-missing data: <code>const city = user.profile?.address?.city ?? 'Unknown';</code></p>
<p><strong>Syntax restriction to know:</strong> <code>??</code> cannot be directly mixed with <code>||</code> or <code>&amp;&amp;</code> without explicit parentheses — <code>a || b ?? c</code> is a <code>SyntaxError</code>, because the spec deliberately refuses to guess operator precedence between them (their different falsy-handling semantics make an implicit mixed precedence too error-prone to standardize).</p>
<p><strong>Interview insight:</strong> The strongest way to demonstrate real understanding is the <code>options.timeout || 30000</code> vs <code>?? 30000</code> example — it's the exact bug this feature was added to prevent, and interviewers specifically listen for whether a candidate volunteers it.</p>`, difficulty: 'easy', tags: ['optional-chaining', 'nullish-coalescing'] }
    ]},
    { title: 'Memory & Performance', questions: [
      { id: 'js-54', q: 'How does JavaScript garbage collection work? Explain mark-and-sweep and V8\'s generational GC.', a: `<p>JS uses <strong>automatic garbage collection (GC)</strong> — there's no manual <code>free()</code>/<code>delete</code>. The engine determines which objects are unreachable from the roots (global object, currently executing call stack, closures still referenced) and reclaims their memory. "Reachable" is the only criterion that matters — reference counting alone (naively) fails on cycles, so modern engines use <strong>mark-and-sweep</strong> instead.</p>
<h4>Mark-and-sweep</h4>
<ol>
<li><strong>Mark phase</strong>: starting from a set of <strong>roots</strong> (global object, active call stack frames, closures), the collector walks every reachable reference, marking each visited object.</li>
<li><strong>Sweep phase</strong>: any object left unmarked (i.e. unreachable from the roots by any chain of references) is considered garbage and its memory is reclaimed.</li>
</ol>
<p>This correctly collects reference cycles that plain reference counting misses, e.g. two objects that reference each other but are otherwise disconnected from any root — mark-and-sweep never marks them, so they're swept.</p>
<pre><code>function makeCycle() {
  const a = {};
  const b = {};
  a.ref = b;
  b.ref = a; // circular reference
  return 'done';
} // 'a' and 'b' are unreachable from any root once makeCycle() returns
  // -&gt; correctly collected, despite the cycle
</code></pre>
<h4>V8's generational GC</h4>
<p>V8 (Chrome/Node) splits the heap by the empirical observation that <strong>most objects die young</strong> ("generational hypothesis"):</p>
<ul>
<li><strong>Young generation (new space)</strong> — small, where all new objects are allocated. Collected frequently via a fast copying algorithm called <strong>Scavenge</strong>: live objects are copied between two semi-spaces; this is cheap because most objects here are already dead.</li>
<li><strong>Old generation (old space)</strong> — objects that survive a couple of Scavenge cycles get <strong>promoted</strong> here. Collected less often, using a mark-and-sweep (plus <strong>mark-compact</strong> to defragment) pass, since scanning a large old-space heap is comparatively expensive.</li>
</ul>
<p>V8 also uses <strong>incremental and concurrent marking</strong> (splitting the mark phase into small chunks interleaved with JS execution, or moving it to background threads) and <strong>lazy sweeping</strong>, specifically to avoid long "stop-the-world" pauses that would otherwise freeze the main thread and drop UI frames.</p>
<p><strong>Interview insight:</strong> A strong signal is connecting this to why "premature optimization" of object pooling is often unnecessary in V8 — the young-gen Scavenge collector is specifically optimized for high-churn, short-lived object allocation, which is the common case in typical app code.</p>`, difficulty: 'medium', tags: ['garbage-collection', 'memory', 'v8'] },

      { id: 'js-55', q: 'What is a detached DOM node memory leak? Show an example and how to fix it.', a: `<p>A <strong>detached DOM node</strong> is an element that has been removed from the visible DOM tree but is still <strong>referenced from JavaScript</strong> (a variable, closure, or a cache), so the garbage collector cannot reclaim it or the entire subtree it roots. The node "looks" gone to the page, but it, its children, and any listeners attached to it stay alive in memory indefinitely.</p>
<pre><code>let cachedRows = [];

function renderTable(data) {
  const table = document.getElementById('table');
  table.innerHTML = ''; // removes old rows from the DOM...
  data.forEach(item =&gt; {
    const row = document.createElement('tr');
    row.textContent = item.label;
    table.appendChild(row);
    cachedRows.push(row); // ...but this reference keeps them alive forever
  });
}

renderTable(data1);
renderTable(data2); // data1's rows are gone from the page, but NOT garbage collected
                     // -&gt; cachedRows keeps growing, leaking a whole subtree per render
</code></pre>
<p>Each call to <code>renderTable</code> discards the previous rows from the visible tree, but <code>cachedRows</code> still points to them, so V8 must keep the whole detached subtree (plus anything those nodes reference, like event listeners or data attributes) resident in the old generation. Over time, repeated renders accumulate an ever-growing set of "invisible" DOM trees — visible in DevTools' Memory tab as a steadily climbing heap snapshot with many "Detached HTMLTableRowElement" entries.</p>
<h4>Fix</h4>
<pre><code>let cachedRows = [];

function renderTable(data) {
  const table = document.getElementById('table');
  table.innerHTML = '';
  cachedRows = []; // drop references to the old rows so they become unreachable
  data.forEach(item =&gt; {
    const row = document.createElement('tr');
    row.textContent = item.label;
    table.appendChild(row);
    cachedRows.push(row);
  });
}
</code></pre>
<p>The general fix pattern is always the same: whenever you remove an element from the DOM, make sure nothing in JS (arrays, maps, closures, event-handler-bound data) still references it — or use a <code>WeakMap</code>/<code>WeakSet</code> if you need to associate metadata with DOM nodes without preventing their collection (see the WeakMap question).</p>
<p><strong>Interview insight:</strong> Mention how to actually diagnose this in production: take two heap snapshots in Chrome DevTools before/after a suspected leaking action, use the "Comparison" view, and filter for "Detached" — a rising count of detached nodes of the same type across repeated actions is the textbook signature.</p>`, difficulty: 'medium', tags: ['memory-leaks', 'dom', 'garbage-collection'] },

      { id: 'js-56', q: 'How can closures cause memory leaks? Show an example and the fix.', a: `<p>A closure keeps its entire enclosing lexical environment alive for as long as the closure itself is reachable — <em>including</em> variables the closure never actually uses, if they were declared in the same scope. When a long-lived closure (an event listener, a timer callback, something stored globally) accidentally closes over a large object, that object cannot be collected even though the code has no further use for it.</p>
<pre><code>function setup() {
  const hugeData = new Array(1_000_000).fill('leaked'); // large array
  const smallConfig = { retries: 3 };

  document.getElementById('btn').addEventListener('click', function onClick() {
    // Only 'smallConfig' is actually used here...
    console.log('retries:', smallConfig.retries);
    // ...but because onClick is a closure over setup()'s ENTIRE scope,
    // 'hugeData' stays reachable (and alive in memory) for as long as
    // 'onClick' remains registered as a listener — indefinitely, in this case.
  });
}
setup();
</code></pre>
<p>In practice, V8's optimizer is often smart enough to prune obviously-unused bindings from a closure's captured scope, but this isn't guaranteed — especially once <code>eval</code>, <code>with</code>, or the debugger are involved, or when the unused variable happens to share a scope with something that IS used (as above, both variables live in the same function-scope object, so V8 may retain the whole thing).</p>
<h4>Fix</h4>
<pre><code>function setup() {
  const hugeData = new Array(1_000_000).fill('leaked');
  processOnce(hugeData); // use it immediately, then let it go out of scope

  const smallConfig = { retries: 3 };
  document.getElementById('btn').addEventListener('click', function onClick() {
    console.log('retries:', smallConfig.retries);
  });
  // 'hugeData' is not referenced by any closure -&gt; collected once setup() returns
}
</code></pre>
<p>General mitigation strategies: keep large, short-lived data out of the same scope as long-lived closures; explicitly null out large references once done with them (<code>hugeData = null</code>) if they must share scope; and remove event listeners (<code>removeEventListener</code>) when a component/view is torn down, since the listener itself is a GC root keeping its closure — and everything it captured — alive.</p>
<p><strong>Interview insight:</strong> Emphasize that closures don't leak by being closures — they leak when something keeps the closure itself reachable indefinitely (a registered listener, a global array of callbacks, a subscription that's never unsubscribed) while that closure retains references to memory no longer needed.</p>`, difficulty: 'medium', tags: ['memory-leaks', 'closures', 'garbage-collection'] },

      { id: 'js-57', q: 'How do forgotten setInterval/setTimeout calls cause memory leaks? Show the fix.', a: `<p>A running <code>setInterval</code> (or a re-scheduling <code>setTimeout</code> chain) is a GC root in its own right: the timer subsystem holds a live reference to its callback for as long as the timer is active, and that callback's closure keeps everything it captured alive too — even if the surrounding component, view, or page section has long since been "removed."</p>
<pre><code>class Widget {
  constructor(el) {
    this.el = el;
    this.data = new Array(100_000).fill('x'); // large state
    this.timer = setInterval(() =&gt; {
      this.el.textContent = Date.now(); // closes over 'this' -&gt; keeps the whole Widget alive
    }, 1000);
  }
  // no way to stop the timer!
}

let widget = new Widget(document.getElementById('clock'));
widget = null; // we think we're done with it...
// ...but the interval is still running every second, and its callback closure
// still references 'this' (the Widget instance, including 'data' and 'el'),
// so NONE of it is garbage collected, ever — a permanent leak.
</code></pre>
<h4>Fix — always provide a teardown path and call it</h4>
<pre><code>class Widget {
  constructor(el) {
    this.el = el;
    this.data = new Array(100_000).fill('x');
    this.timer = setInterval(() =&gt; {
      this.el.textContent = Date.now();
    }, 1000);
  }
  destroy() {
    clearInterval(this.timer); // releases the timer's reference to the callback
    this.el = null;
    this.data = null;
  }
}

const widget = new Widget(document.getElementById('clock'));
// ... later, when the widget is actually removed from the page:
widget.destroy(); // now the whole object graph becomes collectible
</code></pre>
<p>This is an extremely common real-world leak in SPAs: a component schedules a poll/interval on mount but the framework's unmount hook is never wired to <code>clearInterval</code>/<code>clearTimeout</code>, so every mount of that component leaves behind a permanently-running timer holding a reference to a now-invisible subtree and its data.</p>
<p><strong>Interview insight:</strong> Tie this directly to framework lifecycle methods — React's <code>useEffect</code> cleanup function, Vue's <code>onUnmounted</code>, Angular's <code>ngOnDestroy</code> — and note that this class of leak is invisible in a quick manual test (the page "looks fine") but shows up as steadily climbing memory in a long-running session, which is exactly why it's worth calling out proactively rather than waiting to be asked.</p>`, difficulty: 'easy', tags: ['memory-leaks', 'timers', 'garbage-collection'] },

      { id: 'js-58', q: 'How do uncleared event listeners cause memory leaks, especially with global/document-level targets?', a: `<p>An event listener registered on a long-lived target (<code>window</code>, <code>document</code>, or any DOM node that outlives the component that created the listener) keeps a reference to its callback for as long as it's attached — and, as with timers, that callback's closure keeps everything it captured alive. The danger is highest when the <em>target</em> outlives the <em>logical owner</em> of the listener, because nothing about removing the owner's own elements automatically detaches listeners registered elsewhere.</p>
<pre><code>class SearchPanel {
  constructor() {
    this.results = new Array(50_000).fill('cached-result'); // large state
    // Registered on the long-lived 'window', not on this panel's own (short-lived) DOM:
    window.addEventListener('resize', this.handleResize);
  }
  handleResize = () =&gt; {
    console.log('resizing, results count:', this.results.length);
  };
}

let panel = new SearchPanel();
document.getElementById('container').innerHTML = ''; // panel's DOM is gone...
panel = null; // ...and we drop our own reference...
// ...but window still holds a reference to handleResize, which closes over 'this'
// (the whole SearchPanel instance, including 'results') -&gt; never collected.
</code></pre>
<h4>Fix</h4>
<pre><code>class SearchPanel {
  constructor() {
    this.results = new Array(50_000).fill('cached-result');
    window.addEventListener('resize', this.handleResize);
  }
  handleResize = () =&gt; {
    console.log('resizing, results count:', this.results.length);
  };
  destroy() {
    window.removeEventListener('resize', this.handleResize); // must be the SAME function reference
    this.results = null;
  }
}
</code></pre>
<p>Note the requirement that <code>removeEventListener</code> be called with the exact same function reference passed to <code>addEventListener</code> — a common variant of this bug is passing a fresh arrow function or a fresh <code>.bind()</code> result to <code>removeEventListener</code>, which silently fails to remove anything (no error, the listener just stays attached), which is why <code>handleResize</code> above is defined once as a class field rather than inline.</p>
<p><strong>Interview insight:</strong> Contrast <code>window</code>/<code>document</code> listeners (must be manually removed — they are never implicitly cleaned up just because your component's own DOM was removed) with listeners on a node that itself gets removed and garbage collected (in modern engines with no other references, the node and its directly-attached listeners can be collected together) — but relying on that is fragile if any other reference to the node survives, so explicit removal on teardown is the only reliable habit.</p>`, difficulty: 'easy', tags: ['memory-leaks', 'event-listeners', 'dom'] },

      { id: 'js-59', q: 'What are WeakMap and WeakSet, and how do they differ from Map and Set? What problems do they solve?', a: `<p><code>WeakMap</code> and <code>WeakSet</code> are collections that hold their entries with <strong>weak references</strong> to objects — a reference that does not, by itself, keep the referenced object reachable for the garbage collector. If the only remaining reference to an object is as a key in a <code>WeakMap</code> (or a member of a <code>WeakSet</code>), the GC is free to collect it, and the entry is silently removed.</p>
<table><tr><th></th><th><code>Map</code>/<code>Set</code></th><th><code>WeakMap</code>/<code>WeakSet</code></th></tr>
<tr><td>Key/value references</td><td>strong — prevents GC</td><td>weak (keys for WeakMap, members for WeakSet) — allows GC</td></tr>
<tr><td>Key types</td><td>any value</td><td>objects only (and, more recently, non-registered symbols) — no primitives</td></tr>
<tr><td>Iterable?</td><td>yes (<code>.forEach</code>, <code>for...of</code>, <code>.keys()</code>, etc.)</td><td>no — no <code>.size</code>, no iteration, no <code>.clear()</code></td></tr>
<tr><td>Why no iteration</td><td>n/a</td><td>the set of live entries can change at any moment (GC-driven), so enumerating it would be non-deterministic</td></tr>
</table>
<h4>Use case: metadata about DOM nodes without leaking them</h4>
<pre><code>const nodeMetadata = new WeakMap();

function attachData(el, data) {
  nodeMetadata.set(el, data);
}

let row = document.createElement('tr');
attachData(row, { selected: true });
console.log(nodeMetadata.get(row)); // { selected: true }

row = null; // drop the only strong reference
// The WeakMap entry for 'row' can now be garbage collected too —
// using a plain Map here would have kept the DOM node (and its data)
// alive forever, exactly the detached-node leak from the earlier question.
</code></pre>
<h4>Other common uses</h4>
<ul>
<li><strong>Private data for objects</strong> (pre-<code>#field</code> pattern): keep instance-private state in a module-level <code>WeakMap</code> keyed by <code>this</code>, so it's inaccessible from outside and collected automatically with the instance.</li>
<li><strong>Caching/memoization keyed by object identity</strong> — cache a computed result per object without preventing that object (and its cached result) from ever being freed.</li>
<li><strong>WeakSet for "has this been processed" tracking</strong> — e.g. marking objects as already-visited during a traversal, without needing to clean up the set afterward.</li>
</ul>
<p><strong>Interview insight:</strong> The <code>Object.keys</code>/iteration restriction isn't an oversight — explain that it's a direct consequence of weak references: if you could iterate a <code>WeakMap</code>, the results would depend on exactly when the GC last ran, which is unobservable/non-deterministic by design (engines never guarantee GC timing), so the spec simply forbids iteration to avoid exposing that non-determinism.</p>`, difficulty: 'medium', tags: ['weakmap', 'weakset', 'garbage-collection', 'memory'] },

      { id: 'js-60', q: 'What is WeakRef, and when would you actually need it?', a: `<p><code>WeakRef</code> lets you hold a reference to an object <strong>without preventing it from being garbage collected</strong>, while still being able to get the object back (via <code>.deref()</code>) if it happens to still be alive. It's the single-value analogue of what <code>WeakMap</code> gives you for keyed collections.</p>
<pre><code>let obj = { data: 'large payload' };
const ref = new WeakRef(obj);

console.log(ref.deref()); // { data: 'large payload' } — still alive
obj = null; // drop the only strong reference

// At some LATER, unspecified point after GC runs:
console.log(ref.deref()); // either the object, or undefined — never guaranteed which, or when
</code></pre>
<p><code>deref()</code> returns <code>undefined</code> once the target has actually been collected, but there is <strong>no guarantee about when</strong> that happens — possibly never, if the engine simply doesn't need the memory back. This non-determinism is precisely why the spec authors warn against using <code>WeakRef</code> for anything that depends on predictable timing.</p>
<h4>Legitimate use cases</h4>
<ul>
<li><strong>Caches that should not pin memory</strong> — e.g. an image or parsed-data cache keyed by URL, where a cache hit is a nice-to-have but the entry should never single-handedly keep megabytes of data alive once nothing else references it.</li>
<li><strong>Observing/reacting to an object's lifecycle</strong> from unrelated code (e.g. DevTools-style tooling, or a library tracking live instances of something) without itself becoming the reason that object stays alive.</li>
</ul>
<h4>Caveats</h4>
<ul>
<li><strong>Do not build core program logic around exact GC timing</strong> — if your code's correctness depends on when <code>deref()</code> starts returning <code>undefined</code>, you have a bug, since GC timing is deliberately left implementation-defined and can vary across engines, versions, and even runs.</li>
<li>MDN and TC39 both explicitly discourage <code>WeakRef</code> for "normal" application code — most caching needs are better served by explicit eviction policies (LRU, TTL) rather than leaning on the garbage collector as a cache-eviction strategy.</li>
<li>Overuse can make an application's memory behavior harder to reason about and debug, since the presence/absence of a value becomes probabilistic from the code's point of view.</li>
</ul>
<p><strong>Interview insight:</strong> The strongest answer leads with the warning, not the feature — "yes I know what <code>WeakRef</code> does, and the more important thing to know is when NOT to reach for it" is a more senior-sounding answer than just describing the API.</p>`, difficulty: 'hard', tags: ['weakref', 'garbage-collection', 'memory'] },

      { id: 'js-61', q: 'What is FinalizationRegistry, and what are its caveats?', a: `<p><code>FinalizationRegistry</code> lets you register a callback to run <strong>after</strong> an object has been garbage collected — useful for cleanup work tied to an object's lifetime (e.g. releasing an external/native resource) that you can't reliably hook via normal JS control flow, since JS has no destructors.</p>
<pre><code>const registry = new FinalizationRegistry((heldValue) =&gt; {
  console.log(\`Cleaned up resource: \${heldValue}\`);
  // e.g. release a native handle, close a file descriptor, revoke an object URL
});

function loadResource(id) {
  const resource = { id, buffer: new ArrayBuffer(1024 * 1024) };
  registry.register(resource, id); // 'id' is the "held value" passed to the callback later
  return resource;
}

let res = loadResource('res-1');
res = null; // drop the only strong reference
// At some LATER, unspecified point (if ever), after GC actually collects it:
// -&gt; logs "Cleaned up resource: res-1"
</code></pre>
<p>A common real use: revoking <code>URL.createObjectURL()</code> blob URLs once the associated object is no longer reachable, or notifying a native/WASM module to free memory it allocated on behalf of a JS wrapper object once that wrapper is gone.</p>
<h4>Caveats (the spec is unusually blunt about these)</h4>
<ul>
<li><strong>No timing guarantee whatsoever</strong> — the callback may run seconds later, at the very end of the program, or <strong>never</strong> (e.g. if the process exits first, or the engine decides collection isn't necessary).</li>
<li><strong>Never use it for essential program logic</strong> — releasing a small amount of memory, updating a UI counter, or anything user-visible should not depend on finalizer timing. It's explicitly a best-effort hint, not a deterministic destructor.</li>
<li><strong>Do not hold a strong reference to the target inside the callback's closure</strong> — that would defeat the purpose (and some engines specifically guard against this pattern causing resurrection issues).</li>
<li><strong>Registering does not keep the target alive</strong> — but registering with the target itself as the "held value" (rather than a separate small piece of data) can accidentally re-introduce a strong reference if done carelessly.</li>
<li>Overhead: engines may deliberately batch/delay finalizer callbacks and don't promise to run them for every collected object under memory pressure or during shutdown.</li>
</ul>
<p><strong>Interview insight:</strong> Pair this with <code>WeakRef</code> in your answer — most real "notify me when this object dies" needs are satisfied together with a <code>WeakRef</code> (to check liveness on demand) plus a <code>FinalizationRegistry</code> (to get notified eventually), but both should be treated as a memory-management nicety, not a mechanism your program's correctness relies on.</p>`, difficulty: 'hard', tags: ['finalizationregistry', 'weakref', 'garbage-collection'] }
    ]},
    { title: 'Modules & Misc', questions: [
      { id: 'js-62', q: 'Compare ES Modules (ESM) and CommonJS (CJS): loading model, static vs dynamic analysis, and syntax differences.', a: `<p><strong>CommonJS (CJS)</strong> is Node's original module system: <code>require()</code> is a regular synchronous function call, and <code>module.exports</code>/<code>exports</code> is a plain object built up imperatively. <strong>ES Modules (ESM)</strong> (<code>import</code>/<code>export</code>) is the language-native, browser-and-Node-standard system with different semantics at almost every level.</p>
<table><tr><th></th><th>CommonJS</th><th>ESM</th></tr>
<tr><td>Loading</td><td>synchronous — <code>require()</code> blocks until the module is fully evaluated</td><td>asynchronous by design — supports network-fetched modules, static graph resolved before execution</td></tr>
<tr><td>Analysis</td><td>dynamic — <code>require(path)</code> can be called anywhere, with a computed path, conditionally</td><td>static — <code>import</code>/<code>export</code> must appear at the top level, with string-literal specifiers, so the whole dependency graph is known before any code runs</td></tr>
<tr><td>Bindings</td><td>exports a copy of the current value at require-time (see js-63)</td><td>live, read-only bindings/references to the exporting module's variables</td></tr>
<tr><td><code>this</code> at module top level</td><td><code>module.exports</code></td><td><code>undefined</code></td></tr>
<tr><td>File extension defaults</td><td><code>.js</code> (unless <code>"type": "module"</code>), <code>.cjs</code></td><td><code>.mjs</code>, or <code>.js</code> with <code>"type": "module"</code> in package.json</td></tr>
<tr><td>Dynamic import</td><td>trivial — just call <code>require()</code> conditionally</td><td><code>import()</code> — returns a Promise, the sanctioned way to lazy-load</td></tr>
</table>
<p>The static nature of ESM is what enables <strong>tree-shaking</strong>: because bundlers can determine the full <code>import</code>/<code>export</code> graph without executing any code, they can statically prove which exports are unused and strip them from the output. CJS's dynamic <code>require()</code> calls (which could theoretically be inside a conditional, a loop, or use a computed string) make that analysis unreliable in general, which is a major practical reason libraries have migrated to ship ESM builds.</p>
<pre><code>// CJS — dynamic, can appear anywhere
if (env === 'prod') {
  const logger = require('./prod-logger');
}

// ESM — static, must be top-level; this would be a SyntaxError:
// if (env === 'prod') { import logger from './prod-logger'; }
// Use dynamic import() instead for conditional loading:
if (env === 'prod') {
  const { default: logger } = await import('./prod-logger.js');
}
</code></pre>
<p><strong>Interview insight:</strong> A precise framing that shows depth: "CJS resolves and loads its graph lazily and dynamically at run time; ESM resolves its graph statically before any module body runs, which is what makes both tree-shaking and live bindings possible — they're two sides of the same static-analysis coin."</p>`, difficulty: 'medium', tags: ['esm', 'commonjs', 'modules'] },

      { id: 'js-63', q: 'What does it mean that ESM exports are "live bindings" while CommonJS exports are copied values? Show a code example.', a: `<p>In <strong>CommonJS</strong>, <code>module.exports</code> is a plain object. When another file does <code>const { count } = require('./counter')</code>, it destructures the <em>current value</em> out of that object at the moment <code>require</code> runs — a one-time, disconnected copy for primitives. Reassigning the internal variable inside the exporting module afterward has no effect on what the importer already holds.</p>
<pre><code>// counter.cjs
let count = 0;
function increment() { count++; }
module.exports = { count, increment }; // 'count' is copied into the exports object HERE

// main.cjs
const { count, increment } = require('./counter.cjs');
increment();
console.log(count); // 0 — stale copy, NOT updated by increment()
</code></pre>
<p>In <strong>ESM</strong>, imported bindings are <strong>live, read-only views</strong> onto the exporting module's actual variables — not copies. When the exporting module reassigns the variable, every importer sees the new value immediately, because they're all looking at the same underlying binding, not a snapshot.</p>
<pre><code>// counter.mjs
export let count = 0;
export function increment() { count++; }

// main.mjs
import { count, increment } from './counter.mjs';
increment();
console.log(count); // 1 — live binding, reflects the exporting module's current state
</code></pre>
<p>Note the importer still cannot reassign <code>count</code> itself (<code>count = 5</code> in <code>main.mjs</code> is a <code>SyntaxError</code>/<code>TypeError</code> — imported bindings are read-only from the importing side) — only the exporting module owns the right to mutate the underlying variable; every importer just observes it live.</p>
<h4>Interop gotcha</h4>
<p>When a CJS module is <code>require()</code>'d from ESM (via Node's interop), the entire <code>module.exports</code> object becomes the default export as a single static snapshot object — named-import destructuring of a CJS module's individual exports works for many bundlers/Node's heuristic static analysis of <code>module.exports</code>, but is fundamentally still "read this object's shape once," not a live binding, since CJS never had the concept to begin with. Mixing <code>require</code> of ESM (not directly supported — ESM must be loaded via dynamic <code>import()</code> from CJS) is a frequent source of migration friction in mixed codebases.</p>
<p><strong>Interview insight:</strong> This distinction is a favorite "do you actually understand modules or just use the syntax" question — being able to produce the exact counter example above, unprompted, is the strongest possible signal.</p>`, difficulty: 'hard', tags: ['esm', 'commonjs', 'live-bindings'] },

      { id: 'js-64', q: 'What common interoperability problems arise when mixing ESM and CommonJS in the same project?', a: `<p>Node supports both module systems, and most bundlers try to bridge them, but the two systems' fundamentally different loading/export models (synchronous &amp; dynamic vs asynchronous &amp; static) leak through in several well-known ways.</p>
<h4>1. Default export shape mismatches</h4>
<pre><code>// pkg.cjs (a CommonJS package)
module.exports = function greet() { return 'hi'; };

// consumer.mjs
import greet from 'pkg.cjs';       // works: Node treats module.exports as the default export
import { greet } from 'pkg.cjs';    // often fails — CJS has no real named exports,
                                      // Node's static analysis of module.exports is best-effort
</code></pre>
<p>Whether a named import "works" against a CJS package depends on Node/bundler being able to statically detect the shape of <code>module.exports</code> (simple object literals are usually fine; anything computed, conditional, or reassigned dynamically often isn't) — a frequent source of "why does this work in webpack but not in Node" bugs.</p>
<h4>2. ESM cannot be require()'d from CJS</h4>
<pre><code>// esm-only-package is "type": "module"
const mod = require('esm-only-package'); // ERR_REQUIRE_ESM
// Fix: use dynamic import (returns a Promise) from CJS instead
const mod = await import('esm-only-package'); // only inside an async context, or top-level in ESM
</code></pre>
<p>This asymmetry (ESM can dynamically <code>import()</code> CJS, but CJS's synchronous <code>require</code> cannot load ESM, since ESM loading is inherently asynchronous) has driven many libraries to ship "dual packages" (both a CJS and ESM build) via <code>package.json</code>'s <code>exports</code> field conditions, which is itself a common source of subtly-different behavior between the two builds if not tested carefully.</p>
<h4>3. File extension &amp; package.json "type" resolution</h4>
<p>Node decides how to parse a <code>.js</code> file based on the nearest <code>package.json</code>'s <code>"type"</code> field (<code>"module"</code> vs <code>"commonjs"</code>, defaulting to CJS) — copying a file between projects with different "type" settings can silently change its module semantics without a single line of the file itself changing.</p>
<h4>4. __dirname/__filename and top-level this</h4>
<p>These CJS-only globals don't exist in ESM (use <code>import.meta.url</code> with the <code>url</code> module's <code>fileURLToPath</code> instead) — a very common porting error when migrating an existing CJS codebase to ESM.</p>
<p><strong>Interview insight:</strong> Mention the "dual package hazard" by name — if a dependency is loaded once via <code>require</code> (CJS build) and once via <code>import</code> (ESM build) elsewhere in the same dependency tree, you can end up with <em>two separate module instances</em> with separate module-level state (e.g. two different singleton caches), which is a notoriously hard bug to diagnose.</p>`, difficulty: 'medium', tags: ['esm', 'commonjs', 'interop'] },

      { id: 'js-65', q: 'What does "use strict" actually change, and why was strict mode introduced?', a: `<p><strong>Strict mode</strong> is an opt-in restricted variant of JS, enabled via <code>'use strict'</code> at the top of a script/function, introduced in ES5 to close off a set of error-prone or ambiguous legacy behaviors without breaking backward compatibility for existing (non-strict, "sloppy mode") code. ES6 <code>class</code> bodies and ES modules are strict by default, with no directive needed.</p>
<h4>What changes</h4>
<ul>
<li><strong>Accidental globals become errors</strong>: assigning to an undeclared variable throws <code>ReferenceError</code> instead of silently creating a global (<code>x = 5</code> without <code>var</code>/<code>let</code>/<code>const</code>).</li>
<li><strong>Silent failures become thrown errors</strong>: assigning to a read-only property, a getter-only property, a non-extensible object, or a non-writable global fails loudly with a <code>TypeError</code> instead of doing nothing.</li>
<li><strong><code>this</code> in a bare function call is <code>undefined</code></strong>, not the global object — surfacing "lost this" bugs immediately instead of silently operating on <code>window</code>.</li>
<li><strong>Duplicate parameter names and duplicate object literal keys become syntax errors</strong> (<code>function f(a, a) {}</code>).</li>
<li><strong><code>arguments</code> no longer magically syncs with named parameters</strong> — reassigning a named parameter doesn't mutate the corresponding <code>arguments[i]</code> slot, and vice versa.</li>
<li><strong><code>with</code> statement is banned entirely</strong> (a <code>SyntaxError</code>) — <code>with</code> made scope resolution ambiguous/impossible to statically analyze.</li>
<li><strong><code>eval</code> gets its own scope</strong> — variables declared inside <code>eval('var x = 1')</code> don't leak into the surrounding scope.</li>
<li><strong>Octal literals (<code>012</code>) are disallowed</strong> outside of the modern <code>0o</code> prefix form.</li>
</ul>
<pre><code>'use strict';
x = 10;          // ReferenceError: x is not defined (sloppy mode would silently create window.x)

function f() {
  return this;    // undefined (sloppy mode: the global object)
}
console.log(f());

const obj = {};
Object.freeze(obj);
obj.a = 1;         // TypeError (sloppy mode: silently does nothing)
</code></pre>
<p><strong>Why it exists:</strong> Fixing these sloppy-mode behaviors directly in the language would have broken huge amounts of existing code relying on (or accidentally depending on) them. Strict mode let TC39 introduce corrected semantics as an <em>opt-in</em>, so old scripts keep working exactly as before while new code (and, crucially, all ES module and class code by default) gets the safer behavior automatically.</p>
<p><strong>Interview insight:</strong> Know that you rarely need to type <code>'use strict'</code> explicitly today — any code inside an ES module or a <code>class</code> body is automatically strict, so the directive itself mostly matters for plain <code>&lt;script&gt;</code> tags, CJS files, or explaining legacy code.</p>`, difficulty: 'easy', tags: ['strict-mode'] },

      { id: 'js-66', q: 'What are the key error-handling patterns in JS: try/catch/finally, custom Error subclasses, and handling errors in async code?', a: `<h4>try/catch/finally</h4>
<pre><code>try {
  riskyOperation();
} catch (err) {
  console.error('Failed:', err.message);
} finally {
  cleanup(); // ALWAYS runs — whether an error was thrown, caught, or not, and even if
             // the try or catch block returns early or the catch itself re-throws
}
</code></pre>
<p><code>finally</code> is the only reliable place to guarantee cleanup (closing a connection, hiding a spinner) regardless of outcome. One subtlety: a <code>return</code> inside <code>finally</code> silently overrides any <code>return</code>/<code>throw</code> from the <code>try</code>/<code>catch</code> blocks — almost always a bug, so avoid returning from <code>finally</code>.</p>
<h4>Custom Error subclasses</h4>
<pre><code>class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError'; // otherwise shows as generic 'Error' in stack traces
    this.field = field;
    Error.captureStackTrace?.(this, ValidationError); // V8-only: exclude constructor from the trace
  }
}

function validate(age) {
  if (age &lt; 0) throw new ValidationError('Age cannot be negative', 'age');
}

try {
  validate(-1);
} catch (err) {
  if (err instanceof ValidationError) {
    console.error(\`Invalid \${err.field}: \${err.message}\`);
  } else {
    throw err; // re-throw anything we don't specifically know how to handle
  }
}
</code></pre>
<p>Custom error classes let callers branch on error <em>type</em> (via <code>instanceof</code>) rather than parsing message strings, and can carry structured metadata (<code>field</code>, an HTTP <code>statusCode</code>, an error <code>code</code> for i18n) alongside the human-readable message. Always call <code>super(message)</code> first so <code>Error</code>'s own setup (stack capture, <code>message</code> property) runs correctly.</p>
<h4>Error handling in async code</h4>
<pre><code>// Unhandled promise rejections do NOT get caught by a surrounding try/catch
// unless you actually await the promise:
async function loadUser(id) {
  try {
    const res = await fetch(\`/api/users/\${id}\`);
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return await res.json();
  } catch (err) {
    console.error('loadUser failed:', err);
    throw err; // let the caller decide whether this is fatal
  }
}

// "Error boundary" for a batch of independent async operations:
const results = await Promise.allSettled(ids.map(loadUser));
const failures = results.filter(r =&gt; r.status === 'rejected');
</code></pre>
<p>For global safety nets, listen for <code>window.addEventListener('unhandledrejection', ...)</code> (browser) or <code>process.on('unhandledRejection', ...)</code> (Node) to log/report promise rejections that slipped through without a <code>.catch()</code> anywhere in the chain — a common source of silent failures in production.</p>
<p><strong>Interview insight:</strong> Flag the <code>Promise.all</code> vs <code>Promise.allSettled</code> distinction unprompted — <code>Promise.all</code> rejects as soon as ANY promise rejects (discarding the other results), which is wrong for "run N independent operations and report all outcomes" use cases; <code>allSettled</code> is the correct tool there.</p>`, difficulty: 'medium', tags: ['error-handling', 'try-catch', 'async'] },

      { id: 'js-67', q: 'Explain event capturing vs bubbling, event delegation, and the difference between stopPropagation, stopImmediatePropagation, and preventDefault.', a: `<p>When an event fires on a DOM element, it travels through three phases:</p>
<ol>
<li><strong>Capture phase</strong> — from <code>window</code> down to the target, top to bottom.</li>
<li><strong>Target phase</strong> — the event reaches the actual element it occurred on.</li>
<li><strong>Bubble phase</strong> — back up from the target to <code>window</code>, bottom to top.</li>
</ol>
<p>By default, <code>addEventListener(type, fn)</code> listens during the <strong>bubble</strong> phase; pass <code>{ capture: true }</code> (or <code>true</code> as the third argument) to listen during capture instead.</p>
<pre><code>outer.addEventListener('click', () =&gt; console.log('outer capture'), { capture: true });
inner.addEventListener('click', () =&gt; console.log('inner target'));
outer.addEventListener('click', () =&gt; console.log('outer bubble'));
// Clicking 'inner' logs: 'outer capture', 'inner target', 'outer bubble'
</code></pre>
<h4>Event delegation</h4>
<p>Since events bubble, you can attach a <strong>single listener on a common ancestor</strong> instead of one listener per child — the ancestor inspects <code>event.target</code> to figure out which descendant actually triggered it. This scales to dynamically-added children (no need to re-attach listeners on new elements) and uses far less memory than N individual listeners.</p>
<pre><code>document.getElementById('list').addEventListener('click', (e) =&gt; {
  const item = e.target.closest('li');
  if (!item) return; // click wasn't on/inside an &lt;li&gt;
  console.log('Clicked item:', item.dataset.id);
});
// Works for &lt;li&gt; elements added to #list AFTER this listener was attached, too.
</code></pre>
<h4>stopPropagation vs stopImmediatePropagation vs preventDefault</h4>
<pre><code>inner.addEventListener('click', (e) =&gt; {
  e.preventDefault();       // cancels the browser's DEFAULT ACTION (e.g. following a link,
                              // submitting a form) — does NOT stop the event from propagating
  console.log('inner listener 1');
});
inner.addEventListener('click', (e) =&gt; {
  e.stopPropagation();       // stops the event from continuing to bubble/capture further,
  console.log('inner listener 2');   // but OTHER listeners on the SAME element still all run
});
inner.addEventListener('click', (e) =&gt; {
  e.stopImmediatePropagation(); // stops propagation AND prevents any remaining listeners
  console.log('inner listener 3');       // on this SAME element from running too
});
inner.addEventListener('click', () =&gt; {
  console.log('inner listener 4'); // never runs if listener 3 ran first (registration order)
});
outer.addEventListener('click', () =&gt; console.log('outer bubble')); // never runs after stopPropagation
</code></pre>
<p>Summary: <code>preventDefault()</code> stops the browser's built-in behavior but the event keeps propagating normally; <code>stopPropagation()</code> stops the event from reaching ancestors/descendants further along the capture/bubble path but sibling listeners already registered on the current element still fire; <code>stopImmediatePropagation()</code> does everything <code>stopPropagation</code> does AND stops any remaining listeners on the current element itself.</p>
<p><strong>Interview insight:</strong> A precise way to phrase it: "<code>preventDefault</code> is about the browser's action, <code>stopPropagation</code> is about which elements see the event next, and <code>stopImmediatePropagation</code> additionally cuts off siblings on the very element you're on — they solve three genuinely different problems and are frequently confused for each other."</p>`, difficulty: 'hard', tags: ['event-delegation', 'event-propagation', 'dom'] },

      { id: 'js-68', q: 'How do you create and dispatch custom events in the browser? What is CustomEvent used for?', a: `<p><code>CustomEvent</code> lets you create your own application-specific events that behave like native DOM events — they propagate (bubble/capture) the same way, can be listened for with <code>addEventListener</code>, and can carry arbitrary payload data via the <code>detail</code> property.</p>
<pre><code>const event = new CustomEvent('cart:item-added', {
  detail: { productId: 42, quantity: 2 },
  bubbles: true,     // let it bubble up like a native event (default: false)
  cancelable: true,   // allow listeners to call preventDefault() on it (default: false)
});

document.getElementById('cart').addEventListener('cart:item-added', (e) =&gt; {
  console.log('Added product', e.detail.productId, 'x', e.detail.quantity);
});

document.getElementById('add-btn').addEventListener('click', () =&gt; {
  document.getElementById('cart').dispatchEvent(event);
});
</code></pre>
<p><code>dispatchEvent</code> fires the event <strong>synchronously</strong> — the browser walks the same capture → target → bubble path as a native event, calling every matching listener in order, before <code>dispatchEvent</code> itself returns. Its return value is <code>false</code> if any listener called <code>preventDefault()</code> on a cancelable event, <code>true</code> otherwise.</p>
<h4>Common use cases</h4>
<ul>
<li><strong>Decoupled component communication</strong> — a deeply nested component dispatches a bubbling custom event instead of requiring a prop-drilled callback all the way up; any ancestor can listen without the emitter knowing who's listening.</li>
<li><strong>Framework/library public APIs</strong> — many web-component and vanilla-JS libraries expose their behavior purely through custom events (e.g. a <code>&lt;video-player&gt;</code> element firing <code>player:ended</code>) so consumers don't need a framework-specific event system.</li>
<li><strong>Cross-cutting concerns</strong> — analytics, logging, or state-sync code can listen for semantic events (<code>cart:item-added</code>) without being coupled to the specific code path that triggered them.</li>
</ul>
<p>For most cases <code>CustomEvent</code> is sufficient, but the lower-level <code>new Event(type, options)</code> exists too (no <code>detail</code> payload) — use <code>CustomEvent</code> whenever you need to pass structured data along with the event.</p>
<p><strong>Interview insight:</strong> Mention that <code>dispatchEvent</code> is synchronous and re-entrant — if a listener throws, other listeners still run (each is wrapped so one failing listener can't break the dispatch for the rest), and any error is reported asynchronously (e.g. surfaces via <code>window.onerror</code>) rather than propagating back through <code>dispatchEvent</code>'s call site — a mildly surprising point worth naming.</p>`, difficulty: 'easy', tags: ['custom-events', 'dom', 'events'] }
    ]}
  ]
});
