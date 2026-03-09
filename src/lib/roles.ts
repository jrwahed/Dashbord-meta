// Role-based access control configuration

export type AppRole = "owner" | "sales_manager" | "marketing_manager" | "team_leader" | "sales_rep";

// Which routes each role can access
export const ROLE_PAGES: Record<AppRole, string[]> = {
  owner: ["/", "/campaigns", "/crm", "/sales", "/quality", "/deal-tracker", "/sales-pipeline", "/intelligence", "/reports", "/settings"],
  sales_manager: ["/crm", "/sales", "/quality", "/deal-tracker", "/sales-pipeline", "/reports"],
  marketing_manager: ["/", "/campaigns", "/intelligence", "/reports"],
  team_leader: ["/", "/crm", "/sales", "/quality", "/reports"],
  sales_rep: ["/crm"],
};

// Default landing page after login
export const ROLE_DEFAULT_PAGE: Record<AppRole, string> = {
  owner: "/",
  sales_manager: "/crm",
  marketing_manager: "/campaigns",
  team_leader: "/",
  sales_rep: "/crm",
};

export function canAccessPage(role: string | null, path: string): boolean {
  if (!role) return false;
  const pages = ROLE_PAGES[role as AppRole];
  if (!pages) return false;
  return pages.includes(path);
}

export function getDefaultPage(role: string | null): string {
  if (!role) return "/crm";
  return ROLE_DEFAULT_PAGE[role as AppRole] || "/crm";
}
