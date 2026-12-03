import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { blocksToMarkdown, blocksToPlaintext, imageUrls, markdownToBlocks, roundTripsExactly, type ResolvedImage } from "./markdown.ts";

const blob = (cid: string) => ({ $type: "blob" as const, ref: { $link: cid }, mimeType: "image/png", size: 1234 });

const IMAGES: Record<string, ResolvedImage> = {
	"image:1": { image: blob("bafkreione"), aspectRatio: { width: 800, height: 600 } },
	"image:2": { image: blob("bafkreitwo"), aspectRatio: { width: 300, height: 300 } },
};

const convert = (markdown: string) => markdownToBlocks(markdown, (url) => IMAGES[url]);

const facet = (byteStart: number, byteEnd: number, feature: string, extra: object = {}) => ({
	index: { byteStart, byteEnd },
	features: [{ $type: `pub.leaflet.richtext.facet#${feature}`, ...extra }],
});

describe("markdownToBlocks", () => {
	test("headings and paragraphs", () => {
		assert.deepEqual(convert("# Title\n\nHello there.\n\n### Small"), [
			{ $type: "pub.leaflet.blocks.header", level: 1, plaintext: "Title" },
			{ $type: "pub.leaflet.blocks.text", plaintext: "Hello there." },
			{ $type: "pub.leaflet.blocks.header", level: 3, plaintext: "Small" },
		]);
	});

	test("facet offsets count UTF-8 bytes", () => {
		// "é" and "ö" are 2 bytes each, "🎉" is 4 (and 2 UTF-16 code units).
		const [block] = convert("Héllo **wörld** 🎉 `x`");
		assert.deepEqual(block, {
			$type: "pub.leaflet.blocks.text",
			plaintext: "Héllo wörld 🎉 x",
			facets: [facet(7, 13, "bold"), facet(19, 20, "code")],
		});
	});

	test("nested marks, links and strikethrough", () => {
		const [block] = convert("***both*** [see **this**](https://example.com) ~~gone~~ https://atrin.dev");
		assert.deepEqual(block, {
			$type: "pub.leaflet.blocks.text",
			plaintext: "both see this gone https://atrin.dev",
			facets: [
				facet(0, 4, "bold"),
				facet(0, 4, "italic"),
				facet(5, 13, "link", { uri: "https://example.com" }),
				facet(9, 13, "bold"),
				facet(14, 18, "strikethrough"),
				facet(19, 36, "link", { uri: "https://atrin.dev" }),
			],
		});
	});

	test("reference links", () => {
		const [block] = convert("Read [the docs][docs].\n\n[docs]: https://atproto.com");
		assert.deepEqual(block, {
			$type: "pub.leaflet.blocks.text",
			plaintext: "Read the docs.",
			facets: [facet(5, 13, "link", { uri: "https://atproto.com" })],
		});
	});

	test("soft line breaks read as spaces, hard breaks stay", () => {
		assert.deepEqual(convert("one\ntwo\\\nthree"), [{ $type: "pub.leaflet.blocks.text", plaintext: "one two\nthree" }]);
	});

	test("fenced code keeps its language", () => {
		assert.deepEqual(convert("```ts\nconst a = 1;\n```\n\n```\nplain\n```"), [
			{ $type: "pub.leaflet.blocks.code", plaintext: "const a = 1;", language: "ts" },
			{ $type: "pub.leaflet.blocks.code", plaintext: "plain" },
		]);
	});

	test("horizontal rules", () => {
		assert.deepEqual(convert("a\n\n---\n\nb").map((b) => b.$type), [
			"pub.leaflet.blocks.text",
			"pub.leaflet.blocks.horizontalRule",
			"pub.leaflet.blocks.text",
		]);
	});

	test("lists, nesting and task items", () => {
		const blocks = convert("- one\n  - nested\n- two\n  1. first\n- [x] done\n\n3. three\n4. four\n   1. sub");
		assert.deepEqual(blocks, [
			{
				$type: "pub.leaflet.blocks.unorderedList",
				children: [
					{
						content: { $type: "pub.leaflet.blocks.text", plaintext: "one" },
						children: [{ content: { $type: "pub.leaflet.blocks.text", plaintext: "nested" } }],
					},
					{
						content: { $type: "pub.leaflet.blocks.text", plaintext: "two" },
						orderedListChildren: {
							$type: "pub.leaflet.blocks.orderedList",
							children: [{ content: { $type: "pub.leaflet.blocks.text", plaintext: "first" } }],
						},
					},
					{ content: { $type: "pub.leaflet.blocks.text", plaintext: "done" }, checked: true },
				],
			},
			{
				$type: "pub.leaflet.blocks.orderedList",
				startIndex: 3,
				children: [
					{ content: { $type: "pub.leaflet.blocks.text", plaintext: "three" } },
					{
						content: { $type: "pub.leaflet.blocks.text", plaintext: "four" },
						children: [{ content: { $type: "pub.leaflet.blocks.text", plaintext: "sub" } }],
					},
				],
			},
		]);
	});

	test("a nested numbered list keeps its start number", () => {
		// A list starting past 1 can't interrupt a paragraph, so it needs the blank line.
		const [list] = convert("1. one\n\n   7. seven\n   8. eight");
		assert.deepEqual(list, {
			$type: "pub.leaflet.blocks.orderedList",
			children: [
				{
					content: { $type: "pub.leaflet.blocks.text", plaintext: "one" },
					orderedListChildren: {
						$type: "pub.leaflet.blocks.orderedList",
						children: [
							{ content: { $type: "pub.leaflet.blocks.text", plaintext: "seven" } },
							{ content: { $type: "pub.leaflet.blocks.text", plaintext: "eight" } },
						],
						startIndex: 7,
					},
				},
			],
		});
		assert.equal(roundTripsExactly([list]), true);
	});

	test("a loose list item's paragraphs join into one block", () => {
		const [list] = convert("- first **para**\n\n  second\n- next");
		assert.deepEqual(list, {
			$type: "pub.leaflet.blocks.unorderedList",
			children: [
				{ content: { $type: "pub.leaflet.blocks.text", plaintext: "first para\n\nsecond", facets: [facet(6, 10, "bold")] } },
				{ content: { $type: "pub.leaflet.blocks.text", plaintext: "next" } },
			],
		});
	});

	test("a quote's paragraphs merge into one blockquote", () => {
		assert.deepEqual(convert("> first\n>\n> *second*\n>\n> ```\n> code\n> ```"), [
			{ $type: "pub.leaflet.blocks.blockquote", plaintext: "first\n\nsecond", facets: [facet(7, 13, "italic")] },
			{ $type: "pub.leaflet.blocks.code", plaintext: "code" },
		]);
	});

	test("images become image blocks and split paragraphs", () => {
		assert.deepEqual(convert("![A sketch](image:1)\n\nBefore ![](image:2) after"), [
			{ $type: "pub.leaflet.blocks.image", ...IMAGES["image:1"], alt: "A sketch" },
			{ $type: "pub.leaflet.blocks.text", plaintext: "Before" },
			{ $type: "pub.leaflet.blocks.image", ...IMAGES["image:2"] },
			{ $type: "pub.leaflet.blocks.text", plaintext: "after" },
		]);
	});

	test("an image can be a list item", () => {
		const [list] = convert("- ![pic](image:2)");
		assert.deepEqual(list, {
			$type: "pub.leaflet.blocks.unorderedList",
			children: [{ content: { $type: "pub.leaflet.blocks.image", ...IMAGES["image:2"], alt: "pic" } }],
		});
	});

	test("unattached images, tables and footnotes are errors with a line number", () => {
		assert.throws(() => convert("Hi\n\n![x](https://example.com/a.png)"), /^Error: Line 3: https:\/\/example\.com\/a\.png isn't attached/);
		assert.throws(() => convert("| a |\n| - |\n| b |"), /^Error: Line 1: table isn't supported/);
		assert.throws(() => convert("Note[^1]\n\n[^1]: text"), /isn't supported/);
		assert.throws(() => convert("# Title ![](image:1)"), /Line 1: Images need to be on their own line/);
	});

	test("empty input has no blocks", () => {
		assert.deepEqual(convert(""), []);
		assert.deepEqual(convert("  \n\n"), []);
	});
});

describe("imageUrls", () => {
	test("finds inline and reference images in order", () => {
		assert.deepEqual(imageUrls("![a](image:2)\n\n- ![b][pic]\n\n[pic]: image:1"), ["image:2", "image:1"]);
	});
});

describe("blocksToMarkdown", () => {
	const imageUrl = (block: { image: { ref: { $link: string } } }) =>
		Object.keys(IMAGES).find((url) => IMAGES[url].image.ref.$link === block.image.ref.$link)!;

	// Converting back and forth must not change the blocks, even if the markdown is spelled differently.
	const ROUND_TRIPS = {
		inline: "Héllo **wörld**, *it* is `code` and ~~gone~~ with [a **bold** link](https://example.com).",
		marks: "***both*** and *a **b** c* then [`code link`](https://x.dev)",
		escaping: "2 * 3 * 4 = 24, not # or _under_score_ or [brackets] or <html>",
		breaks: "line one\\\nline two",
		headings: "# One\n\n## Two **bold**\n\n###### Six",
		code: "```ts\nconst a = `tick`;\n```\n\n```\n# not a heading\n```",
		quote: "> first\n>\n> second with [link](https://a.b)",
		lists: "- a\n  - b\n    1. c\n- [ ] todo\n- [x] done\n\n7. seven\n8. eight\n   - inner\n\n- loose\n\n  para",
		images: "![Drawing](image:1)\n\ntext\n\n- ![x](image:2)",
		rule: "above\n\n---\n\nbelow",
	};

	for (const [name, markdown] of Object.entries(ROUND_TRIPS)) {
		test(`round-trips ${name}`, () => {
			const blocks = convert(markdown);
			assert.deepEqual(convert(blocksToMarkdown(blocks, imageUrl)), blocks);
		});
	}

	test("writes readable markdown", () => {
		const blocks = convert("# Hi\n\n* one\n* **two**\n\n***\n\n![x](image:1)");
		assert.equal(blocksToMarkdown(blocks, imageUrl), "# Hi\n\n- one\n- **two**\n\n---\n\n![x](image:1)\n");
	});

	test("refuses blocks the editor didn't write", () => {
		assert.throws(() => blocksToMarkdown([{ $type: "pub.leaflet.blocks.poll" }], imageUrl), /can't edit pub\.leaflet\.blocks\.poll/);
	});
});

describe("blocksToPlaintext", () => {
	test("joins block text without markup", () => {
		const blocks = convert("# Title\n\nSome **bold** text.\n\n- one\n  - two\n\n![Alt text](image:1)\n\n---\n\n```js\nx()\n```");
		assert.equal(blocksToPlaintext(blocks), "Title\n\nSome bold text.\n\none\ntwo\n\nAlt text\n\nx()");
	});
});

describe("roundTripsExactly", () => {
	// The PDS returns record keys in DAG-CBOR order (shorter keys first), not
	// the order the editor wrote them in.
	const cborOrder = (value: unknown): unknown => {
		if (Array.isArray(value)) return value.map(cborOrder);
		if (typeof value !== "object" || value === null) return value;
		const keys = Object.keys(value).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
		return Object.fromEntries(keys.map((key) => [key, cborOrder((value as Record<string, unknown>)[key])]));
	};
	const written = convert(
		"# Notes\n\nSome **bold** and a [link](https://example.com).\n\n![a sketch](image:1)\n\n1. one\n   - nested\n2. two\n\n```ts\nconst x = 1;\n```\n\n> quoted",
	);

	test("accepts what the editor writes, as the PDS returns it", () => {
		assert.equal(roundTripsExactly(cborOrder(written) as typeof written), true);
	});

	test("rejects fields markdown can't hold", () => {
		const fullBleed = written.map((block) => (block.$type === "pub.leaflet.blocks.image" ? { ...block, fullBleed: true } : block));
		assert.equal(roundTripsExactly(fullBleed), false);
	});

	test("nested marks of one kind stay editable", () => {
		const nested = convert("__foo __bar__ baz__ and *a *b* c*");
		assert.deepEqual(nested, [
			{ $type: "pub.leaflet.blocks.text", plaintext: "foo bar baz and a b c", facets: [facet(0, 11, "bold"), facet(16, 21, "italic")] },
		]);
		assert.equal(roundTripsExactly(nested), true);
	});

	test("adjacent runs of one mark stay editable", () => {
		const joined = convert("[one](https://a.com)[two](https://a.com) **a**__b__");
		assert.deepEqual(joined, [
			{
				$type: "pub.leaflet.blocks.text",
				plaintext: "onetwo ab",
				facets: [facet(0, 6, "link", { uri: "https://a.com" }), facet(7, 9, "bold")],
			},
		]);
		assert.equal(roundTripsExactly(joined), true);
	});

	test("rejects blocks the editor doesn't write", () => {
		assert.equal(roundTripsExactly([...written, { $type: "pub.leaflet.blocks.math", tex: "x^2" }]), false);
	});
});
