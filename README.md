# Bookmark Manager GraphQL API

A small Bookmark Manager backend API built as part of the Product Engineering Intern take-home assignment.

The API allows users to organize bookmarks into folders, search bookmarks by title, move bookmarks between folders, and paginate bookmarks using cursor-based pagination.

## Tech Stack

* Bun
* TypeScript
* GraphQL Yoga
* PostgreSQL
* Prisma
* Docker Compose

## Features

* Create and list folders
* Fetch a folder with its nested bookmarks
* Create, update, delete, and move bookmarks
* Search bookmarks by title
* Cursor-based bookmark pagination
* Input validation and meaningful GraphQL errors
* Prisma migrations
* Unit tests
* Integration test against real PostgreSQL
* Docker Compose PostgreSQL setup

## Project Structure

```text
src/
├── graphql/
│   ├── resolvers.ts
│   ├── schema.graphql
│   └── schema.ts
├── lib/
│   └── prisma.ts
├── server.ts
└── test-db.ts

tests/
├── unit/
└── integration/

prisma/
├── migrations/
└── schema.prisma
```

## Prerequisites

Install the following before running the project:

* Bun
* Docker Desktop

PostgreSQL does not need to be installed separately because it runs through Docker Compose.

## Setup

Clone the repository:

```bash
git clone https://github.com/Senthildhanush/bookmark-manager.git
cd bookmark-manager
```

Install dependencies:

```bash
bun install
```

Create an environment file:

```bash
cp .env.example .env
```

On Windows, create `.env` manually from `.env.example` if the `cp` command is unavailable.

Set the PostgreSQL connection string in `.env`:

```text
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/bookmark_manager"
```

Start PostgreSQL:

```bash
docker compose up -d
```

Generate the Prisma client:

```bash
bun run db:generate
```

Apply the Prisma migrations:

```bash
bun run db:migrate
```

Start the development server:

```bash
bun run dev
```

The GraphQL API will be available at:

```text
http://localhost:4000/graphql
```

## Database

PostgreSQL runs locally using Docker Compose.

Prisma is used as the ORM and database access layer.

Database schema changes are managed through Prisma migrations. Migrations are generated using Prisma's migration tooling rather than manually written migration files.

To check migration status:

```bash
bunx prisma migrate status
```

## Testing

Run the complete test suite:

```bash
bun test
```

Run TypeScript type checking:

```bash
bun run typecheck
```

The project contains:

### Unit Tests

Unit tests verify resolver behavior and validation paths independently of the real database.

### Integration Test

The integration test uses GraphQL Yoga and the real PostgreSQL database running through Docker.

It verifies that a folder and bookmark can be created and that a folder can subsequently return its nested bookmarks.

This ensures that the GraphQL layer, resolvers, Prisma, and PostgreSQL work together correctly.

The integration test uses the PostgreSQL database configured through `DATABASE_URL` and requires the Docker Compose PostgreSQL container to be running.

## GraphQL API

### Queries

#### Get all folders

```graphql
query {
  folders {
    id
    name
    createdAt
  }
}
```

#### Get a folder with bookmarks

```graphql
query {
  folder(id: "1") {
    id
    name
    createdAt
    bookmarks {
      id
      title
      url
      tags
      folderId
      createdAt
    }
  }
}
```

#### Search and paginate bookmarks

```graphql
query {
  bookmarks(
    search: "google"
    take: 10
  ) {
    items {
      id
      title
      url
      tags
      folderId
      createdAt
    }
    nextCursor
  }
}
```

To fetch the next page, pass the returned `nextCursor` as the `cursor` argument.

## Mutations

The API supports:

* `createFolder`
* `createBookmark`
* `updateBookmark`
* `deleteBookmark`
* `moveBookmark`

Example:

```graphql
mutation {
  createFolder(
    input: {
      name: "Development"
    }
  ) {
    id
    name
  }
}
```

Example bookmark creation:

```graphql
mutation {
  createBookmark(
    input: {
      title: "GraphQL Documentation"
      url: "https://graphql.org"
      tags: ["graphql", "api"]
      folderId: "1"
    }
  ) {
    id
    title
    url
    tags
    folderId
  }
}
```

## Validation and Error Handling

Bookmark titles cannot be empty or whitespace-only.

Bookmark URLs are validated using the standard URL parser and must use either HTTP or HTTPS.

The API also handles cases such as:

* Invalid bookmark IDs
* Invalid folder IDs
* Bookmark not found
* Folder not found
* Attempting to move a bookmark to a non-existent folder
* Invalid pagination parameters

Validation and domain errors are returned as meaningful GraphQL errors with appropriate error codes such as `BAD_USER_INPUT` and `NOT_FOUND`.

## Cursor Pagination

The `bookmarks` query uses the bookmark ID as the cursor and orders bookmarks by ascending ID.

The resolver requests one additional record using `take + 1`. The extra record is used to determine whether another page exists.

Only the requested number of records is returned. When another page exists, the ID of the last returned bookmark is returned as `nextCursor`.

The client can use that value as the `cursor` in the next request.

## Design Decisions

The implementation intentionally keeps the application small and focused on the requirements of the assignment.

GraphQL schema definitions are maintained separately in a `.graphql` file, while resolver implementations are kept in TypeScript.

Prisma is responsible for database access and PostgreSQL is used as the persistent data store.

The implementation avoids authentication, caching, Redis, complex search infrastructure, and other features that were outside the requested scope.

## How I'd Extend This

If the application grew into a larger production system, I would consider:

* Authentication and authorization
* Role-based access control where appropriate
* PostgreSQL full-text search or a dedicated search service for more advanced search
* Caching for frequently accessed data
* Structured logging and observability
* Rate limiting
* API versioning
* Database indexing and query optimization
* Horizontal application scaling

These features are intentionally not implemented because they are outside the scope of this assignment.

## Author

Valarmathi
