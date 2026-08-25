import { GraphQLError } from "graphql";
import prisma from "../lib/prisma";

export const resolvers = {
  Query: {
    folders: async () => {
      return prisma.folder.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });
    },

    folder: async (
      _: unknown,
      args: { id: string },
    ) => {
      const folderId = Number(args.id);

      return prisma.folder.findUnique({
        where: {
          id: folderId,
        },
        include:{
          bookmarks: true,
        },
      });
    },

    bookmarks: async (
        _: unknown,
             args: {
                    folderId?: string;
                    search?: string;
                    take?: number;
                    cursor?: string;
                  },
                ) => {
  const where: {
    folderId?: number;
    title?: {
      contains: string;
      mode: "insensitive";
    };
  } = {};

  if (args.folderId !== undefined) {
    const folderId = Number(args.folderId);

    if (!Number.isInteger(folderId)) {
      throw new GraphQLError(
        "Folder ID must be a valid number",
        {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        },
      );
    }

    where.folderId = folderId;
  }

  if (args.search !== undefined) {
    const search = args.search.trim();

    if (search) {
      where.title = {
        contains: search,
        mode: "insensitive",
      };
    }
  }

  const take = args.take ?? 10;

  if (!Number.isInteger(take) || take <= 0) {
    throw new GraphQLError(
      "Take must be a positive integer",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  let cursorId: number | undefined;

  if (args.cursor !== undefined) {
    cursorId = Number(args.cursor);

    if (!Number.isInteger(cursorId)) {
      throw new GraphQLError(
        "Cursor must be a valid bookmark ID",
        {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        },
      );
    }
  }

  const bookmarks = await prisma.bookmark.findMany({
    where,
    orderBy: {
      id: "asc",
    },
    take: take + 1,
    ...(cursorId !== undefined
      ? {
          cursor: {
            id: cursorId,
          },
          skip: 1,
        }
      : {}),
  });

  const hasNextPage = bookmarks.length > take;

  const items = hasNextPage
    ? bookmarks.slice(0, take)
    : bookmarks;

  let nextCursor: string | null = null;

   if (hasNextPage) {
       const lastItem = items[items.length - 1];

   if (lastItem !== undefined) {
    nextCursor = String(lastItem.id);
    }
   }

  return {
    items,
    nextCursor,
  };
},
  },


Mutation: {
  createFolder: async (
    _: unknown,
    args: { input: { name: string } },
  ) => {
    return prisma.folder.create({
      data: {
        name: args.input.name,
      },
    });
  },
   
  createBookmark: async (
  _: unknown,
  args: {
    input: {
      title: string;
      url: string;
      tags: string[];
      folderId: string;
    };
  },
   ) => {
     const title = args.input.title.trim();

     if (!title) {
        throw new GraphQLError("Bookmark title cannot be empty", {
        extensions: {
             code: "BAD_USER_INPUT",
            },
         });
      }

     let parsedUrl: URL;

     try {
       parsedUrl = new URL(args.input.url);
     } 
     catch {
         throw new GraphQLError("Bookmark URL must be a valid URL", {
         extensions: {
         code: "BAD_USER_INPUT",
         },
         });
       }

     if (
      parsedUrl.protocol !== "http:" &&
      parsedUrl.protocol !== "https:"
      ) {
         throw new GraphQLError("Bookmark URL must use HTTP or HTTPS",
             {
               extensions: {
               code: "BAD_USER_INPUT",
                },
             },
            );
        }

  const folderId = Number(args.input.folderId);

   if (!Number.isInteger(folderId)) {
       throw new GraphQLError("Folder ID must be a valid number", {
           extensions: {
           code: "BAD_USER_INPUT",
          },
        });
    }

  const folder = await prisma.folder.findUnique({
    where: {
      id: folderId,
    },
  });

  if (!folder) {
  throw new GraphQLError("Folder not found", {
    extensions: {
      code: "NOT_FOUND",
    },
   });
  }

  return prisma.bookmark.create({
    data: {
      title,
      url: args.input.url,
      tags: args.input.tags,
      folderId,
    },
  });
  },

  updateBookmark: async (
      _: unknown,
    args: {
       id: string;
       input: {
        title?: string;
        url?: string;
        tags?: string[];
        };
      },
  ) => {
  const bookmarkId = Number(args.id);

  if (!Number.isInteger(bookmarkId)) {
    throw new GraphQLError("Bookmark ID must be a valid number", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  const bookmark = await prisma.bookmark.findUnique({
    where: {
      id: bookmarkId,
    },
  });

  if (!bookmark) {
    throw new GraphQLError("Bookmark not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  const data: {
    title?: string;
    url?: string;
    tags?: string[];
  } = {};

  if (args.input.title !== undefined) {
    const title = args.input.title.trim();

    if (!title) {
      throw new GraphQLError("Bookmark title cannot be empty", {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      });
    }

    data.title = title;
  }

  if (args.input.url !== undefined) {
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(args.input.url);
    } catch {
      throw new GraphQLError(
        "Bookmark URL must be a valid URL",
        {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        },
      );
    }

    if (
      parsedUrl.protocol !== "http:" &&
      parsedUrl.protocol !== "https:"
    ) {
      throw new GraphQLError(
        "Bookmark URL must use HTTP or HTTPS",
        {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        },
      );
    }

    data.url = args.input.url;
  }

  if (args.input.tags !== undefined) {
    data.tags = args.input.tags;
  }

  return prisma.bookmark.update({
    where: {
      id: bookmarkId,
    },
    data,
  });
  },

  deleteBookmark: async (
         _: unknown,
            args: { id: string },
        ) => {
  const bookmarkId = Number(args.id);

  if (!Number.isInteger(bookmarkId)) {
    throw new GraphQLError(
      "Bookmark ID must be a valid number",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  const bookmark = await prisma.bookmark.findUnique({
    where: {
      id: bookmarkId,
    },
  });

  if (!bookmark) {
    throw new GraphQLError("Bookmark not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  await prisma.bookmark.delete({
    where: {
      id: bookmarkId,
    },
  });

  return true;
 },

   moveBookmark: async (
       _: unknown,
        args: {
            id: string;
            folderId: string;
          },
    ) => {
  const bookmarkId = Number(args.id);
  const folderId = Number(args.folderId);

  if (!Number.isInteger(bookmarkId)) {
    throw new GraphQLError(
      "Bookmark ID must be a valid number",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  if (!Number.isInteger(folderId)) {
    throw new GraphQLError(
      "Folder ID must be a valid number",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  const bookmark = await prisma.bookmark.findUnique({
    where: {
      id: bookmarkId,
    },
  });

  if (!bookmark) {
    throw new GraphQLError("Bookmark not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  const folder = await prisma.folder.findUnique({
    where: {
      id: folderId,
    },
  });

  if (!folder) {
    throw new GraphQLError("Folder not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  return prisma.bookmark.update({
    where: {
      id: bookmarkId,
    },
    data: {
      folderId,
    },
  });
},


deleteFolder: async (
  _parent: unknown,
  args: { id: string },
) => {
  const folderId = Number(args.id);

  if (!Number.isInteger(folderId) || folderId <= 0) {
    throw new GraphQLError("Folder ID must be a valid number", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  const folder = await prisma.folder.findUnique({
    where: {
      id: folderId,
    },
  });

  if (!folder) {
    throw new GraphQLError("Folder not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  await prisma.folder.delete({
    where: {
      id: folderId,
    },
  });

  return true;
},

}
};