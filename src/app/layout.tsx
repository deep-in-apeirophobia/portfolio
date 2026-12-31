import type { Metadata } from "next";
import { Atma, Marck_Script, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Menu from "@/components/Menu";
import KeepPlace from "@/components/KeepPlace";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/blog/data";
import { DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/metadata";

const spaceGrotesk = Space_Grotesk({
	variable: "--font-space-grotesk",
	subsets: ["latin"],
});

const atma = Atma({
	variable: "--font-atma",
	subsets: ["latin"],
	weight: "400",
	// Only a line or two on three of the pages use it, so it doesn't compete with what every page needs.
	preload: false,
});

const marckScript = Marck_Script({
	variable: "--font-marck-script",
	weight: '400',
	subsets: ['latin']
});

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	...pageMetadata({ title: HOME_TITLE, description: DESCRIPTION }),
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body
				className={`${marckScript.variable} ${spaceGrotesk.variable} ${atma.variable} antialiased custom-scroll  w-full`}
			>
				<Menu />
				<div id="content" tabIndex={-1} className="outline-none">
					{children}
				</div>
				<KeepPlace />
				<Analytics />
			</body>
		</html>
	);
}
