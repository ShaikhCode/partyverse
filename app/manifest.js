export default function manifest() {
  return {
    name: "PartyVerse",
    short_name: "PartyVerse",
    description: "Party games on one device or online",
    start_url: "/",
    display: "standalone",
    background_color: "#171a17",
    theme_color: "#171a17",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
