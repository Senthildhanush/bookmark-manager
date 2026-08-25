import { createYoga } from "graphql-yoga";
import { schema } from "./graphql/schema";

export const yoga = createYoga({
  schema,
});

const server = Bun.serve({
  port: 4000,
  fetch: yoga,
});

console.log(
  `GraphQL server running at http://localhost:${server.port}/graphql`,
);