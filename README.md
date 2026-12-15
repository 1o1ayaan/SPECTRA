# SPECTRA
Security Assessment Workspace

SPECTRA is a browser-only React JSX application for organizing historical assessment files. It has no backend, remote scanning integrations, command runner, account service or synchronization service. Source names identify offline report categories.

## Assignment 3

- [Download the complete SPECTRA submission](submission/SPECTRA.zip)
- [Word report with component screenshots](submission/Assignment%203%20-%20SPECTRA.docx)
- [Semester project proposal](submission/Project%20Proposal%20-%20SPECTRA.docx)

The ZIP contains both documents, the React frontend and the production build. The report contains student registration numbers. Share it only with the intended reviewers.

## Run locally

The project was built with Node 24.22.3 and npm 11.19.1 on Windows. Run these commands from the repository root, or from the frontend folder in the submission ZIP.

```powershell
npm ci
npm run dev
```

Open [SPECTRA](http://127.0.0.1:5173/). The server binds to loopback and uses a fixed port. Keep the host, port and browser profile the same to see the same data. Press Ctrl+C in the server terminal to stop a foreground instance. If Vite is already running, use the link directly.

Dependencies live in the project. The npm cache location is machine-specific. Vite uses node_modules/.vite. The lockfile uses the official Rollup WebAssembly package because Windows Application Control blocked the native Rollup module on the development machine.

## Demonstration

1. Start in **Demo Workspace**. Its first launch creates 8 fictional projects, 40 assessments, 300 asset observations, 120 findings and 60 original files. The same asset may appear in several snapshots.
2. Open **Assessment History**. Search for ASM-1040, use the eye button for a quick preview and open the full assessment. Look under **Evidence** for the sample control register. Open **Raw Data** for the complete original JSON.
3. Choose **Compare** and select another review. Swap A and B to reverse the direction. A missing finding is reported separately from one explicitly recorded as resolved.
4. Try changing a finding in **Findings** or moving it between Kanban lanes. The workflow tracks this change separately from the historical report.
5. Use the workspace menu to switch to **Personal Workspace** for a clean start. Create a project and import the included `examples/review.json` with **Import Center**. Choose the project, name the assessment and confirm the final save. Reopen the record after refreshing. Use **Source Reports** to download the original.
6. Open **Settings → Data management** and export a workspace backup before clearing data or replacing a workspace. Each backup covers the active workspace only, including trashed records and files.

## Import behavior

JSON, JSONL, CSV, TXT, PDF, PNG, JPG and JPEG are accepted. Text files must be UTF-8. Imported content stays in the browser. The viewer treats text as inert content, uses PDF.js to draw PDF pages to a canvas and displays local image blobs. Binary documents and plain text remain evidence. They do not generate invented assets or findings.

The importer recognizes objects with `assets` and `findings` arrays and flat records containing fields such as `host`, `asset`, `title`, `severity`, `tech` and `urls`. Use the example for a complete record. This is a general field mapper. Selecting an offline source name does not guarantee parsing every vendor-specific format. Inspect the extracted counts at review time. The original file bytes remain available regardless of extraction. Duplicate files within a selection are rejected and repeat imports create independent assessment IDs.

## Frontend architecture

| Location | Responsibility |
| --- | --- |
| src/main.jsx, src/App.jsx, src/nav.js | Vite entry, BrowserRouter, route loading, theme, keyboard shortcuts and layout |
| src/components | Sidebar, shared Radix controls, TanStack tables, CodeMirror viewer, notes, filters and Recharts |
| src/pages | Overview, project and assessment details, history, intelligence views, React Flow graph, findings, comparison, import, library and management |
| src/services/store.js | Zustand actions, serialized writes, transactional IndexedDB updates of records and files |
| src/services/model.js | Inventory projections, severity totals, workflow overlays, comparison and recovery |
| src/services/seed.js | First-launch dataset with reserved example domains and documentation IP addresses |
| src/services/import.js, backup.js | Local parsing, validation, SHA-256 duplicate checks and workspace portability |
| src/services/export.js, pdf.js | JSON exports, originals and formatted assessment and comparison PDFs |
| src/styles | Tailwind utilities, design tokens, component styling and responsive rules |

LocalStorage contains small preferences, sidebar state, saved filters, workspace selection and the last route. IndexedDB stores the records and original blobs in separate stores. The demo and personal workspaces use separate databases. The record store holds the current workspace document and includes individual assessment snapshots. File downloads read the separate blob store. Replacing the local persistence adapter is the natural integration point for a future service.

New imports append a snapshot. Renaming a record updates its display metadata. Notes, bookmarks and workflow changes are independent. Comparison matches finding titles and asset names, assets by recorded name and technologies by name and asset. Project duplication copies project details. It leaves linked assessment history with the original project. Trash hides descendants while preserving links. Permanent deletion cascades to linked child records and files.

## Verification and production build

```powershell
npm test
npm run build
npm run qa
npm run preview
```

- Unit tests check seed counts, relationships, snapshot isolation, restoration, comparison and parsing.
- The production build is in `dist/`. Serve it over HTTP with a fallback to index.html for browser-history routes. Vite preview uses a separate origin from development.
- Browser tests require an installed Google Chrome. They start an isolated Vite preview, exercise the workflows with Playwright and write screenshots, test exports and layout results to `qa/`. Persistent test profiles use `.cache/`. Run the build again after editing the source before running QA.
- Layout checks cover 1920×1080, 1536×864, 1440×900, 1366×768, 1280×720, 1024×768, 768×1024 and 390×844. Wide tables and tab bars scroll within their own containers.
- Use Ctrl+K for search. All shortcuts are listed under **Settings → Keyboard shortcuts**.

## Storage and limits

Clearing site data, deleting the browser profile or ending a private session can remove saved records. Backups and exported originals are unencrypted local files. Protect them accordingly. The raw viewer renders the visible region incrementally. File parsing, workspace serialization and backups still use memory proportional to input size. Available memory and browser storage quota limit practical dataset size. The PDF is a reading copy. Use JSON and original downloads for exact data and characters outside standard PDF fonts.


## Report Review

Open **Workspace → Report Review** or visit /review. Select a saved host or enter a domain, HTTP(S) URL, IPv4 or IPv6 address. The page filters saved records locally and never connects to the entered host. A domain matches its exact hostname and recorded subdomains. IP addresses match exactly. Repeated endpoint observations are grouped by method and URL without query or fragment. Check **Reported flags** to see existing annotations and open the relevant source assessments.

For an example, download **Sample report** on the page, import it into a project, and review library.example.org. The same fixture is in examples/endpoint-review.json. An endpoint record may carry the boolean fields undocumented and jsSecretReported. These are author-supplied labels. The review does not infer them, analyze code, run shell commands or start external tools. Use sanitized reports only. The original file is still retained in full, including any sensitive details it contains.

