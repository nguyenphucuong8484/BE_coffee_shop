export function isValidZaloContactUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (/^(javascript|data|http):/i.test(trimmed)) return false;
  return /^https:\/\/.+/i.test(trimmed) || /^(https:\/\/)?(www\.)?zalo\.me\/.+/i.test(trimmed);
}