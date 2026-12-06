import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { postSegment, rkeyFromSegment, slugify } from "./slug.ts";

const RKEY = "3mbkqdvsaxc25";

describe("slugify", () => {
	test("joins lowercase words with hyphens", () => {
		assert.equal(slugify("Hello, World! It's 2026"), "hello-world-its-2026");
	});
	test("drops accents and leaves no stray hyphens", () => {
		assert.equal(slugify("  Café — naïve résumé?  "), "cafe-naive-resume");
	});
	test("is empty when the title has no ASCII letters or digits", () => {
		assert.equal(slugify("سلام دنیا"), "");
	});
	test("cuts long titles at a word break", () => {
		const slug = slugify("word ".repeat(30));
		assert.ok(slug.length <= 60);
		assert.match(slug, /^(word-)*word$/);
	});
});

describe("post segments", () => {
	test("put the slug before the rkey", () => {
		assert.equal(postSegment(RKEY, "My first post"), `my-first-post-${RKEY}`);
	});
	test("fall back to the bare rkey when there's no slug", () => {
		assert.equal(postSegment(RKEY, "!!!"), RKEY);
	});
	test("leave non-TID rkeys alone, since they can't be parsed back out", () => {
		assert.equal(postSegment("self", "About"), "self");
	});
	test("parse back to the rkey from any slug", () => {
		assert.equal(rkeyFromSegment(`my-first-post-${RKEY}`), RKEY);
		assert.equal(rkeyFromSegment(`an-old-title-${RKEY}`), RKEY);
		assert.equal(rkeyFromSegment(RKEY), RKEY);
		assert.equal(rkeyFromSegment("not-a-tid"), "not-a-tid");
	});
});
