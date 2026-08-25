import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { yoga } from "../../src/server";
import prisma from "../../src/lib/prisma";

describe("Bookmark Manager Integration Tests", () => {
  beforeAll(async () => {
    await prisma.bookmark.deleteMany();
    await prisma.folder.deleteMany();
  });

  afterAll(async () => {
    await prisma.bookmark.deleteMany();
    await prisma.folder.deleteMany();

    await prisma.$disconnect();
  });

  test("creates a folder and bookmark and fetches the bookmark through the folder", async () => {
    const createFolderResponse = await yoga.fetch(
      "http://localhost/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            mutation {
              createFolder(
                input: {
                  name: "Integration Test Folder"
                }
              ) {
                id
                name
              }
            }
          `,
        }),
      },
    );

    expect(createFolderResponse.status).toBe(200);

    const createFolderResult = await createFolderResponse.json();

    expect(createFolderResult.errors).toBeUndefined();
    expect(createFolderResult.data.createFolder.name).toBe(
      "Integration Test Folder",
    );

    const folderId = createFolderResult.data.createFolder.id;

    const createBookmarkResponse = await yoga.fetch(
      "http://localhost/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            mutation {
              createBookmark(
                input: {
                  title: "Integration Test Bookmark"
                  url: "https://example.com"
                  tags: ["testing", "integration"]
                  folderId: "${folderId}"
                }
              ) {
                id
                title
                url
                tags
                folderId
              }
            }
          `,
        }),
      },
    );

    expect(createBookmarkResponse.status).toBe(200);

    const createBookmarkResult = await createBookmarkResponse.json();

    expect(createBookmarkResult.errors).toBeUndefined();

    expect(
      createBookmarkResult.data.createBookmark.title,
    ).toBe("Integration Test Bookmark");

    expect(
      createBookmarkResult.data.createBookmark.url,
    ).toBe("https://example.com");

    expect(
      createBookmarkResult.data.createBookmark.folderId,
    ).toBe(folderId);

    expect(
      createBookmarkResult.data.createBookmark.tags,
    ).toEqual(["testing", "integration"]);

    const folderResponse = await yoga.fetch(
      "http://localhost/graphql",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `
            query {
              folder(id: "${folderId}") {
                id
                name
                bookmarks {
                  id
                  title
                  url
                  tags
                  folderId
                }
              }
            }
          `,
        }),
      },
    );

    expect(folderResponse.status).toBe(200);

    const folderResult = await folderResponse.json();

    expect(folderResult.errors).toBeUndefined();

    const folder = folderResult.data.folder;

    expect(folder.id).toBe(folderId);
    expect(folder.name).toBe("Integration Test Folder");

    expect(folder.bookmarks).toHaveLength(1);

    expect(folder.bookmarks[0].title).toBe(
      "Integration Test Bookmark",
    );

    expect(folder.bookmarks[0].url).toBe(
      "https://example.com",
    );

    expect(folder.bookmarks[0].folderId).toBe(folderId);

    expect(folder.bookmarks[0].tags).toEqual([
      "testing",
      "integration",
    ]);
  });
});