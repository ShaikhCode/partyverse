export default function manifest() {
  return {
    name: "PartyVerse",
    short_name: "PartyVerse",
    description: "Party games on one device or online",
    start_url: "/",
    display: "standalone",
    background_color: "#11111b",
    theme_color: "#11111b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
