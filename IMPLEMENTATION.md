# Bookmark Manager — Implementation Walkthrough

## 1. Overview

This project implements a Bookmark Manager GraphQL API as part of the Product Engineering Intern take-home assignment.

The API allows users to:

- Create and list folders
- Create, update, delete, and move bookmarks
- Fetch a folder with its nested bookmarks
- Search bookmarks by title
- Filter bookmarks by folder
- Paginate bookmarks using cursor-based pagination

The implementation uses Bun, TypeScript, GraphQL Yoga, PostgreSQL, Prisma, and Docker Compose.

The implementation was intentionally kept small and focused on the requirements of the assignment rather than adding unnecessary infrastructure.

---

## 2. Project Structure

The project is organized into a small number of focused areas:

- `src/graphql/schema.graphql` — GraphQL schema definitions
- `src/graphql/resolvers.ts` — GraphQL resolver implementations
- `src/graphql/schema.ts` — executable GraphQL schema setup
- `src/lib/prisma.ts` — Prisma client configuration
- `src/server.ts` — Bun and GraphQL Yoga server
- `prisma/schema.prisma` — database models and relationships
- `prisma/migrations/` — Prisma-generated database migrations
- `tests/unit/` — resolver unit tests
- `tests/integration/` — PostgreSQL integration test
- `docker-compose.yml` — local PostgreSQL setup

I kept the structure intentionally simple because this is a small API and the assignment specifically asks to avoid over-engineering.

---

## 3. Database Design

The application uses PostgreSQL with Prisma.

There are two main models:

### Folder

A folder contains:

- `id`
- `name`
- `createdAt`

### Bookmark

A bookmark contains:

- `id`
- `title`
- `url`
- `tags`
- `folderId`
- `createdAt`

A bookmark belongs to one folder, while a folder can contain multiple bookmarks.

Prisma migrations are used to manage database schema changes.

PostgreSQL runs locally through Docker Compose so that a developer does not need to install PostgreSQL separately.

---

## 4. GraphQL API Design

The GraphQL API uses GraphQL Yoga with a schema-first approach.

The GraphQL schema is defined separately in:

`src/graphql/schema.graphql`

The resolvers are implemented separately in:

`src/graphql/resolvers.ts`

### Queries

The API provides:

- `folders` — returns all folders
- `folder(id)` — returns a folder with its nested bookmarks
- `bookmarks(folderId?, search?, take?, cursor?)` — retrieves bookmarks with optional filtering, search, and pagination

### Mutations

The API provides:

- `createFolder`
- `createBookmark`
- `updateBookmark`
- `deleteBookmark`
- `moveBookmark`

The `moveBookmark` mutation updates the bookmark's `folderId` after verifying that both the bookmark and destination folder exist.

---

## 5. Validation and Error Handling

Input validation is performed inside the GraphQL resolver layer.

Bookmark titles are trimmed and empty or whitespace-only titles are rejected.

Bookmark URLs are validated using the standard JavaScript `URL` parser.

Only HTTP and HTTPS URLs are accepted.

The API also handles cases such as:

- Invalid bookmark IDs
- Invalid folder IDs
- Bookmark not found
- Folder not found
- Moving a bookmark to a non-existent folder
- Invalid pagination parameters

GraphQL errors use meaningful messages and error codes such as:

- `BAD_USER_INPUT`
- `NOT_FOUND`

This prevents expected validation and domain errors from becoming generic server errors.

---

## 6. Cursor-Based Pagination

The `bookmarks` query implements cursor-based pagination using the bookmark ID as the cursor.

Bookmarks are ordered by ascending ID.

For a requested page size of `take`, the resolver requests:

`take + 1`

records.

The additional record is used to determine whether another page exists.

If another page exists:

1. Only the first `take` records are returned.
2. The ID of the last returned bookmark is returned as `nextCursor`.
3. The client can pass that cursor into the next request.

This allows pagination to continue across multiple requests instead of returning a fixed subset of records.

---

## 7. Testing

The project contains both unit and integration tests.

### Unit Tests

The unit tests verify resolver behavior independently of the real PostgreSQL database.

They cover successful operations such as:

- Creating folders
- Creating bookmarks
- Fetching folders
- Bookmark pagination
- Updating bookmarks
- Deleting bookmarks
- Moving bookmarks

Validation and error paths are also tested, including:

- Invalid IDs
- Invalid pagination parameters
- Empty bookmark titles
- Invalid URLs
- Non-HTTP/HTTPS URLs
- Missing folders
- Missing bookmarks

### Integration Test

The project also contains an integration test that uses the real PostgreSQL database running through Docker Compose.

The test verifies that:

1. A folder can be created.
2. A bookmark can be created inside the folder.
3. The folder can subsequently return its nested bookmark.

This verifies that GraphQL Yoga, the resolvers, Prisma, and PostgreSQL work together successfully rather than relying entirely on mocked database calls.

---

## 8. TypeScript and Code Quality

TypeScript strict mode is enabled.

The implementation avoids `any` and uses explicit types for resolver arguments and database-related operations where appropriate.

Type checking can be run with:

```bash
bun run typecheck