import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Github, Linkedin, Mail } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

type Category = 'Open source' | 'Personal project'
type CasePage = { label: string; eyebrow: string; title: string; body: string; points: string[]; note: string; noteLabel: string }
type Project = { id: string; number: string; category: Category; year: string; title: string; tagline: string; description: string; stack: string[]; links: { label: string; url: string }[]; slides: CasePage[] }
const github = 'https://github.com/Sanket17052006'
const openLibraryPulls = 'https://github.com/internetarchive/openlibrary/pulls?q=is%3Apr+author%3ASanket17052006'
const zulipPulls = 'https://github.com/zulip/zulip/pulls?q=is%3Apr+author%3ASanket17052006'

const projects: Project[] = [
  {
    id: 'async-pool', number: '01', category: 'Open source', year: 'OCT 2026',
    title: 'A pool for every event loop', tagline: 'Open Library · Async database foundations',
    description: 'Making async PostgreSQL usable from both FastAPI and a legacy web.py bridge.',
    stack: ['Python', 'asyncio', 'psycopg3', 'PostgreSQL'],
    links: [{ label: 'PR #13676 · Async pool support', url: 'https://github.com/internetarchive/openlibrary/pull/13676' }],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE ISSUE I HIT', title: 'One process, two event loops.', body: 'I started moving the yearly reading-goal database path from psycopg2 to async psycopg3. FastAPI had its lifespan loop, but web.py called the same model through `async_bridge` on a background loop.', points: ['My first bridge approach tried to share a pool across those loops and failed: async pools belong to their creating loop.', 'The web.py process does not run FastAPI’s startup hook, so it also needs lazy pool creation.', 'I wanted one model implementation without breaking the old synchronous caller.'], note: 'The hidden constraint was pool ownership. “One pool per process” sounds simpler, but it cannot safely serve these callers.', noteLabel: 'WHAT I LEARNED' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'I gave each loop its own pool.', body: 'Rather than keep separate sync and async database implementations, I changed the pool registry to cache one pool per event loop.', points: ['FastAPI pre-warms and closes its pool through app lifespan hooks.', 'The bridge and test loops create their own pool lazily on first use.', 'For web.py, I kept the synchronous entry point as a thin `async_bridge.run(...)` wrapper around the async model method.'], note: 'This adds per-loop lifecycle work. I chose it because it keeps the database logic async-first while making the compatibility bridge safe.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'WHAT REVIEW ADDED', title: 'The pool worked across both paths.', body: 'I added coverage for the bridge loop and concurrent first use. The maintainer then benchmarked the migrated reading-goal endpoint locally and on the testing site.', points: ['Maintainer’s local benchmark: +42% at concurrency 10, +45% at 20, +43% at a 50-request burst; +18% at sustained 50.', 'On testing with 50 concurrent requests, reported p99 latency fell from 4,058 ms to 2,174 ms.', 'These are measurements for the benchmarked endpoint, not a promise that every route gets the same gain.'], note: 'I contributed the async pool and bridge foundation; the benchmark numbers were reported by the maintainer in the PR discussion.', noteLabel: 'MEASUREMENT CONTEXT' },
    ],
  },
  {
    id: 'bookshelves', number: '02', category: 'Open source', year: 'OCT 2026',
    title: 'Making shelf updates safe to race', tagline: 'Open Library · Concurrent database writes',
    description: 'Migrating bookshelf operations while preserving one-row behavior under parallel requests.',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'Advisory locks'],
    links: [{ label: 'PR #14069 · Bookshelves async DB', url: 'https://github.com/internetarchive/openlibrary/pull/14069' }],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE ISSUE I HIT', title: 'A missing row cannot be row-locked.', body: 'While I migrated bookshelf mutations to the async database pool, I had to preserve a simple rule: a work belongs to only one preset reading shelf for a user, even when requests arrive together.', points: ['A normal row lock cannot lock a shelf row that does not exist yet.', 'Two first-time adds could both pass a read-before-write check.', 'Removing a shelf entry also needs its related check-ins removed together.'], note: 'The race is about a first insert, before there is a row to lock—not about query speed.', noteLabel: 'WHY IT MATTERS' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'I serialized adds with a transaction lock.', body: 'I used `pg_advisory_xact_lock` keyed to the user and work, then updated an existing preset-shelf row or inserted one while holding a single database connection.', points: ['I chose an advisory transaction lock because it can coordinate the missing-row case.', 'The update only targets preset shelves, so moving a work does not replace a custom shelf.', 'I kept shelf deletion and check-in cleanup inside one connection.'], note: 'A row lock alone could not protect the first add. The advisory lock makes competing preset-shelf updates wait on the same user/work pair.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'WHAT REVIEW CHANGED', title: 'We tested the invariant under parallel writes.', body: 'I added an integration test that concurrently adds the same work to all four preset shelves. The expected result is one preset-shelf row, not four.', points: ['The test uses `asyncio.gather` and asserts a single stored row for that user/work.', 'Related tests cover moving shelves, removing check-ins, and rating-driven auto-shelving.', 'Review tightened the update predicate and transaction boundary; the maintainer pushed a few cleanup commits.'], note: 'The final PR is collaborative: the case study distinguishes my lock and migration work from maintainer follow-ups.', noteLabel: 'COLLABORATION' },
    ],
  },
  {
    id: 'affiliate-jinja', number: '03', category: 'Open source', year: 'APR — JUN 2026',
    title: 'Let templates render, not fetch', tagline: 'Open Library · AffiliateLinks & Jinja',
    description: 'Moving remote metadata out of a template, then testing a safer path to Jinja.',
    stack: ['Python', 'Templetor', 'Jinja2', 'Async'],
    links: [
      { label: 'PR #12393 · Move metadata fetch', url: 'https://github.com/internetarchive/openlibrary/pull/12393' },
      { label: 'PR #12776 · Jinja experiment', url: 'https://github.com/internetarchive/openlibrary/pull/12776' },
    ],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE ISSUE I SAW', title: 'The template was reaching out to the network.', body: 'In AffiliateLinks, Templetor rendering also triggered a Better World Books metadata request. I wanted the partial to be able to fetch data asynchronously without hiding I/O inside the template.', points: ['A template should receive values and render them; this one also made a remote call.', 'I moved the Better World Books lookup into the Python partial before rendering.', 'The maintainer extended the same cleanup to Amazon metadata.'], note: 'I was separating responsibilities and opening an async path, not claiming the page would render faster.', noteLabel: 'WHY I STARTED HERE' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'I made the template a renderer again.', body: 'I passed the fetched prices through render options, then followed with a Jinja proof of concept for the same AffiliateLinks view.', points: ['I initially compared Templetor and Jinja output behind an experiment switch.', 'The maintainer asked me to avoid rendering both engines on every request; I changed the experiment to an explicit `?jinja=true` path.', 'I configured Jinja with `StrictUndefined`, `trim_blocks`, and `lstrip_blocks` so missing data fails clearly and whitespace stays controlled.'], note: 'The alternative was to judge Jinja by a raw timing comparison. We kept the experiment opt-in and focused on output parity and maintainability.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'WHAT THE REVIEW SHOWED', title: 'I improved the authoring experience, not the benchmark.', body: 'The maintainer tested the page and reported no meaningful speed difference: the simple template was dominated by Memcached lookups.', points: ['After testing, the maintainer removed the experiment flag and made this page use Jinja.', 'The review called out better editor support and more familiar syntax as the real benefits.', 'The story spans two PRs: move I/O out of Templetor, then validate the Jinja replacement path.'], note: 'I chose the clearer rendering boundary even though it did not produce a measurable speedup for this partial.', noteLabel: 'RESULT' },
    ],
  },
  {
    id: 'transaction-log', number: '04', category: 'Open source', year: 'DEC 2026',
    title: 'Reusing the database’s own change history', tagline: 'Open Library · Solr updater source',
    description: 'Comparing a new transaction-table reader with the existing write-log pipeline.',
    stack: ['Python', 'PostgreSQL', 'Solr', 'Concurrency'],
    links: [{ label: 'PR #14244 · Read updater edits from transactions', url: 'https://github.com/internetarchive/openlibrary/pull/14244' }],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE PROBLEM I WORKED ON', title: 'A search index cannot miss a committed edit.', body: 'I worked on moving the Solr updater from the Infobase write log to PostgreSQL’s transaction history. The tricky part was that sequence IDs are assigned before commit, so a higher ID can become visible first.', points: ['If I checkpoint past an uncommitted lower ID, a late commit could be skipped.', 'The updater must resume correctly after a process restart.', 'I first explored a queue-based approach and parity checks against the current source.'], note: 'Ordering by ID is not the same as ordering by commit visibility.', noteLabel: 'THE EDGE CASE' },
      { label: '02 · Decision', eyebrow: 'WHAT I PROPOSED — AND WHAT CHANGED', title: 'Review chose the existing transaction table.', body: 'My first implementation explored a queue. During review, the maintainer changed the final design to read Infobase’s existing transaction table directly.', points: ['The final reader reuses the transaction row’s changed keys and revisions.', 'It remembers IDs that are not visible yet and rereads until they commit or Postgres confirms rollback.', 'It needs no new table or trigger, avoiding a schema migration and extra work on every save.'], note: 'I agreed the read-only transaction-table approach fit better. It avoids write-path overhead, at the cost of more careful handling of late commits.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'MY CONTRIBUTION IN THE REVIEW', title: 'I focused on parity, restart, and gaps.', body: 'The maintainer called out my parity, load, and restart testing as a strong starting point, then pushed the simpler source design on top of it.', points: ['I compared both sources over the same local edits and exercised updater restarts.', 'I added a regression test for switching back to the write-log source and resuming its offset.', 'The final diff includes maintainer changes; the PR discussion shows what changed and why.'], note: 'I’m presenting this as a collaborative design outcome, not claiming that my original queue design was the one that shipped.', noteLabel: 'COLLABORATION' },
    ],
  },
  {
    id: 'solr-retries', number: '05', category: 'Open source', year: 'DEC 2026',
    title: 'Never checkpoint a batch Solr missed', tagline: 'Open Library · Failure handling',
    description: 'Retrying transient index failures without silently skipping a batch.',
    stack: ['Python', 'HTTPX', 'Solr', 'Backoff'],
    links: [{ label: 'PR #15052 · Retry Solr updater batches', url: 'https://github.com/internetarchive/openlibrary/pull/15052' }],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE ISSUE I FOUND', title: 'A Solr outage could skip a batch.', body: 'I found that the updater could log a failed index request and still advance its saved offset. Once Solr came back, the worker would resume after the edits it had not indexed.', points: ['I needed the saved offset to mean “everything before here is indexed.”', 'A temporary outage should delay progress, not discard it.', 'Replaying the same key batch is safe because the Solr updates are idempotent.'], note: 'The bug was checkpoint ordering: the cursor moved even when the destination had not accepted the batch.', noteLabel: 'WHY IT MATTERS' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'I made Solr acceptance gate the offset.', body: 'I added an opt-in error path to the Solr update helper, then made the updater retry the same batch with bounded backoff before it saves progress.', points: ['Retry delays are 5, 10, 20, 40, then 60 seconds.', 'The transaction-table and Infobase-log readers both use the same batch retry path.', 'During review, I removed per-document error propagation: one malformed record should not stall the whole updater.'], note: 'I chose batch-level retry for Solr availability. A failed-key queue is a separate design for isolating bad documents.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'HOW I VERIFIED IT', title: 'I stopped Solr and watched the cursor.', body: 'I tested the failure mode through a real local save rather than relying only on mocked responses.', points: ['The targeted test run reported 158 passing tests.', 'With Solr stopped, an edit retried and the saved offset did not advance.', 'After Solr restarted, I queried for the exact key and confirmed it was indexed.'], note: 'The maintainer also narrowed the final change to the batch-level behavior. The PR discussion records that review evolution.', noteLabel: 'RESULT' },
    ],
  },
  {
    id: 'in-process', number: '06', category: 'Open source', year: 'DEC 2026',
    title: 'Opt in to local Infobase writes', tagline: 'Open Library · Migration safety switch',
    description: 'Routing writes through a local connection while preserving a safe default and thread context.',
    stack: ['Python', 'FastAPI', 'Infobase', 'Memcached'],
    links: [{ label: 'PR #14480 · Opt-in in-process writes', url: 'https://github.com/internetarchive/openlibrary/pull/14480' }],
    slides: [
      { label: '01 · Constraint', eyebrow: 'THE ISSUE I WAS SOLVING', title: 'The write log tied every write to Infobase.', body: 'I worked on the next step of a larger migration: once the Solr updater could read PostgreSQL transactions, web.py and FastAPI could write through a local Infobase connection instead of the remote service.', points: ['The remote service had been retained so it could produce the write log.', 'FastAPI’s local write calls are synchronous, so they must not block its event loop.', 'Login and audit behavior still need request IP and cookies; cache invalidation must remain visible across workers.'], note: 'This feature had a rollout dependency: the transaction-table updater needed to be live before production could enable in-process writes.', noteLabel: 'MIGRATION ORDER' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'I made the new path explicit and reversible.', body: 'I added the `OL_IN_PROCESS_WRITES` environment switch, off by default, and kept the remote route as the fallback.', points: ['When enabled, web workers skip the legacy write-log and http_notify listeners.', 'FastAPI login and anonymization writes run in a worker thread with IP/cookie context scoped and restored.', 'I preserved shared-cache behavior and returned a conflict for concurrent list-seed updates.'], note: 'The alternative was to change every deployment at once. I chose an opt-in switch so the new write path could be proven before rollout.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'WHAT THE MAINTAINER VERIFIED', title: 'We tested with the Infobase service stopped.', body: 'The maintainer followed the issue checklist locally, exercised the write flows, and checked concurrent saves and visible revisions.', points: ['48 concurrent saves of one record returned 200 with no lost revisions.', 'Login, list, store, account, and import write paths worked with the Infobase container down.', 'The maintainer reported no slower saves with the flag enabled.'], note: 'The reported 1.7–2.7× throughput improvement came from the issue’s earlier proof of concept; it is not a benchmark I claim for this PR.', noteLabel: 'MEASUREMENT CONTEXT' },
    ],
  },
  {
    id: 'openshelf', number: '07', category: 'Personal project', year: 'MAY 2026',
    title: 'OpenShelf', tagline: 'A home for your next read',
    description: 'Book search and personal reading lists, with upstream search and user-owned data.',
    stack: ['FastAPI', 'PostgreSQL', 'SQLAlchemy', 'HTTPX'],
    links: [{ label: 'OpenShelf repository', url: `${github}/OpenShelf` }, { label: 'Live API docs', url: 'https://openshelf-pbk0.onrender.com/docs' }],
    slides: [
      { label: '01 · Product', eyebrow: 'WHAT I WANTED TO BUILD', title: 'Search a catalog. Keep a personal list.', body: 'I built OpenShelf around two different kinds of data: book details live in Open Library, while each reader’s saved list belongs to their account.', points: ['I let readers search by title, author, or subject through Open Library’s API.', 'I store a title, author, and cover snapshot alongside the Open Library ID.', 'The list API supports add, view, and remove for the authenticated reader.'], note: 'The catalog is a remote source I do not own; the reading list is relational data I do own.', noteLabel: 'BOUNDARY' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE THIS', title: 'Async for the remote wait; PostgreSQL for the relationship.', body: 'I used FastAPI with HTTPX’s async client for book search, then PostgreSQL for user-owned reading-list rows.', points: ['I chose PostgreSQL over MongoDB because a user has many list items; a foreign key can reject orphaned users.', 'I chose JWT identity from the verified token rather than trusting a user ID in the request body.', 'In the actual code, list routes use synchronous SQLAlchemy `Session`s in normal `def` handlers; the upstream HTTP lookup is the async path.'], note: 'The relational schema gives me ownership constraints. I gave up MongoDB’s flexible documents because that flexibility did not help this user-to-list relationship.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'HOW THE API IS SHAPED', title: 'I kept catalog reads apart from user writes.', body: 'I split the endpoints by resource and use Pydantic response models to keep returned book/list fields explicit.', points: ['GET `/books/search?q=` and GET `/books/{ol_id}` read from Open Library.', 'POST `/list/add`, GET `/list`, and DELETE `/list/{ol_id}` operate on the current user’s list.', 'I reject invalid book IDs and return a clear 404 when a book or list item is missing.'], note: 'The live repository and API docs are linked from this case file so the implementation can be checked directly.', noteLabel: 'RESULT' },
    ],
  },
  {
    id: 'finance-api', number: '08', category: 'Personal project', year: 'APR 2026',
    title: 'Finance Dashboard API', tagline: 'Analytics close to the data',
    description: 'A role-based API for financial records, summaries, category breakdowns, and monthly trends.',
    stack: ['Java 21', 'Spring Boot', 'MongoDB', 'Spring Security'],
    links: [{ label: 'Finance API repository', url: `${github}/finance-dashboard-api` }, { label: 'Live API', url: 'https://finance-dashboard-api-4cjc.onrender.com' }],
    slides: [
      { label: '01 · Product', eyebrow: 'WHAT I NEEDED TO ANSWER', title: 'Sum records into useful dashboard views.', body: 'I wanted the same finance records to power a summary, category breakdown, and monthly trend API, while restricting each response by user role.', points: ['The summary groups active records by income/expense type.', 'The breakdown groups by category and type.', 'The trends aggregate the last six months by year, month, and type.'], note: 'Those read paths are aggregation-heavy; the design question was where to group and sum the records.', noteLabel: 'CONTEXT' },
      { label: '02 · Decision', eyebrow: 'WHY I CHOSE MONGODB', title: 'I put the grouping next to the records.', body: 'I chose MongoDB for its flexible document model and aggregation framework. In `DashboardService`, I build the match/group/sort pipelines with `MongoTemplate` instead of loading each record and summing it in Java.', points: ['For summaries, I match active records and group by type to sum amount and count.', 'For breakdowns, I group by category and type, then sort by total.', 'For trends, I project year/month and group by month and transaction type.'], note: 'PostgreSQL would give me relational constraints and joins. I chose MongoDB because the project’s main read patterns are document-level aggregates; that means I have to keep validation and relationships deliberate in code.', noteLabel: 'TRADEOFF' },
      { label: '03 · Evidence', eyebrow: 'API DESIGN & LIMITS', title: 'I kept access rules close to each route.', body: 'I used stateless JWT auth and role checks, and derive `createdBy` from the authenticated identity instead of a body field.', points: ['VIEWER gets the summary; ANALYST and ADMIN can see detailed analytics; ADMIN manages records/users.', 'All three aggregates exclude soft-deleted records.', 'Date filters add a day to the requested upper bound so the end date is included.'], note: 'The displayed dollar amounts are examples from the README response, not real financial results. The repository also documents free-tier hosting and a UTC month-boundary caveat for trends.', noteLabel: 'SCOPE & LIMITS' },
    ],
  },
]

type Tab = 'home' | 'open-source' | 'projects' | 'about'
const tabs: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' }, { id: 'open-source', label: 'Open source' },
  { id: 'projects', label: 'Projects' }, { id: 'about', label: 'About' },
]

function CaseFile({ project, onBack }: { project: Project; onBack: () => void }) {
  const [step, setStep] = useState(0)
  const slide = project.slides[step]
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBack()
      if (event.key === 'ArrowRight') setStep((n) => Math.min(project.slides.length - 1, n + 1))
      if (event.key === 'ArrowLeft') setStep((n) => Math.max(0, n - 1))
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [onBack, project.slides.length])
  return <section className="case-file">
    <button className="back-button" onClick={onBack}><ArrowLeft size={16}/> Back to {project.category === 'Open source' ? 'open source' : 'projects'}</button>
    <div className="case-file-head"><span>CASE FILE / {project.number} / {project.category.toUpperCase()}</span><span>{project.year}</span></div>
    <h1>{project.title}</h1><p className="case-deck">{project.description}</p>
    <div className="case-layout"><nav className="case-index" aria-label="Case study sections">{project.slides.map((item, i) => <button key={item.label} aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}><b>0{i + 1}</b>{item.label.split('· ')[1]}</button>)}<div className="stack-list"><small>CODE / TOOLS</small>{project.stack.map(x => <span key={x}>{x}</span>)}</div></nav>
      <article className="case-narrative" aria-live="polite"><div className="case-eyebrow">{slide.eyebrow} <span>0{step + 1} / 0{project.slides.length}</span></div><h2>{slide.title}</h2><p>{slide.body}</p><ul>{slide.points.map(x => <li key={x}><Check size={16}/><span>{x}</span></li>)}</ul><aside><b>{slide.noteLabel}</b><p>{slide.note}</p></aside><div className="case-controls"><button onClick={() => setStep(n => Math.max(0, n - 1))} disabled={step === 0} aria-label="Previous section"><ArrowLeft/></button><div>{project.slides.map((x, i) => <button key={x.label} className={i === step ? 'current' : ''} onClick={() => setStep(i)} aria-label={`Section ${i + 1}`}/>)}</div><button onClick={() => setStep(n => Math.min(project.slides.length - 1, n + 1))} disabled={step === project.slides.length - 1} aria-label="Next section"><ArrowRight/></button></div>
      <div className="case-links">{project.links.map(link => <a href={link.url} target="_blank" rel="noreferrer" key={link.url}>{link.label}<ArrowUpRight size={14}/></a>)}</div></article>
    </div></section>
}

function ProjectRow({ project, onOpen }: { project: Project; onOpen: (project: Project) => void }) {
  return <button className="project-row" onClick={() => onOpen(project)}><span className="row-number">{project.number}</span><span className="row-main"><b>{project.title}</b><small>{project.tagline}</small></span><span className="row-stack">{project.stack.slice(0, 3).map(t => <i key={t}>{t}</i>)}</span><span className="row-arrow"><ArrowUpRight size={18}/></span></button>
}

export default function Portfolio() {
  const [tab, setTab] = useState<Tab>('home')
  const [selected, setSelected] = useState<Project | null>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.slice(1)
      if (hash.startsWith('case/')) {
        const found = projects.find(p => p.id === hash.slice(5))
        if (found) { setSelected(found); setTab(found.category === 'Open source' ? 'open-source' : 'projects') }
      } else if (tabs.some(t => t.id === hash)) { setSelected(null); setTab(hash as Tab) }
      else if (!hash) { setSelected(null); setTab('home') }
    }
    syncHash(); window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])
  const navigate = (next: Tab) => { setSelected(null); setTab(next); window.location.hash = next }
  const open = (project: Project) => { setSelected(project); window.location.hash = `case/${project.id}`; window.scrollTo(0, 0) }
  const back = () => { const next = selected?.category === 'Open source' ? 'open-source' : 'projects'; setSelected(null); setTab(next); window.location.hash = next }
  const list = projects.filter(p => tab === 'open-source' ? p.category === 'Open source' : p.category === 'Personal project')
  return <div className="app-shell"><header className="topbar"><a className="brand" href="#home" onClick={() => navigate('home')}>S<span>.</span>S</a><nav className="tab-nav" aria-label="Portfolio pages">{tabs.map(item => <button key={item.id} onClick={() => navigate(item.id)} className={tab === item.id && !selected ? 'active' : ''} aria-current={tab === item.id && !selected ? 'page' : undefined}>{item.label}<i/></button>)}</nav><a className="availability" href="mailto:sanket17052006@gmail.com"><span/> OPEN TO GOOD WORK</a></header>
    <main key={selected ? `case-${selected.id}` : tab}><AnimatePresence mode="wait"><motion.div key={selected ? `case-${selected.id}` : tab} initial={reduced ? false : {opacity: 0, y: 8}} animate={{opacity: 1,y: 0}} exit={{opacity: 0,y: -5}} transition={{duration: .18}}>
      {selected ? <CaseFile project={selected} onBack={back}/> : tab === 'home' ? <section className="home-view"><div className="home-label">BACKEND ENGINEERING / OPEN SOURCE / 2026</div><div className="hero-grid"><div><h1>Make the<br/><span>system</span><br/>make sense<span className="period">.</span></h1><p className="home-intro">I’m Sanket, a third-year computer science student and Open Library Fellow. I work on backend systems, APIs, and the details that keep them dependable.</p><button className="action-button" onClick={() => navigate('open-source')}>Browse the work <ArrowRight size={16}/></button></div><a className="hero-stamp" href="https://openlibrary.org/about/team?contributor=sanket-srivastava" aria-label="Open my Open Library Fellow profile"><span>NOW</span><b>OPEN<br/>LIBRARY</b><small>FELLOW<br/>INTERNET ARCHIVE</small><i>2026—</i></a></div><div className="home-bottom"><span>01 / SELECTED OPEN SOURCE</span><div>{projects.slice(0, 3).map(p => <ProjectRow key={p.id} project={p} onOpen={open}/>)}</div></div></section> : tab === 'open-source' || tab === 'projects' ? <section className="list-view"><div className="page-kicker">{tab === 'open-source' ? '02 / CONTRIBUTIONS' : '03 / BUILT INDEPENDENTLY'}<span>{list.length} CASE FILES</span></div><h1>{tab === 'open-source' ? 'Open source, in context.' : 'Projects, under the hood.'}</h1><p className="page-lede">{tab === 'open-source' ? 'Problems I encountered in real code, the decisions I made, and how review shaped the final result.' : 'Two personal builds, explained through their actual data models, API boundaries, and tradeoffs.'}</p><div className="project-list">{list.map(p => <ProjectRow key={p.id} project={p} onOpen={open}/>)}</div>{tab === 'open-source' && <div className="external-row"><a href={openLibraryPulls} target="_blank" rel="noreferrer">Open Library pull requests <ArrowUpRight size={15}/></a><a href={zulipPulls} target="_blank" rel="noreferrer">Zulip pull requests <ArrowUpRight size={15}/></a></div>}</section> : <section className="about-view"><div className="page-kicker">05 / ABOUT ME <span>LEARNING BY BUILDING</span></div><h1>Curious about<br/>what happens <em>underneath.</em></h1><div className="about-columns"><p>I’m a third-year B.Tech Computer Science student at Jharkhand University of Technology. I like understanding how data moves through a system, where failures surface, and how the next change can be safer.</p><dl><div><dt>EDUCATION</dt><dd>B.Tech, Computer Science<br/>Jharkhand University of Technology · 2024—2028</dd></div><div><dt>FOCUS</dt><dd>Python · Java · FastAPI · Spring Boot<br/>PostgreSQL · MongoDB · APIs</dd></div><div><dt>ALSO</dt><dd>250+ LeetCode problems<br/>Algo Arena · College runner-up</dd></div></dl></div><div className="social-row"><a href={github} target="_blank" rel="noreferrer"><Github/> GitHub <ArrowUpRight/></a><a href="https://www.linkedin.com/in/sanket-srivastava-4ba530328/" target="_blank" rel="noreferrer"><Linkedin/> LinkedIn <ArrowUpRight/></a><a href="mailto:sanket17052006@gmail.com"><Mail/> Email <ArrowUpRight/></a></div></section>}
    </motion.div></AnimatePresence></main><footer className="footer"><span>© SANKET SRIVASTAVA · 2026</span><button onClick={() => navigate('home')}>BACK TO TOP ↑</button></footer></div>
}
