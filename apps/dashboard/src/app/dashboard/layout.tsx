import { SidebarNav } from "@/components/sidebar-nav";

export default function DashboardLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-transparent">
      <SidebarNav />
      <main className="mx-auto w-full max-w-[1480px] min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
