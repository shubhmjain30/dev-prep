window.QB = window.QB || [];
window.QB.push({
  id: 'lld', title: 'LLD (Low-Level Design)', icon: '🧩', order: 10,
  sections: [
    { title: 'OOP & SOLID Principles', questions: [
      { id: 'lld-1', q: 'Explain the four pillars of OOP (encapsulation, abstraction, inheritance, polymorphism) with TypeScript examples.', a: `<p>The four pillars are ways of managing complexity in object-oriented code. Each solves a different problem.</p>
<h4>Encapsulation</h4>
<p>Bundling data with the methods that operate on it, and hiding internal state behind a controlled interface using access modifiers (<code>private</code>, <code>protected</code>, <code>#</code> private fields).</p>
<pre><code>class BankAccount {
  #balance: number; // truly private, not just TS-checked

  constructor(initial: number) {
    this.#balance = initial;
  }

  deposit(amount: number): void {
    if (amount &lt;= 0) throw new Error('Invalid amount');
    this.#balance += amount;
  }

  get balance(): number {
    return this.#balance;
  }
}
</code></pre>
<p>Callers cannot corrupt <code>#balance</code> directly; they must go through <code>deposit</code>, which enforces invariants. The real value of encapsulation is protecting invariants, not "hiding for hiding's sake."</p>
<h4>Abstraction</h4>
<p>Exposing only what the caller needs, hiding implementation detail behind an interface. In TS this is usually an <code>interface</code> or abstract class:</p>
<pre><code>interface PaymentGateway {
  charge(amountCents: number, token: string): Promise&lt;{ id: string; status: 'success' | 'failed' }&gt;;
}
</code></pre>
<p>Callers depend on this contract, not on whether it calls Stripe or Razorpay under the hood.</p>
<h4>Inheritance</h4>
<p>An "is-a" relationship where a subclass reuses and extends a base class's behavior.</p>
<pre><code>class Shape {
  constructor(protected name: string) {}
  describe(): string { return \`This is a \${this.name}\`; }
}
class Circle extends Shape {
  constructor(private radius: number) { super('circle'); }
  area(): number { return Math.PI * this.radius ** 2; }
}
</code></pre>
<p>Overused in practice — deep hierarchies become fragile (see the next question on composition).</p>
<h4>Polymorphism</h4>
<p>Same interface, different underlying behavior, resolved at runtime (subtype polymorphism) or via generics (parametric polymorphism).</p>
<pre><code>function totalArea(shapes: Shape[]): number {
  return shapes.reduce((sum, s) =&gt; sum + (s instanceof Circle ? s.area() : 0), 0);
}
// Better: give every Shape its own area() and call s.area() polymorphically —
// no instanceof/type-checking chain needed at all.
</code></pre>
<p><strong>Interview framing:</strong> encapsulation and abstraction manage complexity and hide detail; inheritance and polymorphism enable reuse and interchangeability. Interviewers care most about spotting violations — a class exposing mutable public fields, or long <code>instanceof</code> chains that should be polymorphic dispatch.</p>`, difficulty: 'easy', tags: ['oop', 'fundamentals'] },
      { id: 'lld-2', q: 'Why prefer composition over inheritance? Walk through a concrete refactor.', a: `<p>Inheritance couples a subclass to its parent's <em>implementation</em>, not just its interface: change a protected method's behavior in the base class and every subclass may silently break (the "fragile base class" problem). It also forces a single rigid hierarchy — a class can extend only one parent — which breaks down the moment behavior doesn't cleanly map to "is-a".</p>
<h4>The classic failure: the duck problem</h4>
<pre><code>class Bird {
  fly(): void { console.log('flying'); }
}
class Duck extends Bird {}
class Penguin extends Bird {
  // Penguins can't fly — now what? Override to throw?
  fly(): void { throw new Error('Penguins cannot fly'); }
}
</code></pre>
<p>This violates Liskov Substitution (a <code>Penguin</code> is not safely substitutable for <code>Bird</code>) and the hierarchy keeps fracturing as more flightless/non-swimming birds appear — you'd need <code>FlyingBird</code>, <code>SwimmingBird</code>, <code>FlyingSwimmingBird</code>, an exponential blowup for combinations of behavior.</p>
<h4>Refactor: compose behaviors instead</h4>
<pre><code>interface FlyBehavior { fly(): void; }
interface SwimBehavior { swim(): void; }

class CanFly implements FlyBehavior { fly() { console.log('flying'); } }
class CannotFly implements FlyBehavior { fly() { console.log('cannot fly'); } }
class CanSwim implements SwimBehavior { swim() { console.log('swimming'); } }

class Bird {
  constructor(
    private flyBehavior: FlyBehavior,
    private swimBehavior: SwimBehavior
  ) {}
  performFly() { this.flyBehavior.fly(); }
  performSwim() { this.swimBehavior.swim(); }
}

const duck = new Bird(new CanFly(), new CanSwim());
const penguin = new Bird(new CannotFly(), new CanSwim());
</code></pre>
<p>Now behaviors are injected, not inherited — each <code>Bird</code> "has-a" flying strategy rather than "is-a" flying thing. New behaviors (e.g. <code>FastFly</code>) can be added without touching existing classes, and behavior can be swapped at runtime after construction (this is exactly the Strategy pattern).</p>
<p><strong>When inheritance is still fine:</strong> shallow (1 level), stable base classes representing a genuine substitutable "is-a" relationship — e.g. <code>HTMLElement</code> → <code>HTMLButtonElement</code>, or an abstract base class implementing Template Method where subclasses only fill in a few steps. Default to composition; reach for inheritance only when confident the subtype relationship holds for the life of the code and you need to share a small, stable set of behaviors.</p>`, difficulty: 'medium', tags: ['composition', 'inheritance'] },
      { id: 'lld-3', q: 'Single Responsibility Principle — explain with a violation example and its fix in TypeScript.', a: `<p>SRP: "a class should have only one reason to change." A reason to change is a distinct actor/stakeholder or concern, not literally "one method." Violations are usually classes mixing business logic with persistence, formatting, or notification concerns.</p>
<h4>Violation</h4>
<pre><code>class UserService {
  createUser(name: string, email: string) {
    if (!email.includes('@')) throw new Error('Invalid email'); // validation

    const user = { id: crypto.randomUUID(), name, email };
    fs.writeFileSync('users.json', JSON.stringify(user)); // persistence

    const transporter = nodemailer.createTransport({ /* ... */ }); // notification
    transporter.sendMail({ to: email, subject: 'Welcome' });

    return user;
  }
}
</code></pre>
<p>Three reasons to change this class: validation rules change, storage moves from a file to Postgres, or marketing wants a different welcome template. Each is owned by a different concern, and a change to one risks breaking the others.</p>
<h4>Fix — split by responsibility</h4>
<pre><code>class UserValidator {
  validate(email: string): void {
    if (!email.includes('@')) throw new Error('Invalid email');
  }
}
interface UserRepository {
  save(user: User): Promise&lt;void&gt;;
}
interface Notifier {
  notifyWelcome(email: string): Promise&lt;void&gt;;
}
class UserService {
  constructor(
    private validator: UserValidator,
    private repo: UserRepository,
    private notifier: Notifier
  ) {}

  async createUser(name: string, email: string): Promise&lt;User&gt; {
    this.validator.validate(email);
    const user: User = { id: crypto.randomUUID(), name, email };
    await this.repo.save(user);
    await this.notifier.notifyWelcome(email);
    return user;
  }
}
</code></pre>
<p><code>UserService</code> now only orchestrates; each collaborator has a single reason to change and can be tested and mocked in isolation.</p>
<p><strong>Common misconception:</strong> SRP does not mean "one method per class." A class can have many methods as long as they all serve one cohesive responsibility (e.g. a <code>Rectangle</code> class with <code>area()</code>, <code>perimeter()</code>, <code>scale()</code> is still SRP-compliant — they're all about the geometry of one rectangle). The test is "who asks me to change this code, and for how many different reasons."</p>`, difficulty: 'medium', tags: ['solid', 'srp'] },
      { id: 'lld-4', q: 'Open/Closed Principle — explain with a violation example and its fix in TypeScript.', a: `<p>OCP: software entities should be open for extension, closed for modification — add new behavior by adding new code, not editing tested code. Violations show up as long <code>if/else</code> or <code>switch</code> chains keyed on a type tag, edited every time a new case is added and risking regressions in already-shipped branches.</p>
<h4>Violation</h4>
<pre><code>type ShapeType = 'circle' | 'rectangle';
interface ShapeData { type: ShapeType; radius?: number; width?: number; height?: number; }

class AreaCalculator {
  totalArea(shapes: ShapeData[]): number {
    return shapes.reduce((sum, s) =&gt; {
      if (s.type === 'circle') return sum + Math.PI * (s.radius! ** 2);
      if (s.type === 'rectangle') return sum + s.width! * s.height!;
      throw new Error('Unknown shape'); // every new shape edits this method
    }, 0);
  }
}
</code></pre>
<p>Adding a <code>Triangle</code> means modifying <code>AreaCalculator</code> (risking existing branches) and touching every other function with a similar switch on <code>type</code> scattered across the codebase.</p>
<h4>Fix — polymorphism instead of type-checking</h4>
<pre><code>interface Shape { area(): number; }

class Circle implements Shape {
  constructor(private radius: number) {}
  area() { return Math.PI * this.radius ** 2; }
}
class Rectangle implements Shape {
  constructor(private width: number, private height: number) {}
  area() { return this.width * this.height; }
}
class Triangle implements Shape { // new shape — zero existing code touched
  constructor(private base: number, private height: number) {}
  area() { return 0.5 * this.base * this.height; }
}

class AreaCalculator {
  totalArea(shapes: Shape[]): number {
    return shapes.reduce((sum, s) =&gt; sum + s.area(), 0);
  }
}
</code></pre>
<p><code>AreaCalculator</code> never changes again for new shapes; each shape owns its own area logic. This is literally the Strategy pattern applied to satisfy OCP.</p>
<p><strong>Nuance interviewers probe for:</strong> OCP is not "never modify anything" — it's about isolating the axis of change you actually expect. Guessing every possible extension point up front and injecting abstractions everywhere is over-engineering and violates YAGNI; apply OCP where you have evidence of recurring change (you've already added three payment providers, so the fourth should not require editing <code>PaymentProcessor</code>).</p>
<p><strong>Practical insight:</strong> a <code>switch</code> on a "kind" field is often fine at a boundary (a Redux reducer, a JSON deserializer) — OCP matters most in the business-logic layer where new variants are added frequently and independently, not at fixed, rarely-changing boundaries.</p>`, difficulty: 'hard', tags: ['solid', 'ocp'] },
      { id: 'lld-5', q: 'Liskov Substitution Principle — explain with a violation example and its fix in TypeScript.', a: `<p>LSP: subtypes must be substitutable for their base type without altering the correctness of the program — any code that works with a <code>Base</code> must keep working, unchanged, when handed a <code>Derived</code>. Violations hide as strengthened preconditions, weakened postconditions, or unexpected side effects/exceptions in an override.</p>
<h4>Violation — the canonical Rectangle/Square trap</h4>
<pre><code>class Rectangle {
  constructor(protected width: number, protected height: number) {}
  setWidth(w: number) { this.width = w; }
  setHeight(h: number) { this.height = h; }
  area(): number { return this.width * this.height; }
}
class Square extends Rectangle {
  setWidth(w: number) { this.width = w; this.height = w; } // breaks the parent's contract
  setHeight(h: number) { this.width = h; this.height = h; }
}

function testArea(r: Rectangle) {
  r.setWidth(5);
  r.setHeight(4);
  console.assert(r.area() === 20); // fails when r is a Square! area() is 16
}
</code></pre>
<p><code>Square</code> is mathematically an "is-a" rectangle, but behaviorally violates the base class's contract — <code>setWidth</code> is supposed to change only the width. Code written and tested against <code>Rectangle</code> silently breaks when handed a <code>Square</code>, exactly what LSP forbids.</p>
<h4>Fix — don't force an inheritance relationship that isn't behaviorally true</h4>
<pre><code>interface Shape { area(): number; }

class Rectangle implements Shape {
  constructor(protected width: number, protected height: number) {}
  area(): number { return this.width * this.height; }
}
class Square implements Shape {
  constructor(private side: number) {}
  area(): number { return this.side ** 2; }
}
</code></pre>
<p>Both implement the same <code>Shape</code> interface but neither inherits mutable setters from the other — there is no shared mutable-state contract to violate.</p>
<h4>Other LSP smells to name in an interview</h4>
<ul>
<li>An override that throws where the base method doesn't (the earlier <code>Penguin.fly()</code> example).</li>
<li>An override returning a narrower/wider type than clients expect, or mutating shared state the base method didn't.</li>
<li>Using <code>instanceof</code> checks on subtypes to special-case behavior — a strong signal the subtype isn't truly substitutable and inheritance is the wrong tool.</li>
</ul>
<p><strong>Practical insight:</strong> LSP is about behavioral subtyping, not structural subtyping — TypeScript's structural type system happily lets <code>Square</code> compile wherever a <code>Rectangle</code>-shaped object is expected if the members match, so the compiler cannot catch LSP violations for you. That's exactly why interviewers like this question: it tests reasoning about contracts and invariants, not type signatures. Treat "I had to override this method to throw/no-op/ignore an argument" as a hard signal to reconsider the hierarchy.</p>`, difficulty: 'hard', tags: ['solid', 'lsp'] },
      { id: 'lld-6', q: 'Interface Segregation Principle — explain with a violation example and its fix in TypeScript.', a: `<p>ISP: clients should not be forced to depend on methods they don't use — prefer several small, role-specific interfaces over one fat one. Violations look like an interface with a grab-bag of methods where many implementers write empty or throwing stubs for methods irrelevant to them.</p>
<h4>Violation</h4>
<pre><code>interface Worker {
  work(): void;
  eat(): void;
  sleep(): void;
}

class HumanWorker implements Worker {
  work() { console.log('coding'); }
  eat() { console.log('lunch break'); }
  sleep() { console.log('resting'); }
}

class RobotWorker implements Worker {
  work() { console.log('welding'); }
  eat() { throw new Error('Robots do not eat'); } // forced, meaningless implementation
  sleep() { throw new Error('Robots do not sleep'); }
}
</code></pre>
<p>Any code accepting a <code>Worker</code> and calling <code>.eat()</code> can now crash at runtime for a <code>RobotWorker</code>, even though nothing in the type system flags it — the interface promised capabilities <code>RobotWorker</code> cannot honor.</p>
<h4>Fix — segregate by role</h4>
<pre><code>interface Workable { work(): void; }
interface Eatable { eat(): void; }
interface Sleepable { sleep(): void; }

class HumanWorker implements Workable, Eatable, Sleepable {
  work() { console.log('coding'); }
  eat() { console.log('lunch break'); }
  sleep() { console.log('resting'); }
}
class RobotWorker implements Workable {
  work() { console.log('welding'); }
}

function assignShift(w: Workable) { w.work(); } // depends only on what it needs
</code></pre>
<p><code>assignShift</code> now depends only on <code>Workable</code>; it can accept a <code>RobotWorker</code> without ever risking a call to a nonexistent capability. Each interface is a promise a class can fully keep.</p>
<p><strong>Frontend-relevant example:</strong> a monolithic <code>ComponentProps</code> interface with 20 optional callback props is an ISP smell at the API-design level — prefer composing smaller prop interfaces (<code>Selectable</code>, <code>Draggable</code>, <code>Editable</code>) so consumers and mocks only deal with what they use. In backend TS code this is also why a giant <code>Repository</code> interface (create/read/update/delete/search/bulkImport) gets split into <code>Readable&lt;T&gt;</code>/<code>Writable&lt;T&gt;</code> — a read-only replica client only needs to implement <code>Readable&lt;T&gt;</code>.</p>`, difficulty: 'medium', tags: ['solid', 'isp'] },
      { id: 'lld-7', q: 'Dependency Inversion Principle — explain with a violation example and its fix in TypeScript.', a: `<p>DIP: high-level modules should not depend on low-level modules — both should depend on abstractions; abstractions should not depend on details, details should depend on abstractions. This is the principle that makes the other four actionable: it's the mechanism by which you swap implementations without touching business logic.</p>
<h4>Violation</h4>
<pre><code>class MySQLDatabase {
  save(order: Order): void { /* mysql-specific code */ }
}

class OrderService { // high-level policy...
  private db = new MySQLDatabase(); // ...depends directly on a low-level detail

  placeOrder(order: Order) {
    // business rules
    this.db.save(order);
  }
}
</code></pre>
<p><code>OrderService</code> encodes business policy (arguably the most important, most-tested code) yet is welded to a specific database driver. Switching to DynamoDB, or unit-testing <code>placeOrder</code> without a real MySQL connection, both require editing <code>OrderService</code> itself.</p>
<h4>Fix — depend on an abstraction, inject the detail</h4>
<pre><code>interface OrderRepository {
  save(order: Order): Promise&lt;void&gt;;
}

class MySQLOrderRepository implements OrderRepository {
  async save(order: Order) { /* mysql-specific code */ }
}
class InMemoryOrderRepository implements OrderRepository { // trivial to swap in for tests
  private store: Order[] = [];
  async save(order: Order) { this.store.push(order); }
}

class OrderService {
  constructor(private repo: OrderRepository) {} // depends on the interface only

  async placeOrder(order: Order) {
    // business rules
    await this.repo.save(order);
  }
}

const service = new OrderService(new MySQLOrderRepository()); // composition root wires it up
</code></pre>
<p>Now <code>OrderService</code> (high-level) and <code>MySQLOrderRepository</code> (low-level) both depend on <code>OrderRepository</code> (the abstraction). Testing <code>placeOrder</code> needs only <code>new OrderService(new InMemoryOrderRepository())</code> — no database, no mocking-framework tricks.</p>
<p><strong>Where this shows up in real TS/Node stacks:</strong> NestJS's constructor-based dependency injection and <code>@Injectable()</code> decorators exist specifically to wire DIP at framework scale; Angular's DI system does the same. Without a framework, a hand-rolled "composition root" — one place, usually near <code>main.ts</code>, that <code>new</code>s up all concrete classes and injects interfaces everywhere else — achieves the same thing.</p>
<p><strong>Practical insight:</strong> DIP is easy to over-apply — wrapping every class behind an interface "just in case" adds indirection with no payoff if there is, and will only ever be, one implementation. Apply it at true seams: things that talk to the outside world (databases, payment gateways, file systems, third-party APIs, the clock, randomness) — those are exactly what you need to fake in tests and are most likely to actually change.</p>`, difficulty: 'hard', tags: ['solid', 'dip'] },
      { id: 'lld-8', q: 'What is the difference between coupling and cohesion, and why do we want low coupling with high cohesion?', a: `<p>Coupling measures how much modules depend on each other's internals; cohesion measures how strongly the responsibilities within a single module belong together. The goal is <strong>low coupling, high cohesion</strong> — modules self-contained internally but interacting through narrow, stable interfaces externally.</p>
<h4>Cohesion example</h4>
<pre><code>// Low cohesion: unrelated responsibilities crammed together
class Utils {
  formatDate(d: Date): string { return ''; }
  calculateTax(amount: number): number { return 0; }
  sendEmail(to: string): void {}
}

// High cohesion: each class does one related set of things
class DateFormatter { formatDate(d: Date): string { return ''; } }
class TaxCalculator { calculateTax(amount: number): number { return 0; } }
class EmailSender { sendEmail(to: string): void {} }
</code></pre>
<h4>Coupling example</h4>
<pre><code>// Tight coupling: OrderService reaches into InventoryService's internals
class OrderService {
  constructor(private inventory: InventoryService) {}
  checkout(order: Order) {
    if (this.inventory.warehouse.shelves[order.sku].count &gt; 0) { /* ... */ } // knows internal structure
  }
}

// Loose coupling: interact through a narrow public method
class OrderService {
  constructor(private inventory: InventoryService) {}
  checkout(order: Order) {
    if (this.inventory.isInStock(order.sku)) { /* ... */ } // internal structure is free to change
  }
}
</code></pre>
<p>Low coupling means <code>InventoryService</code> can change its internal storage (array to Map to a remote service) without touching <code>OrderService</code>. High cohesion means each class is easy to name, test, and reason about because it does one clearly-scoped thing.</p>
<p><strong>How they trade off:</strong> cramming everything into one giant class drives external coupling to zero (nothing to couple to) but tanks cohesion — a "God object" doing everything. Splitting every method into its own class raises cohesion trivially but can explode coupling, since everything now has to wire together many tiny pieces. SOLID, especially SRP and DIP, is essentially a recipe for the sweet spot: cohesive units connected through abstract interfaces.</p>
<p><strong>Interview tip:</strong> when asked "is this good design," coupling/cohesion is often the fastest lens — ask "if I change file A, how many other files does the compiler force me to touch?" (coupling) and "can I describe what this class does in one sentence without using the word 'and'?" (cohesion).</p>`, difficulty: 'easy', tags: ['coupling', 'cohesion', 'fundamentals'] },
      { id: 'lld-9', q: 'How do DRY, KISS, and YAGNI apply in practice, and how can they conflict with each other?', a: `<p>These three principles work together and can conflict — good engineering judgment is knowing which one dominates in a given situation.</p>
<h4>DRY — Don't Repeat Yourself</h4>
<p>Every piece of knowledge should have a single, unambiguous representation in a system. This is about duplicated <em>knowledge/logic</em>, not duplicated <em>text</em> — two functions with similar-looking code representing unrelated business rules should stay separate (the "DRY trap": forcing a shared abstraction onto coincidentally-similar code, later pulled apart with flags when the rules diverge).</p>
<pre><code>// Bad: tax rate knowledge duplicated in two places, will drift
function usInvoiceTotal(amount: number) { return amount * 1.0725; }
function usReceiptTotal(amount: number) { return amount * 1.0725; }

// Good: single source of truth
const US_SALES_TAX_RATE = 0.0725;
function withTax(amount: number) { return amount * (1 + US_SALES_TAX_RATE); }
</code></pre>
<h4>KISS — Keep It Simple, Stupid</h4>
<p>Prefer the simplest design that correctly solves the actual problem. Reaching for a generic rules-engine/plugin architecture to implement three fixed discount types is over-engineering — a <code>switch</code> or a small lookup map of three functions is simpler, equally correct, and far easier to onboard a new engineer to.</p>
<h4>YAGNI — You Aren't Gonna Need It</h4>
<p>Don't build for a hypothetical future requirement ("we might need multi-currency someday" → don't add a <code>Currency</code> abstraction layer today). Speculative flexibility has a real, ongoing cost — more code to read, test, and maintain — paid immediately for a benefit that may never materialize, and when the real requirement shows up it rarely matches the shape you guessed.</p>
<h4>How they interact</h4>
<p>DRY can fight KISS: deduplicating two superficially similar 5-line functions into one configurable 30-line function is often a net loss in simplicity — duplication is frequently cheaper than the wrong abstraction. YAGNI keeps DIP/OCP honest: inject an abstraction (interface) at a seam only once you have evidence of variation (two real implementations, or a near-term concrete need), not preemptively for every class.</p>
<p><strong>Interview signal:</strong> the strongest answer isn't reciting definitions — it's a concrete example where you deliberately did <em>not</em> apply one of these (e.g. left two similar-looking blocks duplicated because unifying them would create a false shared abstraction the two callers were likely to evolve away from each other).</p>`, difficulty: 'easy', tags: ['dry', 'kiss', 'yagni'] },
      { id: 'lld-10', q: '"Program to an interface, not an implementation" — what does this mean in TypeScript, and why does it matter?', a: `<p>This means callers should depend on <em>what</em> an object can do (its contract), never on <em>how</em> it does it (concrete class, internal fields, or a specific library). In TypeScript this is usually an <code>interface</code> or abstract class, but it's equally achievable with a structurally-compatible plain object type, since TS uses structural typing.</p>
<pre><code>// Programming to an implementation — brittle
class StripeClient {
  chargeCard(cents: number): Promise&lt;string&gt; { return Promise.resolve('ch_123'); }
}
class CheckoutService {
  constructor(private stripe: StripeClient) {} // tied to Stripe's exact shape
  async pay(cents: number) { return this.stripe.chargeCard(cents); }
}

// Programming to an interface — flexible
interface PaymentProvider {
  charge(cents: number): Promise&lt;string&gt;;
}
class StripeProvider implements PaymentProvider {
  charge(cents: number) { return Promise.resolve('ch_123'); }
}
class RazorpayProvider implements PaymentProvider {
  charge(cents: number) { return Promise.resolve('rzp_456'); }
}
class CheckoutService {
  constructor(private provider: PaymentProvider) {}
  async pay(cents: number) { return this.provider.charge(cents); }
}
</code></pre>
<p>Because TypeScript's type system is structural (duck typing with static checks), <code>StripeProvider</code> doesn't even need to explicitly <code>implements PaymentProvider</code> — any object with a matching <code>charge(cents: number): Promise&lt;string&gt;</code> method satisfies the type. This makes interfaces in TS especially cheap to introduce: you're not asking every implementer to opt in via inheritance, just to match a shape.</p>
<h4>Why it matters</h4>
<ul>
<li><strong>Testability:</strong> swap in a <code>FakePaymentProvider</code> in tests with zero mocking-library overhead.</li>
<li><strong>Substitutability:</strong> add a new payment provider without touching <code>CheckoutService</code> (OCP + DIP working together).</li>
<li><strong>Decoupled release cycles:</strong> the interface can live in a shared package while implementations evolve independently, which matters once teams or services split.</li>
</ul>
<p><strong>Caveat:</strong> don't create an interface for every class reflexively — with exactly one implementation and no plausible second one or test-double need, the interface is pure ceremony (YAGNI). Rule of thumb: introduce the interface at the boundary where you inject a dependency (constructor parameter), not around every internal helper class.</p>`, difficulty: 'medium', tags: ['interfaces', 'abstraction'] },
      { id: 'lld-11', q: 'What is the Law of Demeter (principle of least knowledge)? Give a violation and its fix.', a: `<p>The Law of Demeter ("don't talk to strangers") says a method should only call methods on: itself, its own fields, objects passed as parameters, or objects it creates directly — not on objects returned by any of those. Chains like <code>a.getB().getC().getD()</code> are the classic smell ("train wreck" code) because the caller now depends on the entire chain of internal structure of <code>B</code>, <code>C</code>, and <code>D</code>.</p>
<h4>Violation</h4>
<pre><code>class Wallet { constructor(public balance: number) {} }
class Customer { constructor(public wallet: Wallet) {} }
class Order {
  constructor(private customer: Customer) {}
  charge(amount: number) {
    if (this.customer.wallet.balance &gt;= amount) { // reaches through Customer into Wallet
      this.customer.wallet.balance -= amount;
    } else {
      throw new Error('Insufficient funds');
    }
  }
}
</code></pre>
<p><code>Order</code> now knows that <code>Customer</code> has a <code>wallet</code>, and that <code>Wallet</code> stores a raw <code>balance</code> number. If <code>Wallet</code> changes to track balance in cents via a private field with a <code>getBalanceCents()</code> method, or <code>Customer</code> starts supporting multiple wallets, <code>Order</code> breaks even though it has nothing conceptually to do with wallet internals.</p>
<h4>Fix — tell, don't ask</h4>
<pre><code>class Wallet {
  #balance: number;
  constructor(balance: number) { this.#balance = balance; }
  canAfford(amount: number): boolean { return this.#balance &gt;= amount; }
  debit(amount: number): void {
    if (!this.canAfford(amount)) throw new Error('Insufficient funds');
    this.#balance -= amount;
  }
}
class Customer {
  constructor(private wallet: Wallet) {}
  pay(amount: number): void { this.wallet.debit(amount); } // Customer exposes intent, not structure
}
class Order {
  constructor(private customer: Customer) {}
  charge(amount: number) {
    this.customer.pay(amount); // Order only talks to its direct collaborator
  }
}
</code></pre>
<p>Each object now exposes behavior ("pay", "debit") instead of letting callers reach in and manipulate state directly ("tell, don't ask"). <code>Order</code> no longer knows a <code>Wallet</code> exists at all.</p>
<p><strong>Practical nuance:</strong> the Law of Demeter is about avoiding coupling to <em>structure</em>, not banning method chaining outright — fluent builder chains (<code>queryBuilder.where(...).orderBy(...).limit(...)</code>) are fine because each call returns the same object (or a same-type wrapper) by design, not a different collaborator's internals. The smell is specifically chains that cross ownership boundaries into objects you don't conceptually own.</p>`, difficulty: 'medium', tags: ['law-of-demeter', 'coupling'] }
    ]},
    { title: 'Creational Design Patterns', questions: [
      { id: 'lld-12', q: 'Singleton pattern: thread-safety, why it is often considered an anti-pattern, and module-scope singletons in JS.', a: `<p>Singleton ensures a class has exactly one instance and provides a global access point to it.</p>
<h4>Classic implementation</h4>
<pre><code>class ConfigManager {
  private static instance: ConfigManager;
  private config: Record&lt;string, string&gt; = {};

  private constructor() { /* load config */ }

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  get(key: string): string | undefined { return this.config[key]; }
}

const cfg = ConfigManager.getInstance();
</code></pre>
<h4>Thread-safety notes</h4>
<p>In multi-threaded languages (Java, C++), naive lazy initialization like above is a race: two threads can both see <code>!instance</code> as true and construct two objects, requiring double-checked locking or eager static initialization. JavaScript's main thread is single-threaded and run-to-completion (no preemption mid-function), so this exact race cannot happen in browser JS or a single Node process — but it's worth knowing this is a real concern in Node's <code>worker_threads</code> (each worker has its own heap, so "singleton" only holds within one thread) and in multi-process deployments (PM2 cluster mode, multiple Lambda containers) where "singleton" really means "one per process," not "one for the whole system." A true cross-process singleton (e.g. "only one instance of this lock exists") needs an external coordinator — Redis, Zookeeper, or a DB row with a unique constraint.</p>
<h4>Why it's often an anti-pattern</h4>
<ul>
<li><strong>Hidden dependencies:</strong> any code can call <code>ConfigManager.getInstance()</code> without declaring it in a constructor, so dependencies aren't visible in a class's public API — it violates DIP by coupling to a concrete global instead of an injected abstraction.</li>
<li><strong>Testing pain:</strong> global mutable state persists across tests unless manually reset, causing order-dependent test failures.</li>
<li><strong>Hard to substitute:</strong> can't easily swap in a fake for one test without a reset hook or DI seam.</li>
</ul>
<h4>Module-scope singletons in JS/TS</h4>
<p>Because Node/ESM caches modules by resolved path, a module's top-level state is already a singleton without any class boilerplate:</p>
<pre><code>// db.ts
let connection: Connection | null = null;
export function getConnection(): Connection {
  if (!connection) connection = createConnection();
  return connection;
}
</code></pre>
<p>Every importer gets the same <code>connection</code> — this is the idiomatic JS/TS singleton, simpler than a class with a static field.</p>
<p><strong>When to actually use it:</strong> genuinely single, expensive, stateless-ish resources — a DB connection pool, a logger, an in-memory cache client. Prefer passing it via dependency injection (constructor params, React Context, a DI container) rather than importing the module everywhere, so tests can substitute a fake.</p>`, difficulty: 'medium', tags: ['singleton', 'creational'] },
      { id: 'lld-13', q: 'Factory Method vs Abstract Factory — what is the difference, and when would you actually use each in JS/TS?', a: `<p>Both hide <code>new</code> behind a method, but solve different problems.</p>
<h4>Factory Method — one product, subclass or function decides which variant</h4>
<pre><code>interface Notification { send(message: string): void; }
class EmailNotification implements Notification {
  send(message: string) { console.log('Email:', message); }
}
class SMSNotification implements Notification {
  send(message: string) { console.log('SMS:', message); }
}

abstract class NotifierApp {
  abstract createNotification(): Notification; // factory method — subclass decides

  notifyUser(message: string) {
    const notification = this.createNotification();
    notification.send(message);
  }
}
class EmailApp extends NotifierApp {
  createNotification(): Notification { return new EmailNotification(); }
}
</code></pre>
<p>Or, more commonly in TS without inheritance, a plain factory function:</p>
<pre><code>function createNotification(type: 'email' | 'sms'): Notification {
  return type === 'email' ? new EmailNotification() : new SMSNotification();
}
</code></pre>
<h4>Abstract Factory — families of related products</h4>
<p>Used when you need to create multiple related objects that must be consistent with each other (e.g. "Windows-family" widgets vs "Mac-family" widgets, or UI theme components):</p>
<pre><code>interface Button { render(): string; }
interface Checkbox { render(): string; }

interface UIFactory {
  createButton(): Button;
  createCheckbox(): Checkbox;
}

class DarkThemeFactory implements UIFactory {
  createButton(): Button { return { render: () =&gt; 'dark-button' }; }
  createCheckbox(): Checkbox { return { render: () =&gt; 'dark-checkbox' }; }
}
class LightThemeFactory implements UIFactory {
  createButton(): Button { return { render: () =&gt; 'light-button' }; }
  createCheckbox(): Checkbox { return { render: () =&gt; 'light-checkbox' }; }
}

function renderForm(factory: UIFactory) {
  return [factory.createButton().render(), factory.createCheckbox().render()];
}
</code></pre>
<p>Swapping <code>DarkThemeFactory</code> for <code>LightThemeFactory</code> guarantees every widget in the form matches the same theme — you can never accidentally mix a dark button with a light checkbox, which is the whole point.</p>
<h4>When to actually use these in JS/TS</h4>
<p>Full class-based Factory Method/Abstract Factory hierarchies are rare in idiomatic TS — a plain factory function or an object literal lookup map (<code>{ email: () =&gt; new EmailNotification(), sms: () =&gt; new SMSNotification() }</code>) usually does the job with less ceremony. Reach for the formal pattern when you have genuinely swappable <em>families</em> of related objects (theming systems, cross-platform component libraries, multi-tenant strategy sets) where consistency across the family matters, not just "I want to hide a constructor call."</p>`, difficulty: 'medium', tags: ['factory', 'creational'] },
      { id: 'lld-14', q: 'Builder pattern — how do you design a fluent builder API in TypeScript, and when is it worth it?', a: `<p>Builder separates the construction of a complex object from its representation, useful when an object has many optional parameters or must be built in valid stages — avoiding "telescoping constructors" (<code>new Pizza(size, crust, cheese, undefined, true, false, ...)</code>).</p>
<h4>Fluent builder in TS</h4>
<pre><code>class HttpRequestBuilder {
  private method: string = 'GET';
  private headers: Record&lt;string, string&gt; = {};
  private body?: string;
  private urlValue: string;

  constructor(url: string) { this.urlValue = url; }

  setMethod(method: string): this { this.method = method; return this; }
  setHeader(key: string, value: string): this { this.headers[key] = value; return this; }
  setBody(body: string): this { this.body = body; return this; }

  build(): Request {
    return new Request(this.urlValue, {
      method: this.method,
      headers: this.headers,
      body: this.body,
    });
  }
}

const req = new HttpRequestBuilder('/api/orders')
  .setMethod('POST')
  .setHeader('Content-Type', 'application/json')
  .setBody(JSON.stringify({ item: 'book' }))
  .build();
</code></pre>
<p>Each method returns <code>this</code>, enabling chaining; <code>build()</code> is the single point where the final, validated object is produced — a good place to enforce invariants (e.g. throw if <code>POST</code> was chosen with no body).</p>
<h4>Enforcing required fields at compile time (advanced)</h4>
<p>A plain builder still lets you call <code>.build()</code> before setting required fields. A typestate/stepwise builder encodes required steps in the type system so it won't compile if a step is skipped — each method returns a builder typed with the next allowed step. This is common in generated SDK/query-builder code but adds real complexity, so it's usually reserved for library authors rather than everyday app code.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Reach for a builder when an object has 4+ optional configuration fields and construction has meaningful validation logic (query builders like Knex/Prisma's fluent API, test-data builders, complex HTTP client configuration). For an object with 2-3 fields, a plain options object (<code>{ method, headers, body }</code>) is simpler and equally readable — don't build a fluent API just to look clever; use it when it genuinely improves readability at call sites, especially where steps are conditional or ordered.</p>`, difficulty: 'medium', tags: ['builder', 'creational'] },
      { id: 'lld-15', q: 'Prototype pattern — how does it relate to JavaScript\'s object model, and when would you use it?', a: `<p>Prototype creates new objects by cloning an existing instance ("prototype") rather than instantiating a class from scratch — useful when object creation is expensive (deep config, computed defaults) or when you want a copy with a few overridden fields.</p>
<h4>JS's built-in prototype support</h4>
<p>JavaScript's object model is literally prototype-based — every object has an internal <code>[[Prototype]]</code> link, and <code>Object.create(proto)</code> is the native Prototype pattern:</p>
<pre><code>const carPrototype = {
  wheels: 4,
  describe() { return \`\${this.make} with \${this.wheels} wheels\`; }
};

const myCar = Object.create(carPrototype);
myCar.make = 'Toyota';
console.log(myCar.describe()); // 'Toyota with 4 wheels' — wheels inherited, not copied
</code></pre>
<h4>Explicit clone-based prototype (more common in app code)</h4>
<pre><code>interface Cloneable&lt;T&gt; { clone(): T; }

class Enemy implements Cloneable&lt;Enemy&gt; {
  constructor(
    public type: string,
    public health: number,
    public position: { x: number; y: number }
  ) {}

  clone(): Enemy {
    // structuredClone (or a manual deep copy) avoids shared-reference bugs
    return new Enemy(this.type, this.health, { ...this.position });
  }
}

const template = new Enemy('goblin', 100, { x: 0, y: 0 });
const spawned = template.clone();
spawned.position.x = 50; // does not mutate template.position
</code></pre>
<p>The key correctness detail: <code>clone()</code> must deep-copy mutable nested fields (like <code>position</code>), or two "independent" clones will share the same object reference and mutate each other — a classic bug. <code>structuredClone()</code> (native since Node 17/modern browsers) or a library like <code>lodash.cloneDeep</code> handles this generically.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Game entity spawning (many enemies from one template), cloning a default form-state object before editing, duplicating a complex configuration object with a few fields tweaked (<code>{ ...defaultConfig, timeout: 5000 }</code> is a shallow, everyday version of this pattern), or Redux-style state updates that always copy-then-modify rather than mutate. In practice, plain object spread/<code>structuredClone</code> covers most "prototype" needs in JS — a formal <code>Cloneable</code> interface earns its keep only when cloning logic is non-trivial (e.g. must reset certain fields, deep-clone selectively).</p>`, difficulty: 'easy', tags: ['prototype', 'creational'] }
    ]},
    { title: 'Structural Design Patterns', questions: [
      { id: 'lld-16', q: 'Adapter pattern — explain with an example, and when do you actually reach for it in JS/TS?', a: `<p>Adapter converts the interface of one class into another interface clients expect, letting incompatible interfaces work together without modifying either side.</p>
<h4>Example: normalizing a third-party payment SDK</h4>
<pre><code>// Third-party SDK with its own shape — you cannot change this code
class LegacyPaypalSDK {
  makePayment(amountInDollars: number, payerEmail: string): { success: boolean } {
    return { success: true };
  }
}

// Your app's target interface
interface PaymentProcessor {
  pay(amountCents: number, customerId: string): boolean;
}

// Adapter bridges the mismatch: different units (cents vs dollars),
// different parameter meaning (email vs customerId), different method name
class PaypalAdapter implements PaymentProcessor {
  constructor(private paypal: LegacyPaypalSDK) {}

  pay(amountCents: number, customerId: string): boolean {
    const result = this.paypal.makePayment(amountCents / 100, customerId);
    return result.success;
  }
}

function checkout(processor: PaymentProcessor) {
  processor.pay(2500, 'user@example.com');
}
checkout(new PaypalAdapter(new LegacyPaypalSDK()));
</code></pre>
<p><code>checkout</code> only knows about <code>PaymentProcessor</code>; it never needs to know Paypal's SDK exists, uses dollars, or is keyed by email. Add Stripe or Razorpay later by writing one more adapter — <code>checkout</code> never changes.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Wrapping third-party libraries/SDKs (payment gateways, analytics SDKs, cloud storage clients) behind your own interface so a vendor swap touches one adapter file instead of every call site; normalizing inconsistent legacy API responses to a consistent internal shape; and adapting between old and new versions of your own internal API during a migration. Practically indistinguishable from applying DIP at a third-party boundary — "adapter" is just the name for the DIP wrapper when the mismatch is about API shape rather than swappability.</p>`, difficulty: 'easy', tags: ['adapter', 'structural'] },
      { id: 'lld-17', q: 'Decorator pattern — implement one in TS, and relate it to NestJS interceptors and React HOCs.', a: `<p>Decorator attaches additional behavior to an object dynamically by wrapping it in another object with the same interface — an alternative to subclassing for adding responsibilities, and composable (decorators can wrap decorators).</p>
<h4>Classic example: layering behavior around a data source</h4>
<pre><code>interface DataSource {
  read(): string;
  write(data: string): void;
}

class FileDataSource implements DataSource {
  private content = '';
  read() { return this.content; }
  write(data: string) { this.content = data; }
}

abstract class DataSourceDecorator implements DataSource {
  constructor(protected wrappee: DataSource) {}
  read(): string { return this.wrappee.read(); }
  write(data: string): void { this.wrappee.write(data); }
}

class EncryptionDecorator extends DataSourceDecorator {
  write(data: string) { super.write(this.encrypt(data)); }
  read() { return this.decrypt(super.read()); }
  private encrypt(d: string) { return Buffer.from(d).toString('base64'); }
  private decrypt(d: string) { return Buffer.from(d, 'base64').toString('utf8'); }
}

class CompressionDecorator extends DataSourceDecorator {
  write(data: string) { super.write(\`compressed(\${data})\`); }
}

const source = new EncryptionDecorator(new CompressionDecorator(new FileDataSource()));
source.write('secret'); // encrypt, then compress — order of wrapping matters
</code></pre>
<p>Each decorator only knows about the <code>DataSource</code> interface, so any number can be stacked in any order (order affects the pipeline result, as in real middleware stacks) without an exponential subclass explosion (<code>EncryptedCompressedFileSource</code>, <code>CompressedEncryptedFileSource</code>, ...).</p>
<h4>Real-world relation: NestJS interceptors and React HOCs</h4>
<p>NestJS's <code>@UseInterceptors()</code> is literally the Decorator pattern applied to request handling — each interceptor wraps the handler call, can run logic before/after (logging, caching, transforming the response, timing), and interceptors compose in the order they're declared, just like the nested decorators above:</p>
<pre><code>@UseInterceptors(LoggingInterceptor, CacheInterceptor)
@Get(':id')
findOne(@Param('id') id: string) { /* ... */ }
</code></pre>
<p>A React Higher-Order Component is the same idea for components: <code>withAuth(withLogging(MyComponent))</code> wraps <code>MyComponent</code> in layers that each add behavior (redirect if unauthenticated, log renders) while preserving the same prop-in/element-out interface. Hooks have largely replaced HOCs in React for this reason, but the underlying pattern — same-interface wrapping to add cross-cutting behavior — is identical, and it's exactly how Express/Koa middleware chains and Redux middleware (<code>applyMiddleware(logger, thunk)</code>) work too.</p>
<p><strong>Practical insight:</strong> the interview signal here is recognizing that Decorator, middleware chains, and interceptors are the same structural idea at different layers of a stack — an interviewer who asks "how would you add caching to this without touching the service" is really asking for a decorator, whether or not they use that word.</p>`, difficulty: 'hard', tags: ['decorator', 'structural', 'nestjs'] },
      { id: 'lld-18', q: 'Facade pattern — explain with an example, and distinguish it from Adapter.', a: `<p>Facade provides a single, simplified interface to a complex subsystem of many interacting classes, without hiding the subsystem entirely (callers can still reach the subsystem directly if needed).</p>
<h4>Example: video conversion subsystem</h4>
<pre><code>class VideoDecoder { decode(file: string) { return 'raw-frames'; } }
class AudioExtractor { extract(file: string) { return 'raw-audio'; } }
class Compressor { compress(data: string, codec: string) { return \`compressed(\${data},\${codec})\`; } }
class Muxer { combine(video: string, audio: string) { return \`\${video}+\${audio}\`; } }

class VideoConverterFacade {
  private decoder = new VideoDecoder();
  private audioExtractor = new AudioExtractor();
  private compressor = new Compressor();
  private muxer = new Muxer();

  convert(file: string, codec: string): string {
    const frames = this.decoder.decode(file);
    const audio = this.audioExtractor.extract(file);
    const compressedVideo = this.compressor.compress(frames, codec);
    return this.muxer.combine(compressedVideo, audio);
  }
}

const output = new VideoConverterFacade().convert('input.mov', 'h264'); // one call, four subsystems
</code></pre>
<p>Callers who just want "convert this file" call one method instead of learning and correctly sequencing four subsystem classes.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Wrapping a verbose third-party SDK (e.g. AWS SDK's multi-step S3 multipart upload) behind one <code>uploadLargeFile()</code> function; providing a simplified app-level API over several internal services (an <code>OrderFacade</code> that coordinates inventory, payment, and shipping services for a single "place order" call); and simplifying browser APIs (a geolocation facade wrapping permission requests, timeouts, and fallbacks behind one <code>getUserLocation()</code> promise). The key difference from Adapter: Adapter makes an incompatible interface compatible; Facade makes a complex-but-already-compatible set of interfaces simple. It's the pattern behind almost every well-designed SDK's "convenience method."</p>`, difficulty: 'easy', tags: ['facade', 'structural'] },
      { id: 'lld-19', q: 'Proxy pattern — explain the variants, implement one, and relate it to JavaScript\'s native Proxy object.', a: `<p>Proxy provides a surrogate/placeholder for another object, controlling access to it — the proxy implements the same interface as the real object so callers can't tell the difference, but it can add checks, caching, lazy loading, or logging around every call.</p>
<h4>Common proxy variants</h4>
<ul>
<li><strong>Virtual proxy:</strong> defers creating an expensive object until it's actually needed (lazy loading).</li>
<li><strong>Protection proxy:</strong> checks permissions before delegating.</li>
<li><strong>Caching proxy:</strong> caches results of expensive calls.</li>
<li><strong>Logging/remote proxy:</strong> logs calls, or represents an object living in another process/server.</li>
</ul>
<h4>Class-based example: caching proxy over an expensive API client</h4>
<pre><code>interface ImageService { fetchImage(id: string): Promise&lt;Buffer&gt;; }

class RealImageService implements ImageService {
  async fetchImage(id: string): Promise&lt;Buffer&gt; {
    console.log('hitting network for', id);
    return Buffer.from('...');
  }
}

class CachingImageProxy implements ImageService {
  private cache = new Map&lt;string, Buffer&gt;();
  constructor(private real: ImageService) {}

  async fetchImage(id: string): Promise&lt;Buffer&gt; {
    if (this.cache.has(id)) return this.cache.get(id)!;
    const data = await this.real.fetchImage(id);
    this.cache.set(id, data);
    return data;
  }
}
</code></pre>
<h4>JS's native Proxy object — a language-level version of this pattern</h4>
<pre><code>const target = { balance: 100 };
const guarded = new Proxy(target, {
  get(obj, prop) {
    console.log('read', String(prop));
    return Reflect.get(obj, prop);
  },
  set(obj, prop, value) {
    if (prop === 'balance' &amp;&amp; typeof value === 'number' &amp;&amp; value &lt; 0) {
      throw new Error('Balance cannot go negative');
    }
    return Reflect.set(obj, prop, value);
  }
});
guarded.balance = -50; // throws — intercepted before mutation happens
</code></pre>
<p>JS's <code>Proxy</code> intercepts fundamental operations (get, set, has, deleteProperty, apply) via traps, which is exactly the structural-pattern idea generalized to the language level — Vue 3's reactivity system and MobX's observables are built on this: every property read/write on reactive state goes through a <code>Proxy</code> trap that tracks dependencies and triggers re-renders.</p>
<p><strong>When to actually use this in JS/TS:</strong> class-based proxies for caching/lazy-loading/access-control around services (very common in DI containers and repository layers); native <code>Proxy</code> for validation objects, reactive state libraries, or intercepting property access on objects you don't own (e.g. logging all accesses to a config object for debugging).</p>`, difficulty: 'medium', tags: ['proxy', 'structural'] },
      { id: 'lld-20', q: 'Composite pattern — implement one, and explain how React\'s component tree is an instance of it.', a: `<p>Composite lets you treat individual objects and compositions of objects uniformly through a shared interface, typically to model part-whole tree structures (filesystems, UI trees, org charts) so client code doesn't need to distinguish a leaf from a branch.</p>
<h4>Example: a filesystem tree</h4>
<pre><code>interface FileSystemNode {
  getSize(): number;
  print(indent?: string): void;
}

class FileNode implements FileSystemNode {
  constructor(private name: string, private size: number) {}
  getSize(): number { return this.size; }
  print(indent = ''): void { console.log(\`\${indent}\${this.name} (\${this.size}b)\`); }
}

class FolderNode implements FileSystemNode {
  private children: FileSystemNode[] = [];
  constructor(private name: string) {}

  add(child: FileSystemNode): void { this.children.push(child); }

  getSize(): number {
    return this.children.reduce((sum, c) =&gt; sum + c.getSize(), 0); // recurse uniformly
  }
  print(indent = ''): void {
    console.log(\`\${indent}\${this.name}/\`);
    this.children.forEach(c =&gt; c.print(indent + '  '));
  }
}

const root = new FolderNode('src');
const utils = new FolderNode('utils');
utils.add(new FileNode('math.ts', 400));
root.add(utils);
root.add(new FileNode('index.ts', 1200));
console.log(root.getSize()); // 1600 — caller never checks "is this a file or folder?"
</code></pre>
<p>Both <code>FileNode</code> (leaf) and <code>FolderNode</code> (composite) implement <code>FileSystemNode</code>; calling code (<code>getSize</code>, <code>print</code>) works identically on either without type-checking, and the recursion is entirely internal to <code>FolderNode</code>.</p>
<h4>React component trees are Composite in production</h4>
<p>React's element tree is a textbook Composite: a <code>&lt;div&gt;</code> (leaf-ish, renders to DOM) and a custom component like <code>&lt;UserCard&gt;</code> (composite, renders other elements) both satisfy the same <code>ReactNode</code>/<code>JSX.Element</code> contract — rendering can be invoked uniformly on the whole tree without React's reconciler caring whether a node is a primitive host element or a composite user-defined component. This is precisely why <code>props.children</code> works generically: any component can nest any other component or plain element, and the parent doesn't need to special-case leaves vs. containers. The DOM itself (the <code>Node</code> base type shared by <code>Element</code> and <code>Text</code>) is the same pattern one level down.</p>
<p><strong>When to actually use this in JS/TS:</strong> any recursive part-whole domain — nested comment threads, org charts, menu/nav trees with submenus, nested form field groups (a <code>FieldGroup</code> containing <code>Field</code>s and other <code>FieldGroup</code>s for validation aggregation). The tell that you need Composite: client code has, or would need, an <code>if (isLeaf) ... else ...</code> branch to recurse — pushing that branch into a shared interface's method is the refactor.</p>
<p><strong>Interview insight:</strong> when asked to design nested comments or a file explorer, naming this pattern explicitly and drawing the parallel to React's own children model is a strong senior signal — it shows you recognize the pattern in tools you already use daily, not just in textbook diagrams.</p>`, difficulty: 'hard', tags: ['composite', 'structural', 'react'] },
      { id: 'lld-21', q: 'Flyweight pattern — what problem does it solve, and where is it relevant in frontend/JS work?', a: `<p>Flyweight minimizes memory usage by sharing as much data as possible between many similar objects, splitting object state into <strong>intrinsic</strong> (shared, immutable, context-independent — e.g. a character glyph's shape, a tree species' texture/mesh) and <strong>extrinsic</strong> (unique per instance, passed in at use time — e.g. position, color tint).</p>
<h4>Example: rendering thousands of trees in a game/map</h4>
<pre><code>interface TreeType { name: string; texture: string; } // intrinsic, shared

class TreeTypeFactory {
  private static cache = new Map&lt;string, TreeType&gt;();

  static get(name: string, texture: string): TreeType {
    const key = \`\${name}:\${texture}\`;
    if (!this.cache.has(key)) {
      this.cache.set(key, { name, texture }); // created once, reused by all trees of this species
    }
    return this.cache.get(key)!;
  }
}

class Tree { // extrinsic state only: position is unique per tree
  constructor(private x: number, private y: number, private type: TreeType) {}
  render() { console.log(\`\${this.type.name} at (\${this.x},\${this.y}) using \${this.type.texture}\`); }
}

const oak = TreeTypeFactory.get('oak', 'oak.png');
const forest: Tree[] = Array.from({ length: 100000 }, (_, i) =&gt; new Tree(i, i * 2, oak));
// 100,000 Tree objects share exactly one TreeType instance instead of 100,000 copies of texture data
</code></pre>
<p>Without sharing, 100,000 trees each holding their own copy of texture/mesh data would be enormous; with Flyweight, only position (a few bytes) is per-instance.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Rare in typical web app code because JS objects are cheap and the engine already does structural sharing/string interning under the hood, but it's directly relevant to: rendering large canvas/WebGL scenes (particle systems, tile-based maps — thousands of sprites sharing one texture atlas entry), a text editor's character/glyph model, or a large virtualized list where row "type" metadata (column config, renderer function) is shared across all rows and only row data varies. The practical version most frontend engineers reach for is simpler than the formal pattern: memoizing/sharing a config or style object reference instead of creating a new one per list item, which avoids both memory bloat and unnecessary re-renders in frameworks that do reference-equality checks (<code>React.memo</code>, <code>Object.is</code>).</p>`, difficulty: 'easy', tags: ['flyweight', 'structural'] }
    ]},
    { title: 'Behavioral Design Patterns', questions: [
      { id: 'lld-22', q: 'Observer pattern — implement a typed EventEmitter in TypeScript, and relate it to pub/sub and React state libraries.', a: `<p>Observer defines a one-to-many dependency: when a subject's state changes, all registered observers are notified automatically. It decouples the subject (doesn't know what observers do with the notification) from observers (don't know how the subject decides to notify).</p>
<h4>Typed EventEmitter in TS</h4>
<pre><code>type EventMap = Record&lt;string, unknown[]&gt;;

class TypedEventEmitter&lt;T extends EventMap&gt; {
  private listeners: { [K in keyof T]?: Array&lt;(...args: T[K]) =&gt; void&gt; } = {};

  on&lt;K extends keyof T&gt;(event: K, handler: (...args: T[K]) =&gt; void): () =&gt; void {
    (this.listeners[event] ??= []).push(handler);
    return () =&gt; this.off(event, handler); // return an unsubscribe function
  }

  off&lt;K extends keyof T&gt;(event: K, handler: (...args: T[K]) =&gt; void): void {
    this.listeners[event] = this.listeners[event]?.filter(h =&gt; h !== handler);
  }

  emit&lt;K extends keyof T&gt;(event: K, ...args: T[K]): void {
    this.listeners[event]?.forEach(handler =&gt; handler(...args));
  }
}

interface OrderEvents {
  placed: [orderId: string, total: number];
  cancelled: [orderId: string];
}

const bus = new TypedEventEmitter&lt;OrderEvents&gt;();
const unsubscribe = bus.on('placed', (orderId, total) =&gt; console.log(orderId, total)); // fully typed args
bus.emit('placed', 'ord_1', 99.5);
unsubscribe();
</code></pre>
<p>The generic <code>EventMap</code> gives compile-time safety: calling <code>bus.emit('placed', 'x')</code> missing the <code>total</code> arg is a type error, and typo'd event names don't compile — a real improvement over Node's untyped <code>EventEmitter</code>.</p>
<h4>Relation to pub/sub and React state libraries</h4>
<p>Observer and pub/sub are close cousins: classic Observer has subjects hold direct references to observers, while pub/sub usually adds a broker/event bus in between so publishers and subscribers never reference each other directly (as in the <code>TypedEventEmitter</code> above, or Redis Pub/Sub, or a message queue). React state libraries are Observer under the hood: Redux's <code>store.subscribe(listener)</code> notifies every subscriber on each <code>dispatch</code>; Zustand and Jotai's atoms notify only the components that read the specific slice that changed (a more granular, per-key Observer); React's own <code>useSyncExternalStore</code> is the sanctioned way to subscribe a component to any external Observer-based store safely under concurrent rendering.</p>
<p><strong>When to actually use this in JS/TS:</strong> decoupling cross-cutting concerns (analytics, logging, cache invalidation) from the code that triggers them; building any pub/sub feature (chat presence, notification fan-out, WebSocket message routing); and any time multiple parts of a UI need to react to one piece of changing state without polling.</p>`, difficulty: 'medium', tags: ['observer', 'behavioral', 'pubsub'] },
      { id: 'lld-23', q: 'Strategy pattern — how does it replace conditional logic? Show a payment/pricing example.', a: `<p>Strategy defines a family of interchangeable algorithms, encapsulates each one, and lets the algorithm vary independently of the client using it — the direct fix for OCP-violating conditional chains.</p>
<h4>Violation: conditional pricing logic</h4>
<pre><code>function calculatePrice(basePrice: number, customerType: 'regular' | 'premium' | 'vip'): number {
  if (customerType === 'regular') return basePrice;
  if (customerType === 'premium') return basePrice * 0.9;
  if (customerType === 'vip') return basePrice * 0.8;
  throw new Error('Unknown customer type'); // grows with every new tier
}
</code></pre>
<h4>Fix — Strategy pattern</h4>
<pre><code>interface PricingStrategy {
  calculate(basePrice: number): number;
}

class RegularPricing implements PricingStrategy {
  calculate(basePrice: number) { return basePrice; }
}
class PremiumPricing implements PricingStrategy {
  calculate(basePrice: number) { return basePrice * 0.9; }
}
class VipPricing implements PricingStrategy {
  calculate(basePrice: number) { return basePrice * 0.8; }
}

class PriceCalculator {
  constructor(private strategy: PricingStrategy) {}
  setStrategy(strategy: PricingStrategy) { this.strategy = strategy; } // swap at runtime
  getPrice(basePrice: number): number { return this.strategy.calculate(basePrice); }
}

const calculator = new PriceCalculator(new VipPricing());
calculator.getPrice(100); // 80
</code></pre>
<p>Adding a "Black Friday" strategy means writing one new class — <code>PriceCalculator</code> and existing strategies are untouched.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Payment processing (route to Stripe/Razorpay/PayPal strategy objects), sorting/validation rules chosen at runtime, discount/pricing engines, and authentication strategies (Passport.js is literally named after this pattern — <code>LocalStrategy</code>, <code>GoogleStrategy</code>, <code>JwtStrategy</code> all implement the same <code>authenticate()</code> contract). In JS, a strategy doesn't need a class at all — a plain object or <code>Map</code> of functions (<code>{ regular: (p) =&gt; p, vip: (p) =&gt; p * 0.8 }</code>) is often the idiomatic, lighter-weight version of this pattern; reach for classes only when a strategy needs internal state or multiple methods.</p>`, difficulty: 'easy', tags: ['strategy', 'behavioral'] },
      { id: 'lld-24', q: 'Command pattern — implement undo/redo for a text editor in TypeScript.', a: `<p>Command turns a request into a standalone object containing everything needed to execute it (or undo it) later — decoupling the object that invokes an action from the object that knows how to perform it, and enabling queuing, logging, and undo/redo.</p>
<h4>Undo/redo implementation</h4>
<pre><code>interface Command {
  execute(): void;
  undo(): void;
}

class TextDocument {
  content = '';
}

class InsertTextCommand implements Command {
  constructor(private doc: TextDocument, private text: string, private position: number) {}
  execute(): void {
    this.doc.content =
      this.doc.content.slice(0, this.position) + this.text + this.doc.content.slice(this.position);
  }
  undo(): void {
    this.doc.content =
      this.doc.content.slice(0, this.position) + this.doc.content.slice(this.position + this.text.length);
  }
}

class CommandManager {
  private history: Command[] = [];
  private undone: Command[] = [];

  execute(command: Command): void {
    command.execute();
    this.history.push(command);
    this.undone = []; // new action invalidates the redo stack
  }
  undo(): void {
    const command = this.history.pop();
    if (!command) return;
    command.undo();
    this.undone.push(command);
  }
  redo(): void {
    const command = this.undone.pop();
    if (!command) return;
    command.execute();
    this.history.push(command);
  }
}

const doc = new TextDocument();
const manager = new CommandManager();
manager.execute(new InsertTextCommand(doc, 'Hello', 0));
manager.execute(new InsertTextCommand(doc, ' World', 5));
manager.undo(); // back to 'Hello'
manager.redo(); // forward to 'Hello World'
</code></pre>
<p>Each command is self-contained (knows its own inverse), so <code>CommandManager</code> never needs to know what kind of edit happened — it just calls <code>execute()</code>/<code>undo()</code> polymorphically and manages two stacks.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Rich text/design-tool editors (Figma-style undo/redo), Redux DevTools-style time-travel debugging (a command-log replay), macro recording, task queues where commands are serialized and processed by workers, and GUI actions bound to both a menu item and a keyboard shortcut without duplicating the logic. Practical tip: for large documents, storing an inverse command is cheaper than storing full document snapshots, but for small/simple state, snapshotting (as many state libraries do) is simpler to implement correctly.</p>`, difficulty: 'medium', tags: ['command', 'behavioral', 'undo-redo'] },
      { id: 'lld-25', q: 'State pattern — implement an order status machine in TypeScript, and relate it to state machines/XState.', a: `<p>State lets an object alter its behavior when its internal state changes, appearing to change class — it replaces sprawling conditional logic keyed on a "status" field with polymorphic dispatch to per-state classes, and makes illegal state transitions structurally impossible to forget checking.</p>
<h4>Violation: conditional state logic</h4>
<pre><code>class Order {
  status: 'pending' | 'paid' | 'shipped' | 'delivered' = 'pending';

  ship() {
    if (this.status === 'paid') { this.status = 'shipped'; }
    else throw new Error(\`Cannot ship from \${this.status}\`); // repeated per transition, per method
  }
  // pay(), deliver(), cancel() each need similar guards — logic scattered across the class
}
</code></pre>
<h4>Fix — State pattern</h4>
<pre><code>interface OrderState {
  pay(order: Order): void;
  ship(order: Order): void;
  deliver(order: Order): void;
}

class PendingState implements OrderState {
  pay(order: Order) { order.setState(new PaidState()); }
  ship() { throw new Error('Cannot ship an unpaid order'); }
  deliver() { throw new Error('Cannot deliver an unpaid order'); }
}
class PaidState implements OrderState {
  pay() { throw new Error('Already paid'); }
  ship(order: Order) { order.setState(new ShippedState()); }
  deliver() { throw new Error('Cannot deliver before shipping'); }
}
class ShippedState implements OrderState {
  pay() { throw new Error('Already paid'); }
  ship() { throw new Error('Already shipped'); }
  deliver(order: Order) { order.setState(new DeliveredState()); }
}
class DeliveredState implements OrderState {
  pay() { throw new Error('Order already delivered'); }
  ship() { throw new Error('Order already delivered'); }
  deliver() { throw new Error('Already delivered'); }
}

class Order {
  private state: OrderState = new PendingState();
  setState(state: OrderState) { this.state = state; }
  pay() { this.state.pay(this); }
  ship() { this.state.ship(this); }
  deliver() { this.state.deliver(this); }
}
</code></pre>
<p>Every valid transition lives in exactly the state class that allows it; adding a new state (e.g. <code>CancelledState</code>) means adding one class, not auditing every method of <code>Order</code> for a missed branch.</p>
<h4>Relation to state machines and XState</h4>
<p>This is a hand-rolled finite state machine (FSM): states, events, and transitions. XState formalizes this with an explicit transition table, guards, and side effects ("actions"), plus tooling (visualizer, TS inference of valid events per state). Critically, XState represents the machine as <em>data</em> (a config object) rather than code spread across classes, so it can be visualized, exhaustively tested, and even serialized:</p>
<pre><code>const orderMachine = createMachine({
  initial: 'pending',
  states: {
    pending:   { on: { PAY: 'paid' } },
    paid:      { on: { SHIP: 'shipped' } },
    shipped:   { on: { DELIVER: 'delivered' } },
    delivered: {}
  }
});
</code></pre>
<p><strong>Practical insight:</strong> use the hand-rolled State pattern for a small, stable set of states with real per-state logic; reach for XState once you have many states, need illegal transitions to be structurally unreachable rather than a runtime throw, or want the state chart to be inspectable as data — a big win for complex UI flows like multi-step checkout or onboarding, where "what states/transitions exist" becomes a reviewable design artifact.</p>`, difficulty: 'hard', tags: ['state', 'behavioral', 'xstate'] },
      { id: 'lld-26', q: 'Chain of Responsibility pattern — implement one, and explain how Express middleware embodies it.', a: `<p>Chain of Responsibility passes a request along a chain of handlers; each handler decides either to process the request, pass it to the next handler, or both — decoupling senders from the specific handler that ultimately deals with the request, and letting the chain's composition change independently of the request logic.</p>
<h4>Implementation</h4>
<pre><code>abstract class Handler&lt;T&gt; {
  private next?: Handler&lt;T&gt;;

  setNext(handler: Handler&lt;T&gt;): Handler&lt;T&gt; {
    this.next = handler;
    return handler; // enables chaining: a.setNext(b).setNext(c)
  }

  handle(request: T): void {
    if (this.next) this.next.handle(request);
  }
}

interface SupportTicket { severity: 'low' | 'medium' | 'high'; message: string; }

class L1Support extends Handler&lt;SupportTicket&gt; {
  handle(ticket: SupportTicket) {
    if (ticket.severity === 'low') { console.log('L1 resolved:', ticket.message); return; }
    super.handle(ticket); // escalate
  }
}
class L2Support extends Handler&lt;SupportTicket&gt; {
  handle(ticket: SupportTicket) {
    if (ticket.severity === 'medium') { console.log('L2 resolved:', ticket.message); return; }
    super.handle(ticket);
  }
}
class L3Support extends Handler&lt;SupportTicket&gt; {
  handle(ticket: SupportTicket) { console.log('L3 (engineering) resolved:', ticket.message); }
}

const l1 = new L1Support(), l2 = new L2Support(), l3 = new L3Support();
l1.setNext(l2).setNext(l3);
l1.handle({ severity: 'high', message: 'Data loss' }); // falls through to L3
</code></pre>
<h4>Express/Koa middleware is Chain of Responsibility in production</h4>
<p>Express's <code>app.use(middleware)</code> pipeline is exactly this pattern: each middleware receives <code>(req, res, next)</code>, can handle the request and end the chain (send a response), transform it and pass along (<code>next()</code>), or short-circuit on an error (<code>next(err)</code> jumps to error-handling middleware — a parallel chain):</p>
<pre><code>app.use((req, res, next) =&gt; {
  if (!req.headers.authorization) return res.status(401).end(); // handles it, chain stops
  next(); // pass to the next handler
});
app.use((req, res, next) =&gt; {
  req.user = decodeToken(req.headers.authorization);
  next();
});
app.get('/orders', (req, res) =&gt; res.json(getOrders(req.user)));
</code></pre>
<p>Each middleware doesn't know what came before or after it — only that calling <code>next()</code> continues the chain, exactly like <code>super.handle(request)</code> above. Redux middleware (<code>(store) =&gt; (next) =&gt; (action) =&gt; {...}</code>) is the same pattern with an extra layer of currying.</p>
<p><strong>When to actually use this in JS/TS:</strong> request pipelines (auth, logging, rate limiting, validation as separate concerns), event-handling systems where multiple handlers might care about an event but only the first applicable one should act, and validation pipelines that run a series of independent rule checks and stop at the first failure.</p>
<p><strong>Practical insight:</strong> the interview trap is forgetting to make "stop vs continue" explicit — a broken chain (a handler that forgets to call <code>next()</code>/<code>super.handle()</code> and also doesn't respond) is the most common real-world Express bug, a direct consequence of this pattern's core contract: every link must either terminate the chain or explicitly forward it.</p>`, difficulty: 'hard', tags: ['chain-of-responsibility', 'behavioral', 'middleware'] },
      { id: 'lld-27', q: 'Iterator pattern — how does it relate to JavaScript\'s built-in iterators and generators?', a: `<p>Iterator provides a way to access elements of a collection sequentially without exposing its underlying representation (array, linked list, tree) — the collection and the traversal logic are decoupled, and multiple independent iterators can traverse the same collection concurrently.</p>
<h4>JS/TS have this built into the language</h4>
<p>The iterator pattern isn't something you typically hand-roll in JS — it's a language-level protocol. Any object implementing <code>[Symbol.iterator]()</code> that returns <code>{ next(): { value, done } }</code> works with <code>for...of</code>, spread, and destructuring:</p>
<pre><code>class Range implements Iterable&lt;number&gt; {
  constructor(private start: number, private end: number, private step = 1) {}

  [Symbol.iterator](): Iterator&lt;number&gt; {
    let current = this.start;
    const { end, step } = this;
    return {
      next(): IteratorResult&lt;number&gt; {
        if (current &gt;= end) return { value: undefined, done: true };
        const value = current;
        current += step;
        return { value, done: false };
      }
    };
  }
}

for (const n of new Range(0, 10, 2)) console.log(n); // 0 2 4 6 8
const doubled = [...new Range(0, 5)].map(n =&gt; n * 2); // spread also uses the iterator protocol
</code></pre>
<p>Callers never see whether <code>Range</code> stores numbers, computes them lazily, or streams them from disk — they only interact through <code>next()</code>. This is also why <code>Map</code>, <code>Set</code>, arrays, strings, and generator functions all interoperate with <code>for...of</code>, spread, and <code>Array.from</code> — they all implement the same protocol.</p>
<h4>Generators are the pattern with less ceremony</h4>
<pre><code>function* range(start: number, end: number, step = 1) {
  for (let i = start; i &lt; end; i += step) yield i;
}
for (const n of range(0, 10, 2)) console.log(n);
</code></pre>
<p>A generator function automatically implements <code>[Symbol.iterator]</code>, so it's almost always the simpler way to write a custom iterator than a hand-written class.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Lazily traversing large or infinite sequences (paginated API results fetched page-by-page, tree/graph traversal, streaming parse of a large file) without materializing the whole collection in memory; wrapping a custom data structure (a linked list, a trie) so it plays nicely with <code>for...of</code> and array-spread idioms consumers already know.</p>`, difficulty: 'easy', tags: ['iterator', 'behavioral', 'generators'] },
      { id: 'lld-28', q: 'Template Method pattern — implement a data import pipeline, and compare it to Strategy.', a: `<p>Template Method defines the skeleton of an algorithm in a base class, deferring specific steps to subclasses — the structure/order of steps is fixed and closed for modification, while individual steps are open for extension (a clean, narrow application of OCP within a single class hierarchy).</p>
<h4>Example: data import pipeline</h4>
<pre><code>abstract class DataImporter {
  // template method — final structure, not meant to be overridden
  import(source: string): void {
    const raw = this.readSource(source);
    const parsed = this.parse(raw);
    const validated = this.validate(parsed);
    this.save(validated);
    this.onComplete(validated.length);
  }

  protected abstract readSource(source: string): string;
  protected abstract parse(raw: string): unknown[];

  protected validate(records: unknown[]): unknown[] { // has a sensible default, overridable
    return records.filter(r =&gt; r != null);
  }
  protected abstract save(records: unknown[]): void;

  protected onComplete(count: number): void { // "hook" — optional, no-op by default
    console.log(\`Imported \${count} records\`);
  }
}

class CsvImporter extends DataImporter {
  protected readSource(source: string) { return fs.readFileSync(source, 'utf8'); }
  protected parse(raw: string) { return raw.split('\\n').map(line =&gt; line.split(',')); }
  protected save(records: unknown[]) { db.bulkInsert('csv_data', records); }
}

class JsonApiImporter extends DataImporter {
  protected readSource(source: string) { return fetchSync(source); }
  protected parse(raw: string) { return JSON.parse(raw); }
  protected save(records: unknown[]) { db.bulkInsert('api_data', records); }
  protected onComplete(count: number) { metrics.increment('api_imports', count); } // overrides the hook
}
</code></pre>
<p><code>import()</code> is never overridden — every importer follows read → parse → validate → save → notify in the same order, which guarantees consistency (you can't accidentally forget to validate) while still letting each format supply its own read/parse/save logic.</p>
<h4>Template Method vs Strategy</h4>
<p>Both let you vary an algorithm's steps, but Template Method uses inheritance (subclasses override protected steps of a fixed skeleton) while Strategy uses composition (inject a whole interchangeable algorithm object). Template Method fits when the sequence of steps is genuinely fixed and shared; Strategy fits better when you want to swap the algorithm at runtime or avoid inheritance altogether — which is why in idiomatic TS, Strategy is usually preferred unless you specifically want to lock down a shared sequence.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Test framework lifecycle hooks (<code>beforeEach</code>/<code>test</code>/<code>afterEach</code> is a template method the framework calls into), React class component lifecycle (<code>componentDidMount</code>/<code>render</code>/<code>componentDidUpdate</code> called in a fixed order by React itself), and any multi-format import/export or build pipeline with a fixed sequence of stages but format-specific steps.</p>`, difficulty: 'medium', tags: ['template-method', 'behavioral'] },
      { id: 'lld-29', q: 'Mediator pattern — what problem does it solve, and how does it show up in React apps?', a: `<p>Mediator centralizes complex communication between a set of objects into one mediator object, so components refer only to the mediator instead of directly to each other — reducing many-to-many object coupling to many-to-one.</p>
<h4>Example: a simple UI form mediator</h4>
<pre><code>interface Mediator { notify(sender: Component, event: string): void; }

class Component {
  constructor(protected mediator: Mediator) {}
}

class Checkbox extends Component {
  checked = false;
  toggle() { this.checked = !this.checked; this.mediator.notify(this, 'toggled'); }
}
class SubmitButton extends Component {
  enabled = false;
  setEnabled(v: boolean) { this.enabled = v; console.log('button enabled:', v); }
}

class FormMediator implements Mediator {
  private checkbox = new Checkbox(this);
  private submitButton = new SubmitButton(this);

  notify(sender: Component, event: string): void {
    if (sender === this.checkbox &amp;&amp; event === 'toggled') {
      this.submitButton.setEnabled(this.checkbox.checked); // mediator owns the cross-component rule
    }
  }
  getCheckbox() { return this.checkbox; }
}

const form = new FormMediator();
form.getCheckbox().toggle(); // -&gt; 'button enabled: true'
</code></pre>
<p><code>Checkbox</code> and <code>SubmitButton</code> never reference each other directly; the "checking the box enables the button" business rule lives in exactly one place (<code>FormMediator</code>) instead of being duplicated or scattered across widgets that each know about their siblings.</p>
<h4>When to actually use this in JS/TS</h4>
<p>Complex forms with cross-field dependencies (enabling/disabling/validating fields based on other fields' values — a form "orchestrator" hook or controller in React is a mediator), chat room/multiplayer session objects that coordinate many participant objects without participants knowing about each other, and air-traffic-control-style coordination problems in general. In React, this is effectively what a parent component or a custom hook does when it "lifts state up" to coordinate several child components that shouldn't talk to each other directly — the parent is the mediator. Beware overuse: a mediator that grows to know about every interaction between every component becomes a God object, trading many-to-many coupling for a single hard-to-change bottleneck — keep it scoped to one clearly-bounded interaction (one form, one dialog), not the entire app.</p>`, difficulty: 'easy', tags: ['mediator', 'behavioral'] }
    ]},
    { title: 'Classic LLD Machine-Coding Problems', questions: [
      { id: 'lld-30', q: 'Design a Parking Lot system. Walk through requirements, entities, and key interfaces in TypeScript.', a: `<p><strong>Requirement clarification (say this out loud in the interview):</strong> multi-floor lot, multiple spot sizes (motorcycle, compact, large), a vehicle can only use a spot of appropriate-or-larger size, entry gate issues a ticket, exit gate calculates fee and frees the spot, and we want to find an available spot quickly rather than scanning the whole lot linearly.</p>
<h4>Core entities</h4>
<pre><code>type VehicleType = 'motorcycle' | 'car' | 'bus';
type SpotSize = 'small' | 'medium' | 'large';

interface Vehicle {
  licensePlate: string;
  type: VehicleType;
}

class ParkingSpot {
  private vehicle: Vehicle | null = null;
  constructor(public readonly id: string, public readonly size: SpotSize, public readonly floor: number) {}

  isFree(): boolean { return this.vehicle === null; }
  park(vehicle: Vehicle): void { this.vehicle = vehicle; }
  vacate(): void { this.vehicle = null; }
}

interface Ticket {
  id: string;
  vehicle: Vehicle;
  spot: ParkingSpot;
  entryTime: Date;
}

interface FeeStrategy {
  calculate(ticket: Ticket, exitTime: Date): number;
}
class HourlyFeeStrategy implements FeeStrategy {
  constructor(private ratePerHour: Record&lt;SpotSize, number&gt;) {}
  calculate(ticket: Ticket, exitTime: Date): number {
    const hours = Math.ceil((exitTime.getTime() - ticket.entryTime.getTime()) / 3_600_000);
    return hours * this.ratePerHour[ticket.spot.size];
  }
}

class ParkingLot {
  private activeTickets = new Map&lt;string, Ticket&gt;(); // licensePlate -&gt; ticket
  private spotsBySize: Record&lt;SpotSize, ParkingSpot[]&gt; = { small: [], medium: [], large: [] };

  constructor(private feeStrategy: FeeStrategy) {}

  addSpot(spot: ParkingSpot): void {
    this.spotsBySize[spot.size].push(spot); // pre-bucketed for O(1)-ish lookup, not a linear scan
  }

  parkVehicle(vehicle: Vehicle): Ticket {
    const candidateSizes: SpotSize[] = ['small', 'medium', 'large'];
    const minSize: Record&lt;VehicleType, SpotSize&gt; = { motorcycle: 'small', car: 'medium', bus: 'large' };
    const startIdx = candidateSizes.indexOf(minSize[vehicle.type]);

    for (let i = startIdx; i &lt; candidateSizes.length; i++) {
      const spot = this.spotsBySize[candidateSizes[i]].find(s =&gt; s.isFree());
      if (spot) {
        spot.park(vehicle);
        const ticket: Ticket = { id: crypto.randomUUID(), vehicle, spot, entryTime: new Date() };
        this.activeTickets.set(vehicle.licensePlate, ticket);
        return ticket;
      }
    }
    throw new Error('Parking lot full for this vehicle type');
  }

  exitVehicle(licensePlate: string): number {
    const ticket = this.activeTickets.get(licensePlate);
    if (!ticket) throw new Error('No active ticket found');
    const fee = this.feeStrategy.calculate(ticket, new Date());
    ticket.spot.vacate();
    this.activeTickets.delete(licensePlate);
    return fee;
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Bucketing spots by size</strong> (<code>spotsBySize</code>) avoids scanning the entire lot for every park request — the difference between O(n) and near-O(1) "find a free spot" in a lot with thousands of spots. A production system would go further with per-floor buckets or nearest-to-entrance ordering.</li>
<li><strong>Strategy pattern for fees</strong> (<code>FeeStrategy</code>) decouples pricing rules (hourly, flat, weekend rate) from the core parking logic — new pricing schemes are new classes, not edits to <code>ParkingLot</code>.</li>
<li><strong>Vehicle-to-spot sizing rule</strong> is centralized in one place rather than duplicated at every call site.</li>
</ul>
<p><strong>Interview insight:</strong> interviewers grade whether you ask clarifying questions before coding (multiple entrances? reserved/handicap spots? payment methods? what happens when full?) and whether your entities map cleanly to real-world nouns (Spot, Ticket, Gate) with single responsibilities — not whether you produce a "complete" system. Naming the O(n) vs O(1) tradeoff in spot-finding unprompted is a strong signal of production experience.</p>`, difficulty: 'hard', tags: ['machine-coding', 'parking-lot'] },
      { id: 'lld-31', q: 'Design an Elevator System with a scheduling strategy. Walk through requirements, entities, and code in TypeScript.', a: `<p><strong>Requirement clarification:</strong> a building with N elevators and M floors; each floor has up/down call buttons (external requests), each elevator has floor buttons inside (internal requests); we need a dispatch strategy to decide which elevator answers a call, and each elevator needs its own scheduling for the requests it's already carrying so it doesn't ping-pong between floors.</p>
<h4>Core entities</h4>
<pre><code>type Direction = 'up' | 'down' | 'idle';

interface ExternalRequest { floor: number; direction: Direction; }

class Elevator {
  currentFloor = 0;
  direction: Direction = 'idle';
  private stops = new Set&lt;number&gt;(); // floors this elevator must visit

  constructor(public readonly id: number, public readonly capacity: number) {}

  addStop(floor: number): void { this.stops.add(floor); }

  // SCAN-style step: move one floor toward the nearest pending stop in the current direction,
  // reversing direction only once no stops remain ahead
  step(): void {
    if (this.stops.size === 0) { this.direction = 'idle'; return; }

    if (this.direction === 'idle') {
      const next = [...this.stops].sort((a, b) =&gt; Math.abs(a - this.currentFloor) - Math.abs(b - this.currentFloor))[0];
      this.direction = next &gt; this.currentFloor ? 'up' : 'down';
    }

    const ahead = [...this.stops].filter(f =&gt;
      this.direction === 'up' ? f &gt;= this.currentFloor : f &lt;= this.currentFloor
    );
    if (ahead.length === 0) { this.direction = this.direction === 'up' ? 'down' : 'up'; return; }

    this.currentFloor += this.direction === 'up' ? 1 : -1;
    if (this.stops.has(this.currentFloor)) this.stops.delete(this.currentFloor); // arrived, doors open
  }

  costToServe(request: ExternalRequest): number {
    const distance = Math.abs(this.currentFloor - request.floor);
    const wrongDirection = this.direction !== 'idle' &amp;&amp; this.direction !== request.direction;
    return distance + (wrongDirection ? 1000 : 0);
  }
}

interface SchedulingStrategy {
  selectElevator(elevators: Elevator[], request: ExternalRequest): Elevator;
}
class NearestCarStrategy implements SchedulingStrategy {
  selectElevator(elevators: Elevator[], request: ExternalRequest): Elevator {
    return elevators.reduce((best, e) =&gt; (e.costToServe(request) &lt; best.costToServe(request) ? e : best));
  }
}

class ElevatorController {
  constructor(private elevators: Elevator[], private strategy: SchedulingStrategy) {}

  requestElevator(request: ExternalRequest): void {
    const chosen = this.strategy.selectElevator(this.elevators, request);
    chosen.addStop(request.floor);
  }
  pressFloorButton(elevatorId: number, floor: number): void {
    this.elevators.find(e =&gt; e.id === elevatorId)?.addStop(floor);
  }
  tick(): void { this.elevators.forEach(e =&gt; e.step()); }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>SCAN algorithm</strong> (the elevator sweeps in one direction serving all requests ahead before reversing) avoids starvation and unnecessary direction changes compared to naive "go to nearest requested floor," which can whiplash the car.</li>
<li><strong>Strategy pattern for dispatch</strong> isolates "which elevator answers this call" from "how does one elevator move" — a zone-based strategy can be swapped in at low traffic without touching <code>Elevator</code>.</li>
<li><strong>Set for stops</strong> gives O(1) add/remove and natural dedup if the same floor is requested twice.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest candidates separate <em>dispatch</em> (which car) from <em>movement</em> (how a car serves its own queue) as two independent concerns — weaker answers conflate them into one big class. Also explicitly discuss starvation (a request in the "wrong" direction waiting a full sweep) and capacity (rejecting/deferring internal requests once at capacity), since interviewers often probe edge cases here.</p>`, difficulty: 'hard', tags: ['machine-coding', 'elevator'] },
      { id: 'lld-32', q: 'Implement an LRU Cache with O(1) get/put in TypeScript. Explain your data structure choice.', a: `<p><strong>Requirements:</strong> a fixed-capacity cache supporting <code>get(key)</code> and <code>put(key, value)</code> in O(1) time, evicting the least-recently-used entry when capacity is exceeded. "Used" means accessed via either <code>get</code> or <code>put</code>.</p>
<h4>Core idea</h4>
<p>A plain object/array can't give O(1) "find and move the least-recently-used item" — you'd need to scan for the oldest entry. The trick: JavaScript's <code>Map</code> already maintains <strong>insertion order</strong> during iteration, and re-inserting a key (<code>delete</code> then <code>set</code>) moves it to the end. So a <code>Map</code> alone gives O(1) get/set/delete <em>and</em> a free ordering mechanism — no need to hand-roll a doubly linked list, which is the classic approach in languages without an ordered hash map.</p>
<h4>Full implementation</h4>
<pre><code>class LRUCache&lt;K, V&gt; {
  private cache = new Map&lt;K, V&gt;();

  constructor(private capacity: number) {
    if (capacity &lt;= 0) throw new Error('Capacity must be positive');
  }

  get(key: K): V | undefined {
    if (!this.cache.has(key)) return undefined;
    const value = this.cache.get(key)!;
    this.cache.delete(key);
    this.cache.set(key, value); // re-insert -&gt; becomes most-recently-used (last in iteration order)
    return value;
  }

  put(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key); // remove old position so re-insert moves it to the end
    } else if (this.cache.size &gt;= this.capacity) {
      const lruKey = this.cache.keys().next().value; // first key = least recently used
      this.cache.delete(lruKey!);
    }
    this.cache.set(key, value);
  }

  has(key: K): boolean { return this.cache.has(key); }
  get size(): number { return this.cache.size; }
}

const cache = new LRUCache&lt;string, number&gt;(2);
cache.put('a', 1);
cache.put('b', 2);
cache.get('a');       // 'a' becomes most recently used
cache.put('c', 3);    // evicts 'b' (least recently used), not 'a'
console.log(cache.has('b')); // false
</code></pre>
<p>Every operation (<code>has</code>, <code>get</code>, <code>set</code>, <code>delete</code>) on a <code>Map</code> is O(1) average, and <code>.keys().next().value</code> to peek the oldest key is O(1) because it reads the head of the internal linked list <code>Map</code> already maintains — it doesn't iterate the whole map.</p>
<h4>Design reasoning &amp; extensions</h4>
<ul>
<li><strong>Why not a plain object?</strong> Objects don't reliably guarantee iteration order across all key types and lack O(1) size tracking or an ordered "first key" without extra bookkeeping — <code>Map</code> is the right tool.</li>
<li><strong>Generics</strong> (<code>K</code>, <code>V</code>) make it reusable for any key/value type, not just strings.</li>
<li><strong>TTL variant:</strong> store <code>{ value, expiresAt }</code> and check expiry in <code>get</code>, lazily evicting expired entries.</li>
<li><strong>Thread-safety:</strong> not a concern in single-threaded JS; if sharing across Node worker threads, you'd need a lock or move the cache behind Redis.</li>
</ul>
<p><strong>Interview insight:</strong> interviewers sometimes explicitly ask for a doubly linked list + hash map implementation (the classic language-agnostic answer) to test data-structure fundamentals — be ready to explain that approach too (node has <code>prev</code>/<code>next</code> pointers, hash map stores key → node, move-to-front on access, evict from tail). Leading with the <code>Map</code>-based solution and explaining <em>why</em> it's O(1) in JS specifically shows deeper language knowledge than reflexively reaching for a linked list.</p>`, difficulty: 'medium', tags: ['machine-coding', 'lru-cache', 'data-structures'] },
      { id: 'lld-33', q: 'Design a Rate Limiter. Implement both token bucket and sliding window algorithms in TypeScript.', a: `<p><strong>Requirement clarification:</strong> limit each client (by API key or IP) to N requests per time window; implement both <strong>token bucket</strong> (allows controlled bursts) and <strong>sliding window log</strong> (precise, no burst-at-boundary problem), and discuss the tradeoff.</p>
<h4>Token bucket</h4>
<p>Each client has a bucket holding up to <code>capacity</code> tokens, refilling at <code>refillRate</code> tokens/sec; a request consumes one token and is rejected if the bucket is empty. Bursts up to the bucket size are allowed, which is usually desirable (an idle client can burst).</p>
<pre><code>class TokenBucket {
  private tokens: number;
  private lastRefill: number = Date.now();

  constructor(private capacity: number, private refillRatePerSec: number) {
    this.tokens = capacity;
  }

  private refill(): void {
    const now = Date.now();
    const elapsedSec = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsedSec * this.refillRatePerSec);
    this.lastRefill = now;
  }

  tryConsume(): boolean {
    this.refill();
    if (this.tokens &lt; 1) return false;
    this.tokens -= 1;
    return true;
  }
}

class TokenBucketRateLimiter {
  private buckets = new Map&lt;string, TokenBucket&gt;();
  constructor(private capacity: number, private refillRatePerSec: number) {}

  allow(clientId: string): boolean {
    if (!this.buckets.has(clientId)) {
      this.buckets.set(clientId, new TokenBucket(this.capacity, this.refillRatePerSec));
    }
    return this.buckets.get(clientId)!.tryConsume();
  }
}
</code></pre>
<h4>Sliding window log (precise, no boundary burst)</h4>
<p>Fixed windows (e.g. "100 requests per minute, reset at :00") allow up to 2x the limit right at the boundary. A sliding window log tracks exact timestamps and only counts requests within the trailing window:</p>
<pre><code>class SlidingWindowRateLimiter {
  private requestLog = new Map&lt;string, number[]&gt;();

  constructor(private limit: number, private windowMs: number) {}

  allow(clientId: string): boolean {
    const now = Date.now();
    const timestamps = this.requestLog.get(clientId) ?? [];
    const windowStart = now - this.windowMs;

    const recent = timestamps.filter(t =&gt; t &gt; windowStart); // drop expired entries
    if (recent.length &gt;= this.limit) {
      this.requestLog.set(clientId, recent);
      return false;
    }
    recent.push(now);
    this.requestLog.set(clientId, recent);
    return true;
  }
}
</code></pre>
<h4>Design reasoning &amp; tradeoffs</h4>
<table><tr><th>Algorithm</th><th>Memory</th><th>Precision</th><th>Allows bursts</th></tr>
<tr><td>Token bucket</td><td>O(1) per client</td><td>Approximate</td><td>Yes, up to bucket size — often desirable</td></tr>
<tr><td>Sliding window log</td><td>O(requests in window)</td><td>Exact</td><td>No</td></tr>
<tr><td>Fixed window counter</td><td>O(1) per client</td><td>Poor — 2x burst at boundary</td><td>Yes, unintentionally</td></tr>
</table>
<p><strong>Production notes:</strong> for a single server, in-memory maps are fine; for a distributed API behind multiple instances, counters must live in a shared store (Redis with <code>INCR</code> + <code>EXPIRE</code>, or a Lua script for atomicity) so limits are enforced cluster-wide. Also decide what happens on rejection — HTTP 429 with a <code>Retry-After</code> header is standard, and <code>X-RateLimit-Remaining</code> headers help well-behaved clients back off proactively.</p>
<p><strong>Interview insight:</strong> naming token bucket vs sliding window vs fixed window unprompted, and specifically calling out the fixed-window boundary-burst flaw, is the single highest-signal detail here — most candidates only know one algorithm exists.</p>`, difficulty: 'hard', tags: ['machine-coding', 'rate-limiter'] },
      { id: 'lld-34', q: 'Design a Splitwise-style expense-sharing app, including debt simplification. Walk through entities and code.', a: `<p><strong>Requirement clarification:</strong> a group of users adds expenses that can be split equally, by exact amounts, or by percentage; the system tracks who owes whom; and we want to <em>simplify</em> the debt graph so the minimum number of transactions settles everyone up, rather than settling every individual expense separately.</p>
<h4>Core entities</h4>
<pre><code>type SplitType = 'equal' | 'exact' | 'percentage';
interface Split { userId: string; amount?: number; percentage?: number; }

interface Expense {
  id: string;
  paidBy: string;
  amount: number;
  splitType: SplitType;
  splits: Split[];
}

class ExpenseSplitter {
  static computeShares(expense: Expense): Map&lt;string, number&gt; {
    const shares = new Map&lt;string, number&gt;();
    if (expense.splitType === 'equal') {
      const per = expense.amount / expense.splits.length;
      expense.splits.forEach(s =&gt; shares.set(s.userId, per));
    } else if (expense.splitType === 'exact') {
      const total = expense.splits.reduce((sum, s) =&gt; sum + (s.amount ?? 0), 0);
      if (Math.abs(total - expense.amount) &gt; 0.01) throw new Error('Exact splits must sum to total');
      expense.splits.forEach(s =&gt; shares.set(s.userId, s.amount!));
    } else {
      const totalPct = expense.splits.reduce((sum, s) =&gt; sum + (s.percentage ?? 0), 0);
      if (Math.abs(totalPct - 100) &gt; 0.01) throw new Error('Percentages must sum to 100');
      expense.splits.forEach(s =&gt; shares.set(s.userId, (expense.amount * s.percentage!) / 100));
    }
    return shares;
  }
}

class Ledger {
  private balances = new Map&lt;string, number&gt;(); // positive = owed money, negative = owes money

  addExpense(expense: Expense): void {
    const shares = ExpenseSplitter.computeShares(expense);
    this.credit(expense.paidBy, expense.amount);
    shares.forEach((share, userId) =&gt; this.credit(userId, -share));
  }

  private credit(userId: string, amount: number): void {
    this.balances.set(userId, (this.balances.get(userId) ?? 0) + amount);
  }

  // greedy max-creditor-pays-max-debtor debt simplification
  simplifyDebts(): Array&lt;{ from: string; to: string; amount: number }&gt; {
    const creditors: Array&lt;[string, number]&gt; = [];
    const debtors: Array&lt;[string, number]&gt; = [];
    this.balances.forEach((bal, userId) =&gt; {
      if (bal &gt; 0.01) creditors.push([userId, bal]);
      else if (bal &lt; -0.01) debtors.push([userId, -bal]);
    });
    creditors.sort((a, b) =&gt; b[1] - a[1]); // largest creditor first
    debtors.sort((a, b) =&gt; b[1] - a[1]);   // largest debtor first

    const transactions: Array&lt;{ from: string; to: string; amount: number }&gt; = [];
    let i = 0, j = 0;
    while (i &lt; debtors.length &amp;&amp; j &lt; creditors.length) {
      const [debtor, owed] = debtors[i];
      const [creditor, due] = creditors[j];
      const settled = Math.min(owed, due);
      transactions.push({ from: debtor, to: creditor, amount: Math.round(settled * 100) / 100 });

      debtors[i] = [debtor, owed - settled];
      creditors[j] = [creditor, due - settled];
      if (debtors[i][1] &lt; 0.01) i++;
      if (creditors[j][1] &lt; 0.01) j++;
    }
    return transactions;
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Splitting logic isolated</strong> in a static utility (<code>ExpenseSplitter</code>) so <code>Ledger</code> stays focused on balance-tracking, not the arithmetic of each split type.</li>
<li><strong>Net balances instead of pairwise debts:</strong> the ledger stores one net number per person, computed from all expenses, rather than "A owes B $10" directly. Pairwise debts are reconstructed on demand via <code>simplifyDebts()</code> — this is what makes minimization possible, since storing every pairwise IOU would never let cycles (A owes B, B owes C, C owes A) cancel out.</li>
<li><strong>Debt simplification algorithm:</strong> the greedy "largest creditor settles with largest debtor" approach produces at most n-1 transactions for n people with nonzero balance — this is what Splitwise actually uses and what interviewers expect, even though the true minimum-transaction problem is NP-hard in general (reduces to subset-sum).</li>
</ul>
<p><strong>Interview insight:</strong> the "aha" most candidates miss is realizing that tracking net balance per person, rather than a full pairwise debt graph, is what makes simplification tractable — call this out explicitly, and mention the NP-hardness of true optimality to show you know the greedy answer is a practical approximation, not a proof of minimality.</p>`, difficulty: 'hard', tags: ['machine-coding', 'splitwise', 'graphs'] },
      { id: 'lld-35', q: 'Design a Snake & Ladders board game. Walk through entities and code in TypeScript.', a: `<p><strong>Requirement clarification:</strong> an N-cell board (e.g. 100), a configurable set of snakes and ladders (each a start→end mapping where start &gt; end for a snake, start &lt; end for a ladder), 2+ players taking turns rolling a dice, a player wins by reaching the last cell (clarify the exact rule — some variants require an exact roll to finish, others allow overshoot), and the dice/board should be swappable without rewriting game logic.</p>
<h4>Core entities</h4>
<pre><code>interface JumpRule { from: number; to: number; } // a snake (to &lt; from) or a ladder (to &gt; from)

class Board {
  private jumps = new Map&lt;number, number&gt;();
  constructor(public readonly size: number, rules: JumpRule[]) {
    rules.forEach(r =&gt; this.jumps.set(r.from, r.to));
  }
  resolve(position: number): number {
    return this.jumps.get(position) ?? position; // snake bite or ladder climb, else stay
  }
}

interface Dice { roll(): number; }
class SixSidedDice implements Dice {
  roll(): number { return 1 + Math.floor(Math.random() * 6); }
}

class Player {
  position = 0;
  constructor(public readonly id: string, public readonly name: string) {}
}

class SnakeAndLadderGame {
  private currentPlayerIdx = 0;
  private winner: Player | null = null;

  constructor(private board: Board, private players: Player[], private dice: Dice) {
    if (players.length &lt; 2) throw new Error('Need at least 2 players');
  }

  playTurn(): { player: Player; roll: number; newPosition: number } {
    if (this.winner) throw new Error('Game already won');
    const player = this.players[this.currentPlayerIdx];
    const roll = this.dice.roll();
    let target = player.position + roll;

    if (target &gt; this.board.size) {
      target = player.position; // overshoot -&gt; stay put (a common house rule)
    } else {
      target = this.board.resolve(target);
    }
    player.position = target;

    if (target === this.board.size) this.winner = player;
    this.currentPlayerIdx = (this.currentPlayerIdx + 1) % this.players.length;
    return { player, roll, newPosition: target };
  }

  getWinner(): Player | null { return this.winner; }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Board.resolve as a single lookup</strong> unifies snakes and ladders into one <code>Map</code> keyed by start cell — the game loop never branches on "is this a snake or a ladder," it just resolves the landing position.</li>
<li><strong>Dice as an injected interface</strong> makes the dice mockable in tests (deterministic rolls) and swappable (a "double dice" variant, a loaded/testing dice) without touching game logic — Strategy pattern again.</li>
<li><strong>Turn management is a simple round-robin index</strong> rather than a queue, since players don't leave mid-game in this variant; a "skip a turn" power-up would extend this to an actual queue.</li>
</ul>
<p><strong>Interview insight:</strong> this problem's real test is whether you notice the overshoot rule needs clarifying, and whether snake/ladder collision is handled by one unified data structure instead of two parallel ones — candidates who keep separate <code>snakes</code> and <code>ladders</code> maps end up duplicating the lookup-and-apply logic.</p>`, difficulty: 'hard', tags: ['machine-coding', 'game-design'] },
      { id: 'lld-36', q: 'Design a Vending Machine using the State pattern. Walk through entities and code.', a: `<p><strong>Requirement clarification:</strong> a machine with slots of items (id, price, quantity), accepts money, lets a user select an item, dispenses it and returns change if enough money was inserted, and must handle edge cases (out of stock, insufficient funds, cancel/refund) — this maps naturally onto a state machine since the same action means different things depending on what's already happened.</p>
<h4>Core entities and states</h4>
<pre><code>interface Item { id: string; price: number; quantity: number; }

interface VendingState {
  selectItem(machine: VendingMachine, itemId: string): void;
  insertMoney(machine: VendingMachine, amount: number): void;
  dispense(machine: VendingMachine): void;
  cancel(machine: VendingMachine): void;
}

class IdleState implements VendingState {
  selectItem(machine: VendingMachine, itemId: string) {
    const item = machine.getItem(itemId);
    if (!item || item.quantity &lt;= 0) throw new Error('Item unavailable');
    machine.selectedItem = item;
    machine.setState(new AwaitingPaymentState());
  }
  insertMoney(): void { throw new Error('Select an item first'); }
  dispense(): void { throw new Error('Select an item first'); }
  cancel(): void { /* no-op, nothing to cancel */ }
}

class AwaitingPaymentState implements VendingState {
  selectItem(): void { throw new Error('Item already selected — cancel first to change'); }
  insertMoney(machine: VendingMachine, amount: number) {
    machine.balance += amount;
    if (machine.balance &gt;= machine.selectedItem!.price) {
      machine.setState(new DispensingState());
    }
  }
  dispense(): void { throw new Error('Insufficient funds'); }
  cancel(machine: VendingMachine) {
    machine.refund();
    machine.setState(new IdleState());
  }
}

class DispensingState implements VendingState {
  selectItem(): void { throw new Error('Already dispensing'); }
  insertMoney(machine: VendingMachine, amount: number) { machine.balance += amount; } // accept overpayment
  dispense(machine: VendingMachine) {
    const item = machine.selectedItem!;
    item.quantity -= 1;
    const change = machine.balance - item.price;
    machine.balance = 0;
    machine.selectedItem = null;
    machine.setState(new IdleState());
    console.log(\`Dispensed \${item.id}, change: \${change}\`);
  }
  cancel(machine: VendingMachine) {
    machine.refund();
    machine.setState(new IdleState());
  }
}

class VendingMachine {
  private state: VendingState = new IdleState();
  balance = 0;
  selectedItem: Item | null = null;
  private inventory = new Map&lt;string, Item&gt;();

  setState(state: VendingState) { this.state = state; }
  getItem(id: string) { return this.inventory.get(id); }
  addItem(item: Item) { this.inventory.set(item.id, item); }
  refund() { console.log(\`Refunding \${this.balance}\`); this.balance = 0; this.selectedItem = null; }

  selectItem(id: string) { this.state.selectItem(this, id); }
  insertMoney(amount: number) { this.state.insertMoney(this, amount); }
  dispense() { this.state.dispense(this); }
  cancel() { this.state.cancel(this); }
}
</code></pre>
<h4>Design reasoning</h4>
<p>The State pattern fits naturally because every user action (select, insert money, dispense, cancel) means something different depending on the current phase, and a naive implementation would need a <code>switch (this.phase)</code> inside all four methods — State instead spreads that switch across state classes, so each state only implements the transitions valid from it, and it's structurally impossible to accidentally allow "dispense" while idle.</p>
<p><strong>Interview insight:</strong> the strongest signal here is proactively identifying this as a state-machine problem before writing code, and explicitly asking about edge cases (exact change only? multiple coin denominations? concurrent selection by two users on a touchscreen?) — those clarifying questions are worth more than a marginally more complete implementation.</p>`, difficulty: 'medium', tags: ['machine-coding', 'vending-machine', 'state-pattern'] },
      { id: 'lld-37', q: 'Design a multi-channel Notification system. Walk through entities and code using Strategy and Observer.', a: `<p><strong>Requirement clarification:</strong> the system sends notifications through multiple channels (email, SMS, push), users can opt in/out of channels per notification type, sending should be decoupled from the business event that triggers it, and a channel failure shouldn't block others.</p>
<h4>Core entities</h4>
<pre><code>interface NotificationChannel {
  send(userId: string, message: string): Promise&lt;void&gt;;
}

class EmailChannel implements NotificationChannel {
  async send(userId: string, message: string) { console.log(\`Email to \${userId}: \${message}\`); }
}
class SmsChannel implements NotificationChannel {
  async send(userId: string, message: string) { console.log(\`SMS to \${userId}: \${message}\`); }
}
class PushChannel implements NotificationChannel {
  async send(userId: string, message: string) { console.log(\`Push to \${userId}: \${message}\`); }
}

interface UserPreferences {
  getEnabledChannels(userId: string, eventType: string): NotificationChannel[];
}

// Observer: business services fire events, the notification system subscribes independently
type EventMap = { orderPlaced: [userId: string, orderId: string] };

class NotificationService {
  private channels: Record&lt;string, NotificationChannel&gt; = {
    email: new EmailChannel(),
    sms: new SmsChannel(),
    push: new PushChannel(),
  };

  constructor(private preferences: UserPreferences, private eventBus: TypedEventEmitter&lt;EventMap&gt;) {
    this.eventBus.on('orderPlaced', (userId, orderId) =&gt;
      this.notify(userId, 'orderPlaced', \`Order \${orderId} placed!\`));
  }

  async notify(userId: string, eventType: string, message: string): Promise&lt;void&gt; {
    const channels = this.preferences.getEnabledChannels(userId, eventType);
    const results = await Promise.allSettled(channels.map(c =&gt; c.send(userId, message)));
    results.forEach((r, i) =&gt; {
      if (r.status === 'rejected') console.error(\`Channel \${i} failed:\`, r.reason); // one failure doesn't block others
    });
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Strategy for channels:</strong> each <code>NotificationChannel</code> implementation is interchangeable and testable in isolation; adding WhatsApp is one new class.</li>
<li><strong>Observer for triggering:</strong> business services (order, shipping, payments) fire events on a shared event bus and never call <code>NotificationService</code> directly — this keeps notification logic out of core business code (SRP) and lets you add new notification triggers without touching the services that emit them.</li>
<li><strong><code>Promise.allSettled</code> instead of <code>Promise.all</code>:</strong> a failed SMS provider shouldn't prevent the email from sending — fan-out to independent channels should fail independently.</li>
</ul>
<p><strong>When to actually use this in JS/TS:</strong> this exact shape (interchangeable channel strategies fed by a decoupled event bus) is standard for any multi-channel system — notifications, logging appenders (see the Logger question), and webhook fan-out. Production systems typically add a queue (SQS/BullMQ) between the event and the send call so channel failures are retried with backoff rather than swallowed.</p>`, difficulty: 'medium', tags: ['machine-coding', 'notification-system', 'strategy', 'observer'] },
      { id: 'lld-38', q: 'Design a URL Shortener class model in TypeScript.', a: `<p><strong>Requirement clarification:</strong> given a long URL, generate a short code that redirects to it; support optional custom aliases and expiration; and the code-generation strategy should be swappable (random vs sequential-counter-based encoding) without touching the service that uses it.</p>
<h4>Core entities</h4>
<pre><code>interface ShortUrl {
  code: string;
  longUrl: string;
  createdAt: Date;
  expiresAt: Date | null;
  clicks: number;
}

interface CodeGenerator {
  generate(longUrl: string): string;
}

// Base62 encoding of an auto-incrementing counter — short, collision-free by construction
class Base62CounterGenerator implements CodeGenerator {
  private static readonly ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  private counter = 0;

  generate(): string {
    let n = ++this.counter;
    let code = '';
    do {
      code = Base62CounterGenerator.ALPHABET[n % 62] + code;
      n = Math.floor(n / 62);
    } while (n &gt; 0);
    return code;
  }
}

interface UrlRepository {
  save(entry: ShortUrl): Promise&lt;void&gt;;
  findByCode(code: string): Promise&lt;ShortUrl | null&gt;;
  existsByCode(code: string): Promise&lt;boolean&gt;;
}

class UrlShortenerService {
  constructor(private repo: UrlRepository, private generator: CodeGenerator) {}

  async shorten(longUrl: string, customAlias?: string, ttlDays?: number): Promise&lt;string&gt; {
    let code = customAlias;
    if (code) {
      if (await this.repo.existsByCode(code)) throw new Error('Alias already taken');
    } else {
      do { code = this.generator.generate(longUrl); } while (await this.repo.existsByCode(code));
    }

    await this.repo.save({
      code,
      longUrl,
      createdAt: new Date(),
      expiresAt: ttlDays ? new Date(Date.now() + ttlDays * 86_400_000) : null,
      clicks: 0,
    });
    return code;
  }

  async resolve(code: string): Promise&lt;string&gt; {
    const entry = await this.repo.findByCode(code);
    if (!entry) throw new Error('Not found');
    if (entry.expiresAt &amp;&amp; entry.expiresAt &lt; new Date()) throw new Error('Link expired');
    entry.clicks += 1;
    return entry.longUrl;
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Counter + base62 instead of random hashing:</strong> a random 7-character hash needs a collision check on every insert and gets more expensive as the table fills; an auto-incrementing counter encoded in base62 is collision-free by construction and produces short codes (a 62^6 ≈ 56B keyspace at 6 chars). Real systems typically shard counters per server (e.g. a distributed ID service or pre-allocated ranges) to avoid a single counter becoming a write bottleneck.</li>
<li><strong>CodeGenerator as an injected interface</strong> lets you swap strategies (counter-based, random, or a range-allocator) without changing <code>UrlShortenerService</code>.</li>
<li><strong>Custom alias handling is a distinct code path</strong> from generated codes but shares the same underlying storage and collision check.</li>
</ul>
<p><strong>Practical insight:</strong> interviewers often push into the HLD side from here (caching hot redirects, choosing a datastore, handling the read-heavy access pattern of redirects vs write-once shortening) — being ready to pivot from the class design to "this read path should be a cache-first lookup, writes are rare" shows you can bridge LLD and HLD.</p>`, difficulty: 'medium', tags: ['machine-coding', 'url-shortener'] },
      { id: 'lld-39', q: 'Design a Logger framework using Chain of Responsibility and Singleton, with log levels and appenders.', a: `<p><strong>Requirement clarification:</strong> a logging framework with severity levels (DEBUG &lt; INFO &lt; WARN &lt; ERROR), configurable minimum level, multiple output destinations ("appenders" — console, file, remote) that can be combined, and a single shared logger instance per application so configuration is consistent.</p>
<h4>Core design: Chain of Responsibility for level filtering + Strategy for appenders</h4>
<pre><code>enum LogLevel { DEBUG = 0, INFO = 1, WARN = 2, ERROR = 3 }

interface LogAppender {
  append(level: LogLevel, message: string): void;
}
class ConsoleAppender implements LogAppender {
  append(level: LogLevel, message: string) { console.log(\`[\${LogLevel[level]}] \${message}\`); }
}
class FileAppender implements LogAppender {
  constructor(private path: string) {}
  append(level: LogLevel, message: string) { fs.appendFileSync(this.path, \`[\${LogLevel[level]}] \${message}\\n\`); }
}

// Chain of Responsibility: each handler decides whether the level qualifies before delegating
abstract class LogHandler {
  protected next?: LogHandler;
  setNext(handler: LogHandler): LogHandler { this.next = handler; return handler; }
  abstract handle(level: LogLevel, message: string): void;
}
class LevelFilterHandler extends LogHandler {
  constructor(private minLevel: LogLevel) { super(); }
  handle(level: LogLevel, message: string) {
    if (level &gt;= this.minLevel) this.next?.handle(level, message);
    // below threshold: chain stops here, silently dropped
  }
}
class AppenderHandler extends LogHandler {
  constructor(private appenders: LogAppender[]) { super(); }
  handle(level: LogLevel, message: string) {
    this.appenders.forEach(a =&gt; a.append(level, message));
    this.next?.handle(level, message);
  }
}

class Logger {
  private static instance: Logger;
  private chain: LogHandler;

  private constructor(minLevel: LogLevel, appenders: LogAppender[]) {
    const filter = new LevelFilterHandler(minLevel);
    filter.setNext(new AppenderHandler(appenders));
    this.chain = filter;
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(LogLevel.INFO, [new ConsoleAppender(), new FileAppender('app.log')]);
    }
    return Logger.instance;
  }

  debug(msg: string) { this.chain.handle(LogLevel.DEBUG, msg); }
  info(msg: string) { this.chain.handle(LogLevel.INFO, msg); }
  warn(msg: string) { this.chain.handle(LogLevel.WARN, msg); }
  error(msg: string) { this.chain.handle(LogLevel.ERROR, msg); }
}

Logger.getInstance().debug('not shown, below INFO threshold');
Logger.getInstance().warn('shown in console and file');
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Level filtering as a Chain of Responsibility link</strong> keeps "should this even be logged" separate from "where does it go" — you could insert another link (e.g. a rate-limiting handler to suppress log storms) without touching appenders.</li>
<li><strong>Appenders as Strategy objects</strong> let a single log call fan out to console + file + a remote log aggregator simultaneously, and add a new destination without touching <code>Logger</code>.</li>
<li><strong>Singleton</strong> ensures one consistent configuration and one set of open file handles/connections app-wide — a legitimate singleton use case (see the Singleton question), since there's genuinely one logging configuration per process; a module-scope export (<code>export const logger = new Logger(...)</code>) is the more idiomatic JS/TS way to achieve the same guarantee.</li>
</ul>
<p><strong>Interview insight:</strong> naming both patterns explicitly — "level checking is a chain, appenders are a strategy, and the whole thing is a singleton" — in the first minute of the design signals pattern fluency; most candidates get to a working logger without ever noticing more than one pattern is in play.</p>`, difficulty: 'medium', tags: ['machine-coding', 'logger', 'chain-of-responsibility', 'singleton'] }
    ]},
    { title: 'Frontend Machine-Coding LLD', questions: [
      { id: 'lld-40', q: 'Design an autocomplete/typeahead component. Cover debouncing, race conditions, caching, and keyboard navigation.', a: `<p><strong>Requirement clarification:</strong> as the user types, fetch and show matching suggestions with minimal network chatter (debounce), correctly handle out-of-order responses (a slow earlier request must not overwrite a faster later one), cache repeated queries, and support full keyboard navigation (arrow keys, Enter, Escape) with proper ARIA semantics.</p>
<h4>Core design</h4>
<pre><code>interface Suggestion { id: string; label: string; }

class Autocomplete {
  private cache = new Map&lt;string, Suggestion[]&gt;();
  private debounceTimer?: ReturnType&lt;typeof setTimeout&gt;;
  private latestRequestId = 0;
  private activeIndex = -1;
  private results: Suggestion[] = [];

  constructor(
    private fetchSuggestions: (query: string) =&gt; Promise&lt;Suggestion[]&gt;,
    private onResults: (results: Suggestion[]) =&gt; void,
    private debounceMs = 300
  ) {}

  onInput(query: string): void {
    clearTimeout(this.debounceTimer);
    if (!query) { this.results = []; this.onResults([]); return; }
    this.debounceTimer = setTimeout(() =&gt; this.search(query), this.debounceMs);
  }

  private async search(query: string): Promise&lt;void&gt; {
    if (this.cache.has(query)) { this.setResults(this.cache.get(query)!); return; }

    const requestId = ++this.latestRequestId; // stamp this request
    try {
      const results = await this.fetchSuggestions(query);
      if (requestId !== this.latestRequestId) return; // a newer request already superseded this one — drop it
      this.cache.set(query, results);
      this.setResults(results);
    } catch {
      if (requestId === this.latestRequestId) this.setResults([]);
    }
  }

  private setResults(results: Suggestion[]): void {
    this.results = results;
    this.activeIndex = -1;
    this.onResults(results);
  }

  onKeyDown(key: string): Suggestion | null {
    if (key === 'ArrowDown') this.activeIndex = Math.min(this.activeIndex + 1, this.results.length - 1);
    else if (key === 'ArrowUp') this.activeIndex = Math.max(this.activeIndex - 1, -1);
    else if (key === 'Escape') { this.results = []; this.onResults([]); return null; }
    else if (key === 'Enter' &amp;&amp; this.activeIndex &gt;= 0) return this.results[this.activeIndex];
    return null;
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Debounce, not throttle:</strong> we want to wait for the user to pause typing (debounce), not fire at a fixed rate while they're still typing (throttle) — every keystroke resets the timer.</li>
<li><strong>Race condition fix via request stamping:</strong> the classic bug is firing requests for "re", then "rea", then "reac," and having "re"'s slow response arrive last and overwrite "reac"'s results. Stamping each request with an incrementing ID and only applying the response if it's still the latest solves this without needing to cancel in-flight fetches (though <code>AbortController</code> is the complementary fix — actually cancel the stale network request to save bandwidth, in addition to ignoring its result).</li>
<li><strong>Query-level caching</strong> avoids re-fetching for a query the user already typed (e.g. backspacing and retyping), trading memory for network calls — an LRU eviction policy (see the LRU Cache question) prevents unbounded growth for long sessions.</li>
<li><strong>Keyboard nav state (<code>activeIndex</code>) lives alongside results</strong> so highlighting resets whenever new results arrive, avoiding a stale highlighted index pointing past the end of a shorter new result set.</li>
</ul>
<p><strong>Accessibility note (often skipped, always asked about at senior level):</strong> the input needs <code>role="combobox"</code>, <code>aria-expanded</code>, <code>aria-activedescendant</code> pointing at the highlighted option's id, and the listbox needs <code>role="listbox"</code>/<code>role="option"</code> — keyboard nav without these ARIA attributes is invisible to screen reader users even though it "works" visually.</p>
<p><strong>Interview insight:</strong> the race-condition fix is the single highest-value detail in this question — many candidates debounce correctly but never mention that out-of-order responses are a distinct bug requiring a separate fix (request stamping or <code>AbortController</code>).</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'autocomplete', 'debounce'] },
      { id: 'lld-41', q: 'Design an infinite scroll feature. Cover IntersectionObserver and virtualization for large lists.', a: `<p><strong>Requirement clarification:</strong> load more items automatically as the user scrolls near the bottom, avoid firing duplicate fetches while one is in flight, and — for very large lists — avoid ever-growing DOM size by virtualizing (rendering only the rows currently in or near the viewport).</p>
<h4>Part 1: triggering loads with IntersectionObserver</h4>
<p><code>IntersectionObserver</code> is strictly better than scroll-event polling here: it's async, doesn't run on the main thread on every scroll tick, and the browser batches the work efficiently.</p>
<pre><code>class InfiniteScroller {
  private observer: IntersectionObserver;
  private isLoading = false;
  private hasMore = true;

  constructor(private sentinel: Element, private loadMore: () =&gt; Promise&lt;boolean&gt;) {
    this.observer = new IntersectionObserver(
      (entries) =&gt; { if (entries[0].isIntersecting) this.triggerLoad(); },
      { rootMargin: '200px' } // start loading before the sentinel is actually visible, for a smooth feel
    );
    this.observer.observe(this.sentinel);
  }

  private async triggerLoad(): Promise&lt;void&gt; {
    if (this.isLoading || !this.hasMore) return; // guard against duplicate concurrent fetches
    this.isLoading = true;
    this.hasMore = await this.loadMore();
    this.isLoading = false;
  }

  destroy(): void { this.observer.disconnect(); } // avoid leaking observers on unmount
}
</code></pre>
<p>A sentinel element sits at the bottom of the list; as soon as it enters the (expanded, via <code>rootMargin</code>) viewport, <code>loadMore</code> fires. The <code>isLoading</code>/<code>hasMore</code> guards prevent the classic bug of firing five fetches because the sentinel stayed intersecting while the first request was still pending.</p>
<h4>Part 2: virtualization for very large lists</h4>
<p>IntersectionObserver solves "when to fetch more data," but a naive implementation still appends every row to the DOM forever, degrading scroll performance after a few thousand rows. Virtualization renders only visible rows plus a small overscan buffer:</p>
<pre><code>function getVisibleRange(scrollTop: number, viewportHeight: number, rowHeight: number, totalRows: number, overscan = 5) {
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const end = Math.min(totalRows, Math.ceil((scrollTop + viewportHeight) / rowHeight) + overscan);
  return { start, end };
}
// Render only rows[start..end], position them absolutely with top: index * rowHeight,
// and give the scroll container a spacer div of height totalRows * rowHeight so the
// scrollbar reflects the true total size even though most rows aren't in the DOM.
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Fixed-height rows</strong> make position math trivial (<code>index * rowHeight</code>); variable-height rows need a measured-heights cache and running offset sums (this is what react-window/react-virtual handle for you).</li>
<li><strong>Overscan buffer</strong> renders a few extra rows above/below the viewport so fast scrolling doesn't show blank flashes while new rows mount.</li>
<li><strong>IntersectionObserver + virtualization are complementary, not redundant:</strong> the observer decides <em>when to fetch more data from the server</em>; virtualization decides <em>how many of the already-fetched items to actually render in the DOM</em>. A feed with 100k loaded items still needs virtualization even after all data is fetched.</li>
</ul>
<p><strong>Interview insight:</strong> naming both concerns as separate problems (data-fetching trigger vs DOM-rendering cost) rather than conflating "infinite scroll" into one mechanism is what distinguishes a senior frontend answer — and mentioning libraries (react-window, TanStack Virtual) shows pragmatism about not hand-rolling this in production.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'infinite-scroll', 'virtualization'] },
      { id: 'lld-42', q: 'Design a toast/notification manager. Cover stacking, auto-dismiss, and framework-agnostic architecture.', a: `<p><strong>Requirement clarification:</strong> show transient messages (success/error/info) stacked in a corner, auto-dismiss after a timeout (pausable on hover), support a max-visible limit with queuing, and allow manual dismissal — all driven from a framework-agnostic core so it can back a React/Vue/vanilla UI equally.</p>
<h4>Core design: an Observer-based store</h4>
<pre><code>interface Toast { id: string; message: string; type: 'success' | 'error' | 'info'; duration: number; }

class ToastManager {
  private toasts: Toast[] = [];
  private queue: Toast[] = [];
  private listeners = new Set&lt;(toasts: Toast[]) =&gt; void&gt;();
  private timers = new Map&lt;string, ReturnType&lt;typeof setTimeout&gt;&gt;();

  constructor(private maxVisible = 3) {}

  subscribe(listener: (toasts: Toast[]) =&gt; void): () =&gt; void {
    this.listeners.add(listener);
    listener(this.toasts);
    return () =&gt; this.listeners.delete(listener);
  }

  show(message: string, type: Toast['type'] = 'info', duration = 4000): string {
    const toast: Toast = { id: crypto.randomUUID(), message, type, duration };
    if (this.toasts.length &gt;= this.maxVisible) this.queue.push(toast); // over the limit -&gt; wait in line
    else this.addVisible(toast);
    return toast.id;
  }

  private addVisible(toast: Toast): void {
    this.toasts.push(toast);
    this.startTimer(toast);
    this.emit();
  }

  private startTimer(toast: Toast): void {
    const timer = setTimeout(() =&gt; this.dismiss(toast.id), toast.duration);
    this.timers.set(toast.id, timer);
  }

  pause(id: string): void { clearTimeout(this.timers.get(id)); } // hover to pause auto-dismiss
  resume(id: string): void {
    const toast = this.toasts.find(t =&gt; t.id === id);
    if (toast) this.startTimer(toast);
  }

  dismiss(id: string): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts = this.toasts.filter(t =&gt; t.id !== id);
    if (this.queue.length &gt; 0) this.addVisible(this.queue.shift()!); // promote the next queued toast
    this.emit();
  }

  private emit(): void { this.listeners.forEach(l =&gt; l([...this.toasts])); }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Framework-agnostic core with subscribe():</strong> the manager is a plain Observer/store (see the Observer question); a thin React wrapper (<code>useSyncExternalStore(manager.subscribe, () =&gt; manager.getToasts())</code>) or a Vue composable can both drive off the same logic without duplicating queueing/timer behavior.</li>
<li><strong>Queue beyond maxVisible</strong> prevents toast pile-up from overwhelming the screen during a burst (e.g. five failed API calls in a loop) while still eventually showing every message.</li>
<li><strong>Pause/resume on hover</strong> requires storing timer handles per toast rather than one global timer, since each toast has an independent, restartable countdown.</li>
</ul>
<p><strong>Practical insight:</strong> a common bug is starting the auto-dismiss timer inside the render function of the UI framework (recreating it on every re-render, which resets the countdown) instead of once in the manager when the toast is created — keeping this logic entirely outside the view layer, as above, sidesteps that class of bug.</p>`, difficulty: 'medium', tags: ['frontend-machine-coding', 'toast', 'observer'] },
      { id: 'lld-43', q: 'Design a modal manager. Cover stacking multiple modals, focus trapping, and focus restoration.', a: `<p><strong>Requirement clarification:</strong> support multiple stacked modals (a confirm dialog opened from within another modal), trap keyboard focus inside the topmost modal for accessibility, restore focus to the triggering element on close, close the topmost modal on Escape (not all of them), and prevent body scroll while any modal is open.</p>
<h4>Core design</h4>
<pre><code>interface ModalEntry { id: string; render: () =&gt; HTMLElement; triggerElement: HTMLElement | null; }

class ModalManager {
  private stack: ModalEntry[] = [];
  private listeners = new Set&lt;(stack: ModalEntry[]) =&gt; void&gt;();

  subscribe(listener: (stack: ModalEntry[]) =&gt; void): () =&gt; void {
    this.listeners.add(listener);
    return () =&gt; this.listeners.delete(listener);
  }

  open(render: () =&gt; HTMLElement): string {
    const id = crypto.randomUUID();
    const triggerElement = document.activeElement as HTMLElement | null; // remember who opened it
    this.stack.push({ id, render, triggerElement });
    if (this.stack.length === 1) document.body.style.overflow = 'hidden'; // lock scroll on first modal
    this.emit();
    return id;
  }

  close(id: string): void {
    const idx = this.stack.findIndex(m =&gt; m.id === id);
    if (idx === -1) return;
    const [closed] = this.stack.splice(idx, 1);
    closed.triggerElement?.focus(); // restore focus to whatever opened it
    if (this.stack.length === 0) document.body.style.overflow = '';
    this.emit();
  }

  closeTopmost(): void {
    const top = this.stack[this.stack.length - 1];
    if (top) this.close(top.id);
  }

  private emit(): void { this.listeners.forEach(l =&gt; l([...this.stack])); }
}
</code></pre>
<h4>Focus trap for the topmost modal</h4>
<pre><code>function trapFocus(container: HTMLElement): () =&gt; void {
  const selector = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

  function handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') return; // handled separately by the modal manager
    if (e.key !== 'Tab') return;

    const focusable = Array.from(container.querySelectorAll&lt;HTMLElement&gt;(selector));
    if (focusable.length === 0) return;
    const [first, last] = [focusable[0], focusable[focusable.length - 1]];

    if (e.shiftKey &amp;&amp; document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey &amp;&amp; document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  container.addEventListener('keydown', handleKeyDown);
  (container.querySelector&lt;HTMLElement&gt;(selector) ?? container).focus(); // move focus in on open

  return () =&gt; container.removeEventListener('keydown', handleKeyDown); // cleanup on unmount
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Stack, not a single "isOpen" flag:</strong> nested modals (confirm-inside-edit) are a real product requirement; a stack lets Escape/focus-trap logic always target <code>stack[stack.length - 1]</code> without the UI needing to track "which modal is on top" separately.</li>
<li><strong>Storing the triggering element per modal</strong> (not globally) is required for correct focus restoration when modals close out of order or are stacked — a global "last focused element" breaks as soon as there's more than one modal.</li>
<li><strong>Focus trap cycles Tab/Shift+Tab</strong> at the boundaries of the focusable elements inside the topmost container only — untrapped focus is a WCAG failure (keyboard users can Tab out into content hidden behind an overlay).</li>
<li><strong>Body scroll lock only toggles on the first open / last close</strong> of the stack, not on every modal, to avoid flicker when a second modal opens on top of a first.</li>
</ul>
<p><strong>Interview insight:</strong> most candidates handle a single modal correctly and only discover the stacking, focus-restoration, and scroll-lock-counting edge cases when explicitly pushed — proactively raising "what happens if a modal opens another modal" before being asked is the strongest signal here, since it's a state most production modal implementations get wrong on the first try.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'modal', 'accessibility'] },
      { id: 'lld-44', q: 'Design a client-side router from scratch using the History API.', a: `<p><strong>Requirement clarification:</strong> map URL paths to view-rendering functions, support programmatic navigation without full page reloads (via the History API), support dynamic path params (<code>/users/:id</code>), and correctly handle the browser's back/forward buttons.</p>
<h4>Core design</h4>
<pre><code>type RouteHandler = (params: Record&lt;string, string&gt;) =&gt; void;
interface Route { pattern: RegExp; paramNames: string[]; handler: RouteHandler; }

class Router {
  private routes: Route[] = [];
  private notFoundHandler: RouteHandler = () =&gt; console.log('404');

  constructor() {
    window.addEventListener('popstate', () =&gt; this.resolve(location.pathname)); // back/forward buttons
  }

  register(path: string, handler: RouteHandler): void {
    const paramNames: string[] = [];
    // '/users/:id' -&gt; /^\\/users\\/([^/]+)$/, capturing 'id' as a param name
    const regexStr = path.replace(/:([^/]+)/g, (_, name) =&gt; {
      paramNames.push(name);
      return '([^/]+)';
    });
    this.routes.push({ pattern: new RegExp(\`^\${regexStr}$\`), paramNames, handler });
  }

  notFound(handler: RouteHandler): void { this.notFoundHandler = handler; }

  navigate(path: string): void {
    history.pushState({}, '', path); // updates the URL bar without a network request
    this.resolve(path);
  }

  private resolve(path: string): void {
    for (const route of this.routes) {
      const match = path.match(route.pattern);
      if (match) {
        const params = Object.fromEntries(route.paramNames.map((name, i) =&gt; [name, match[i + 1]]));
        return route.handler(params);
      }
    }
    this.notFoundHandler({});
  }

  start(): void { this.resolve(location.pathname); } // resolve the initial URL on app boot
}

const router = new Router();
router.register('/users/:id', ({ id }) =&gt; console.log('user page', id));
router.register('/', () =&gt; console.log('home page'));
router.start();

document.querySelector('a[href="/users/42"]')?.addEventListener('click', (e) =&gt; {
  e.preventDefault(); // stop the browser's default full-page navigation
  router.navigate('/users/42');
});
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong><code>pushState</code> vs <code>popstate</code>:</strong> <code>navigate()</code> (user clicks a link/button inside the app) must call <code>pushState</code> to both change the URL and add a history entry; the browser's own back/forward buttons fire <code>popstate</code> instead, which must re-resolve the route but must <em>not</em> call <code>pushState</code> again (that would corrupt the history stack) — this asymmetry is the most common bug in hand-rolled routers.</li>
<li><strong>Route matching order matters:</strong> more specific routes (<code>/users/new</code>) must be registered/checked before more general dynamic ones (<code>/users/:id</code>), or the dynamic route will greedily match first — production routers (React Router) sort by specificity automatically; a from-scratch version needs this documented as a caller responsibility or solved with an explicit priority/sort step.</li>
<li><strong>Preventing default link behavior</strong> (<code>e.preventDefault()</code>) is required so clicking an <code>&lt;a&gt;</code> doesn't trigger a full page reload, which would defeat the entire purpose of a client-side router (and lose all in-memory app state).</li>
</ul>
<p><strong>Interview insight:</strong> explaining <em>why</em> <code>popstate</code> must never re-trigger <code>pushState</code> — and what breaks if it does (every back button press pushes a new forward-history entry, "trapping" the user) — is the detail that separates candidates who've actually debugged a router from those reciting the History API surface.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'router', 'history-api'] },
      { id: 'lld-45', q: 'Build a mini Redux-like state management library from scratch, with subscribe/getState/dispatch and middleware.', a: `<p><strong>Requirement clarification:</strong> a single store holding app state, updated only via dispatched actions processed by a pure reducer function, with subscribers notified after every state change, plus middleware support for cross-cutting concerns (logging, async actions).</p>
<h4>Core implementation</h4>
<pre><code>type Reducer&lt;S, A&gt; = (state: S, action: A) =&gt; S;
type Listener = () =&gt; void;
type Dispatch&lt;A&gt; = (action: A) =&gt; A;
type Middleware&lt;S, A&gt; = (store: { getState: () =&gt; S; dispatch: Dispatch&lt;A&gt; }) =&gt; (next: Dispatch&lt;A&gt;) =&gt; Dispatch&lt;A&gt;;

function createStore&lt;S, A extends { type: string }&gt;(
  reducer: Reducer&lt;S, A&gt;,
  initialState: S,
  middlewares: Middleware&lt;S, A&gt;[] = []
) {
  let state = initialState;
  const listeners = new Set&lt;Listener&gt;();

  function getState(): S { return state; }

  function baseDispatch(action: A): A {
    state = reducer(state, action); // reducer must be a pure function: (state, action) =&gt; newState
    listeners.forEach(l =&gt; l());
    return action;
  }

  function subscribe(listener: Listener): () =&gt; void {
    listeners.add(listener);
    return () =&gt; listeners.delete(listener);
  }

  // chain middlewares around dispatch, right-to-left, so the first middleware runs first
  const store = { getState, dispatch: (action: A) =&gt; dispatch(action) };
  let dispatch: Dispatch&lt;A&gt; = baseDispatch;
  middlewares.slice().reverse().forEach(mw =&gt; { dispatch = mw(store)(dispatch); });

  return { getState, dispatch, subscribe };
}

interface CounterState { count: number; }
type CounterAction = { type: 'increment' } | { type: 'decrement' } | { type: 'reset' };

function counterReducer(state: CounterState, action: CounterAction): CounterState {
  switch (action.type) {
    case 'increment': return { count: state.count + 1 };
    case 'decrement': return { count: state.count - 1 };
    case 'reset': return { count: 0 };
    default: return state;
  }
}

const loggerMiddleware: Middleware&lt;CounterState, CounterAction&gt; = (store) =&gt; (next) =&gt; (action) =&gt; {
  console.log('before', store.getState());
  const result = next(action);
  console.log('after', store.getState());
  return result;
};

const store = createStore(counterReducer, { count: 0 }, [loggerMiddleware]);
const unsubscribe = store.subscribe(() =&gt; console.log('state changed:', store.getState()));
store.dispatch({ type: 'increment' });
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Pure reducer, no direct mutation:</strong> <code>state = reducer(state, action)</code> always assigns a fresh object rather than mutating in place — this is what makes time-travel debugging and reference-equality-based re-render optimizations (e.g. React's <code>useSyncExternalStore</code> comparing old vs new state by reference) possible.</li>
<li><strong>Middleware as nested function wrapping</strong> (<code>store =&gt; next =&gt; action =&gt; ...</code>) is the Decorator/Chain of Responsibility pattern applied to dispatch: each middleware can inspect/transform the action, call <code>next(action)</code> to continue, or short-circuit (e.g. an async middleware intercepting function actions for thunks and never calling <code>next</code> with the original action).</li>
<li><strong>Set for listeners</strong> gives O(1) subscribe/unsubscribe and natural dedup, and the returned unsubscribe closure avoids needing callers to track listener references manually.</li>
</ul>
<p><strong>Interview insight:</strong> the two details that signal real Redux internals knowledge are (1) explaining why middleware is composed right-to-left so that, in usage order, the <em>first</em> middleware in the array is the outermost wrapper and runs first on the way in, and (2) explaining that the <code>dispatch</code> inside the <code>store</code> object passed to middlewares must be the final, fully-wrapped dispatch (resolved after the reduce), not <code>baseDispatch</code>, or middlewares would bypass each other.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'redux', 'state-management'] },
      { id: 'lld-46', q: 'Implement an EventEmitter from scratch with on, off, once, and emit — what correctness pitfalls do you need to handle?', a: `<p><strong>Requirement clarification:</strong> support <code>on</code>/<code>off</code>/<code>emit</code> like a standard emitter, plus <code>once</code> (auto-unsubscribe after first invocation), correct behavior when a listener unsubscribes itself or another listener from within a handler during emission, and avoid memory leaks from forgotten listeners.</p>
<h4>Implementation</h4>
<pre><code>type Listener = (...args: any[]) =&gt; void;

class EventEmitter {
  private events = new Map&lt;string, Set&lt;Listener&gt;&gt;();

  on(event: string, listener: Listener): this {
    if (!this.events.has(event)) this.events.set(event, new Set());
    this.events.get(event)!.add(listener);
    return this; // enables chaining: emitter.on('a', fn).on('b', fn2)
  }

  once(event: string, listener: Listener): this {
    const wrapper: Listener = (...args) =&gt; {
      this.off(event, wrapper); // unsubscribe before invoking, so re-entrant emit() can't call it twice
      listener(...args);
    };
    return this.on(event, wrapper);
  }

  off(event: string, listener: Listener): this {
    this.events.get(event)?.delete(listener);
    return this;
  }

  emit(event: string, ...args: unknown[]): boolean {
    const listeners = this.events.get(event);
    if (!listeners || listeners.size === 0) return false;
    // snapshot into an array before iterating: if a listener calls on()/off() during emission,
    // mutating the live Set mid-iteration would skip or double-invoke listeners unpredictably
    [...listeners].forEach(listener =&gt; listener(...args));
    return true;
  }

  removeAllListeners(event?: string): this {
    if (event) this.events.delete(event);
    else this.events.clear();
    return this;
  }

  listenerCount(event: string): number { return this.events.get(event)?.size ?? 0; }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Snapshotting listeners before iterating</strong> is the single most important correctness detail: iterating a live <code>Set</code> while a handler mutates it (unsubscribing itself, or another handler subscribing a new one) has undefined-feeling behavior — spreading into an array first freezes "who gets called this round" at the moment <code>emit</code> starts.</li>
<li><strong><code>once</code> unsubscribes before invoking, not after:</strong> if the wrapped listener throws, or calls <code>emit</code> re-entrantly for the same event, unsubscribing first guarantees it can never fire twice; unsubscribing after would leave a window where re-entrant emission could invoke it again.</li>
<li><strong><code>Set</code> instead of an array</strong> for each event's listeners gives O(1) removal by reference — an array-based <code>off</code> would need an O(n) <code>indexOf</code>/<code>splice</code>.</li>
</ul>
<p><strong>Practical insight:</strong> a real memory-leak source in production apps is forgetting to call <code>off</code> in a component's cleanup/unmount, especially for emitters that outlive the component (a global event bus) — always pair <code>on</code> with a stored reference and an explicit teardown, which is exactly why <code>on</code> returning an unsubscribe closure (as in the typed EventEmitter from the Observer question) is often friendlier than requiring callers to keep the original function reference around for <code>off</code>.</p>`, difficulty: 'medium', tags: ['frontend-machine-coding', 'event-emitter'] },
      { id: 'lld-47', q: 'Implement a promise pool / concurrency limiter that runs async tasks with a maximum of N concurrent operations.', a: `<p><strong>Requirement clarification:</strong> given a large list of async tasks (e.g. 1,000 URLs to fetch), run at most N concurrently rather than firing all at once (which could exhaust sockets/rate limits or overwhelm memory), preserve each task's result at its original index, and propagate individual failures without necessarily aborting the rest.</p>
<h4>Implementation</h4>
<pre><code>async function promisePool&lt;T&gt;(
  tasks: Array&lt;() =&gt; Promise&lt;T&gt;&gt;,
  concurrency: number
): Promise&lt;PromiseSettledResult&lt;T&gt;[]&gt; {
  const results: PromiseSettledResult&lt;T&gt;[] = new Array(tasks.length);
  let nextIndex = 0;

  async function worker(): Promise&lt;void&gt; {
    while (nextIndex &lt; tasks.length) {
      const currentIndex = nextIndex++; // claim the next task atomically (single-threaded JS)
      try {
        const value = await tasks[currentIndex]();
        results[currentIndex] = { status: 'fulfilled', value };
      } catch (reason) {
        results[currentIndex] = { status: 'rejected', reason };
      }
    }
  }

  const workerCount = Math.min(concurrency, tasks.length);
  await Promise.all(Array.from({ length: workerCount }, worker));
  return results;
}

const urls = Array.from({ length: 1000 }, (_, i) =&gt; \`https://api.example.com/item/\${i}\`);
const tasks = urls.map(url =&gt; () =&gt; fetch(url).then(r =&gt; r.json()));
const results = await promisePool(tasks, 10); // at most 10 in-flight fetches at any time
</code></pre>
<h4>Alternative: a reusable limiter for ad-hoc calls</h4>
<pre><code>class ConcurrencyLimiter {
  private active = 0;
  private queue: Array&lt;() =&gt; void&gt; = [];

  constructor(private limit: number) {}

  async run&lt;T&gt;(task: () =&gt; Promise&lt;T&gt;): Promise&lt;T&gt; {
    if (this.active &gt;= this.limit) {
      await new Promise&lt;void&gt;(resolve =&gt; this.queue.push(resolve)); // wait for a slot
    }
    this.active++;
    try {
      return await task();
    } finally {
      this.active--;
      this.queue.shift()?.(); // wake the next waiter, if any
    }
  }
}
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Worker-pull model instead of chunking:</strong> naively splitting tasks into fixed batches of N and awaiting each with <code>Promise.all</code> wastes concurrency — a batch doesn't start its next chunk until every task in the current one finishes, so one slow task in a batch of 10 stalls the other 9 slots. The pull-based worker model keeps exactly N in flight at all times, immediately starting a new task the instant any slot frees up.</li>
<li><strong><code>nextIndex++</code> is safe without locks</strong> because JavaScript is single-threaded and this line contains no <code>await</code> — it executes atomically before any other worker's turn, so two workers can never claim the same index.</li>
<li><strong><code>PromiseSettledResult</code> instead of throwing on first failure</strong> mirrors <code>Promise.allSettled</code> semantics — one failed fetch shouldn't prevent collecting the other 999 results, almost always the desired behavior for bulk operations.</li>
<li><strong><code>ConcurrencyLimiter.run()</code></strong> is the more general, ad-hoc-call-friendly version (limiting concurrent uploads triggered by user actions over time) versus <code>promisePool</code>'s batch-oriented shape.</li>
</ul>
<p><strong>Interview insight:</strong> the batching-vs-pull distinction separates a working answer from a good one — almost every candidate can write the naive chunked-<code>Promise.all</code> version, but explaining <em>why</em> it under-utilizes concurrency compared to the worker-pull model is a strong signal of practical async experience.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'concurrency', 'promises'] },
      { id: 'lld-48', q: 'Design a nested comments feature: building the tree from a flat API response and rendering it recursively.', a: `<p><strong>Requirement clarification:</strong> comments can reply to other comments to arbitrary depth, need to render as a nested tree (typically with visual indentation, sometimes capped/collapsed past a max depth), support adding a reply anywhere in the tree, and the data usually arrives from the API as a flat list with parent references that must be built into a tree client-side.</p>
<h4>Building the tree from a flat list</h4>
<pre><code>interface CommentDTO { id: string; parentId: string | null; author: string; text: string; }
interface CommentNode extends CommentDTO { children: CommentNode[]; }

function buildCommentTree(flat: CommentDTO[]): CommentNode[] {
  const nodeById = new Map&lt;string, CommentNode&gt;();
  flat.forEach(c =&gt; nodeById.set(c.id, { ...c, children: [] }));

  const roots: CommentNode[] = [];
  flat.forEach(c =&gt; {
    const node = nodeById.get(c.id)!;
    if (c.parentId === null) {
      roots.push(node);
    } else {
      const parent = nodeById.get(c.parentId);
      parent ? parent.children.push(node) : roots.push(node); // orphaned reply -&gt; treat as root, don't drop it
    }
  });
  return roots;
}
</code></pre>
<h4>Recursive rendering (Composite pattern in practice — see the Composite question)</h4>
<pre><code>function renderComment(node: CommentNode, depth: number, maxDepth = 6): string {
  const indent = Math.min(depth, maxDepth); // cap visual indentation so deep threads don't run off-screen
  const childrenHtml = node.children.map(child =&gt; renderComment(child, depth + 1, maxDepth)).join('');
  return \`
    &lt;div class="comment" style="margin-left: \${indent * 16}px"&gt;
      &lt;strong&gt;\${node.author}&lt;/strong&gt;: \${node.text}
      \${childrenHtml}
    &lt;/div&gt;
  \`;
}
// In React: a &lt;Comment node={node} depth={depth} /&gt; component that maps node.children
// to more &lt;Comment&gt; elements is the same recursion, expressed declaratively.
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>O(n) tree building via a single Map pass</strong> (create all nodes first, then wire up parent/child links) avoids the O(n²) trap of, for each comment, searching the whole flat list for its parent.</li>
<li><strong>Orphan handling:</strong> real APIs occasionally return a reply whose parent was deleted or hasn't loaded yet (pagination) — silently dropping orphaned replies loses user content, so promoting them to root-level (or a clearly marked "reply to a deleted comment") is safer than a crash or silent loss.</li>
<li><strong>Capping visual depth</strong> (not tree depth) keeps deeply nested threads readable — Reddit-style UIs flatten or add a "continue thread" link past a certain depth rather than indenting infinitely off-screen.</li>
<li><strong>Adding a reply</strong> means inserting a new node as a child of the target id in the tree (or, more robustly, appending to the flat list with the right <code>parentId</code> and re-running <code>buildCommentTree</code>, simpler to keep consistent with server state after a refetch).</li>
</ul>
<p><strong>Interview insight:</strong> the O(n) vs O(n²) tree-construction detail and the orphan-handling edge case are the two things that separate "I can recurse" from "I've built this against a real, occasionally-messy API" — both are worth raising unprompted.</p>`, difficulty: 'medium', tags: ['frontend-machine-coding', 'nested-comments', 'recursion'] },
      { id: 'lld-49', q: 'Design a form validation engine with composable rules, cross-field validation, and async checks.', a: `<p><strong>Requirement clarification:</strong> validate form fields against composable rules (required, min/max length, pattern, custom async checks like "username is available"), support cross-field validation (password confirmation, date ranges), collect all errors per field, and re-validate efficiently as the user types without redundant work.</p>
<h4>Core design: composable validator functions</h4>
<pre><code>type ValidationResult = string | null; // null = valid, string = error message
type Validator&lt;T = any&gt; = (value: T, formValues?: Record&lt;string, any&gt;) =&gt; ValidationResult | Promise&lt;ValidationResult&gt;;

const required = (message = 'Required'): Validator =&gt;
  (value) =&gt; (value === undefined || value === null || value === '' ? message : null);

const minLength = (min: number, message?: string): Validator&lt;string&gt; =&gt;
  (value) =&gt; (value.length &lt; min ? message ?? \`Must be at least \${min} characters\` : null);

const pattern = (regex: RegExp, message: string): Validator&lt;string&gt; =&gt;
  (value) =&gt; (regex.test(value) ? null : message);

// cross-field validator reads other form values via the second argument
const matchesField = (otherField: string, message: string): Validator =&gt;
  (value, formValues) =&gt; (value === formValues?.[otherField] ? null : message);

function compose&lt;T&gt;(...validators: Validator&lt;T&gt;[]): Validator&lt;T&gt; {
  return async (value, formValues) =&gt; {
    for (const validate of validators) {
      const error = await validate(value, formValues); // stop at first failure — most UX-friendly ordering
      if (error) return error;
    }
    return null;
  };
}
</code></pre>
<h4>Engine wiring per-field and whole-form validation</h4>
<pre><code>class FormValidator&lt;T extends Record&lt;string, any&gt;&gt; {
  constructor(private schema: { [K in keyof T]?: Validator&lt;T[K]&gt; }) {}

  async validateField&lt;K extends keyof T&gt;(field: K, value: T[K], formValues: T): Promise&lt;ValidationResult&gt; {
    const validator = this.schema[field];
    return validator ? validator(value, formValues) : null;
  }

  async validateAll(formValues: T): Promise&lt;Partial&lt;Record&lt;keyof T, string&gt;&gt;&gt; {
    const entries = await Promise.all(
      (Object.keys(this.schema) as (keyof T)[]).map(async (field) =&gt; {
        const error = await this.validateField(field, formValues[field], formValues);
        return [field, error] as const;
      })
    );
    return Object.fromEntries(entries.filter(([, error]) =&gt; error !== null)) as Partial&lt;Record&lt;keyof T, string&gt;&gt;;
  }
}

interface SignupForm { username: string; password: string; confirmPassword: string; }

const validator = new FormValidator&lt;SignupForm&gt;({
  username: compose(required(), minLength(3)),
  password: compose(required(), minLength(8), pattern(/[0-9]/, 'Must contain a number')),
  confirmPassword: compose(required(), matchesField('password', 'Passwords must match')),
});
</code></pre>
<h4>Design reasoning</h4>
<ul>
<li><strong>Validators as plain composable functions</strong> (not classes) mirror the Strategy pattern with minimal ceremony — new rules are new functions, and <code>compose()</code> is just function-array reduction, making rules trivially unit-testable in isolation from any form/UI code.</li>
<li><strong>Async-first signature</strong> from the start (<code>Promise&lt;ValidationResult&gt;</code>) means sync validators (implicitly wrapped, since awaiting a non-promise just resolves immediately) and async ones (a debounced "is this username taken" API call) share one interface — retrofitting async support later would mean touching every call site.</li>
<li><strong>Cross-field validation via a <code>formValues</code> second argument</strong> avoids needing a separate validation pathway for fields that depend on other fields — <code>matchesField</code> is just another validator with the same shape.</li>
<li><strong>Stop-at-first-error per field vs collect-all-across-fields:</strong> this design shows the first error per individual field (better single-field UX) but collects all failing fields in <code>validateAll</code> (a complete form-level error summary) — a deliberate asymmetry worth stating explicitly.</li>
</ul>
<p><strong>Interview insight:</strong> the sync/async-unification and the field-level "stop at first" vs form-level "collect all" distinction are the two design decisions interviewers probe for — most naive first-draft answers either force everything synchronous (breaking on the first async uniqueness check requirement) or return only a boolean instead of field-specific messages. Mentioning libraries (Zod, Yup, react-hook-form's resolver pattern) shows awareness that this is a solved problem in practice, while still being able to build it from scratch.</p>`, difficulty: 'hard', tags: ['frontend-machine-coding', 'form-validation'] }
    ]},
    { title: 'API & Schema Design as LLD', questions: [
      { id: 'lld-50', q: 'Design the class/entity model for an e-commerce checkout: how do Cart, Order, Product, and Payment relate to each other?', a: `<p>The core mistake in a first-draft e-commerce model is treating <code>Cart</code> and <code>Order</code> as the same entity with a status flag. They have fundamentally different lifecycles and consistency requirements, so they should be separate classes.</p>
<h4>Product vs line items — snapshot pricing</h4>
<p><code>Product</code> is mutable and its price/name can change at any time. If an <code>Order</code> just stored a <code>productId</code>, changing the price tomorrow would silently rewrite the price of an order placed last week. So every order line item must snapshot the fields that matter at purchase time.</p>
<pre><code>interface Product {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
}

interface CartItem {
  productId: string;
  quantity: number;
  // price NOT stored here — Cart always reflects current catalog price
}

class Cart {
  private items = new Map&lt;string, CartItem&gt;();
  constructor(readonly userId: string) {}

  addItem(productId: string, quantity: number): void {
    const existing = this.items.get(productId);
    this.items.set(productId, { productId, quantity: (existing?.quantity ?? 0) + quantity });
  }

  toItems(): CartItem[] { return [...this.items.values()]; }
}

// Snapshot taken at checkout time — decoupled from live Product data
interface OrderLineItem {
  productId: string;
  productName: string;    // snapshot
  unitPriceCents: number; // snapshot
  quantity: number;
}

type OrderStatus = 'created' | 'payment_pending' | 'paid' | 'fulfilled' | 'cancelled' | 'refunded';

class Order {
  readonly id: string;
  readonly userId: string;
  readonly lineItems: OrderLineItem[];
  private status: OrderStatus = 'created';
  readonly createdAt: Date;

  constructor(id: string, userId: string, lineItems: OrderLineItem[]) {
    this.id = id;
    this.userId = userId;
    this.lineItems = lineItems; // immutable after creation
    this.createdAt = new Date();
  }

  totalCents(): number {
    return this.lineItems.reduce((sum, li) =&gt; sum + li.unitPriceCents * li.quantity, 0);
  }

  transitionTo(next: OrderStatus): void {
    const allowed: Record&lt;OrderStatus, OrderStatus[]&gt; = {
      created: ['payment_pending', 'cancelled'],
      payment_pending: ['paid', 'cancelled'],
      paid: ['fulfilled', 'refunded'],
      fulfilled: ['refunded'],
      cancelled: [],
      refunded: [],
    };
    if (!allowed[this.status].includes(next)) {
      throw new Error(\`Cannot transition order from \${this.status} to \${next}\`);
    }
    this.status = next;
  }
}
</code></pre>
<h4>Payment as its own aggregate</h4>
<p><code>Payment</code> should not be a field on <code>Order</code> — it is a one-to-many relationship (a single order can have multiple payment attempts: a failed card, then a successful wallet charge, or a partial refund later). Modeling it as a separate entity referencing <code>orderId</code> keeps the retry history auditable.</p>
<pre><code>interface Payment {
  id: string;
  orderId: string;
  amountCents: number;
  method: 'card' | 'upi' | 'wallet';
  status: 'pending' | 'succeeded' | 'failed' | 'refunded';
  gatewayReference?: string;
  createdAt: Date;
}
</code></pre>
<p><strong>Interview framing:</strong> the two decisions interviewers listen for are (1) snapshotting price/name onto the order line item instead of foreign-keying live product data, and (2) making <code>Payment</code> a separate one-to-many entity instead of a status field on <code>Order</code> — both stem from recognizing that <code>Order</code> is an immutable historical record, while <code>Cart</code> and <code>Product</code> are live, mutable state.</p>`, difficulty: 'medium', tags: ['api-design', 'entity-modeling', 'e-commerce'] },
      { id: 'lld-51', q: 'You need to model polymorphic payment methods (CreditCardPayment, UpiPayment, WalletPayment) in a relational database. Compare single table inheritance, class table inheritance, and concrete table inheritance.', a: `<p>Start from the TypeScript class hierarchy an application naturally wants:</p>
<pre><code>abstract class Payment {
  constructor(readonly id: string, readonly orderId: string, readonly amountCents: number) {}
}
class CreditCardPayment extends Payment {
  constructor(id: string, orderId: string, amountCents: number, readonly last4: string, readonly authCode: string) { super(id, orderId, amountCents); }
}
class UpiPayment extends Payment {
  constructor(id: string, orderId: string, amountCents: number, readonly vpa: string) { super(id, orderId, amountCents); }
}
class WalletPayment extends Payment {
  constructor(id: string, orderId: string, amountCents: number, readonly walletProvider: string) { super(id, orderId, amountCents); }
}
</code></pre>
<p>The question is how this maps onto tables. There are three classic strategies, and the tradeoff is always the same axis: <strong>query simplicity vs schema integrity</strong>.</p>
<h4>Single Table Inheritance (STI)</h4>
<p>One <code>payments</code> table with every subtype's columns plus a discriminator column (<code>type</code>).</p>
<pre><code>CREATE TABLE payments (
  id UUID PRIMARY KEY,
  order_id UUID NOT NULL,
  amount_cents INT NOT NULL,
  type VARCHAR NOT NULL, -- 'credit_card' | 'upi' | 'wallet'
  last4 VARCHAR NULL,
  auth_code VARCHAR NULL,
  vpa VARCHAR NULL,
  wallet_provider VARCHAR NULL
);
</code></pre>
<p><strong>Pros:</strong> querying "all payments for an order" is a single table scan, no joins, trivially fast. <strong>Cons:</strong> the table gets sparser (more NULL columns) as subtypes grow; the DB can't enforce "credit card payments must have <code>last4</code>" with a NOT NULL constraint since the column is shared; adding a subtype means an ALTER TABLE on a large hot table.</p>
<h4>Class Table Inheritance (CTI)</h4>
<p>A base <code>payments</code> table with common columns, plus one table per subtype sharing the same primary key as a foreign key.</p>
<pre><code>CREATE TABLE payments (id UUID PRIMARY KEY, order_id UUID NOT NULL, amount_cents INT NOT NULL, type VARCHAR NOT NULL);
CREATE TABLE credit_card_payments (payment_id UUID PRIMARY KEY REFERENCES payments(id), last4 VARCHAR NOT NULL, auth_code VARCHAR NOT NULL);
CREATE TABLE upi_payments (payment_id UUID PRIMARY KEY REFERENCES payments(id), vpa VARCHAR NOT NULL);
</code></pre>
<p><strong>Pros:</strong> fully normalized — every column can be NOT NULL where it should be, and adding a subtype is a new table, not an ALTER on the shared one. <strong>Cons:</strong> reading a full <code>CreditCardPayment</code> needs a join; reading "all payments" polymorphically needs a join per subtype or a UNION, which gets expensive with many subtypes.</p>
<h4>Concrete Table Inheritance</h4>
<p>Each subtype gets its own fully self-contained table, duplicating the base columns.</p>
<pre><code>CREATE TABLE credit_card_payments (id UUID PRIMARY KEY, order_id UUID NOT NULL, amount_cents INT NOT NULL, last4 VARCHAR NOT NULL, auth_code VARCHAR NOT NULL);
CREATE TABLE upi_payments (id UUID PRIMARY KEY, order_id UUID NOT NULL, amount_cents INT NOT NULL, vpa VARCHAR NOT NULL);
</code></pre>
<p><strong>Pros:</strong> zero joins ever, each table is simple and independently indexable/shardable. <strong>Cons:</strong> base columns are duplicated across N tables (schema drift risk if one is updated and others aren't); a foreign key from another table (e.g. <code>refunds.payment_id</code>) can no longer point at "any payment" with a single FK constraint since there's no shared table/ID space to reference; querying "all payments this month across types" requires a UNION ALL.</p>
<h4>Which to pick</h4>
<ul>
<li>Few subtypes, mostly-shared columns, and you frequently query across all of them polymorphically → <strong>STI</strong> (this is what most ORMs like TypeORM/Sequelize default to).</li>
<li>Subtypes have meaningfully different, large sets of NOT-NULL-required columns, and you rarely need a cross-type query → <strong>CTI</strong>.</li>
<li>Subtypes are queried almost exclusively by their own type (e.g. a reporting pipeline that only ever looks at credit card payments) and rarely polymorphically → <strong>Concrete</strong>.</li>
</ul>
<p><strong>Interview insight:</strong> most candidates only know STI exists because it's the ORM default. Naming CTI and concrete-table as alternatives, and framing the choice around "how often do you need a polymorphic query vs a per-type NOT NULL constraint" is what separates a strong answer.</p>`, difficulty: 'hard', tags: ['orm', 'schema-design', 'inheritance'] },
      { id: 'lld-52', q: 'How do you design an idempotent API endpoint? Implement an idempotent payment-charge endpoint using idempotency keys.', a: `<p>An endpoint is idempotent if calling it N times with the same input produces the same result as calling it once — critical for payment APIs, where a client retrying a timed-out request must never double-charge the customer. <code>GET</code>/<code>PUT</code>/<code>DELETE</code> are naturally idempotent by HTTP semantics; <code>POST</code> (e.g. "charge this card") is not, so it needs an explicit mechanism: the <strong>idempotency key</strong>.</p>
<h4>Protocol</h4>
<p>The client generates a unique key (a UUID) per logical operation — not per HTTP attempt — and sends it on every retry of that same operation:</p>
<pre><code>POST /charges
Idempotency-Key: 5b95c8a1-...
{ "orderId": "o_123", "amountCents": 199900 }
</code></pre>
<p>The server persists a record mapping <code>(key) → (request fingerprint, status, response)</code> and uses a DB unique constraint to atomically "claim" the key before doing any real work, so two concurrent retries can't both proceed.</p>
<pre><code>interface IdempotencyRecord {
  key: string;
  requestHash: string;      // hash of the request body — detects key reuse with a different payload
  status: 'in_progress' | 'completed';
  responseBody?: unknown;
  responseStatus?: number;
  createdAt: Date;
}

class IdempotentChargeService {
  constructor(
    private store: IdempotencyStore,   // backed by a DB table with a UNIQUE(key) constraint
    private paymentGateway: PaymentGateway
  ) {}

  async charge(key: string, req: ChargeRequest): Promise&lt;ChargeResponse&gt; {
    const requestHash = hash(JSON.stringify(req));

    const existing = await this.store.findByKey(key);
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new HttpError(422, 'Idempotency key reused with a different request body');
      }
      if (existing.status === 'completed') {
        return existing.responseBody as ChargeResponse; // safe replay — return cached result
      }
      // status === 'in_progress': another attempt is mid-flight (e.g. a racing retry)
      throw new HttpError(409, 'Request with this idempotency key is already being processed');
    }

    // Atomic claim: INSERT ... ON CONFLICT DO NOTHING relies on the UNIQUE(key) constraint
    const claimed = await this.store.tryInsert({ key, requestHash, status: 'in_progress' });
    if (!claimed) {
      // Lost the race to a concurrent request with the same key — recurse to read its result
      return this.charge(key, req);
    }

    try {
      const result = await this.paymentGateway.charge(req.amountCents, req.token);
      await this.store.markCompleted(key, 200, result);
      return result;
    } catch (err) {
      await this.store.delete(key); // allow a genuine retry after a failed attempt
      throw err;
    }
  }
}
</code></pre>
<h4>Design details that matter</h4>
<ul>
<li><strong>The unique constraint does the concurrency control</strong> — not application-level locking. Two requests racing to insert the same key: one insert succeeds, the other fails the constraint and falls back to reading the already-claimed record.</li>
<li><strong>Hashing the request body</strong> catches a client bug that reuses a key across genuinely different requests (e.g. a UUID generated once and hard-coded) — silently returning the first charge's amount for a different amount would be a serious bug to mask.</li>
<li><strong>TTL/cleanup</strong>: idempotency keys don't need to live forever — a 24-hour expiry (matching the client's realistic retry window) keeps the store bounded.</li>
<li><strong>Only mutate downstream state inside the claimed section</strong> — the actual gateway call happens strictly after the atomic claim succeeds, so "claim then act" ordering is what prevents double-charging, not the hash check alone.</li>
</ul>
<p><strong>Interview insight:</strong> the detail interviewers listen for is the atomic claim via a DB unique constraint (not a read-then-write check-then-act, which has a race window), plus explicitly handling the "reused key, different payload" case as a client error rather than silently overwriting or silently replaying.</p>`, difficulty: 'medium', tags: ['idempotency', 'api-design', 'payments'] },
      { id: 'lld-53', q: 'Offset-based vs cursor-based pagination: what are the tradeoffs, and how would you implement cursor-based pagination for an orders list?', a: `<p>Both aim to fetch large result sets in pages, but they behave very differently under scale and concurrent writes.</p>
<h4>Offset-based pagination</h4>
<pre><code>SELECT * FROM orders ORDER BY created_at DESC LIMIT 20 OFFSET 40;
</code></pre>
<p><strong>Pros:</strong> trivial to implement, supports jumping to an arbitrary page number ("go to page 7"), and total page count is easy to compute from a row count.</p>
<p><strong>Cons:</strong> the database still has to scan and discard the first <code>OFFSET</code> rows every time, so cost grows linearly with page depth — page 1000 is far slower than page 1. Worse, it's unstable under concurrent writes: if a new row is inserted at the top while a user is on page 2, every row shifts by one, causing a duplicate or a skipped row between pages.</p>
<h4>Cursor-based pagination</h4>
<p>Instead of a numeric offset, the client passes an opaque cursor encoding the last row it saw, and the query resumes strictly after that row using an indexed comparison rather than a skip:</p>
<pre><code>interface Cursor { createdAt: string; id: string; } // id as tiebreaker for equal timestamps

function encodeCursor(c: Cursor): string {
  return Buffer.from(JSON.stringify(c)).toString('base64url');
}
function decodeCursor(raw: string): Cursor {
  return JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
}

interface Page&lt;T&gt; { items: T[]; nextCursor: string | null; }

async function listOrders(pageSize: number, cursor?: string): Promise&lt;Page&lt;Order&gt;&gt; {
  const after = cursor ? decodeCursor(cursor) : null;

  // Composite keyset comparison — requires a composite index on (created_at, id)
  const rows = await db.query(
    \`SELECT * FROM orders
     WHERE ($1::timestamp IS NULL OR (created_at, id) &lt; ($1, $2))
     ORDER BY created_at DESC, id DESC
     LIMIT $3\`,
    [after?.createdAt ?? null, after?.id ?? null, pageSize + 1] // fetch one extra to know if there's a next page
  );

  const hasMore = rows.length &gt; pageSize;
  const items = hasMore ? rows.slice(0, pageSize) : rows;
  const last = items[items.length - 1];

  return {
    items,
    nextCursor: hasMore &amp;&amp; last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
  };
}
</code></pre>
<p><strong>Pros:</strong> O(log n) via the composite index regardless of how deep you page, and stable under concurrent inserts/deletes since it never re-derives position from a count — a new row above the cursor simply doesn't affect rows after it. <strong>Cons:</strong> can't jump to an arbitrary page number (only "next"/"previous" relative to a cursor), and the sort must be over columns with a stable total order (hence the <code>id</code> tiebreaker — two orders with an identical timestamp would otherwise be nondeterministically ordered and could be skipped or duplicated across pages).</p>
<p><strong>Interview insight:</strong> naming the concurrent-mutation instability of offset pagination (not just "it's slow") and knowing that the cursor needs a tiebreaker column for a total order are the two signals of real experience with this problem — most candidates only mention the performance angle.</p>`, difficulty: 'medium', tags: ['pagination', 'api-design'] },
      { id: 'lld-54', q: 'Design the retry logic for an HTTP client SDK: implement exponential backoff with jitter in TypeScript.', a: `<p>Blind retries are dangerous: retrying immediately on failure multiplies load on an already-struggling server (a "retry storm"), and retrying every error type (including 4xx client errors) wastes calls that will never succeed. A good SDK retry layer needs three things: a <strong>classification</strong> of what's retryable, <strong>exponential backoff</strong> so retry pressure decreases request rate rather than amplifying it, and <strong>jitter</strong> so many clients failing at the same moment don't all retry in lockstep.</p>
<h4>What's retryable</h4>
<ul>
<li>Network errors (connection reset, timeout) — always retryable.</li>
<li><code>5xx</code> — retryable (transient server issue).</li>
<li><code>429 Too Many Requests</code> — retryable, but prefer the server's <code>Retry-After</code> header over the computed backoff if present.</li>
<li><code>4xx</code> other than 429 — never retryable; the request is malformed or unauthorized and retrying won't help.</li>
</ul>
<h4>Full-jitter exponential backoff</h4>
<pre><code>interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
}

function isRetryable(err: HttpError): boolean {
  if (err.code === 'NETWORK_ERROR') return true;
  if (err.status === 429) return true;
  if (err.status &gt;= 500) return true;
  return false;
}

function computeDelay(attempt: number, opts: RetryOptions): number {
  const exponential = Math.min(opts.maxDelayMs, opts.baseDelayMs * 2 ** attempt);
  // "Full jitter" (AWS's recommended formula): uniformly random between 0 and the capped exponential value,
  // rather than a fixed exponential delay — this is what actually decorrelates simultaneous retries.
  return Math.random() * exponential;
}

async function withRetry&lt;T&gt;(fn: () =&gt; Promise&lt;T&gt;, opts: RetryOptions): Promise&lt;T&gt; {
  let lastError: HttpError | undefined;

  for (let attempt = 0; attempt &lt; opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const httpError = err as HttpError;
      lastError = httpError;

      if (!isRetryable(httpError) || attempt === opts.maxAttempts - 1) {
        throw httpError;
      }

      const serverDelay = httpError.status === 429 ? httpError.retryAfterMs : undefined;
      const delay = serverDelay ?? computeDelay(attempt, opts);
      await sleep(delay);
    }
  }
  throw lastError; // unreachable in practice, satisfies the type checker
}

const sleep = (ms: number) =&gt; new Promise&lt;void&gt;((resolve) =&gt; setTimeout(resolve, ms));
</code></pre>
<h4>Design notes</h4>
<ul>
<li><strong>Full jitter over "equal jitter" or no jitter:</strong> AWS's own retry research found full jitter (uniform random in <code>[0, cap]</code>) produces the least total client-side retry traffic under contention compared to constant or exponential-without-jitter backoff.</li>
<li><strong>Respecting <code>Retry-After</code> over the local backoff calculation</strong> whenever the server provides it — the server has direct knowledge of its own recovery time (e.g. rate-limit window reset), which is strictly better information than a client guessing.</li>
<li><strong>Idempotency is a prerequisite</strong>, not optional: retrying a non-idempotent <code>POST /charges</code> without the idempotency-key mechanism from the earlier question would double-charge on every retried timeout — retry logic and idempotency design are two halves of the same reliability story.</li>
<li><strong>A cap on <code>maxAttempts</code> and <code>maxDelayMs</code></strong> bounds worst-case latency — an SDK that retries forever turns a transient blip into a hung caller.</li>
</ul>
<p><strong>Interview insight:</strong> naming "full jitter" specifically (not just "add some randomness") and correctly excluding non-429 4xx errors from the retryable set are the two details that distinguish a candidate who has actually operated a client SDK against a real, imperfect network from one reciting backoff in the abstract.</p>`, difficulty: 'hard', tags: ['sdk-design', 'retry', 'resilience'] },
      { id: 'lld-55', q: 'Should an SDK/client library rate-limit itself? How does that differ from the server-side rate limiter you would design for an API?', a: `<p>Yes — but it plays a different role than the server-side limiter (like the token-bucket/sliding-window limiter designed earlier for protecting an API from its callers). Client-side and server-side rate limiting solve two different problems and neither replaces the other.</p>
<h4>Server-side: protection</h4>
<p>The server enforces limits because it cannot trust the client to behave — a malicious or buggy client could otherwise exhaust shared resources for everyone. This must live on the server regardless of what any SDK does.</p>
<h4>Client-side: efficiency and good citizenship</h4>
<p>An SDK adds its own throttling for a different reason: to avoid <em>wasting round-trips</em> on requests it already knows will be rejected, and to smooth its own burstiness so it doesn't repeatedly hit 429s and fall into pure retry-backoff mode.</p>
<pre><code>class ThrottledClient {
  private bucket: TokenBucket; // same TokenBucket class as the server-side rate limiter design

  constructor(requestsPerSecond: number) {
    this.bucket = new TokenBucket(requestsPerSecond, requestsPerSecond);
  }

  async request&lt;T&gt;(fn: () =&gt; Promise&lt;T&gt;): Promise&lt;T&gt; {
    while (!this.bucket.tryConsume()) {
      await sleep(50); // small poll interval before re-checking the bucket
    }
    return fn();
  }

  // Server tells us our actual budget — adapt rather than guessing
  onRateLimitHeaders(remaining: number, resetSeconds: number): void {
    this.bucket.adjustRate(remaining / resetSeconds);
  }
}
</code></pre>
<ul>
<li><strong>Reusing the same token-bucket algorithm</strong> client-side is natural — it's the identical bursty-traffic-smoothing problem, just applied to outgoing rather than incoming requests.</li>
<li><strong>Adapting to <code>X-RateLimit-Remaining</code>/<code>X-RateLimit-Reset</code> response headers</strong> lets the client match the server's actual configured limit instead of guessing a hardcoded number — important because that limit can change server-side without an SDK release.</li>
<li><strong>Never a substitute for server enforcement</strong> — a client too old, buggy, or malicious to run the throttling code must not be able to bypass the limit, which is why the authoritative check always stays server-side.</li>
</ul>
<p><strong>Interview insight:</strong> this is a short, judgment-based question — the answer interviewers want is simply "client-side limiting is an optimization for the well-behaved case, server-side is the actual security/fairness boundary," plus the observation that both can literally share the same token-bucket implementation.</p>`, difficulty: 'easy', tags: ['sdk-design', 'rate-limiting'] },
      { id: 'lld-56', q: 'Design a generic Repository pattern in TypeScript that works across Product, Order, and User entities. What are its limitations?', a: `<p>A repository abstracts persistence behind a collection-like interface, so business logic depends on "a place to store and retrieve entities" rather than a specific database client. TypeScript generics let one interface serve every entity type without duplicating CRUD boilerplate per entity.</p>
<pre><code>interface Entity { id: string; }

interface Repository&lt;T extends Entity&gt; {
  findById(id: string): Promise&lt;T | null&gt;;
  findAll(): Promise&lt;T[]&gt;;
  save(entity: T): Promise&lt;void&gt;;
  delete(id: string): Promise&lt;void&gt;;
}

class InMemoryRepository&lt;T extends Entity&gt; implements Repository&lt;T&gt; {
  protected store = new Map&lt;string, T&gt;();

  async findById(id: string): Promise&lt;T | null&gt; {
    return this.store.get(id) ?? null;
  }
  async findAll(): Promise&lt;T[]&gt; {
    return [...this.store.values()];
  }
  async save(entity: T): Promise&lt;void&gt; {
    this.store.set(entity.id, entity);
  }
  async delete(id: string): Promise&lt;void&gt; {
    this.store.delete(id);
  }
}

interface Product extends Entity { name: string; category: string; priceCents: number; }

// Entity-specific repositories extend the generic base and add domain-specific queries
class ProductRepository extends InMemoryRepository&lt;Product&gt; {
  async findByCategory(category: string): Promise&lt;Product[]&gt; {
    return [...this.store.values()].filter((p) =&gt; p.category === category);
  }
}
</code></pre>
<p>Swapping <code>InMemoryRepository</code> for a <code>PostgresRepository&lt;T&gt;</code> or <code>DynamoRepository&lt;T&gt;</code> later — implementing the same <code>Repository&lt;T&gt;</code> interface — doesn't require touching any service code that depends only on the interface, which is the main payoff (testability via an in-memory fake, and swappable persistence).</p>
<h4>Where the generic repository breaks down</h4>
<ul>
<li><strong>Query methods don't generalize.</strong> <code>findByCategory</code> is Product-specific; a truly generic repository either stays limited to trivial CRUD or grows an ad-hoc method per entity, defeating the point of a shared abstraction. A <strong>Specification pattern</strong> (composable query objects passed to a single <code>findMatching(spec)</code> method) is the usual next step once queries get varied.</li>
<li><strong>It can hide N+1 problems.</strong> A generic <code>findById</code> called in a loop over related entities looks innocent but issues one query per call — an ORM-backed generic repository often needs an explicit <code>findByIds(ids: string[])</code> / batching escape hatch.</li>
<li><strong>Transactions spanning multiple repositories</strong> (e.g. debit one account and credit another atomically) don't fit a per-entity repository interface cleanly — this typically needs a Unit-of-Work layer sitting above the repositories.</li>
</ul>
<p><strong>Interview insight:</strong> implementing the generic interface correctly is table stakes; naming its limitations unprompted (query specificity, N+1, cross-entity transactions) is what shows the interviewer you've actually used this pattern against a real database rather than only in a tutorial.</p>`, difficulty: 'medium', tags: ['generics', 'repository-pattern', 'design-patterns'] },
      { id: 'lld-57', q: 'How do you evolve an entity/API schema over time without breaking existing clients? Cover additive changes, database migrations, and versioning strategies.', a: `<p>Schema evolution has to satisfy two audiences at once: clients (mobile apps, other services) who can't all upgrade the moment a schema changes, and the database, which can't be altered atomically without downtime at scale. The overarching principle is <strong>additive, non-breaking changes by default</strong>, with an explicit, time-boxed deprecation path for anything else.</p>
<h4>What counts as additive (safe) vs breaking</h4>
<ul>
<li><strong>Safe:</strong> adding a new optional field, adding a new enum value that old clients simply don't recognize yet (as long as they're built to ignore unknown values rather than throw), adding a new endpoint.</li>
<li><strong>Breaking:</strong> renaming or removing a field, changing a field's type, changing a field from optional to required, changing the meaning of an existing enum value, tightening validation on an existing field.</li>
</ul>
<pre><code>// v1
interface OrderResponseV1 {
  id: string;
  totalCents: number;
  status: 'pending' | 'paid' | 'shipped';
}

// v2 — additive only: old clients deserializing this still work, they just don't see the new field
interface OrderResponseV2 extends OrderResponseV1 {
  estimatedDeliveryDate?: string; // optional — absent for old order records, ignorable by old clients
}
</code></pre>
<p>Structural typing means an old client's <code>OrderResponseV1</code>-shaped code keeps compiling and running correctly against v2 responses — the danger is only if a later change removes or repurposes a field the old client actually reads.</p>
<h4>API-level versioning strategies</h4>
<ul>
<li><strong>URI versioning</strong> (<code>/v1/orders</code>, <code>/v2/orders</code>) — explicit and simple to route/cache, but tends to fork server-side code paths and encourages big-bang breaking releases.</li>
<li><strong>Header-based versioning</strong> (<code>Accept: application/vnd.api+json;version=2</code>) — keeps URLs stable, but is less discoverable and harder to test manually.</li>
<li><strong>Field-level/schema evolution</strong> (Protobuf/Avro style: every field has a stable numbered tag, new fields must be optional with defaults, tags are never reused) — avoids ever needing a "v2 of the whole payload," at the cost of more upfront schema discipline.</li>
</ul>
<h4>Database migrations: the expand-contract pattern</h4>
<p>Renaming a column outright locks the table and breaks whichever service hasn't redeployed yet. The safe sequence is:</p>
<ol>
<li><strong>Expand:</strong> add the new column (nullable, or with a default) alongside the old one.</li>
<li><strong>Dual-write:</strong> deploy application code that writes to both old and new columns.</li>
<li><strong>Backfill:</strong> migrate existing rows from old to new column in batches.</li>
<li><strong>Migrate reads:</strong> deploy application code that reads from the new column.</li>
<li><strong>Contract:</strong> once every consumer has been on the new column for a full deploy cycle, drop the old column.</li>
</ol>
<p>Each step is independently deployable and reversible, so a bad deploy at any stage doesn't require a schema rollback — this is what makes it safe on a large, always-on table.</p>
<h4>SDK/client versioning</h4>
<p>Client SDKs consuming these APIs should follow semantic versioning: additive server-side changes require no SDK major bump, but if an SDK itself removes/renames a method, that's a major version bump so consumers upgrade deliberately rather than being silently broken by an in-place update.</p>
<p><strong>Interview insight:</strong> the expand-contract sequence for zero-downtime column changes is the single most concrete, senior-signaling detail here — most candidates can say "add a column, don't rename," but explaining the dual-write-then-backfill-then-cutover ordering (and why each step is independently safe to roll back) is what shows real migration experience.</p>`, difficulty: 'hard', tags: ['api-design', 'versioning', 'migrations'] }
    ]}
  ]
});
