const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3000),
  corsOrigin: env.CORS_ORIGIN?.includes(",")
    ? env.CORS_ORIGIN.split(",").map((o) => o.trim())
    : (env.CORS_ORIGIN ?? "*"),
  db: {
    host: env.DB_HOST ?? "127.0.0.1",
    port: Number(env.DB_PORT ?? 3307),
    user: env.DB_USER ?? "salon",
    password: env.DB_PASSWORD ?? "salon_secret",
    database: env.DB_NAME ?? "salon",
  },
  allowPublicKeyRetrieval: ["127.0.0.1", "localhost", "::1"].includes(
    env.DB_HOST ?? "127.0.0.1",
  ),
};
