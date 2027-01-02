import type { Metadata, Viewport } from "next";
import "./globals.css";
import { atma, marckScript, spaceGrotesk } from "./fonts";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import KeepPlace from "@/components/KeepPlace";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/blog/data";
import { HOME } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	...pageMetadata(HOME),
};

export const viewport: Viewport = {
	themeColor: "#0c0a09",
	colorScheme: "dark",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" className={`${marckScript.variable} ${spaceGrotesk.variable} ${atma.variable}`}>
			<body className="custom-scroll relative flex min-h-svh w-full flex-col antialiased">
				<Header />
				<div id="content" tabIndex={-1} className="flex grow flex-col outline-none">
					{children}
				</div>
				<Footer />
				<KeepPlace />
				<Analytics />
			</body>
		</html>
	);
}
