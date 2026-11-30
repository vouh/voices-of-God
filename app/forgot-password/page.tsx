import { redirect } from "next/navigation";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  const q = new URLSearchParams({ modal: "forgot" });
  if (params.sent === "1") q.set("sent", "1");
  if (params.error) q.set("error", params.error);
  redirect(`/?${q.toString()}`);
}
