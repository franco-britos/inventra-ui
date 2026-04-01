/**
 * Format a site's unit/city/state/zip/country into a single line.
 * Example: "Suite 200, Denver, CO 80202, US"
 */
export function formatSiteLine(site: {
  unit?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
}): string {
  const parts: string[] = [];

  if (site.unit) parts.push(site.unit);
  if (site.city) parts.push(site.city);

  const stateZip = [site.state, site.zipCode].filter(Boolean).join(" ");
  if (stateZip) parts.push(stateZip);

  if (site.country) parts.push(site.country);

  return parts.join(", ");
}
