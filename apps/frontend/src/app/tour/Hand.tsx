/** A hand that points up. Its fingertip is at the top, at 30 of 74. */
export const Hand = () => (
  <svg viewBox="0 0 74 86" aria-hidden>
    <path
      className="skin"
      d="M24 46V9a6 6 0 0 1 12 0v21.5a5.5 5.5 0 0 1 11 0v2.8a5.2 5.2 0 0 1 10.4 0v3.2a4.9 4.9 0 0 1 9.8 0V52c0 9-3.6 12.600-5.600 18H30.500C28.500 64 23.800 60.400 18.800 53.600l-8-10.800C7.400 38.200 13 33 17.300 37.200Z"
    />
    <path className="lines" d="M36 31v11M47 34v9M57.400 37v7" />
    <rect className="cuff" x="27" y="70" width="38" height="12" rx="4" />
    <path className="lines" d="M34 76h.01M46 76h.01M58 76h.01" />
  </svg>
)
