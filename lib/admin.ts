/** Who is an admin. Dependency-free so middleware can use it too. */
/** The only admin for now; ADMIN_EMAILS (comma-separated) adds more. */
const DEFAULT_ADMIN_EMAIL = "peterkelvinkibiru1532@gmail.com";

export function isAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const list = `${DEFAULT_ADMIN_EMAIL},${process.env.ADMIN_EMAILS ?? ""}`
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}
