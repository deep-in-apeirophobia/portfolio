import type { Metadata } from "next";
import Chip from "@/components/chip";
import HeaderBG from "@/components/HeaderBg";
import ProfileBadgeAbout from "@/components/ProfileBadgeAbout";
import { GITHUB_URL, LINKEDIN_URL, PRIMARY_EMAIL, SECONDARY_EMAIL } from "@/lib/contact";
import { DESCRIPTION, pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({ title: "Contact Me · Atrin Hojjat", description: DESCRIPTION, path: "/contact-me" });

export default function Contact() {
  return (
    <div className="w-full bg-stone-950">
      <main className="relative min-h-screen w-full">
        <HeaderBG />
        <h1 className="sr-only">Contact Me</h1>

        <div className="z-20 flex min-h-screen w-full flex-col items-center gap-12 px-4 py-36 md:justify-center md:gap-20 md:py-12">
          <ProfileBadgeAbout />

          <div className="max-w-[90%] space-y-8 rounded-lg bg-neutral-700/30 bg-clip-padding p-8 text-lg backdrop-blur-lg backdrop-filter md:w-[600px] md:text-4xl">
            <div className="flex gap-2 max-[19.9rem]:flex-wrap">
              <span>Email:</span>
              <div className="flex flex-row flex-wrap items-center gap-2">
                <Chip
                  as="a"
                  className="bg-indigo-600 text-sm md:text-lg"
                  href={`mailto:${PRIMARY_EMAIL}`}
                >
                  {PRIMARY_EMAIL}
                </Chip>
                <Chip
                  as="a"
                  className="bg-indigo-600 text-sm md:text-lg"
                  href={`mailto:${SECONDARY_EMAIL}`}
                >
                  {SECONDARY_EMAIL}
                </Chip>
              </div>
            </div>

            <div className="flex gap-4 max-[19.9rem]:flex-wrap">
              <Chip
                as="a"
                className="bg-indigo-600 text-xl"
                href={GITHUB_URL}
              >
                Github
              </Chip>
              <Chip
                as="a"
                className="bg-indigo-600 text-xl"
                href={LINKEDIN_URL}
              >
                LinkedIn
              </Chip>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
