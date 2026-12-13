import "./globals.css";
export const metadata = {
  title: "PartyVerse — Good friends. Bad alibis.",
  description:
    "A no-account multiplayer party arcade. Play 21 games offline or in live rooms with friends.",
  applicationName: "PartyVerse",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "PartyVerse",
    description: "21 games. One room. Bring your friends.",
    type: "website",
  },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#11111b",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
