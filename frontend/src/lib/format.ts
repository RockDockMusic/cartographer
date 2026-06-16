export function shortHex(hex: string, head = 6, tail = 4): string {
  if (!hex) return '';
  if (hex.length <= head + tail + 2) return hex;
  return `${hex.slice(0, head)}\u2026${hex.slice(-tail)}`;
}

export function coordLabel(x: number, y: number): string {
  return `${x}, ${y}`;
}

// A faux antique latitude/longitude readout for flavor.
export function bearing(x: number, y: number): string {
  const ns = y >= 0 ? 'N' : 'S';
  const ew = x >= 0 ? 'E' : 'W';
  return `${Math.abs(y)}\u00b0${ns} ${Math.abs(x)}\u00b0${ew}`;
}
