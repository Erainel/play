type P = { size?: number }
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true })

export const IconHome = ({ size = 20 }: P) => <svg {...base(size)}><path d="M4 11l8-7 8 7v9H4z" /></svg>
export const IconCalendar = ({ size = 20 }: P) => <svg {...base(size)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
export const IconChart = ({ size = 20 }: P) => <svg {...base(size)}><path d="M8 21V11M16 21V7M12 21V3M4 21h16" /></svg>
export const IconUsers = ({ size = 20 }: P) => <svg {...base(size)}><circle cx="9" cy="8" r="3.5" /><path d="M3 20c1-3.5 3.3-5 6-5s5 1.5 6 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c1.6.6 2.6 2.2 3 5" /></svg>
export const IconFlame = ({ size = 15 }: P) => <svg {...base(size)}><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 2 1.5 3 3 3-1-3 0-6 0-8.5z" /></svg>
export const IconClock = ({ size = 15 }: P) => <svg {...base(size)}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></svg>
export const IconUser = ({ size = 15 }: P) => <svg {...base(size)}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
export const IconLock = ({ size = 18 }: P) => <svg {...base(size)}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
export const IconLeft = ({ size = 18 }: P) => <svg {...base(size)}><path d="M15 5l-7 7 7 7" /></svg>
export const IconRight = ({ size = 18 }: P) => <svg {...base(size)}><path d="M9 5l7 7-7 7" /></svg>
export const IconCrown = ({ size = 22 }: P) => <svg {...base(size)}><path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z" /></svg>
export const IconTarget = ({ size = 18 }: P) => <svg {...base(size)}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></svg>
export const IconPlay = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>
