import { getCurrent } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { HomeView } from "@/components/mock-interview/dashboard-view";
import { getDashboardData } from "@/lib/dashboard/summary";

export const metadata = { title: "Dashboard" };

export default async function MockInterviewsPage() {
  const { session, record } = await getCurrent();
  if (!session || !record) redirect("/sign-in");

  const data = await getDashboardData(record.id);
  return <HomeView name={record.name} data={data} />;
}
