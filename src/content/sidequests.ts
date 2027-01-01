import type { StaticImageData } from "next/image";
import dmnSlides from "@/assets/sidequests/dmn-slides.webp";
import workoutSender from "@/assets/sidequests/workout-sender.webp";

/**
 * What this site says about a sidequest instead of what the project says
 * itself, by address. The list is still filled only from what is public: an
 * entry here for a page that is gone shows nothing. A project without a
 * picture here shows the one its own page names.
 */
export const SIDEQUEST_CARDS: Record<string, { name?: string; description?: string; picture?: StaticImageData } | undefined> = {
	"https://todoer.atrin.dev/": {
		description: "Shows you only what you need to do today. Everything else stays hidden, so you can focus on what's in front of you.",
	},
	"https://share.atrin.dev/workout-sender/": { picture: workoutSender },
	"https://deep-in-apeirophobia.github.io/dmn-slides/": {
		name: "The default mode network (DMN)",
		description:
			"For my master's thesis I'm modeling the brain and how different disorders affect it, and the DMN is central to that. This is my presentation on how it works and how our understanding of it has changed in recent years.",
		picture: dmnSlides,
	},
};
