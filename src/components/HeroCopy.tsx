import EmailButton from "@/components/EmailButton";
import SiteLink from "@/components/SiteLink";
import { AVAILABILITY } from "@/lib/contact";

export default function HeroCopy({ className = "" }: { className?: string }) {
	return (
		<div className={`[font-family:var(--font-space-grotesk)] ${className}`}>
			<h1 id="hero-title" className="max-w-5xl text-5xl font-medium leading-[1.05] tracking-tight text-balance md:text-6xl md:leading-none lg:text-7xl">
				I build the app, ship it, and keep it standing when
				{/* The space is inside a span, or screen readers run the two words together. At the widths where
				    the phrase fits on one line it is kept there, so it doesn't rewrap when its font arrives. */}
				<span>{' '}<span className="[font-family:var(--font-marck-script)] text-[1.15em] font-normal tracking-normal text-indigo-300 min-[1100px]:max-[1535px]:whitespace-nowrap">a million people</span></span>{' '}
				<span className="whitespace-nowrap">show up.</span>
			</h1>

			<p className="mt-8 max-w-2xl text-lg leading-relaxed text-neutral-300 text-pretty md:text-xl md:leading-7">
				Hi, I&apos;m Atrin, a full-stack developer. I take products from the first commit to production, then keep them fast and stable as they grow. Logo Diffusion, one of my projects, has 1.4m+ users and runs 25k generations a week.
			</p>

			<div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
				<EmailButton />
				<SiteLink href="/#projects" className="text-lg underline decoration-neutral-500 underline-offset-4 transition-colors hover:decoration-white">
					See my work
				</SiteLink>
			</div>
			<p className="mt-6 text-base text-neutral-400">{AVAILABILITY}</p>
		</div>
	)
}
