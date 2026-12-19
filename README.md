# NovaSearch

**A custom web search engine built from scratch using TypeScript, Node.js, and PostgreSQL.**

NovaSearch is an exploration of how search engines work internally. It implements the core stages of web search: discovering pages, extracting content, processing text, building an inverted index, retrieving matching documents, and ranking results through multiple information-retrieval algorithms.

Rather than relying on an existing search engine service, the project focuses on understanding and implementing the fundamental components behind information retrieval.

## Overview

NovaSearch has two main workflows: crawling and indexing, followed by search retrieval.

```text
CRAWLING & INDEXING

Crawl Request
     |
     v
  Crawl API
     |
     v
 Crawl Worker
     |
     v
 URL Fetching
     |
     v
HTML Content Extraction
     |
     v
 URL Discovery (BFS)
     |
     v
 Text Normalization
     |
     v
   Tokenization
     |
     v
 Stop-word Filtering
     |
     v
  Inverted Index
     |
     v
  PostgreSQL


SEARCH RETRIEVAL

 Search Query
     |
     v
 Query Processing
     |
     v
Inverted Index Lookup
     |
     v
Document Retrieval
     |
     v
 Ranking Pipeline
     |
     +-----------------------------+
     |              |              |
  Frequency       TF-IDF          BM25
     |              |              |
     +--------------+--------------+
                    |
                    v
             Ranked Documents
                    |
                    v
                Pagination
                    |
                    v
                Search API
```

## Tech Stack

| Technology           | Purpose                               |
| -------------------- | ------------------------------------- |
| TypeScript           | Primary programming language          |
| Node.js              | JavaScript runtime                    |
| Fastify              | Backend API framework                 |
| PostgreSQL           | Persistent storage and inverted index |
| Cheerio              | HTML parsing and content extraction   |
| node-postgres (`pg`) | PostgreSQL client                     |
| ESLint               | Code linting                          |
| Prettier             | Code formatting                       |
| GitHub Actions       | CI automation                         |
| Docker               | PostgreSQL service in CI              |

## Current Features

### 1. Web Crawler

- Crawl websites from user-provided seed URLs.
- Breadth-first search (BFS) crawling strategy.
- URL normalization and duplicate prevention.
- HTML fetching and parsing.
- Link extraction and discovery.
- Configurable maximum page count and crawl depth.
- Crawl job and URL status tracking.
- Failed URL handling.
- Background crawl processing through a separate worker.

### 2. Content Extraction

- Extract page titles and descriptions.
- Extract meaningful page content using Cheerio.
- Remove common HTML elements that do not contribute to page content.
- Extract document metadata, including language and word count.
- Handle different character encodings.

### 3. Text Processing

- Unicode normalization.
- Lowercase normalization.
- Tokenization of extracted text.
- Support for common technical terms and special characters.
- English stop-word filtering.
- Standalone numeric token filtering.
- Filtering of invalid and oversized tokens.

The same general text-processing conventions are applied during document indexing and search query processing to maintain consistent term matching.

### 4. Inverted Index

NovaSearch uses an inverted index to map terms to the documents in which they appear.

The indexing process includes:

- Extracting tokens from documents.
- Calculating term frequency (TF).
- Maintaining document frequency (DF).
- Storing unique terms.
- Maintaining document-to-term mappings.
- Transactional index updates.
- Supporting reindexing of existing documents.

The index is stored using two primary tables:

- `terms` — Stores unique terms and their document frequency.
- `document_terms` — Maps terms to documents and stores their occurrence frequency.

### 5. Search Retrieval and Ranking

NovaSearch implements an end-to-end search retrieval pipeline.

The search process includes:

- Processing user search queries.
- Normalizing and tokenizing query text.
- Removing stop words and standalone numeric tokens.
- Retrieving matching documents through the inverted index.
- Calculating ranking statistics.
- Ranking retrieved documents.
- Retrieving document details in ranking order.
- Generating relevant result snippets.
- Returning paginated search results.

#### Ranking Algorithms

The search system has three separate ranking pipelines. They can be selected independently and evaluated against the same indexed corpus.

**Frequency-based Ranking**

The baseline ranking approach uses a frequency-based heuristic:

1. Documents matching more distinct query terms receive higher priority.
2. When matched-term counts are equal, documents with higher combined occurrences of matched terms are preferred.
3. A document ID tie-breaker provides deterministic ordering.

**TF-IDF (Term Frequency–Inverse Document Frequency)**

TF-IDF ranks documents using the importance of query terms within individual documents and across the indexed corpus.

The implementation considers:

- Term frequency within a document.
- Inverse document frequency across the corpus.
- Combined TF-IDF contributions from matching query terms.

This helps distinguish informative terms from commonly occurring terms.

**BM25 (Best Matching 25)**

BM25 is a probabilistic relevance-ranking algorithm. In addition to term frequency and inverse document frequency, it accounts for document length and diminishing returns from repeated term occurrences.

Its configurable parameters are:

- `k1` — Controls term-frequency saturation.
- `b` — Controls document-length normalization.

The algorithms are implemented as separate pipelines so their rankings can be compared without changing the surrounding search-service workflow.

### 6. Search API

NovaSearch exposes search functionality through a Fastify API.

**Endpoint**

```http
GET /api/v1/search
```

**Query Parameters**

| Parameter | Required | Default | Description                             |
| --------- | -------- | ------- | --------------------------------------- |
| `query`   | Yes      | —       | Search query                            |
| `page`    | No       | `1`     | Result page                             |
| `limit`   | No       | `10`    | Number of results per page (maximum 50) |

**Example Request**

```http
GET /api/v1/search?query=javascript%20closures&page=1&limit=10
```

The API returns ranked document details, including document ID, title, URL, description, and a relevant text snippet, together with pagination metadata.

**Example Response**

```json
{
    "success": true,
    "data": {
        "results": [
            {
                "id": "2",
                "title": "Closures - JavaScript | MDN",
                "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
                "description": "A closure is the combination of a function bundled together with references to its surrounding state.",
                "snippet": "...functions in JavaScript form closures..."
            }
        ],
        "pagination": {
            "page": 1,
            "limit": 10,
            "total": 163,
            "totalPages": 17
        }
    },
    "error": null
}
```

The values above illustrate the response structure; result content and counts depend on the indexed corpus and query.

## Database

PostgreSQL stores crawl jobs, discovered URLs, extracted documents, and indexing data.

The core tables include:

| Table            | Responsibility                                     |
| ---------------- | -------------------------------------------------- |
| `crawl_jobs`     | Tracks individual crawl jobs                       |
| `seed_urls`      | Stores original crawl seed URLs                    |
| `urls`           | Stores discovered URLs and their crawl status      |
| `documents`      | Stores extracted document content and metadata     |
| `terms`          | Stores unique indexed terms and document frequency |
| `document_terms` | Stores term frequency for individual documents     |

Database changes are managed through versioned SQL migrations.

## Project Structure

```text
NovaSearch/
├── apps/
│   ├── api/
│   │   ├── controllers/
│   │   │   ├── crawl.controller.ts
│   │   │   └── search.controller.ts
│   │   ├── routes/
│   │   │   ├── crawl.route.ts
│   │   │   └── search.route.ts
│   │   ├── services/
│   │   │   ├── crawl.service.ts
│   │   │   └── search.service.ts
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── web/
│   └── worker/
│       └── crawl.processor.ts
├── configs/
│   ├── db.config.ts
│   └── env.config.ts
├── packages/
│   ├── database/
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── schema/
│   └── search-engine-core/
│       ├── crawler/
│       ├── indexer/
│       ├── normalizer/
│       ├── search/
│       │   ├── query.processor.ts
│       │   ├── retriever.ts
│       │   └── ranker/
│       │       ├── bm25/
│       │       ├── frequency-ranking/
│       │       └── tf-idf/
│       └── tokenizer/
├── shared/
│   ├── errors/
│   └── utils/
├── eslint.config.js
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

The tree is a high-level overview; individual files and migration names may change as the project evolves.

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- PostgreSQL 17+

### 1. Clone the Repository

```bash
git clone https://github.com/guptakrish490/NovaSearch.git

cd NovaSearch
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:password@localhost:5432/novasearch
```

Update the database credentials to match your local PostgreSQL configuration.

### 4. Create the Database

Create a PostgreSQL database named `novasearch`.

### 5. Run Database Migrations

Execute the SQL migration files in numerical order.

For example:

```bash
psql -d novasearch -f packages/database/migrations/001_initial_schema.sql
```

Repeat for each migration present in the repository, in numerical order.

Ensure the PostgreSQL user and connection details match your `DATABASE_URL`.

### 6. Start the Development Server

```bash
npm run dev
```

The API server starts on the configured port.

**Health Check**

```http
GET /health
```

## Development Commands

| Command                | Description                   |
| ---------------------- | ----------------------------- |
| `npm run dev`          | Start development server      |
| `npm run build`        | Compile TypeScript            |
| `npm run start`        | Start compiled application    |
| `npm run lint`         | Run ESLint                    |
| `npm run lint:fix`     | Automatically fix lint issues |
| `npm run typecheck`    | Run TypeScript checks         |
| `npm run format`       | Format project files          |
| `npm run format:check` | Check Prettier formatting     |

## Continuous Integration

NovaSearch uses GitHub Actions for continuous integration.

The CI workflow currently includes:

1. Repository checkout.
2. PostgreSQL 17 startup and readiness verification.
3. Node.js environment setup and dependency installation.
4. ESLint validation.
5. TypeScript type checking.
6. Prettier formatting validation.
7. TypeScript build.
8. Database migration validation.

CI runs on pushes and pull requests targeting the `main` branch.

## Performance and Ranking Evaluation

Search performance and ranking quality are separate concerns and should be evaluated separately.

Initial local testing has produced a response time of approximately **260 ms** and a response size of approximately **6.3 KB** for one search request.

These are observations from a local run, not formal benchmarks or evidence of performance at scale. Actual results depend on the query, indexed corpus, database state, and runtime environment.

Ranking evaluation compares frequency-based ranking, TF-IDF, and BM25 using the same indexed corpus and a consistent set of queries.

Useful evaluation measures include:

- **Precision@5** — Proportion of relevant documents among the first five results.
- **Precision@10** — Proportion of relevant documents among the first ten results.
- **Mean Reciprocal Rank (MRR)** — Measures the position of the first relevant result.

The goal is to evaluate ranking quality using judged search results rather than assuming one algorithm is always better.

## Roadmap

### Completed

- [x] Project architecture and initial setup.
- [x] Backend API setup.
- [x] Database schema and migrations.
- [x] Crawl job creation and persistence.
- [x] URL normalization and fetching.
- [x] BFS crawling and URL discovery.
- [x] HTML content extraction.
- [x] Document storage.
- [x] Text normalization and tokenization.
- [x] Stop-word filtering and token validation.
- [x] Inverted index generation and persistence.
- [x] Search query processing.
- [x] Inverted-index-based document retrieval.
- [x] Frequency-based ranking.
- [x] TF-IDF ranking.
- [x] BM25 ranking.
- [x] Search API integration.
- [x] Search result pagination.
- [x] Lightweight search response with relevant snippets.

### In Progress

- [ ] Systematic ranking-quality benchmarking across multiple queries.
- [ ] Comparing frequency, TF-IDF, and BM25 using relevance metrics.

### Planned

- [ ] Query-term highlighting.
- [ ] Automated relevance evaluation.
- [ ] Search frontend.
- [ ] Robots.txt compliance.
- [ ] Improved crawling reliability and recovery.
- [ ] Crawl rate limiting and concurrency.
- [ ] Duplicate content detection.
- [ ] Incremental crawling and reindexing.
- [ ] Improved text processing and multilingual support.
- [ ] Performance benchmarking with larger document collections.
- [ ] Search caching and further database optimizations.

## Motivation

NovaSearch is a learning-oriented engineering project focused on implementing the internal components of a search engine.

The goal is to explore the engineering challenges behind web crawling, information retrieval, indexing, database design, and relevance ranking by building the system from the ground up.

Rather than treating a search engine as a black box, NovaSearch aims to understand the individual systems and algorithms that make search possible.

---

**Built with TypeScript, Node.js, and PostgreSQL.**
