import ConsoleGlyph from "./ConsoleGlyph";

const LOGOS = {
  ps1: "playstation.webp",
  ps2: "ps2.webp",
  ps3: "playstation.webp",
  xbox: "xbox.webp",
  xbox360: "xbox360.webp",
  switch: "switch.webp",
  psp: "psp.webp",
  gamecube: "gamecube.webp",
  n64: "n64.webp",
};
const WIDE = new Set(["ps2", "xbox360", "psp", "n64"]);

export default function ConsoleLogo({ slug, size = 40, className = "" }) {
  const filename = LOGOS[slug];
  if (!filename) return <ConsoleGlyph slug={slug} size={size} className={className}/>;
  const wide = WIDE.has(slug);
  return (
    <img
      src={`${import.meta.env.BASE_URL}logos/${filename}`}
      alt=""
      draggable={false}
      className={`shrink-0 object-contain ${slug === "ps1" || slug === "ps3" ? "brightness-0 invert" : ""} ${className}`}
      style={{ width: wide ? size * 1.45 : size, height: wide ? size * 0.72 : size }}
    />
  );
}
