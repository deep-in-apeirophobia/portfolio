import type { Metadata } from "next";
import "./globals.css";
import { atma, marckScript, spaceGrotesk } from "./fonts";
import Menu from "@/components/Menu";
import { PostHogProvider } from "@/components/PostHogProvider";
import LoadingScreenProvider from "@/components/LoadingScreen";

export const metadata: Metadata = {
	title: "Atrin's Portfolio",
	description: "A showcase of my work as an expert full-stack developer",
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

				<noscript>
					<style>{`.page-loader { display: none !important; }`}</style>
				</noscript>
				<PostHogProvider>
					<LoadingScreenProvider>
						<Menu />
						{children}
					</LoadingScreenProvider>
				</PostHogProvider>
			</body>
		</html>
	);
}
