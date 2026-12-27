/** Inline SVG sprite. Render once; <Icon name="..." /> references these symbols. */
export function IconSprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <symbol id="grid" viewBox="0 0 24 24">
          <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
          <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
          <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
          <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
        </symbol>
        <symbol id="file" viewBox="0 0 24 24">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path>
          <path d="M14 3v5h5M12 11v6M9 14h6"></path>
        </symbol>
        <symbol id="shield" viewBox="0 0 24 24">
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>
          <path d="M12 8v4l2.5 1.5"></path>
        </symbol>
        <symbol id="user" viewBox="0 0 24 24">
          <circle cx="12" cy="8" r="4"></circle>
          <path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"></path>
        </symbol>
        <symbol id="cal" viewBox="0 0 24 24">
          <rect x="3.5" y="5" width="17" height="16" rx="3"></rect>
          <path d="M8 3v4M16 3v4M3.5 10h17M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"></path>
        </symbol>
        <symbol id="chat" viewBox="0 0 24 24">
          <path d="M4 5h16v11H9l-5 4z"></path>
          <path d="M8 10h.01M12 10h.01M16 10h.01"></path>
        </symbol>
        <symbol id="gear" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"></path>
        </symbol>
        <symbol id="out" viewBox="0 0 24 24">
          <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9"></path>
        </symbol>
        <symbol id="left" viewBox="0 0 24 24">
          <path d="M15 6l-6 6 6 6"></path>
        </symbol>
        <symbol id="search" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="M20 20l-4-4"></path>
        </symbol>
        <symbol id="bellp" viewBox="0 0 24 24">
          <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"></path>
        </symbol>
        <symbol id="arr" viewBox="0 0 24 24">
          <path d="M5 12h14M13 6l6 6-6 6"></path>
        </symbol>
        <symbol id="up" viewBox="0 0 24 24">
          <path d="M12 16V4M6 9l6-6 6 6M4 20h16"></path>
        </symbol>
        <symbol id="steth" viewBox="0 0 24 24">
          <path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2"></path>
          <circle cx="20" cy="11" r="2"></circle>
        </symbol>
        <symbol id="share" viewBox="0 0 24 24">
          <circle cx="6" cy="12" r="2.5"></circle>
          <circle cx="18" cy="6" r="2.5"></circle>
          <circle cx="18" cy="18" r="2.5"></circle>
          <path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"></path>
        </symbol>
        <symbol id="folder" viewBox="0 0 24 24">
          <path d="M3 18V6a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2M3 18l3-8h16l-3 8z"></path>
        </symbol>
        <symbol id="bolt" viewBox="0 0 24 24">
          <path d="M13 2L5 14h6l-1 8 8-12h-6z"></path>
        </symbol>
        <symbol id="heart" viewBox="0 0 24 24">
          <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"></path>
        </symbol>
        <symbol id="clock" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M12 7v5l3 2"></path>
        </symbol>
        <symbol id="person" viewBox="0 0 24 24">
          <circle cx="12" cy="8" r="4.5"></circle>
          <path d="M3 22c0-5 4-8 9-8s9 3 9 8z"></path>
        </symbol>
        <symbol id="check" viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7"></path>
        </symbol>
        <symbol id="eye" viewBox="0 0 24 24">
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </symbol>
        <symbol id="bld" viewBox="0 0 24 24">
          <path d="M4 21V5l8-2v18M12 9h8v12M4 21h16M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"></path>
        </symbol>
        <symbol id="warn" viewBox="0 0 24 24">
          <path d="M12 3l10 18H2zM12 10v5M12 18h.01"></path>
        </symbol>
        <symbol id="pill" viewBox="0 0 24 24">
          <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"></rect>
          <path d="M9 9l6 6"></path>
        </symbol>
        <symbol id="sun" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"></path>
        </symbol>
        <symbol id="spark" viewBox="0 0 24 24">
          <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"></path>
        </symbol>
        <symbol id="cam" viewBox="0 0 24 24">
          <path d="M4 8h3l2-3h6l2 3h3v12H4z"></path>
          <circle cx="12" cy="13.5" r="3.5"></circle>
        </symbol>
        <symbol id="drop" viewBox="0 0 24 24">
          <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"></path>
        </symbol>
        <symbol id="shk" viewBox="0 0 24 24">
          <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>
          <path d="M8.5 12l2.5 2.5L16 9.5"></path>
        </symbol>
        <symbol id="down" viewBox="0 0 24 24">
          <path d="M6 9l6 6 6-6"></path>
        </symbol>
        <symbol id="x" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M9 9l6 6M15 9l-6 6"></path>
        </symbol>
        <symbol id="okc" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M8 12.5l3 3 5-6"></path>
        </symbol>
        <symbol id="ho" viewBox="0 0 24 24">
          <path d="M9 3h6l1 4H8zM7 7h10v14H7z"></path>
        </symbol>
        <symbol id="plus" viewBox="0 0 24 24">
          <path d="M12 5v14M5 12h14"></path>
        </symbol>
        <symbol id="pin" viewBox="0 0 24 24">
          <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"></path>
          <circle cx="12" cy="9.5" r="2.5"></circle>
        </symbol>
        <symbol id="bkm" viewBox="0 0 24 24">
          <path d="M6 3h12v18l-6-4-6 4z"></path>
        </symbol>
        <symbol id="lock" viewBox="0 0 24 24">
          <rect x="5" y="11" width="14" height="10" rx="2"></rect>
          <path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"></path>
        </symbol>
        <symbol id="info" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M12 11v5M12 8h.01"></path>
        </symbol>
        <symbol id="hg" viewBox="0 0 24 24">
          <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"></path>
        </symbol>
        <symbol id="hs" viewBox="0 0 24 24">
          <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3zM20 19c0 2-3 3-6 3"></path>
        </symbol>
        <symbol id="cald" viewBox="0 0 24 24">
          <rect x="3.5" y="5" width="17" height="16" rx="3"></rect>
          <path d="M8 3v4M16 3v4M3.5 10h17M9 15.5l2 2 4-4"></path>
        </symbol>
        <symbol id="users" viewBox="0 0 24 24">
          <circle cx="9" cy="8" r="3.2"></circle>
          <circle cx="17" cy="9" r="2.5"></circle>
          <path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 14.5c3 0 5.5 1.5 5.5 5"></path>
        </symbol>
        <symbol id="dl" viewBox="0 0 24 24">
          <path d="M12 3v12M7 10l5 5 5-5M4 20h16"></path>
        </symbol>
        <symbol id="bulb" viewBox="0 0 24 24">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"></path>
        </symbol>
        <symbol id="list" viewBox="0 0 24 24">
          <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"></path>
        </symbol>
        <symbol id="help" viewBox="0 0 24 24">
          <path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5h.01"></path>
        </symbol>
        <symbol id="leaf" viewBox="0 0 24 24">
          <path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19c3-5 6-7 10-9"></path>
        </symbol>
        <symbol id="clip" viewBox="0 0 24 24">
          <path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.3 17a1.7 1.7 0 0 1-2.4-2.4L14.5 7"></path>
        </symbol>
        <symbol id="mail" viewBox="0 0 24 24">
          <rect x="3" y="5" width="18" height="14" rx="2"></rect>
          <path d="M3 7l9 6 9-6"></path>
        </symbol>
        <symbol id="phone" viewBox="0 0 24 24">
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"></path>
        </symbol>
        <symbol id="pen" viewBox="0 0 24 24">
          <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"></path>
        </symbol>
        <symbol id="save" viewBox="0 0 24 24">
          <path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6"></path>
        </symbol>
        <symbol id="pal" viewBox="0 0 24 24">
          <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a4 4 0 0 0 4-4c0-5-4-10-9-10z"></path>
          <path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"></path>
        </symbol>
        <symbol id="moon" viewBox="0 0 24 24">
          <path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"></path>
        </symbol>
        <symbol id="trash" viewBox="0 0 24 24">
          <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"></path>
        </symbol>
        <symbol id="chv" viewBox="0 0 24 24">
          <path d="M9 6l6 6-6 6"></path>
        </symbol>
        <symbol id="menu" viewBox="0 0 24 24">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </symbol>
        <symbol id="home" viewBox="0 0 24 24">
          <path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6" />
        </symbol>
        <symbol id="close" viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6L6 18" />
        </symbol>
        <symbol id="more" viewBox="0 0 24 24">
          <path d="M12 5.5h.01M12 12h.01M12 18.5h.01" strokeWidth="3" />
        </symbol>
        <symbol id="send" viewBox="0 0 24 24">
          <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
        </symbol>
        <symbol id="case" viewBox="0 0 24 24">
          <rect x="3" y="7" width="18" height="13" rx="2.5" />
          <path d="M9 7V4h6v3M3 12.5h18M12 11v3" />
        </symbol>
        <symbol id="panel" viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="16" rx="4" />
          <path d="M9.5 4v16" />
        </symbol>
        <symbol id="bars" viewBox="0 0 24 24">
          <path d="M4 20v-5M9.3 20v-9M14.6 20V8M20 20V4" strokeWidth="2.6" />
        </symbol>
        <symbol id="pulse" viewBox="0 0 24 24">
          <path d="M2.5 12.5H7l2.5-7 4.5 14 3-9 1.2 2h3.3" />
        </symbol>
        <symbol id="bot" viewBox="0 0 24 24">
          <rect x="4" y="8" width="16" height="12" rx="3.5" />
          <path d="M12 8V4.5M12 4h.01M9 13.2h.01M15 13.2h.01M9.5 16.7h5M1.8 12.5v3M22.2 12.5v3" />
        </symbol>
        <symbol id="hist" viewBox="0 0 24 24">
          <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.4M3.5 4v4.4h4.4M12 7.5V12l3 2" />
        </symbol>
        <symbol id="flask" viewBox="0 0 24 24">
          <path d="M9 3h6M10 3v6l-5.2 9a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9" />
        </symbol>
        <symbol id="ban" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path d="M5.7 5.7l12.6 12.6" />
        </symbol>
        <symbol id="seal" viewBox="0 0 24 24">
          <path
            d="M12 1.8l2.7 2 3.3-.1 1 3.2 2.7 2-1.1 3.1 1.1 3.1-2.7 2-1 3.2-3.3-.1-2.7 2-2.7-2-3.3.1-1-3.2-2.7-2L3.4 12 2.3 8.9l2.7-2 1-3.2 3.3.1z"
            fill="currentColor"
            stroke="none"
          />
          <path d="M8 12.2l2.7 2.7L16 9.5" stroke="#fff" strokeWidth="2.2" />
        </symbol>
      </defs>
    </svg>
  );
}
