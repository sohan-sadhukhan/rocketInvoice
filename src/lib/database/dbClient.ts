import { PrismaClient } from "@generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const workerClients = new WeakMap<object, PrismaClient>();
const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

const createPrismaClient = () => {
  const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
};

const getPrismaClient = () => {
  let requestContext: object | undefined;

  try {
    const { ctx } = getCloudflareContext();
    requestContext = ctx as object;
  } catch {
    // Next.js Node.js and build contexts don't provide a Cloudflare request.
  }

  if (requestContext) {
    const existingClient = workerClients.get(requestContext);

    if (existingClient) {
      return existingClient;
    }

    const client = createPrismaClient();
    workerClients.set(requestContext, client);
    return client;
  }

  globalForPrisma.prisma ??= createPrismaClient();
  return globalForPrisma.prisma;
};

const getDelegate = (model: PropertyKey) =>
  new Proxy({}, {
    get: (_target, method) => {
      const delegate = Reflect.get(getPrismaClient(), model);
      const value = Reflect.get(delegate, method, delegate) as unknown;

      return typeof value === "function" ? value.bind(delegate) : value;
    },
  });

const prisma = new Proxy({} as PrismaClient, {
  get: (_target, property) => {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client) as unknown;

    if (typeof value === "function") {
      return value.bind(client);
    }

    if (typeof value === "object" && value !== null) {
      return getDelegate(property);
    }

    return value;
  },
});

export default prisma;
