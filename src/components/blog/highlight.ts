import { bundledLanguages, bundledLanguagesInfo, getSingletonHighlighter, type BundledLanguage } from "shiki";

const THEME = "vitesse-dark";

export type HighlightedCode = {
	/** The language's display name, or what the author typed if it isn't one Shiki knows. */
	label: string;
	/** Shiki escapes the code, so this is safe to inject. */
	html: string;
};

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

/**
 * Highlights code: on the server for published posts, in the browser for the
 * editor's preview.
 */
export async function highlightCode(code: string, language?: string): Promise<HighlightedCode> {
	const lang = resolveLanguage(language);
	const highlighter = await getSingletonHighlighter({ themes: [THEME], langs: lang ? [lang] : [] });
	return {
		label: languageLabel(lang, language),
		html: highlighter.codeToHtml(code, { lang: lang ?? "text", theme: THEME }),
	};
}
