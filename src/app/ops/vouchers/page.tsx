import { redirect } from "next/navigation";

export default async function OpsVouchers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const one = Array.isArray(value) ? value[0] : value;
    if (one) params.set(key, one);
  }
  const suffix = params.toString();
  redirect(suffix ? `/booking/office/vouchers?${suffix}` : "/booking/office/vouchers");
}
