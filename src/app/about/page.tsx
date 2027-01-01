import type { Metadata } from "next";
import HeaderBG from "@/components/HeaderBg";
import ProfileBadgeAbout from "@/components/ProfileBadgeAbout";
import { DESCRIPTION, pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({ title: "About · Atrin Hojjat", description: DESCRIPTION, path: "/about" });


export default function About() {
	return (
    <div className="w-full bg-stone-950 ">
			<main className="w-full min-h-screen relative">
				<HeaderBG />

				<div className="w-full min-h-screen py-36 px-4 md:pt-28 md:pb-12 z-20 flex md:justify-center items-center flex-col gap-12 md:gap-20 ">
					<ProfileBadgeAbout as="h1" />

					<p className="text-lg md:text-2xl p-8 rounded-lg  bg-neutral-700/30 bg-clip-padding backdrop-filter backdrop-blur-lg max-w-[90%] md:max-w-[600px] lg:-translate-x-1/4">
						I&apos;m a creative, passionate developer and love creating
						new products to improve our lives in anyway that I
						can. I&apos;m hardworking and like working with different
						teams. I continuously add new skills to my skill set by
						researching new technologies that can help both the
						customer experience and the technical infrastructure.
					</p>
					<p className="text-lg md:text-2xl p-8 rounded-lg  bg-neutral-700/30 bg-clip-padding backdrop-filter backdrop-blur-lg max-w-[90%] md:max-w-[600px] lg:translate-x-1/3">
					If you&apos;re on an adventurous journey to make an innovative and user friendly product and bridge the gap between you and your users, I&apos;m ready to accompany you through this elusive path. I&apos;m passionate about new and exciting  ideas, seeing them incorporated into users&apos; daily lives.
					</p>

				</div>
			</main>

    </div>
	);
}
