import { describe, expect, mock, test } from "bun:test";


const mockFolderCreate = mock();
const mockFolderFindUnique = mock();
const mockFolderFindMany = mock();
const mockFolderDelete = mock();


const mockBookmarkCreate = mock();
const mockBookmarkFindMany = mock();
const mockBookmarkFindUnique = mock();
const mockBookmarkUpdate = mock();
const mockBookmarkDelete = mock();


mock.module("../../src/lib/prisma", () => ({
  default: {
    folder: {
      create: mockFolderCreate,
      findUnique: mockFolderFindUnique,
      findMany: mockFolderFindMany,
      delete: mockFolderDelete,
    },
    bookmark: {
      create: mockBookmarkCreate,
      findMany: mockBookmarkFindMany,
      findUnique: mockBookmarkFindUnique,
      update: mockBookmarkUpdate,
      delete: mockBookmarkDelete,
    },
  },
}));


const { resolvers } = await import("../../src/graphql/resolvers");

describe("createFolder resolver", () => {
  test("should create and return a folder", async () => {
    const fakeFolder = {
      id: 1,
      name: "Development",
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    };

    mockFolderCreate.mockResolvedValue(fakeFolder);

    const result = await resolvers.Mutation.createFolder(
      {},
      {
        input: {
          name: "Development",
        },
      },
    );

    expect(result).toEqual(fakeFolder);
  });
});

describe("createBookmark resolver", () => {
  test("should create and return a bookmark", async () => {
    const fakeFolder = {
      id: 1,
      name: "Development",
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    };

    const fakeBookmark = {
      id: 1,
      title: "GraphQL Documentation",
      url: "https://graphql.org",
      tags: ["graphql", "documentation"],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:05:00.000Z"),
    };

    mockFolderFindUnique.mockResolvedValue(fakeFolder);
    mockBookmarkCreate.mockResolvedValue(fakeBookmark);

    const result = await resolvers.Mutation.createBookmark(
      {},
      {
        input: {
          title: "GraphQL Documentation",
          url: "https://graphql.org",
          tags: ["graphql", "documentation"],
          folderId: "1",
        },
      },
    );

    expect(result).toEqual(fakeBookmark);
  });
});

describe("folders resolver", () => {
  test("should return folders ordered by newest first", async () => {
    const fakeFolders = [
      {
        id: 2,
        name: "Work",
        createdAt: new Date("2026-08-25T11:00:00.000Z"),
      },
      {
        id: 1,
        name: "Development",
        createdAt: new Date("2026-08-25T10:00:00.000Z"),
      },
    ];

    mockFolderFindMany.mockResolvedValue(fakeFolders);

    const result = await resolvers.Query.folders();

    expect(result).toEqual(fakeFolders);

    expect(mockFolderFindMany).toHaveBeenCalledWith({
      orderBy: {
        createdAt: "desc",
      },
    });
  });
});

describe("folder resolver", () => {
  test("should return a folder with its bookmarks", async () => {
    const fakeFolder = {
      id: 1,
      name: "Development",
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
      bookmarks: [
        {
          id: 1,
          title: "GraphQL Documentation",
          url: "https://graphql.org",
          tags: ["graphql", "documentation"],
          folderId: 1,
          createdAt: new Date("2026-08-25T10:05:00.000Z"),
        },
      ],
    };

    mockFolderFindUnique.mockResolvedValue(fakeFolder);

    const result = await resolvers.Query.folder(
      {},
      {
        id: "1",
      },
    );

    expect(result).toEqual(fakeFolder);

    expect(mockFolderFindUnique).toHaveBeenCalledWith({
      where: {
        id: 1,
      },
      include: {
        bookmarks: true,
      },
    });
  });
});

describe("bookmarks resolver", () => {
  test("should return bookmarks with the default pagination", async () => {
    const fakeBookmarks = [
      {
        id: 1,
        title: "GraphQL Documentation",
        url: "https://graphql.org",
        tags: ["graphql"],
        folderId: 1,
        createdAt: new Date("2026-08-25T10:05:00.000Z"),
      },
      {
        id: 2,
        title: "Prisma Documentation",
        url: "https://prisma.io",
        tags: ["prisma"],
        folderId: 1,
        createdAt: new Date("2026-08-25T10:10:00.000Z"),
      },
    ];

    mockBookmarkFindMany.mockResolvedValue(fakeBookmarks);

    const result = await resolvers.Query.bookmarks(
      {},
      {},
    );

    expect(result).toEqual({
      items: fakeBookmarks,
      nextCursor: null,
    });

    expect(mockBookmarkFindMany).toHaveBeenCalledWith({
      where: {},
      orderBy: {
        id: "asc",
      },
      take: 11,
    });
  });
});

test("should return nextCursor when more bookmarks are available", async () => {
  const fakeBookmarks = [
    {
      id: 1,
      title: "Bookmark 1",
      url: "https://example.com/1",
      tags: [],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    },
    {
      id: 2,
      title: "Bookmark 2",
      url: "https://example.com/2",
      tags: [],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:01:00.000Z"),
    },
    {
      id: 3,
      title: "Bookmark 3",
      url: "https://example.com/3",
      tags: [],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:02:00.000Z"),
    },
  ];

  mockBookmarkFindMany.mockResolvedValue(fakeBookmarks);

  const result = await resolvers.Query.bookmarks(
    {},
    {
      take: 2,
    },
  );

  expect(result).toEqual({
    items: fakeBookmarks.slice(0, 2),
    nextCursor: "2",
  });

  expect(mockBookmarkFindMany).toHaveBeenCalledWith({
    where: {},
    orderBy: {
      id: "asc",
    },
    take: 3,
  });
});

test("should use cursor for the next page", async () => {
  const fakeBookmarks = [
    {
      id: 3,
      title: "Bookmark 3",
      url: "https://example.com/3",
      tags: [],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:02:00.000Z"),
    },
    {
      id: 4,
      title: "Bookmark 4",
      url: "https://example.com/4",
      tags: [],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:03:00.000Z"),
    },
  ];

  mockBookmarkFindMany.mockResolvedValue(fakeBookmarks);

  const result = await resolvers.Query.bookmarks(
    {},
    {
      take: 2,
      cursor: "2",
    },
  );

  expect(result).toEqual({
    items: fakeBookmarks,
    nextCursor: null,
  });

  expect(mockBookmarkFindMany).toHaveBeenCalledWith({
    where: {},
    orderBy: {
      id: "asc",
    },
    take: 3,
    cursor: {
      id: 2,
    },
    skip: 1,
  });
});

describe("bookmarks resolver validation", () => {
  test("should reject an invalid folder ID", async () => {
    await expect(
      resolvers.Query.bookmarks(
        {},
        {
          folderId: "abc",
        },
      ),
    ).rejects.toThrow("Folder ID must be a valid number");
  });

  test("should reject an invalid take", async () => {
    await expect(
      resolvers.Query.bookmarks(
        {},
        {
          take: 0,
        },
      ),
    ).rejects.toThrow("Take must be a positive integer");
  });

  test("should reject an invalid cursor", async () => {
    await expect(
      resolvers.Query.bookmarks(
        {},
        {
          cursor: "abc",
        },
      ),
    ).rejects.toThrow("Cursor must be a valid bookmark ID");
  });
});

describe("createBookmark resolver validation", () => {
  test("should reject an empty bookmark title", async () => {
    await expect(
      resolvers.Mutation.createBookmark(
        {},
        {
          input: {
            title: "   ",
            url: "https://graphql.org",
            tags: ["graphql"],
            folderId: "1",
          },
        },
      ),
    ).rejects.toThrow("Bookmark title cannot be empty");
  });

  test("should reject an invalid bookmark URL", async () => {
    await expect(
      resolvers.Mutation.createBookmark(
        {},
        {
          input: {
            title: "GraphQL Documentation",
            url: "not-a-url",
            tags: ["graphql"],
            folderId: "1",
          },
        },
      ),
    ).rejects.toThrow("Bookmark URL must be a valid URL");
  });

  test("should reject non-HTTP/HTTPS bookmark URLs", async () => {
    await expect(
      resolvers.Mutation.createBookmark(
        {},
        {
          input: {
            title: "Example",
            url: "ftp://example.com",
            tags: [],
            folderId: "1",
          },
        },
      ),
    ).rejects.toThrow("Bookmark URL must use HTTP or HTTPS");
  });

  test("should reject an invalid folder ID", async () => {
    await expect(
      resolvers.Mutation.createBookmark(
        {},
        {
          input: {
            title: "GraphQL Documentation",
            url: "https://graphql.org",
            tags: ["graphql"],
            folderId: "abc",
          },
        },
      ),
    ).rejects.toThrow("Folder ID must be a valid number");
  });

  test("should reject when the folder does not exist", async () => {
    mockFolderFindUnique.mockResolvedValue(null);

    await expect(
      resolvers.Mutation.createBookmark(
        {},
        {
          input: {
            title: "GraphQL Documentation",
            url: "https://graphql.org",
            tags: ["graphql"],
            folderId: "999",
          },
        },
      ),
    ).rejects.toThrow("Folder not found");
  });
});


describe("updateBookmark resolver", () => {
  test("should update and return a bookmark", async () => {
    const existingBookmark = {
      id: 1,
      title: "Old Title",
      url: "https://example.com",
      tags: ["old"],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    };

    const updatedBookmark = {
      id: 1,
      title: "New Title",
      url: "https://graphql.org",
      tags: ["graphql"],
      folderId: 1,
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    };

    mockBookmarkFindUnique.mockResolvedValue(existingBookmark);
    mockBookmarkUpdate.mockResolvedValue(updatedBookmark);

    const result = await resolvers.Mutation.updateBookmark(
      {},
      {
        id: "1",
        input: {
          title: "New Title",
          url: "https://graphql.org",
          tags: ["graphql"],
        },
      },
    );

    expect(result).toEqual(updatedBookmark);
    expect(mockBookmarkUpdate).toHaveBeenCalledWith({
      where: {
        id: 1,
      },
      data: {
        title: "New Title",
        url: "https://graphql.org",
        tags: ["graphql"],
      },
    });
  });
});


describe("updateBookmark resolver validation", () => {
  test("should reject an invalid bookmark ID", async () => {
    await expect(
      resolvers.Mutation.updateBookmark(
        {},
        {
          id: "abc",
          input: {
            title: "Updated Title",
            url: "https://example.com",
          },
        },
      ),
    ).rejects.toMatchObject({
      message: "Bookmark ID must be a valid number",
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  });

  test("should reject when the bookmark does not exist", async () => {
    mockBookmarkFindUnique.mockResolvedValue(null);

    await expect(
      resolvers.Mutation.updateBookmark(
        {},
        {
          id: "999",
          input: {
            title: "Updated Title",
            url: "https://example.com",
          },
        },
      ),
    ).rejects.toMatchObject({
      message: "Bookmark not found",
      extensions: {
        code: "NOT_FOUND",
      },
    });
  });

 test("should reject an invalid bookmark URL", async () => {
  const existingBookmark = {
    id: 1,
    title: "Original Title",
    url: "https://example.com",
    tags: ["test"],
    folderId: 1,
    createdAt: new Date("2026-08-25T10:00:00.000Z"),
  };

  mockBookmarkFindUnique.mockResolvedValue(existingBookmark);

  await expect(
    resolvers.Mutation.updateBookmark(
      {},
      {
        id: "1",
        input: {
          title: "Updated Title",
          url: "not-a-valid-url",
        },
      },
    ),
  ).rejects.toMatchObject({
    message: "Bookmark URL must be a valid URL",
    extensions: {
      code: "BAD_USER_INPUT",
    },
  });
});

  test("should reject non-HTTP/HTTPS bookmark URLs", async () => {
  const existingBookmark = {
    id: 1,
    title: "Original Title",
    url: "https://example.com",
    tags: ["test"],
    folderId: 1,
    createdAt: new Date("2026-08-25T10:00:00.000Z"),
  };

  mockBookmarkFindUnique.mockResolvedValue(existingBookmark);

  await expect(
    resolvers.Mutation.updateBookmark(
      {},
      {
        id: "1",
        input: {
          title: "Updated Title",
          url: "ftp://example.com",
        },
      },
    ),
  ).rejects.toMatchObject({
    message: "Bookmark URL must use HTTP or HTTPS",
    extensions: {
      code: "BAD_USER_INPUT",
    },
  });
});
});

  describe("deleteBookmark resolver", () => {
   test("should delete and return true", async () => {
  const fakeBookmark = {
    id: 1,
    title: "GraphQL Documentation",
    url: "https://graphql.org",
    tags: ["graphql", "documentation"],
    folderId: 1,
    createdAt: new Date("2026-08-25T10:05:00.000Z"),
  };

  mockBookmarkFindUnique.mockResolvedValue(fakeBookmark);
  mockBookmarkDelete.mockResolvedValue(fakeBookmark);

  const result = await resolvers.Mutation.deleteBookmark(
    {},
    {
      id: "1",
    },
  );

  expect(result).toBe(true);
});
})

describe("deleteBookmark resolver validation", () => {
  test("should reject an invalid bookmark ID", async () => {
    await expect(
      resolvers.Mutation.deleteBookmark(
        {},
        {
          id: "abc",
        },
      ),
    ).rejects.toMatchObject({
      message: "Bookmark ID must be a valid number",
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  });

  test("should reject when the bookmark does not exist", async () => {
    mockBookmarkFindUnique.mockResolvedValue(null);

    await expect(
      resolvers.Mutation.deleteBookmark(
        {},
        {
          id: "999",
        },
      ),
    ).rejects.toMatchObject({
      message: "Bookmark not found",
      extensions: {
        code: "NOT_FOUND",
      },
    });
  });
});

describe("deleteFolder resolver", () => {
  test("should delete and return true", async () => {
    const fakeFolder = {
      id: 1,
      name: "Development",
      createdAt: new Date("2026-08-25T10:00:00.000Z"),
    };

    mockFolderFindUnique.mockResolvedValue(fakeFolder);
    mockFolderDelete.mockResolvedValue(fakeFolder);

    const result = await resolvers.Mutation.deleteFolder(
      {},
      {
        id: "1",
      },
    );

    expect(result).toBe(true);
  });
});


describe("deleteFolder resolver validation", () => {
  test("should reject an invalid folder ID", async () => {
    await expect(
      resolvers.Mutation.deleteFolder(
        {},
        {
          id: "abc",
        },
      ),
    ).rejects.toMatchObject({
      message: "Folder ID must be a valid number",
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  });

  test("should reject when the folder does not exist", async () => {
    mockFolderFindUnique.mockResolvedValue(null);

    await expect(
      resolvers.Mutation.deleteFolder(
        {},
        {
          id: "999",
        },
      ),
    ).rejects.toMatchObject({
      message: "Folder not found",
      extensions: {
        code: "NOT_FOUND",
      },
    });
  });
});