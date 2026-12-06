import {
  MessagesSquare,
  Package,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

interface DashboardModule {
  title: string;
  description: string;
  href: string;
  adminOnly: boolean;
  icon: LucideIcon;
}

export const DASHBOARD_MODULES: DashboardModule[] = [
  {
    title: "Tu catálogo",
    description: "Edita precios, descripciones y garantías de tus productos.",
    href: "/dashboard/productos",
    adminOnly: true,
    icon: Package,
  },
  {
    title: "Pedidos en Dropi",
    description: "Órdenes, transportadoras y seguimiento de entregas.",
    href: "/dashboard/pedidos",
    adminOnly: true,
    icon: ShoppingBag,
  },
  {
    title: "Conversaciones",
    description: "Atiende a tus clientes y continúa tus ventas por WhatsApp.",
    href: "/dashboard/conversaciones",
    adminOnly: false,
    icon: MessagesSquare,
  },
];
