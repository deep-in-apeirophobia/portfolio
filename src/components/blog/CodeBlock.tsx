import { CopyButton } from "./CopyButton";
import { highlightCode, type HighlightedCode } from "./highlight";

/** A fenced code block, highlighted on the server so readers never download a highlighter. */
export async function CodeBlock({ code, language }: { code: string; language?: string }) {
	return <CodeFigure code={code} {...await highlightCode(code, language)} />;
}

/** A code block that is already highlighted. */
export function CodeFigure({ code, label, html }: { code: string } & HighlightedCode) {
	return (
		<figure className="group/code relative my-6 overflow-hidden rounded-lg border border-stone-800 bg-stone-900/80">
			<figcaption className="flex items-center justify-between border-b border-stone-800 px-4 py-2 font-mono text-xs text-stone-400">
				<span>{label}</span>
				<CopyButton text={code} />
			</figcaption>
			<div
				className="overflow-x-auto px-4 py-4 font-mono text-sm leading-relaxed [&_pre]:bg-transparent! [&_pre]:outline-hidden"
				dangerouslySetInnerHTML={{ __html: html }}
			/>
		</figure>
	);
}
