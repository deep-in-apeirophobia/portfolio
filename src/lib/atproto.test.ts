import assert from "node:assert/strict";
import { after, afterEach, mock, test } from "node:test";
import { getBlob, getRecord, listRecords, parseAtUri } from "./atproto.ts";

const DID = "did:plc:abc";
const RECORD = parseAtUri(`at://${DID}/site.standard.document/3abc`);
const DID_DOCUMENT = {
	service: [{ id: "#atproto_pds", type: "AtprotoPersonalDataServer", serviceEndpoint: "https://pds.example" }],
};

// AbortSignal.timeout doesn't keep Node running, and nothing else is pending here.
const keepAlive = setInterval(() => {}, 1000);
after(() => clearInterval(keepAlive));
afterEach(() => mock.restoreAll());

/** Answers DID lookups, and leaves every other request to `pds`. */
function stubFetch(pds: (url: URL, signal: AbortSignal) => Promise<Response>) {
	return mock.method(globalThis, "fetch", (async (input: URL, init: RequestInit) =>
		input.hostname === "plc.directory" ? Response.json(DID_DOCUMENT) : pds(input, init.signal!)) as typeof fetch);
}

// Like Next refreshing a stale copy: the signal is ignored, so only the race ends the read.
const hang = () => new Promise<never>(() => {});
const timeout = { name: "TimeoutError" };
const list = (signal: AbortSignal) => listRecords(DID, "site.standard.document", { signal });

test("a source that never answers is a timeout, not an empty list or a missing record", async () => {
	stubFetch(hang);
	await assert.rejects(list(AbortSignal.timeout(30)), timeout);
	await assert.rejects(getRecord(RECORD, { signal: AbortSignal.timeout(30) }), timeout);
});

test("a DID lookup that never answers times out", async () => {
	mock.method(globalThis, "fetch", hang);
	await assert.rejects(list(AbortSignal.timeout(30)), timeout);
});

test("an answer that stalls halfway times out", async () => {
	stubFetch(async () => new Response(new ReadableStream({ start: (c) => c.enqueue(new TextEncoder().encode('{"rec')) })));
	await assert.rejects(list(AbortSignal.timeout(30)), timeout);
	await assert.rejects(
		getBlob(DID, "bafy", AbortSignal.timeout(30), (res) => res.arrayBuffer()),
		timeout,
	);
});

test("the limit covers all the requests together", async () => {
	// Each page of records is quick enough on its own; ten of them are not.
	const fetched = stubFetch(async () => {
		await new Promise((resolve) => setTimeout(resolve, 40));
		return Response.json({ records: [{}], cursor: "more" });
	});
	await assert.rejects(list(AbortSignal.timeout(100)), timeout);
	assert.ok(fetched.mock.callCount() < 6);
});

test("fetch gets the signal, so a hanging connection is closed", async () => {
	let seen: AbortSignal | undefined;
	stubFetch((_url, signal) => {
		seen = signal;
		return hang();
	});
	await assert.rejects(list(AbortSignal.timeout(30)), timeout);
	assert.equal(seen?.aborted, true);
});

test("nothing is requested once the time is up", async () => {
	const fetched = stubFetch(hang);
	await assert.rejects(list(AbortSignal.abort(new DOMException("late", "TimeoutError"))), timeout);
	assert.equal(fetched.mock.callCount(), 0);
});

test("a record the source says doesn't exist is null, and other failures throw", async () => {
	stubFetch(async () => Response.json({ error: "RecordNotFound" }, { status: 400 }));
	assert.equal(await getRecord(RECORD, { signal: AbortSignal.timeout(1000) }), null);
	mock.restoreAll();
	stubFetch(async () => Response.json({}, { status: 503 }));
	await assert.rejects(getRecord(RECORD, { signal: AbortSignal.timeout(1000) }), { status: 503 });
});
