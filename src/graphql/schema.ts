import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { resolvers } from "./resolvers";

const schemaPath = fileURLToPath(
  new URL("./schema.graphql", import.meta.url),
);

const typeDefs = readFileSync(schemaPath, "utf-8");

export const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});