# NovaSearch 🔎

### Building a search engine from the ground up.

NovaSearch is a web search engine built to explore how search engines work behind the scenes — from discovering web pages and extracting their content to indexing documents and ranking search results.

Instead of relying on an existing search service, NovaSearch implements its own crawling, indexing, and retrieval pipeline using TypeScript, Node.js, PostgreSQL, and Redis.

The project focuses on practical backend engineering concepts such as background job processing, database optimization, concurrent execution, information retrieval, caching, and containerization.

---

## 📌 What does NovaSearch do?

At a high level, NovaSearch has two main responsibilities:

1. **Crawl and index the web:** Discover web pages, extract their content, process the text, and store it in a searchable format.
2. **Search indexed content:** Accept a search query, retrieve relevant documents, rank them, and return paginated results.

Here's how the two workflows fit together:

```mermaid
flowchart TD
    A[Web Pages] --> B[Web Crawler]
    B --> C[Content Extraction]
    C --> D[Text Processing]
    D --> E[Document Storage]
    D --> F[Inverted Index]
    E --> G[(PostgreSQL)]
    F --> G

    H[User Search Query] --> I[Search API]
    I --> J[Redis Cache]
    J -->|Cache Miss| K[Search Pipeline]
    K --> G
    K --> L[Ranking]
    L --> M[Search Results]
    M --> J
    J -->|Cache Hit| N[API Response]
    J -->|Cache Miss Result| N
```

---

## ✨ Features

### 🕷️ Web Crawling

NovaSearch discovers and crawls web pages starting from user-provided seed URLs.

- Breadth-first crawling.
- URL normalization and duplicate prevention.
- Configurable crawl depth and page limits.
- HTML fetching and link discovery.
- Crawl job and URL status tracking.
- Concurrent URL processing.
- Background execution through a dedicated worker.
- Atomic URL claiming to support concurrent processing.

### 📄 Content Extraction

Once a page is fetched, NovaSearch extracts useful information from its HTML.

- Page titles and descriptions.
- Main textual content.
- Document language and word count.
- Removal of unnecessary HTML elements.
- Handling of different character encodings.

### 🔤 Text Processing

Extracted content and search queries go through consistent text-processing steps before indexing or retrieval.

- Unicode normalization.
- Lowercase normalization.
- Tokenization.
- Stop-word removal.
- Filtering of standalone numeric tokens.
- Filtering of invalid and oversized tokens.

### 📚 Inverted Index

Searching through every document individually would be inefficient.

NovaSearch uses an **inverted index** — a data structure that maps each term to the documents containing it.

For example:

```text
Term: javascript

Document 1 -> 4 occurrences
Document 2 -> 2 occurrences
Document 3 -> 7 occurrences
```

The index stores:

- Unique terms.
- Document frequency (DF).
- Term frequency (TF) for each document.
- Document-to-term relationships.

Index updates use database transactions and deterministic term processing. Deadlock handling includes retry logic for concurrent indexing operations.

### 🎯 Search and Ranking

Finding documents containing a query is only part of the problem. Those documents also need to be ranked by relevance.

NovaSearch implements three ranking approaches:

| Algorithm       | Description                                                                         |
| --------------- | ----------------------------------------------------------------------------------- |
| Frequency-based | Ranks documents using matched query terms and their occurrences.                    |
| TF-IDF          | Measures the importance of terms within documents and across the corpus.            |
| BM25            | Uses term frequency, inverse document frequency, and document-length normalization. |

**BM25 is currently the default ranking algorithm.** TF-IDF and frequency-based ranking are retained as alternative implementations for comparison and experimentation.

### ⚡ Redis Caching

Repeated search queries shouldn't require the same database work every time.

NovaSearch uses Redis with a cache-aside strategy:

- Check the cache before executing a search.
- Return cached results when available.
- Execute the PostgreSQL-backed search pipeline on a cache miss.
- Store successful results with a five-minute expiration.

Cached results can remain stale until expiration after new documents are indexed.

### ⚙️ Background Job Processing

Crawling is separated from the API so that long-running crawl operations do not block HTTP requests.

- The API creates crawl jobs in PostgreSQL.
- A dedicated worker polls for pending jobs.
- Jobs are claimed atomically.
- Multiple worker instances can process different jobs.
- URL processing supports configurable concurrency.
- Extracted documents are inserted in batches.

### 🐳 Docker Support

Docker Compose runs the application and its dependencies together.

- API server.
- Background worker.
- PostgreSQL.
- Redis.

The API and worker share the same application image but run as separate containers.

---

## 🏗️ Architecture

NovaSearch separates responsibilities into three main parts:

| Component          | Responsibility                                                              |
| ------------------ | --------------------------------------------------------------------------- |
| API                | Handles HTTP requests, crawl-job creation, and search requests.             |
| Worker             | Processes crawl jobs and indexes discovered content.                        |
| Database and Cache | PostgreSQL stores persistent application data; Redis caches search results. |

### 1. Crawling and Indexing Workflow

Crawling is an asynchronous process.

When a crawl request arrives, the API stores a job in PostgreSQL. The worker picks up pending jobs and processes them independently.

```mermaid
flowchart TD
    A[Client] --> B[API Server]
    B --> C[Create Crawl Job]
    C --> D[(PostgreSQL)]

    E[Background Worker] --> F[Poll for Pending Jobs]
    F --> D
    D --> G{Job Available?}

    G -->|No| F
    G -->|Yes| H[Claim Job Atomically]

    H --> I[Fetch Pending URLs]
    I --> J[Fetch Web Page]
    J --> K[Extract Content]
    K --> L[Process Text]
    L --> M[Store Document]
    M --> N[Update Inverted Index]
    N --> O[Discover New URLs]
    O --> P{More URLs?}

    P -->|Yes| I
    P -->|No| Q[Update Job Status]
    Q --> R[Completed / Failed]
```

**How it works:**

1. A client submits a crawl request.
2. The API creates a crawl job and stores it in PostgreSQL.
3. The worker periodically checks for pending jobs.
4. A worker claims an available job using PostgreSQL row locking.
5. The crawler fetches URLs, extracts content, and discovers new links.
6. Extracted documents are stored, and their terms are added to the inverted index.
7. Once processing finishes, the crawl job's status is updated.

PostgreSQL's `FOR UPDATE SKIP LOCKED` mechanism helps multiple workers claim different jobs or URLs without processing the same item simultaneously.

### 2. Search Workflow

The search API uses Redis to avoid repeating expensive database operations for frequently requested queries.

```mermaid
flowchart TD
    A[Client Search Request] --> B[Search API]
    B --> C[Normalize Query]
    C --> D[Generate Cache Key]
    D --> E[(Redis)]

    E --> F{Cached Result?}

    F -->|Yes| G[Return Cached Result]

    F -->|No| H[Search Pipeline]
    H --> I[Retrieve Matching Terms]
    I --> J[Find Matching Documents]
    J --> K[Calculate Ranking Scores]
    K --> L[Sort and Paginate]
    L --> M[Generate Snippets]
    M --> N[Build Search Response]
    N --> E
    E --> O[Return Search Results]
```

**How it works:**

1. The client sends a search query.
2. The API normalizes the query and generates a cache key.
3. Redis is checked for an existing result.
4. If the result exists, it is returned immediately.
5. Otherwise, the search pipeline retrieves matching documents from PostgreSQL.
6. Documents are ranked and paginated.
7. Relevant snippets are generated for the returned documents.
8. The response is cached in Redis and returned to the client.

---

## 🧠 Search Ranking Algorithms

NovaSearch contains three ranking implementations to explore how different algorithms evaluate document relevance.

### Frequency-based Ranking

A baseline approach that prioritizes documents matching more distinct query terms. When the number of matched terms is equal, documents with higher combined term occurrences are preferred.

### TF-IDF

Term Frequency–Inverse Document Frequency measures how important a term is to a document relative to the entire document collection.

It combines:

- **Term Frequency (TF):** How frequently a term appears in a document.
- **Inverse Document Frequency (IDF):** How rare or informative a term is across the corpus.

### BM25

Best Matching 25 is a probabilistic ranking algorithm commonly used in information retrieval.

It considers:

- Term frequency.
- Inverse document frequency.
- Document length.
- Average document length.

It also uses two parameters:

- `k1` controls how quickly term-frequency contributions saturate.
- `b` controls the degree of document-length normalization.

BM25 is the current default algorithm used by the search API.

---

## 🗄️ Database Design

PostgreSQL is the primary persistent storage layer.

Some of the important tables include:

| Table            | Purpose                                               |
| ---------------- | ----------------------------------------------------- |
| `crawl_jobs`     | Stores crawl jobs and their statuses.                 |
| `seed_urls`      | Stores the original URLs provided for a crawl.        |
| `urls`           | Stores discovered URLs and their processing statuses. |
| `documents`      | Stores extracted page content and metadata.           |
| `terms`          | Stores unique indexed terms and document frequency.   |
| `document_terms` | Maps terms to documents and stores term frequency.    |

Database changes are maintained through versioned SQL migration files.

Indexes improve database query performance, particularly for retrieving pending URLs and accessing inverted-index data.

Document lengths are also persisted to avoid repeatedly calculating them during BM25 ranking.

---

## 🛠️ Technology Stack

| Technology     | Usage                                 |
| -------------- | ------------------------------------- |
| TypeScript     | Application development               |
| Node.js        | JavaScript runtime                    |
| Fastify        | HTTP API framework                    |
| PostgreSQL     | Persistent storage and inverted index |
| Redis          | Search-result caching                 |
| Cheerio        | HTML parsing and content extraction   |
| Docker         | Application containerization          |
| Docker Compose | Multi-service orchestration           |
| ESLint         | Code linting                          |
| Prettier       | Code formatting                       |
| GitHub Actions | Continuous integration                |

---

## 📊 Dataset

The initial search corpus was generated by crawling technical documentation websites covering Node.js, TypeScript, Express, NestJS, Fastify, Redis, PostgreSQL, and related technologies.

The crawl configuration used:

| Setting                  |    Value |
| ------------------------ | -------: |
| Maximum pages configured |    1,000 |
| Maximum crawl depth      |        4 |
| Crawler concurrency      |        5 |
| Worker polling interval  | 5,000 ms |

The resulting dataset contains:

| Metric                    |  Count |
| ------------------------- | -----: |
| Discovered URL records    | 15,577 |
| Successfully crawled URLs |    867 |
| Indexed documents         |    867 |
| Unique indexed terms      | 55,965 |

The 15,577 URL records represent discovered URLs, not successfully crawled pages. Of these, 867 were successfully crawled and indexed.

---

## ⚡ Performance and Optimization

An important part of NovaSearch is understanding how backend implementation choices affect performance.

Optimizations implemented so far include:

- Batch insertion of discovered URLs.
- Batch insertion of extracted documents.
- PostgreSQL indexes for frequently used queries.
- Concurrent URL processing.
- Atomic job claiming for multiple workers.
- Reduced database round trips in search retrieval.
- Ranking, sorting, and pagination inside PostgreSQL.
- Persisted document lengths for BM25.
- Redis caching for repeated search requests.
- Deadlock handling during concurrent index updates.

### Benchmarking

Search performance and ranking relevance have been evaluated using a consistent set of search queries and multiple ranking algorithms.

Performance testing uses Autocannon to measure throughput and latency under different concurrency levels. Redis-enabled and Redis-disabled workloads have also been compared.

The benchmark documentation includes:

- Testing environment and dataset details.
- Qualitative relevance comparisons across BM25, TF-IDF, and frequency-based ranking.
- Autocannon performance measurements.
- Redis caching comparisons.
- Implemented database and indexing optimizations.
- Benchmark limitations and potential improvements.

**See [BENCHMARKS.md](BENCHMARKS.md) for the detailed results and methodology.**

---

## 🔄 Continuous Integration

NovaSearch uses GitHub Actions to validate changes automatically.

The CI workflow currently checks:

1. Dependency installation.
2. ESLint.
3. Prettier formatting.
4. TypeScript type checking.
5. Project build.
6. Database migration execution against a PostgreSQL service.

The workflow runs on pushes and pull requests targeting the `main` branch.

---

## 📁 Project Structure

```text
NovaSearch/
│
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
│
├── benchmarks/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── BENCHMARKS.md
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

---

## 🚀 Getting Started

You can run NovaSearch using Docker Compose or set up the services individually for local development.

### Prerequisites

For Docker-based setup:

- [Docker](https://www.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)

For local development:

- [Node.js 22 or later](https://nodejs.org/)
- PostgreSQL 17
- Redis 7
- npm

### 1. Clone the Repository

```bash
git clone https://github.com/guptakrish490/NovaSearch.git

cd NovaSearch
```

### 2. Configure Environment Variables

Create your environment file:

```bash
cp .env.example .env
```

Configure the required values in `.env`.

For example:

```env
PORT=3000

POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=novasearch

CRAWLER_CONCURRENCY=5
WORKER_POLL_INTERVAL=5000

REDIS_URL=redis://localhost:6379
```

Use appropriate credentials for your environment rather than relying on example passwords in production.

### 3. Run with Docker Compose

Build the application image and start all services:

```bash
docker compose up --build
```

This starts:

- PostgreSQL.
- Redis.
- API server.
- Background worker.

The API will be available at:

```text
http://localhost:3000
```

To run the services in the background:

```bash
docker compose up --build -d
```

To view service logs:

```bash
docker compose logs -f
```

To stop the services:

```bash
docker compose down
```

To stop the services and remove the PostgreSQL data volume:

```bash
docker compose down -v
```

**Note:** The last command permanently deletes the data stored in the Compose-managed PostgreSQL volume. Use it only when you intentionally want a fresh database.

Database migrations are mounted into PostgreSQL's initialization directory. They run automatically when PostgreSQL initializes a fresh data directory; they are not automatically rerun whenever an existing container restarts.

---

## 💻 Local Development

If you prefer running the application outside Docker:

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL and Redis

Make sure both services are running and that your `.env` file contains the correct connection details.

For local development, Redis should normally use:

```env
REDIS_URL=redis://localhost:6379
```

### 3. Run Database Migrations

Apply the SQL migration files in `packages/database/migrations` to your development database in their version order.

### 4. Start the API

```bash
npm run dev
```

### 5. Start the Worker

In a separate terminal:

```bash
npm run dev:worker
```

The API and worker can now run independently against the same PostgreSQL database.

---

## 🔌 API

### Search

Search indexed documents through the search endpoint.

**Endpoint**

```http
GET /api/v1/search
```

**Query Parameters**

| Parameter | Description                |
| --------- | -------------------------- |
| `query`   | Search terms               |
| `page`    | Page number                |
| `limit`   | Number of results per page |

**Example**

```http
GET /api/v1/search?query=javascript&page=1&limit=10
```

The response contains ranked documents, relevant snippets, and pagination information.

---

## 🗺️ Roadmap

NovaSearch is an ongoing learning and engineering project. Areas planned for further development include:

- [ ] Frontend for searching indexed content.
- [ ] Crawler management dashboard.
- [ ] Better monitoring and visibility into worker activity.
- [ ] More systematic benchmarking of crawling and search performance.
- [ ] Further database and indexing optimizations.
- [ ] Improved cache invalidation strategies.
- [ ] Recovery handling for interrupted background jobs.
- [ ] Automated integration testing.

---

## 🎯 Project Goals

The goal of NovaSearch is not just to build an application that returns search results.

It is an opportunity to understand and implement the engineering concepts behind a search system:

- How web crawlers discover and process content.
- How inverted indexes make searching efficient.
- How information-retrieval algorithms rank documents.
- How PostgreSQL can be optimized for data-intensive workloads.
- How background workers process jobs asynchronously.
- How concurrency introduces database consistency challenges.
- How Redis improves repeated read performance.
- How Docker simplifies application deployment.

The project is being developed incrementally, with an emphasis on understanding the underlying systems rather than simply adding features.

---

## 🤝 Contributing

Contributions, suggestions, and discussions are welcome.

If you find a bug or have an idea for improvement, feel free to open an issue or submit a pull request.

For significant changes, opening an issue first to discuss the proposed approach is recommended.

---

## 📄 License

NovaSearch is licensed under the [MIT License](LICENSE).
