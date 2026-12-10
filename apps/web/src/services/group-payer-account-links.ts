/** Temporary, property-scoped links for a specific reviewed group draft. */
export interface GroupPayerLinkScope {
  propertyId: string;
  currency: string;
  reviewKey: string;
}
interface AccountCandidate {
  id: string;
  propertyId: string;
  currency: string;
  active: boolean;
}
type Links = Record<string, string>;

function keyFor(scope: GroupPayerLinkScope, payerId: string): string {
  return JSON.stringify([scope.propertyId, scope.currency, scope.reviewKey, payerId]);
}
function eligible(accounts: readonly AccountCandidate[], scope: GroupPayerLinkScope, id: string): boolean {
  return accounts.some((account) => account.id === id && account.active
    && account.propertyId === scope.propertyId && account.currency === scope.currency);
}
export function readGroupPayerAccountLink(links: Readonly<Links>, scope: GroupPayerLinkScope, payerId: string, accounts: readonly AccountCandidate[]): string {
  if (!scope.reviewKey || !payerId.trim()) return "";
  const id = links[keyFor(scope, payerId)] ?? "";
  return id && eligible(accounts, scope, id) ? id : "";
}
export function writeGroupPayerAccountLink(links: Links, scope: GroupPayerLinkScope, payerId: string, accountId: string, accounts: readonly AccountCandidate[]): Links {
  if (!scope.reviewKey || !payerId.trim()) return links;
  const key = keyFor(scope, payerId);
  if (!accountId) {
    const next = { ...links };
    delete next[key];
    return next;
  }
  if (!eligible(accounts, scope, accountId)) return links;
  return { ...links, [key]: accountId };
}
