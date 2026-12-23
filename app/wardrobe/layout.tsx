import { redirect } from "next/navigation";
import { currentUser } from "../auth";
export default async function Guard({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await currentUser())) redirect("/login");
  return children;
}
