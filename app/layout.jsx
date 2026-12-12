import './globals.css';
export const metadata={title:'PartyVerse — Good friends. Bad alibis.',description:'A no-account multiplayer party arcade. Play Imposter, Mafia and Spyfall in private rooms with friends.',applicationName:'PartyVerse',icons:{icon:'/icon.svg'},openGraph:{title:'PartyVerse',description:'Three games. One room. Zero trust.',type:'website'}};
export const viewport={width:'device-width',initialScale:1,themeColor:'#161916'};
export default function RootLayout({children}){return <html lang="en"><body>{children}</body></html>}
