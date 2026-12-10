import { redirect } from "next/navigation";

export default async function OpsVoucherDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/booking/office/vouchers/${encodeURIComponent(id)}`);
}
