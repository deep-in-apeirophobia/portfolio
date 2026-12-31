import EmailButton from "@/components/EmailButton";
import SiteLink from "@/components/SiteLink";
import { AVAILABILITY } from "@/lib/contact";

export default function HeroCopy({ className = "" }: { className?: string }) {
	return (
		<div className={className}>
			<h1 id="hero-title" className="max-w-5xl text-title text-balance">
				I build the app, ship it, and keep it standing when
				{/* The space is inside the span, or screen readers run the two words together.
				    The phrase stays on one line unless very large text leaves no room for it, and
				    its line height keeps the handwriting from making that line taller. */}
				<span>{' '}<span className="inline-block max-w-full font-script text-[1.15em] font-normal leading-[0.8] tracking-normal text-indigo-300">a million people</span></span>{' '}
				<span className="whitespace-nowrap">show up.</span>
			</h1>

			<p className="mt-6 max-w-2xl text-lead text-neutral-300 text-pretty md:mt-8">
				Hi, I&apos;m Atrin Hojjat, a full-stack developer. I take products from the first commit to production, then keep them fast and stable as they grow. I&apos;m Lead Developer at Logo Diffusion, an AI logo generator with 1.4m+ users.
			</p>

			<div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 md:mt-10">
				<EmailButton />
				<SiteLink href="/#projects" className="rounded-sm py-2.5 text-lg underline decoration-neutral-500 underline-offset-4 transition-colors hover:decoration-white">
					See my work
				</SiteLink>
			</div>
			<p className="mt-4 text-neutral-400 md:mt-6">{AVAILABILITY}</p>
		</div>
	)
}
