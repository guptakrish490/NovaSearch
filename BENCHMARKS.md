# NovaSearch — Benchmarks & Performance Report

This document describes the dataset, search relevance experiments, performance benchmarks, and engineering optimizations implemented in **NovaSearch**.

The goal is to understand how the search engine performs under different workloads, how its ranking algorithms compare, and how infrastructure optimizations affect performance.

> **Benchmark note:** These are local development benchmarks, not production-scale measurements. Results depend on the hardware, dataset, cache state, and test configuration.

---

## Table of Contents

1. [Testing Environment](#1-testing-environment)
2. [Dataset](#2-dataset)
3. [Search Relevance](#3-search-relevance)
4. [Performance Benchmarks](#4-performance-benchmarks)
5. [Engineering Optimizations](#5-engineering-optimizations)
6. [Limitations & Future Improvements](#6-limitations--future-improvements)

---

# 1. Testing Environment

All experiments were conducted locally on the following hardware and software configuration.

### Hardware

| Component          | Specification                   |
| ------------------ | ------------------------------- |
| Processor          | AMD Ryzen AI 5 340              |
| Physical Cores     | 6                               |
| Logical Processors | 12                              |
| RAM                | 15.29 GB                        |
| Operating System   | Windows 11 Home Single Language |
| OS Version         | 10.0.26300                      |

### Software & Infrastructure

| Component      | Version |
| -------------- | ------- |
| Node.js        | 24.15.0 |
| npm            | 12.2.2  |
| Docker         | 29.10.1 |
| Docker Compose | 5.8.1   |
| PostgreSQL     | 17.12   |
| Redis          | 7.4.12  |

### Application Configuration

| Setting                        | Value      |
| ------------------------------ | ---------- |
| Crawler concurrency            | 5          |
| Worker polling interval        | 5000 ms    |
| Search result limit            | 10         |
| Performance test duration      | 30 seconds |
| Maximum concurrent connections | 50         |

NovaSearch uses PostgreSQL for document storage and search indexing, while Redis provides caching for repeated search requests.

---

# 2. Dataset

A documentation-focused dataset was created by crawling publicly available technical documentation.

The sources were selected to cover different areas of web development, backend engineering, databases, and JavaScript/TypeScript ecosystems.

### 2.1 Crawl Sources

The crawl job used 11 seed URLs.

|   # | Source                                                 | Documentation      |
| --: | ------------------------------------------------------ | ------------------ |
|   1 | [Node.js API](https://nodejs.org/docs/latest/api/)     | Node.js APIs       |
|   2 | [Node.js Learn](https://nodejs.org/en/learn)           | Node.js concepts   |
|   3 | [Express.js](https://expressjs.com/en/guide/)          | Express framework  |
|   4 | [NestJS](https://docs.nestjs.com/)                     | NestJS framework   |
|   5 | [Fastify](https://fastify.dev/docs/latest/)            | Fastify framework  |
|   6 | [TypeScript](https://www.typescriptlang.org/docs/)     | TypeScript         |
|   7 | [npm](https://docs.npmjs.com/)                         | Package management |
|   8 | [Redis](https://redis.io/docs/latest/)                 | Redis              |
|   9 | [PostgreSQL](https://www.postgresql.org/docs/current/) | PostgreSQL         |
|  10 | [Zod](https://zod.dev/)                                | Schema validation  |
|  11 | [Jest](https://jestjs.io/docs/getting-started)         | Testing            |

### 2.2 Crawl Configuration

```json
{
    "seed_urls": [
        "https://nodejs.org/docs/latest/api/",
        "https://nodejs.org/en/learn",
        "https://expressjs.com/en/guide/",
        "https://docs.nestjs.com/",
        "https://fastify.dev/docs/latest/",
        "https://www.typescriptlang.org/docs/",
        "https://docs.npmjs.com/",
        "https://redis.io/docs/latest/",
        "https://www.postgresql.org/docs/current/",
        "https://zod.dev/",
        "https://jestjs.io/docs/getting-started"
    ],
    "max_pages": 1000,
    "max_depth": 4
}
```

### 2.3 Dataset Statistics

The following values were collected directly from PostgreSQL after the crawl.

| Metric                    |  Count |
| ------------------------- | -----: |
| Discovered URL records    | 15,577 |
| Successfully crawled URLs |    867 |
| Indexed documents         |    867 |
| Unique terms              | 55,965 |

**Understanding the numbers:**

- **15,577 discovered URLs:** URL records collected during link discovery.
- **867 crawled URLs:** URLs successfully processed with the `CRAWLED` status.
- **867 indexed documents:** Documents successfully stored for searching.
- **55,965 unique terms:** Distinct terms represented in the search index.

The remaining 14,710 URL records were not successfully indexed. They may have failed during fetching or produced no usable content. The exact breakdown has not been measured.

The configured `max_pages` value was 1,000. The total URL records are higher because discovered URLs and successfully processed pages are different measurements.

### 2.4 Crawling and Indexing Workflow

```mermaid
flowchart TD
    A["Seed URLs"] --> B["URL Discovery"]
    B --> C["URL Normalization & Deduplication"]
    C --> D["PostgreSQL URL Queue"]
    D --> E["Background Worker"]
    E --> F["Concurrent Crawling"]
    F --> G["Content Extraction"]
    G --> H{"Usable Content?"}
    H -->|Yes| I["Document Storage"]
    H -->|No| J["Skip / Record Failure"]
    I --> K["Tokenization"]
    K --> L["Inverted Index"]
    L --> M["Searchable Dataset"]
```

The crawler and worker operate independently of incoming search requests. This keeps crawling and indexing work out of the search request lifecycle.

---

# 3. Search Relevance

NovaSearch currently supports three ranking algorithms:

1. Frequency
2. TF-IDF
3. BM25

All three algorithms were evaluated using the same set of 12 queries.

### 3.1 Test Queries

|   # | Query                                                          |
| --: | -------------------------------------------------------------- |
|   1 | Node.js event loop                                             |
|   2 | Node.js streams and buffers                                    |
|   3 | TypeScript generics                                            |
|   4 | Express middleware and error handling                          |
|   5 | Fastify plugin system                                          |
|   6 | NestJS dependency injection                                    |
|   7 | Redis caching strategies                                       |
|   8 | PostgreSQL transactions and indexing                           |
|   9 | Database connection pooling                                    |
|  10 | Difference between worker threads and child processes          |
|  11 | How does middleware work in web frameworks?                    |
|  12 | How to improve API performance and handle concurrent requests? |

The same queries were used across the algorithms to make their results comparable.

### 3.2 Qualitative Results

The following table summarizes the observed relevance of the top search results.

|   # | Query                                 | BM25      | TF-IDF    | Frequency |
| --: | ------------------------------------- | --------- | --------- | --------- |
|   1 | Node.js event loop                    | Excellent | Good      | Good      |
|   2 | Node.js streams and buffers           | Good      | Good      | Good      |
|   3 | TypeScript generics                   | Excellent | Poor      | Good      |
|   4 | Express middleware and error handling | Moderate  | Good      | Good      |
|   5 | Fastify plugin system                 | Excellent | Excellent | Excellent |
|   6 | NestJS dependency injection           | Excellent | Poor      | Poor      |
|   7 | Redis caching strategies              | Poor      | Poor      | Poor      |
|   8 | PostgreSQL transactions and indexing  | Poor      | Poor      | Moderate  |
|   9 | Database connection pooling           | Poor      | Poor      | Moderate  |
|  10 | Worker threads vs child processes     | Poor      | Moderate  | Good      |
|  11 | Middleware in web frameworks          | Moderate  | Excellent | Moderate  |
|  12 | API performance and concurrency       | Good      | Poor      | Poor      |

**These ratings are qualitative assessments of the displayed top 10 results, not formally calculated relevance metrics.**

### 3.3 Observations

**BM25**

- Performed particularly well on TypeScript generics and NestJS dependency injection.
- Produced strong results for Node.js event loop queries.
- Performed poorly on topics with insufficiently focused documentation in the dataset.

**TF-IDF**

- Produced strong results for Fastify plugin documentation and general middleware queries.
- Performed better than BM25 on some Express and worker-thread queries.
- Struggled with TypeScript generics and NestJS dependency injection.

**Frequency**

- Produced reasonable results for several general technical queries.
- Performed better than BM25 and TF-IDF on some PostgreSQL, connection-pooling, and worker-thread queries.
- Struggled with specialized topics that require stronger relevance weighting.

### 3.4 Overall Comparison

Based on the qualitative assessment:

| Algorithm | Strengths                                              | Weaknesses                          |
| --------- | ------------------------------------------------------ | ----------------------------------- |
| Frequency | Simple baseline; reasonable results on several queries | Limited relevance discrimination    |
| TF-IDF    | Strong on some conceptual and framework queries        | Inconsistent on specialized queries |
| BM25      | Strong results on several specific technical queries   | Still affected by dataset quality   |

BM25 appeared strongest overall in this experiment, but it was not consistently better for every query.

### 3.5 Formal Relevance Metrics

Formal metrics such as Precision@10, MRR, and nDCG@10 have not yet been calculated.

Calculating these metrics requires manually judging the relevance of retrieved documents.

The planned evaluation process is:

1. Collect the top results from all three algorithms.
2. Merge unique documents for each query.
3. Assign relevance grades:
    - `0` — Irrelevant
    - `1` — Partially relevant
    - `2` — Highly relevant
4. Reuse the same relevance judgments across all algorithms.
5. Calculate Precision@10, pooled Recall@10, MRR, and nDCG@10.

No numerical relevance metrics are reported until this process is completed.

---

# 4. Performance Benchmarks

Performance testing was conducted using [Autocannon](https://github.com/mcollina/autocannon).

The benchmark endpoint was:

```http
GET /api/v1/search?query=Node.js%20event%20loop&page=1&limit=10
```

Each test ran for approximately 30 seconds.

The primary measurements were:

- Requests per second (RPS)
- Average latency
- p50 latency
- p99 latency

### 4.1 Concurrency Scaling

The following results were collected during the initial performance experiments.

| Concurrency |      RPS | Avg Latency | p99 Latency |
| ----------: | -------: | ----------: | ----------: |
|          10 | 2,259.54 |     3.93 ms |       11 ms |
|          25 | 2,387.70 |     9.98 ms |       22 ms |
|          50 | 2,688.20 |    18.11 ms |       38 ms |

The 10-connection result shown here was the Frequency run. The 25- and 50-connection results were single runs.

**Important:** The active ranking algorithm was not recorded for the 25- and 50-connection runs. These results should be treated as preliminary scaling observations rather than controlled algorithm comparisons.

### 4.2 Repeated Tests at 50 Connections

Three additional runs were conducted with Redis caching enabled.

| Metric      |    Run 1 |    Run 2 |    Run 3 |   Median |
| ----------- | -------: | -------: | -------: | -------: |
| RPS         | 2,002.47 | 2,304.54 | 2,352.04 | 2,304.54 |
| Avg Latency | 24.50 ms | 21.21 ms | 20.78 ms | 21.21 ms |
| p50         |    22 ms |    20 ms |    20 ms |    20 ms |
| p97.5       |    41 ms |    29 ms |    28 ms |    29 ms |
| p99         |    54 ms |    33 ms |    32 ms |    33 ms |

The median values are more representative than selecting the best individual run.

### 4.3 Redis Caching Comparison

To understand the effect of caching, additional experiments were performed with Redis enabled and disabled.

Three runs were collected for each configuration.

#### Redis Enabled

| Metric      |    Run 1 |    Run 2 |    Run 3 |       Median |
| ----------- | -------: | -------: | -------: | -----------: |
| RPS         | 2,002.47 | 2,304.54 | 2,352.04 | **2,304.54** |
| Avg Latency | 24.50 ms | 21.21 ms | 20.78 ms | **21.21 ms** |
| p50         |    22 ms |    20 ms |    20 ms |    **20 ms** |
| p99         |    54 ms |    33 ms |    32 ms |    **33 ms** |

#### Redis Disabled

| Metric      |      Run 1 |     Run 2 |     Run 3 |        Median |
| ----------- | ---------: | --------: | --------: | ------------: |
| RPS         |      49.34 |     50.17 |     52.07 |     **50.17** |
| Avg Latency | 1002.46 ms | 984.95 ms | 950.39 ms | **984.95 ms** |
| p50         |     929 ms |    921 ms |    891 ms |    **921 ms** |
| p99         |    4444 ms |   4122 ms |   3986 ms |   **4122 ms** |

#### Comparison

| Metric             | Redis Enabled | Redis Disabled |
| ------------------ | ------------: | -------------: |
| Median RPS         |      2,304.54 |          50.17 |
| Median Avg Latency |      21.21 ms |      984.95 ms |
| Median p50         |         20 ms |         921 ms |
| Median p99         |         33 ms |       4,122 ms |

Under this repeated-query workload, Redis caching increased observed throughput by approximately **45.9×**.

Average latency was approximately **46.4× lower** with Redis enabled.

These results demonstrate the benefit of caching repeated identical search requests. They do not represent the performance of arbitrary unique queries.

### 4.4 Cold Cache Observation

An additional run was performed after clearing the cache.

| Metric          | Cold-Cache Run |
| --------------- | -------------: |
| RPS             |       1,977.90 |
| Average Latency |       24.80 ms |
| p50             |          22 ms |
| p97.5           |          40 ms |
| p99             |          47 ms |

This was a 30-second test, so it should not be interpreted as a sustained cold-cache benchmark.

The first request misses the cache and populates it. Subsequent requests can hit the newly populated cache.

Therefore, this result represents a mixed workload dominated by cache hits rather than 30 seconds of uncached searches.

### 4.5 Performance Interpretation

The experiments show two distinct performance characteristics:

**With Redis caching:**

- Repeated identical queries are served much faster.
- Throughput is substantially higher.
- Response latency is considerably lower.

**Without Redis caching:**

- Search requests execute the underlying search pipeline.
- Throughput drops significantly.
- Latency increases under concurrent load.

This indicates that executing the full search pipeline is substantially more expensive than returning a cached response.

The uncached search pipeline requires further profiling to identify the individual costs of PostgreSQL queries, ranking calculations, and connection-pool waiting.

---

# 5. Engineering Optimizations

Several optimizations were implemented to improve crawling, indexing, and search performance.

## 5.1 PostgreSQL Indexing

Database indexes were introduced to improve frequently executed queries.

One important index supports pending URL selection:

```sql
CREATE INDEX idx_urls_pending_job_depth
ON urls (crawl_job_id, depth, id)
WHERE status = 'PENDING';
```

This is a partial index, meaning it only stores entries for URLs whose status is `PENDING`.

**Observed result:**

| Measurement                     |  Before |   After |
| ------------------------------- | ------: | ------: |
| Pending URL selection component | ~7.6 ms | ~0.3 ms |

However, the complete query latency remained approximately the same in the measurements taken.

The improvement therefore applies to the measured selection component, not necessarily the entire crawling query.

Additional indexing work includes indexes supporting document-term lookups.

## 5.2 Batched Document Insertion

Instead of inserting every crawled document individually, NovaSearch uses a document batcher.

The current configuration is:

| Setting        |       Value |
| -------------- | ----------: |
| Batch size     | 5 documents |
| Flush interval |      100 ms |

Multiple documents are inserted using PostgreSQL's `UNNEST` functionality with parallel arrays.

This reduces the number of individual insertion operations and database round trips.

## 5.3 Reduced Database Round Trips

Search-related database operations were optimized to avoid unnecessary repeated queries.

Important improvements include:

- Moving ranking, sorting, counting, and pagination into PostgreSQL.
- Fetching only the requested page of document details.
- Reducing database round trips in TF-IDF retrieval.
- Using database-side operations instead of unnecessarily transferring intermediate data to Node.js.

These changes reduce unnecessary application-side processing and database communication.

## 5.4 Concurrent Crawling

The crawler supports concurrent URL processing.

The configured concurrency is:

```env
CRAWLER_CONCURRENCY=5
```

PostgreSQL's `FOR UPDATE SKIP LOCKED` is used when claiming URLs.

This allows multiple workers to claim different pending URLs without repeatedly processing the same records.

The worker also uses an atomic job-claiming operation to prevent multiple worker instances from claiming the same pending crawl job.

## 5.5 BM25 Document-Length Optimization

BM25 requires document-length information during ranking.

Instead of recalculating document lengths repeatedly, NovaSearch stores document length in:

```sql
documents.document_length
```

The value is maintained during indexing.

A database migration also backfills document lengths for existing documents.

This avoids repeatedly deriving document lengths during search execution.

## 5.6 Redis Search Caching

Redis implements a cache-aside strategy for search responses.

The current cache configuration uses:

| Setting           | Value                                             |
| ----------------- | ------------------------------------------------- |
| Cache strategy    | Cache-aside                                       |
| TTL               | 300 seconds                                       |
| Cache key pattern | `search:${page}:${limit}:${normalizeText(query)}` |

The general request flow is:

```mermaid
flowchart TD
    A["Search Request"] --> B["Check Redis"]
    B --> C{"Cache Hit?"}
    C -->|Yes| D["Return Cached Response"]
    C -->|No| E["Execute Search"]
    E --> F["Store Response in Redis"]
    F --> G["Return Search Results"]
```

The repeated-query benchmark demonstrates a substantial performance improvement when cached responses are available.

**Important implementation consideration:** The current cache key does not include the ranking algorithm. If the active ranking algorithm changes, the cache should be invalidated or the algorithm should be included in the cache key to prevent returning results generated by another algorithm.

---

# 6. Limitations & Future Improvements

The current benchmarks provide a useful baseline, but several areas require further testing.

### 6.1 Search Relevance

- Manually judge document relevance for the 12 test queries.
- Calculate Precision@10, pooled Recall@10, MRR, and nDCG@10.
- Improve documentation coverage for Redis caching, PostgreSQL indexing, and connection pooling.
- Investigate extraction artifacts and irrelevant documents appearing in search results.

### 6.2 Performance

- Repeat concurrency tests at 10, 25, and 50 connections.
- Record the active ranking algorithm for every test.
- Measure warm-cache and uncached performance separately.
- Profile PostgreSQL query execution time.
- Measure connection-pool waiting time.
- Investigate CPU usage during uncached searches.
- Test additional query patterns instead of relying on one repeated query.

### 6.3 Crawling & Indexing

- Measure crawl throughput at different concurrency levels.
- Record successful, failed, and empty-content URLs separately.
- Investigate worker recovery when a process crashes during an active crawl.
- Improve dataset quality and reduce irrelevant discovered URLs.

### 6.4 Benchmark Methodology

Future benchmark reports should include:

- Multiple runs for every configuration.
- Median results rather than best-case results.
- Consistent cache state.
- Consistent dataset and ranking configuration.
- Hardware utilization during testing.
- Error counts and failed requests.

---

## Conclusion

NovaSearch has progressed beyond a basic crawler and search API into a system with document extraction, inverted indexing, multiple ranking algorithms, background workers, concurrent crawling, and Redis caching.

The experiments demonstrate that:

- BM25 performs particularly well on several specialized technical queries, although relevance varies by topic.
- PostgreSQL indexing and reduced database round trips improve important parts of the data-access pipeline.
- Concurrent crawling allows multiple URLs to be processed simultaneously.
- Redis caching substantially improves performance for repeated identical search requests.
- Uncached search performance remains an important area for further profiling and optimization.

The current results establish an initial performance and relevance baseline for future improvements to NovaSearch.

---

_Last updated: December 2026_
