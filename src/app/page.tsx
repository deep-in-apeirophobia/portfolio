import Chip from "@/components/chip";
import FooterGraphic from "@/components/FooterGraphic";
import ProfileBadge from "@/components/ProfileBadge";
import { Project } from "@/components/Project";
import HeroCopy from "@/components/HeroCopy";
import Services from "@/components/Services";
import HeroLoom from "@/components/string-art/HeroLoom";
import { PROJECTS } from '@/lib/projects'

const TECH_FOOTER = ["React", "Vue", "Django", "FastAPI", "Go", "Python", "Docker", "Kubernetes"]

export default function Home() {
  return (
    <div className="w-full bg-stone-950 ">
			<ProfileBadge />
			<main aria-labelledby="hero-title" className="relative flex min-h-svh w-full items-center overflow-hidden">
				<HeroLoom />
				<HeroCopy className="relative z-10 w-full max-w-6xl px-8 pt-32 pb-24 md:px-20 2xl:px-[150px]" />
			</main>

			<Services />

			<section id="projects" className="py-12 flex flex-col gap-12">
				<h4 className="px-8 md:px-20 text-4xl [font-family:var(--font-space-grotesk)]"> Projects </h4>
				{PROJECTS.map(p => (
					<Project key={p.name} project={p} />
				))}
			</section>

			<footer className="bg-black px-12 md:px-20 py-6 w-full flex flex-col md:grid md:grid-cols-3">
				<div className="w-[200px] h-[200px] self-center md:w-[300px] md:h-[300px]">
					<FooterGraphic />
				</div>
				<div className="col-span-2 flex flex-col gap-6 self-center">
					<div className="flex flex-col gap-2">
						<h4 className="text-5xl [font-family:var(--font-marck-script)]">
							Atrin Hojjat
						</h4>
						<h5 className="text-xl [font-family:var(--font-atma)] ">
							If you&apos;re looking to make an amazing app, don&apos;t hesitate to call! <br/>
							I&apos;m here to guide you through your journey.
						</h5>
					</div>

					<p className="flex gap-2 flex-wrap">
						{TECH_FOOTER.map(x => <Chip as="span" key={x}>{x}</Chip>)}
					</p>

					<div className="flex gap-2">
						<span>Email:</span>
						<div className="flex flex-col items-start gap-2">
							<Chip as="a" href="mailto:hi@atrin.dev">hi@atrin.dev</Chip>
							<Chip as="a" href="mailto:atrin.hojjat@gmail.com">atrin.hojjat@gmail.com</Chip>
							{/* <Chip as="a" href="mailto:finlayrogers213@outlook.com">finlayrogers213@outlook.com</Chip> */}
						</div>
					</div>


				</div>
				
			</footer>
    </div>
  );
}


