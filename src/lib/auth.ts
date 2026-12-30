import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI?.trim();
if (!mongoUri) {
  throw new Error("MONGODB_URI environment variable is missing");
}

const dbName = process.env.DB_NAME?.trim() || "caterpro";

const normalizeUrl = (url?: string): string | undefined => {
  const trimmed = url?.trim();
  return trimmed ? trimmed.replace(/\/+$/, "") : undefined;
};

const authBaseUrl = normalizeUrl(
  process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_BETTER_AUTH_URL
);

const trustedOrigins = Array.from(
  new Set(
    [
      ...(process.env.NODE_ENV !== "production"
        ? ["http://localhost:3000", "http://localhost:5000"]
        : []),
      "https://caterpro-client-sepia.vercel.app",
      normalizeUrl(process.env.BETTER_AUTH_URL),
      normalizeUrl(process.env.NEXT_PUBLIC_BETTER_AUTH_URL),
    ].filter((origin): origin is string => Boolean(origin))
  )
);

const googleClientId = process.env.BETTER_AUTH_GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.BETTER_AUTH_GOOGLE_CLIENT_SECRET?.trim();

const createAuthInstance = (mongoClient: MongoClient) => {
  const db = mongoClient.db(dbName);

  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET?.trim(),
    baseURL: authBaseUrl,
    trustedOrigins,
    database: mongodbAdapter(db, {
      client: mongoClient,
    }),
    emailAndPassword: {
      enabled: true,
    },
    socialProviders: {
      ...(googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              prompt: "select_account",
            },
          }
        : {}),
    },
    user: {
      modelName: "users",
      additionalFields: {
        role: {
          type: ["customer", "manager", "admin"],
          required: false,
          defaultValue: "customer",
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
        strategy: "compact",
      },
    },
    plugins: [
      jwt({
        jwt: {
          expirationTime: "1h",
          definePayload: ({ user }) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role:
              "role" in user && typeof user.role === "string"
                ? user.role
                : "customer",
            image: user.image ?? null,
          }),
        },
      }),
      nextCookies(),
    ],
  });
};

type TAuthInstance = ReturnType<typeof createAuthInstance>;

type TGlobalAuthState = {
  client: MongoClient;
  auth: TAuthInstance;
  closed: boolean;
};

const globalForAuth = globalThis as typeof globalThis & {
  __caterproAuthState?: TGlobalAuthState;
};

const initAuthState = (): TGlobalAuthState => {
  const client = new MongoClient(mongoUri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    maxIdleTimeMS: 10000,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  const state: TGlobalAuthState = {
    client,
    auth: createAuthInstance(client),
    closed: false,
  };

  client.on("topologyClosed", () => {
    state.closed = true;
  });

  globalForAuth.__caterproAuthState = state;
  return state;
};

export const getAuth = (): TAuthInstance => {
  const current = globalForAuth.__caterproAuthState;
  if (!current || current.closed) {
    return initAuthState().auth;
  }
  return current.auth;
};

export const auth = getAuth();

export type Session = TAuthInstance["$Infer"]["Session"];