import type { Metadata, Viewport } from "next";
import "./globals.css";
import { marckScript, spaceGrotesk } from "./fonts";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import KeepPlace from "@/components/KeepPlace";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/blog/data";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	...pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION }),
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
		<html lang="en" className={`${marckScript.variable} ${spaceGrotesk.variable}`}>
			<body className="custom-scroll relative flex min-h-svh w-full flex-col antialiased">
				<a href="#content" className="absolute left-(--gutter) top-3 z-60 -translate-y-20 rounded-full bg-indigo-600 px-5 py-2.5 text-white focus:translate-y-0">
					Skip to content
				</a>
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
