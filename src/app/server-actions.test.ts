import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

// A server action is a public endpoint, whatever page uses it. The site has
// none. Before adding one, check who can call it and what it does, then list it here.
const REVIEWED: string[] = [];

test("the site has no unreviewed server actions", () => {
	const src = path.join(import.meta.dirname, "..");
	const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) => /\.[jt]sx?$/.test(file));
	assert.ok(files.includes(path.join("app", "blog", "write", "Editor.tsx")), "found the source files");
	const actions = files.filter((file) => /^\s*(["'])use server\1/m.test(readFileSync(path.join(src, file), "utf8")));
	assert.deepEqual(actions, REVIEWED);
});
