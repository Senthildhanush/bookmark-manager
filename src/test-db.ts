import prisma from "./lib/prisma";

async function testDatabaseConnection(): Promise<void> {
  try {
    const folders = await prisma.folder.findMany();

    console.log("Database connection successful!");
    console.log("Folders:", folders);
  } catch (error) {
    console.error("Database connection failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

await testDatabaseConnection();