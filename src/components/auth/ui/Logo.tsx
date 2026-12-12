export default function Logo() {
  return (
    <div className="mv-logo">
      <svg className="mv-logo__mark" viewBox="0 0 64 56" aria-hidden="true">
        <defs>
          <linearGradient id="mv-heart" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#19c3a6" />
            <stop offset="1" stopColor="#0b6e63" />
          </linearGradient>
        </defs>
        <path fill="url(#mv-heart)" d="M32 55C14 41 2 31 2 18 2 9 9 2 18 2c6 0 11 3 14 8 3-5 8-8 14-8 9 0 16 7 16 16 0 13-12 23-30 37Z" />
        <path fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" d="M8 30h13l5-10 8 20 6-14 3 4h13" />
      </svg>
      <span className="mv-logo__word">MediVault</span>
    </div>
  );
}
