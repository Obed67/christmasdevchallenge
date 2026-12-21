const SENSITIVE_HEADER_RE =
  /^(authorization|cookie|set-cookie|apikey|x-api-key|proxy-authorization)$/i;

const SENSITIVE_KEY_RE =
  /(password|passwd|secret|token|access_token|refresh_token|authorization|api[_-]?key|cookie)/i;

const FETCH_MARK = Symbol.for("cdc.http.log-fetch");

type MarkedFetch = typeof fetch & {
  [FETCH_MARK]?: boolean;
};

function isDev() {
  return process.env.NODE_ENV === "development";
}

function shouldSkip(url: string, headers: Record<string, string> = {}) {
  try {
    const parsed = new URL(url, "http://localhost");
    const headerKeys = Object.keys(headers).map((key) => key.toLowerCase());
    return (
      parsed.pathname.startsWith("/_next/") ||
      parsed.pathname.startsWith("/__nextjs") ||
      parsed.pathname === "/favicon.ico" ||
      parsed.searchParams.has("_rsc") ||
      headerKeys.includes("rsc") ||
      headerKeys.includes("next-router-prefetch") ||
      headerKeys.includes("next-router-state-tree") ||
      parsed.hostname === "telemetry.nextjs.org" ||
      parsed.hostname === "registry.npmjs.org"
    );
  } catch {
    return url.includes("/_next/") || url.includes("_rsc=");
  }
}

function resolveUrl(input: RequestInfo | URL) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

function resolveMethod(input: RequestInfo | URL, init?: RequestInit) {
  if (init?.method) return init.method.toUpperCase();
  if (typeof Request !== "undefined" && input instanceof Request) {
    return input.method.toUpperCase();
  }
  return "GET";
}

function headersToRecord(headers?: HeadersInit | Headers): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers) return result;

  const normalized = headers instanceof Headers ? headers : new Headers(headers);
  normalized.forEach((value, key) => {
    result[key] = SENSITIVE_HEADER_RE.test(key) ? "[masqué]" : value;
  });
  return result;
}

function resolveHeaders(input: RequestInfo | URL, init?: RequestInit) {
  if (init?.headers) return headersToRecord(init.headers);
  if (typeof Request !== "undefined" && input instanceof Request) {
    return headersToRecord(input.headers);
  }
  return {};
}

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redactValue(item));

  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      output[key] = SENSITIVE_KEY_RE.test(key) ? "[masqué]" : redactValue(nested);
    }
    return output;
  }

  return value;
}

function parseBody(raw: unknown) {
  if (raw == null) return null;

  if (typeof FormData !== "undefined" && raw instanceof FormData) {
    return [...raw.entries()].reduce<Record<string, unknown>>((acc, [key, value]) => {
      acc[key] = value;
      return acc;
    }, {});
  }

  if (typeof raw === "string") {
    try {
      return redactValue(JSON.parse(raw));
    } catch {
      return raw;
    }
  }

  return "[corps non textuel]";
}

async function readRequestBody(input: RequestInfo | URL, init?: RequestInit) {
  if (init?.body !== undefined) return parseBody(init.body);

  if (typeof Request !== "undefined" && input instanceof Request) {
    try {
      const text = await input.clone().text();
      return text ? parseBody(text) : null;
    } catch {
      return "[lecture du corps impossible]";
    }
  }

  return null;
}

async function readResponseData(response: Response) {
  try {
    const contentType = response.headers.get("content-type") ?? "";
    if (
      contentType.includes("octet-stream") ||
      contentType.startsWith("image/") ||
      contentType.startsWith("font/")
    ) {
      return "[corps binaire]";
    }

    if (contentType.includes("text/html")) {
      return "[html]";
    }

    const text = await response.clone().text();
    if (!text) return null;

    try {
      return redactValue(JSON.parse(text));
    } catch {
      return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
    }
  } catch {
    return "[lecture de la réponse impossible]";
  }
}

function isLoggedFetch(fetchImpl: typeof fetch) {
  return Boolean((fetchImpl as MarkedFetch)[FETCH_MARK]);
}

export function createLoggedFetch(
  originalFetch: typeof fetch,
  label: "HTTP SERVER" | "HTTP CLIENT",
): typeof fetch {
  const loggedFetch: MarkedFetch = async (input, init) => {
    const url = resolveUrl(input);
    const headers = resolveHeaders(input, init);
    if (!isDev() || shouldSkip(url, headers)) {
      return originalFetch(input, init);
    }

    const method = resolveMethod(input, init);
    const body = await readRequestBody(input, init);

    console.log(
      `📤 ${label} REQUEST :`,
      JSON.stringify(
        {
          endpoint: url,
          method,
          headers,
          body,
        },
        null,
        2,
      ),
    );

    const response = await originalFetch(input, init);
    const data = await readResponseData(response);

    console.log(
      `📥 ${label} RESPONSE :`,
      JSON.stringify(
        {
          status: response.status,
          ok: response.ok,
          data,
        },
        null,
        2,
      ),
    );

    return response;
  };

  loggedFetch[FETCH_MARK] = true;
  return loggedFetch;
}

export function installFetchLogger(side: "server" | "client") {
  if (!isDev()) return;

  if (side === "client") {
    if (typeof window === "undefined" || isLoggedFetch(window.fetch)) return;
    window.fetch = createLoggedFetch(window.fetch.bind(window), "HTTP CLIENT");
    return;
  }

  if (isLoggedFetch(globalThis.fetch)) return;
  globalThis.fetch = createLoggedFetch(globalThis.fetch.bind(globalThis), "HTTP SERVER");
}

export function getLoggedFetch(side: "server" | "client" = "server") {
  installFetchLogger(side);
  return side === "client" && typeof window !== "undefined" ? window.fetch : globalThis.fetch;
}
