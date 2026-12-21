export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installFetchLogger } = await import("@/lib/http/log-fetch");
    installFetchLogger("server");
  }
}
