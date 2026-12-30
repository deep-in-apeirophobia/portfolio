import type { StaticImageData } from "next/image";
import dmnSlides from "@/assets/sidequests/dmn-slides.webp";
import workoutSender from "@/assets/sidequests/workout-sender.webp";

/**
 * What this site adds to a project that doesn't say it itself, by address. The
 * list is still filled only from what is public: an entry here for a page that
 * is gone shows nothing.
 */
export const EXTRAS: Record<string, { picture?: StaticImageData; note?: string } | undefined> = {
	"https://todoer.atrin.dev/": { note: "Opens on a Bluesky sign-in" },
	"https://share.atrin.dev/workout-sender/": { picture: workoutSender },
	"https://deep-in-apeirophobia.github.io/dmn-slides/": { picture: dmnSlides },
};
