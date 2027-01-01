import type { Metadata } from "next";
import "./globals.css";
import { atma, marckScript, spaceGrotesk } from "./fonts";
import Menu from "@/components/Menu";
import KeepPlace from "@/components/KeepPlace";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/blog/data";
import { DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/metadata";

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
