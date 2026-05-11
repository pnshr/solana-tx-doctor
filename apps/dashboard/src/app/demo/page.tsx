import { DemoTransactionLab } from "@/components/demo-transaction-lab";
import { SidebarNav } from "@/components/sidebar-nav";

export default function DemoPage() {
  const isMockMode = (process.env.USE_MOCK_DATA ?? process.env.NEXT_PUBLIC_USE_MOCK_DATA ?? "true") !== "false";

  return (
    <div className="min-h-screen bg-transparent">
      <SidebarNav />
      <main className="mx-auto w-full max-w-[1480px] min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <DemoTransactionLab isMockMode={isMockMode} />
      </main>
    </div>
  );
}
