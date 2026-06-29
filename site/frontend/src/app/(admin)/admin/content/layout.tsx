import { ContentAccessGuard } from "@/components/features/admin/content-access-guard";

export default function AdminContentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ContentAccessGuard>{children}</ContentAccessGuard>;
}
