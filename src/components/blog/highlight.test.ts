import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { bundledLanguages, getSingletonHighlighter } from "shiki";
import { highlightCode } from "./highlight.ts";

describe("highlightCode", () => {
	test("accepts a language's id, alias or display name", async () => {
		const [byId, byAlias, byName] = await Promise.all(["typescript", "ts", "TypeScript"].map((l) => highlightCode("const a = 1;", l)));
		assert.equal(byId.label, "TypeScript");
		assert.equal(byName.label, "TypeScript");
		assert.equal(byAlias.html, byId.html);
		assert.equal(byName.html, byId.html);
		assert.match(byId.html, /style="color:#[0-9A-F]+/i);
	});

	test("shows unknown languages as plain text under the name the author typed", async () => {
		const plain = await highlightCode("a b");
		assert.equal(plain.label, "text");
		for (const language of ["no-such-language", "constructor"]) {
			assert.deepEqual(await highlightCode("a b", language), { ...plain, label: language });
		}
	});

	test("escapes the code", async () => {
		const { html } = await highlightCode("<img src=x onerror=alert(1)>");
		assert.ok(!html.includes("<img"));
	});

	test("loads only the grammars it needs", async () => {
		await highlightCode("{}", "json");
		const loaded = (await getSingletonHighlighter()).getLoadedLanguages();
		assert.ok(loaded.includes("json"));
		assert.ok(loaded.length < Object.keys(bundledLanguages).length / 10, `${loaded.length} grammars loaded`);
	});
});
