import "katex/dist/katex.min.css";

export default function BlogLayout({ children }: { children: React.ReactNode }) {
	return <div className="min-h-screen w-full bg-stone-950 text-stone-300">{children}</div>;
}
