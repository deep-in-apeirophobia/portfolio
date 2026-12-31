import type { StaticImageData } from 'next/image'

export type ProjectImage = {
	src: StaticImageData,
	alt: string,
}

export type Project = {
	name: string,
	/** Two to four words for the index row. */
	caption: string,
	/** One line. */
	summary: string,
	/** One fact worth pulling out, such as a user count. */
	highlight?: string,
	role?: string,
	/** When, for work done for someone else. */
	years?: string,

	description: string,
	poster: ProjectImage,
	/** The same poster redrawn at 5:4 with fewer, larger screens, for phones and upright tablets. */
	phonePoster: ProjectImage,
	gallery?: (ProjectImage & { label: string })[],
	stack: string[],

	link?: string,
	/** Shown where the link would be, to say why there isn't one. Only where it's known. */
	linkNote?: string,
}

export type OtherWork = {
	name: string,
	description: string,
	/** Left out for work that isn't public. */
	link?: string,
}
