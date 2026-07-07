# 🎯 Interview Prep

A self-contained interview question bank with progress tracking. No build step, no server, no dependencies — just open `index.html` in a browser.

## Usage

```bash
xdg-open index.html      # or double-click it in your file manager
```

- ✅ **Checkbox** next to each question — tick it off when you've mastered it
- 📊 **Progress bars** — overall (sidebar top) and per-topic
- 🔍 **Search** — press `/` to focus, `Esc` to clear (searches question text + tags)
- 🎚️ **Filters** — by difficulty (Easy / Medium / Hard) and "Unfinished only"
- 💾 **Progress persists** in `localStorage`; use **Export / Import** to back it up or move between machines
- Click a question to expand its full answer

## Topics

| Topic                                                               | File                   |
| ------------------------------------------------------------------- | ---------------------- |
| HTML & CSS (incl. Critical Rendering Path, BFC, stacking contexts)  | `data/html-css.js`     |
| JavaScript (incl. browser event loop, closures, prototypes, async)  | `data/javascript.js`   |
| TypeScript (generics, conditional/mapped types, utility types)      | `data/typescript.js`   |
| React.js (Fiber, reconciliation, hooks internals, concurrent React) | `data/react.js`        |
| Next.js (rendering strategies, RSC, App Router, the four caches)    | `data/nextjs.js`       |
| Node.js (libuv, event loop phases, browser vs Node, streams)        | `data/nodejs.js`       |
| Express.js & Nest.js (middleware, DI, request lifecycle)            | `data/express-nest.js` |
| LLD (SOLID, design patterns, machine coding, frontend LLD)          | `data/lld.js`          |
| HLD (scaling, databases, caching, queues, case studies)             | `data/hld.js`          |
| SQL (joins, normalization, indexing, transactions)                  | `data/sql.js`          |
| MongoDB (schema design, aggregation pipeline, sharding)             | `data/mongodb.js`      |

## Adding your own questions

Each file in `data/` pushes topics into `window.QB`:

```js
window.QB = window.QB || [];
window.QB.push({
	id: "my-topic",
	title: "My Topic",
	icon: "📚",
	order: 12,
	sections: [
		{
			title: "Section Name",
			questions: [
				{
					id: "my-1", // must be globally unique
					q: "The question?",
					a: `<p>Answer as HTML. Escape < > & inside <pre><code> blocks.</p>`,
					difficulty: "medium", // 'easy' | 'medium' | 'hard'
					tags: ["searchable", "tags"],
				},
			],
		},
	],
});
```

Add the new file as a `<script>` tag in `index.html` above `app.js`.
