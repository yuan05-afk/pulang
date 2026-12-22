const P = {
  camera: 'M4 8.5h3.2L9 6h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1ZM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
  plus: 'M12 5v14M5 12h14', close: 'M6.5 6.5l11 11M17.5 6.5l-11 11', check: 'M5 12.5l4.5 4.5L19 7.5',
  side: 'M4 9l2.5-3 2 2.5h7.5l3.5-2M6 11.5V18m2.500-5.500h7V18m2-11v6', face: 'M5.500 10V4.500L9.500 7.500h5l4-3V13a6.500 6.500 0 0 1-13 0V10ZM9.700 12v.8M14.300 12v.8M12 15.200v.6',
  mark: 'M12 4.500l2.200 4.700 5.100.6-3.800 3.500 1 5.100L12 15.900l-4.500 2.500 1-5.100-3.800-3.500 5.100-.6L12 4.500Z',
}
export const Icon = ({ name, size = 22 }: { name: keyof typeof P; size?: number }) =>
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>
