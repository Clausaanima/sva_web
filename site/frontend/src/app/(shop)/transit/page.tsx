import { CatalogView } from "@/components/features/catalog/catalog-view";

/** Transit catalog requires B2B auth — SSR prefetch has no session cookies, so list loads on client. */
export default function TransitCatalogPage() {
  return <CatalogView scope="transit" />;
}
