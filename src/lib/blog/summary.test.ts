import assert from "node:assert/strict";
import { test } from "node:test";
import { postSummary } from "./summary.ts";
import type { StandardDocument } from "./types.ts";

const post = (fields: Record<string, unknown>) =>
	({ $type: "site.standard.document", site: "", title: "", publishedAt: "", ...fields }) as StandardDocument;

const leaflet = (...blocks: unknown[]) => ({
	$type: "pub.leaflet.content",
	pages: [{ $type: "pub.leaflet.pages.linearDocument", blocks: blocks.map((block) => ({ block })) }],
});
const text = (plaintext: string) => ({ $type: "pub.leaflet.blocks.text", plaintext });
const math = { $type: "pub.leaflet.blocks.math", tex: "x = t ^ 2" };

test("prefers the description", () => {
	assert.equal(postSummary(post({ description: " A  note\n", content: leaflet(text("Body")) })), "A note");
});

test("falls back to the first paragraph with words in it", () => {
	assert.equal(postSummary(post({ description: "  ", content: leaflet(math, text(" "), text("Body")) })), "Body");
});

test("falls back to textContent for content it can't read", () => {
	assert.equal(postSummary(post({ content: { $type: "com.example.other" }, textContent: "Plain" })), "Plain");
});

test("ignores inline pages when the post keeps its pages in a blob", () => {
	const content = { ...leaflet(text("Old")), blobPages: { $type: "blob" } };
	assert.equal(postSummary(post({ content, textContent: "Current" })), "Current");
});

test("is empty when the post has no text", () => {
	assert.equal(postSummary(post({ description: "", content: leaflet(math, text("")) })), "");
});

test("survives malformed records", () => {
	assert.equal(postSummary(post({ description: 4, textContent: {}, content: { $type: "pub.leaflet.content" } })), "");
	assert.equal(postSummary(post({ content: leaflet(undefined, null) })), "");
	const pages = [{ $type: "pub.leaflet.pages.linearDocument", blocks: [null] }];
	assert.equal(postSummary(post({ content: { $type: "pub.leaflet.content", pages } })), "");
});

test("cuts long text at a word", () => {
	const summary = postSummary(post({ description: "word, ".repeat(60) }));
	assert.ok(summary.length <= 141);
	assert.match(summary, /word…$/);
	assert.equal(postSummary(post({ description: "x".repeat(300) })), `${"x".repeat(140)}…`);
});

test("never cuts an emoji in half", () => {
	const family = "👨‍👩‍👧";
	for (const emoji of ["🙂", family]) {
		assert.equal(postSummary(post({ description: "x".repeat(139) + emoji.repeat(3) })), `${"x".repeat(139)}${emoji}…`);
	}
	assert.equal(postSummary(post({ description: family.repeat(20) })), family.repeat(20));
});
