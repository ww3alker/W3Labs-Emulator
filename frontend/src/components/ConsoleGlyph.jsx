import { CONSOLE_SHORT } from "../data/format";

export default function ConsoleGlyph({ slug, className = "", size = 42 }) {
  const common = { width: size, height: size, viewBox: "0 0 48 48", fill: "none", className, "aria-hidden": true };
  const stroke = { stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  let content;
  switch (slug) {
    case "nes":
      content = <><rect x="9" y="6" width="30" height="36" rx="3" {...stroke}/><path d="M14 12h20M14 17h20M15 30h18M15 35h18" {...stroke}/><circle cx="18" cy="25" r="2" fill="currentColor"/><circle cx="24" cy="25" r="2" fill="currentColor"/></>;
      break;
    case "snes":
      content = <><path d="M16 8h16c5 0 9 4 11 12l3 12c2 7-4 11-9 7l-6-6H17l-6 6c-5 4-11 0-9-7l3-12c2-8 6-12 11-12Z" {...stroke}/><circle cx="16" cy="20" r="2" fill="currentColor"/><circle cx="32" cy="20" r="2" fill="currentColor"/><path d="M21 30h6M24 27v6" {...stroke}/></>;
      break;
    case "n64":
      content = <><path d="m17 7-5 18c-2 8 5 12 12 16 7-4 14-8 12-16L31 7l-7 7-7-7Z" {...stroke}/><circle cx="24" cy="25" r="7" {...stroke}/><circle cx="21" cy="22" r="2" fill="currentColor"/><circle cx="28" cy="29" r="2" fill="currentColor"/></>;
      break;
    case "ps1":
    case "ps2":
      content = <><path d="M12 14c0-4 3-6 7-6h10c4 0 7 2 7 6v17c0 5-4 8-9 8H19c-4 0-7-3-7-7V14Z" {...stroke}/><path d="M17 17h14M18 30v7M22 30v7" {...stroke}/><circle cx="17" cy="23" r="3" {...stroke}/><circle cx="31" cy="23" r="3" {...stroke}/>{slug === "ps2" && <path d="M27 34h4" {...stroke}/>}</>;
      break;
    case "ps3":
      content = <><path d="M9 10h25l7 9v19H9V10Z" {...stroke}/><path d="M9 10v10h32M19 23v15M27 23v15" {...stroke}/><circle cx="35" cy="33" r="2" fill="currentColor"/></>;
      break;
    case "xbox":
    case "xbox360":
      content = <><circle cx="24" cy="24" r="17" {...stroke}/><path d="M13 13c8 1 17 9 22 20M35 13C27 14 18 22 13 33M16 34c5-7 12-12 20-13" {...stroke}/></>;
      break;
    case "psp":
      content = <><rect x="5" y="12" width="38" height="24" rx="8" {...stroke}/><rect x="15" y="16" width="18" height="16" rx="2" {...stroke}/><path d="M9 20h3M9 28h3M36 20h3M36 28h3" {...stroke}/></>;
      break;
    case "gamecube":
      content = <><path d="m24 5 16 9v20l-16 9-16-9V14l16-9Z" {...stroke}/><path d="m24 5v19m0 0 16-10M24 24 8 14m16 10v19" {...stroke}/><circle cx="24" cy="24" r="4" fill="currentColor"/></>;
      break;
    case "wii":
      content = <><rect x="13" y="5" width="22" height="38" rx="8" {...stroke}/><rect x="18" y="10" width="12" height="9" rx="2" {...stroke}/><circle cx="24" cy="27" r="4" {...stroke}/><path d="M20 36h8" {...stroke}/></>;
      break;
    default:
      content = <text x="24" y="29" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="800">{CONSOLE_SHORT[slug] || "W3"}</text>;
  }
  return <svg {...common}>{content}</svg>;
}
