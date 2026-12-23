 <div align="center">

# NovaSearch 🔎

### A search engine built from the ground up.

Discover how search engines work behind the scenes — from crawling and content extraction to inverted indexing, relevance ranking, and caching.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9%2B-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5-black?logo=fastify)](https://fastify.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)

[Overview](#-overview) · [Features](#-what-it-does) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [API](#-api) · [Benchmarks](BENCHMARKS.md)

</div>

---

## 🔎 Overview

NovaSearch is a custom web search engine designed to explore and implement the core systems that power information retrieval.

A conventional search engine hides a substantial amount of engineering behind a single search box. It must discover pages, fetch and parse HTML, extract meaningful content, transform text into searchable terms, build an index, retrieve candidate documents, rank them by relevance, and return useful results quickly.

NovaSearch brings those responsibilities into one application. Rather than delegating search to an external search provider, it implements its own crawling, indexing, retrieval, and ranking pipeline using **TypeScript, Node.js, PostgreSQL, and Redis**.

The project is also an exploration of practical backend engineering: asynchronous job processing, concurrent execution, relational data modelling, query optimization, caching, containerization, and performance measurement.

### At a glance

| Area            | Implementation                                     |
| --------------- | -------------------------------------------------- |
| Crawling        | Seed-based, breadth-first URL discovery            |
| Processing      | HTML extraction, normalization, tokenization       |
| Indexing        | PostgreSQL-backed inverted index                   |
| Retrieval       | Database-backed document retrieval                 |
| Ranking         | Frequency, TF-IDF, and BM25                        |
| Caching         | Redis cache-aside with a 5-minute TTL              |
| Background work | Dedicated worker with configurable URL concurrency |
| Application     | React frontend, Fastify API, PostgreSQL, Redis     |
| Runtime         | Docker Compose with Nginx reverse proxy            |

## ✨ What it does

NovaSearch has two primary workflows: **building a searchable corpus** and **searching that corpus**.

1. **Crawl and index:** Start with seed URLs. The crawler discovers pages, extracts their content, processes the text, stores documents, and builds the inverted index.
2. **Search and rank:** Submit a query. The search pipeline finds matching documents, calculates relevance scores, orders the results, creates snippets, and returns a paginated response.

The frontend provides a search interface where users can submit queries, select a ranking algorithm, and explore results.

## 🚀 What it does today

### 🕷️ Web crawling

- Starts crawling from user-provided seed URLs.
- Discovers additional links using breadth-first traversal.
- Normalizes URLs and prevents duplicate URL records.
- Respects configured crawl-depth and page limits.
- Fetches HTML and tracks URL processing status.
- Runs URL processing concurrently through a dedicated worker.
- Uses PostgreSQL row locking to safely claim pending work.

### 📄 Content extraction

- Parses fetched HTML with Cheerio.
- Extracts page titles, descriptions, and main textual content.
- Filters unnecessary page elements before indexing.
- Captures document metadata such as language and word count.
- Rejects pages that do not contain usable content.

### 🔤 Text processing

The same normalization and token-processing approach is used when preparing documents and search queries.

- Unicode and case normalization.
- Tokenization.
- Stop-word removal.
- Filtering of standalone numeric tokens.
- Filtering of invalid and oversized tokens.

### 📚 Inverted indexing

Searching every stored page for every query would be unnecessarily expensive. NovaSearch uses an **inverted index** to map terms to the documents that contain them.

For example:

```text
Term: javascript

Document A  →  4 occurrences
Document B  →  2 occurrences
Document C  →  7 occurrences
```

The index represents:

- Unique terms in the corpus.
- Document frequency (DF) for each term.
- Term frequency (TF) within each document.
- Relationships between documents and indexed terms.

Index updates use database transactions and deterministic term processing. Concurrent indexing operations include deadlock handling and retry logic.

### 🎯 Search and ranking

NovaSearch supports three ranking algorithms:

| Algorithm     | How it ranks documents                                                              |
| ------------- | ----------------------------------------------------------------------------------- |
| **Frequency** | Uses matched query terms and their occurrences as a baseline relevance signal.      |
| **TF-IDF**    | Weighs terms by their frequency in a document and rarity across the corpus.         |
| **BM25**      | Uses term frequency, inverse document frequency, and document-length normalization. |

**BM25 is the default ranking algorithm.** The alternatives make it possible to compare different retrieval approaches against the same corpus and queries.

### ⚡ Redis caching

Search responses use a cache-aside strategy:

1. Check Redis for a cached response.
2. Return the cached response when available.
3. On a cache miss, execute the PostgreSQL-backed search pipeline.
4. Store the successful response in Redis for 300 seconds.

Cache keys include the ranking algorithm, page, result limit, and normalized query. This keeps results from different ranking algorithms separate.

### ⚙️ Background processing

Crawling is deliberately separated from the HTTP request lifecycle.

- The API creates crawl jobs in PostgreSQL.
- A dedicated worker polls for pending jobs.
- Jobs are claimed atomically.
- The crawler processes URLs concurrently.
- Extracted documents are inserted through a batcher.
- The worker updates crawl and URL statuses as processing progresses.

This keeps long-running crawling work out of normal search requests.

### 🖥️ Search interface

The React application includes:

- A dedicated search landing page.
- Search results with snippets and document links.
- Pagination.
- Ranking algorithm selection.
- Search query persistence through URL parameters.

### 🐳 Containerized application

Docker Compose runs the application as separate services:

- React frontend served by Nginx.
- Fastify API.
- Background worker.
- PostgreSQL.
- Redis.

Nginx serves the built frontend and reverse-proxies `/api/` requests to the API container. React Router routes are supported through the Nginx SPA fallback.

---

## 🏗️ Architecture

NovaSearch is organized around separate responsibilities rather than one process doing everything.

| Component      | Responsibility                                                         |
| -------------- | ---------------------------------------------------------------------- |
| **Frontend**   | Search interface, algorithm selection, results, and pagination         |
| **Nginx**      | Serves the production frontend and forwards API requests               |
| **API**        | Handles search requests, crawl-job creation, validation, and responses |
| **Worker**     | Claims crawl jobs and performs crawling, extraction, and indexing      |
| **PostgreSQL** | Stores crawl state, documents, terms, and inverted-index relationships |
| **Redis**      | Caches search responses                                                |

### High-level system architecture

```mermaid
flowchart TB
    Browser["Browser"]
    Nginx["Nginx<br/>Frontend + Reverse Proxy"]
    API["Fastify API"]
    Worker["Background Worker"]
    PG[("PostgreSQL")]
    Redis[("Redis")]
    Web["React Application"]

    Browser --> Nginx
    Nginx --> Web
    Nginx -->|"/api/*"| API

    API --> PG
    API <--> Redis
    Worker --> PG
    Worker --> Internet["External Web Pages"]

    Internet --> Worker
```

### 1. Crawling and indexing workflow

Crawling is asynchronous. The API records a crawl job; the worker performs the time-consuming work independently.

```mermaid
flowchart TD
    A["Client submits seed URLs"] --> B["Fastify API"]
    B --> C["Create crawl job"]
    C --> D[("PostgreSQL")]

    E["Background worker"] --> F["Poll and claim pending job"]
    F --> D
    F --> G{"Job available?"}
    G -->|No| E
    G -->|Yes| H["Initialize URL queue"]

    H --> I["Claim pending URL"]
    I --> J["Fetch HTML"]
    J --> K["Extract content and links"]
    K --> L{"Usable content?"}
    L -->|No| M["Mark URL failed"]
    L -->|Yes| N["Normalize and tokenize text"]
    N --> O["Batch document insertion"]
    O --> P["Update inverted index"]
    P --> Q["Mark URL crawled"]
    M --> R{"More URLs to process?"}
    Q --> R
    R -->|Yes| I
    R -->|No| S["Update crawl job status"]
```

**What happens in this pipeline:**

1. A client submits a crawl request with seed URLs and crawl configuration.
2. The API stores the crawl job in PostgreSQL.
3. The worker polls PostgreSQL and claims a pending job.
4. Seed URLs are normalized, deduplicated, and added to the URL queue.
5. The crawler claims pending URLs and fetches their HTML.
6. Content is extracted; discovered links are added when the configured depth allows it.
7. Usable documents are stored and indexed.
8. URL and crawl-job statuses are updated.

PostgreSQL's `FOR UPDATE SKIP LOCKED` mechanism helps concurrent workers claim different records without waiting on rows already locked by another worker.

### 2. Search workflow

The search path is optimized for repeated queries while retaining PostgreSQL as the source of indexed data.

```mermaid
flowchart TD
    A["Browser search request"] --> B["Nginx"]
    B --> C["Fastify Search API"]
    C --> D["Validate and normalize query"]
    D --> E["Build cache key"]
    E --> F[("Redis")]

    F --> G{"Cache hit?"}
    G -->|Yes| H["Return cached response"]
    G -->|No| I["Select ranking pipeline"]

    I --> J["Retrieve matching terms"]
    J --> K["Find matching documents"]
    K --> L["Calculate relevance scores"]
    L --> M["Sort and paginate"]
    M --> N["Generate snippets"]
    N --> O["Build response"]
    O --> P["Cache for 300 seconds"]
    P --> Q["Return search results"]
```

The cache key distinguishes the algorithm, page, limit, and normalized query. A request using BM25 therefore cannot accidentally reuse a response generated using TF-IDF or frequency ranking.

### 3. Deployment topology

The production frontend image contains the static Vite build and Nginx. The API and worker use the backend image but start different entry points.

```mermaid
flowchart TB
    subgraph Compose["Docker Compose network"]
        Browser["User's browser"] -->|"localhost:80"| Web["web<br/>Nginx"]
        Web -->|"Static files"| React["React build"]
        Web -->|"/api/* → api:3000"| API["api<br/>Fastify"]
        API --> PG[("postgres")]
        API --> Redis[("redis")]
        Worker["worker"] --> PG
        Worker -->|"Fetch pages"| Sites["External websites"]
    end

    Volume[("postgres_data volume")] --- PG
```

---

## 🧠 Search ranking algorithms

The three ranking implementations provide a practical way to compare how different relevance models behave over the same indexed documents.

### Frequency-based ranking

A baseline ranking approach. It considers how many query terms match a document and the occurrences of those terms. It is straightforward, but it does not model term importance across the entire corpus as fully as TF-IDF or BM25.

### TF-IDF

**Term Frequency–Inverse Document Frequency** estimates how informative a term is for a particular document.

- **Term Frequency (TF):** How frequently a term appears in a document.
- **Inverse Document Frequency (IDF):** How rare or informative the term is across the corpus.

A term that appears frequently in one document but rarely across the collection can contribute more strongly to that document's score.

### BM25

**Best Matching 25** is a probabilistic ranking function widely used in information retrieval.

It considers:

- Term frequency within a document.
- Inverse document frequency across the corpus.
- Document length.
- Average document length.

Its main tuning parameters are:

- `k1` — controls how quickly the contribution from term frequency saturates.
- `b` — controls the strength of document-length normalization.

BM25 is the default algorithm exposed by the search API.

---

## 🗄️ Data model

PostgreSQL is the persistent storage layer for crawling, document storage, and the inverted index.

| Table            | Purpose                                                |
| ---------------- | ------------------------------------------------------ |
| `crawl_jobs`     | Stores crawl jobs and their statuses.                  |
| `seed_urls`      | Stores the original URLs submitted for a crawl.        |
| `urls`           | Stores discovered URLs and their processing statuses.  |
| `documents`      | Stores extracted page content and metadata.            |
| `terms`          | Stores unique indexed terms and document frequency.    |
| `document_terms` | Connects documents to terms and stores term frequency. |

Database changes are maintained as versioned SQL migrations in `packages/database/migrations`.

Indexes support common operations such as retrieving pending URLs and looking up document-term relationships. Document lengths are persisted so BM25 does not need to repeatedly derive them during search.

---

## 📊 Dataset

The initial corpus focuses on technical documentation across JavaScript, TypeScript, backend frameworks, databases, and developer tooling.

### Crawl configuration

| Setting                  |    Value |
| ------------------------ | -------: |
| Maximum pages configured |    1,000 |
| Maximum crawl depth      |        4 |
| Crawler concurrency      |        5 |
| Worker polling interval  | 5,000 ms |

### Dataset statistics

| Metric                    |  Count |
| ------------------------- | -----: |
| Discovered URL records    | 15,577 |
| Successfully crawled URLs |    867 |
| Indexed documents         |    867 |
| Unique indexed terms      | 55,965 |

**Important distinction:** 15,577 is the number of URL records discovered and collected, not the number of pages successfully crawled. Of those records, 867 reached the `CRAWLED` state and correspond to 867 indexed documents. The remaining 14,710 records were not successfully indexed; the exact split between fetch failures and pages with unusable content has not been measured.

The configured `max_pages` value is a crawl limit, not the number of pages ultimately indexed.

---

## ⚡ Performance and engineering work

NovaSearch has been optimized across crawling, indexing, and retrieval.

### Implemented optimizations

- Batch insertion of discovered URLs.
- Batch insertion of extracted documents using PostgreSQL `UNNEST`.
- A document batcher configured for 5 documents or a 100 ms flush interval.
- PostgreSQL indexes for frequently used access patterns.
- Concurrent URL processing.
- Atomic job claiming using PostgreSQL row locking.
- Deterministic term processing during index updates.
- Deadlock handling with retry logic during concurrent indexing.
- Ranking, sorting, and pagination in PostgreSQL.
- Persisted document lengths for BM25.
- Redis caching for repeated search requests.

### Benchmark snapshot

The benchmark report contains the methodology, environment, dataset, relevance observations, and detailed performance measurements.

In repeated 50-connection tests against the same search query:

| Metric              | Redis enabled (median) | Redis disabled (median) |
| ------------------- | ---------------------: | ----------------------: |
| Requests per second |               2,304.54 |                   50.17 |
| Average latency     |               21.21 ms |               984.95 ms |
| p50 latency         |                  20 ms |                  921 ms |
| p99 latency         |                  33 ms |                4,122 ms |

Under this repeated-query workload, the Redis-enabled median throughput was approximately **45.9× higher**. This is a cache-heavy benchmark, not a measurement of arbitrary unique queries or production-scale traffic.

Search relevance was also compared qualitatively across BM25, TF-IDF, and frequency ranking. Formal metrics such as Precision@10, MRR, and nDCG@10 have not yet been calculated.

➡️ **See [BENCHMARKS.md](BENCHMARKS.md) for the full report, test environment, query set, and limitations.**

---

## 🛠️ Technology stack

| Technology                                            | Role                                      |
| ----------------------------------------------------- | ----------------------------------------- |
| [TypeScript](https://www.typescriptlang.org/)         | Application language                      |
| [Node.js](https://nodejs.org/)                        | JavaScript runtime                        |
| [Fastify](https://fastify.dev/)                       | HTTP API framework                        |
| [React](https://react.dev/)                           | Frontend user interface                   |
| [Vite](https://vite.dev/)                             | Frontend development and production build |
| [Tailwind CSS](https://tailwindcss.com/)              | Frontend styling                          |
| [PostgreSQL](https://www.postgresql.org/)             | Persistent storage and inverted index     |
| [Redis](https://redis.io/)                            | Search-response caching                   |
| [Cheerio](https://cheerio.js.org/)                    | HTML parsing and content extraction       |
| [Nginx](https://nginx.org/)                           | Static frontend server and reverse proxy  |
| [Docker](https://www.docker.com/)                     | Containerization                          |
| [Docker Compose](https://docs.docker.com/compose/)    | Multi-service orchestration               |
| [ESLint](https://eslint.org/)                         | Code linting                              |
| [Prettier](https://prettier.io/)                      | Code formatting                           |
| [GitHub Actions](https://github.com/features/actions) | Continuous integration                    |

---

## 📁 Project structure

```text
NovaSearch/
├── apps/
│   ├── api/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── worker/
│   │   ├── utils/
│   │   │   └── document-batcher.ts
│   │   ├── crawl.processor.ts
│   │   └── worker.ts
│   │
│   └── web/
│       ├── src/
│       │   ├── components/
│       │   ├── config/
│       │   ├── hooks/
│       │   ├── pages/
│       │   ├── services/
│       │   ├── types/
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── nginx.conf
│       └── package.json
│
├── configs/
│   ├── db.config.ts
│   ├── env.config.ts
│   └── redis.config.ts
│
├── packages/
│   ├── database/
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── schema/
│   │
│   └── search-engine-core/
│       ├── crawler/
│       ├── indexer/
│       ├── normalizer/
│       ├── search/
│       └── tokenizer/
│
├── shared/
│   ├── errors/
│   └── utils/
│
├── benchmarks/
├── .github/
│   └── workflows/
│       └── ci.yml
├── BENCHMARKS.md
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

---

## 🚀 Getting started

The recommended way to run the complete application is with Docker Compose. This starts the frontend, API, worker, PostgreSQL, and Redis together.

### Prerequisites

**Docker setup**

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) or Docker Engine.
- Docker Compose.

**Local development without Docker**

- [Node.js 22 or later](https://nodejs.org/).
- npm.
- PostgreSQL 17.
- Redis 7.

### 1. Clone the repository

```bash
git clone https://github.com/guptakrish490/NovaSearch.git
cd NovaSearch
```

### 2. Configure environment variables

Create a local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Update the values in `.env`. For Docker Compose, the Redis URL must use the Compose service name:

```env
# API
PORT=3000
CLIENT_URL=http://localhost:5173

# Redis - Docker Compose service hostname
REDIS_URL=redis://redis:6379

# PostgreSQL
POSTGRES_USER=novasearch
POSTGRES_PASSWORD=replace_with_a_local_password
POSTGRES_DB=novasearch

# Used for local development outside Docker
DATABASE_URL=postgresql://novasearch:replace_with_a_local_password@localhost:5432/novasearch

# Crawler
CRAWLER_CONCURRENCY=5
WORKER_POLL_INTERVAL=5000
```

**Environment notes:**

- Inside Compose, containers reach Redis through `redis:6379`, not `localhost:6379`.
- The Compose file constructs the API's PostgreSQL connection string using the PostgreSQL service name.
- For local development outside Docker, use `localhost` in `REDIS_URL` and `DATABASE_URL`.
- Keep real credentials out of version control. Do not use example passwords in a public deployment.

### 3. Start the application

Build the images and start all services:

```bash
docker compose up --build -d
```

Check service status:

```bash
docker compose ps
```

Follow logs:

```bash
docker compose logs -f
```

Or inspect one service:

```bash
docker compose logs -f api
docker compose logs -f worker
docker compose logs -f web
docker compose logs -f postgres
docker compose logs -f redis
```

### 4. Open NovaSearch

| Service          | Local URL                                                    |
| ---------------- | ------------------------------------------------------------ |
| Frontend         | [http://localhost](http://localhost)                         |
| API health check | [http://localhost:3000/health](http://localhost:3000/health) |
| Search API       | `http://localhost:3000/api/v1/search`                        |

The frontend sends production API requests to the same origin. Nginx forwards requests under `/api/` to the Fastify API container.

### 5. Stop the application

Stop containers while preserving database data:

```bash
docker compose down
```

Stop containers and delete the PostgreSQL volume:

```bash
docker compose down -v
```

> **Warning:** `docker compose down -v` deletes the Compose-managed PostgreSQL data volume. This removes the stored crawl jobs, URLs, documents, and index data. Use it only when you intentionally want to reset the database.

### Database migration behavior

The Compose configuration mounts `packages/database/migrations` into PostgreSQL's `/docker-entrypoint-initdb.d` directory.

PostgreSQL runs these initialization scripts when it creates a **new, empty data directory**. It does not rerun them on every container restart when the `postgres_data` volume already exists.

If you change migrations after the database volume has already been initialized, apply the new migration deliberately using your database migration workflow. Do not assume that restarting Compose applies it.

---

## 💻 Local development

To run the application without Docker, start PostgreSQL and Redis separately and configure `.env` to use `localhost` for both services.

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure local services

Set the local connection values in `.env`:

```env
DATABASE_URL=postgresql://novasearch:your_password@localhost:5432/novasearch
REDIS_URL=redis://localhost:6379
```

Ensure the PostgreSQL database and Redis server are running.

### 3. Apply database migrations

Apply the SQL files in `packages/database/migrations` to your development database in version order.

### 4. Start the API

```bash
npm run dev
```

### 5. Start the worker

Open another terminal:

```bash
npm run dev:worker
```

### 6. Start the frontend

Open another terminal:

```bash
npm run dev:web
```

The Vite development server runs the frontend locally. In development, the frontend calls the API at `http://localhost:3000`.

### Useful development commands

| Command                | Purpose                        |
| ---------------------- | ------------------------------ |
| `npm run build`        | Compile the TypeScript backend |
| `npm run typecheck`    | Run TypeScript type checking   |
| `npm run build:web`    | Build the frontend             |
| `npm run lint`         | Run ESLint                     |
| `npm run format:check` | Check Prettier formatting      |
| `npm run dev`          | Start the API in watch mode    |
| `npm run dev:worker`   | Start the worker in watch mode |
| `npm run dev:web`      | Start the Vite frontend        |

---

## 🔌 API

The API is built with Fastify and exposes versioned routes under `/api/v1`.

### Health check

| Method | Endpoint  | Purpose                                              |
| ------ | --------- | ---------------------------------------------------- |
| `GET`  | `/health` | Checks API availability and PostgreSQL connectivity. |

### Search

| Method | Endpoint         | Purpose                                                           |
| ------ | ---------------- | ----------------------------------------------------------------- |
| `GET`  | `/api/v1/search` | Searches indexed documents and returns ranked, paginated results. |

**Query parameters**

| Parameter   | Type    | Required | Description                                           |
| ----------- | ------- | -------: | ----------------------------------------------------- |
| `query`     | string  |      Yes | Search terms. Must contain 1–500 characters.          |
| `algorithm` | string  |       No | `bm25`, `tfidf`, or `frequency`. Defaults to `bm25`.  |
| `page`      | integer |       No | Page number. Defaults to `1`.                         |
| `limit`     | integer |       No | Results per page, from `1` to `50`. Defaults to `10`. |

**Example request**

```http
GET /api/v1/search?query=Node.js%20event%20loop&algorithm=bm25&page=1&limit=10
```

Try the alternative ranking algorithms:

```http
GET /api/v1/search?query=TypeScript%20generics&algorithm=tfidf&page=1&limit=10
GET /api/v1/search?query=Redis%20caching&algorithm=frequency&page=1&limit=10
```

### Crawling

| Method | Endpoint        | Purpose                            |
| ------ | --------------- | ---------------------------------- |
| `POST` | `/api/v1/crawl` | Creates a crawl job for seed URLs. |

The crawl request is processed asynchronously by the worker; the HTTP request does not perform the full crawl itself.

---

## 🔄 Continuous integration

GitHub Actions runs the CI workflow for pushes and pull requests targeting `main`.

The current workflow checks:

1. Dependency installation.
2. ESLint.
3. Prettier formatting.
4. TypeScript type checking.
5. Backend TypeScript build.
6. SQL migration execution against a PostgreSQL service.

These checks catch common code-quality, type, build, and migration errors before changes are merged.

---

## 🗺️ Roadmap

NovaSearch is being developed incrementally. The following are areas for continued work, not claims that the functionality is already implemented.

- [ ] Expand automated API and integration test coverage.
- [ ] Add systematic crawler and worker failure-recovery tests.
- [ ] Add a crawler management dashboard and richer job visibility.
- [ ] Evaluate search relevance with judged datasets and formal metrics such as Precision@10, MRR, and nDCG@10.
- [ ] Benchmark uncached searches across multiple query types and concurrency levels.
- [ ] Profile PostgreSQL queries and connection-pool behavior under load.
- [ ] Improve cache invalidation when indexed content changes.
- [ ] Improve crawl recovery and handling of interrupted jobs.
- [ ] Deploy the complete application to a production environment.

---

## 🎯 Why this project?

The purpose of NovaSearch is not simply to build an interface that returns a list of links. It is to understand and implement the engineering behind a search system.

The project explores questions such as:

- How can a crawler discover and process pages without repeatedly visiting the same URL?
- How does an inverted index make document retrieval efficient?
- How do TF-IDF and BM25 estimate document relevance?
- How can PostgreSQL support indexing and retrieval workloads?
- How should long-running work be moved out of HTTP request handlers?
- What problems arise when multiple workers update shared database records?
- When does caching meaningfully improve application performance?
- How can a multi-service application be packaged and run consistently?

The implementation is intentionally built around these underlying systems so their trade-offs can be measured, inspected, and improved.

---

## 🤝 Contributing

Suggestions, bug reports, and contributions are welcome.

1. Open an issue to describe a bug or proposed improvement.
2. Discuss significant architectural changes before starting implementation.
3. Keep changes focused and include relevant validation.
4. Open a pull request with a clear explanation of the change.

---

## 📄 License

This project is distributed under the MIT License. See [`LICENSE`](LICENSE) for the license text.

---

<div align="center">

**NovaSearch** — exploring the systems behind search.

Built with TypeScript, PostgreSQL, Redis, and a lot of curiosity.

</div>
