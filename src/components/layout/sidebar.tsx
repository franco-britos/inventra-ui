import { NavLink } from "react-router";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  ArrowRightLeft,
  BarChart3,
  MapPin,
  Building2,
  Users,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, labelKey: "nav.dashboard" },
  { to: "/products", icon: Package, labelKey: "nav.products" },
  { to: "/inventory", icon: Warehouse, labelKey: "nav.inventory" },
  { to: "/transactions", icon: ArrowRightLeft, labelKey: "nav.transactions" },
  { to: "/reports", icon: BarChart3, labelKey: "nav.reports" },
  { to: "/sites", icon: MapPin, labelKey: "nav.sites" },
  { to: "/clients", icon: Building2, labelKey: "nav.clients" },
  { to: "/team", icon: Users, labelKey: "nav.team" },
  { to: "/settings", icon: Settings, labelKey: "nav.settings" },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <aside className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
        <Warehouse className="h-6 w-6 text-primary" />
        <span className="text-lg font-bold tracking-tight">Inventra</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
