window.QB = window.QB || [];
window.QB.push({
  id: 'html', title: 'HTML', icon: '🧱', order: 1,
  sections: [
    { title: 'Semantic HTML & Accessibility', questions: [
      { id: 'html-1', q: 'Why use semantic HTML elements (header, nav, main, article, section, aside, footer) instead of a div for everything?', a: `<p>Semantic elements describe the <em>meaning</em> of content, not just its visual box. A div or span carries zero information beyond "generic container" — browsers, assistive technology, and search engines learn nothing from it. Semantic tags fix that:</p>
<ul>
<li><strong>Accessibility:</strong> semantic elements automatically get an ARIA landmark role (nav → navigation, main → main, header → banner, footer → contentinfo, aside → complementary). Screen reader users navigate pages by jumping between landmarks — div soup forces them to read everything linearly.</li>
<li><strong>SEO:</strong> crawlers weight content inside &lt;article&gt;/&lt;main&gt; more heavily than content in &lt;aside&gt; or &lt;footer&gt;, and use heading structure to understand topical hierarchy.</li>
<li><strong>Free browser behavior:</strong> &lt;button&gt; gets keyboard support (Enter/Space activate it, focusable by default) and correct default ARIA role for nothing; a div styled as a button needs tabindex, role, keydown handlers, and aria-pressed all reimplemented by hand.</li>
<li><strong>Maintainability:</strong> &lt;main&gt; conveys intent to the next developer instantly; div.wrapper-2 does not.</li>
</ul>
<pre><code>&lt;!-- div soup: no meaning, no landmarks --&gt;
&lt;div class="header"&gt;
  &lt;div class="nav"&gt;...&lt;/div&gt;
&lt;/div&gt;
&lt;div class="main"&gt;
  &lt;div class="article"&gt;...&lt;/div&gt;
&lt;/div&gt;

&lt;!-- semantic: free landmarks + meaning --&gt;
&lt;header&gt;
  &lt;nav&gt;...&lt;/nav&gt;
&lt;/header&gt;
&lt;main&gt;
  &lt;article&gt;...&lt;/article&gt;
&lt;/main&gt;</code></pre>
<p>Rule of thumb: reach for a semantic element first; fall back to div/span only when no element matches the role (a purely presentational wrapper for CSS grid/flex layout, for example).</p>`, difficulty: 'easy', tags: ['semantics', 'accessibility'] },
      { id: 'html-2', q: 'What are ARIA landmark roles, and how do they map to semantic HTML elements?', a: `<p>Landmark roles mark regions of a page that a screen reader user can jump directly to (usually via a rotor/landmarks menu), instead of reading the whole page top to bottom. Most are supplied automatically by native HTML elements — that implicit role is exactly why the previous question's advice matters.</p>
<table><tr><th>Element</th><th>Implicit landmark role</th></tr>
<tr><td>&lt;header&gt; (not inside article/section)</td><td>banner</td></tr>
<tr><td>&lt;nav&gt;</td><td>navigation</td></tr>
<tr><td>&lt;main&gt;</td><td>main</td></tr>
<tr><td>&lt;aside&gt;</td><td>complementary</td></tr>
<tr><td>&lt;footer&gt; (not inside article/section)</td><td>contentinfo</td></tr>
<tr><td>&lt;form&gt; (with accessible name)</td><td>form</td></tr>
<tr><td>&lt;section&gt; (with accessible name)</td><td>region</td></tr>
<tr><td>&lt;search&gt; (or role="search")</td><td>search</td></tr>
</table>
<p>Two gotchas that come up constantly in interviews: (1) &lt;section&gt; only becomes a landmark if it has an accessible name (aria-label or aria-labelledby) — an unnamed section is just a generic grouping, which is intentional so every wrapper section doesn't spam the landmarks list; (2) a page with multiple &lt;nav&gt; elements (primary nav, footer nav, breadcrumbs) produces multiple "navigation" landmarks that sound identical to a screen reader unless each gets a distinguishing aria-label, e.g. &lt;nav aria-label="Breadcrumb"&gt;. A well-structured page typically exposes exactly one banner, one main, and one contentinfo, with as many named navigation/region/complementary landmarks as needed.</p>`, difficulty: 'easy', tags: ['landmarks', 'accessibility'] },
      { id: 'html-3', q: 'Explain aria-label, aria-labelledby, aria-describedby, aria-live, and aria-hidden — what each does and when to use it.', a: `<p>These five attributes cover most real-world ARIA usage beyond roles.</p>
<ul>
<li><strong>aria-label="text":</strong> supplies an accessible name directly as a string, for elements with no visible text (an icon-only close button: &lt;button aria-label="Close"&gt;✕&lt;/button&gt;). Invisible to sighted users, so never use it as a substitute for visible text when visible text is possible — visible label and accessible name should normally match (WCAG 2.5.3).</li>
<li><strong>aria-labelledby="id":</strong> points to the id(s) of one or more elements whose <em>text content</em> becomes the accessible name. Preferred over aria-label when a visible label already exists elsewhere in the DOM, since it keeps a single source of truth. Can reference multiple ids space-separated to concatenate.</li>
<li><strong>aria-describedby="id":</strong> like labelledby but supplies the accessible <em>description</em> (announced after the name, e.g. a password field's hint text or an inline validation error) rather than the name.</li>
<li><strong>aria-live="polite" | "assertive" | "off":</strong> marks a region whose content changes dynamically without a focus change, so screen readers should announce updates. "polite" waits for the user to pause (toast notifications, form-save confirmations); "assertive" interrupts immediately (critical errors, "session about to expire"). Overusing assertive is a common accessibility bug — it talks over whatever the user was doing.</li>
<li><strong>aria-hidden="true":</strong> removes an element and its subtree from the accessibility tree entirely — visually present but invisible to assistive tech. Used for purely decorative icons, duplicate visual content, or off-screen content. Never put aria-hidden="true" on a focusable element (a visible-but-hidden-from-AT button is reachable by keyboard Tab but silent to a screen reader — a serious trap).</li>
</ul>
<h4>Accessible name computation precedence</h4>
<p>Browsers compute an element's accessible name by checking, in order: aria-labelledby → aria-label → native labeling (a &lt;label&gt; for an input, alt for an img, text content for a button) → title attribute as last resort. Knowing this order explains why adding aria-label to an element that already has a &lt;label for&gt; silently overrides the visible label for screen reader users — a frequent real bug.</p>`, difficulty: 'medium', tags: ['aria', 'accessibility'] },
      { id: 'html-4', q: 'What is the accessibility tree, how is it built from the DOM, and how does it differ from the DOM tree?', a: `<p>The accessibility tree is a parallel structure the browser computes alongside the DOM and render tree, specifically to be consumed by assistive technology through platform accessibility APIs (Windows UI Automation / MSAA, macOS NSAccessibility, Linux AT-SPI). Screen readers, switch devices, and voice control never touch the DOM directly — they talk to the OS's accessibility API, which talks to the browser's accessibility tree, which the browser keeps in sync with the DOM.</p>
<h4>How it's built</h4>
<ol>
<li>Walk the DOM (post-style-resolution, so it knows computed CSS).</li>
<li>Prune nodes that shouldn't be exposed: display:none and their subtrees, elements with aria-hidden="true", &lt;script&gt;/&lt;style&gt;/&lt;template&gt; content, and elements with no accessible-tree relevance (some generic spans collapse away).</li>
<li>For every remaining node, compute four core properties: <strong>role</strong> (explicit via role="" or implicit from the tag, e.g. button/link/heading), <strong>name</strong> (via the accessible name computation algorithm described in the previous answer), <strong>description</strong>, and <strong>state/properties</strong> (checked, expanded, disabled, pressed, current value for a slider, etc., sourced from ARIA attributes or native element state).</li>
<li>Expose this tree via the platform API; the OS's screen reader queries it node by node, and re-queries on mutation events the browser fires when the DOM/ARIA state changes.</li>
</ol>
<h4>Differences from the DOM tree</h4>
<ul>
<li><strong>Fewer nodes:</strong> hidden, presentational, and purely structural elements (many wrapper divs) are pruned or flattened out.</li>
<li><strong>Semantic, not structural:</strong> a DOM node is "an element with attributes"; an a11y tree node is "a role + name + state" — visibility:hidden is included in DOM layout consideration differently than the a11y tree, which excludes it entirely (it's not just invisible, it's absent), whereas the DOM keeps the node.</li>
<li><strong>Composite collapsing:</strong> a &lt;button&gt; containing an &lt;svg&gt; icon and a text span may be many DOM nodes but collapses to a single accessible-tree node with one computed name (concatenating the icon's aria-label, if any, with the visible text).</li>
<li><strong>role="presentation"/"none"</strong> strips an element's semantics from the a11y tree while leaving it fully present in the DOM — the reverse of a div you've made interactive with a role, which adds semantics the DOM tag never had.</li>
</ul>
<p><strong>Interview insight:</strong> a great way to demonstrate depth here is mentioning that Chrome DevTools' Accessibility pane (or the "Rendering → Accessibility Tree" view) lets you inspect this tree directly — debugging "why doesn't my screen reader announce this" is almost always a computed-accessible-tree problem, not a DOM problem, and that pane is the fastest way to see the actual role/name/state the browser computed versus what you assumed.</p>`, difficulty: 'hard', tags: ['accessibility-tree', 'dom', 'aria'] },
      { id: 'html-5', q: 'Explain tabindex values 0, -1, and positive numbers, and why positive tabindex is considered an anti-pattern.', a: `<p>tabindex controls whether and how an element participates in sequential keyboard (Tab-key) navigation.</p>
<ul>
<li><strong>tabindex="0":</strong> inserts the element into the natural tab order at its position in the DOM, and makes it focusable if it wasn't already (a div, li, or span becomes Tab-reachable). This is the correct way to make a custom interactive widget (e.g. a div acting as a button) keyboard-focusable while still respecting document order.</li>
<li><strong>tabindex="-1":</strong> removes the element from the Tab sequence entirely, but leaves it programmatically focusable via element.focus() from JavaScript. Essential for focus management: moving focus to a modal's container, a route's heading after SPA navigation, or an error summary after a failed form submit, none of which should themselves be part of the normal Tab flow.</li>
<li><strong>tabindex="1", "2", "3"...:</strong> creates an explicit priority order — all positive-tabindex elements are visited (in ascending order) before any tabindex="0" or naturally-focusable element, regardless of DOM position.</li>
</ul>
<p><strong>Why positive values are an anti-pattern:</strong> they create a second, invisible ordering system that fights the visual/DOM order. The moment two developers each hand-number a different part of the page, or new markup is inserted between existing numbered elements, the tab order silently breaks and no longer matches what's on screen — deeply confusing for keyboard and screen reader users who rely on Tab order matching reading order. It's also unmaintainable: you can't locally reason about tab order from the markup around one element; you have to search the whole document for every tabindex value.</p>
<p>The robust pattern: rely on DOM order for natural tab flow, use tabindex="0" only to add focusability to non-interactive elements you've made interactive, and use tabindex="-1" for programmatic-only focus targets. If elements need to appear in a different tab order than their visual order, the real fix is almost always to reorder the DOM/use CSS to reposition visually, not to hand-roll tabindex numbers.</p>`, difficulty: 'medium', tags: ['tabindex', 'keyboard-navigation', 'accessibility'] },
      { id: 'html-6', q: 'How should focus be managed in single-page applications during route changes and in modal dialogs?', a: `<p>Focus management is the accessibility problem SPAs introduce that traditional multi-page sites get for free. On a full page navigation, the browser resets focus to the top of the new document and a screen reader announces the new page title automatically. Client-side routing does neither — the DOM is swapped by JavaScript, but focus silently stays wherever it was (often on the link that was just clicked), and nothing is announced.</p>
<h4>Route changes</h4>
<ul>
<li>After navigation, programmatically move focus to a sensible target — typically the new page's &lt;h1&gt; (given tabindex="-1" so it's focusable) or a wrapping "page content" container. This resets a keyboard/screen-reader user's position, mirroring the "start of document" behavior of a real navigation.</li>
<li>Update document.title on every route change — many screen readers announce title changes, and it's also how a user finds the right tab.</li>
<li>Use a visually-hidden aria-live="polite" region to announce "Navigated to Settings" for screen readers that don't pick up the focus move alone.</li>
<li>Provide a skip link ("Skip to main content") as the very first focusable element, since SPA layouts often have large persistent navigation a keyboard user would otherwise have to tab through on every route.</li>
</ul>
<h4>Modal dialogs</h4>
<ul>
<li><strong>On open:</strong> move focus into the dialog (to its heading, first interactive control, or the dialog container itself) — don't leave focus on the trigger behind an overlay.</li>
<li><strong>Trap focus while open:</strong> Tab and Shift+Tab must cycle only among the dialog's focusable elements, never escaping to the page behind it (implemented by intercepting keydown and wrapping focus at the first/last focusable child).</li>
<li><strong>On close:</strong> restore focus to the element that opened the dialog — otherwise focus falls back to &lt;body&gt; and the keyboard user is disoriented, having to re-navigate from scratch.</li>
<li>Mark it up with role="dialog" (or role="alertdialog" for a confirmation), aria-modal="true", and an accessible name via aria-labelledby pointing at the dialog's heading; prevent background scroll/interaction.</li>
</ul>
<p>The native &lt;dialog&gt; element with .showModal() implements a large chunk of this for free (top-layer rendering, Escape-to-close, inert background, initial focus), so reach for it before hand-rolling a div-based modal.</p>
<p><strong>Interview insight:</strong> mentioning that you test this with keyboard-only navigation (unplug the mouse) and a screen reader (VoiceOver/NVDA) rather than just visually is exactly the signal that separates candidates who've shipped accessible SPAs from those who've only read about it.</p>`, difficulty: 'hard', tags: ['focus-management', 'spa', 'accessibility'] },
      { id: 'html-7', q: 'What are the WCAG color contrast requirements, what makes good alt text, and when should you use ARIA versus a native element?', a: `<h4>Color contrast (WCAG 1.4.3 / 1.4.6)</h4>
<table><tr><th>Content</th><th>AA (minimum)</th><th>AAA (enhanced)</th></tr>
<tr><td>Normal text</td><td>4.5:1</td><td>7:1</td></tr>
<tr><td>Large text (18pt+/24px+, or 14pt+/19px+ bold)</td><td>3:1</td><td>4.5:1</td></tr>
<tr><td>UI components &amp; graphical objects (1.4.11)</td><td>3:1</td><td>—</td></tr>
</table>
<p>Contrast ratio is computed from relative luminance of foreground vs background, ranging 1:1 (identical) to 21:1 (black on white). Most orgs target AA as the legal/practical baseline; AAA is aspirational and hard to hit with brand colors.</p>
<h4>Alt text best practices</h4>
<ul>
<li>Describe the <em>content or function</em>, not the medium: alt="Revenue grew 40% year over year" not alt="A chart" or "Image of a chart."</li>
<li>Decorative images (spacers, purely visual flourishes) get alt="" (empty, not omitted) so screen readers skip them silently instead of reading the filename.</li>
<li>Images that are links or buttons: describe the destination/action ("Search," "Go to homepage"), not the picture.</li>
<li>Complex images (charts, diagrams): short alt for the gist, plus a longer text alternative nearby or via aria-describedby, since alt text should stay concise.</li>
<li>Never start with "image of" or "picture of" — screen readers already announce the element as an image.</li>
</ul>
<h4>ARIA vs native elements — "no ARIA is better than bad ARIA"</h4>
<p>Native elements (&lt;button&gt;, &lt;a href&gt;, &lt;input&gt;, &lt;select&gt;) give you keyboard support, focus, correct role, and state management for free, tested across every browser/AT combination for decades. A div with role="button" gives you none of that automatically — you must manually add tabindex="0", keydown handlers for both Enter and Space, and manage aria-pressed/aria-disabled yourself. Every one of those is easy to get subtly wrong (e.g. handling only Enter, forgetting Space, forgetting disabled state blocks activation), which produces a worse experience than plain unstyled semantic HTML. The rule: reach for ARIA only when there is no native element that provides the needed semantics (a custom combobox, a tab panel, a tree view) — and when you do, you take on the full contract of implementing that role's expected keyboard interactions, not just its label.</p>`, difficulty: 'medium', tags: ['wcag', 'alt-text', 'aria'] }
    ]},
    { title: 'Document Structure & Metadata', questions: [
      { id: 'html-8', q: 'What does the doctype declaration do, and what is quirks mode versus standards mode? Why does the lang attribute matter?', a: `<p><strong>&lt;!DOCTYPE html&gt;</strong> must be the very first thing in an HTML document. Its only real job today is to tell the browser which rendering mode to use — it is a historical relic of the pre-standards era, not a schema reference.</p>
<ul>
<li><strong>Standards mode:</strong> triggered by the modern HTML5 doctype (&lt;!DOCTYPE html&gt;, case-insensitive). The browser follows current CSS/HTML specs.</li>
<li><strong>Quirks mode:</strong> triggered by a missing or malformed doctype (or certain old, incomplete doctypes). The browser emulates bugs from late-1990s browsers for backward compatibility: the box model treats width/height as including padding and border (like old IE), table cells don't respect certain sizing rules, percentage heights and vertical margins behave inconsistently, and some CSS values are parsed leniently.</li>
<li><strong>Limited/"almost standards" quirks mode:</strong> a middle ground triggered by certain older transitional doctypes, mainly affecting table cell vertical sizing.</li>
</ul>
<p>In practice: always include the exact HTML5 doctype at the very top of every document. Forgetting it (common in copy-pasted fragments or misconfigured templates) silently drops the whole page into quirks mode, causing baffling CSS layout bugs that have nothing to do with the CSS itself.</p>
<h4>The lang attribute</h4>
<p>&lt;html lang="en"&gt; (or "en-US", "hi", etc.) declares the primary language of the document. It matters more than it looks:</p>
<ul>
<li>Screen readers use it to select the correct pronunciation/voice engine — without it, a screen reader may read English text with the wrong accent's phoneme rules, or fail entirely on non-Latin scripts (a required WCAG 3.1.1 success criterion).</li>
<li>Browsers use it for spellcheck dictionaries, hyphenation rules, and font selection for the correct script.</li>
<li>Search engines use it for language-targeted results, and translation tools (Google Translate, browser auto-translate prompts) key off it.</li>
<li>lang can be overridden on a sub-tree (&lt;span lang="fr"&gt;) for mixed-language content, so each phrase is announced/rendered correctly.</li>
</ul>`, difficulty: 'easy', tags: ['doctype', 'quirks-mode', 'lang'] },
      { id: 'html-9', q: 'Explain the key meta tags — charset, viewport, description, robots — and go deep on the viewport meta tag specifically.', a: `<pre><code>&lt;meta charset="utf-8"&gt;
&lt;meta name="viewport" content="width=device-width, initial-scale=1"&gt;
&lt;meta name="description" content="Concise, unique summary shown in search results"&gt;
&lt;meta name="robots" content="index, follow"&gt;</code></pre>
<ul>
<li><strong>charset:</strong> declares the document's character encoding. Must appear within the first 1024 bytes of the file (browsers sniff early bytes before full parsing) — putting it too late, or omitting it, risks the browser guessing wrong and mangling non-ASCII characters. UTF-8 is the correct default for virtually every modern site.</li>
<li><strong>description:</strong> not used for ranking directly, but Google/Bing often show it as the search-result snippet, so it's a click-through-rate lever — should be unique per page, ~150-160 characters.</li>
<li><strong>robots:</strong> controls crawler behavior: index/noindex (include in search results or not), follow/nofollow (follow outbound links or not), plus values like noarchive, nosnippet. A page-level noindex is the reliable way to keep a page out of search results (robots.txt only blocks crawling, not indexing of already-known URLs).</li>
</ul>
<h4>Viewport meta tag in depth</h4>
<p>Mobile browsers historically rendered pages assuming a desktop-width layout (a virtual "layout viewport" of ~980px), then scaled the whole page down to fit the physical screen — producing tiny, unreadable text on a page that had no idea it was on a phone. The viewport meta tag opts out of that emulation:</p>
<ul>
<li><strong>width=device-width:</strong> sets the layout viewport's width to the device's actual CSS-pixel width (not physical pixels — a high-DPI phone might have a device-width of 390px even though its screen has ~1170 physical pixels), so CSS media queries and percentage widths respond to the real screen size.</li>
<li><strong>initial-scale=1:</strong> sets the initial zoom level so 1 CSS pixel = 1 viewport pixel on load, avoiding the browser's default zoomed-out desktop emulation.</li>
<li><strong>maximum-scale=1, user-scalable=no:</strong> actively disables pinch-to-zoom. This is a well-known accessibility anti-pattern — WCAG 1.4.4 requires text to be resizable up to 200%, and low-vision users rely on pinch zoom. Never disable user scaling.</li>
</ul>
<p>Without a viewport meta tag at all, every "responsive" media query you write is effectively dead code on mobile, because the browser never tells the layout engine the real screen width in the first place.</p>`, difficulty: 'medium', tags: ['meta-tags', 'viewport'] },
      { id: 'html-10', q: 'What are the core on-page SEO fundamentals: title tags, heading hierarchy, canonical URLs, and structured data?', a: `<ul>
<li><strong>Title tag:</strong> &lt;title&gt; is the single strongest on-page SEO signal and what's shown as the clickable blue link in search results and the browser tab. Should be unique per page, front-load the important keyword/brand, and stay roughly 50-60 characters before search engines truncate it.</li>
<li><strong>Heading hierarchy:</strong> one conceptual &lt;h1&gt; per page describing its main topic, then &lt;h2&gt;-&lt;h6&gt; nested logically without skipping levels purely for visual size (use CSS for that). Search engines and screen reader users both build a mental outline of the page from headings — a broken hierarchy (h1 → h4 → h2) confuses both.</li>
<li><strong>Canonical URL:</strong> &lt;link rel="canonical" href="https://example.com/product"&gt; tells search engines which URL is the authoritative version when the same content is reachable via multiple URLs (with tracking params, http vs https, www vs non-www, sort-order query strings on a listing page). Without it, duplicate-content variants split ranking signal and can be seen as duplicate content.</li>
<li><strong>Structured data (schema.org via JSON-LD):</strong> a script block describing the page's content in a machine-readable vocabulary, enabling rich results (star ratings, recipe times, breadcrumbs, FAQ accordions) directly in search listings.</li>
</ul>
<pre><code>&lt;script type="application/ld+json"&gt;
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "How the critical rendering path works",
  "author": { "@type": "Person", "name": "Jane Doe" },
  "datePublished": "2026-01-10"
}
&lt;/script&gt;</code></pre>
<p>None of these guarantee ranking — modern search algorithms weigh content quality and backlinks far more — but they're the free, correctness-only wins every page should have, and structured data specifically is the difference between a plain blue link and an eye-catching rich snippet.</p>`, difficulty: 'medium', tags: ['seo', 'structured-data'] },
      { id: 'html-11', q: 'How do Open Graph and Twitter Card meta tags work, and how do you set up a favicon properly?', a: `<h4>Open Graph &amp; Twitter Cards</h4>
<p>When a URL is shared on Facebook, LinkedIn, Slack, WhatsApp, or Twitter/X, the platform's crawler fetches the page and looks for Open Graph (og:) meta tags to build the preview card — without them you get a bare link with no image or description.</p>
<pre><code>&lt;meta property="og:title" content="Article title"&gt;
&lt;meta property="og:description" content="One or two sentence summary"&gt;
&lt;meta property="og:image" content="https://example.com/preview.png"&gt;
&lt;meta property="og:url" content="https://example.com/article"&gt;
&lt;meta property="og:type" content="article"&gt;

&lt;meta name="twitter:card" content="summary_large_image"&gt;
&lt;meta name="twitter:title" content="Article title"&gt;
&lt;meta name="twitter:image" content="https://example.com/preview.png"&gt;</code></pre>
<p>Twitter/X reads its own twitter: namespace but falls back to the equivalent og: tag for everything except twitter:card itself, which is required to pick the large-image layout instead of a small thumbnail. og:image should be an absolute URL, roughly 1200×630 for a good crop across platforms.</p>
<h4>Favicon setup</h4>
<ul>
<li><strong>Fallback:</strong> /favicon.ico at the site root is still auto-requested by some browsers/bookmarking tools with no &lt;link&gt; needed.</li>
<li><strong>Modern explicit link:</strong> &lt;link rel="icon" href="/favicon.svg" type="image/svg+xml"&gt; — an SVG favicon scales cleanly and can even respond to prefers-color-scheme.</li>
<li><strong>iOS home-screen icon:</strong> &lt;link rel="apple-touch-icon" href="/apple-touch-icon.png"&gt; (typically 180×180), since iOS ignores the regular favicon for "Add to Home Screen."</li>
<li><strong>PWA icons:</strong> declared in the web app manifest (manifest.json) referenced via &lt;link rel="manifest"&gt;, providing multiple sizes for Android home screens and app switchers.</li>
</ul>`, difficulty: 'easy', tags: ['open-graph', 'favicon'] },
      { id: 'html-12', q: 'Why is meta refresh considered bad practice compared to a server-side redirect?', a: `<p>&lt;meta http-equiv="refresh" content="5;url=https://example.com/new-page"&gt; tells the browser to reload or navigate after N seconds, entirely client-side. It's a legacy technique with real problems compared to a proper HTTP redirect (301 permanent or 302/307 temporary) issued by the server:</p>
<ul>
<li><strong>No HTTP status code:</strong> the original page returns 200 OK, so search engines don't reliably treat it as a redirect — link equity and ranking signal from the old URL often don't transfer to the new one the way they do with a 301.</li>
<li><strong>Breaks the back button:</strong> since the "redirect" happens after the page has already loaded and is a real navigation, pressing back can bounce the user right back to the page that re-redirects them forward, sometimes trapping them in a loop.</li>
<li><strong>Accessibility violation:</strong> an unannounced, timed navigation away from the current page is disorienting for screen reader and cognitive-disability users, and WCAG explicitly restricts or requires user control over timed meta-refresh redirects (2.2.1/2.2.4).</li>
<li><strong>No control point:</strong> proxies, CDNs, and monitoring tools understand and can act on HTTP 3xx redirects (following them, caching them per rules); a meta refresh is invisible to anything that doesn't render HTML.</li>
</ul>
<p>The correct fix is almost always a server-side or edge/CDN-level 301 (permanent, e.g. page moved) or 302/307 (temporary, e.g. A/B routing) redirect. Meta refresh's only defensible remaining use is a user-initiated, clearly-labeled "You'll be redirected in 5 seconds, click here to go now" pattern where a server redirect genuinely isn't available (e.g. a static file host with no server logic).</p>`, difficulty: 'easy', tags: ['meta-refresh', 'redirects'] }
    ]},
    { title: 'Forms & Validation', questions: [
      { id: 'html-13', q: 'Explain the Constraint Validation API: checkValidity(), reportValidity(), setCustomValidity(), and ValidityState.', a: `<p>Every form control (and the &lt;form&gt; element itself) exposes a live <strong>ValidityState</strong> object via <code>element.validity</code>, with boolean flags describing exactly why a field is invalid: <code>valueMissing</code> (required but empty), <code>typeMismatch</code> (not a valid email/url for that input type), <code>patternMismatch</code> (fails the pattern regex), <code>rangeUnderflow</code>/<code>rangeOverflow</code> (outside min/max), <code>stepMismatch</code>, <code>tooLong</code>/<code>tooShort</code>, <code>badInput</code> (browser couldn't even parse the input, e.g. garbage in a number field), <code>customError</code>, and <code>valid</code> (true only if every other flag is false).</p>
<pre><code>const input = document.querySelector('#email');

// check without showing native UI
if (!input.checkValidity()) {
  console.log(input.validationMessage); // browser's default message
}

// check AND show the native validation bubble, focusing the field
input.reportValidity();

// mark as invalid with a custom message (must clear when fixed!)
input.setCustomValidity('Please use your company email address');
input.reportValidity();
input.setCustomValidity(''); // clears the custom error, or it stays invalid forever</code></pre>
<ul>
<li><strong>checkValidity():</strong> returns a boolean, fires an "invalid" event on failure, but does not surface any UI. Call it on the &lt;form&gt; to validate every control at once.</li>
<li><strong>reportValidity():</strong> same check, but also triggers the browser's native inline error bubble and moves focus to the first invalid field — this is what happens automatically on submit unless you call event.preventDefault().</li>
<li><strong>setCustomValidity(message):</strong> the escape hatch for validation rules HTML attributes can't express (password confirmation matching, server-side uniqueness checks fed back into the DOM). Passing a non-empty string marks the field permanently invalid with that message until you explicitly call setCustomValidity('') again — a very common bug is forgetting to clear it, leaving the field stuck invalid even after the user fixes it.</li>
</ul>
<p>This API lets you build fully custom validation UI while still relying on the browser's native invalid-field semantics (:invalid CSS, accessibility announcements) instead of reinventing them from scratch.</p>`, difficulty: 'medium', tags: ['forms', 'validation'] },
      { id: 'html-14', q: 'What HTML5 input types are available, and what mobile keyboard/UX benefits do they provide?', a: `<p>Beyond generic text, HTML5 defines input types that give three things for free: the correct on-screen keyboard on mobile, a native UI widget where relevant, and baseline browser validation.</p>
<table><tr><th>Type</th><th>Mobile keyboard / widget</th><th>Built-in validation</th></tr>
<tr><td>email</td><td>Keyboard with @ and .com keys</td><td>Basic email format (typeMismatch)</td></tr>
<tr><td>tel</td><td>Numeric telephone keypad</td><td>None (formats vary too much globally)</td></tr>
<tr><td>url</td><td>Keyboard with / and .com keys</td><td>Requires a valid URL scheme</td></tr>
<tr><td>number</td><td>Numeric keypad, stepper arrows</td><td>Non-numeric input rejected; min/max/step</td></tr>
<tr><td>range</td><td>Native slider widget</td><td>Clamped to min/max automatically</td></tr>
<tr><td>date / month / week / time / datetime-local</td><td>Native date/time picker UI</td><td>Enforces valid calendar values</td></tr>
<tr><td>color</td><td>Native color picker/swatch</td><td>Always a valid hex color</td></tr>
<tr><td>search</td><td>"Search" labeled enter key, clear (×) button</td><td>None extra, but semantic</td></tr>
</table>
<p>All of these degrade gracefully in older or unsupporting browsers by falling back to a plain text input, so there is essentially no downside to using the specific type — it's strictly additive UX. They also improve autofill and password-manager matching accuracy (email fields are recognized as email fields), and number/date types avoid a large class of manual parsing/validation code that a plain text input would require.</p>`, difficulty: 'easy', tags: ['forms', 'input-types', 'mobile'] },
      { id: 'html-15', q: 'Native HTML form validation vs JavaScript validation — what are the tradeoffs, and how do you combine them well?', a: `<h4>Native (HTML attributes: required, type, pattern, min/max)</h4>
<p><strong>Pros:</strong> zero JS needed, works even if JavaScript fails to load or hasn't finished loading yet; accessible by default (the browser focuses the first invalid field and announces the error via its own accessible error bubble, tested across every OS/AT combination); trivially declarative.</p>
<p><strong>Cons:</strong> error bubble styling is inconsistent across browsers and hard to theme to match your design system; message wording isn't easily localized without JS overrides; validation timing is coarse (mostly on submit, sometimes on blur, but not fully controllable); genuinely impossible to express cross-field rules (password-confirmation match, "at least one of these three fields filled," conditional requiredness based on another field's value).</p>
<h4>JavaScript validation</h4>
<p><strong>Pros:</strong> full control over UI, real-time as-you-type feedback, arbitrary business logic, easy localization.</p>
<p><strong>Cons:</strong> you must reimplement everything the browser gave you for free — focus management on error, aria-invalid="true" and aria-describedby pointing at the error text, role="alert" or a live region so screen readers announce the new error, and it fails open or closed depending how defensively you wrote it if JS throws.</p>
<h4>The hybrid pattern used in production</h4>
<ol>
<li>Always set native attributes (required, type, pattern, min, max) as a baseline — this is progressive enhancement and an accessibility floor that works even before your JS bundle executes.</li>
<li>Intercept submit, call form.checkValidity() (or per-field), and use novalidate on the &lt;form&gt; only if you're fully replacing the UI — otherwise let native + JS coexist.</li>
<li>Style :invalid / :user-invalid (matches after the user has interacted, avoiding a jarring red border on untouched fields) with CSS instead of fighting native bubbles.</li>
<li>Mirror every JS-only error into ARIA (aria-invalid, aria-describedby) so the accessibility experience matches native behavior.</li>
<li><strong>Always re-validate on the server</strong> — client-side validation of any kind is a UX convenience, never a security boundary; it can be trivially bypassed by anyone crafting requests directly.</li>
</ol>
<p><strong>Interview insight:</strong> the strongest answer explicitly separates "validation for UX" (client, can be skipped/degraded) from "validation for security/data integrity" (server, non-negotiable) — interviewers frequently probe whether candidates conflate the two.</p>`, difficulty: 'hard', tags: ['forms', 'validation'] },
      { id: 'html-16', q: 'What does the autocomplete attribute do, what values are available, and what are its UX/security implications?', a: `<p>autocomplete tells the browser (and password managers) both whether to remember a field's value and, via specific tokens, exactly <em>what kind</em> of data the field represents — enabling accurate autofill rather than generic guessing.</p>
<pre><code>&lt;input type="email" name="email" autocomplete="username"&gt;
&lt;input type="password" name="current-password" autocomplete="current-password"&gt;
&lt;input type="password" name="new-password" autocomplete="new-password"&gt;
&lt;input type="tel" name="phone" autocomplete="tel"&gt;
&lt;input type="text" name="otp" autocomplete="one-time-code"&gt;</code></pre>
<p>Common tokens: name, given-name, family-name, email, tel, street-address, address-line1/2, postal-code, country, cc-number, cc-exp, cc-csc, username, current-password, new-password, one-time-code. On autocomplete="off", note modern browsers largely ignore it for login/password fields specifically (to prevent sites from disabling a security-relevant feature for users), though they still respect it for most other data types.</p>
<h4>UX impact</h4>
<p>Correct tokens are one of the highest-leverage, lowest-effort conversion improvements available: they power one-tap autofill of names/addresses/cards, dramatically cutting form abandonment on mobile where typing is slow and error-prone.</p>
<h4>Security implications</h4>
<ul>
<li><strong>current-password vs new-password</strong> is a meaningful signal, not decoration: on a change-password or sign-up form, using new-password tells the password manager to suggest a strong generated password instead of autofilling the user's existing (possibly compromised) one, and prevents accidentally leaking the current password into a "new password" field via careless autofill.</li>
<li><strong>CVV/CSC fields</strong> are deliberately never autofilled by browsers/password managers as a PCI-adjacent safety measure, regardless of the autocomplete value used.</li>
<li><strong>one-time-code</strong> integrates with SMS OTP autofill (WebOTP API on Android, iOS's native SMS code suggestion), removing a step that's otherwise a common phishing/typo source.</li>
</ul>`, difficulty: 'medium', tags: ['forms', 'autocomplete', 'security'] },
      { id: 'html-17', q: 'GET vs POST for form submission, and multipart/form-data vs application/x-www-form-urlencoded — plus the FormData API.', a: `<h4>GET vs POST</h4>
<table><tr><th></th><th>GET</th><th>POST</th></tr>
<tr><td>Data location</td><td>Appended to URL as a query string</td><td>Sent in the request body</td></tr>
<tr><td>Length limit</td><td>Practical limit ~2000 chars (browser/server dependent)</td><td>No practical limit</td></tr>
<tr><td>Visibility</td><td>Visible in URL, browser history, server logs, referrer headers — never for sensitive data</td><td>Not shown in the URL (still visible over plain HTTP on the wire — use HTTPS)</td></tr>
<tr><td>Idempotent / cacheable / bookmarkable</td><td>Yes — matches HTTP semantics for GET</td><td>No — not cached or bookmarked by default</td></tr>
<tr><td>Typical use</td><td>Search, filters, any read-only query</td><td>Sign-up, checkout, anything mutating or sensitive</td></tr>
</table>
<h4>enctype: multipart/form-data vs application/x-www-form-urlencoded</h4>
<ul>
<li><strong>application/x-www-form-urlencoded (default):</strong> encodes fields as key=value pairs joined by &amp;, with special characters percent-encoded — compact, fine for plain text, cannot carry binary file data.</li>
<li><strong>multipart/form-data:</strong> required whenever a form includes &lt;input type="file"&gt;. Splits the body into parts separated by a boundary string, each part carrying its own headers (including filename and content-type for file parts), allowing raw binary data alongside text fields. Heavier framing overhead, but the only option for uploads.</li>
</ul>
<h4>FormData API</h4>
<pre><code>const formData = new FormData(formEl); // captures every named control, including files
formData.append('extra', 'value');
fetch('/submit', { method: 'POST', body: formData });
// the browser sets Content-Type: multipart/form-data; boundary=... automatically —
// never set that header manually, or the boundary will be wrong</code></pre>
<p>FormData works equally well for AJAX submission of both plain and file-carrying forms, and .entries()/.get()/.getAll()/.delete() give a convenient key-value interface for reading or mutating it before sending.</p>`, difficulty: 'medium', tags: ['forms', 'http', 'formdata'] },
      { id: 'html-18', q: 'How do fieldset, legend, and label associate with form controls, and what do required, pattern, min, and max do?', a: `<pre><code>&lt;fieldset&gt;
  &lt;legend&gt;Shipping address&lt;/legend&gt;
  &lt;label for="zip"&gt;ZIP code&lt;/label&gt;
  &lt;input id="zip" name="zip" required pattern="[0-9]{5}" title="5-digit ZIP code"&gt;
&lt;/fieldset&gt;</code></pre>
<ul>
<li><strong>fieldset + legend:</strong> groups a set of related controls (a radio button group, an address block, a date-of-birth split into three selects) under one heading. A screen reader announces the legend text as context before announcing each individual control inside — critical for a group of otherwise-ambiguous radio buttons like "Yes / No" that need the question restated.</li>
<li><strong>label (for/id, or wrapping):</strong> creates the programmatic association that gives a control its accessible name. &lt;label for="zip"&gt; must match the input's id; alternatively &lt;label&gt;wrap the input&lt;/label&gt; associates implicitly. This association does double duty: clicking anywhere on the label text focuses/activates the control (hugely important for small checkboxes/radio buttons where the visual hit target is otherwise tiny), and it's what a screen reader announces as the field's name.</li>
</ul>
<h4>Validation attributes</h4>
<ul>
<li><strong>required:</strong> the field must have a value before the form submits; triggers valueMissing in ValidityState and :invalid styling.</li>
<li><strong>pattern:</strong> a regular expression (implicitly anchored, matches the whole value) the value must satisfy — always pair with a title attribute, since that's what many browsers surface as the hint/error text and it also helps AT users understand the expected format.</li>
<li><strong>min / max:</strong> bounds for number, range, and date-family inputs.</li>
<li><strong>step:</strong> the increment granularity for number/range/date inputs (e.g. step="0.01" for currency, step="5" for a slider in fives).</li>
</ul>
<p>All of these are checked automatically on submit via the Constraint Validation API without a line of JavaScript, and combine with :invalid/:required CSS pseudo-classes for zero-JS visual feedback.</p>`, difficulty: 'easy', tags: ['forms', 'fieldset', 'semantics'] }
    ]},
    { title: 'Browser Parsing & Rendering (Critical Rendering Path)', questions: [
      { id: 'html-19', q: 'Walk through HTML parsing: how does the browser turn a byte stream into the DOM?', a: `<p>HTML parsing runs in two coupled stages defined by the WHATWG HTML spec, deliberately designed to be error-tolerant (unlike XML, malformed HTML never "fails to parse" — it's always coerced into some tree).</p>
<ol>
<li><strong>Byte stream → characters:</strong> bytes are decoded into characters using the declared or sniffed encoding (the meta charset tag, an HTTP Content-Type header, or a byte-order-mark).</li>
<li><strong>Tokenization:</strong> a state-machine tokenizer consumes characters and emits tokens — StartTag, EndTag, Character, Comment, DOCTYPE — switching between named states (Data, TagOpen, TagName, AttributeName, etc.) character by character.</li>
<li><strong>Tree construction:</strong> a second state machine consumes tokens and builds the DOM tree, maintaining a <strong>stack of open elements</strong> and a current "insertion mode" (e.g. "in head," "in body," "in table") that changes how tokens are interpreted. This is where HTML's famous leniency lives: an unclosed &lt;p&gt; is auto-closed when a new block element starts; improperly nested tags like &lt;b&gt;&lt;i&gt;text&lt;/b&gt;&lt;/i&gt; get algorithmically repaired (the "adoption agency algorithm") into valid nesting; content that doesn't belong inside a &lt;table&gt; gets "foster parented" out in front of it instead of breaking the table structure.</li>
</ol>
<p>The parser pauses tree construction synchronously whenever it hits a classic &lt;script&gt; tag without async/defer, because that script might call document.write() and inject more markup that changes what comes next — the parser genuinely cannot proceed safely without running it first. This is the root cause behind why render-blocking scripts matter, and it's why async/defer (next question) exist: they let the browser fetch the script without pausing tree construction to execute it immediately.</p>`, difficulty: 'medium', tags: ['html-parsing', 'dom'] },
      { id: 'html-20', q: 'What is the preload scanner, and how does it speculatively fetch resources during HTML parsing?', a: `<p>The main HTML parser can be blocked for a meaningful amount of time — waiting for a synchronous script to download and execute, or waiting for CSSOM to finish building before running a script that might query styles. If resource discovery depended solely on the main parser reaching each tag in document order, every resource after a blocking script would be discovered late, serialized behind that block.</p>
<p>To avoid this, browsers run a second, lightweight <strong>preload scanner</strong> (sometimes called the "speculative parser") concurrently with the main parser. It doesn't build a real DOM or respect nesting/error-correction rules — it just scans the raw HTML text ahead of wherever the main parser is currently stalled, looking for resource-bearing tags: &lt;img src&gt;/&lt;srcset&gt;, &lt;link rel="stylesheet"&gt;, &lt;link rel="preload"&gt;, &lt;script src&gt;, &lt;source&gt;. The moment it spots one, it kicks off the network fetch immediately — in parallel with whatever is blocking the main parser.</p>
<p>This is why the "move scripts to the bottom of body" and async/defer folklore still leaves images and stylesheets discovered and downloading early even though the main parser hasn't reached them yet: the preload scanner already found and started fetching them from the raw markup.</p>
<h4>Practical consequences</h4>
<ul>
<li>Resources referenced only in raw HTML markup benefit from the preload scanner. Resources injected by JavaScript (e.g. a hero image set via element.src = ... after the bundle runs) are <strong>invisible</strong> to it — they're only discovered once that JS actually executes, creating a request waterfall (download JS → parse/execute JS → discover image → download image) instead of a single early, parallel fetch.</li>
<li>This is precisely the justification for &lt;link rel="preload"&gt; on critical resources that would otherwise be discovered late (fonts referenced only inside CSS, hero images set via JS, or resources deep inside a render-blocking script) — it puts a raw-markup hint in front of the preload scanner even though the "real" reference is buried elsewhere.</li>
<li>Inlining resources as base64 data URIs defeats the preload scanner's benefit for that resource (there's nothing separate to prefetch) while bloating the HTML/CSS payload itself.</li>
</ul>
<p><strong>Interview insight:</strong> being able to explain *why* moving a &lt;script&gt; doesn't delay image loading — because two independent parsers are running — is a strong signal of genuinely understanding the rendering pipeline rather than having memorized "put scripts at the bottom."</p>`, difficulty: 'hard', tags: ['preload-scanner', 'performance'] },
      { id: 'html-21', q: 'How is the CSSOM constructed, why is CSS render-blocking, and how do the DOM and CSSOM combine into the render tree?', a: `<p>CSS is parsed structurally the same way as HTML — tokenize, then build a tree — producing the <strong>CSSOM</strong>, a tree of style rules with their selectors, computed specificity, and the cascade/inheritance relationships needed to resolve final computed values.</p>
<h4>Why CSS is render-blocking</h4>
<p>Unlike DOM construction, which can be shown incrementally as it's built, CSSOM construction is treated as all-or-nothing before anything paints. The reason is that CSS is inherently non-incremental: a rule appearing later in a stylesheet can override a rule that appeared earlier (higher specificity aside, later same-specificity rules win; @media queries can gate huge blocks). The browser cannot safely paint content styled by a partial CSSOM, because the very next byte of CSS might change how that content should look — doing so would cause visible flashes of incorrectly styled content. So the spec-mandated behavior is: withhold first paint until the CSSOM is completely built. This is why a &lt;link rel="stylesheet"&gt; in &lt;head&gt; blocks rendering of everything below it, and — less intuitively — why a &lt;script&gt; placed after a stylesheet link also waits for that stylesheet to finish downloading and parsing before executing: the script might synchronously query computed styles or layout, so the engine won't run it against a possibly-incomplete CSSOM ("script blocked by CSS").</p>
<h4>DOM + CSSOM → render tree</h4>
<p>Once both trees exist, the browser walks the DOM and, for every node that should actually be visually represented, attaches its fully computed style from the CSSOM, producing the <strong>render tree</strong>:</p>
<ul>
<li>Nodes with display:none are excluded entirely — they and their subtree contribute nothing to the render tree.</li>
<li>visibility:hidden nodes <em>are</em> included — they still occupy layout space, they're just not painted.</li>
<li>&lt;head&gt;, &lt;script&gt;, &lt;meta&gt;, and other non-rendered elements are excluded by definition.</li>
<li>Generated content (::before/::after with content) is synthesized into the tree even though it has no corresponding DOM node.</li>
</ul>
<p>The render tree — visual nodes with their resolved styles — is the direct input to the layout stage, where geometry gets computed.</p>`, difficulty: 'hard', tags: ['cssom', 'render-tree', 'render-blocking'] },
      { id: 'html-22', q: 'Describe the full pixel pipeline: layout, paint, and compositing. How does the render tree become pixels on screen?', a: `<p>Once the render tree exists, three more stages turn it into an actual image on the display.</p>
<ol>
<li><strong>Layout (a.k.a. reflow):</strong> the browser walks the render tree and computes exact geometry for every node — x/y position and width/height in pixels — given the viewport size, the box model, and layout algorithms (block flow, flexbox, grid). Output is a box tree with concrete coordinates. Layout re-runs whenever geometry-affecting state changes: viewport resize, DOM insertion/removal, class changes that alter box dimensions, or even JavaScript synchronously reading a layout property (offsetHeight, getComputedStyle) right after a DOM write — forcing a synchronous recalculation mid-script ("layout thrashing"), which is one of the most common self-inflicted performance bugs.</li>
<li><strong>Paint (rasterization):</strong> each box's visual appearance — background, borders, text, shadows, images — is converted into actual drawn pixels, recorded first as an ordered list of drawing instructions (a display list) and then rasterized into bitmaps, often on the GPU. Certain properties (transform, opacity, will-change, video, canvas, and elements with 3D transforms) can be promoted onto their own <strong>compositor layer</strong>, meaning they're painted independently of the rest of the page.</li>
<li><strong>Composite:</strong> the compositor thread (separate from the main thread, so it keeps running even if JS is busy) assembles all the painted layers together in the correct stacking order, applying any transform/opacity changes directly on the GPU without re-running layout or paint at all.</li>
</ol>
<h4>Why this matters for performance</h4>
<table><tr><th>Change</th><th>Stages triggered</th><th>Cost</th></tr>
<tr><td>width, top/left (non-transform), font-size, adding/removing DOM nodes</td><td>Layout → Paint → Composite</td><td>Most expensive — full pipeline</td></tr>
<tr><td>background-color, box-shadow, visibility</td><td>Paint → Composite</td><td>Moderate — skips layout</td></tr>
<tr><td>transform, opacity (on a composited layer)</td><td>Composite only</td><td>Cheapest — GPU-only, no main-thread work</td></tr>
</table>
<p>This is exactly why animating transform: translateX() is smooth at 60fps while animating left is not — the former only touches the compositor, while the latter re-triggers the entire layout → paint → composite pipeline every single frame.</p>
<p><strong>Interview insight:</strong> naming DevTools' Performance panel (spotting purple Layout / green Paint blocks) and the Rendering tab's "Paint flashing" / "Layer borders" overlays as your actual debugging tools for this — rather than reciting the pipeline in the abstract — is what convinces an interviewer you've profiled a real jank problem, not just read about the pipeline.</p>`, difficulty: 'hard', tags: ['layout', 'paint', 'compositing'] },
      { id: 'html-23', q: 'Compare normal, async, defer, and type="module" script loading — execution order guarantees and interaction with DOMContentLoaded.', a: `<table><tr><th></th><th>Fetch</th><th>Execution timing</th><th>Order across multiple scripts</th><th>Blocks parsing?</th></tr>
<tr><td>Normal &lt;script src&gt;</td><td>Blocks parser, fetched synchronously at that point</td><td>Immediately after fetch, before parsing resumes</td><td>Strict document order</td><td>Yes</td></tr>
<tr><td>async</td><td>Fetched in parallel, doesn't block parsing</td><td>As soon as it finishes downloading — whenever that is</td><td>No guarantee — whichever finishes downloading first runs first</td><td>No (briefly pauses only to execute once ready)</td></tr>
<tr><td>defer</td><td>Fetched in parallel, doesn't block parsing</td><td>After parsing completes, right before DOMContentLoaded</td><td>Guaranteed document order</td><td>No</td></tr>
<tr><td>type="module"</td><td>Fetched with CORS, supports import/export</td><td>Deferred by default even without the defer attribute; can add async for per-module async behavior</td><td>Deferred modules run in document order; async modules do not</td><td>No</td></tr>
</table>
<pre><code>&lt;script src="a.js"&gt;&lt;/script&gt;              &lt;!-- blocks parsing, runs now, in order --&gt;
&lt;script src="b.js" async&gt;&lt;/script&gt;        &lt;!-- runs whenever ready, order not guaranteed --&gt;
&lt;script src="c.js" defer&gt;&lt;/script&gt;        &lt;!-- runs after parsing, in document order --&gt;
&lt;script type="module" src="d.js"&gt;&lt;/script&gt; &lt;!-- deferred by default --&gt;</code></pre>
<p><strong>DOMContentLoaded</strong> fires once HTML parsing finishes and all deferred scripts (and deferred modules) have executed — but it does not wait for images, stylesheets, or async scripts still in flight; that's what the later <code>load</code> event is for.</p>
<h4>When to use each</h4>
<ul>
<li><strong>defer:</strong> the default choice for application scripts that need the full DOM and/or depend on each other's execution order (e.g. a framework runtime before app code) — put them in &lt;head&gt; with defer rather than worrying about body placement at all.</li>
<li><strong>async:</strong> independent, order-agnostic scripts with no DOM dependency and nothing else depending on them — analytics, ads, third-party widgets.</li>
<li><strong>type="module":</strong> whenever you're shipping ES modules; get deferred behavior and strict mode for free, plus browser-level deduplication if the same module URL is imported from multiple places.</li>
</ul>
<p><strong>Interview insight:</strong> the sharpest distinction interviewers probe for is that async has <em>no</em> ordering guarantee between multiple async scripts, while defer guarantees document order among deferred scripts — mixing that up is the single most common wrong answer.</p>`, difficulty: 'hard', tags: ['script-loading', 'async', 'defer'] },
      { id: 'html-24', q: 'What resources are render-blocking by default, and how do you keep them from blocking the critical rendering path?', a: `<p>The critical rendering path is the minimal sequence of resources and steps the browser must complete before first paint. Two categories of resource are render-blocking by default:</p>
<ul>
<li><strong>CSS via &lt;link rel="stylesheet"&gt;</strong> in the &lt;head&gt; — as established, the browser withholds paint until the full CSSOM is built, unless the link's media attribute doesn't match the current environment (e.g. media="print" is fetched but does not block screen rendering — a well-known trick: load non-critical CSS with media="print" and flip it to media="all" via an onload handler once it arrives, effectively deferring it).</li>
<li><strong>Synchronous &lt;script&gt; tags</strong> without async/defer — they block HTML parsing outright (the parser must run them immediately since they might document.write), and if any stylesheet appears earlier in the document, they additionally wait for CSSOM to finish before executing.</li>
</ul>
<h4>Techniques to shrink or remove the blocking path</h4>
<ul>
<li><strong>Inline critical CSS:</strong> hand-extract (or tool-generate) the minimal CSS needed for above-the-fold content directly into a &lt;style&gt; tag in &lt;head&gt;, eliminating a network round trip from the critical path entirely for that content.</li>
<li><strong>Defer non-critical CSS:</strong> the media="print" swap trick above, or &lt;link rel="preload" as="style" onload="this.rel='stylesheet'"&gt;.</li>
<li><strong>Split stylesheets by media query</strong> so print/other-media CSS is naturally non-blocking for screen.</li>
<li><strong>Use defer/async on scripts</strong> so they never block the parser at all (see previous answer).</li>
<li><strong>Avoid @import in CSS</strong> — it adds a fully serial extra round trip (the imported file can't even start downloading until the importing file is parsed).</li>
<li><strong>Minimize the count, size, and round-trip depth of critical resources overall</strong> — every additional render-blocking request adds at least one more network round trip before the user sees anything; the entire discipline of critical-path optimization reduces to minimizing resources × bytes × round trips before first paint.</li>
</ul>`, difficulty: 'medium', tags: ['render-blocking', 'performance'] },
      { id: 'html-25', q: 'Explain preload, prefetch, preconnect, and dns-prefetch — what each does, fetch priority, and when to use them.', a: `<table><tr><th>Hint</th><th>What it does</th><th>When browser fetches</th><th>Priority</th><th>Best for</th></tr>
<tr><td>dns-prefetch</td><td>Resolves DNS for a hostname ahead of time</td><td>Immediately, cheaply</td><td>Very low cost, no connection made</td><td>Many third-party domains you might hit (analytics, ad networks)</td></tr>
<tr><td>preconnect</td><td>Full connection setup: DNS + TCP + TLS handshake</td><td>Immediately</td><td>Higher cost than dns-prefetch — limit to ~4-6 critical origins</td><td>An origin you will definitely request very soon (font CDN, API host, image CDN)</td></tr>
<tr><td>preload</td><td>Fetches a specific resource this exact page needs, at high priority</td><td>Immediately, in parallel with the main document</td><td>Matches the resource's real usage priority (must set as= correctly)</td><td>Fonts, critical late-discovered CSS/JS, hero image</td></tr>
<tr><td>prefetch</td><td>Fetches a resource likely needed for the <em>next</em> navigation</td><td>During browser idle time</td><td>Low priority, won't compete with current page</td><td>Next route's JS bundle, predicted next page's data</td></tr>
</table>
<pre><code>&lt;link rel="dns-prefetch" href="//fonts.example.com"&gt;
&lt;link rel="preconnect" href="https://fonts.example.com" crossorigin&gt;
&lt;link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin&gt;
&lt;link rel="prefetch" href="/next-page-bundle.js"&gt;</code></pre>
<p>The as= attribute on preload is not optional decoration — it determines the request's priority class, its Accept header, and whether CORS mode applies (required for fonts even same-origin, hence crossorigin on font preloads). Get it wrong and the browser may fetch the resource twice (once via preload, once via the "real" reference, because it didn't recognize them as the same request).</p>
<h4>The overuse trap</h4>
<p>preload requests compete for bandwidth and priority with the actual critical-path resources the browser would otherwise prioritize itself — the browser's default heuristic priority scheme is usually good. Slapping preload on many resources "just in case" can <em>regress</em> performance by starving the truly critical ones (often the main document's own late CSS/JS) of bandwidth and priority. Use it surgically on a handful of resources you've proven are both critical and otherwise discovered too late (e.g. via a network waterfall in DevTools), not broadly.</p>
<p><strong>Interview insight:</strong> mentioning that Chrome logs a console warning when a preloaded resource isn't used within a few seconds of load is a good concrete detail — and being able to say "I'd verify this with a waterfall before adding it" separates cargo-culting resource hints from actually measuring their effect.</p>`, difficulty: 'hard', tags: ['resource-hints', 'preload', 'performance'] }
    ]},
    { title: 'Media, Graphics & Browser APIs', questions: [
      { id: 'html-26', q: 'How do srcset/sizes and the picture element work for responsive images, and what does loading="lazy" do?', a: `<pre><code>&lt;img
  src="photo-800.jpg"
  srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"
  sizes="(max-width: 600px) 100vw, 50vw"
  loading="lazy"
  alt="Product photo"&gt;

&lt;picture&gt;
  &lt;source srcset="photo.avif" type="image/avif"&gt;
  &lt;source srcset="photo.webp" type="image/webp"&gt;
  &lt;img src="photo.jpg" alt="Product photo"&gt;
&lt;/picture&gt;</code></pre>
<h4>srcset + sizes</h4>
<p>srcset lists candidate image files with either a width descriptor (400w = the file is 400 physical pixels wide) or a pixel-density descriptor (2x). sizes tells the browser, independent of the actual image files, how wide the image will render in CSS pixels at different viewport widths — a list of media-condition:length pairs. The browser's algorithm: evaluate the sizes list against the current viewport to determine the image's rendered "slot width," multiply by the device's pixel ratio to get the required physical pixel width, then pick the smallest srcset candidate whose width descriptor still covers that requirement — avoiding downloading a 1600px image for a slot that only ever renders at 300px. Because this decision happens before layout is fully known, the browser may also weigh network conditions (Save-Data, effective connection type) into the choice.</p>
<h4>picture</h4>
<p>Used for two things srcset alone can't do: <strong>art direction</strong> (serving a differently cropped image per breakpoint via multiple &lt;source media="..."&gt; elements — a tight portrait crop on mobile, a wide landscape crop on desktop) and <strong>format fallback</strong> (offering modern formats like AVIF/WebP via &lt;source type="image/avif"&gt; with the browser picking the first &lt;source&gt; whose type/media it supports, falling back to the plain &lt;img&gt; for browsers supporting neither).</p>
<h4>loading="lazy"</h4>
<p>Tells the browser to defer fetching an offscreen &lt;img&gt; or &lt;iframe&gt; until the user scrolls near it, using a browser-internal distance threshold (often adjusted by connection speed) — a free performance win requiring no IntersectionObserver code. Critically, it must <strong>not</strong> be applied to above-the-fold or LCP (Largest Contentful Paint) images, since deferring the very image that defines your page's load-completion metric actively hurts it; for that image, use fetchpriority="high" instead to push it ahead of the queue.</p>`, difficulty: 'medium', tags: ['responsive-images', 'srcset', 'picture'] },
      { id: 'html-27', q: 'Canvas vs SVG — when do you use which, and what are the performance and DOM cost differences?', a: `<table><tr><th></th><th>SVG</th><th>Canvas</th></tr>
<tr><td>Rendering model</td><td>Retained mode — a scene graph the browser keeps and re-renders</td><td>Immediate mode — you imperatively draw pixels; nothing is remembered</td></tr>
<tr><td>DOM presence</td><td>Every shape is a real DOM node (SVGElement)</td><td>One single &lt;canvas&gt; DOM node regardless of scene complexity</td></tr>
<tr><td>Styling &amp; interaction</td><td>CSS-stylable, individually addressable via JS/CSS selectors, gets native click/hover events per shape</td><td>No per-shape anything — you implement hit-testing yourself against coordinates</td></tr>
<tr><td>Accessibility / SEO</td><td>Shapes and text are real, potentially accessible, indexable DOM content</td><td>Opaque bitmap to screen readers/crawlers unless you duplicate an accessible description</td></tr>
<tr><td>Resolution</td><td>Vector — scales perfectly to any zoom/DPI</td><td>Pixel-based — must manually redraw at devicePixelRatio for crispness</td></tr>
<tr><td>Scales best with</td><td>Modest element counts (icons, logos, charts up to roughly hundreds/low thousands of elements)</td><td>Very high object counts or frequent full-scene redraws</td></tr>
</table>
<p>SVG's cost grows with element count because every shape is a full DOM node participating in style recalculation and hit-testing — thousands of SVG nodes (a dense scatter plot, a huge org chart) becomes measurably slow. Canvas's per-object cost is essentially free since there are no DOM nodes at all, but you pay for it in code complexity: no automatic redraw-on-change, no CSS, no built-in accessibility, and you must re-issue every draw call yourself whenever anything changes (there's no diffing — you typically clear and redraw the whole frame).</p>
<p><strong>Rule of thumb:</strong> reach for SVG for static or lightly-interactive graphics needing crispness at any zoom, CSS styling, and accessibility (icons, logos, diagrams, most charting up to a few thousand elements). Reach for Canvas (or WebGL for 3D/heavy 2D) when you have large numbers of objects, need pixel-level manipulation, or redraw every frame — games, particle systems, real-time data visualization with tens of thousands of points, image/photo editing.</p>`, difficulty: 'medium', tags: ['canvas', 'svg'] },
      { id: 'html-28', q: 'Compare localStorage, sessionStorage, cookies, and IndexedDB across capacity, persistence, and use cases.', a: `<table><tr><th></th><th>localStorage</th><th>sessionStorage</th><th>Cookies</th><th>IndexedDB</th></tr>
<tr><td>Capacity</td><td>~5-10MB per origin</td><td>~5-10MB per tab</td><td>~4KB per cookie</td><td>Hundreds of MB to GBs (quota-based, can be evicted under pressure)</td></tr>
<tr><td>Persistence</td><td>Until explicitly cleared</td><td>Cleared when the tab/window closes</td><td>Configurable via Expires/Max-Age — can be session-only or long-lived</td><td>Until explicitly cleared</td></tr>
<tr><td>Sent with every HTTP request?</td><td>Never</td><td>Never</td><td>Yes, automatically (matching domain/path/SameSite rules) — adds overhead to every request</td><td>Never</td></tr>
<tr><td>API style</td><td>Synchronous, simple string key-value</td><td>Synchronous, simple string key-value</td><td>Synchronous string parsing via document.cookie, or Set-Cookie header from server</td><td>Asynchronous, transactional, promise-wrappable (or callback-based natively)</td></tr>
<tr><td>Typical use case</td><td>Small persisted client prefs, theme, cached non-sensitive tokens</td><td>Per-tab wizard/form state</td><td>Auth session identifiers the server must read (with HttpOnly + Secure + SameSite)</td><td>Large structured/offline data: cached API responses, file/blob storage, offline-first app data</td></tr>
</table>
<p>The axis people most often forget is "sent with every request": cookies are the <em>only</em> one of these the server can set and read directly (via Set-Cookie / Cookie headers), and combined with HttpOnly they're inaccessible to page JavaScript — the strongest available protection against XSS-based token theft. That same property is a performance tax, though: bloated or numerous cookies add bytes to literally every request to that domain, including ones for static assets, unless scoped correctly by path/domain.</p>
<p>localStorage/sessionStorage are simple but synchronous — large reads/writes block the main thread — and are readable by any script running on the page, making them a poor place for sensitive tokens if there's any XSS risk. IndexedDB is the only one of the four suited to genuinely large or structured client-side data, and its async, transactional design (object stores, indexes, cursors, versioned schema upgrades) is also what underlies most offline-first architectures, often paired with the separate Cache API that Service Workers use for caching request/response pairs.</p>
<p><strong>Interview insight:</strong> being asked "where would you store a JWT?" is really this comparison in disguise — the defensible answer is an HttpOnly, Secure, SameSite cookie for the refresh token (inaccessible to JS, mitigating XSS) with a short-lived access token held in memory (not localStorage), not "localStorage" reflexively.</p>`, difficulty: 'hard', tags: ['storage', 'localstorage', 'cookies', 'indexeddb'] },
      { id: 'html-29', q: 'What can and cannot Web Workers do, and how do they communicate with the main thread?', a: `<p>A Web Worker runs JavaScript on a genuinely separate OS thread, giving true parallelism for CPU-heavy work without blocking the main/UI thread — the antidote to janky scroll/input handling caused by expensive synchronous computation.</p>
<h4>What workers can do</h4>
<ul>
<li>Run most standard JS: loops, computation, JSON parsing.</li>
<li>Use fetch/XHR, WebSockets, IndexedDB, setTimeout/setInterval, importScripts() (classic workers) or import (module workers).</li>
<li>Spawn nested workers, and communicate with SharedWorkers or use the Broadcast Channel API.</li>
</ul>
<h4>What workers cannot do</h4>
<ul>
<li>No access to the DOM — there is no document, and no direct way to read or mutate page elements.</li>
<li>No access to the parent page's JavaScript variables or closures — it's a fully separate global scope (self / DedicatedWorkerGlobalScope replaces window).</li>
<li>Cannot directly manipulate the UI in any way — all UI updates must be relayed back to the main thread as messages.</li>
</ul>
<h4>Communication</h4>
<pre><code>// main.js
const worker = new Worker('worker.js');
worker.postMessage({ cmd: 'process', data: largeArray });
worker.onmessage = (e) =&gt; console.log('result:', e.data);

// worker.js
self.onmessage = (e) =&gt; {
  const result = heavyComputation(e.data.data);
  self.postMessage(result);
};</code></pre>
<p>Data passed via postMessage is <strong>structured-cloned</strong> by default — a deep copy, not a shared reference, which has a real cost for large payloads. Two escape hatches exist: <strong>Transferable objects</strong> (ArrayBuffer, MessagePort, ImageBitmap) are moved rather than copied — ownership transfers and the sending side loses access, giving zero-copy performance for large binary buffers — and <strong>SharedArrayBuffer</strong> with Atomics allows true shared memory with lock-free synchronization, though it's gated behind cross-origin isolation (COOP/COEP headers) for security reasons (it was restricted after Spectre).</p>
<p>Types: <strong>dedicated workers</strong> (owned by one page), <strong>shared workers</strong> (usable across multiple tabs/contexts of the same origin), and <strong>service workers</strong> (a specialized worker with its own lifecycle, covered separately). Typical use cases: parsing large JSON/CSV, image or video processing, cryptographic operations, WASM-heavy computation, and any background work that would otherwise drop frames.</p>`, difficulty: 'medium', tags: ['web-workers', 'concurrency'] },
      { id: 'html-30', q: 'Explain the Service Worker lifecycle (install/activate/fetch) and common caching strategies for offline support.', a: `<p>A Service Worker is a special worker that acts as a scriptable network proxy sitting between the page and the network. It runs independently of any open tab, has no DOM access, is entirely event-driven, and once registered persists across page loads and even browser restarts.</p>
<h4>Lifecycle</h4>
<ol>
<li><strong>Register:</strong> the page calls navigator.serviceWorker.register('/sw.js'), which downloads and parses the script.</li>
<li><strong>Install:</strong> fires exactly once per new version of the script. The typical action is opening a named Cache Storage bucket and pre-caching the "app shell" (core HTML/CSS/JS) via caches.open(name).then(c =&gt; c.addAll(urls)). If install throws/rejects, the new worker is discarded.</li>
<li><strong>Waiting:</strong> if an older service worker is currently controlling open pages, the new one enters a "waiting" state rather than taking over immediately — existing tabs keep using the old version until they're closed. Calling self.skipWaiting() during install bypasses this and activates immediately.</li>
<li><strong>Activate:</strong> fires once the new worker takes control. The standard use is cleaning up old, no-longer-needed cache versions (iterate cache keys, delete ones not matching the current version name).</li>
<li><strong>Fetch:</strong> once active, the worker intercepts every network request from pages within its scope via the fetch event, letting it respond with event.respondWith(customResponse) — full control over what the page actually receives. Existing open pages aren't automatically "claimed" by a freshly activated worker unless it calls clients.claim() in activate.</li>
</ol>
<h4>Caching strategies</h4>
<ul>
<li><strong>Cache First:</strong> serve from cache immediately, fall back to network on a miss, then store the response for next time — ideal for versioned static assets (hashed JS/CSS bundles) that never change once cached.</li>
<li><strong>Network First:</strong> try the network, fall back to cache if offline/slow — good for content that should stay fresh but should still degrade gracefully offline (an API response, a news feed).</li>
<li><strong>Stale-While-Revalidate:</strong> return the cached response immediately for speed, simultaneously fetch a fresh copy in the background to update the cache for the next request — a strong default balance of speed and eventual freshness.</li>
<li><strong>Network Only / Cache Only:</strong> for endpoints that must never be cached (a payment API) or content that is purely local (offline-only assets).</li>
</ul>
<p>This combination enables offline pages, instant repeat-visit loads, and unlocks Push Notifications and Background Sync, both of which require an active service worker.</p>
<p><strong>Interview insight:</strong> service worker updates are a notorious real-world pain point — a new worker installs <em>alongside</em> the currently active one and users can stay stuck on stale cached code indefinitely unless you deliberately call skipWaiting()/clients.claim() and version your cache names so activate reliably purges stale entries; being able to describe this update trap unprompted is a strong signal of hands-on PWA experience.</p>`, difficulty: 'hard', tags: ['service-workers', 'offline', 'caching'] },
      { id: 'html-31', q: 'How does the sandbox attribute on iframes provide security isolation, and what tokens are commonly used?', a: `<pre><code>&lt;iframe src="https://untrusted-widget.example.com" sandbox="allow-scripts allow-forms"&gt;&lt;/iframe&gt;</code></pre>
<p>Adding a bare sandbox attribute (no value) applies the maximum set of restrictions to the embedded document: scripts are disabled, forms can't submit, popups are blocked, top-level navigation is blocked, plugins are disabled, and the framed content is treated as running from a unique, opaque origin — even if it's actually served from the same origin as the parent — meaning it cannot read the parent's cookies, localStorage, or DOM regardless.</p>
<h4>Common tokens (add back only what's needed)</h4>
<ul>
<li><strong>allow-scripts:</strong> permits JavaScript execution inside the frame.</li>
<li><strong>allow-same-origin:</strong> lets the frame keep its real origin instead of being forced opaque. <strong>Important gotcha:</strong> combining allow-scripts with allow-same-origin together substantially weakens the sandbox for that document, since scripts running under the page's real origin can then access that origin's own storage/cookies and potentially manipulate its own sandbox attribute from within — the isolation guarantee is meaningfully reduced for that specific combination.</li>
<li><strong>allow-forms:</strong> permits form submission.</li>
<li><strong>allow-popups:</strong> permits window.open()/target="_blank" links.</li>
<li><strong>allow-top-navigation:</strong> permits the frame to navigate the top-level browsing context (dangerous — enables clickjacking-adjacent redirects of the whole page; usually left disabled).</li>
<li><strong>allow-modals, allow-downloads, allow-presentation, allow-popups-to-escape-sandbox:</strong> narrower permissions for specific capabilities.</li>
</ul>
<h4>Use cases</h4>
<p>Embedding any content you don't fully trust — third-party ads, user-generated HTML previews, a CodePen-style live code runner, embedded widgets from partners — while limiting the blast radius if that content turns out to be malicious: it can't hijack the parent page's navigation, can't phish via a form styled to look native, and can't reach the parent's storage.</p>
<p>This is the inverse concern of controlling who is allowed to embed <em>your own</em> page — that's governed separately by the Content-Security-Policy frame-ancestors directive (or the older X-Frame-Options header) on your own responses, defending against your site being framed for clickjacking.</p>`, difficulty: 'medium', tags: ['iframes', 'sandbox', 'security'] },
      { id: 'html-32', q: 'How does the postMessage API enable cross-origin communication, and what are the common security pitfalls?', a: `<p>postMessage(message, targetOrigin, transfer) lets one browsing context (a window, a same- or cross-origin iframe, a popup, or a worker) send structured-cloned data to another, deliberately bypassing the same-origin policy for the narrow purpose of messaging — it does not grant any other cross-origin access.</p>
<pre><code>// sender (e.g. parent page embedding a cross-origin iframe)
const iframeWindow = document.querySelector('iframe').contentWindow;
iframeWindow.postMessage({ type: 'AUTH_TOKEN', token }, 'https://trusted-widget.example.com');

// receiver
window.addEventListener('message', (event) =&gt; {
  if (event.origin !== 'https://trusted-widget.example.com') return; // #1: always check origin
  if (event.source !== expectedWindowRef) return;                    // extra: verify the sender window
  handleMessage(event.data);                                         // #2: still treat data as untrusted input
});</code></pre>
<p>The receiving handler gets event.data (the payload), event.origin (the sender's origin — the one piece of information you can trust the browser to set correctly), and event.source (a reference back to the sending window, useful for replying).</p>
<h4>Common pitfalls</h4>
<ul>
<li><strong>Not checking event.origin at all:</strong> the 'message' event fires for messages from <em>any</em> page that has a reference to your window (any embedding iframe, any window opened via window.open, any tab you opened via a link) — skipping the origin check means any page can inject fake data into your handler, including spoofed "auth succeeded" payloads or XSS-adjacent data injection.</li>
<li><strong>Using targetOrigin="*" when sending:</strong> this broadcasts the message to whatever origin currently occupies that window reference, regardless of what it actually is — dangerous if the target frame navigated away to a different (possibly attacker-controlled) origin between when you got the reference and when you call postMessage. Always specify the exact expected origin.</li>
<li><strong>Loose origin matching:</strong> checking event.origin.includes('example.com') or endsWith('example.com') instead of an exact match is trivially defeated by an attacker registering evil-example.com.attacker.com or example.com.attacker.com — always compare the full origin string exactly, or against a strict allowlist.</li>
<li><strong>Trusting event.data's shape blindly:</strong> treat it like any other untrusted network input — validate its structure/types before acting on it, since anything that can reach your listener can send arbitrary data.</li>
</ul>
<p><strong>Interview insight:</strong> postMessage origin-check bugs are one of the most frequently reported real-world XSS/account-takeover classes in bug bounty programs precisely because the check is either skipped or done with a naive substring match — being able to name the exact-match-vs-substring distinction unprompted is a strong signal of practical security experience, not just textbook API knowledge.</p>`, difficulty: 'hard', tags: ['postmessage', 'cross-origin', 'security'] }
    ]}
  ]
});
window.QB.push({
  id: 'css', title: 'CSS', icon: '🎨', order: 2,
  sections: [
    { title: 'Selectors, Cascade & Specificity', questions: [
      { id: 'css-1', q: 'Explain the four combinators: descendant, child (>), adjacent sibling (+), and general sibling (~).', a: `<p>Combinators describe the relationship between two compound selectors and control how the browser matches elements relative to each other in the DOM tree.</p>
<table><tr><th>Combinator</th><th>Syntax</th><th>Matches</th></tr>
<tr><td>Descendant</td><td><code>div p</code></td><td>Any <code>&lt;p&gt;</code> nested anywhere inside a <code>&lt;div&gt;</code>, at any depth</td></tr>
<tr><td>Child</td><td><code>div &gt; p</code></td><td>Only <code>&lt;p&gt;</code> that are <em>direct</em> children of a <code>&lt;div&gt;</code></td></tr>
<tr><td>Adjacent sibling</td><td><code>h2 + p</code></td><td>A <code>&lt;p&gt;</code> that is the very next sibling immediately after an <code>&lt;h2&gt;</code>, sharing the same parent</td></tr>
<tr><td>General sibling</td><td><code>h2 ~ p</code></td><td>Any <code>&lt;p&gt;</code> that appears anywhere after an <code>&lt;h2&gt;</code> among its siblings (not just immediately after)</td></tr>
</table>
<p>Practical uses: the child combinator prevents accidental deep matches (<code>.menu &gt; li</code> only styles top-level items, not nested submenu items). The adjacent sibling combinator is the classic trick for spacing — <code>* + *</code> adds margin between elements without a trailing margin on the last one. The general sibling combinator is used for state-driven styling, e.g. <code>input:checked ~ .panel</code> to reveal a panel when a checkbox is checked, without JavaScript.</p>
<p>All combinators are one-directional (you can only select elements that come after/below the reference element in markup order) because CSS selector matching walks the DOM in a way that mirrors how the browser encounters elements while parsing — there is no "parent selector" among these four (that gap is what <code>:has()</code> fills).</p>`, difficulty: 'easy', tags: ['selectors', 'combinators'] },
      { id: 'css-2', q: 'How is CSS specificity calculated? Walk through worked examples.', a: `<p>Specificity determines which rule wins when multiple rules target the same element with equal cascade origin/importance. It is computed as a tuple of four weights, compared left to right (higher wins; ties fall through to source order):</p>
<ol>
<li><strong>Inline styles</strong> — <code>style="..."</code> attribute. (Not a number in the tuple — it outranks everything except <code>!important</code>.)</li>
<li><strong>ID selectors</strong> — count of <code>#id</code>.</li>
<li><strong>Class, attribute, and pseudo-class selectors</strong> — count of <code>.class</code>, <code>[attr]</code>, <code>:hover</code>, <code>:nth-child()</code>, etc.</li>
<li><strong>Type and pseudo-element selectors</strong> — count of <code>div</code>, <code>::before</code>, etc.</li>
</ol>
<p>Write it as (inline, ID, class, type). Universal selector <code>*</code>, combinators (<code>&gt; + ~</code> space), and <code>:where()</code> add zero.</p>
<h4>Worked examples</h4>
<table><tr><th>Selector</th><th>Specificity (id, class, type)</th></tr>
<tr><td><code>div</code></td><td>(0,0,1)</td></tr>
<tr><td><code>.nav .item</code></td><td>(0,2,0)</td></tr>
<tr><td><code>#header .nav a</code></td><td>(1,1,1)</td></tr>
<tr><td><code>a:hover</code></td><td>(0,1,1) — pseudo-class counts as a class</td></tr>
<tr><td><code>ul li:nth-child(2) a.active</code></td><td>(0,2,3) — two classes-tier (:nth-child + .active) plus three type selectors (ul, li, a)</td></tr>
<tr><td><code>#main #content p</code></td><td>(2,0,1)</td></tr>
</table>
<p>Comparison is lexicographic per column, never additive across columns — (0,1,0) beats (0,0,99) because you compare the class column before the type column; a thousand type selectors can never out-rank a single class. When two selectors tie exactly, the one declared <em>later in source order</em> (or imported later) wins.</p>
<p><strong>Common trap:</strong> <code>!important</code> is not part of specificity — it is a separate, higher-priority bucket in the cascade that beats specificity entirely (see cascade ordering). Also, specificity is calculated per selector in a comma-separated list independently, not combined.</p>`, difficulty: 'medium', tags: ['specificity', 'selectors'] },
      { id: 'css-3', q: 'Describe the CSS cascade algorithm in full: how does the browser pick a winning declaration?', a: `<p>When multiple declarations target the same property on the same element, the browser resolves the conflict through an ordered series of tie-breaks, evaluated in this exact order:</p>
<ol>
<li><strong>Origin and importance</strong> (highest priority first):
<ol>
<li>User-agent <code>!important</code> (browser's own styles marked important — extremely rare)</li>
<li>User <code>!important</code> (rare; user stylesheets/accessibility overrides)</li>
<li>Author <code>!important</code> (your CSS with <code>!important</code>)</li>
<li>Author normal (your regular CSS)</li>
<li>User normal</li>
<li>User-agent normal (default browser stylesheet, e.g. <code>ul { list-style }</code>)</li>
</ol>
</li>
<li><strong>Cascade layers</strong> (<code>@layer</code>) — within the same origin/importance bucket, layer order decides (see next question).</li>
<li><strong>Specificity</strong> — within the same layer, higher specificity wins.</li>
<li><strong>Source order</strong> — final tie-break: the declaration that appears later wins.</li>
</ol>
<p>Notice the inversion at the top: <code>!important</code> flips normal author precedence so that author <code>!important</code> beats author normal, but a user's <code>!important</code> stylesheet (e.g. a browser extension forcing large text for accessibility) can still override your <code>!important</code> — importance climbs back up through the origins in reverse.</p>
<p>Two more inputs feed the same pipeline before these tie-breaks apply:</p>
<ul>
<li><strong>Transitions</strong> — while a CSS transition is animating, its interpolated value has the highest priority in the entire cascade for that property, overriding normal declarations, <code>!important</code>, and even a running <code>@keyframes</code> animation on the same property.</li>
<li><strong>Animations</strong> — <code>@keyframes</code>-driven values sit above normal author styles for the animated property (but below author <code>!important</code> and below transitions).</li>
</ul>
<p>Only after all of this does the browser fall back to specificity and source order. Understanding this full chain explains real bugs: "my class isn't applying" is almost always origin/layer/specificity, not a syntax error.</p>`, difficulty: 'medium', tags: ['cascade', 'specificity'] },
      { id: 'css-4', q: 'What is CSS inheritance? Which properties inherit by default, and what do inherit/initial/unset/revert do?', a: `<p>Inheritance lets a child element automatically take a property's computed value from its parent when no rule sets that property on the child itself. It exists so you don't have to repeat typographic settings on every element.</p>
<h4>Properties that inherit by default</h4>
<p>Mostly text/typography-related: <code>color</code>, <code>font-family</code>, <code>font-size</code>, <code>font-weight</code>, <code>line-height</code>, <code>letter-spacing</code>, <code>text-align</code>, <code>visibility</code>, <code>list-style</code>, <code>cursor</code>, <code>white-space</code>.</p>
<h4>Properties that do NOT inherit by default</h4>
<p>Box-model and layout properties: <code>margin</code>, <code>padding</code>, <code>border</code>, <code>width</code>/<code>height</code>, <code>background</code>, <code>display</code>, <code>position</code>, <code>flex</code>/<code>grid</code> properties. This makes sense — if borders inherited, every nested element would draw a border.</p>
<h4>The four control keywords</h4>
<table><tr><th>Keyword</th><th>Effect</th></tr>
<tr><td><code>inherit</code></td><td>Force the property to take the parent's computed value, even if it normally wouldn't inherit (e.g. <code>border: inherit</code>)</td></tr>
<tr><td><code>initial</code></td><td>Reset to the property's specification-defined default value, ignoring both parent and any stylesheet (e.g. <code>display: initial</code> → <code>inline</code>)</td></tr>
<tr><td><code>unset</code></td><td>Acts as <code>inherit</code> if the property is naturally inheritable, otherwise acts as <code>initial</code> — a pragmatic "just reset it sensibly" tool</td></tr>
<tr><td><code>revert</code></td><td>Rolls the property back to the value it would have from the next cascade origin down (usually the browser's user-agent stylesheet) — e.g. <code>revert</code> on a <code>&lt;button&gt;</code>'s <code>all</code> property restores native button styling instead of blank <code>initial</code> styling</td></tr>
</table>
<p><code>all: unset</code> is a common reset trick applied to a component root to strip inherited and cascading noise before applying a fresh design system, and <code>all: revert</code> is the safer choice when you want native form-control appearance back rather than the spec-minimal initial value.</p>`, difficulty: 'medium', tags: ['inheritance', 'cascade'] },
      { id: 'css-5', q: 'Compare :is() and :where() — how do they differ in specificity behavior?', a: `<p>Both are functional pseudo-classes that take a selector list and match if <em>any</em> selector in the list matches — they exist to avoid repeating a selector prefix across many alternatives (e.g. <code>:is(header, main, footer) p</code> instead of <code>header p, main p, footer p</code>). Their behavior diverges entirely on specificity.</p>
<ul>
<li><strong><code>:is()</code></strong> takes on the specificity of its <em>most specific</em> argument. <code>:is(#id, .class)</code> has the specificity of <code>#id</code>, i.e. (1,0,0) — even though <code>.class</code> is also a valid match branch.</li>
<li><strong><code>:where()</code></strong> always contributes <strong>zero specificity</strong>, regardless of what's inside it. <code>:where(#id, .class)</code> has specificity (0,0,0).</li>
</ul>
<p>This makes <code>:where()</code> the tool of choice for authoring resets and utility/component libraries: you can write broadly-matching selectors that are trivially overridable by literally any other single class, because they add nothing to the specificity fight. For example a CSS reset library can safely say <code>:where(ul, ol) { margin: 0; padding: 0; }</code> and any consumer's <code>.my-list { margin: 1rem; }</code> will win without needing <code>!important</code> or extra specificity gymnastics.</p>
<p><code>:is()</code>, by contrast, is best used purely for selector-list ergonomics when you don't care about specificity neutrality — e.g. collapsing <code>a:hover, a:focus</code> into <code>a:is(:hover, :focus)</code>.</p>
<p>Both also differ from a plain selector list in error handling: an invalid selector inside a comma-separated selector list (like <code>h1, :bogus, h2</code>) invalidates the entire rule in old syntax, whereas <code>:is()</code>/<code>:where()</code> use "forgiving selector list" parsing — an invalid branch is simply ignored rather than breaking the whole rule.</p>
<p><strong>Interview line:</strong> "I reach for <code>:where()</code> whenever I'm writing library/reset CSS that must never fight the consumer's specificity, and <code>:is()</code> purely to shorten repetitive selectors where specificity should behave normally."</p>`, difficulty: 'medium', tags: ['selectors', 'specificity', 'is-where'] },
      { id: 'css-6', q: 'What are CSS cascade layers (@layer)? How do they interact with specificity, and what ordering rules apply?', a: `<p>Cascade layers (<code>@layer</code>) let you group CSS rules into named buckets whose <em>relative priority</em> is decided by declaration order of the layers themselves, independent of selector specificity. They solve the long-standing problem of integrating third-party CSS (resets, component libraries, utility frameworks) with your own overrides without a specificity arms race.</p>
<h4>Syntax</h4>
<pre><code>&#64;layer reset, base, components, utilities;

&#64;layer reset {
  * { margin: 0; padding: 0; }
}
&#64;layer utilities {
  .text-red { color: red; }
}
</code></pre>
<p>The first statement declares layer order up front (recommended — it documents priority even before each layer's content is defined). Layers declared later win over layers declared earlier, <strong>regardless of specificity</strong> — a single-element selector in <code>utilities</code> beats a triple-ID selector in <code>reset</code>, because layer order is checked before specificity in the cascade.</p>
<h4>Key ordering rules</h4>
<ul>
<li>Unlayered author CSS (normal rules outside any <code>@layer</code>) is treated as if it were in one final implicit layer <strong>after all named layers</strong> — so it always wins over layered styles unless you explicitly nest it or use <code>!important</code>.</li>
<li>Nested <code>@layer</code> blocks with the same name merge — you can reopen <code>&#64;layer base { ... }</code> in multiple files and they combine into one layer in its original position.</li>
<li><strong>The full cascade order becomes:</strong> origin/importance → layer order → specificity → source order. So within one layer, specificity still applies normally.</li>
<li><strong>Critical inversion:</strong> <code>!important</code> reverses layer order too — an <code>!important</code> declaration in an earlier layer beats a normal (non-important) declaration in a later layer. This mirrors how <code>!important</code> already inverts author-vs-user-agent precedence.</li>
</ul>
<p>Practical pattern: <code>&#64;layer reset, base, components, overrides;</code> lets you import a third-party component library into the <code>components</code> layer and guarantee your <code>overrides</code> layer always wins, with zero specificity calculation required.</p>
<p><strong>Interview insight:</strong> mention that layers don't eliminate specificity — they add a coarser-grained priority axis <em>above</em> it, which is precisely why they solve the "I have to write <code>.a.a.a</code> to beat this library" problem that <code>!important</code> chains used to paper over.</p>` , difficulty: 'hard', tags: ['cascade-layers', 'specificity', 'architecture'] }
    ]},
    { title: 'Box Model & Layout Fundamentals', questions: [
      { id: 'css-7', q: 'content-box vs border-box — what does box-sizing change, and why do most resets set it globally?', a: `<p>The <code>box-sizing</code> property decides what <code>width</code>/<code>height</code> measure.</p>
<table><tr><th>Value</th><th>What width/height includes</th><th>Total rendered size</th></tr>
<tr><td><code>content-box</code> (default)</td><td>Only the content area</td><td>width + padding + border (padding/border are added <em>on top</em> of the set width)</td></tr>
<tr><td><code>border-box</code></td><td>Content + padding + border</td><td>Exactly the set width — padding/border eat into it</td></tr>
</table>
<p>Example: <code>width: 200px; padding: 20px; border: 5px solid;</code> renders at <strong>250px</strong> total under <code>content-box</code> (200 + 40 + 10), but exactly <strong>200px</strong> under <code>border-box</code> (content shrinks to 150px to make room).</p>
<p><code>content-box</code> is the historical default for backward compatibility with early CSS, but it makes layout math painful — adding padding to a fixed-width element breaks the layout by growing it. That is why almost every reset/framework applies:</p>
<pre><code>*, *::before, *::after {
  box-sizing: border-box;
}
</code></pre>
<p>With <code>border-box</code>, a percentage or fixed width means "this is the final rendered width," so nested padding/borders never surprise you into overflow or unexpected wrapping — this is why it is considered a near-universal best practice today, essentially undoing a historical CSS default that nobody actually wants.</p>`, difficulty: 'easy', tags: ['box-model', 'box-sizing'] },
      { id: 'css-8', q: 'Explain margin collapsing: when does it happen, and when does it not?', a: `<p>Margin collapsing merges two or more adjoining vertical margins into a single margin equal to the <em>larger</em> of the two (or, if both are negative, the more negative one; if mixed sign, the sum). It only affects <strong>vertical margins</strong> of <strong>block-level boxes in normal flow</strong> — horizontal margins never collapse.</p>
<h4>The three collapsing scenarios</h4>
<ul>
<li><strong>Adjacent siblings:</strong> element A has <code>margin-bottom: 20px</code>, next sibling B has <code>margin-top: 30px</code> → the gap between them is <code>30px</code> (the max), not <code>50px</code>.</li>
<li><strong>Parent and first/last child:</strong> if a parent has no top border, no top padding, and no BFC-establishing property, a child's <code>margin-top</code> "escapes" the parent and collapses with the parent's own <code>margin-top</code> — the child's margin visually pushes the parent away from whatever is above it, rather than creating space inside the parent. Same for last-child <code>margin-bottom</code> and the parent's bottom margin.</li>
<li><strong>Empty blocks:</strong> an element with no content, no height, no border, no padding collapses its own <code>margin-top</code> and <code>margin-bottom</code> together into one margin.</li>
</ul>
<h4>When it does NOT happen</h4>
<ul>
<li>Between elements laid out with <strong>flexbox or grid</strong> — flex/grid items never collapse margins with each other or their container, by spec.</li>
<li>When the parent establishes a <strong>Block Formatting Context</strong> (e.g. <code>overflow: hidden</code>, <code>display: flow-root</code>) — this stops a child's margin from collapsing through it.</li>
<li>When there is any border or padding between the two margins (even 1px) — it breaks adjacency.</li>
<li>Absolutely/fixed positioned elements, floats, and inline-block elements never collapse margins.</li>
</ul>
<p><strong>Practical fix pattern:</strong> the classic "why is there unexpected space above my container" bug is a child's margin-top collapsing through the parent. Fix with <code>overflow: hidden</code> (side effects on visible content), <code>display: flow-root</code> (purpose-built, no side effects), or a 1px/padding buffer on the parent.</p>`, difficulty: 'medium', tags: ['margin-collapsing', 'box-model'] },
      { id: 'css-9', q: 'What is a Block Formatting Context (BFC)? What creates one, and what layout problems does it solve?', a: `<p>A Block Formatting Context is an independent rendering region in which block boxes are laid out according to normal flow, and — critically — that layout is <strong>isolated</strong> from the outside: floats inside it don't escape, margins inside it don't collapse with margins outside it, and elements outside can't intrude into it (e.g. floats outside won't overlap its content).</p>
<h4>What creates a BFC</h4>
<ul>
<li>The root element (<code>&lt;html&gt;</code>)</li>
<li>Floats (<code>float: left/right</code>, not <code>none</code>)</li>
<li>Absolutely or fixed positioned elements (<code>position: absolute/fixed</code>)</li>
<li>Any <code>overflow</code> value other than <code>visible</code> (<code>hidden</code>, <code>auto</code>, <code>scroll</code>) on the block container</li>
<li><code>display: flow-root</code> — a value created specifically and only to establish a BFC with no other side effects</li>
<li><code>display: flex</code>, <code>grid</code>, <code>inline-block</code>, <code>table-cell</code>, <code>table-caption</code></li>
<li><code>contain: layout</code> or <code>contain: content</code>/<code>strict</code></li>
</ul>
<h4>Problems it solves</h4>
<ul>
<li><strong>Clearing floats (containing floated children):</strong> a container with only floated children collapses to zero height because floats are removed from normal flow. Giving the parent <code>display: flow-root</code> (or historically <code>overflow: hidden</code>, or the "clearfix" hack) makes it a new BFC that <em>does</em> include the height of its floated content.</li>
<li><strong>Preventing margin collapse leaking out:</strong> wrapping a child in a BFC parent stops the child's margin from collapsing through into the grandparent (see the margin-collapsing question).</li>
<li><strong>Preventing text/content wrap-around floats unintentionally:</strong> a BFC-establishing sibling next to a float won't have its content wrap around the float — it forms its own rectangular box that respects the float's boundary, which is the classic two-column "sidebar float + main content" pattern (<code>overflow: auto</code> on the main content column).</li>
</ul>
<p><code>display: flow-root</code> is the modern, purpose-built answer — use it whenever older guides say "add <code>overflow: hidden</code> to fix this," since <code>overflow: hidden</code> has the unwanted side effect of clipping content that overflows, while <code>flow-root</code> has none.</p>`, difficulty: 'hard', tags: ['bfc', 'layout', 'floats'] },
      { id: 'css-10', q: 'Explain stacking contexts and z-index in depth. What creates a stacking context, and why does z-index sometimes "not work"?', a: `<p><code>z-index</code> does not compare globally across the whole page — it only compares sibling elements <em>within the same stacking context</em>. A stacking context is a self-contained layering group; once formed, its entire contents are painted together as a single unit relative to other contexts, and no z-index inside it can ever escape above or below an element outside it (except by the parent context's own ordering).</p>
<h4>What creates a stacking context</h4>
<ul>
<li>Root element (<code>&lt;html&gt;</code>)</li>
<li><code>position: relative/absolute</code> with a <code>z-index</code> other than <code>auto</code></li>
<li><code>position: fixed</code> or <code>sticky</code> (creates one unconditionally in most browsers, no z-index needed)</li>
<li><code>opacity</code> less than 1</li>
<li><code>transform</code>, <code>filter</code>, <code>backdrop-filter</code>, <code>perspective</code> other than none</li>
<li><code>will-change</code> naming any of the above properties</li>
<li><code>isolation: isolate</code> (creates a stacking context with zero other visual side effects — the "clean" way to opt in)</li>
<li><code>mix-blend-mode</code> other than <code>normal</code>; flex/grid items with <code>z-index</code> != auto</li>
</ul>
<h4>The nested trap (worked example)</h4>
<pre><code>&lt;div class="a" style="position:relative; z-index:1"&gt;
  &lt;div class="child-a" style="position:relative; z-index:9999"&gt;&lt;/div&gt;
&lt;/div&gt;
&lt;div class="b" style="position:relative; z-index:2"&gt;&lt;/div&gt;
</code></pre>
<p><code>.child-a</code> has <code>z-index: 9999</code>, yet <code>.b</code> (z-index 2) will still render above it. Why: <code>.a</code> and <code>.b</code> are siblings and both create stacking contexts, compared at z-index 1 vs 2 — <code>.b</code> wins that comparison outright. <code>.child-a</code>'s z-index of 9999 only matters <em>inside</em> <code>.a</code>'s stacking context; it is irrelevant everywhere else because once <code>.a</code> loses the outer comparison, its entire subtree (however high its internal z-indexes go) is painted below <code>.b</code>.</p>
<p><strong>Debugging technique:</strong> when a high z-index "doesn't work," walk up the DOM looking for the nearest ancestor that creates a stacking context (Chrome DevTools' Layers panel or the 3D view shows this directly) — the fix is usually to raise the z-index of that ancestor, or restructure so the two competing elements are stacking-context siblings.</p>
<p><strong>Interview insight:</strong> the single most valuable sentence to say here is "z-index is only ever compared among siblings within the same stacking context" — most candidates think it's a global scale, and that misconception is exactly what this question is designed to surface.</p>`, difficulty: 'hard', tags: ['z-index', 'stacking-context'] },
      { id: 'css-11', q: 'Compare position: static, relative, absolute, fixed, and sticky — and explain how the containing block is determined for each.', a: `<p>The <strong>containing block</strong> is the rectangle an element's percentage sizes and offsets (<code>top/right/bottom/left</code>) are resolved against. It differs by position value.</p>
<table><tr><th>Value</th><th>In normal flow?</th><th>Containing block</th></tr>
<tr><td><code>static</code> (default)</td><td>Yes</td><td>N/A — offsets ignored</td></tr>
<tr><td><code>relative</code></td><td>Yes (offsets shift it visually, space is still reserved at original position)</td><td>Its own normal-flow position; offsets are relative to itself</td></tr>
<tr><td><code>absolute</code></td><td>No — removed from flow</td><td>Nearest ancestor with <code>position</code> != <code>static</code> (relative/absolute/fixed/sticky); if none exists, the initial containing block (viewport at the root)</td></tr>
<tr><td><code>fixed</code></td><td>No</td><td>The viewport, <strong>unless</strong> an ancestor has a <code>transform</code>, <code>filter</code>, <code>perspective</code>, <code>will-change</code>, or <code>contain: paint</code> set — any of those makes that ancestor the containing block instead, which is why "position: fixed doesn't stick to the viewport" bugs are almost always caused by a transformed ancestor</td></tr>
<tr><td><code>sticky</code></td><td>Yes, until scroll threshold is crossed</td><td>Behaves like <code>relative</code> within its normal flow position, then switches to being pinned within its <strong>nearest scrolling ancestor</strong> once the specified offset (e.g. <code>top: 0</code>) is reached — constrained to stay within its own parent's bounds (it "unsticks" when the parent scrolls out of view)</td></tr>
</table>
<h4>The classic setup: relative parent, absolute child</h4>
<pre><code>.card { position: relative; }
.badge { position: absolute; top: 8px; right: 8px; }
</code></pre>
<p>The parent doesn't need any visual change from <code>position: relative</code> (no offsets given) — its only job is to become the containing block so the child's <code>top/right</code> resolve against the card, not the viewport.</p>
<h4>Sticky gotchas</h4>
<ul>
<li>It requires an explicit offset (<code>top</code>, <code>bottom</code>, etc.) — without one it behaves as <code>relative</code>.</li>
<li>It's constrained by the nearest ancestor with <code>overflow</code> not visible — an accidental <code>overflow: hidden</code> on any ancestor silently disables sticky behavior.</li>
<li>It only sticks within the bounds of its containing block's box — once that box scrolls past, the sticky element scrolls away with it.</li>
</ul>`, difficulty: 'medium', tags: ['position', 'containing-block'] },
    ]},
    { title: 'Flexbox In Depth', questions: [
      { id: 'css-12', q: 'Explain the core flexbox axis properties: flex-direction, flex-wrap, justify-content, align-items, align-content, align-self.', a: `<p>Flexbox lays out children along a <strong>main axis</strong> and a <strong>cross axis</strong>, whose direction is set by <code>flex-direction</code>.</p>
<ul>
<li><strong><code>flex-direction</code></strong>: <code>row</code> (default, main axis = horizontal), <code>row-reverse</code>, <code>column</code> (main axis = vertical), <code>column-reverse</code>. This choice defines what "main" and "cross" mean for every other property below.</li>
<li><strong><code>flex-wrap</code></strong>: <code>nowrap</code> (default — items shrink to fit one line, can overflow), <code>wrap</code> (items flow onto new lines when they run out of space), <code>wrap-reverse</code>.</li>
<li><strong><code>justify-content</code></strong>: aligns items along the <strong>main axis</strong> — <code>flex-start</code>, <code>flex-end</code>, <code>center</code>, <code>space-between</code> (first/last flush to edges, remaining space evenly between), <code>space-around</code> (equal space around each item, so edge gaps are half of inter-item gaps), <code>space-evenly</code> (all gaps, including edges, exactly equal).</li>
<li><strong><code>align-items</code></strong>: aligns items along the <strong>cross axis</strong>, within a single line — <code>stretch</code> (default — items stretch to fill the container's cross-axis size if they have no explicit size), <code>flex-start</code>, <code>flex-end</code>, <code>center</code>, <code>baseline</code> (aligns text baselines, useful for mixed font sizes in a row).</li>
<li><strong><code>align-content</code></strong>: aligns entire <strong>lines</strong> along the cross axis when wrapping produces multiple lines and there's extra space — same keyword set as <code>justify-content</code>, plus <code>stretch</code>. Has no effect with a single line or <code>flex-wrap: nowrap</code>.</li>
<li><strong><code>align-self</code></strong>: overrides <code>align-items</code> for one specific item, letting a single child opt out of the container's cross-axis alignment.</li>
</ul>
<p><strong>Mental model to avoid confusion:</strong> "justify" always means main axis, "align" always means cross axis — and when <code>flex-direction: column</code> flips the axes, <code>justify-content</code> now controls vertical stacking and <code>align-items</code> controls horizontal centering, which trips up people who memorized the row case only.</p>`, difficulty: 'easy', tags: ['flexbox', 'alignment'] },
      { id: 'css-13', q: 'Explain the flex-grow/flex-shrink/flex-basis math in detail with a worked numeric example.', a: `<p><code>flex-basis</code> sets an item's starting main-size before growing/shrinking is applied (defaults to <code>auto</code>, meaning "use the item's <code>width</code>/<code>height</code> or content size"). <code>flex-grow</code> and <code>flex-shrink</code> are unitless proportions describing how <em>extra</em> or <em>deficit</em> space is distributed.</p>
<h4>Growing (positive free space)</h4>
<p>Container is 900px. Three items with <code>flex-basis: 200px</code> each (600px used) and <code>flex-grow: 1, 2, 1</code> respectively. Free space = 900 − 600 = 300px, split into grow-ratio units: 1+2+1 = 4 shares, so 1 share = 75px.</p>
<ul>
<li>Item A: 200 + (1 × 75) = 275px</li>
<li>Item B: 200 + (2 × 75) = 350px</li>
<li>Item C: 200 + (1 × 75) = 275px</li>
</ul>
<p>Total: 275+350+275 = 900px, filling the container exactly.</p>
<h4>Shrinking (negative free space) — the part people get wrong</h4>
<p>Container is 500px. Same three items with <code>flex-basis: 200px</code> each (600px needed) and <code>flex-shrink: 1, 2, 1</code>. Deficit = 600 − 500 = 100px. Shrink is <strong>not</strong> just proportional to the shrink factor — it's proportional to <strong>(shrink factor × flex-basis)</strong>, so larger items shrink more for the same factor:</p>
<ul>
<li>Weighted sum = (1×200) + (2×200) + (1×200) = 800</li>
<li>Item A loses: 100 × (200/800) = 25px → 175px</li>
<li>Item B loses: 100 × (400/800) = 50px → 150px</li>
<li>Item C loses: 100 × (200/800) = 25px → 175px</li>
</ul>
<p>Total: 175+150+175 = 500px. If all three had different basis values, this weighting is why two items with the same <code>flex-shrink: 1</code> but different basis sizes shrink by different absolute amounts.</p>
<p><strong>Default values matter:</strong> the initial values are <code>flex-grow: 0</code>, <code>flex-shrink: 1</code>, <code>flex-basis: auto</code> — items don't grow by default but do shrink by default, which is why flex children can unexpectedly compress below their content size unless you set <code>flex-shrink: 0</code> or <code>min-width</code>.</p>`, difficulty: 'hard', tags: ['flexbox', 'flex-grow', 'flex-shrink'] },
      { id: 'css-14', q: 'What are the default values baked into the flex shorthand, and what are the gotchas with flex: 1 vs flex: auto vs flex: none?', a: `<p>The <code>flex</code> shorthand is <code>flex: [grow] [shrink] [basis]</code>. Its keyword variants set very different defaults, and mixing them up causes subtle layout bugs.</p>
<table><tr><th>Shorthand</th><th>Expands to (grow, shrink, basis)</th><th>Behavior</th></tr>
<tr><td><code>flex: initial</code> (or omitted)</td><td>0, 1, auto</td><td>Item never grows beyond its content size, but can shrink; sizes itself by content/width</td></tr>
<tr><td><code>flex: auto</code></td><td>1, 1, auto</td><td>Item grows and shrinks freely, starting from its natural content size — good for "flexible but content-aware" items</td></tr>
<tr><td><code>flex: none</code></td><td>0, 0, auto</td><td>Item is completely rigid — ignores available space entirely, like a fixed-size box in the flex row</td></tr>
<tr><td><code>flex: 1</code></td><td>1, 1, <strong>0%</strong></td><td>Item grows/shrinks and starts from a <strong>zero basis</strong>, meaning its content size is ignored as a starting point — all items with <code>flex: 1</code> end up equal width regardless of their content</td></tr>
<tr><td><code>flex: 2</code></td><td>2, 1, 0%</td><td>Same as above but takes twice the share of free space relative to siblings</td></tr>
</table>
<p><strong>The most common gotcha:</strong> <code>flex: 1</code> and <code>flex: auto</code> look similar but behave very differently when content sizes differ. With <code>flex: auto</code>, a button with long text starts wider (basis = content) and then grows/shrinks from there — items end up different widths reflecting their content. With <code>flex: 1</code> (basis 0%), content size is thrown away as the starting point, so all items are forced to equal width regardless of how much text they hold — this is exactly why <code>flex: 1</code> is the standard choice for "N equal columns," while <code>flex: auto</code> is wrong for that use case (it makes columns unequal based on content).</p>
<p>Another trap: because <code>flex: 1</code> sets basis to <code>0%</code>, the item's intrinsic minimum content size can still force overflow in some browsers unless you also set <code>min-width: 0</code> (or <code>min-height: 0</code> for column direction) — flex items have an implicit <code>min-width: auto</code> that can prevent them from shrinking below their content's natural width, which is the classic "flex item won't shrink to allow text-overflow: ellipsis" bug.</p>`, difficulty: 'medium', tags: ['flexbox', 'flex-shorthand'] },
      { id: 'css-15', q: 'Show common flexbox patterns: centering, equal-height columns, sticky footer, and a navbar with a right-pushed item.', a: `<h4>Perfect centering (both axes)</h4>
<pre><code>.container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
</code></pre>
<p>This is the flexbox answer to "center a div," replacing older margin/absolute-positioning hacks.</p>
<h4>Equal-height columns</h4>
<pre><code>.row { display: flex; }
.col { flex: 1; }
</code></pre>
<p>Flex items automatically stretch to the tallest sibling's height by default (<code>align-items: stretch</code> is the default), so columns with different content amounts stay visually equal-height with zero extra code — something that required table-display hacks pre-flexbox.</p>
<h4>Sticky footer (footer pinned to bottom even with little content)</h4>
<pre><code>body { display: flex; flex-direction: column; min-height: 100vh; }
main { flex: 1; }
</code></pre>
<p><code>main</code> with <code>flex: 1</code> expands to consume all leftover vertical space, pushing the footer to the bottom of the viewport when content is short, while still allowing normal scrolling when content is long.</p>
<h4>Navbar with a right-pushed item</h4>
<pre><code>.navbar { display: flex; align-items: center; }
.navbar .spacer-item { margin-left: auto; }
</code></pre>
<p><code>margin-left: auto</code> on a flex item absorbs <em>all</em> remaining free space on its left side — this is how a "logout" button or icon gets pushed flush to the right while other nav items stay left-aligned, without needing <code>justify-content: space-between</code> (which would space out every item, not just create one gap).</p>
<h4>gap in flexbox</h4>
<pre><code>.row { display: flex; gap: 16px; }
</code></pre>
<p><code>gap</code> (originally grid-only) now works in flexbox too, adding space <em>between</em> items only (not before the first or after the last) — it replaced the old trick of margins plus negative-margin container offsets, and it respects <code>flex-wrap</code> by adding row gaps between wrapped lines as well.</p>`, difficulty: 'easy', tags: ['flexbox', 'patterns'] },
      { id: 'css-16', q: 'When should you use Flexbox vs CSS Grid?', a: `<p>Both are layout modules, but they solve different dimensionality problems, and the cleanest heuristic is: <strong>Flexbox is one-dimensional, Grid is two-dimensional.</strong></p>
<table><tr><th></th><th>Flexbox</th><th>Grid</th></tr>
<tr><td>Dimensions controlled at once</td><td>One axis at a time (row OR column); content dictates the other axis size</td><td>Rows AND columns simultaneously, explicitly defined together</td></tr>
<tr><td>Sizing driven by</td><td>Content-first — items size themselves, container adapts (though it can distribute space)</td><td>Layout-first — you define the grid structure, then place content into it</td></tr>
<tr><td>Alignment across rows/columns</td><td>Items in different flex containers can't align with each other</td><td>Whole layout aligns as one coordinate system — a card grid keeps all columns aligned even with ragged content</td></tr>
<tr><td>Best for</td><td>Navbars, toolbars, button groups, form rows, any linear list of items that should distribute or wrap along one line</td><td>Page-level layouts, card grids, dashboards, image galleries, anything needing precise row/column alignment</td></tr>
<tr><td>Overlapping content</td><td>Not naturally supported</td><td>Native support via grid-template-areas / line placement</td></tr>
</table>
<p>They compose well together in practice: use Grid for the page skeleton (header/sidebar/main/footer via <code>grid-template-areas</code>), then Flexbox inside individual regions for one-dimensional arrangements (a toolbar's buttons, a card's icon+text row).</p>
<p><strong>Rule of thumb to say out loud in an interview:</strong> "If I catch myself fighting to align flex items across multiple rows/columns, or nesting flex containers just to fake a 2D grid, that's the signal to switch to Grid." Conversely, if the content naturally flows in one direction and should wrap organically based on available space (like tags or pills), Flexbox with <code>flex-wrap</code> is simpler than forcing an explicit grid track count.</p>`, difficulty: 'easy', tags: ['flexbox', 'grid', 'layout'] },
    ]},
    { title: 'Grid In Depth', questions: [
      { id: 'css-17', q: 'What is the difference between the explicit and implicit grid?', a: `<p>The <strong>explicit grid</strong> is the set of rows and columns you define directly with <code>grid-template-columns</code> and <code>grid-template-rows</code>. The <strong>implicit grid</strong> is created automatically by the browser when content is placed outside that defined structure — extra rows or columns the grid generates on the fly to hold overflow items.</p>
<pre><code>.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-rows: 100px;
}
</code></pre>
<p>Here, columns are explicit (always exactly 3, fixed). If you place 10 items, the grid needs 4 rows to hold them — those rows were never declared, so they are implicit, and their size is controlled by <code>grid-auto-rows</code> (default <code>auto</code>, sized to content, unless you specify a fixed height like <code>100px</code> above).</p>
<p><code>grid-auto-columns</code> is the equivalent for implicit columns, relevant when using <code>grid-auto-flow: column</code> or when an item is explicitly placed beyond the defined column count.</p>
<h4>Common gotcha</h4>
<p>If you only set <code>grid-template-columns</code> and never touch <code>grid-auto-rows</code>, added rows default to <code>auto</code> sizing — meaning row heights become inconsistent based on content, which surprises people expecting uniform grid cells. Explicitly setting <code>grid-auto-rows: minmax(100px, auto)</code> is a common fix to guarantee a minimum row height while still allowing growth.</p>
<p><strong>Mental model:</strong> explicit = "the grid I designed," implicit = "the safety net the browser builds so nothing gets lost when there's more content than my design accounted for." Interviewers use this question to check whether you understand that grid dimensions aren't rigid — they auto-expand, and you have knobs to control exactly how.</p>`, difficulty: 'easy', tags: ['grid', 'implicit-grid'] },
      { id: 'css-18', q: 'Explain the fr unit and how it interacts with minmax() for free-space distribution.', a: `<p>The <code>fr</code> (fraction) unit represents a share of the <strong>remaining free space</strong> in the grid container, after fixed-size tracks and gaps are subtracted — analogous to <code>flex-grow</code> but for grid tracks.</p>
<pre><code>grid-template-columns: 200px 1fr 2fr;
</code></pre>
<p>In an 800px container: 200px is claimed by the fixed column, leaving 600px to distribute across 1fr + 2fr = 3 shares (200px each) → column 2 gets 200px, column 3 gets 400px.</p>
<h4>fr and minmax() together</h4>
<p><code>minmax(min, max)</code> sets a floor and ceiling for a track's size, and <code>fr</code> can be the max: <code>minmax(150px, 1fr)</code> means "never smaller than 150px, but grow to take an equal fractional share of leftover space above that." This is the standard pattern for responsive columns that shouldn't collapse below a usable width:</p>
<pre><code>grid-template-columns: repeat(3, minmax(200px, 1fr));
</code></pre>
<p>Each column is at least 200px, and any extra container width beyond 3×200px is split evenly as bonus fr space. Critically, <code>fr</code> distribution happens <em>after</em> minmax floors are satisfied — the algorithm first gives every track its minimum, then distributes remaining space by fr ratio; if the container is too narrow to satisfy all minimums, tracks shrink to their minimum and may overflow rather than going below it (unless <code>auto-fit</code>/<code>auto-fill</code> reduces the column count instead — see next question).</p>
<p><strong>Contrast with percentages:</strong> unlike <code>%</code>, <code>fr</code> accounts for gaps and fixed tracks automatically — <code>grid-template-columns: 1fr 1fr; gap: 20px;</code> correctly splits the space <em>after</em> subtracting the 20px gap, whereas percentage-based columns would need manual <code>calc()</code> to avoid overflow from the added gap.</p>`, difficulty: 'medium', tags: ['grid', 'fr-unit', 'minmax'] },
      { id: 'css-19', q: 'auto-fit vs auto-fill: what is the critical difference? Work through an example.', a: `<p>Both are used with <code>repeat()</code> to create a responsive number of columns without media queries: <code>grid-template-columns: repeat(auto-fit|auto-fill, minmax(200px, 1fr))</code>. The browser computes how many <code>200px</code>-minimum columns fit in the container, but the two keywords diverge specifically in what happens with <strong>leftover empty tracks</strong> when there are fewer items than columns that could fit.</p>
<h4>Worked example</h4>
<p>Container is 1000px wide, track minimum is 200px → 5 columns worth of space exist. You only have <strong>3 items</strong>.</p>
<ul>
<li><strong><code>auto-fill</code>:</strong> creates all 5 column tracks regardless of item count — the 3 items occupy the first 3 tracks, and 2 empty (but reserved) tracks remain at their minmax size, taking up visual space. Because those columns still exist as flexible <code>1fr</code> tracks, but have no content, they still absorb their fr-share of extra space, so the 3 real items do <strong>not</strong> stretch to fill the row — they stay near 200px each while blank tracks pad the rest.</li>
<li><strong><code>auto-fit</code>:</strong> collapses any empty tracks to <code>0px</code> width (they still technically exist but take no space), and — because the <code>fr</code> unit redistributes freed space among remaining non-empty tracks — the 3 real items <strong>stretch to fill</strong> the entire 1000px row, each ending up wider than 200px.</li>
</ul>
<p><strong>Rule of thumb:</strong> use <code>auto-fit</code> when you want existing items to stretch and fill all available space (typical for card grids, galleries where you never want gaps). Use <code>auto-fill</code> when you want tracks to hold their size and reserve room for future items to be added without the existing ones jumping in size (e.g. a grid you'll be dynamically populating and don't want a reflow jump each time an item is added).</p>
<p><strong>Interview insight:</strong> this is one of the most commonly memorized-wrong facts in CSS interviews — many candidates know the names but flip which one stretches. Anchor it as "<code>fit</code> = items fit and expand to fill; <code>fill</code> = tracks fill the row whether or not there's content for them."</p>`, difficulty: 'hard', tags: ['grid', 'auto-fit', 'auto-fill'] },
      { id: 'css-20', q: 'What problem does CSS subgrid solve?', a: `<p>Without <code>subgrid</code>, a nested grid container creates its own <strong>independent</strong> track sizing — its rows/columns have no relationship to the parent grid's tracks, even if both use the same number of columns. This breaks alignment whenever you want nested content (like cards in a card grid) to line up on a shared baseline — e.g. every card's title, description, and button row should align horizontally across the whole page, but each card's internal content naturally has different heights per section.</p>
<h4>Without subgrid (the old problem)</h4>
<pre><code>.page { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.card { display: grid; grid-template-rows: auto auto auto; }
</code></pre>
<p>Each <code>.card</code>'s internal rows size independently based on its own content — if card 1's title wraps to two lines and card 2's doesn't, card 2's description and button won't align with card 1's, because each card computes its own row heights in isolation. Fixing this pre-subgrid required JS-measured heights or making the whole page one giant grid (losing the semantic card boundary).</p>
<h4>With subgrid</h4>
<pre><code>.card {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
}
</code></pre>
<p><code>grid-template-rows: subgrid</code> tells the card to <strong>inherit the parent's row tracks</strong> instead of defining its own — the card's three internal rows now map directly onto the same track sizing computation as its siblings, so title/description/button rows align perfectly across every card in the row, driven by whichever card's content is tallest in each row-slot.</p>
<p>Subgrid can apply to <code>grid-template-columns</code>, <code>grid-template-rows</code>, or both, and it only works when the subgridded element is itself already a grid item (placed via <code>grid-row</code>/<code>grid-column</code> span) of the parent grid — it's inheriting a slice of the parent's track definitions, not creating new alignment out of nothing.</p>
<p><strong>Interview insight:</strong> name the "card grid with independently-sized nested sections that need to align across cards" scenario directly — it's the canonical use case interviewers are checking for, and until subgrid shipped, it was one of Grid's most-cited real limitations.</p>`, difficulty: 'hard', tags: ['grid', 'subgrid'] },
      { id: 'css-21', q: 'Explain grid-template-areas, named lines, and placing items with grid-column/grid-row and span.', a: `<h4>grid-template-areas</h4>
<p>Lets you name regions of the grid as an ASCII-art-like map, then assign children to named areas — the most readable way to build page-level layouts:</p>
<pre><code>.layout {
  display: grid;
  grid-template-columns: 200px 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
}
.header { grid-area: header; }
.sidebar { grid-area: sidebar; }
.main { grid-area: main; }
.footer { grid-area: footer; }
</code></pre>
<p>Each quoted string is one row; repeating a name across cells (like <code>header header</code>) makes that item span multiple columns. A cell can be left empty with <code>.</code>. The huge win is that the CSS visually resembles the actual page layout, making it self-documenting — and swapping the layout for mobile is often just redefining <code>grid-template-areas</code> inside a media query, with the same <code>grid-area</code> names on children needing zero changes.</p>
<h4>Named lines</h4>
<pre><code>grid-template-columns: [sidebar-start] 200px [sidebar-end main-start] 1fr [main-end];
</code></pre>
<p>Names the grid lines themselves (not the tracks), so items can be placed with <code>grid-column: sidebar-start / sidebar-end</code> instead of numeric line indices — more resilient to adding/removing tracks later, since numeric positions shift but names don't.</p>
<h4>Placing items directly</h4>
<pre><code>.item {
  grid-column: 2 / 4;      /* from line 2 to line 4 (spans 2 tracks) */
  grid-row: 1 / span 2;    /* start at line 1, span 2 tracks */
}
</code></pre>
<p><code>span N</code> means "span N tracks from the start line" rather than specifying an explicit end line — useful when you want an item to always cover a relative number of tracks regardless of the grid's total column count. Numeric lines count from 1; negative indices (<code>-1</code>) count from the end, so <code>grid-column: 1 / -1</code> is a common idiom for "span the full width" regardless of how many columns exist.</p>
<h4>Gotcha</h4>
<p>An item placed beyond the explicit grid (e.g. <code>grid-column: 5</code> in a 3-column grid) silently generates implicit tracks to accommodate it — sized by <code>grid-auto-columns</code>, which is a frequent source of "why is there an extra unexpected column" bugs.</p>`, difficulty: 'medium', tags: ['grid', 'grid-template-areas'] },
    ]},
    { title: 'Responsive Design', questions: [
      { id: 'css-22', q: 'Explain media query syntax and the mobile-first (min-width) vs desktop-first (max-width) strategy.', a: `<p>Media queries apply CSS conditionally based on characteristics of the viewport/device.</p>
<pre><code>&#64;media (min-width: 768px) {
  .container { flex-direction: row; }
}
&#64;media (max-width: 767px) {
  .container { flex-direction: column; }
}
&#64;media (min-width: 600px) and (max-width: 900px) { /* range */ }
&#64;media (prefers-color-scheme: dark) { /* dark mode */ }
&#64;media (orientation: landscape) { /* rotation */ }
</code></pre>
<h4>Mobile-first (min-width)</h4>
<p>Write base styles for the smallest screen with no media query, then layer on <code>min-width</code> queries that progressively enhance the layout as space becomes available:</p>
<pre><code>.card { display: block; }              /* mobile default */
&#64;media (min-width: 768px) { .card { display: flex; } }
&#64;media (min-width: 1200px) { .card { max-width: 1100px; margin: 0 auto; } }
</code></pre>
<p>This is the industry-standard approach because: (1) it forces you to design the constrained case first, which is usually the harder problem and prevents "desktop layout crammed onto mobile" bugs; (2) mobile devices only download the base CSS relevant to them (no override cascades to undo); (3) it aligns with how CSS itself cascades — additive rules are easier to reason about than subtractive ones.</p>
<h4>Desktop-first (max-width)</h4>
<p>Write full desktop styles as the default, then override downward with <code>max-width</code> queries stripping/simplifying for smaller screens. This tends to accumulate override debt (undoing desktop-specific decisions one media query at a time) and is now mostly seen in legacy codebases or when retrofitting responsiveness onto an existing desktop-only product.</p>
<h4>Common breakpoint strategy</h4>
<table><tr><th>Range</th><th>Typical target</th></tr>
<tr><td>&lt; 576px</td><td>Small phones</td></tr>
<tr><td>576–768px</td><td>Large phones / small tablets (portrait)</td></tr>
<tr><td>768–1024px</td><td>Tablets</td></tr>
<tr><td>1024–1440px</td><td>Laptops/desktops</td></tr>
<tr><td>&gt; 1440px</td><td>Large desktops/wide monitors</td></tr>
</table>
<p>Best practice: derive breakpoints from where <em>your content</em> starts looking cramped or awkwardly spaced (test by slowly resizing), rather than blindly copying device-specific pixel widths, since new devices constantly appear at new sizes.</p>`, difficulty: 'easy', tags: ['media-queries', 'responsive'] },
      { id: 'css-23', q: 'What are container queries? How do they fundamentally differ from media queries, and when would you use them?', a: `<p>A media query only ever knows about the <strong>viewport</strong> (or device characteristics) — it cannot ask "how much space does my immediate container have?" This is a real limitation for reusable components: a card component might live in a wide main column on one page and a narrow sidebar on another, and it should be able to adapt to <em>its own available space</em>, not the page's overall viewport width.</p>
<h4>Container queries fix this</h4>
<pre><code>.card-wrapper {
  container-type: inline-size;
  container-name: card;
}

&#64;container card (min-width: 400px) {
  .card { display: flex; flex-direction: row; }
}
&#64;container card (max-width: 399px) {
  .card { display: block; }
}
</code></pre>
<p><code>container-type: inline-size</code> opts an element in as a "query container," telling the browser to track its inline-axis (width, in horizontal writing modes) size and make it queryable by descendants. Any descendant can then respond to that container's size via <code>&#64;container</code>, completely independent of the viewport's width — the same card component switches from stacked to horizontal layout whenever ITS box crosses 400px, whether that box is a full-width hero section or a 300px sidebar slot.</p>
<h4>Key differences from media queries</h4>
<table><tr><th></th><th>Media query</th><th>Container query</th></tr>
<tr><td>Queries</td><td>Viewport/device</td><td>Nearest ancestor with <code>container-type</code></td>
<tr><td>Reusability</td><td>Component behavior is tied to page-level breakpoints</td><td>Component adapts to wherever it's dropped — true encapsulation</td></tr>
<tr><td>Requires opt-in</td><td>No</td><td>Yes — an ancestor must declare <code>container-type</code></td></tr>
</table>
<p><strong>Use cases:</strong> design-system components (cards, widgets) used in multiple layout contexts; dashboard panels that can be resized/rearranged by the user; sidebar-vs-main-column variants of the same component. This is the single biggest gap container queries closed in CSS — components could previously only be "responsive" to the whole page, never to their actual box.</p>`, difficulty: 'medium', tags: ['container-queries', 'responsive'] },
      { id: 'css-24', q: 'Explain clamp(), min(), and max(). Show a fluid typography formula.', a: `<p>These are CSS math functions that pick values dynamically without media queries.</p>
<ul>
<li><strong><code>min(a, b)</code></strong> — resolves to the smaller of the two values. Useful as a ceiling: <code>width: min(90%, 600px)</code> means "90% of the container, but never wider than 600px."</li>
<li><strong><code>max(a, b)</code></strong> — resolves to the larger. Useful as a floor: <code>width: max(50%, 300px)</code> means "50% of the container, but never narrower than 300px."</li>
<li><strong><code>clamp(min, preferred, max)</code></strong> — combines both: clamps a fluid "preferred" value between a hard minimum and maximum. Equivalent to <code>max(min, min(preferred, max))</code>.</li>
</ul>
<h4>Fluid typography formula</h4>
<pre><code>font-size: clamp(1rem, 0.5rem + 2vw, 2.5rem);
</code></pre>
<p>Reading this: never smaller than <code>1rem</code>, never larger than <code>2.5rem</code>, and in between it scales fluidly with viewport width via <code>0.5rem + 2vw</code>. As the viewport grows, the <code>vw</code> component grows the font size linearly until it hits the <code>2.5rem</code> ceiling, at which point it stops growing — giving smooth scaling without the "jump" at each media query breakpoint that fixed-size-per-breakpoint typography produces.</p>
<h4>Deriving the formula</h4>
<p>To scale from 16px at a 400px viewport to 40px at a 1200px viewport: slope = (40−16)/(1200−400) = 0.03 → <code>3vw</code>. Intercept = 16 − (0.03 × 400) = 4px. So: <code>clamp(16px, 4px + 3vw, 40px)</code>. This linear-interpolation-between-two-anchor-points technique generalizes to any fluidly-scaling property, not just font-size — spacing, padding, and even max-width commonly use the same pattern.</p>
<p><strong>Why this matters for interviews:</strong> it replaces dozens of lines of breakpoint-specific font-size overrides with one line that scales continuously, and it's a strong signal of modern CSS fluency — mention that all three functions can also mix units (<code>%</code>, <code>vw</code>, <code>rem</code>, <code>px</code>) freely inside the same expression.</p>`, difficulty: 'medium', tags: ['clamp', 'fluid-typography', 'responsive'] },
      { id: 'css-25', q: 'Compare relative CSS units: em, rem, vw/vh, ch, and % — when should each be used?', a: `<table><tr><th>Unit</th><th>Relative to</th><th>Best use case</th><th>Gotcha</th></tr>
<tr><td><code>em</code></td><td>The <strong>current element's</strong> computed font-size (or parent's, for font-size itself)</td><td>Sizing that should scale with local text (padding/margin around text, icon sizes next to text)</td><td><strong>Compounds</strong> — nested elements each multiplying font-size by their own em value can spiral (1.2em inside 1.2em inside 1.2em ≠ 1.2em)</td></tr>
<tr><td><code>rem</code></td><td>The <strong>root</strong> (<code>&lt;html&gt;</code>) font-size, fixed regardless of nesting</td><td>Nearly everything by default — spacing, font-size, layout dimensions — predictable and immune to nesting compounding</td><td>Global: changing the root font-size (e.g. user browser zoom or a deliberate root override) rescales the entire page uniformly, which is usually desirable for accessibility</td></tr>
<tr><td><code>vw</code> / <code>vh</code></td><td>1% of viewport width / height</td><td>Full-bleed hero sections, fluid typography components (with clamp), viewport-locked layout</td><td><code>vh</code> is unreliable on mobile browsers where the address bar show/hide changes the viewport height dynamically (fixed with newer <code>dvh</code>/<code>svh</code>/<code>lvh</code> units)</td></tr>
<tr><td><code>ch</code></td><td>The width of the "0" character in the current font</td><td>Constraining text line length for readability, e.g. <code>max-width: 65ch</code> for optimal reading measure</td><td>Monospace-accurate; in proportional fonts it's an approximation since not all characters are the same width</td></tr>
<tr><td><code>%</code></td><td>The relevant dimension of the containing block (varies per property — width % is parent width, but margin/padding % is always relative to the parent's <em>width</em> even for vertical margin)</td><td>Fluid widths within a parent, responsive images</td><td>Height percentages require the parent to have an explicit height, or they resolve to <code>auto</code>/collapse</td></tr>
</table>
<p><strong>Practical convention used by most teams:</strong> <code>rem</code> for font-size and most spacing (predictable, accessible — respects user font-size preferences), <code>em</code> for spacing that should scale with a specific element's own font-size (like padding inside a button that should grow if the button's font-size is bumped), <code>%</code>/<code>vw</code>/<code>vh</code> for fluid container-relative or viewport-relative layout, and <code>ch</code> specifically for prose width constraints.</p>`, difficulty: 'easy', tags: ['units', 'responsive'] },
      { id: 'css-26', q: 'Mobile-first vs desktop-first CSS architecture — what are the real tradeoffs beyond just min-width vs max-width syntax?', a: `<p>Beyond the media query direction itself, the choice reflects a deeper architectural philosophy about how a design system is built and maintained.</p>
<h4>Mobile-first advantages</h4>
<ul>
<li><strong>Performance:</strong> base (unqueried) CSS ships to every device including the most bandwidth/CPU-constrained ones; enhancement layers only download extra complexity as they become relevant. Desktop-first inverts this — mobile devices download and then override full desktop styles.</li>
<li><strong>Forces content prioritization:</strong> designing the smallest viewport first forces hard decisions about what's essential, which usually improves the desktop design too (less clutter).</li>
<li><strong>Aligns with progressive enhancement:</strong> a philosophy of "core experience works everywhere, richer experiences layer on" that extends naturally to JS and image loading strategies too.</li>
<li><strong>Simpler override chains:</strong> additive min-width rules rarely need to "undo" earlier rules, so specificity conflicts are less common.</li>
</ul>
<h4>Desktop-first situations where it still makes sense</h4>
<ul>
<li><strong>Internal/enterprise tools</strong> that are primarily used on desktop (dashboards, admin panels) where mobile is an afterthought — writing desktop-first avoids over-engineering for a rarely-used mobile path.</li>
<li><strong>Retrofitting</strong> responsiveness onto a legacy desktop-only codebase — desktop-first requires no restructuring of the existing base styles, only additive max-width overrides layered on top, which is pragmatically faster even though it accrues override debt.</li>
</ul>
<h4>Team velocity and maintainability</h4>
<p>Mobile-first tends to produce flatter, more composable CSS over time (small base rules + additive enhancements), which scales better across a growing design system and multiple contributors. Desktop-first tends to accumulate "undo" rules at each breakpoint as the codebase ages, increasing specificity fights and making it harder to reason about the final computed style at any given width — every added max-width override is one more thing every future contributor must trace through.</p>
<p><strong>Interview framing:</strong> "Mobile-first is the default I reach for on any greenfield product-facing app because of the performance and progressive-enhancement benefits; I'd choose desktop-first only for desktop-only internal tools or when retrofitting legacy CSS where a full rewrite isn't justified."</p>`, difficulty: 'medium', tags: ['responsive', 'architecture'] },
    ]},
    { title: 'Rendering Performance', questions: [
      { id: 'css-27', q: 'Explain the browser rendering pipeline: reflow (layout), repaint, and composite. Which CSS properties trigger which stage?', a: `<p>After the DOM and CSSOM are built and combined into the render tree, the browser runs a pipeline with four main stages, and different CSS property changes can force the pipeline to restart from different points:</p>
<ol>
<li><strong>Style</strong> — compute which CSS rules apply to which elements (always runs on any style change).</li>
<li><strong>Layout (reflow)</strong> — calculate the exact position and size (geometry) of every element on the page. Expensive because it can cascade: changing one element's size can shift every sibling and ancestor that depends on it.</li>
<li><strong>Paint</strong> — fill in pixels for each element: colors, text, shadows, borders — recorded as a list of draw commands, rasterized into bitmaps.</li>
<li><strong>Composite</strong> — combine painted layers together on the GPU into the final screen image, applying transforms/opacity as simple layer operations without touching pixel content.</li>
</ol>
<table><tr><th>Property examples</th><th>Stage triggered</th><th>Why</th></tr>
<tr><td><code>width</code>, <code>height</code>, <code>top</code>, <code>left</code>, <code>margin</code>, <code>padding</code>, <code>font-size</code>, adding/removing DOM nodes</td><td>Layout → Paint → Composite (full pipeline)</td><td>Geometry changed — every affected element's size/position must be recalculated before anything can be painted</td></tr>
<tr><td><code>color</code>, <code>background</code>, <code>visibility</code>, <code>box-shadow</code>, <code>border-color</code></td><td>Paint → Composite (skips layout)</td><td>Geometry is unchanged, only pixel appearance differs</td></tr>
<tr><td><code>transform</code>, <code>opacity</code>, <code>filter</code> (when layer-promoted)</td><td>Composite only</td><td>Handled entirely as GPU layer operations — no geometry recalculation, no repaint of pixel content</td></tr>
</table>
<p>Layout is by far the most expensive stage — it's O(n) or worse depending on how many elements depend on the changed geometry, and it blocks the main thread. This hierarchy (layout &gt; paint &gt; composite in cost) is the entire basis for the "animate transform/opacity, not top/left" performance rule covered in the next question.</p>
<p><strong>Tooling:</strong> Chrome DevTools' Performance panel visually labels each of these phases (purple = layout, green = paint) so you can directly see which CSS changes are triggering the expensive stages during an interaction.</p>`, difficulty: 'medium', tags: ['reflow', 'repaint', 'rendering-pipeline'] },
      { id: 'css-28', q: 'What does will-change do? What are the pitfalls of overusing it?', a: `<p><code>will-change</code> is a hint to the browser that a property is about to change, letting it prepare optimizations <em>ahead of time</em> — most commonly, promoting the element to its own <strong>GPU compositor layer</strong> before the change happens, rather than promoting it reactively at the moment the animation starts (which can cause a visible jump/flash as the layer is created mid-animation).</p>
<pre><code>.will-animate {
  will-change: transform;
}
</code></pre>
<h4>What "GPU layer promotion" means</h4>
<p>A promoted element gets rasterized into its own texture that the GPU can move, scale, or fade independently on the compositor thread, without involving the main thread's layout/paint stages at all. This is why transform/opacity animations on a promoted layer stay smooth even when the main thread is busy running JavaScript.</p>
<h4>Pitfalls of overuse</h4>
<ul>
<li><strong>Memory cost:</strong> every promoted layer consumes GPU memory proportional to the element's pixel area (width × height × 4 bytes per pixel, roughly) — applying <code>will-change</code> broadly (e.g. via a wildcard selector, or leaving it on hundreds of list items) can exhaust GPU memory, especially on mobile devices, causing the browser to evict layers or degrade to software rendering, which is slower than not promoting at all.</li>
<li><strong>"Layer explosion":</strong> creating too many simultaneous compositor layers adds overhead to the compositing step itself (managing and merging many layers costs time), potentially negating the benefit.</li>
<li><strong>It's a hint, not a guarantee</strong> — browsers may ignore it or apply their own heuristics, and relying on it as a permanent fix rather than diagnosing the actual cause of jank is a common misuse.</li>
<li><strong>Best practice:</strong> apply <code>will-change</code> shortly before the change occurs (e.g. on <code>:hover</code> or via JS just before triggering an animation) and remove it after (<code>will-change: auto</code>) rather than leaving it permanently on many elements — treat it as a scalpel for known, specific, imminent animations, not a blanket performance fix.</li>
</ul>
<p><strong>Interview insight:</strong> the strongest answer distinguishes "will-change as a targeted hint for an element about to animate" from the common misuse of "sprinkle it everywhere for safety," and explicitly names the GPU memory tradeoff — that nuance is what separates a senior answer from a superficial one.</p>`, difficulty: 'hard', tags: ['will-change', 'gpu', 'performance'] },
      { id: 'css-29', q: 'Why are transform/opacity-only animations performant, while animating top/left is slow? Explain the mechanism.', a: `<p>The difference comes down to which stage of the rendering pipeline each property forces the browser to redo on every single frame (ideally 60 times per second, i.e. a ~16.6ms budget per frame).</p>
<h4>Animating top/left (or width/height/margin)</h4>
<p>Each frame: the browser must run full <strong>Layout</strong> (recompute geometry for the element and potentially every sibling/ancestor affected by the new position), then <strong>Paint</strong> (re-rasterize pixels since content moved), then <strong>Composite</strong>. This entire chain runs on the <strong>main thread</strong>, competing with JavaScript execution, event handling, and everything else the page is doing — if the main thread is busy (e.g. running a heavy script), the animation frame is delayed or dropped, producing visible jank.</p>
<h4>Animating transform/opacity</h4>
<p>If the element is already promoted to its own compositor layer (via <code>will-change</code>, an existing 3D transform, or other layer-triggering properties), changing <code>transform</code> or <code>opacity</code> requires <strong>no layout and no repaint</strong> — the browser has already rasterized the element's pixels into a GPU texture, and moving/scaling/rotating/fading that texture is purely a matrix operation applied during <strong>Composite</strong>. This runs on the <strong>compositor thread</strong>, entirely separate from the main thread — so even if JavaScript is blocking the main thread, the animation continues smoothly, and it can run at a consistent 60fps because GPU texture operations are extremely cheap compared to CPU-bound layout/paint.</p>
<h4>Why this matters practically</h4>
<pre><code>/* Slow: triggers layout every frame */
.box { position: absolute; left: 0; transition: left 0.3s; }
.box.moved { left: 200px; }

/* Fast: composite-only */
.box { transform: translateX(0); transition: transform 0.3s; }
.box.moved { transform: translateX(200px); }
</code></pre>
<p>Both produce the same visual motion, but the second skips two of the three expensive pipeline stages entirely, every single frame.</p>
<p><strong>Interview insight:</strong> the precise phrase to use is "transform and opacity are the only two properties that can be animated on the compositor thread without invalidating layout or paint" — naming the specific thread (compositor vs main) and the specific stages skipped (layout, paint) is what distinguishes a rehearsed answer from a genuinely understood one.</p>`, difficulty: 'hard', tags: ['performance', 'animations', 'compositor'] },
      { id: 'css-30', q: 'What does CSS containment (the contain property) do, and what guarantees does each value give the browser?', a: `<p>The <code>contain</code> property lets you tell the browser that a subtree is independent from the rest of the page in specific ways, letting the rendering engine skip work outside that subtree when something inside it changes — a direct performance lever for isolating expensive or frequently-updating components.</p>
<table><tr><th>Value</th><th>Guarantee</th><th>Effect</th></tr>
<tr><td><code>contain: layout</code></td><td>Nothing inside affects layout of anything outside (and vice versa)</td><td>The element becomes a containing block for absolutely positioned descendants and establishes a new formatting context; the browser can skip recalculating outside layout when only internal content changes</td></tr>
<tr><td><code>contain: style</code></td><td>Counters and quotes don't leak in/out of the subtree</td><td>Narrow, rarely the main reason to reach for containment</td></tr>
<tr><td><code>contain: paint</code></td><td>Nothing inside paints outside the element's bounds (like implicit <code>overflow: hidden</code> for painting purposes) and it becomes a containing block</td><td>Browser can skip painting the subtree entirely if it's scrolled off-screen or clipped, since nothing can visually escape its box</td></tr>
<tr><td><code>contain: size</code></td><td>The element's size doesn't depend on its children's content</td><td>Must be paired with an explicit size (otherwise it collapses to zero) — lets the browser skip measuring children entirely when computing the element's own size</td></tr>
<tr><td><code>contain: content</code></td><td>Shorthand for <code>layout paint style</code></td><td>Common "safe" containment bundle without the sizing constraint</td></tr>
<tr><td><code>contain: strict</code></td><td>Shorthand for <code>layout paint style size</code></td><td>Maximum containment — requires an explicit size</td></tr>
</table>
<p>The core performance win: without containment, a change anywhere in the DOM can theoretically force the browser to re-layout or re-paint the entire page, because in general CSS, a child's content can affect an ancestor's size (and thus everything after it). Containment lets the browser prove that a specific subtree can't leak effects outward, so it can scope its recalculation work to just that subtree — critical for components that update frequently (live chat messages, ticking counters, virtualized lists) inside an otherwise large, complex page.</p>
<p><strong>Practical pattern:</strong> apply <code>contain: content</code> (or <code>strict</code> if you can fix the size) to independently-updating widgets — sidebars, chat panels, ad slots — so their internal churn never forces the browser to re-evaluate the rest of the page's layout.</p>`, difficulty: 'medium', tags: ['contain', 'performance', 'rendering'] },
      { id: 'css-31', q: 'Explain content-visibility: auto and how it interacts with contain-intrinsic-size. How does GPU layer creation lead to "layer explosion"?', a: `<h4>content-visibility: auto</h4>
<p>This property lets the browser <strong>skip layout, paint, and rendering work entirely</strong> for elements that are off-screen, only doing that work when the element is about to become visible (approaching the viewport). It's essentially built-in virtualization at the browser level — instead of manually implementing windowing in JavaScript for a long list or document, you can apply <code>content-visibility: auto</code> to each section and let the rendering engine skip the expensive work for whatever isn't currently visible.</p>
<pre><code>.section {
  content-visibility: auto;
  contain-intrinsic-size: 0 500px;
}
</code></pre>
<h4>Why contain-intrinsic-size is required alongside it</h4>
<p>If the browser skips rendering an off-screen element's content, it doesn't know that element's actual height — and without a height, the scrollbar would jump around unpredictably as elements are skipped and un-skipped. <code>contain-intrinsic-size</code> gives the browser a <strong>placeholder size</strong> to reserve for the element while its real content is un-rendered, so scrollbar position and layout stay stable. When the element scrolls into view, the browser renders it for real and (with the <code>auto</code> keyword variant, <code>contain-intrinsic-size: auto 500px</code>) remembers its actual measured size for next time it goes off-screen again.</p>
<h4>Real-world impact</h4>
<p>Applying this to a long article with many sections, or a big table, can cut initial rendering time dramatically (commonly cited as 2×–7× faster first render for very long pages) because the browser does zero style/layout/paint work for content the user hasn't scrolled to yet.</p>
<h4>GPU layer explosion</h4>
<p>Certain properties (transform, opacity, will-change, video/canvas elements, position: fixed in some cases) promote an element to its own compositor layer. Each layer costs GPU memory (proportional to its pixel area) and adds overhead to the compositing step (the GPU must track, manage, and merge every layer each frame). "Layer explosion" happens when too many elements get promoted — e.g. applying <code>will-change: transform</code> to every card in a large grid, or nesting many semi-transparent elements — causing the sheer number of layers to overwhelm GPU memory and compositing time, ironically making performance <em>worse</em> than having fewer, more selectively promoted layers. DevTools' "Layers" panel is the direct tool for spotting this: an unexpectedly large layer count is the smoking gun.</p>
<p><strong>Interview insight:</strong> pair these two together — "I'd use <code>content-visibility: auto</code> to avoid rendering off-screen content, but I'd audit the Layers panel afterward to make sure I haven't accidentally created hundreds of GPU layers doing so."</p>`, difficulty: 'hard', tags: ['content-visibility', 'gpu-layers', 'performance'] },
    ]},
    { title: 'Modern CSS & Architecture', questions: [
      { id: 'css-32', q: 'How do CSS custom properties (variables) work, and how do they differ fundamentally from Sass/Less preprocessor variables?', a: `<p>Custom properties are declared with a <code>--</code> prefix and read with <code>var()</code>:</p>
<pre><code>:root {
  --primary-color: #3b82f6;
  --spacing: 8px;
}
.button {
  color: var(--primary-color);
  padding: calc(var(--spacing) * 2);
}
</code></pre>
<h4>Cascading and inheritance behavior</h4>
<p>Custom properties participate in the normal CSS cascade and <strong>inherit</strong> like any inherited property — a value set on <code>:root</code> flows down to every descendant unless overridden, and you can redefine the same variable at any level of the DOM to scope a different value to a subtree (e.g. redefining <code>--primary-color</code> inside a <code>.dark-theme</code> wrapper cascades that new value to every component inside it, no JS required).</p>
<h4>Fallbacks</h4>
<pre><code>color: var(--accent-color, blue);
</code></pre>
<p>If <code>--accent-color</code> is not defined (or is invalid), <code>blue</code> is used instead — useful for optional theming hooks in shared components.</p>
<h4>The fundamental difference from preprocessor variables</h4>
<table><tr><th></th><th>Sass/Less variables</th><th>CSS custom properties</th></tr>
<tr><td>When resolved</td><td>Compile time — turned into literal values before the browser ever sees the CSS; the variable itself doesn't exist at runtime</td><td>Runtime — the browser resolves <code>var()</code> live, on every style recalculation</td></tr>
<tr><td>Cascade/inheritance</td><td>None — purely a find-and-replace text substitution scoped by the preprocessor's own rules</td><td>Full cascade participation — can be scoped, overridden, and inherited per DOM subtree</td></tr>
<tr><td>Changeable via JS</td><td>No — would require recompiling the stylesheet</td><td>Yes — <code>element.style.setProperty('--x', 'value')</code> updates it live</td></tr>
<tr><td>Changeable via media queries</td><td>No — Sass variables can't be reassigned inside a media query and have that reassignment respected at the point of use</td><td>Yes — redefine a variable inside <code>&#64;media</code> and every usage automatically picks up the new value</td></tr>
<tr><td>Type awareness</td><td>Sass has some type logic (maps, lists, math)</td><td>Custom properties are just token streams — no built-in type checking</td></tr>
</table>
<p>This makes custom properties the right tool for <strong>runtime-dynamic theming</strong> (dark mode, user-customizable themes, JS-driven design tokens), while preprocessor variables remain useful purely as compile-time authoring conveniences (e.g. computing a palette once at build time). Many modern codebases use both: Sass for build-time constants/mixins, custom properties for anything that needs to change after the page loads.</p>`, difficulty: 'medium', tags: ['custom-properties', 'css-variables'] },
      { id: 'css-33', q: 'What is :has() and why was it previously impossible in CSS? What are its use cases and performance considerations?', a: `<p><code>:has()</code> is a functional pseudo-class that matches an element if the selector passed to it matches something <strong>within</strong> that element — effectively a "parent selector" (or more precisely, a relational selector that can also check siblings), letting you style an ancestor based on properties of its descendants.</p>
<pre><code>/* Style a form group that contains an invalid input */
.form-group:has(input:invalid) {
  border-color: red;
}
/* Style a card differently if it has an image */
.card:has(img) {
  grid-template-columns: 100px 1fr;
}
/* Sibling relation: style a label immediately followed by a checked checkbox */
label:has(+ input:checked) {
  font-weight: bold;
}
</code></pre>
<h4>Why this was previously impossible</h4>
<p>CSS selector matching was designed to be resolvable in a single, efficient pass over the DOM in one direction — matching a selector against an element only ever needs to look at that element and its ancestors/preceding siblings, never its descendants or following siblings. A "parent selector" would require the browser to inspect an element's entire subtree just to decide whether to style the element itself, which is a fundamentally different (and more expensive) kind of query — this is why it took until the CSS Selectors Level 4 spec and years of engine work to ship it safely.</p>
<h4>Use cases</h4>
<ul>
<li>Form validation styling without JS (style the label/group based on the input's validity state)</li>
<li>Conditional layouts based on content presence (a card layout that changes if it contains an image, or a list with/without icons)</li>
<li>Replacing many JS-driven "add a class based on children" patterns entirely with pure CSS</li>
<li><code>body:has(.modal-open)</code> style patterns to react to state elsewhere in the tree without a wrapper class toggled by JS</li>
</ul>
<h4>Performance considerations</h4>
<p>Because <code>:has()</code> requires inspecting subtrees (or sibling chains) rather than just walking upward, it is inherently more expensive to evaluate than standard selectors, especially on deep/large DOM trees or when used broadly (e.g. <code>:has()</code> applied to a selector matching thousands of elements, each requiring a subtree scan). Browser engines have invested in optimizations (caching, incremental invalidation) to keep it fast in common cases, but it should be used deliberately on scoped, reasonably-sized subtrees rather than applied as a blanket pattern across an entire large page.</p>
<p><strong>Interview insight:</strong> call <code>:has()</code> "the parent selector CSS never had," but immediately temper it — mention that its relational nature makes it more expensive to evaluate than ancestor/descendant selectors, and that using it inside a well-scoped component (rather than a <code>body</code>-level global selector matching huge subtrees) keeps the performance cost negligible in practice.</p>`, difficulty: 'hard', tags: ['has-selector', 'selectors'] },
      { id: 'css-34', q: 'Explain native CSS nesting syntax and the & selector.', a: `<p>Native CSS nesting (no preprocessor required) lets you write child/related selectors inside a parent rule's block, mirroring the DOM structure and avoiding repeated prefixes — long a Sass/Less-only feature, now shipped directly in browsers.</p>
<pre><code>.card {
  padding: 16px;
  border: 1px solid #ddd;

  &amp; .title {
    font-size: 1.25rem;
    font-weight: bold;
  }

  &amp;:hover {
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }

  &amp; &gt; .footer {
    margin-top: 12px;
  }

  &amp;.is-active {
    border-color: blue;
  }
}
</code></pre>
<h4>The &amp; symbol</h4>
<p><code>&amp;</code> explicitly references the parent selector at that point in the nested rule — <code>&amp;:hover</code> compiles conceptually to <code>.card:hover</code>, and <code>&amp;.is-active</code> compiles to <code>.card.is-active</code> (a compound selector, both classes on the same element), which is different from <code>&amp; .is-active</code> (a descendant selector, with a space, matching <code>.is-active</code> anywhere inside <code>.card</code>). Getting the space right is the most common nesting mistake — omitting it changes "child with this class" into "same element with both classes."</p>
<h4>Nesting without &amp;</h4>
<p>When a nested rule starts with a combinator or is naturally a descendant/pseudo, <code>&amp;</code> can often be omitted — <code>&amp; .title</code> and <code>.title</code> (nested directly) behave the same for a plain descendant selector, but explicit <code>&amp;</code> is required whenever the nesting isn't a simple descendant (compound selectors, media queries referencing the parent, pseudo-classes directly attached).</p>
<h4>Nesting media queries</h4>
<pre><code>.card {
  width: 100%;
  &#64;media (min-width: 768px) {
    width: 50%;
  }
}
</code></pre>
<h4>Specificity implication</h4>
<p>Nested rules compute specificity exactly as if they were written out flat/unnested — nesting is purely a syntactic convenience, it does not change the cascade rules, unlike Sass's <code>&amp;</code> which has occasionally had subtly different output in edge cases across compiler versions. This makes native nesting more predictable to reason about than preprocessor nesting, since there's no separate compilation step that could produce a different selector than what you'd expect from reading the code.</p>`, difficulty: 'medium', tags: ['nesting', 'modern-css'] },
      { id: 'css-35', q: 'BEM vs utility-first (Tailwind) CSS architecture — what are the real tradeoffs?', a: `<h4>BEM (Block__Element--Modifier)</h4>
<pre><code>&lt;div class="card card--featured"&gt;
  &lt;h2 class="card__title"&gt;Title&lt;/h2&gt;
  &lt;p class="card__body"&gt;Text&lt;/p&gt;
&lt;/div&gt;
</code></pre>
<p>A naming convention producing flat, single-class specificity (every BEM class is exactly one class selector, specificity (0,1,0)) so no class ever needs to fight another for precedence. CSS lives in dedicated files, semantically named and readable independent of markup.</p>
<h4>Utility-first (Tailwind)</h4>
<pre><code>&lt;div class="rounded-lg shadow-md p-4 border-2 border-blue-500"&gt;
  &lt;h2 class="text-xl font-bold"&gt;Title&lt;/h2&gt;
&lt;/div&gt;
</code></pre>
<p>Small, single-purpose classes composed directly in markup; no custom CSS files are written for most components — styling logic lives entirely in the HTML/JSX.</p>
<h4>Tradeoffs</h4>
<table><tr><th>Dimension</th><th>BEM</th><th>Utility-first</th></tr>
<tr><td>Specificity flatness</td><td>Excellent by convention — every rule is one class, no nesting wars</td><td>Excellent by construction — every utility is one class with no overrides expected</td></tr>
<tr><td>Bundle size</td><td>Grows with number of unique components; can duplicate similar patterns across components</td><td>Grows with number of unique utility combinations used, but shared utilities are reused everywhere; with a build-time purge/JIT step (Tailwind's engine) the shipped CSS is often smaller than an equivalent hand-written BEM codebase at scale</td></tr>
<tr><td>Maintainability</td><td>Renaming/restructuring markup requires updating semantic class names; CSS and markup can drift out of sync over time</td><td>Markup and style are always in sync (style is inline in markup) but markup becomes visually noisy and harder to read; refactoring a repeated pattern requires either duplication or extracting a component/abstraction (e.g. React component, <code>&#64;apply</code>)</td></tr>
<tr><td>Team velocity</td><td>Requires agreement on naming discipline; onboarding requires learning the convention</td><td>Very fast iteration once the utility vocabulary is learned — no context-switching between CSS and markup files, no naming bikeshedding</td></tr>
<tr><td>Design consistency</td><td>Depends on discipline — nothing stops one dev from inventing a new spacing value</td><td>Enforced by the utility scale itself (e.g. only <code>p-1</code> through <code>p-12</code> exist) — naturally constrains to a design system's spacing/color tokens</td></tr>
</table>
<p><strong>Pragmatic take:</strong> utility-first has become the dominant choice for product teams building component-based UIs (React/Vue) because componentization already solves the "markup noise" problem (the utility soup lives inside one component definition, not repeated across the app), and the design-system-enforcement + velocity wins are significant. BEM remains a strong choice for content-heavy sites, design systems shipped as a standalone CSS library, or teams without a component framework where markup and style genuinely need to stay separated.</p>`, difficulty: 'medium', tags: ['bem', 'tailwind', 'css-architecture'] },
      { id: 'css-36', q: 'What is critical CSS, and why does inlining it improve FCP/LCP?', a: `<p><strong>Critical CSS</strong> is the minimal subset of CSS needed to correctly render the content visible in the initial viewport ("above the fold") without any layout shift or flash of unstyled content.</p>
<h4>Why it improves FCP/LCP</h4>
<p>By default, the browser is <strong>render-blocking</strong> on CSS — it will not paint anything until it has downloaded, parsed, and applied the full stylesheet (because any rule, anywhere in the file, could target any element on the page, so partial application would produce wrong results). If your main stylesheet is large or the CSS file requires an extra network round trip (external <code>&lt;link&gt;</code>), First Contentful Paint (FCP) and Largest Contentful Paint (LCP) are delayed by that entire fetch+parse time, even though the browser might have been able to paint 90% of the visible content much sooner.</p>
<p>Inlining critical CSS directly in a <code>&lt;style&gt;</code> tag in the <code>&lt;head&gt;</code> removes that network round trip for the styles needed immediately — the browser can start painting as soon as the HTML and inline styles are parsed, without waiting on an external file. The full (non-critical) stylesheet is then loaded asynchronously (e.g. via <code>&lt;link rel="preload" as="style" onload="this.rel='stylesheet'"&gt;</code> or a similar deferred-load pattern) so below-the-fold styling arrives without blocking the initial paint.</p>
<h4>Tooling approaches</h4>
<ul>
<li><strong>Automated extraction tools</strong> (Critical, Penthouse) render the page (often via a headless browser at multiple viewport sizes) and record which CSS rules actually apply to the above-the-fold DOM, generating a minimal critical CSS bundle automatically as part of a build step.</li>
<li><strong>Framework-level solutions:</strong> Next.js and similar meta-frameworks can automatically inline critical CSS per route/page during server rendering.</li>
<li><strong>Manual/component-scoped:</strong> some teams simply keep above-the-fold component styles small and inline them directly, treating "critical CSS" as a discipline rather than a build artifact.</li>
</ul>
<p><strong>Tradeoff to mention:</strong> inlining CSS means it can't be cached separately by the browser across page loads (it's part of the HTML document), so critical CSS extraction is a balance between faster first paint and slightly larger, less cacheable HTML — worthwhile specifically for the landing/entry pages where FCP/LCP most affect perceived performance and conversion metrics.</p>`, difficulty: 'easy', tags: ['critical-css', 'performance', 'fcp-lcp'] },
      { id: 'css-37', q: 'Pseudo-classes vs pseudo-elements — what is the single/double colon convention, and what does each represent?', a: `<p>Both extend a selector to target something not directly expressible by the element's tag/class/attributes, but they represent fundamentally different concepts.</p>
<h4>Pseudo-classes (single colon, :)</h4>
<p>Select an element based on <strong>state or position</strong> that isn't captured in the DOM's static markup — a condition the element is currently in.</p>
<ul>
<li><strong>User interaction state:</strong> <code>:hover</code>, <code>:focus</code>, <code>:active</code>, <code>:visited</code></li>
<li><strong>Structural/positional:</strong> <code>:first-child</code>, <code>:last-child</code>, <code>:nth-child(n)</code>, <code>:only-child</code></li>
<li><strong>Form state:</strong> <code>:checked</code>, <code>:disabled</code>, <code>:required</code>, <code>:invalid</code></li>
<li><strong>Relational (functional):</strong> <code>:not()</code>, <code>:is()</code>, <code>:where()</code>, <code>:has()</code></li>
</ul>
<h4>Pseudo-elements (double colon, ::)</h4>
<p>Represent a <strong>sub-part of an element</strong> that doesn't exist as its own node in the DOM — the browser generates a "phantom" box you can style as if it were a real element.</p>
<ul>
<li><code>::before</code> / <code>::after</code> — generated content boxes inserted before/after an element's actual content (commonly used with the <code>content</code> property for icons, decorative elements, tooltips, clearfix hacks)</li>
<li><code>::first-line</code> / <code>::first-letter</code> — targets a sub-portion of text content (the exact text spanned depends on layout, e.g. line wrapping)</li>
<li><code>::placeholder</code> — the placeholder text sub-part of an input</li>
<li><code>::selection</code> — the portion of content currently highlighted by the user</li>
<li><code>::marker</code> — the bullet/number marker of a list item</li>
</ul>
<h4>Why the colon convention exists</h4>
<p>CSS2 originally used a single colon for everything. CSS3 introduced <code>::</code> specifically to visually disambiguate pseudo-elements (generating new "boxes") from pseudo-classes (matching existing elements in a state) — but for backward compatibility, browsers still accept single-colon syntax for the original four pseudo-elements that predate the split (<code>:before</code>, <code>:after</code>, <code>:first-line</code>, <code>:first-letter</code> all still work as aliases). Any pseudo-element introduced after that split (like <code>::placeholder</code> or <code>::marker</code>) only works with double colons — there is no legacy single-colon form.</p>
<table><tr><th></th><th>Pseudo-class</th><th>Pseudo-element</th></tr>
<tr><td>Colon</td><td>Single <code>:</code></td><td>Double <code>::</code> (with legacy single-colon aliases for 4 originals)</td></tr>
<tr><td>Represents</td><td>A state or position of a real element</td><td>A generated sub-part, not a real DOM node</td></tr>
<tr><td>Count per selector</td><td>Multiple allowed (<code>a:hover:not(.disabled)</code>)</td><td>Only one per selector, must be last</td></tr>
</table>`, difficulty: 'easy', tags: ['pseudo-classes', 'pseudo-elements'] },
      { id: 'css-38', q: 'Compare @keyframes animations vs transitions — when do you use which? Explain animation-fill-mode and transition timing functions.', a: `<h4>Transitions: continuous property change between two states</h4>
<pre><code>.button {
  background: blue;
  transition: background 0.3s ease-in-out;
}
.button:hover { background: darkblue; }
</code></pre>
<p>A transition interpolates a property smoothly from its current value to a new value whenever that new value is triggered (by a state change like <code>:hover</code>, a class toggle, or a JS style change). It requires an explicit trigger and only ever animates between exactly two states (start and end) — it cannot loop, cannot have intermediate waypoints, and cannot run automatically on page load without a triggering state change.</p>
<h4>Animations: discrete, multi-step, self-running sequences</h4>
<pre><code>&#64;keyframes pulse {
  0%   { transform: scale(1); opacity: 1; }
  50%  { transform: scale(1.1); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}
.badge {
  animation: pulse 2s ease-in-out infinite;
}
</code></pre>
<p><code>@keyframes</code> defines an arbitrary number of intermediate waypoints (not just start/end), and the animation can run automatically on load, loop (<code>infinite</code>), reverse direction (<code>animation-direction: alternate</code>), and be paused/resumed (<code>animation-play-state</code>) — capabilities transitions simply don't have.</p>
<h4>When to use which</h4>
<table><tr><th>Use transition when</th><th>Use animation when</th></tr>
<tr><td>Two known states (hover, focus, open/closed toggle)</td><td>Looping or self-running effects (spinners, pulsing badges, attention-grabbers)</td>
<tr><td>Simple, triggered by user interaction or class change</td><td>Multi-step sequences with intermediate keyframes</td></tr>
<tr><td>Lower complexity, less code</td><td>Needs to run automatically without a trigger, or loop indefinitely</td></tr>
</table>
<h4>animation-fill-mode</h4>
<p>Controls what styles apply <em>before</em> the animation starts and <em>after</em> it ends, outside its active duration:</p>
<ul>
<li><code>none</code> (default) — element reverts to its normal (non-animated) styles immediately before/after the animation runs</li>
<li><code>forwards</code> — element retains the styles from the <strong>last keyframe</strong> after the animation completes (essential for "animate in and stay" effects — without it, a fade-in animation would snap back to invisible the instant it finishes)</li>
<li><code>backwards</code> — element applies the <strong>first keyframe's</strong> styles during any <code>animation-delay</code>, before the animation actually starts</li>
<li><code>both</code> — combines forwards and backwards</li>
</ul>
<h4>Transition timing functions</h4>
<p><code>ease</code> (default, slow start, fast middle, slow end), <code>linear</code> (constant speed, mechanical feel), <code>ease-in</code> (slow start, accelerates — good for elements leaving the screen), <code>ease-out</code> (fast start, decelerates — good for elements entering, feels more natural to human perception), <code>ease-in-out</code>, and custom <code>cubic-bezier(x1,y1,x2,y2)</code> for precise control (tools like cubic-bezier.com let you design custom curves, e.g. bounce or overshoot effects by using control points outside the 0-1 range).</p>
<p><strong>Interview insight:</strong> the single most common bug this topic produces is forgetting <code>animation-fill-mode: forwards</code> on an "animate in" effect, causing the element to flash back to its pre-animation state the instant the animation completes — always mention it unprompted when discussing entrance animations.</p>`, difficulty: 'medium', tags: ['animations', 'transitions', 'keyframes'] },
      { id: 'css-39', q: 'What is transform-origin, and how does it affect rotate/scale operations? Give practical use cases.', a: `<p><code>transform-origin</code> sets the point around which a <code>transform</code> (rotate, scale, skew) is applied — by default, <code>50% 50%</code> (the element's own center). Changing it moves the pivot point, which dramatically changes the visual result of the same transform value.</p>
<pre><code>.el {
  transform-origin: top left; /* pivot at the top-left corner instead of center */
  transform: rotate(45deg);
}
</code></pre>
<h4>Effect on rotate</h4>
<p>Rotating around the center (default) spins the element in place symmetrically. Rotating around <code>top left</code> instead makes the element swing like a door hinged at that corner — the far corner sweeps a wide arc while the origin corner stays fixed. This is exactly the mental model to use: <strong>transform-origin is the hinge point.</strong></p>
<h4>Effect on scale</h4>
<p>Scaling around the center grows/shrinks the element symmetrically outward/inward from its middle. Scaling around <code>0% 0%</code> (top-left) keeps the top-left corner fixed and grows only toward the bottom-right — useful for a "grow from this corner" effect, e.g. a tooltip or popover that should visually originate from the element that triggered it, rather than a menu that expands from its own unrelated center.</p>
<h4>Practical use cases</h4>
<ul>
<li><strong>Tooltips/popovers/dropdowns:</strong> set <code>transform-origin</code> to the edge nearest the triggering element (e.g. <code>top center</code> for a dropdown expanding downward from a button) so the scale-in animation feels anchored to its trigger rather than appearing to grow from empty space.</li>
<li><strong>Clock hands / dial indicators:</strong> rotating a clock hand requires <code>transform-origin</code> set to the base of the hand (its pivot point), not its center, or it will spin around its own midpoint instead of sweeping like a real hand.</li>
<li><strong>Card flip effects:</strong> a "flip" animation using <code>rotateY()</code> often sets the origin to the vertical center edge shared with an adjacent element, so the flip looks like a hinge rather than the card spinning around its own center.</li>
<li><strong>Accordion/expand icons:</strong> a chevron icon that rotates on expand/collapse typically pivots around its own center (default), which is why this is the one common case where you usually do <em>not</em> need to change it.</li>
</ul>
<p><code>transform-origin</code> also accepts a third value for 3D transforms (<code>transform-origin: 50% 50% 20px</code>, offsetting along the z-axis), relevant when combining <code>perspective</code> with 3D rotations for card-flip or cube-style effects.</p>`, difficulty: 'easy', tags: ['transform-origin', 'transforms'] },
    ]}
  ]
});
