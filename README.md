
# NovaSearch

A custom web search engine built from scratch using TypeScript, Node.js, and PostgreSQL.

## Overview

NovaSearch aims to crawl web pages, process and index their content, and retrieve relevant results based on user search queries.

The project is being developed to understand the fundamentals of search engines, including web crawling, text processing, inverted indexes, and information retrieval.

## Tech Stack

- **Language:** TypeScript
- **Runtime:** Node.js
- **Backend:** Fastify
- **Database:** PostgreSQL
- **Frontend:** React, Vite

## Project Structure

```text
NovaSearch/
├── apps/
│   ├── api/          # Search and crawler API
│   ├── worker/       # Crawling and indexing
│   └── web/          # Frontend application
├── packages/
│   ├── search-engine/ # Search and ranking logic
│   ├── database/      # Database layer
│   └── shared/        # Shared types and utilities
├── docs/              # Project documentation
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL

### Installation

```bash
git clone https://github.com/guptakrish490/NovaSearch.git
cd NovaSearch
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

## Project Status

<em>Currently in initial setup and architecture development.</em>

---

Built as a learning project to explore how search engines work internally.
