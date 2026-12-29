/** The few line icons the app uses (shapes from Lucide, ISC licence). */
const PATHS = {
  home: "<path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' /><path d='M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' />",
  orders: "<path d='M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z' /><path d='M12 22V12' /><polyline points='3.29 7 12 12 20.71 7' /><path d='m7.5 4.27 9 5.15' />",
  enquiries: "<path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' /><path d='M16 3.128a4 4 0 0 1 0 7.744' /><path d='M22 21v-2a4 4 0 0 0-3-3.87' /><circle cx='9' cy='7' r='4' />",
  prices: "<path d='M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z' /><circle cx='7.5' cy='7.5' r='.5' fill='currentColor' />",
  market: "<path d='m21 21-4.34-4.34' /><circle cx='11' cy='11' r='8' />",
  growth: "<path d='M16 7h6v6' /><path d='m22 7-8.5 8.5-5-5L2 17' />",
  brief: "<path d='M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z' /><path d='M14 2v5a1 1 0 0 0 1 1h5' /><path d='M10 9H8' /><path d='M16 13H8' /><path d='M16 17H8' />",
  settings: "<path d='M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915' /><circle cx='12' cy='12' r='3' />",
  menu: "<path d='M4 5h16' /><path d='M4 12h16' /><path d='M4 19h16' />",
  arrow: "<path d='M5 12h14' /><path d='m12 5 7 7-7 7' />",
  send: "<path d='M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z' /><path d='M20.7 3.3 9.34 14.66' />",
  upload: "<path d='M12 3v12' /><path d='m17 8-5-5-5 5' /><path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />",
  hand: "<path d='M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2' /><path d='M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2' /><path d='M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8' /><path d='M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' />",
  lock: "<rect width='18' height='11' x='3' y='11' rx='2' ry='2' /><path d='M7 11V7a5 5 0 0 1 10 0v4' />",
  hidden: "<path d='M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49' /><path d='M14.084 14.158a3 3 0 0 1-4.242-4.242' /><path d='M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143' /><path d='m2 2 20 20' />",
  bin: "<path d='M10 11v6' /><path d='M14 11v6' /><path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' /><path d='M3 6h18' /><path d='M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' />",
  plus: "<path d='M5 12h14' /><path d='M12 5v14' />",
  list: "<path d='M13 5h8' /><path d='M13 12h8' /><path d='M13 19h8' /><path d='m3 17 2 2 4-4' /><path d='m3 7 2 2 4-4' />",
  logout: "<path d='m16 17 5-5-5-5' /><path d='M21 12H9' /><path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' />",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
