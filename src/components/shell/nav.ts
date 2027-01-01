export interface NavItem {
  href: string;
  label: string;
  icon: string;
  description: string;
}

export const NAV: NavItem[] = [
  { href: "/", label: "आज", icon: "◆", description: "पूरी स्थिति एक जगह" },
  { href: "/website", label: "Website", icon: "◴", description: "चालू है या नहीं, speed" },
  { href: "/seo", label: "SEO", icon: "↗", description: "Google search में स्थिति" },
  { href: "/analytics", label: "Analytics", icon: "▣", description: "Website के visitors" },
  { href: "/google-ads", label: "Google Ads", icon: "◎", description: "खर्च और नतीजे, केवल report" },
  { href: "/stayflexi", label: "Stayflexi", icon: "▥", description: "Occupancy और OTA commission" },
  { href: "/knowledge", label: "Hotel के नियम", icon: "✎", description: "Policies और जानकारी" },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
