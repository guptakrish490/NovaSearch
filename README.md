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
                   Result Ranking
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

NovaSearch implements a basic end-to-end search retrieval pipeline.

The search process includes:

- Processing user search queries.
- Normalizing and tokenizing query text.
- Removing stop words and standalone numeric tokens.
- Retrieving matching documents through the inverted index.
- Calculating matched query term counts and term frequencies.
- Ranking retrieved documents.
- Paginating search results.

#### Current Ranking Strategy

The initial ranking implementation uses a frequency-based heuristic.

Documents are ranked using two criteria:

1. **Matched Terms:** Documents matching more distinct query terms receive higher priority.
2. **Term Frequency:** When matched term counts are equal, documents with higher combined occurrences of the matched terms are preferred.

A document ID tie-breaker provides deterministic ordering when ranking scores are equal.

This is an initial ranking strategy. More advanced relevance algorithms such as BM25 are planned.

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
GET /api/v1/search?query=debug%20code&page=1&limit=10
```

**Example Response**

```json
{
    "success": true,
    "data": {
        "results": [
            {
                "id": "18",
                "title": "Debugging Node.js",
                "description": "Learn how to debug Node.js applications.",
                "content": "...",
                "url": "https://example.com/debugging",
                "matchedTerms": 2,
                "totalTermFrequency": 21
            }
        ],
        "pagination": {
            "page": 1,
            "limit": 10,
            "total": 1,
            "totalPages": 1
        }
    }
}
```

The response illustrates the search result structure; actual results depend on the indexed corpus.

The API validates query parameters and returns pagination metadata alongside the matching documents.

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
├── apps/
│   ├── api/
│   │   ├── controllers/
│   │   │   ├── crawl.controller.ts
│   │   │   └── search.controller.ts
│   │   ├── routes/
│   │   │   ├── crawl.route.ts
│   │   │   └── search.route.ts
│   │   ├── services/
│   │   │   └── search.service.ts
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── worker/
│   │   └── crawl.processor.ts
│   │
│   └── web/
│
├── configs/
│   ├── db.config.ts
│   └── env.config.ts
│
├── packages/
│   ├── database/
│   │   ├── migrations/
│   │   ├── repositories/
│   │   └── schema/
│   │
│   └── search-engine-core/
│       ├── crawler/
│       │   ├── fetcher/
│       │   ├── parser/
│       │   └── extractor/
│       ├── indexer/
│       ├── normalizer/
│       ├── tokenizer/
│       └── search/
│           ├── query.processor.ts
│           ├── retriever.ts
│           └── ranker.ts
│
├── shared/
│   ├── errors/
│   └── utils/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── package.json
├── package-lock.json
└── tsconfig.json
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
- [x] Inverted index generation and persistence.
- [x] Search query processing.
- [x] Inverted-index-based document retrieval.
- [x] Basic frequency-based result ranking.
- [x] Search API integration.
- [x] Search result pagination.

### Future Improvements

- [ ] BM25 relevance ranking.
- [ ] Snowball stemming.
- [ ] Search result snippets.
- [ ] Search quality evaluation and automated tests.
- [ ] Search frontend.
- [ ] Robots.txt compliance.
- [ ] Improved crawling reliability and recovery.
- [ ] Crawl rate limiting and concurrency.
- [ ] Duplicate content detection.
- [ ] Incremental crawling and reindexing.
- [ ] Improved text processing and multilingual support.
- [ ] Performance benchmarking with larger document collections.

## Motivation

NovaSearch is a learning-oriented engineering project focused on implementing the internal components of a search engine.

The goal is to explore the engineering challenges behind web crawling, information retrieval, indexing, database design, and relevance ranking by building the system from the ground up.

Rather than treating a search engine as a black box, NovaSearch aims to understand the individual systems that make search possible.

---

**Built with TypeScript, Node.js, and PostgreSQL.**
