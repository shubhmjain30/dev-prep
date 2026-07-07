window.QB = window.QB || [];
window.QB.push({
  id: 'typescript', title: 'TypeScript', icon: '🔷', order: 4,
  sections: [
    { title: 'Type System Fundamentals', questions: [
      { id: 'ts-1', q: 'What is structural typing, and how does it differ from nominal typing? Give an example of a bug this design causes and how to guard against it.', a: `<p>TypeScript uses a <strong>structural</strong> (duck-typed) type system: two types are compatible if their <em>shapes</em> match, regardless of how they were named or declared. This contrasts with <strong>nominal</strong> typing (Java, C#, Rust, Swift) where compatibility depends on explicit declaration — a class must explicitly <code>implements</code>/<code>extends</code> another to be assignable, even if the shapes are identical.</p>
<pre><code>interface USD { amount: number }
interface EUR { amount: number }

function pay(invoice: USD) { /* ... */ }

const bill: EUR = { amount: 50 };
pay(bill); // compiles fine! EUR has the same shape as USD
</code></pre>
<p>This is a real class of bug: semantically distinct values (currencies, user IDs vs. product IDs, meters vs. feet) that happen to share a shape are silently interchangeable. Structural typing is what makes TS flexible and good at describing plain JS objects, but it gives up the safety nominal systems provide "for free."</p>
<p><strong>Guard against it with branded (nominal-ish) types</strong> — attach a unique, uninhabited tag property that only a constructor function can produce:</p>
<pre><code>type USD = number &amp; { readonly __brand: 'USD' };
type EUR = number &amp; { readonly __brand: 'EUR' };

function usd(n: number): USD { return n as USD; }
function pay(amount: USD) { /* ... */ }

pay(usd(50));   // OK
pay(50);        // error: number is not assignable to USD
pay(10 as EUR); // error: brand mismatch
</code></pre>
<p>This pattern (sometimes called "phantom types" or "opaque types") is widely used for IDs, currency amounts, and validated strings (e.g. an <code>Email</code> type that can only be constructed after passing validation).</p>`, difficulty: 'easy', tags: ['type-system', 'structural-typing'] },
      { id: 'ts-2', q: "How does TypeScript's type inference work? Explain contextual typing, best common type, and control-flow based inference.", a: `<p>TS rarely needs annotations because it infers types from context in several distinct ways:</p>
<ul>
<li><strong>Initializer inference:</strong> <code>let x = 5</code> infers <code>number</code>; <code>const users = []</code> infers <code>any[]</code> until elements are pushed (TS widens as you assign, in "evolving <code>any</code>" mode) or you annotate explicitly.</li>
<li><strong>Return-type inference:</strong> a function's return type is inferred as the union of all its <code>return</code> statements' types, unless annotated — useful, but for public APIs an explicit return type is safer (it pins the contract and gives clearer errors when the implementation changes).</li>
<li><strong>Contextual typing:</strong> when an expression's type is expected from its surrounding context, TS applies it downward instead of inferring bottom-up. Example: <code>window.onmousedown = (e) =&gt; console.log(e.button)</code> — <code>e</code> is inferred as <code>MouseEvent</code> because the property's declared type requires a handler of that shape. Same mechanism powers inferred callback parameter types in <code>array.map((x) =&gt; ...)</code>.</li>
<li><strong>Best common type:</strong> for an array literal like <code>[1, 2, null]</code>, TS finds a supertype compatible with every element — here <code>(number | null)[]</code>. If no single best type exists among candidates, it falls back to a union.</li>
<li><strong>Control-flow (narrowing) inference:</strong> the type of a variable is refined at each point in the code based on checks performed along the way (<code>typeof</code>, <code>Array.isArray</code>, truthiness, assignments) — this is why <code>let x: string | number</code> becomes just <code>string</code> inside an <code>if (typeof x === 'string')</code> block.</li>
</ul>
<p>Generic type argument inference also falls out of this system: calling <code>identity(5)</code> against <code>function identity&lt;T&gt;(x: T): T</code> infers <code>T = number</code> from the argument without you writing <code>identity&lt;number&gt;(5)</code>.</p>`, difficulty: 'easy', tags: ['type-inference', 'fundamentals'] },
      { id: 'ts-3', q: 'Explain the differences between any, unknown, never, and void.', a: `<table><tr><th>Type</th><th>Meaning</th><th>Key behavior</th></tr>
<tr><td><code>any</code></td><td>Opt out of type checking</td><td>Assignable to and from anything; property access, calls, and indexing are all allowed unchecked. It is contagious — anything derived from an <code>any</code> becomes <code>any</code> too.</td></tr>
<tr><td><code>unknown</code></td><td>Type-safe top type</td><td>Anything is assignable <em>to</em> <code>unknown</code>, but <code>unknown</code> is assignable to nothing (except <code>any</code>/<code>unknown</code>) until you narrow it. No property access or calls allowed unnarrowed.</td></tr>
<tr><td><code>never</code></td><td>Bottom type — values that can't occur</td><td>No value is assignable to <code>never</code> except <code>never</code> itself. Produced by functions that always throw/loop forever, and by exhaustively-narrowed unions with no remaining members.</td></tr>
<tr><td><code>void</code></td><td>"No meaningful return value"</td><td>Used as a function return type; distinct from <code>undefined</code> — a function typed to return <code>void</code> can still be implemented to return something (that value is just ignored by the caller), which is what makes array callback signatures like <code>forEach((x) =&gt; void</code>) flexible.</td></tr>
</table>
<pre><code>let a: any = 5;
a.toUpperCase(); // no error, blows up at runtime

let u: unknown = 5;
u.toUpperCase(); // compile error: 'u' is of type 'unknown'
if (typeof u === 'string') u.toUpperCase(); // OK, narrowed

function fail(msg: string): never {
  throw new Error(msg);
}

function log(): void {
  return; // OK — returning a value is disallowed to callers, not to implementers in special void-returning cases
}
</code></pre>
<p><strong>Rule of thumb:</strong> use <code>unknown</code> instead of <code>any</code> for values whose shape you don't yet know (API responses, <code>catch</code> variables) — it forces the caller to narrow before use, which is the entire point of a type checker.</p>`, difficulty: 'medium', tags: ['any', 'unknown', 'never', 'void'] },
      { id: 'ts-4', q: 'What is type widening and narrowing? How does declaring a variable with let vs const affect the inferred type?', a: `<p><strong>Widening</strong> is TS generalizing a literal value's type to its broader base type when there's no annotation to pin it down, because a mutable binding might be reassigned. <strong>Narrowing</strong> is the opposite: refining a broader type to a more specific one within a code path based on evidence (checks, assignments, control flow).</p>
<pre><code>let a = 'hello';      // widened to type string
const b = 'hello';    // kept as literal type 'hello'

let obj = { kind: 'circle' }; // obj.kind widened to string, not 'circle'
</code></pre>
<p>Why: <code>let a</code> could later be assigned any other string, so pinning it to the literal <code>'hello'</code> would make <code>a = 'world'</code> a type error even though it's clearly legal JS — TS widens to keep normal mutation ergonomic. <code>const b</code> can never be reassigned, so TS safely keeps the precise literal type.</p>
<p>This matters most for object literals passed where a literal-typed field is expected, e.g. a discriminated union tag:</p>
<pre><code>function move(cmd: { kind: 'up' | 'down' }) {}
let cmd = { kind: 'up' };
move(cmd); // error: kind widened to string, not assignable to 'up' | 'down'
move({ kind: 'up' }); // OK — object literal is checked directly, no widening in this position
</code></pre>
<p>Narrowing happens automatically via control flow analysis (covered in depth in the next section) and can be forced early via <code>as const</code>, which recursively marks literals and array/object members as readonly and non-widened (e.g. <code>let cmd = { kind: 'up' } as const</code> fixes the bug above). Understanding widening explains many "works when inlined, breaks when extracted to a variable" bug reports.</p>`, difficulty: 'medium', tags: ['widening', 'narrowing', 'inference'] },
      { id: 'ts-5', q: 'What are literal types and const assertions? How do they work together?', a: `<p><strong>Literal types</strong> narrow a primitive type down to one exact value — <code>'GET'</code> is a subtype of <code>string</code>, <code>200</code> is a subtype of <code>number</code>, <code>true</code> is a subtype of <code>boolean</code>. They're the foundation of string-literal unions (<code>type Method = 'GET' | 'POST' | 'DELETE'</code>) and discriminated unions.</p>
<p>The problem: as shown above, object/array literals and <code>let</code> bindings widen their literal members to the base type, so you lose precision exactly where you often want it most (config objects, action creators, tuples).</p>
<p><strong>const assertions</strong> (<code>as const</code>, TS 3.4+) tell the compiler "infer the narrowest possible type instead of widening":</p>
<pre><code>let point = { x: 1, y: 2 } as const;
// type: { readonly x: 1; readonly y: 2 }  (not { x: number; y: number })

let dirs = ['up', 'down'] as const;
// type: readonly ['up', 'down']  (a readonly tuple, not string[])

const config = { retries: 3, mode: 'fast' } as const;
type Mode = typeof config.mode; // 'fast', not string
</code></pre>
<p>Effects of <code>as const</code>: object properties become <code>readonly</code>, array literals become readonly tuples instead of arrays, and primitive members keep their literal type instead of widening. This is the idiomatic way to derive a union type from a runtime array of values without duplicating it:</p>
<pre><code>const COLORS = ['red', 'green', 'blue'] as const;
type Color = typeof COLORS[number]; // 'red' | 'green' | 'blue'
</code></pre>
<p>This "define once, derive the type" pattern (single source of truth) is one of the most common real-world uses of const assertions.</p>`, difficulty: 'medium', tags: ['literal-types', 'const-assertions'] },
      { id: 'ts-6', q: 'What problem does the satisfies operator solve? Compare it to a type annotation and a type assertion.', a: `<p>Before TS 4.9, you had two unsatisfying options when you wanted to both validate an object's shape <em>and</em> keep its precise inferred (often literal) types:</p>
<pre><code>type Palette = Record&lt;string, string | [number, number, number]&gt;;

// Option 1: annotation — validates shape, but widens the type
const palette1: Palette = { red: [255, 0, 0], black: '#000' };
palette1.red[0].toFixed(); // error: red is 'string | [number,number,number]', .0 might not exist

// Option 2: no annotation — keeps precise types, but no validation
const palette2 = { red: [255, 0, 0], black: '#000' };
// a typo like 'bleu' instead of 'black' would go unnoticed against Palette's shape
</code></pre>
<p><strong>satisfies</strong> checks the expression against a type <em>without changing the expression's inferred type</em>:</p>
<pre><code>const palette = {
  red: [255, 0, 0],
  black: '#000',
} satisfies Palette;

palette.red[0].toFixed(); // OK — red is still known as [number, number, number]
palette.blak;             // error: property doesn't exist (typo caught)
</code></pre>
<table><tr><th>Construct</th><th>Checks shape?</th><th>Preserves inferred/literal type?</th></tr>
<tr><td><code>const x: T = expr</code></td><td>Yes</td><td>No — widened to <code>T</code></td></tr>
<tr><td><code>expr as T</code></td><td>No (assertion bypasses checking, only errors on clearly incompatible types)</td><td>No — <code>x</code> is now typed as <code>T</code></td></tr>
<tr><td><code>expr satisfies T</code></td><td>Yes</td><td>Yes — <code>x</code> keeps its original inferred type</td></tr>
</table>
<p><code>satisfies</code> is now the standard tool for config objects, route/handler maps, and Redux-style action maps where you want compile-time validation without losing the narrow, literal types that downstream code (autocompletion, discriminated unions) depends on.</p>`, difficulty: 'medium', tags: ['satisfies', 'type-inference'] },
      { id: 'ts-7', q: 'Compare numeric enums, string enums, and const enums. Why do many style guides prefer string literal unions instead?', a: `<p><strong>Numeric enums</strong> (<code>enum Status { Active, Inactive }</code>) compile to a real JS object with a <em>reverse mapping</em> (<code>Status[0] === 'Active'</code> and <code>Status.Active === 0</code> both work), which doubles the emitted code and allows any number to be assigned where the enum type is expected (<code>const s: Status = 99</code> is legal!) — a real safety hole.</p>
<p><strong>String enums</strong> (<code>enum Status { Active = 'ACTIVE', Inactive = 'INACTIVE' }</code>) have no reverse mapping and are more predictable at runtime/in logs, but still emit a runtime object and are nominally typed against each other (two string enums with identical string values are not interchangeable, unlike plain string literal types).</p>
<pre><code>const enum Dir { Up, Down } // 'const enum'
let d = Dir.Up; // inlined at compile time to: let d = 0; — zero runtime object
</code></pre>
<p><strong>const enums</strong> are inlined at every usage site and erased entirely, giving zero runtime cost — but this breaks under <code>isolatedModules</code> (required by Babel, esbuild, swc, and Vite's default transpiler) because inlining requires whole-program type information that single-file transpilers don't have. This is a common real-world build error: "const enums are not permitted with isolatedModules".</p>
<p><strong>Why teams prefer union of string literals instead:</strong></p>
<pre><code>type Status = 'active' | 'inactive';
function setStatus(s: Status) {}
</code></pre>
<p>This compiles to <em>nothing</em> at runtime (fully erased, no object at all), is structurally compatible with plain strings from JSON/APIs without casting, works everywhere including <code>isolatedModules</code> and <code>satisfies</code>, and gets full exhaustiveness checking via <code>never</code> in switches — with none of the enum pitfalls. Enums remain useful when you need a namespace-like grouping of related runtime values or true opaque numeric constants, but for anything resembling a fixed set of string states, literal unions are the modern idiomatic choice.</p>`, difficulty: 'medium', tags: ['enums', 'const-enum', 'literal-types'] },
      { id: 'ts-8', q: 'Give a full comparison of interface vs type alias, and explain declaration merging with a real-world example.', a: `<table><tr><th>Capability</th><th><code>interface</code></th><th><code>type</code></th></tr>
<tr><td>Object shapes</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Unions, tuples, primitives, mapped/conditional types</td><td>No</td><td>Yes</td></tr>
<tr><td>Extending another shape</td><td><code>extends</code> (multiple)</td><td><code>&amp;</code> intersection</td></tr>
<tr><td>Declaration merging (reopen and add members)</td><td>Yes</td><td>No — duplicate identifier error</td></tr>
<tr><td>Implemented by a class</td><td>Yes</td><td>Yes (if it describes an object shape)</td></tr>
<tr><td>Compiler performance on large unions</td><td>Generally caches better for object identity checks</td><td>Large unions/conditional types can be slower to check</td></tr>
</table>
<p><strong>Declaration merging</strong> is unique to <code>interface</code>: multiple declarations with the same name in the same scope are merged into one interface with all members combined, rather than causing a redeclaration error. TS itself relies on this everywhere — it's how you extend types from libraries you don't own.</p>
<pre><code>// express-augmentation.d.ts
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: string };
    }
  }
}
export {}; // marks file as a module so 'declare global' works

// now, anywhere in the app:
app.use((req, res, next) =&gt; {
  console.log(req.user?.id); // typed, no cast needed
  next();
});
</code></pre>
<p>Merging also applies to a namespace with a class/function/enum of the same name (adding static members), and to two plain interfaces declared in different files of the same module — TS unions their member lists (it's an error if a property is redeclared with an incompatible type).</p>
<p><strong>Practical guidance:</strong> default to <code>interface</code> for public object/class shapes (better error messages, extendable by consumers, merges cleanly with ambient module augmentation) and reach for <code>type</code> when you need unions, tuples, mapped types, or utility-type composition. Mixing both freely in the same codebase is normal — pick per use case, not per file.</p>`, difficulty: 'hard', tags: ['interface', 'type-alias', 'declaration-merging'] },
    ]},
    { title: 'Narrowing & Type Guards', questions: [
      { id: 'ts-9', q: 'Explain narrowing with typeof, instanceof, and the in operator.', a: `<p>Narrowing is TS's control-flow analysis refining a variable's static type based on runtime checks it can statically recognize. Three built-in JS operators are understood natively:</p>
<pre><code>function format(x: string | number) {
  if (typeof x === 'string') return x.toUpperCase(); // x: string here
  return x.toFixed(2);                                // x: number here
}

class Dog { bark() {} }
class Cat { meow() {} }
function speak(pet: Dog | Cat) {
  if (pet instanceof Dog) pet.bark(); // pet: Dog
  else pet.meow();                    // pet: Cat
}

type Fish = { swim: () =&gt; void };
type Bird = { fly: () =&gt; void };
function move(animal: Fish | Bird) {
  if ('swim' in animal) animal.swim(); // animal: Fish
  else animal.fly();                    // animal: Bird
}
</code></pre>
<p><strong>typeof</strong> narrows primitives (<code>'string' | 'number' | 'boolean' | 'symbol' | 'bigint' | 'undefined' | 'function' | 'object'</code>) — note <code>typeof null === 'object'</code>, a JS quirk TS doesn't hide. <strong>instanceof</strong> narrows based on the prototype chain, so it only works for actual classes/constructor functions, not plain object-shape interfaces. <strong>in</strong> checks for a property's presence at runtime and is the go-to guard for plain-object unions (no shared discriminant) or optional-property disambiguation.</p>
<p>All three compose with <code>&amp;&amp;</code>, <code>||</code>, ternaries, early returns, and even array methods like <code>.filter(Boolean)</code> — TS's control-flow graph tracks narrowing through all standard branching constructs, not just <code>if</code> statements.</p>`, difficulty: 'easy', tags: ['narrowing', 'typeof', 'instanceof'] },
      { id: 'ts-10', q: 'What are discriminated unions and why are they the preferred pattern for modeling variant data in TypeScript?', a: `<p>A discriminated union (a.k.a. tagged union or sum type) is a union of object types that all share a common property — the <strong>discriminant</strong> — typed as a distinct literal in each member. Switching or branching on that property lets TS narrow the entire object to the exact matching member, not just one field.</p>
<pre><code>type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; side: number }
  | { kind: 'rectangle'; width: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle':    return Math.PI * shape.radius ** 2;   // shape: circle variant
    case 'square':    return shape.side ** 2;                // shape: square variant
    case 'rectangle': return shape.width * shape.height;      // shape: rectangle variant
  }
}
</code></pre>
<p>This is preferred over a single interface with optional fields (<code>{ kind: string; radius?: number; side?: number; ... }</code>) because that shape allows invalid states — e.g. a "circle" with a <code>side</code> set, or neither <code>radius</code> nor <code>side</code> present — that compile fine but are logically wrong. Discriminated unions make illegal states unrepresentable: each variant only has the fields relevant to it, and TS enforces that you handle each variant explicitly rather than defensively checking for <code>undefined</code> everywhere.</p>
<p>Discriminated unions are the backbone of modeling API responses (<code>{status:'success', data} | {status:'error', message}</code>), reducer actions, async state machines (<code>idle | loading | success | error</code>), and AST nodes. Combined with exhaustiveness checking (covered later in this section), adding a new variant becomes a compile error everywhere it isn't handled — turning a runtime bug class into a build-time one.</p>`, difficulty: 'medium', tags: ['discriminated-unions', 'narrowing'] },
      { id: 'ts-11', q: 'What are user-defined type guards? When do you need one instead of relying on typeof/instanceof/in?', a: `<p>A user-defined type guard is a function whose return type is a type predicate — <code>x is T</code> — telling the compiler "if this function returns <code>true</code>, treat the argument as <code>T</code> from this point on." You need one whenever the check that proves a type is more complex than a single built-in operator can express: checking multiple properties, validating array contents, using a lookup table, or wrapping a third-party validation library.</p>
<pre><code>interface Fish { swim: () =&gt; void }
interface Bird { fly: () =&gt; void }

function isFish(pet: Fish | Bird): pet is Fish {
  return (pet as Fish).swim !== undefined;
}

function move(pet: Fish | Bird) {
  if (isFish(pet)) pet.swim(); // narrowed to Fish
  else pet.fly();               // narrowed to Bird
}

// Common real use: validating unknown data from an API
function isUser(x: unknown): x is { id: string; name: string } {
  return (
    typeof x === 'object' &amp;&amp; x !== null &amp;&amp;
    typeof (x as any).id === 'string' &amp;&amp;
    typeof (x as any).name === 'string'
  );
}
</code></pre>
<p>They're also essential for narrowing array element types (<code>arr.filter(isNotNull)</code> where <code>isNotNull</code> is <code>(x: T | null): x is T =&gt; x !== null</code> — without the predicate, <code>.filter()</code> can't narrow the array's element type at all).</p>
<p><strong>Critical caveat:</strong> the compiler does <em>not</em> verify that your predicate's logic actually matches the check — it trusts you completely. A type guard that returns <code>true</code> incorrectly will produce confident-looking but wrong types with no compiler warning, silently reintroducing runtime bugs the type system was supposed to prevent. Keep the runtime check and the asserted type in careful sync, and prefer well-tested guards (or a schema validation library like Zod, which derives guards for you) at trust boundaries like API responses.</p>`, difficulty: 'medium', tags: ['type-guards', 'narrowing'] },
      { id: 'ts-12', q: 'What are assertion functions? How do they differ from type guards, and when would you use asserts x is T vs a boolean type predicate?', a: `<p>Assertion functions (TS 3.7+) use the <code>asserts</code> keyword in their return position instead of returning a boolean. Rather than being used inside an <code>if</code> to branch, they narrow the type of a variable for the rest of the enclosing scope <em>after being called as a statement</em> — mirroring Node's <code>assert()</code> or a validation helper that throws.</p>
<pre><code>function assert(condition: unknown, msg?: string): asserts condition {
  if (!condition) throw new Error(msg ?? 'Assertion failed');
}

function assertIsString(val: unknown): asserts val is string {
  if (typeof val !== 'string') throw new TypeError('Expected string');
}

function process(input: unknown) {
  assertIsString(input);
  input.toUpperCase(); // input is narrowed to string for the rest of this scope
}
</code></pre>
<p>There are two forms: <code>asserts condition</code> (a generic truthiness assertion, doesn't narrow a specific variable's type but tells TS control flow that if the function returns, the condition held) and <code>asserts value is T</code> (narrows a specific parameter to <code>T</code>, just like a type predicate, but via throwing rather than branching).</p>
<p><strong>When to use which:</strong> use a boolean type predicate (<code>is T</code>) when you want to branch on the result (<code>if</code>/<code>else</code>, filtering); use an assertion function for guard-clause / fail-fast validation at the top of a function, where the "else" case is simply "throw and stop" rather than a code path you need typed. Assertion functions read very naturally for precondition checks in Express handlers, form validation, and invariant checks in reducers.</p>
<p><strong>Gotcha:</strong> the compiler cannot infer an <code>asserts</code> signature for you — it must always be explicitly annotated, and arrow functions assigned to variables need the same explicit annotation since TS can't retroactively treat an inferred boolean return as an assertion.</p>`, difficulty: 'medium', tags: ['assertion-functions', 'narrowing'] },
      { id: 'ts-13', q: 'How does exhaustiveness checking with never work, and why is it valuable when a codebase evolves over time?', a: `<p>Exhaustiveness checking uses the fact that <code>never</code> accepts no values to make the compiler flag any unhandled member of a union at the point every other member should already be eliminated. The pattern: after handling every known case, assign the (supposedly fully-narrowed) remaining value to a variable typed <code>never</code> — usually in a switch's <code>default</code> branch.</p>
<pre><code>type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle': return Math.PI * shape.radius ** 2;
    case 'square': return shape.side ** 2;
    default:
      const _exhaustive: never = shape; // errors only if a case was missed
      throw new Error(\`Unhandled shape: \${JSON.stringify(shape)}\`);
  }
}
</code></pre>
<p>If every <code>case</code> was handled, <code>shape</code>'s type at the <code>default</code> branch has been narrowed down to nothing — exactly <code>never</code> — so the assignment compiles. Now suppose a teammate adds a new variant, <code>{ kind: 'triangle'; base: number; height: number }</code>, to the <code>Shape</code> union six months later and forgets to update this function: at the <code>default</code> branch, <code>shape</code> is now narrowed to the <em>triangle</em> variant (not <code>never</code>, since it wasn't eliminated by a case), and assigning it to a <code>never</code>-typed variable is a compile error — pointing directly at every switch statement in the codebase that needs updating, at build time instead of via a bug report.</p>
<p>This scales the value of discriminated unions enormously in large codebases: instead of relying on developers to grep for every usage of a type when adding a variant, the compiler enumerates them for you. It's standard practice in reducers, AST visitors, and API response handlers.</p>
<p><strong>Interview insight:</strong> mentioning exhaustiveness checking unprompted is a strong signal — it shows you think about long-term maintenance and refactor-safety, not just making today's code compile. Bring it up when discussing how you'd design a large discriminated-union-heavy module (reducers, parsers, state machines).</p>`, difficulty: 'hard', tags: ['exhaustiveness', 'never', 'discriminated-unions'] },
    ]},
    { title: 'Generics in Depth', questions: [
      { id: 'ts-14', q: 'Explain generics with examples of a generic function, interface, and class. Why are generics preferable to using any?', a: `<p>Generics let a function, interface, or class be parametrized over a type, so the same code works across many types while preserving the specific type information at each call site — <code>any</code> would compile-check "works," but it throws away that information entirely, so callers get no autocompletion and no protection against passing/returning the wrong shape.</p>
<pre><code>// Generic function
function identity&lt;T&gt;(value: T): T {
  return value;
}
const n = identity(5);       // T inferred as number, n: number
const s = identity('hi');    // T inferred as string, s: string

// Generic interface
interface Box&lt;T&gt; {
  value: T;
  map&lt;U&gt;(fn: (value: T) =&gt; U): Box&lt;U&gt;;
}

// Generic class
class Stack&lt;T&gt; {
  private items: T[] = [];
  push(item: T): void { this.items.push(item); }
  pop(): T | undefined { return this.items.pop(); }
}
const numbers = new Stack&lt;number&gt;();
numbers.push(1);
numbers.push('x'); // error: string is not assignable to number
</code></pre>
<p>Compare to an <code>any</code>-based stack: <code>push</code> would accept anything and <code>pop</code> would return <code>any</code>, meaning every consumer has to re-check the type themselves and typos or wrong-type pushes are caught only at runtime, if at all. Generics push that verification to compile time while keeping the implementation fully reusable — one <code>Stack</code> class serves <code>Stack&lt;number&gt;</code>, <code>Stack&lt;User&gt;</code>, <code>Stack&lt;Stack&lt;string&gt;&gt;</code>, all type-checked independently, with zero runtime cost since type parameters are fully erased.</p>`, difficulty: 'easy', tags: ['generics', 'fundamentals'] },
      { id: 'ts-15', q: 'How do generic constraints (extends) and default type parameters work? Show a practical example combining both.', a: `<p>By default, a generic type parameter <code>T</code> could be anything, so the compiler only allows operations valid for every possible type (essentially none beyond identity and assignment). A <strong>constraint</strong> (<code>T extends SomeType</code>) narrows what <code>T</code> is allowed to be, unlocking operations that are guaranteed valid for anything matching that bound. A <strong>default</strong> (<code>T = SomeType</code>) lets callers omit the type argument entirely, falling back to a sensible type — exactly like default function parameters, but for type parameters.</p>
<pre><code>function getProp&lt;T extends object, K extends keyof T&gt;(obj: T, key: K): T[K] {
  return obj[key];
}
const user = { id: 1, name: 'Ada' };
getProp(user, 'name');   // OK, inferred return type: string
getProp(user, 'email');  // error: 'email' is not assignable to 'id' | 'name'

interface ApiResponse&lt;T = unknown&gt; {
  status: number;
  data: T;
}
const raw: ApiResponse = { status: 200, data: 'anything' };      // T defaults to unknown
const typed: ApiResponse&lt;{ id: number }&gt; = { status: 200, data: { id: 1 } };
</code></pre>
<p><code>K extends keyof T</code> is one of the most common constraint idioms — it ties a second type parameter to the property names of the first, so <code>getProp</code> is both fully type-safe (no such key errors) and precisely typed (the return type is exactly <code>T[K]</code>, not a generic union of all property types). Defaults are especially useful for generic classes/interfaces used across a codebase (React's <code>useState&lt;T = undefined&gt;</code>-style ergonomics, or a <code>Repository&lt;TEntity, TId = string&gt;</code> pattern) where most call sites use the common case and only a few need to override it.</p>`, difficulty: 'medium', tags: ['generics', 'constraints'] },
      { id: 'ts-16', q: 'What do keyof and indexed access types do? How are they used together in generic code?', a: `<p><strong><code>keyof T</code></strong> produces a union of the literal string (and number/symbol) types of <code>T</code>'s property keys. <strong>Indexed access</strong> (<code>T[K]</code>) looks up the type of a property (or union of properties) by key, the type-level equivalent of <code>obj[key]</code>.</p>
<pre><code>interface User {
  id: number;
  name: string;
  email: string;
}

type UserKeys = keyof User;        // 'id' | 'name' | 'email'
type NameType = User['name'];      // string
type IdOrName = User['id' | 'name']; // number | string
type AllValues = User[keyof User]; // number | string (union of every property's type)
</code></pre>
<p>Together they power fully type-safe generic property access, as seen in <code>getProp&lt;T, K extends keyof T&gt;(obj: T, key: K): T[K]</code> — <code>keyof T</code> constrains which keys are legal, and <code>T[K]</code> computes the precise return type per key, so <code>getProp(user, 'id')</code> is known to return <code>number</code> without any casting.</p>
<p>Other everyday uses: <code>Record&lt;keyof T, boolean&gt;</code> to build a "which fields changed" flags object matching an entity's shape; <code>Pick&lt;T, K extends keyof T&gt;</code> internally relies on exactly this mechanism; and <code>typeof obj</code> combined with <code>keyof typeof obj</code> to derive a union type from a runtime object's own keys (common for deriving an enum-like union from a constants object) without hand-duplicating the key list.</p>`, difficulty: 'medium', tags: ['keyof', 'indexed-access-types'] },
      { id: 'ts-17', q: 'What are conditional types? Explain distributivity over unions and how to opt out of it.', a: `<p>A conditional type picks between two types based on a type-level check: <code>T extends U ? X : Y</code> — "if T is assignable to U, resolve to X, otherwise Y." This is TS's mechanism for type-level branching, used throughout the built-in utility types (<code>Exclude</code>, <code>Extract</code>, <code>NonNullable</code> are all one-liners built on it).</p>
<p><strong>Distributivity:</strong> when the checked type is a "naked" type parameter (referenced directly, not wrapped in something like <code>[T]</code> or <code>{ x: T }</code>) and you pass it a <em>union</em>, TS automatically distributes the conditional over each union member separately and unions the results back together:</p>
<pre><code>type ToArray&lt;T&gt; = T extends any ? T[] : never;

type Result = ToArray&lt;string | number&gt;;
// distributes as: ToArray&lt;string&gt; | ToArray&lt;number&gt;
// = string[] | number[]      (NOT (string | number)[] !)
</code></pre>
<p>This is usually what you want (it's how <code>Exclude&lt;T, U&gt; = T extends U ? never : T</code> filters a union member-by-member), but sometimes you specifically want to treat the union as one whole and produce a single combined result. <strong>Prevent distribution</strong> by wrapping both sides in a tuple, which turns the type parameter from "naked" into a nested position:</p>
<pre><code>type ToArrayNonDist&lt;T&gt; = [T] extends [any] ? T[] : never;

type Result2 = ToArrayNonDist&lt;string | number&gt;;
// = (string | number)[]   — checked and resolved as one union, not distributed
</code></pre>
<p><strong>Interview insight:</strong> this distinction explains a very common "why doesn't my conditional type do what I expect on a union" bug. When you see unexpected per-member behavior (or the opposite — unexpected collapsing), ask "is the checked type a naked type parameter, and is the input a union?" — that's almost always the root cause, and wrapping in <code>[T]</code> is the standard fix either direction depending on which behavior you want.</p>`, difficulty: 'hard', tags: ['conditional-types', 'distributivity'] },
      { id: 'ts-18', q: 'What does the infer keyword do inside conditional types? Show how ReturnType and an array-element-extraction type are implemented with it.', a: `<p><code>infer</code> can only appear inside the <code>extends</code> clause of a conditional type. It introduces a new type variable that TS solves for by pattern-matching the structure being checked against — effectively "destructuring" a type instead of a value.</p>
<pre><code>type MyReturnType&lt;T&gt; = T extends (...args: any[]) =&gt; infer R ? R : never;

function greet(): string { return 'hi'; }
type G = MyReturnType&lt;typeof greet&gt;; // string

type ElementType&lt;T&gt; = T extends (infer U)[] ? U : never;
type E = ElementType&lt;string[]&gt;; // string

type UnwrapPromise&lt;T&gt; = T extends Promise&lt;infer V&gt; ? V : T;
type U1 = UnwrapPromise&lt;Promise&lt;number&gt;&gt;; // number
type U2 = UnwrapPromise&lt;number&gt;;           // number (falls through untouched)
</code></pre>
<p>Read <code>T extends (...args: any[]) =&gt; infer R ? R : never</code> as: "check whether <code>T</code> matches the shape of a function; if it does, bind whatever appears in the return-type position to <code>R</code> and resolve to <code>R</code>; otherwise resolve to <code>never</code>." The same mechanism extracts array element types, tuple heads/tails (<code>[infer Head, ...infer Rest]</code>), Promise payloads, and — combined with template literal types — substrings matching a pattern (<code>\`/users/\${infer id}\`</code>-style route parameter extraction).</p>
<p>Multiple <code>infer</code> sites can appear in one conditional type, and when the same type variable is inferred from multiple positions in a union context, TS combines the candidates (contravariant positions like function parameters infer an intersection instead of a union — the basis of the next question on variance). Mastering <code>infer</code> is what turns "read the utility types" into "write your own type-level parsers."</p>`, difficulty: 'hard', tags: ['infer', 'conditional-types'] },
      { id: 'ts-19', q: "What is variance in TypeScript's type system? Explain the historical bivariance hole in method parameters and the in/out variance annotations added in TS 4.7.", a: `<p><strong>Variance</strong> describes how subtyping between compound types (arrays, functions, generics) relates to subtyping between their component types. A type constructor <code>F</code> is <strong>covariant</strong> in <code>T</code> if <code>Sub extends Super</code> implies <code>F&lt;Sub&gt; extends F&lt;Super&gt;</code> (e.g. arrays: <code>Dog[]</code> is assignable to <code>Animal[]</code>); <strong>contravariant</strong> if the relationship flips (function parameter positions); <strong>invariant</strong> if neither direction holds safely.</p>
<p>Function <em>parameters</em> are contravariant in a sound type system — a function accepting the more general type is safely usable wherever a function accepting the more specific type is expected, not the reverse. TS mostly enforces this for standalone function types, but historically had a well-known unsoundness: <strong>method</strong> syntax (<code>{ method(x: T): void }</code>) was checked <em>bivariantly</em> (allowed in either direction) for backward compatibility with common JS callback patterns, e.g. allowing an <code>Array&lt;Dog&gt;.forEach</code> callback typed for <code>Animal</code> to be passed where one typed for <code>Dog</code> was expected, and vice versa — technically unsound, but pragmatic for real-world code before strict function types existed.</p>
<pre><code>interface Animal { name: string }
interface Dog extends Animal { bark(): void }

interface Processor&lt;T&gt; {
  process(item: T): void; // method shorthand — bivariant historically
}
let dogProcessor: Processor&lt;Dog&gt; = { process(d) { d.bark(); } };
let animalProcessor: Processor&lt;Animal&gt; = dogProcessor; // unsound but allowed pre-4.7 checks for method syntax
</code></pre>
<p>TS 4.7 added explicit <code>in</code>/<code>out</code> variance annotations on generic type parameters (<code>interface Box&lt;out T&gt;</code> for covariant-only, <code>in T</code> for contravariant-only, <code>in out T</code> for invariant) so library authors can declare intended variance directly instead of relying on the compiler's structural inference, which speeds up type-checking for complex generic libraries and produces clearer variance-related error messages. This is mostly relevant when authoring generic library types (e.g. a covariant <code>ReadonlyBox&lt;out T&gt;</code> vs. an invariant mutable <code>Box&lt;in out T&gt;</code>); most app code never needs to write these annotations explicitly but benefits from libraries that do.</p>`, difficulty: 'hard', tags: ['variance', 'generics', 'advanced'] },
    ]},
    { title: 'Mapped & Template Literal Types', questions: [
      { id: 'ts-20', q: 'How do mapped types work, and what does key remapping with as add?', a: `<p>A mapped type generates an object type by iterating over a union of keys (usually from <code>keyof</code>) and producing a property for each: <code>{ [K in Keys]: SomeTypeUsing&lt;K&gt; }</code>. This is how <code>Partial</code>, <code>Readonly</code>, <code>Pick</code>, and <code>Record</code> are all defined.</p>
<pre><code>type Flags&lt;T&gt; = {
  [K in keyof T]: boolean;
};
interface User { id: number; name: string; }
type UserFlags = Flags&lt;User&gt;; // { id: boolean; name: boolean }
</code></pre>
<p><strong>Key remapping via <code>as</code></strong> (TS 4.1+) lets you transform or filter the keys themselves during the mapping, not just the value types:</p>
<pre><code>type Getters&lt;T&gt; = {
  [K in keyof T as \`get\${Capitalize&lt;string &amp; K&gt;}\`]: () =&gt; T[K];
};
interface Person { name: string; age: number; }
type PersonGetters = Getters&lt;Person&gt;;
// { getName: () =&gt; string; getAge: () =&gt; number }

// Filtering keys out entirely by mapping to 'never'
type OmitByValue&lt;T, V&gt; = {
  [K in keyof T as T[K] extends V ? never : K]: T[K];
};
type NonFunctionProps&lt;T&gt; = OmitByValue&lt;T, Function&gt;;
</code></pre>
<p>Mapping a key to <code>never</code> removes it from the resulting type entirely — this filtering trick (combined with a conditional type inside the <code>as</code> clause) is how you build "pick all keys whose value type matches X" utilities that plain <code>Pick</code>/<code>Omit</code> can't express, since those require you to name the keys explicitly rather than select by value type.</p>`, difficulty: 'medium', tags: ['mapped-types', 'key-remapping'] },
      { id: 'ts-21', q: "Explain the +/- modifiers on readonly and optional (?) in mapped types, and implement a Mutable<T> and a Concrete<T> utility.", a: `<p>Inside a mapped type, <code>readonly</code> and <code>?</code> can be prefixed with <code>+</code> (add, the default when just written plainly) or <code>-</code> (strip). This is how the standard library's <code>Required&lt;T&gt;</code> and a custom "make everything mutable" utility are implemented — without <code>-</code>, you could only ever add modifiers, never remove them, which would make it impossible to define <code>Required</code> in terms of <code>Partial</code>'s inverse.</p>
<pre><code>// Built-in Required, roughly:
type MyRequired&lt;T&gt; = {
  [K in keyof T]-?: T[K]; // strips the optional modifier
};

// Mutable: strip readonly
type Mutable&lt;T&gt; = {
  -readonly [K in keyof T]: T[K];
};

interface Config {
  readonly host: string;
  readonly port?: number;
}
type EditableConfig = Mutable&lt;Config&gt;;
// { host: string; port?: number }  — readonly gone, optionality untouched

// Concrete: strip both readonly AND optional — fully mandatory, mutable shape
type Concrete&lt;T&gt; = {
  -readonly [K in keyof T]-?: T[K];
};
type FullConfig = Concrete&lt;Config&gt;;
// { host: string; port: number }
</code></pre>
<p>Writing just <code>readonly</code> or <code>?</code> without a sign is shorthand for <code>+readonly</code>/<code>+?</code> (add it) — you rarely see the explicit <code>+</code> in real code, but the <code>-</code> form is essential and shows up constantly in utility-type implementations and in any "unwrap the safety I don't need for this local mutation" helper.</p>`, difficulty: 'medium', tags: ['mapped-types', 'modifiers'] },
      { id: 'ts-22', q: 'What are template literal types? Show how they combine with unions and the intrinsic string manipulation types.', a: `<p>Template literal types apply the same syntax as JS template literals at the type level, letting you build new string types out of literal and union types. When a union appears inside the interpolation, TS computes the <strong>cross product</strong> of every combination — this is the mechanism, not just a convenience.</p>
<pre><code>type Direction = 'top' | 'right' | 'bottom' | 'left';
type Margin = \`margin-\${Direction}\`;
// 'margin-top' | 'margin-right' | 'margin-bottom' | 'margin-left'

type Event = 'click' | 'hover';
type Phase = 'start' | 'end';
type EventName = \`\${Event}-\${Phase}\`;
// 'click-start' | 'click-end' | 'hover-start' | 'hover-end'   (cross product: 4 combinations)
</code></pre>
<p>TS ships four intrinsic string-manipulation types built on this feature for case transforms: <code>Uppercase&lt;S&gt;</code>, <code>Lowercase&lt;S&gt;</code>, <code>Capitalize&lt;S&gt;</code>, <code>Uncapitalize&lt;S&gt;</code>. A very common real pattern — deriving DOM-style event handler prop names from an event union:</p>
<pre><code>type UIEvent = 'click' | 'focus' | 'blur';
type HandlerName = \`on\${Capitalize&lt;UIEvent&gt;}\`;
// 'onClick' | 'onFocus' | 'onBlur'

type Handlers = {
  [K in UIEvent as \`on\${Capitalize&lt;K&gt;}\`]?: (e: Event) =&gt; void;
};
// { onClick?: ...; onFocus?: ...; onBlur?: ... }
</code></pre>
<p>Combined with <code>infer</code>, template literal types can also go the other direction — <em>parsing</em> a string type, e.g. extracting <code>':id'</code> style route parameters out of a path literal (<code>\`/users/\${infer Id}\`</code>) to generate a typed params object at compile time, which is how libraries like typed routers derive param types from route strings without codegen.</p>`, difficulty: 'medium', tags: ['template-literal-types'] },
      { id: 'ts-23', q: 'How do recursive conditional and mapped types work? Implement DeepReadonly<T>, and explain the "Type instantiation is excessively deep" error.', a: `<p>TS allows a type alias to reference itself inside a conditional or mapped type, as long as the reference occurs in a "deferred" position (inside a conditional's branch, or as a mapped property's value) — this lets you express recursive structures like deeply nested readonly/partial transforms, JSON-safe types, or tree shapes.</p>
<pre><code>type DeepReadonly&lt;T&gt; = T extends (infer U)[]
  ? ReadonlyArray&lt;DeepReadonly&lt;U&gt;&gt;
  : T extends object
  ? { readonly [K in keyof T]: DeepReadonly&lt;T[K]&gt; }
  : T;

interface Tree { value: number; children: Tree[]; }
type ReadonlyTree = DeepReadonly&lt;Tree&gt;;
// { readonly value: number; readonly children: ReadonlyArray&lt;ReadonlyTree&gt; }

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
</code></pre>
<p>The compiler evaluates recursive types lazily and memoizes results, and since TS 4.1 many common recursive patterns (especially tail-recursive ones operating on tuples, like a string-splitting or number-incrementing type) are specifically optimized to avoid stack growth. However, recursion still has a hard depth limit (historically around 45–50 nested instantiations for non-tail-recursive shapes) — exceed it and you get <code>error TS2589: Type instantiation is excessively deep and possibly infinite</code>, even for types that would terminate, just too deep for the checker's budget.</p>
<p><strong>Practical fixes</strong> when you hit that error: restructure the recursion to be tail-recursive (accumulate into an extra type parameter instead of nesting the recursive call inside another type constructor); add an explicit depth-counter type parameter that bails out to a fallback after N iterations; or in truly unbounded cases (arbitrary-depth deep-partial over real-world app data), accept a shallower, hand-limited version rather than a fully general recursive one — most such libraries (e.g. deep-partial utilities in popular type-utility packages) cap recursion depth intentionally for exactly this reason.</p>`, difficulty: 'hard', tags: ['recursive-types', 'mapped-types'] },
      { id: 'ts-24', q: 'Design a type-safe event emitter using mapped and template literal types together, so on/emit are fully checked against a declared event map.', a: `<p>This is a good capstone exercise because it combines generics, mapped types, indexed access, and template literal types into one realistic API. The goal: given an <code>EventMap</code> describing each event's payload, <code>on</code> and <code>emit</code> should refuse unknown event names and mismatched payload types, with no manual overloads per event.</p>
<pre><code>interface EventMap {
  login: { userId: string };
  logout: undefined;
  error: { message: string; code: number };
}

type Listener&lt;T&gt; = (payload: T) =&gt; void;

class TypedEmitter&lt;Events extends Record&lt;string, unknown&gt;&gt; {
  private listeners: { [K in keyof Events]?: Listener&lt;Events[K]&gt;[] } = {};

  on&lt;K extends keyof Events&gt;(event: K, listener: Listener&lt;Events[K]&gt;): void {
    (this.listeners[event] ??= []).push(listener);
  }

  emit&lt;K extends keyof Events&gt;(event: K, payload: Events[K]): void {
    this.listeners[event]?.forEach((fn) =&gt; fn(payload));
  }
}

const emitter = new TypedEmitter&lt;EventMap&gt;();
emitter.on('login', (payload) =&gt; console.log(payload.userId)); // payload: { userId: string }
emitter.emit('login', { userId: '123' });  // OK
emitter.emit('login', { userId: 123 });    // error: number not assignable to string
emitter.emit('unknown', {});                 // error: not a key of EventMap
</code></pre>
<p>Layering in template literal types, you can also derive a namespaced wildcard API — <code>on(\`user:\${string}\`, ...)</code> patterns, or auto-generate a matching set of <code>onLogin</code>/<code>onLogout</code> convenience methods via a mapped type with key remapping (<code>[K in keyof Events as \`on\${Capitalize&lt;string &amp; K&gt;}\`]</code>), exactly as shown earlier for the <code>Getters</code> utility. The key generalizable lesson: whenever a class or function's behavior varies per string key with a corresponding payload type, model it as one generic type parameter constrained to a map interface rather than writing per-key overloads — it scales to any number of events with zero extra code.</p>`, difficulty: 'hard', tags: ['mapped-types', 'template-literal-types', 'generics'] },
    ]},
    { title: 'Utility Types — Built-in and From Scratch', questions: [
      { id: 'ts-25', q: 'Give a quick-reference tour of the most-used built-in utility types: Partial, Required, Readonly, Pick, Omit, Record, Exclude, Extract, NonNullable, ReturnType, Parameters, and Awaited.', a: `<table><tr><th>Utility</th><th>Signature (conceptually)</th><th>Example</th></tr>
<tr><td><code>Partial&lt;T&gt;</code></td><td>All properties optional</td><td><code>Partial&lt;User&gt;</code> — for PATCH bodies / form drafts</td></tr>
<tr><td><code>Required&lt;T&gt;</code></td><td>All properties mandatory</td><td>Strip optionality after applying defaults</td></tr>
<tr><td><code>Readonly&lt;T&gt;</code></td><td>All properties readonly</td><td>Immutable state snapshots</td></tr>
<tr><td><code>Pick&lt;T, K&gt;</code></td><td>Subset of properties named in <code>K</code></td><td><code>Pick&lt;User, 'id' | 'name'&gt;</code></td></tr>
<tr><td><code>Omit&lt;T, K&gt;</code></td><td>All properties except those named in <code>K</code></td><td><code>Omit&lt;User, 'password'&gt;</code> — safe-to-return DTO</td></tr>
<tr><td><code>Record&lt;K, V&gt;</code></td><td>Object type with keys <code>K</code>, all values <code>V</code></td><td><code>Record&lt;string, number&gt;</code>, or <code>Record&lt;Status, Handler&gt;</code> for exhaustive lookup maps</td></tr>
<tr><td><code>Exclude&lt;T, U&gt;</code></td><td>Union members of <code>T</code> not assignable to <code>U</code></td><td><code>Exclude&lt;'a'|'b'|'c', 'b'&gt;</code> → <code>'a'|'c'</code></td></tr>
<tr><td><code>Extract&lt;T, U&gt;</code></td><td>Union members of <code>T</code> assignable to <code>U</code></td><td><code>Extract&lt;string|number|(()=&gt;void), Function&gt;</code> → the function type</td></tr>
<tr><td><code>NonNullable&lt;T&gt;</code></td><td>Removes <code>null</code>/<code>undefined</code> from <code>T</code></td><td><code>NonNullable&lt;string | null&gt;</code> → <code>string</code></td></tr>
<tr><td><code>ReturnType&lt;F&gt;</code></td><td>Return type of a function type</td><td>Derive a component's props type from its factory function</td></tr>
<tr><td><code>Parameters&lt;F&gt;</code></td><td>Tuple of a function's parameter types</td><td>Wrapping/proxying a function while preserving its call signature</td></tr>
<tr><td><code>Awaited&lt;T&gt;</code></td><td>Recursively unwraps nested Promises</td><td><code>Awaited&lt;Promise&lt;Promise&lt;string&gt;&gt;&gt;</code> → <code>string</code>; used internally to type <code>await</code> and <code>Promise.all</code></td></tr>
</table>
<pre><code>interface User { id: number; name: string; password: string; }

type UserDraft = Partial&lt;User&gt;;
type SafeUser = Omit&lt;User, 'password'&gt;;
function createUser(): User { /* ... */ return {} as User; }
type NewUser = ReturnType&lt;typeof createUser&gt;;
type CreateUserArgs = Parameters&lt;typeof createUser&gt;;
</code></pre>
<p>All of these are just conditional, mapped, or indexed-access types shipped in <code>lib.es5.d.ts</code> — nothing magic, which is exactly why implementing them yourself (next few questions) is such a good way to cement the underlying mechanics.</p>`, difficulty: 'easy', tags: ['utility-types'] },
      { id: 'ts-26', q: 'Implement Pick and Omit from scratch.', a: `<p><code>Pick</code> is a mapped type over an explicitly constrained key set; <code>Omit</code> is defined in terms of <code>Pick</code> and <code>Exclude</code> rather than reimplemented directly — a good example of utility types composing.</p>
<pre><code>type MyPick&lt;T, K extends keyof T&gt; = {
  [P in K]: T[P];
};

interface User { id: number; name: string; email: string; password: string; }

type UserPreview = MyPick&lt;User, 'id' | 'name'&gt;;
// { id: number; name: string }

type MyExclude&lt;T, U&gt; = T extends U ? never : T;

type MyOmit&lt;T, K extends keyof any&gt; = MyPick&lt;T, MyExclude&lt;keyof T, K&gt;&gt;;

type SafeUser = MyOmit&lt;User, 'password'&gt;;
// { id: number; name: string; email: string }
</code></pre>
<p>Walking through <code>MyOmit&lt;User, 'password'&gt;</code>: <code>keyof User</code> is <code>'id'|'name'|'email'|'password'</code>; <code>MyExclude&lt;that, 'password'&gt;</code> distributes over the union and removes the matching member, leaving <code>'id'|'name'|'email'</code>; <code>MyPick</code> then builds an object type over exactly those keys. The constraint on <code>Omit</code>'s second parameter is <code>keyof any</code> (i.e. <code>string | number | symbol</code>) rather than <code>keyof T</code>, deliberately looser than <code>Pick</code>'s — this lets you omit a key that doesn't exist on <code>T</code> without a compile error, which the real <code>Omit</code> also permits (arguably a known looseness in the standard library, sometimes "fixed" in stricter userland variants that intersect with <code>keyof T</code>).</p>`, difficulty: 'medium', tags: ['utility-types', 'pick', 'omit'] },
      { id: 'ts-27', q: 'Implement Partial and Readonly from scratch.', a: `<p>Both are the simplest possible mapped types — iterate every key of <code>T</code> and add one modifier, without changing the value type at all.</p>
<pre><code>type MyPartial&lt;T&gt; = {
  [P in keyof T]?: T[P];
};

type MyReadonly&lt;T&gt; = {
  readonly [P in keyof T]: T[P];
};

interface Todo { title: string; done: boolean; }

type TodoDraft = MyPartial&lt;Todo&gt;;
// { title?: string; done?: boolean }

const frozen: MyReadonly&lt;Todo&gt; = { title: 'Ship it', done: false };
frozen.done = true; // error: cannot assign to 'done' because it is a read-only property
</code></pre>
<p>Both are shallow — they only touch the top-level properties of <code>T</code>. If <code>Todo</code> had a nested object property, its inner fields would remain fully optional-free and mutable under <code>MyPartial</code>/<code>MyReadonly</code> respectively; a <code>DeepPartial</code>/<code>DeepReadonly</code> needs the recursive pattern shown earlier (checking <code>T extends object</code> and recursing). This shallow-vs-deep distinction trips people up constantly with React state updates and Redux reducers — <code>Partial&lt;State&gt;</code> in a reducer's merge function only makes the top level optional, so nested slices still need to be fully specified or separately partial-typed.</p>`, difficulty: 'easy', tags: ['utility-types', 'partial', 'readonly'] },
      { id: 'ts-28', q: 'Implement Exclude and Extract from scratch, and explain why distributive conditional types make the implementation trivial.', a: `<p>Both are one-line conditional types that rely entirely on distributivity (covered in the Generics section) — because the checked type parameter is naked and the caller typically passes a union, TS automatically applies the check to each union member independently.</p>
<pre><code>type MyExclude&lt;T, U&gt; = T extends U ? never : T;
type MyExtract&lt;T, U&gt; = T extends U ? T : never;

type Status = 'idle' | 'loading' | 'success' | 'error';

type NonIdle = MyExclude&lt;Status, 'idle'&gt;;
// distributes: 'idle' extends 'idle' ? never : 'idle'   -&gt; never
//              'loading' extends 'idle' ? never : 'loading' -&gt; 'loading'
//              ...and so on, unioned back together
// = 'loading' | 'success' | 'error'

type OnlyStrings = MyExtract&lt;string | number | boolean, string&gt;;
// = string
</code></pre>
<p>Without distributivity, <code>T extends U ? never : T</code> applied to the whole union <code>Status</code> at once would ask "is the entire union <code>'idle'|'loading'|'success'|'error'</code> assignable to <code>'idle'</code>?" — which is false, so the whole thing would resolve to <code>Status</code> unchanged, not filter anything. Distributivity is what turns this single-line conditional into a per-member filter, which is exactly the behavior <code>Exclude</code>/<code>Extract</code> need. It's a good illustration of how a subtle language mechanic (naked type parameter + union distribution) is load-bearing for a widely-used utility, and why understanding it is worth more than memorizing the utility type's definition.</p>`, difficulty: 'medium', tags: ['utility-types', 'exclude', 'extract', 'distributivity'] },
      { id: 'ts-29', q: 'Implement ReturnType, Parameters, and Awaited from scratch using infer.', a: `<p>All three pattern-match a function or Promise type and extract a piece of its structure with <code>infer</code>.</p>
<pre><code>type MyReturnType&lt;T extends (...args: any[]) =&gt; any&gt; =
  T extends (...args: any[]) =&gt; infer R ? R : never;

type MyParameters&lt;T extends (...args: any[]) =&gt; any&gt; =
  T extends (...args: infer P) =&gt; any ? P : never;

function createUser(name: string, age: number): { id: number; name: string } {
  return { id: 1, name };
}

type NewUser = MyReturnType&lt;typeof createUser&gt;;      // { id: number; name: string }
type CreateUserArgs = MyParameters&lt;typeof createUser&gt;; // [name: string, age: number]

type MyAwaited&lt;T&gt; = T extends Promise&lt;infer V&gt;
  ? MyAwaited&lt;V&gt;  // recurse: handles Promise&lt;Promise&lt;X&gt;&gt;
  : T;

type A1 = MyAwaited&lt;Promise&lt;string&gt;&gt;;            // string
type A2 = MyAwaited&lt;Promise&lt;Promise&lt;number&gt;&gt;&gt;;   // number (recursed twice)
</code></pre>
<p><code>MyParameters</code> is the most instructive: <code>infer P</code> sits in the position of an entire parameter list (<code>...args: infer P</code>), so TS infers <code>P</code> as a whole tuple type, not a single type — this is why <code>Parameters&lt;F&gt;</code> returns a tuple you can spread, index (<code>Parameters&lt;F&gt;[0]</code> for the first parameter's type), or pass directly to <code>Function.prototype.apply</code>'s typed overload. <code>MyAwaited</code> needs to recurse rather than resolve in one step because a function can return a <code>Promise&lt;Promise&lt;T&gt;&gt;</code> (a Promise resolving to another Promise, which JS's <code>await</code>/Promise chaining auto-flattens at runtime) — a naive single-level unwrap would leave a nested Promise type that doesn't match runtime behavior, which is exactly the bug the real <code>Awaited</code> was introduced in TS 4.5 to fix for async function return types.</p>`, difficulty: 'hard', tags: ['utility-types', 'infer', 'return-type', 'awaited'] },
    ]},
    { title: 'Classes & OOP in TypeScript', questions: [
      { id: 'ts-30', q: 'Compare public, private, and protected access modifiers to native JS #private fields. Are TS-only modifiers actually enforced at runtime?', a: `<p>TS's <code>public</code> (default), <code>private</code>, and <code>protected</code> modifiers are <strong>compile-time only</strong> — they are erased entirely during transpilation, leaving plain JS properties with no runtime access restriction whatsoever.</p>
<pre><code>class Account {
  private balance = 0;
  protected owner = 'unknown';
  deposit(amount: number) { this.balance += amount; }
}

const acc = new Account();
acc.balance;              // compile error: 'balance' is private
(acc as any).balance;     // works fine at runtime — no protection at all
console.log(JSON.stringify(acc)); // {"balance":0,"owner":"unknown"} — fully visible
</code></pre>
<p>Native JS <strong><code>#private</code></strong> fields (ES2022, supported by TS since 3.8) are enforced by the JS engine itself — there is no cast, no <code>Object.keys</code>, no reflection trick that can reach a <code>#field</code> from outside the class body. It's a genuinely different property (not even present under the same name via bracket access) rather than a naming convention:</p>
<pre><code>class Account {
  #balance = 0;
  deposit(amount: number) { this.#balance += amount; }
}
const acc2 = new Account();
(acc2 as any).#balance; // syntax error — #balance isn't even accessible this way
</code></pre>
<p><code>protected</code> has no native JS equivalent at all — subclass-only access is a TS-only compile-time concept either way. <strong>Practical guidance:</strong> use TS's <code>private</code>/<code>protected</code> for everyday encapsulation and API design (it's cheaper to read, works fine with decorators and structural typing nuances, and the errors it produces are helpful) and reserve <code>#private</code> for cases where you need a genuine runtime guarantee — e.g. a security-sensitive value that must not be readable even via <code>any</code>-casting, reflection, or a compiled-JS consumer of your library who isn't using TS at all.</p>`, difficulty: 'easy', tags: ['classes', 'access-modifiers', 'private-fields'] },
      { id: 'ts-31', q: 'What are parameter properties? Show the expanded equivalent of a constructor using them.', a: `<p>Parameter properties are a constructor shorthand: prefixing a constructor parameter with an access modifier (<code>public</code>, <code>private</code>, <code>protected</code>) or <code>readonly</code> both declares a class property of that name <em>and</em> assigns the incoming argument to it, eliminating the usual declare-then-assign boilerplate.</p>
<pre><code>class Point {
  constructor(private x: number, public readonly y: number) {}
}

// is exactly equivalent to:
class PointExpanded {
  private x: number;
  readonly y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}
</code></pre>
<p>Modifiers can be combined (<code>private readonly id: string</code>), and it's valid to mix parameter properties with plain parameters in the same constructor — only the ones with a modifier become properties. This is extremely common in dependency-injection-heavy codebases (NestJS, Angular) where a constructor might declare five or six injected services, each as a one-line parameter property, instead of five field declarations plus five assignment lines.</p>
<p><strong>Gotcha to know for interviews:</strong> parameter properties are assigned as part of the constructor body, in parameter order, <em>before</em> other statements in the constructor body execute — but regular class field initializers (declared with an initializer outside the constructor) run before the constructor body per class field semantics, which can create a surprising order if you mix both styles and one depends on the other. When in doubt, don't rely on field-initialization order across the two styles — keep related setup either all as parameter properties or all as explicit constructor assignments.</p>`, difficulty: 'easy', tags: ['classes', 'parameter-properties'] },
      { id: 'ts-32', q: 'Abstract classes vs interfaces with implements — how do you decide which to use?', a: `<p>Both describe a contract a class must satisfy, but they differ in whether they can carry implementation and in how many can be combined:</p>
<table><tr><th></th><th>Abstract class</th><th>Interface</th></tr>
<tr><td>Can contain implemented methods/state</td><td>Yes — shared logic, protected fields, constructors</td><td>No — pure shape, no runtime code at all</td></tr>
<tr><td>Can be instantiated directly</td><td>No (<code>new AbstractThing()</code> is a compile error)</td><td>N/A — interfaces never produce runtime values</td></tr>
<tr><td>Multiple inheritance</td><td>A class can <code>extends</code> only one (abstract or not)</td><td>A class can <code>implements</code> many interfaces</td></tr>
<tr><td>Runtime footprint</td><td>Real JS class in the emitted output</td><td>Fully erased — zero runtime code</td></tr>
</table>
<pre><code>abstract class Shape {
  abstract area(): number;               // contract: subclasses must implement
  describe(): string {                    // shared implementation
    return \`Area: \${this.area().toFixed(2)}\`;
  }
}
class Circle extends Shape {
  constructor(private radius: number) { super(); }
  area(): number { return Math.PI * this.radius ** 2; }
}

interface Flyable { fly(): void; }
interface Swimmable { swim(): void; }
class Duck implements Flyable, Swimmable {
  fly() { /* ... */ }
  swim() { /* ... */ }
}
</code></pre>
<p><strong>Decision rule:</strong> reach for an <strong>abstract class</strong> when subclasses share real state or behavior and you want to enforce a template-method pattern (common steps implemented once, a few steps left abstract for subclasses to fill in). Reach for an <strong>interface</strong> when you're describing a pure capability that unrelated classes might all satisfy (a class can implement <code>Flyable</code> and <code>Swimmable</code> and <code>Serializable</code> simultaneously, which is impossible with multiple abstract class inheritance). Many well-designed hierarchies use both: interfaces for the public capability contracts consumers depend on, and an internal abstract base class implementing shared logic for a family of concrete implementations.</p>`, difficulty: 'medium', tags: ['classes', 'abstract-classes', 'interfaces'] },
      { id: 'ts-33', q: 'Explain TypeScript decorators: the difference between the legacy experimentalDecorators implementation and the TC39 Stage 3 decorators shipped in TS 5.0.', a: `<p>Decorators are functions that intercept and can modify a class, method, accessor, property, or parameter at definition time — used heavily for metadata-driven frameworks (Angular's <code>@Component</code>, NestJS's <code>@Injectable</code>/<code>@Controller</code>, TypeORM's <code>@Entity</code>/<code>@Column</code>).</p>
<pre><code>// Legacy (experimentalDecorators: true in tsconfig — Angular/NestJS style)
function Log(target: any, key: string, descriptor: PropertyDescriptor) {
  const original = descriptor.value;
  descriptor.value = function (...args: any[]) {
    console.log(\`Calling \${key}\`);
    return original.apply(this, args);
  };
  return descriptor;
}
class Service {
  @Log
  fetchData() { /* ... */ }
}
</code></pre>
<pre><code>// TC39 Stage 3 decorators (default in TS 5.0+, no flag needed, matches the JS proposal)
function Log(originalMethod: any, context: ClassMethodDecoratorContext) {
  return function (this: any, ...args: any[]) {
    console.log(\`Calling \${String(context.name)}\`);
    return originalMethod.apply(this, args);
  };
}
class Service2 {
  @Log
  fetchData() { /* ... */ }
}
</code></pre>
<p>Key differences: the legacy form's signature is <code>(target, propertyKey, descriptor)</code> and requires <code>"experimentalDecorators": true</code> (plus <code>"emitDecoratorMetadata": true</code> and the <code>reflect-metadata</code> polyfill for frameworks like NestJS/TypeORM that do runtime type reflection on decorated parameters — this metadata reflection has no equivalent in the new proposal). The new standard form's signature is <code>(value, context)</code>, where <code>context</code> exposes <code>kind</code>, <code>name</code>, <code>addInitializer</code>, and <code>access</code> helpers, and it's a real, engine-implementable JS feature rather than a TS-only compiler transform — meaning the emitted JS is portable and the semantics are standardized rather than TS-specific.</p>
<p><strong>Practical note for interviews:</strong> most production codebases today (Angular, NestJS, TypeORM, MobX v5) still use the legacy <code>experimentalDecorators</code> form because their entire decorator ecosystem and metadata reflection story predates the TC39 proposal; migrating to Stage 3 decorators means losing <code>emitDecoratorMetadata</code>-based reflection unless the framework has migrated its runtime accordingly. Know both, and check which mode a codebase's <code>tsconfig.json</code> targets before writing a decorator.</p>`, difficulty: 'hard', tags: ['decorators', 'classes', 'tsconfig'] },
      { id: 'ts-34', q: 'What is the mixin pattern in TypeScript, and what constraints does it place on how the mixin function is typed?', a: `<p>JS/TS classes support only single inheritance, but you often want to compose several independent pieces of behavior (timestamping, tagging, serialization) into one class without a rigid inheritance chain. The <strong>mixin pattern</strong> models this as a function that takes a class (a constructor) and returns a new class extending it with extra members — composition of classes, achieved via higher-order functions instead of multiple <code>extends</code>.</p>
<pre><code>type Constructor&lt;T = {}&gt; = new (...args: any[]) =&gt; T;

function Timestamped&lt;TBase extends Constructor&gt;(Base: TBase) {
  return class extends Base {
    timestamp = Date.now();
  };
}

function Tagged&lt;TBase extends Constructor&gt;(Base: TBase) {
  return class extends Base {
    tags: string[] = [];
    addTag(tag: string) { this.tags.push(tag); }
  };
}

class Base {
  constructor(public name: string) {}
}

class Document extends Tagged(Timestamped(Base)) {}

const doc = new Document('report.pdf');
console.log(doc.name, doc.timestamp, doc.tags); // all present and typed
doc.addTag('urgent');
</code></pre>
<p>The critical typing constraint is the <code>Constructor</code> type alias: a mixin function must accept <em>any</em> constructor shape (<code>new (...args: any[]) =&gt; T</code>, deliberately loose with <code>any[]</code> arguments) so it can be applied to arbitrary base classes, and it must <code>return class extends Base { ... }</code> so the resulting type is the intersection of the base's instance type and the mixin's new members — TS infers this automatically from the <code>extends</code> expression.</p>
<p><strong>Known limitations worth mentioning:</strong> mixins compose awkwardly with <code>private</code>/<code>#private</code> fields across mixin boundaries (a mixin can't easily access private state defined in a different mixin applied to the same class), constructor argument typing is weakened to <code>any[]</code> at the mixin boundary (losing precise argument checking unless you add extra generic plumbing), and deeply chained mixins can produce hard-to-read hover types and slow type-checking. For genuinely orthogonal capabilities, mixins are still cleaner than deep inheritance trees, but composition via plain object/functions or hooks-style composition is often preferred in modern codebases where the runtime allows it.</p>`, difficulty: 'hard', tags: ['mixins', 'classes', 'generics'] },
    ]},
    { title: 'Config, Tooling & Practical TypeScript', questions: [
      { id: 'ts-35', q: "What does the strict flag actually enable? Walk through the individual flags it bundles and why enabling it from day one matters.", a: `<p><code>"strict": true</code> in <code>tsconfig.json</code> is an umbrella switch that turns on a family of independent checks together (and any of them can still be individually overridden to <code>false</code> if needed):</p>
<ul>
<li><strong>noImplicitAny</strong> — errors on any expression/parameter whose type can't be inferred and silently defaults to <code>any</code>; without it, untyped function parameters and unannotated <code>any</code>-returning calls spread untyped code everywhere.</li>
<li><strong>strictNullChecks</strong> — the single highest-impact flag: <code>null</code> and <code>undefined</code> are no longer implicitly assignable to every type, forcing explicit handling (<code>string | null</code>, optional chaining, non-null assertions) instead of runtime "Cannot read property of undefined" crashes.</li>
<li><strong>strictFunctionTypes</strong> — enforces contravariant checking for function type parameters (standalone function types, not method syntax — see the variance question), catching a real class of unsound callback assignments.</li>
<li><strong>strictBindCallApply</strong> — <code>.bind()</code>/<code>.call()</code>/<code>.apply()</code> are checked against the function's actual parameter types instead of accepting anything.</li>
<li><strong>strictPropertyInitialization</strong> — class properties without a default value must be assigned in the constructor or explicitly marked possibly <code>undefined</code>, preventing "declared but never initialized" runtime bugs.</li>
<li><strong>noImplicitThis</strong> — errors when <code>this</code>'s type can't be inferred (common in old-style callback code where <code>this</code> silently became <code>any</code>).</li>
<li><strong>alwaysStrict</strong> — emits <code>"use strict"</code> and parses in strict mode.</li>
<li><strong>useUnknownInCatchVariables</strong> (TS 4.4+, part of strict) — <code>catch (e)</code> types <code>e</code> as <code>unknown</code> instead of <code>any</code>, forcing a narrowing check before use (see the dedicated question later in this section).</li>
</ul>
<p><strong>Why enable it from day one:</strong> retrofitting <code>strict</code> onto a large non-strict codebase is exponentially more painful than starting with it — every module that touches <code>null</code>/<code>undefined</code> ambiguously, every implicit <code>any</code>, and every uninitialized class field surfaces as an error simultaneously, often numbering in the thousands on a mature codebase. Teams that skip it early typically end up either never turning it on, or running months-long incremental migrations (file-by-file <code>// @ts-strict-ignore</code>-style suppression lists). Enabling <code>strict</code> on day one costs almost nothing on a fresh project and prevents an entire category of technical debt from accumulating.</p>`, difficulty: 'medium', tags: ['tsconfig', 'strict'] },
      { id: 'ts-36', q: 'Explain noUncheckedIndexedAccess, moduleResolution, the difference between target and lib, and isolatedModules.', a: `<p>Four commonly-misunderstood but high-impact <code>tsconfig.json</code> options:</p>
<ul>
<li><strong>noUncheckedIndexedAccess</strong> — without it, indexing into a type with a string/number index signature (<code>Record&lt;string, T&gt;</code>, plain arrays by numeric index) returns <code>T</code> even though the key might not actually exist. Enabling this flag adds <code>| undefined</code> to the result of any such access (<code>arr[i]</code> becomes <code>T | undefined</code>, <code>record[key]</code> too), catching a very common class of out-of-bounds/missing-key bugs that <code>strictNullChecks</code> alone does not catch (tuple and fixed-property access is unaffected — only genuine index-signature/array access).</li>
<li><strong>moduleResolution</strong> — controls the algorithm TS uses to resolve import specifiers to files: <code>node</code>/<code>node10</code> (legacy CommonJS-style resolution, ignores <code>package.json</code> <code>"exports"</code> conditions), <code>node16</code>/<code>nodenext</code> (matches modern Node's dual ESM/CJS resolution including <code>exports</code> maps and requiring explicit file extensions in relative ESM imports), and <code>bundler</code> (TS 5.0+, matches how bundlers like Vite/webpack resolve — honors <code>exports</code> maps but doesn't require extensions). Picking the wrong one is a very common source of "works in my editor, fails to build" errors, especially with dual-published ESM/CJS packages.</li>
<li><strong>target vs lib</strong> — <code>target</code> controls what JS <em>syntax</em> the compiler downlevels to (e.g. <code>target: es5</code> transpiles arrow functions, classes, and optional chaining down to ES5-compatible output) and implicitly picks a default <code>lib</code>. <code>lib</code> independently controls which <em>ambient type declarations</em> are available (DOM APIs, <code>Promise</code>, <code>Array.prototype.flatMap</code>, etc.) — you can target <code>es5</code> output while still setting <code>lib: ["es2022", "dom"]</code> if you know a polyfill provides those runtime features; the compiler will let you use <code>Promise</code> types without downleveling syntax it can't downlevel (like generators without regenerator).</li>
<li><strong>isolatedModules</strong> — asserts that every file can be transpiled in isolation, without full-program type information, which is required by single-file transpilers (Babel, esbuild, swc, ts-node's transpile-only mode, and Vite's default dev transform). This forbids <code>const enum</code> (needs whole-program inlining), re-exporting types without the <code>export type</code> modifier (a plain <code>export { SomeInterface }</code> can't be distinguished from a value re-export without type info), and non-modules files with ambiguous global-vs-module status.</li>
</ul>
<p><strong>Practical insight:</strong> if your build pipeline uses esbuild/swc/Babel (most modern Vite/Next.js/CRA setups do for speed), <code>isolatedModules: true</code> should always be on — <code>tsc</code> alone won't catch violations that will break your actual bundler until you run it.</p>`, difficulty: 'hard', tags: ['tsconfig', 'moduleResolution', 'isolatedModules'] },
      { id: 'ts-37', q: 'What are .d.ts declaration files and ambient declarations? When do you write one by hand?', a: `<p>A <strong>.d.ts</strong> file contains only type information — interfaces, type aliases, function/variable signatures — with no implementation code, no emitted JS. They describe the shape of code that exists elsewhere (a compiled <code>.js</code> file, a global script, a runtime environment) so TS can type-check code that consumes it.</p>
<p>Three common sources of <code>.d.ts</code> files:</p>
<ul>
<li><strong>Generated</strong> — running <code>tsc --declaration</code> emits a <code>.d.ts</code> next to each compiled <code>.js</code> file; this is what libraries publish so consumers get types without shipping source (the <code>"types"</code>/<code>"typings"</code> field in <code>package.json</code> points at the entry <code>.d.ts</code>).</li>
<li><strong>Community-maintained</strong> — the <code>@types/*</code> packages on npm (DefinitelyTyped) provide types for JS libraries that don't ship their own.</li>
<li><strong>Hand-written ambient declarations</strong> — for libraries with no types at all, or for describing non-JS assets/globals your bundler exposes:</li>
</ul>
<pre><code>// modules.d.ts
declare module 'untyped-legacy-lib' {
  export function doThing(x: string): number;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

// globals.d.ts — for a script injected via &lt;script&gt; tag, no import/export
declare const APP_VERSION: string;
interface Window {
  myGlobalWidget: { init(): void };
}
</code></pre>
<p><strong>Write one by hand</strong> when: importing an asset type your bundler handles specially (<code>*.svg</code>, <code>*.css</code>, <code>*.graphql</code>), consuming an untyped npm package with no <code>@types</code> package available, or describing a global variable injected by a <code>&lt;script&gt;</code> tag (build-time constants, third-party SDKs attached to <code>window</code>) that no import statement will ever bring into scope. These files must be included by your <code>tsconfig.json</code>'s <code>include</code>/file list (not accidentally excluded) or the compiler simply won't see them, a very common "why isn't my ambient type working" bug.</p>`, difficulty: 'medium', tags: ['declaration-files', 'ambient-declarations'] },
      { id: 'ts-38', q: 'How do you use module augmentation to add a user field to Express\'s Request type and a custom property to Window? What rules govern where declare global works?', a: `<p>Module augmentation lets you add members to a type defined in a third-party module (or a global) without modifying that module's source — TS merges your added declarations into the original via declaration merging.</p>
<pre><code>// types/express-augmentation.d.ts
import 'express'; // ensures this file is treated as a module, not a global script

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: 'admin' | 'member' };
    }
  }
}

// usage anywhere in the app, no import of the augmentation file needed
app.get('/profile', (req, res) =&gt; {
  console.log(req.user?.role); // typed, no 'as any' needed
});
</code></pre>
<pre><code>// types/window-augmentation.d.ts
export {}; // same trick — makes this file a module

declare global {
  interface Window {
    dataLayer: Record&lt;string, unknown&gt;[];
  }
}

window.dataLayer.push({ event: 'page_view' }); // typed
</code></pre>
<p>For augmenting the module's own exported interface directly (rather than a global namespace it happens to expose), use <code>declare module 'library-name' { ... }</code> instead of <code>declare global</code> — e.g. <code>declare module 'express-session' { interface SessionData { userId: string } }</code>.</p>
<p><strong>Rules that trip people up:</strong> <code>declare global { ... }</code> only works inside a file TS treats as a <em>module</em> (i.e. it has at least one top-level <code>import</code> or <code>export</code>) — a file with no import/export is a global script, and <code>declare global</code> inside a global script is either redundant or an error depending on context, since everything in a script file is already global. That's why augmentation files conventionally add a no-op <code>export {}</code> or an <code>import</code> of the library being augmented, purely to opt the file into module mode. The file must also be included in the compiled program (referenced by <code>include</code> in <code>tsconfig.json</code>, or imported transitively) — augmentations in an excluded file are silently ignored.</p>`, difficulty: 'hard', tags: ['module-augmentation', 'declaration-merging', 'declare-global'] },
      { id: 'ts-39', q: 'What are type-only imports/exports, and what problem do they solve? What does verbatimModuleSyntax change?', a: `<p><code>import type { Foo } from './foo'</code> and <code>export type { Foo }</code> (TS 3.8+) explicitly mark an import/export as existing purely for type-checking, guaranteeing the compiler erases it completely from the emitted JS — no runtime <code>require</code>/<code>import</code> for that binding at all.</p>
<pre><code>// without type-only imports, TS has to guess whether an import is a type or a value
import { User } from './user'; // is User a class (value) or just an interface (type-only)?

// explicit and unambiguous:
import type { User } from './user';
import { type Config, loadConfig } from './config'; // inline modifier, TS 4.5+, mixes both in one import
</code></pre>
<p><strong>Why they matter:</strong> under <code>isolatedModules</code> (required by single-file transpilers like Babel/esbuild/swc), the compiler processes one file at a time with no visibility into what another module exports — so it cannot tell whether <code>import { Foo } from './foo'</code> is a type (safe to erase) or a value (must keep as a real import) just by looking at the importing file. Without an explicit <code>type</code> modifier, this can produce broken output (missing runtime imports) or unwanted side effects (importing a module purely for its type but accidentally keeping a runtime import that triggers module-level code you didn't want to run). Type-only imports also avoid circular-import runtime issues that pure type dependencies shouldn't be able to create in the first place.</p>
<p><strong>verbatimModuleSyntax</strong> (TS 5.0+) tightens this further: it requires you to be fully explicit — any import/export that's only used as a type <em>must</em> use the <code>type</code> modifier, and the compiler will error rather than silently guess-erase it. This flag is specifically designed to make a file's emitted output perfectly predictable from its source, one-to-one, which is exactly what multi-tool build pipelines (tsc for checking, esbuild/swc for transpiling) need to stay in sync.</p>`, difficulty: 'medium', tags: ['type-only-imports', 'isolatedModules'] },
      { id: 'ts-40', q: 'How does TypeScript actually compile to JavaScript? Explain type erasure and what that implies for runtime type checks and validating external data.', a: `<p>TS compilation is a two-phase process: (1) the checker builds a full type graph and reports errors, then (2) the emitter strips essentially all type-level syntax and produces plain JS — this is <strong>type erasure</strong>. Crucially, phase 2 does not depend on phase 1 succeeding (by default, <code>tsc</code> still emits JS even with type errors, unless <code>noEmitOnError</code> is set) — the type checker and the JS emitter are two largely independent passes.</p>
<pre><code>interface User { id: number; name: string; }
function greet(user: User): string {
  return \`Hello, \${user.name}\`;
}
// compiles to:
function greet(user) {
  return \`Hello, \${user.name}\`;
}
// User, the parameter type, and the return type annotation are all gone — zero runtime trace
</code></pre>
<p>Consequences that matter in practice: you cannot do <code>if (x instanceof SomeInterface)</code> (interfaces don't exist at runtime — only classes emit a real constructor function you can <code>instanceof</code> against); <code>typeof SomeType</code> at the value level refers to a variable named <code>SomeType</code>, not the type — a very common beginner confusion; and generics carry zero runtime overhead but also zero runtime information (you can't ask "what is <code>T</code>" inside a generic function body). A handful of TS constructs are exceptions that DO emit real runtime code: enums (a runtime object), parameter properties (constructor assignment code), decorators (wrapper functions), and namespaces used as values.</p>
<p><strong>The biggest practical implication:</strong> TS gives zero runtime guarantees about data crossing a trust boundary — API responses, <code>JSON.parse</code> results, form input, <code>localStorage</code> reads, environment variables. Declaring <code>const data: User = await res.json()</code> is a compile-time assertion, not a check; if the API returns something shaped differently, TS is silent and the bug surfaces later as a runtime crash somewhere downstream. This is exactly the gap that runtime validation libraries (Zod, Valibot, io-ts, ArkType) fill — they define a schema once and derive both the static TS type (via <code>z.infer&lt;typeof schema&gt;</code>) and a runtime parser that actually throws/returns an error on mismatched real data, closing the gap type erasure leaves open at every I/O boundary.</p>`, difficulty: 'medium', tags: ['type-erasure', 'compilation', 'runtime-validation'] },
      { id: 'ts-41', q: 'How do you type React components thoroughly — props, children, refs, events, generic components, and useReducer?', a: `<p><strong>Props and children:</strong> define an explicit props interface; prefer <code>React.ReactNode</code> for children over the older <code>React.FC</code> pattern (as of React 18's types, <code>FC</code> no longer implicitly includes <code>children</code>, which removes its main historical convenience and most style guides now recommend plain typed function declarations instead):</p>
<pre><code>interface CardProps {
  title: string;
  children?: React.ReactNode;
}
function Card({ title, children }: CardProps) {
  return &lt;div&gt;&lt;h2&gt;{title}&lt;/h2&gt;{children}&lt;/div&gt;;
}
</code></pre>
<p><strong>Refs:</strong> <code>useRef&lt;HTMLDivElement&gt;(null)</code> types the ref's <code>.current</code> as <code>HTMLDivElement | null</code>; forwarding a ref requires typing both the handle and the props: <code>forwardRef&lt;HTMLInputElement, InputProps&gt;((props, ref) =&gt; ...)</code>.</p>
<p><strong>Events:</strong> use the specific React synthetic event generic matching the element and handler, e.g. <code>onChange={(e: React.ChangeEvent&lt;HTMLInputElement&gt;) =&gt; setVal(e.target.value)}</code>, or <code>React.MouseEvent&lt;HTMLButtonElement&gt;</code> for a click handler — TS also infers these automatically when the handler is written inline as a prop value, so explicit typing mainly matters when the handler is extracted to a named function.</p>
<p><strong>Generic components:</strong> a component whose prop types depend on a type parameter, e.g. a generic list renderer:</p>
<pre><code>function List&lt;T,&gt;({ items, render }: { items: T[]; render: (item: T) =&gt; React.ReactNode }) {
  return &lt;ul&gt;{items.map((item, i) =&gt; &lt;li key={i}&gt;{render(item)}&lt;/li&gt;)}&lt;/ul&gt;;
}
// &lt;List items={users} render={(u) =&gt; u.name} /&gt; — T inferred as User
</code></pre>
<p>Note the trailing comma in <code>&lt;T,&gt;</code> for arrow-function generic components in a <code>.tsx</code> file — without it, the parser can't disambiguate <code>&lt;T&gt;</code> from a JSX opening tag (a well-known <code>.tsx</code>-only gotcha; not needed for a <code>function</code> declaration, only for the arrow-function form).</p>
<p><strong>useReducer:</strong> model actions as a discriminated union and let TS infer the reducer's return type, giving full exhaustiveness checking on action handling:</p>
<pre><code>type State = { count: number };
type Action = { type: 'increment' } | { type: 'decrement' } | { type: 'reset'; payload: number };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'increment': return { count: state.count + 1 };
    case 'decrement': return { count: state.count - 1 };
    case 'reset':      return { count: action.payload }; // action narrowed, payload available
  }
}
const [state, dispatch] = useReducer(reducer, { count: 0 });
</code></pre>`, difficulty: 'hard', tags: ['react', 'typescript-react', 'generics'] },
      { id: 'ts-42', q: 'Why does catch (e) type e as unknown under strict settings, and how do function overloads work? When would you choose overloads over a union parameter type?', a: `<p><strong>unknown in catch clauses:</strong> JS allows <code>throw</code>ing literally any value — not just <code>Error</code> instances (a library or legacy code might <code>throw 'a string'</code> or <code>throw { code: 500 }</code>) — so there was never a sound basis for typing a caught value as <code>Error</code> by default. Historically TS typed <code>catch (e)</code> as <code>any</code>, silently allowing <code>e.message</code> to compile even though it might not exist at runtime. TS 4.4 introduced <code>useUnknownInCatchVariables</code> (bundled into <code>strict</code>) so <code>e</code> is typed <code>unknown</code>, forcing an explicit narrowing check before use:</p>
<pre><code>try {
  riskyOperation();
} catch (e) {
  if (e instanceof Error) {
    console.error(e.message); // safe, narrowed to Error
  } else {
    console.error('Unknown error', e);
  }
}
</code></pre>
<p><strong>Function overloads</strong> let one function name have multiple call signatures with different parameter/return combinations. You write several signature declarations followed by one implementation signature (which is not visible to callers and must be compatible with every declared overload):</p>
<pre><code>function parseInput(value: string): string[];
function parseInput(value: number): number;
function parseInput(value: string | number): string[] | number {
  return typeof value === 'string' ? value.split(',') : value * 2;
}

const a = parseInput('1,2,3'); // a: string[]
const b = parseInput(5);        // b: number
</code></pre>
<p><strong>Overloads vs. a union parameter type:</strong> a plain union signature (<code>function parseInput(value: string | number): string[] | number</code>) forces every <em>caller</em> to narrow the return value themselves, even though the relationship between input and output type is actually a precise function of which branch was taken — the union return type is honest about implementation but imprecise about what any specific call actually returns. Overloads let each call site get the exact return type matching what was passed in, with zero narrowing needed by the caller. Reach for overloads when a function's return type is a direct function of *which* input type was passed (parser/serializer style APIs, DOM APIs like <code>document.createElement</code> which returns different concrete element types per tag-name string), and prefer conditional types over overloads when the relationship is generic and needs to work over caller-supplied type parameters rather than a small fixed set of concrete signatures.</p>`, difficulty: 'hard', tags: ['unknown', 'catch', 'function-overloads'] },
    ]},
  ]
});
