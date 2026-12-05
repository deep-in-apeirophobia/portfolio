import { bundledLanguages, bundledLanguagesInfo, getSingletonHighlighter, type BundledLanguage } from "shiki";
import { CopyButton } from "./CopyButton";

const THEME = "vitesse-dark";

function resolveLanguage(language: string | undefined): BundledLanguage | undefined {
	const id = language?.trim().toLowerCase();
	if (!id) return undefined;
	// Own keys only: `in` would also accept inherited names like "constructor".
	if (Object.hasOwn(bundledLanguages, id)) return id as BundledLanguage;
	// Leaflet stores display names in some versions ("TypeScript", "C++").
	const byName = bundledLanguagesInfo.find((l) => l.name.toLowerCase() === id || l.aliases?.includes(id));
	return byName?.id as BundledLanguage | undefined;
}

function languageLabel(language: BundledLanguage | undefined, fallback: string | undefined): string {
	if (!language) return fallback?.trim() || "text";
	return bundledLanguagesInfo.find((l) => l.id === language)?.name ?? language;
}

/** A fenced code block, highlighted on the server so no highlighter ships to the browser. */
export async function CodeBlock({ code, language }: { code: string; language?: string }) {
	const lang = resolveLanguage(language);
	const highlighter = await getSingletonHighlighter({ themes: [THEME], langs: lang ? [lang] : [] });
	// Shiki escapes the code, so its output is safe to inject.
	const html = highlighter.codeToHtml(code, { lang: lang ?? "text", theme: THEME });

	return (
		<figure className="group/code relative my-6 overflow-hidden rounded-lg border border-stone-800 bg-stone-900/80">
			<figcaption className="flex items-center justify-between border-b border-stone-800 px-4 py-2 font-mono text-xs text-stone-400">
				<span>{languageLabel(lang, language)}</span>
				<CopyButton text={code} />
			</figcaption>
			<div
				className="overflow-x-auto px-4 py-4 font-mono text-sm leading-relaxed [&_pre]:bg-transparent! [&_pre]:outline-hidden"
				dangerouslySetInnerHTML={{ __html: html }}
			/>
		</figure>
	);
}
