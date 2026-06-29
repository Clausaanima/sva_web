/** OpenAPI contract requires X-Request-ID on every call. */
export function apiParams() {
  return {
    params: {
      header: {
        "X-Request-ID": crypto.randomUUID(),
      },
    },
  } as const;
}
