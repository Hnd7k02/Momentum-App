const paths = {
  breakfast: 'M2 18h20M4 21h16M6 16a6 6 0 0 1 12 0M12 4v3M4 7l2 2m14-2-2 2M1 14h2m18 0h2',
  lunch: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  dinner: 'M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  snacks: 'M12 7C0 1 2 21 9 21l3-1 3 1C22 21 24 1 12 7Zm0-1q0-5 5-5-1 4-5 5',
  meals: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  scan: 'M7 2H2v5m15-5h5v5M2 17v5h5m15-5v5h-5M6 6v12M10 6v12M13 6v12M18 6v12',
  heart: 'M12 21 3 12C-3 4 8 0 12 7c4-7 15-3 9 5Z',
  leaf: 'M2 22 15 9M6 18Q2 4 22 3q-1 19-16 15Z',
  week: 'M4 20v-5m5.3 5V9m5.4 11v-7M20 20V4',
  goal: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 12h.1',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3q4 4 4 9t-4 9q-4-4-4-9t4-9',
};
export type SymbolName = keyof typeof paths;
export function SymbolIcon({ name, fill = false }: { name: SymbolName; fill?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="1.6"
      fill={fill ? 'currentColor' : 'none'}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
