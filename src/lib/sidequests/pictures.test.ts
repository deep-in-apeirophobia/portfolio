import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { readImage, retire, shrink, within } from "./pictures.ts";

const png = await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#123" } }).png().toBuffer();
const answer = (body: Uint8Array, type: string) => new Response(new Uint8Array(body), { headers: { "content-type": type } });

test("makes a small and a large copy, named after the picture", async () => {
	const { name, files } = await shrink(png);
	assert.deepEqual(files.map(([file]) => file), [`${name}-400.webp`, `${name}-800.webp`]);
	assert.deepEqual(await Promise.all(files.map(async ([, data]) => (await sharp(data).metadata()).width)), [400, 800]);
	assert.equal((await shrink(png)).name, name);
});

test("turns a picture the way its camera held it", async () => {
	const sideways = await sharp(png).jpeg().withMetadata({ orientation: 6 }).toBuffer();
	const { width, height } = await sharp((await shrink(sideways)).files[0][1]).metadata();
	assert.deepEqual([width, height], [400, 762]);
});

test("keeps a replaced picture for a while, unless its page is gone", () => {
	const file = (name: string): [string, Buffer] => [name, Buffer.from(name)];
	const look = (now: number, ...listed: string[]) => ({ listed: new Set(listed), now, maxAge: 100 });
	const first = retire(new Map(), [{ url: "a", files: [file("a1")] }, { url: "b", files: [file("b1")] }], look(0, "a", "b"));
	assert.deepEqual([...first.keys()], ["a1", "b1"]);
	const second = retire(first, [{ url: "a", files: [file("a2")] }], look(60, "a"));
	assert.deepEqual([...second.keys()], ["a1", "a2"]);
	assert.deepEqual([...retire(second, [], look(120, "a")).keys()], ["a2"]);
});

test("only reads images, and not huge ones", async () => {
	assert.deepEqual(await readImage(answer(png, "image/png")), png);
	assert.equal(await readImage(answer(png, "text/html")), null);
	assert.equal(await readImage(answer(new Uint8Array(6 * 1024 * 1024), "image/png")), null);
});

test("stops waiting when the time is up, whatever the work is doing", async () => {
	const stuck = new Promise<string>(() => {});
	const soon = new AbortController();
	setTimeout(() => soon.abort(), 20);
	await assert.rejects(within(soon.signal, stuck), { name: "AbortError" });
	await assert.rejects(within(AbortSignal.abort(), stuck), { name: "AbortError" });
	assert.equal(await within(AbortSignal.timeout(1000), Promise.resolve("done")), "done");
});
