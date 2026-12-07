import EmailButton from "@/components/EmailButton";
import { AVAILABILITY } from "@/lib/contact";

export default function HeroCopy({ className = "" }: { className?: string }) {
	return (
		<div className={`[font-family:var(--font-space-grotesk)] ${className}`}>
			<h1 id="hero-title" className="max-w-5xl text-5xl font-medium leading-[1.05] tracking-tight text-balance md:text-6xl md:leading-none lg:text-7xl">
				I build the app, ship it, and keep it standing when{' '}
				<span className="[font-family:var(--font-marck-script)] text-[1.15em] font-normal tracking-normal text-indigo-300">a million people</span>{' '}
				<span className="whitespace-nowrap">show up.</span>
			</h1>

			<p className="mt-8 max-w-2xl text-lg leading-relaxed text-neutral-300 text-pretty md:text-xl md:leading-7">
				Hi, I&apos;m Atrin, a full-stack developer. I take products from the first commit to production, then keep them fast and stable as they grow. Logo Diffusion, one of my projects, has nearly 1M users and runs 25k generations a week.
			</p>

			<div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
				<EmailButton />
				<a href="#projects" className="text-lg underline decoration-neutral-500 underline-offset-4 transition-colors hover:decoration-white">
					See my work
				</a>
			</div>
			<p className="mt-6 text-base text-neutral-400">{AVAILABILITY}</p>
		</div>
	)
}
