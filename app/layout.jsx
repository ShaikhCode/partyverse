import "./globals.css";
export const metadata = {
  title: "PartyVerse — Good friends. Bad alibis.",
  description:
    "A no-account multiplayer party arcade. Play 15 games offline or in live rooms with friends.",
  applicationName: "PartyVerse",
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "PartyVerse",
    description: "15 games. One room. Bring your friends.",
    type: "website",
  },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#161916",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
