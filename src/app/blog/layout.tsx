import "katex/dist/katex.min.css";

export default function BlogLayout({ children }: { children: React.ReactNode }) {
	return <div className="flex grow flex-col text-stone-300">{children}</div>;
}
