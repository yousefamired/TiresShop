import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  UserCog,
  Layers,
  Tag,
  Circle,
  Battery,
  Wrench,
  CreditCard,
  X,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import Logo from "./Logo";

const navItems = [
  { path: "/", icon: LayoutDashboard, labelKey: "nav.dashboard" },
  { path: "/inventory", icon: Package, labelKey: "nav.inventory" },
  { path: "/orders", icon: ShoppingCart, labelKey: "nav.orders" },
  { path: "/installments", icon: CreditCard, labelKey: "nav.installments" },
  { path: "/tires", icon: Circle, labelKey: "nav.tires" },
  { path: "/batteries", icon: Battery, labelKey: "nav.batteries" },
  { path: "/services", icon: Wrench, labelKey: "nav.services" },
  { path: "/tire-models", icon: Layers, labelKey: "nav.tireModels" },
  { path: "/brands", icon: Tag, labelKey: "nav.brands" },
  { path: "/customers", icon: Users, labelKey: "nav.customers" },
  { path: "/workers", icon: UserCog, labelKey: "nav.workers" },
];

interface SidebarNavProps {
  /** Called after a nav link is clicked — used to close the mobile drawer. */
  onNavigate?: () => void;
  /** When provided, shows a close button (mobile drawer only). */
  onClose?: () => void;
}

/**
 * The sidebar's inner content (logo + nav + status footer).
 * Rendered inside a fixed rail on desktop and a Sheet drawer on mobile (see MainLayout).
 */
export const SidebarNav = ({ onNavigate, onClose }: SidebarNavProps) => {
  const location = useLocation();
  const { t } = useApp();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-5">
        <Logo className="text-sidebar-foreground" />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-md p-1.5 text-sidebar-foreground/70 transition-colors hover:bg-white/5 hover:text-sidebar-foreground md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              className={`nav-item ${isActive ? "active" : ""}`}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span>{t(item.labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer — system status */}
      <div className="shrink-0 border-t border-sidebar-border p-4">
        <div className="rounded-lg bg-sidebar-accent p-3">
          <p className="text-xs text-sidebar-foreground/60">{t("nav.status")}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
            </span>
            <span className="text-sm font-medium text-sidebar-foreground">{t("nav.online")}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SidebarNav;
