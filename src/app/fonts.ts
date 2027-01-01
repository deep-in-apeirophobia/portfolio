import { Atma, Marck_Script, Space_Grotesk } from "next/font/google";

// Shared with global-error.tsx, which replaces the root layout and so has to load its own fonts.

export const spaceGrotesk = Space_Grotesk({
	variable: "--font-space-grotesk",
	subsets: ["latin"],
});

export const atma = Atma({
	variable: "--font-atma",
	subsets: ["latin"],
	weight: ["300", "400", "500", "700"]
});

export const marckScript = Marck_Script({
	variable: "--font-marck-script",
	weight: '400',
	subsets: ['latin']
});
