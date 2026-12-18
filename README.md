# NovaSearch

**A custom web search engine built from scratch using TypeScript, Node.js, and PostgreSQL.**

NovaSearch is an exploration of how search engines work internally, implemented from the ground up. It covers the complete process of discovering web pages, extracting their content, processing text, building an inverted index, and retrieving relevant documents through a search API.

Rather than relying on existing search engine services, the project focuses on understanding and implementing the fundamental components behind information retrieval.

## Overview

NovaSearch follows a pipeline-based architecture consisting of two major workflows: crawling and indexing, followed by search retrieval.

```text
                  CRAWLING & INDEXING
                          |
                          v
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
                          |
                          v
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
             +------------+------------+
             |            |            |
          Frequency     TF-IDF        BM25
             |            |            |
             +------------+------------+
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

The same general text-processing conventions are applied to document indexing and search query processing to maintain consistent term matching.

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

### 5. Search Retrieval

NovaSearch implements an end-to-end search retrieval pipeline.

The search process includes:

- Processing user search queries.
- Normalizing and tokenizing query text.
- Removing stop words and standalone numeric tokens.
- Retrieving matching documents through the inverted index.
- Calculating ranking statistics.
- Ranking retrieved documents.
- Retrieving document details in ranking order.
- Paginating search results.

#### Ranking Algorithms

NovaSearch currently supports three ranking approaches.

**Frequency-based Ranking**

The initial ranking approach uses a frequency-based heuristic.

Documents are ranked using two criteria:

1. **Matched Terms:** Documents matching more distinct query terms receive higher priority.
2. **Term Frequency:** When matched term counts are equal, documents with higher combined occurrences of matched terms are preferred.

A document ID tie-breaker provides deterministic ordering.

**TF-IDF (Term Frequency–Inverse Document Frequency)**

TF-IDF ranks documents based on the importance of query terms within individual documents and across the indexed corpus.

It considers:

- Term frequency within a document.
- Inverse document frequency across the corpus.
- Combined TF-IDF scores for matching query terms.

This helps distinguish informative terms from commonly occurring terms.

**BM25 (Best Matching 25)**

BM25 is a probabilistic relevance-ranking algorithm that improves upon basic term-frequency approaches.

It considers:

- Term frequency.
- Inverse document frequency.
- Document-length normalization.
- Diminishing returns from repeated term occurrences.

BM25 uses configurable parameters:

- `k1` — Controls term-frequency saturation.
- `b` — Controls document-length normalization.

The three ranking algorithms are implemented as separate pipelines, allowing their results to be evaluated and compared using the same indexed corpus.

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

The API supports the implemented ranking pipelines and returns ranked search results with pagination metadata.

Search result response optimization and relevant snippet generation are currently under development. The objective is to return useful document information without transferring the entire indexed document content.

## Database

PostgreSQL is used to persist crawl jobs, discovered URLs, extracted documents, and indexing data.

The database currently includes:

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
│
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
│   │   │   ├── crawl.types.ts
│   │   │   └── search.types.ts
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── web/
│   │
│   └── worker/
│       └── crawl.processor.ts
│
├── configs/
│   ├── db.config.ts
│   └── env.config.ts
│
├── packages/
│   ├── database/
│   │   ├── migrations/
│   │   │   ├── 001_initial_schema.sql
│   │   │   ├── 002_add_documents.sql
│   │   │   └── 003_add_search_index_table.sql
│   │   ├── repositories/
│   │   │   ├── crawl.repository.ts
│   │   │   ├── index.repository.ts
│   │   │   └── search.repository.ts
│   │   └── schema/
│   │       ├── crawl_jobs.sql
│   │       ├── documents.sql
│   │       ├── document_terms.sql
│   │       ├── seed_urls.sql
│   │       ├── terms.sql
│   │       └── urls.sql
│   │
│   └── search-engine-core/
│       ├── crawler/
│       │   ├── content-extractor.ts
│       │   ├── url-extractor.ts
│       │   └── url-fetcher.ts
│       │
│       ├── indexer/
│       │   └── indexer.ts
│       │
│       ├── normalizer/
│       │   ├── text-normalizer.ts
│       │   └── url-normalizer.ts
│       │
│       ├── search/
│       │   ├── query.processor.ts
│       │   ├── retriever.ts
│       │   └── ranker/
│       │       ├── bm25/
│       │       │   ├── bm25-ranker.ts
│       │       │   └── bm25-ranking.pipeline.ts
│       │       ├── frequency-ranking/
│       │       │   ├── frequency-ranking.pipeline.ts
│       │       │   └── frequencyRanker.ts
│       │       ├── tf-idf/
│       │       │   ├── tfidf-ranker.ts
│       │       │   └── tfidf-ranking.pipeline.ts
│       │       └── ranker.types.ts
│       │
│       └── tokenizer/
│           ├── stop-word.ts
│           ├── token-filter.ts
│           └── tokenizer.ts
│
├── shared/
│   ├── errors/
│   │   ├── AppError.ts
│   │   └── error-handler.ts
│   └── utils/
│       └── api-response.util.ts
│
├── eslint.config.js
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- PostgreSQL 17+

### 1. Clone the repository

```bash
git clone https://github.com/guptakrish490/NovaSearch.git

cd NovaSearch
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
PORT=3000
DATABASE_URL=postgresql://postgres:password@localhost:5432/novasearch
```

Update the database credentials according to your PostgreSQL configuration.

### 4. Create the database

Create a PostgreSQL database named `novasearch`.

### 5. Run database migrations

Execute the SQL migrations in numerical order:

```bash
psql -d novasearch -f packages/database/migrations/001_initial_schema.sql

psql -d novasearch -f packages/database/migrations/002_add_documents.sql

psql -d novasearch -f packages/database/migrations/003_add_search_index_table.sql
```

Ensure that the PostgreSQL user and connection details match your `DATABASE_URL`.

### 6. Start the development server

```bash
npm run dev
```

The API server will start on the configured port.

Health check:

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

The CI workflow currently performs:

1. Repository checkout.
2. Docker Hub authentication.
3. PostgreSQL 17 startup.
4. PostgreSQL readiness verification.
5. Node.js environment setup.
6. Dependency installation.
7. ESLint validation.
8. TypeScript type checking.
9. Prettier formatting validation.
10. TypeScript build.
11. Database migration validation.

CI runs on pushes and pull requests targeting the `main` branch.

## Performance and Evaluation

Search performance and ranking quality are evaluated separately.

Initial local testing has produced search responses in approximately 200 ms. Response size and ranking relevance are still being improved.

Ranking evaluation compares TF-IDF and BM25 using the same indexed corpus and search queries.

The evaluation uses:

- **Precision@5** — Measures the proportion of relevant documents among the first five results.
- **Precision@10** — Measures the proportion of relevant documents among the first ten results.
- **Mean Reciprocal Rank (MRR)** — Measures how highly the first relevant result appears.

The objective is to evaluate ranking quality using actual search results rather than assuming one algorithm is always better.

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
- [x] Stop-word filtering.
- [x] Token validation and oversized-token filtering.
- [x] Inverted index generation and persistence.
- [x] Search query processing.
- [x] Inverted-index-based document retrieval.
- [x] Frequency-based ranking.
- [x] TF-IDF ranking.
- [x] BM25 ranking.
- [x] Search API integration.
- [x] Search result pagination.

### In Progress

- [ ] Lightweight search response structure.
- [ ] Relevant search result snippets.
- [ ] Search quality benchmarking across multiple queries.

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
