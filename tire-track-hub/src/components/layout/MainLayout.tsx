import { ReactNode, useState } from "react";
import { SidebarNav } from "./Sidebar";
import Header from "./Header";
import { useApp } from "@/contexts/AppContext";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

const MainLayout = ({ children, title, subtitle }: MainLayoutProps) => {
  const { isRtl } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar rail */}
      <aside
        className={`fixed inset-y-0 z-40 hidden w-64 border-sidebar-border md:block ${
          isRtl ? "right-0 border-l" : "left-0 border-r"
        }`}
      >
        <SidebarNav />
      </aside>

      {/* Mobile navigation drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={isRtl ? "right" : "left"}
          className="w-64 max-w-[82vw] border-sidebar-border bg-sidebar p-0 [&>button]:hidden"
        >
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SheetDescription className="sr-only">Primary navigation for KHATER</SheetDescription>
          <SidebarNav onNavigate={() => setMobileOpen(false)} onClose={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Content */}
      <div className={isRtl ? "md:mr-64" : "md:ml-64"}>
        <Header title={title} subtitle={subtitle} onMenuClick={() => setMobileOpen(true)} />
        <main className="animate-fade-in p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};

export default MainLayout;
