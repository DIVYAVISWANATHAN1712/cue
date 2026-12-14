export default function PathwayArt() {
  return <svg className="art" viewBox="0 0 600 730" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="surface" x2=".8" y2=".65">
        <stop stopColor="var(--color-sage-tint)" /><stop offset=".6" stopColor="var(--color-sage)" />
        <stop offset="1" stopColor="var(--color-progress-green)" />
      </linearGradient>
      <linearGradient id="edge" x2="1" y2=".25">
        <stop stopColor="var(--color-primary)" /><stop offset=".55" stopColor="var(--color-progress-green)" />
        <stop offset="1" stopColor="var(--color-primary-hover)" />
      </linearGradient>
      <radialGradient id="orb" cx=".29" cy=".22" r=".8">
        <stop stopColor="white" /><stop offset=".3" stopColor="var(--color-sage)" />
        <stop offset=".58" stopColor="var(--color-progress-green)" />
        <stop offset=".78" stopColor="var(--color-primary)" /><stop offset="1" stopColor="var(--color-sage)" />
      </radialGradient>
      <filter id="soft" x="-60%" width="220%" y="-100%" height="300%"><feGaussianBlur stdDeviation="17" /></filter>
      <path id="road" d="M-95 682C160 465 550 581 500 405C460 273 114 389 146 228C169 113 432 191 532 23L584 37C468 237 223 158 221 239C218 309 589 219 650 395C766 729 326 517 88 859Z" />
    </defs>
    <rect width="600" height="730" fill="var(--color-sage)" />
    <use href="#road" transform="translate(25 95)" filter="url(#soft)" opacity=".25" fill="var(--color-primary)" />
    <use href="#road" transform="translate(0 42)" fill="url(#edge)" />
    <use href="#road" transform="translate(0 21)" fill="url(#edge)" />
    <use href="#road" fill="url(#surface)" stroke="var(--color-sage-tint)" />
    <ellipse cx="374" cy="312" rx="70" ry="11" fill="var(--color-primary)" opacity=".65" filter="url(#soft)" />
    <ellipse cx="346" cy="305" rx="30" ry="5" fill="var(--color-primary)" opacity=".4" />
    <circle cx="340" cy="264" r="42" fill="url(#orb)" />
  </svg>
}
