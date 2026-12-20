export function validCode(code: string) {
  if (!/^(?:\d{8}|\d{12,13})$/.test(code) || /^0+$/.test(code)) return false;
  return [...code].reverse().reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}
