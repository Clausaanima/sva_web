import { UserDetailView } from "@/components/features/admin/user-detail-view";

type Props = { params: Promise<{ id: string }> };

export default async function AdminUserDetailPage({ params }: Props) {
  const { id } = await params;
  return <UserDetailView userId={id} />;
}
