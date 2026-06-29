"use client";

import { useMemo } from "react";

import { createApiClient, type ApiClient } from "./client";

/** BFF proxy + HttpOnly cookies (ADR-011). */
export function useApiClient(): ApiClient {
  return useMemo(() => createApiClient(), []);
}
