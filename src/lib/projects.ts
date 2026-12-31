import type { OtherWork, Project } from '@/types/project'
import builder from '@/assets/posters/builder.webp'
import charts from '@/assets/posters/charts.webp'
import duProtect from '@/assets/posters/du-protect.webp'
import flow from '@/assets/posters/flow.webp'
import logoDiffusion from '@/assets/posters/logo-diffusion.webp'
import nightsky from '@/assets/posters/nightsky.webp'
import onlineClinic from '@/assets/posters/online-clinic.webp'
import pages from '@/assets/posters/pages.webp'
import logoDiffusionPhone from '@/assets/posters/phone/logo-diffusion.webp'
import suitePhone from '@/assets/posters/phone/suite.webp'
import whatWasThatAboutPhone from '@/assets/posters/phone/what-was-that-about.webp'
import nightskyPhone from '@/assets/posters/phone/nightsky.webp'
import duProtectPhone from '@/assets/posters/phone/du-protect.webp'
import onlineClinicPhone from '@/assets/posters/phone/online-clinic.webp'
import woodShopPhone from '@/assets/posters/phone/wood-shop.webp'
import planner from '@/assets/posters/planner.webp'
import suite from '@/assets/posters/suite.webp'
import whatWasThatAbout from '@/assets/posters/what-was-that-about.webp'
import woodShop from '@/assets/posters/wood-shop.webp'

export const PROJECTS: Project[] = [
	{
		name: 'Logo Diffusion',
		caption: 'AI logo generator',
		summary: 'Turns a few words, a sketch or a photo into a logo you can edit.',
		highlight: '1.4m+ users, and backend responses cut from over 5\u00a0s to under 200\u00a0ms',
		role: 'Lead Developer',
		years: '2023 to now',
		description: 'I joined in 2023 and lead development across the web app, the backend, payments and hosting. I built its image editor, where people change one part of a logo while the rest stays as it was, and cut the backend\'s response time from over five seconds to under 200 ms.',
		poster: {
			src: logoDiffusion,
			alt: '"Change one part of a logo". Logo Diffusion examples: a logo edited from Dino to Kids in the same style, an LD symbol in colour and in soap foam, a logo stitched on a shoe, owl variations, and logos made from words and a photo.',
		},
		phonePoster: {
			src: logoDiffusionPhone,
			alt: '"Change one part of a logo". A cartoon logo that says Dino, and the same logo edited to say Kids.',
		},
		stack: ['React', 'FastAPI', 'MongoDB', 'TailwindCSS', 'Stripe', 'Docker', 'Kubernetes'],
		link: 'https://logodiffusion.com',
	},
	{
		name: 'Infoflo tools',
		caption: 'Custom business tools',
		summary: 'Business tools built for Infoflo: a planner, charts, a flow designer, a page builder, forms and tables.',
		role: 'Sole developer',
		years: '2023 to 2025',
		description: 'I built all of them on my own. People drag tasks across a calendar, draw trend lines on price charts, connect steps into automations with the flow designer, and put together pages, forms and tables without each one being coded by hand.',
		poster: {
			src: suite,
			alt: '"Six tools, one developer". Side by side: an automation flow, a price chart, a project planner, a page builder, a product table and a form.',
		},
		phonePoster: {
			src: suitePhone,
			alt: '"Six tools, one developer". A price chart with a trend line drawn on it, above a project planner.',
		},
		gallery: [
			{
				label: 'Charts',
				src: charts,
				alt: '"Draw on a chart". A price chart with a trend line and an arrow drawn on it, beside a close-up of the drawing toolbar.',
			},
			{
				label: 'Flow designer',
				src: flow,
				alt: '"Join steps into a flow". A flow that starts with a new order, checks stock, then sends an email or creates a restock task.',
			},
			{
				label: 'Planner',
				src: planner,
				alt: '"Drag a plan into shape". A project calendar with one task lifted out of its row, as if being dragged.',
			},
			{
				label: 'Page builder',
				src: builder,
				alt: '"Build a page from blocks". A web page being assembled from blocks, with the list of blocks enlarged beside it.',
			},
			{
				label: 'Forms and tables',
				src: pages,
				alt: '"Forms and tables, no code". A product table with stock levels next to a form for creating a workshop.',
			},
		],
		linkNote: 'Client work, no public link',
		stack: ['Vue', 'Nuxt', 'TypeScript', 'Pinia', 'Quasar', 'ECharts', 'Vue Flow', 'TailwindCSS'],
	},
	{
		name: 'What Was That About',
		caption: 'Searchable recordings',
		summary: 'A desktop app that turns recordings into text you can search, in Persian, English and many more languages.',
		role: 'My own project',
		description: 'Long recordings are hard to search, and most tools want you to upload them. This app transcribes audio and video on your own computer, then lets you click a sentence to hear it, take notes and search every recording. If you turn on the optional AI features, you can also ask questions and get summaries. It runs on Windows, Linux and macOS.',
		poster: {
			src: whatWasThatAbout,
			alt: '"Search what was said". The app showing a Persian meeting transcript above its waveform, with one answer about the meeting and two action items enlarged beside it.',
		},
		phonePoster: {
			src: whatWasThatAboutPhone,
			alt: '"Search what was said". A question about a recording with its answer, which links to moments in it, above a list of action items.',
		},
		stack: ['Rust', 'Tauri', 'React', 'TypeScript', 'SQLite', 'whisper.cpp'],
		link: 'https://github.com/deep-in-apeirophobia/what-was-that-about',
	},
	{
		name: 'Nightsky',
		caption: 'Learn the stars',
		summary: 'A star chart that teaches you the constellations and shows what your phone is pointing at.',
		role: 'My own project',
		description: 'Trace the Big Dipper, follow it to Polaris, then point your phone at the real sky. Nightsky has short challenges, a guided tour of what is up where you are, and a beginner\'s guide. It installs as an app and works offline.',
		poster: {
			src: nightsky,
			alt: '"Point your phone at the stars". The Big Dipper over a mountain lake at dusk, beside a tour step for the Little Dipper and a live view of Orion on a phone.',
		},
		phonePoster: {
			src: nightskyPhone,
			alt: '"Point your phone at the stars". The Big Dipper over a mountain lake at dusk, beside a tour step for the Little Dipper on a phone.',
		},
		stack: ['JavaScript', 'Canvas', 'PWA', 'Go'],
		link: 'https://nightsky.atrin.dev',
	},
	{
		name: 'Du Protect Solutions',
		caption: 'Roadside video calls',
		summary: 'Lets an officer and a driver talk by video instead of at the car window, and keeps the driver\'s tickets and documents in the app.',
		role: 'App and backend developer',
		years: '2022 to 2023',
		description: 'I built the iOS and Android app and the backend behind it. An officer finds the driver by number plate and starts a video call, which rings like a normal phone call even when the phone is locked.',
		poster: {
			src: duProtect,
			alt: '"Tickets and documents in one app". Two screens from the Du Protect Solutions app: a home screen with a speeding ticket, and a list of uploaded documents such as a license, car registration and passport.',
		},
		phonePoster: {
			src: duProtectPhone,
			alt: '"Tickets and documents in one app". The app\'s home screen with a speeding ticket, behind its list of uploaded documents.',
		},
		linkNote: 'Client work, no public link',
		stack: ['React Native', 'Java', 'Objective-C', 'Django', 'Celery', 'Jitsi', 'WebRTC', 'Docker'],
	},
	{
		name: 'Online Clinic',
		caption: 'Doctor visits online',
		summary: 'Patients find a doctor, start a visit and message the clinic from home.',
		role: 'Full-stack developer',
		years: '2021 to 2022',
		description: 'On a small team, I wrote most of the sign-in and online visit code, front end and backend. Patients also arrange lab tests and medicine delivery, and doctors see who is waiting, answer them, and keep track of their visits and earnings.',
		poster: {
			src: onlineClinic,
			alt: '"See a doctor from home". Online Clinic screens: a list of doctors, a table of visits, a support chat, and totals for open and closed visits.',
		},
		phonePoster: {
			src: onlineClinicPhone,
			alt: '"See a doctor from home". Two doctors to choose from, and a chat about sending in test results.',
		},
		stack: ['React', 'Next.js', 'Redux', 'Django', 'PostgreSQL', 'Celery', 'Docker'],
	},
	{
		name: 'Online Wood Shop',
		caption: 'Marketplace for wood',
		summary: 'Compare sellers of boards and panels, and pay in cash or by cheque.',
		role: 'Front-end developer',
		years: '2022',
		description: 'I wrote most of the front end, from search and filters to the cart and payment pages. Cheques can be spread over one, two or three months.',
		poster: {
			src: woodShop,
			alt: '"Pay in cash or by cheque". Online Wood Shop screens: a filtered list of boards and panels, a product page, and two sellers offering cash and cheque prices.',
		},
		phonePoster: {
			src: woodShopPhone,
			alt: '"Pay in cash or by cheque". Four products with their prices, above a list of sellers offering cash and cheque payments.',
		},
		stack: ['React', 'Next.js', 'Redux', 'Material UI', 'Sass'],
	},
]

export const ALSO_WORKED_ON: OtherWork[] = [
	{
		name: 'EDHTop16',
		description: 'Early front-end work on a site that tracks competitive Magic: The Gathering tournaments.',
		link: 'https://edhtop16.com',
	},
	{
		name: 'See the Trafficking Signs',
		description: 'Deployment, upgrades and mobile fixes for the Joy Smith Foundation\'s awareness site.',
		link: 'https://traffickingsigns.ca',
	},
	{
		name: 'Meeting transcription service',
		description: 'Built with a team of four to transcribe and sort live meetings, with an audio player that keeps its place in the transcript.',
	},
]
