"use client";

import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
// The preview's code blocks render this client component. A server action's
// result can only use client components the page already bundles.
import "@/components/blog/CopyButton";
import { formatDate, mediaUrl, postUrl } from "@/lib/blog/data";
import { blocksToMarkdown, imageUrls, markdownToBlocks } from "@/lib/blog/markdown";
import { type PreviewImage, renderPreview } from "./actions";
import type { Drawing } from "./DrawingDialog";
import { type DraftImage, draftImage, fitToLimit, resolved } from "./images";
import {
	type EditablePost,
	type NewPostKey,
	PostConflictError,
	deletePost,
	listEditablePosts,
	loadPost,
	newPostKey,
	postBlocks,
	savePost,
	uploadImage,
} from "./posts";
import { Button } from "./ui";
import { type Auth, errorMessage, useAuth } from "./useAuth";

// Excalidraw is large and browser-only, so it loads when a drawing opens.
const DrawingDialog = dynamic(() => import("./DrawingDialog"), {
	ssr: false,
	loading: () => (
		<div className="fixed inset-0 z-100 grid place-items-center bg-stone-950 text-stone-400">Loading Excalidraw…</div>
	),
});

type Fields = { title: string; description: string; tags: string; markdown: string };

const EMPTY: Fields = { title: "", description: "", tags: "", markdown: "" };

type Status =
	| { kind: "idle" }
	| { kind: "error"; message: string }
	| { kind: "conflict"; message: string; rkey: string }
	| { kind: "published"; href: string };

function parseTags(value: string): string[] {
	return [...new Set(value.split(",").map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean))];
}

function imageFiles(files: FileList): File[] {
	return [...files].filter((file) => file.type.startsWith("image/"));
}

export function Editor() {
	const { auth, signIn, signOut } = useAuth();
	const agent = auth.status === "signed-in" ? auth.agent : undefined;

	const [fields, setFields] = useState<Fields>(EMPTY);
	// Images the markdown refers to as `image:<n>`.
	const [images, setImages] = useState<Map<string, DraftImage>>(new Map());
	const lastImage = useRef(0);
	const [post, setPost] = useState<EditablePost>();
	// The post open now, for async work that finishes after the user moved on.
	const openPost = useRef(post);
	useEffect(() => {
		openPost.current = post;
	}, [post]);
	// A new draft's record key, kept across publish attempts (see NewPostKey).
	const newKey = useRef<NewPostKey>(undefined);
	const [posts, setPosts] = useState<EditablePost[]>();
	const [postsError, setPostsError] = useState<string>();
	const [dirty, setDirty] = useState(false);
	// Counts edits, so a publish only marks the draft saved if nothing changed while it ran.
	const revision = useRef(0);
	const [status, setStatus] = useState<Status>({ kind: "idle" });
	// What a publish or delete is doing. It locks the form until that finishes,
	// and is kept apart from status so a late error elsewhere can't unlock it.
	const [busy, setBusy] = useState<string>();
	// Bumped when another draft opens, so image work for the old one is dropped.
	const draft = useRef(0);
	const [tab, setTab] = useState<"write" | "preview">("write");
	const [preview, setPreview] = useState<ReactNode>();
	const previewRequest = useRef(0);
	const [drawing, setDrawing] = useState<{ key?: string; scene?: ExcalidrawInitialDataState }>();
	const textarea = useRef<HTMLTextAreaElement>(null);

	const refreshPosts = useCallback(async () => {
		if (!agent) return setPosts(undefined);
		try {
			setPosts(await listEditablePosts(agent));
			setPostsError(undefined);
		} catch (err) {
			setPostsError(`Couldn't load your posts: ${errorMessage(err)}`);
		}
	}, [agent]);

	useEffect(() => {
		// Loads posts from the PDS when the session changes; setting state from that load is the point.
		// eslint-disable-next-line react-hooks/set-state-in-effect
		void refreshPosts();
	}, [refreshPosts]);

	useEffect(() => {
		if (!dirty) return;
		const warn = (event: BeforeUnloadEvent) => event.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);

	// Free the object URLs of images that were replaced or dropped.
	const shownImages = useRef(images);
	useEffect(() => {
		for (const [key, image] of shownImages.current) {
			if (images.get(key)?.src !== image.src && image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
		}
		shownImages.current = images;
	}, [images]);
	useEffect(
		() => () => {
			for (const image of shownImages.current.values()) {
				if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
			}
		},
		[],
	);

	function changed() {
		revision.current++;
		setDirty(true);
	}

	function update(field: keyof Fields, value: string) {
		setFields((prev) => ({ ...prev, [field]: value }));
		changed();
	}

	/** Images are blocks, so they go in their own paragraph at the cursor. */
	function insertBlock(text: string) {
		const cursor = tab === "write" ? textarea.current?.selectionEnd : undefined;
		setFields((prev) => {
			const at = cursor ?? prev.markdown.length;
			const before = prev.markdown.slice(0, at).trimEnd();
			const after = prev.markdown.slice(at).trimStart();
			return { ...prev, markdown: [before, text, after].filter(Boolean).join("\n\n") + (after ? "" : "\n") };
		});
		changed();
	}

	function addImage(image: DraftImage) {
		const key = `image:${++lastImage.current}`;
		setImages((prev) => new Map(prev).set(key, image));
		insertBlock(`![](${key})`);
		setTab("write");
	}

	async function addFiles(files: File[]) {
		const opened = draft.current;
		try {
			for (const file of files) {
				const image = await draftImage(await fitToLimit(file));
				if (draft.current !== opened) return URL.revokeObjectURL(image.src);
				addImage(image);
			}
		} catch (err) {
			setStatus({ kind: "error", message: errorMessage(err) });
		}
	}

	// The dialog covers the editor, so the draft can't change while this runs.
	async function saveDrawing({ png, scale }: Drawing) {
		try {
			const image = await draftImage(png, { drawing: true, scale });
			const key = drawing?.key;
			if (key) {
				// Same key, new picture: the markdown doesn't change.
				setImages((prev) => new Map(prev).set(key, image));
				changed();
			} else {
				addImage(image);
			}
		} catch (err) {
			setStatus({ kind: "error", message: errorMessage(err) });
		}
		setDrawing(undefined);
	}

	async function editDrawing(key: string) {
		const image = images.get(key);
		if (!image) return;
		const opened = draft.current;
		try {
			const { loadFromBlob } = await import("@excalidraw/excalidraw");
			const png = image.file ?? (await (await fetch(image.src)).blob());
			const scene = await loadFromBlob(png, null, null);
			// Keys restart per draft, so a late load would edit another draft's image.
			if (draft.current === opened) setDrawing({ key, scene });
		} catch {
			setStatus({ kind: "error", message: `${key} has no Excalidraw drawing in it.` });
		}
	}

	async function showPreview() {
		setTab("preview");
		const request = ++previewRequest.current;
		setPreview(undefined);
		const shown: Record<string, PreviewImage> = {};
		for (const [key, { src, aspectRatio, width }] of images) shown[key] = { src, aspectRatio, ...(width ? { width } : {}) };
		let node: ReactNode;
		try {
			node = await renderPreview(fields.markdown, shown);
		} catch (err) {
			node = <p className="text-base text-red-300">Preview failed: {errorMessage(err)}</p>;
		}
		if (request === previewRequest.current) setPreview(node);
	}

	/**
	 * Saves the draft over `target` (the open post by default), or publishes it
	 * as a new post. `reupload` sends every image's bytes again, for when the
	 * blobs may be gone.
	 */
	async function publish(target = post, { reupload = false } = {}) {
		if (!agent) return;
		const title = fields.title.trim();
		if (!title) return setStatus({ kind: "error", message: "Give the post a title first." });

		const startedAt = revision.current;
		setStatus({ kind: "idle" });
		try {
			// Upload the images the post uses that aren't in the repo yet.
			setBusy("Uploading images…");
			const uploaded = new Map(images);
			const used = new Set(imageUrls(fields.markdown));
			const fresh = new Set<string>();
			for (const key of used) {
				const image = uploaded.get(key);
				if (!image || (image.ref && !reupload)) continue;
				const file = image.file ?? (await fetchImage(image.src));
				uploaded.set(key, { ...image, file, ref: await uploadImage(agent, file) });
				fresh.add(key);
			}

			setBusy(target ? "Saving…" : "Publishing…");
			const blocks = markdownToBlocks(fields.markdown, (key) => resolved(uploaded.get(key)));
			const fieldsToSave = { title, description: fields.description.trim(), tags: parseTags(fields.tags), blocks };
			const saved = await savePost(agent, fieldsToSave, target ?? (newKey.current ??= newPostKey()));
			newKey.current = undefined;
			// The PDS deletes blobs no record references. So upload refs are kept
			// only once the post holds them, and images the post stopped using lose
			// theirs: those with local bytes upload again if they come back, and
			// those without are gone.
			setImages((prev) => {
				const next = new Map(prev);
				for (const key of fresh) if (prev.get(key) === images.get(key)) next.set(key, uploaded.get(key)!);
				for (const [key, image] of next) {
					if (used.has(key) || !image.ref) continue;
					if (image.file) next.set(key, { ...image, ref: undefined });
					else next.delete(key);
				}
				return next;
			});
			setPost(saved);
			if (revision.current === startedAt) setDirty(false);
			setStatus({ kind: "published", href: postUrl(saved) });
			void refreshPosts();
		} catch (err) {
			setStatus(
				err instanceof PostConflictError
					? { kind: "conflict", message: err.message, rkey: err.rkey }
					: { kind: "error", message: errorMessage(err) },
			);
			// Reopening a post from a fresh list gets its current version.
			void refreshPosts();
		} finally {
			setBusy(undefined);
		}
	}

	/**
	 * After a conflict, saves the whole draft, images included, over the
	 * version stored now. Only when the author asks: it drops the other change.
	 */
	async function overwrite(rkey: string) {
		if (!agent || !window.confirm("Replace the newer version of this post with your draft? The changes made elsewhere will be lost.")) return;
		let latest: EditablePost | undefined;
		setBusy("Loading the newer version…");
		try {
			latest = await loadPost(agent, rkey);
			if (!latest) {
				// Deleted elsewhere: the draft stays, unpublished, as after a delete
				// here. Its images may have lost their blobs, so copy what's still there.
				const { kept, missing } = await detach(images, { strict: false });
				replaceImages(kept, images);
				newKey.current = undefined;
				setPost(undefined);
				changed();
				const lost = missing.length > 0 ? ` ${missing.join(", ")} couldn't be copied; add them again.` : "";
				return setStatus({ kind: "error", message: `That post was deleted somewhere else. Publish to post this draft as a new one.${lost}` });
			}
		} catch (err) {
			return setStatus({ kind: "error", message: errorMessage(err) });
		} finally {
			setBusy(undefined);
		}
		// The newer version may have dropped some of these images, and the PDS
		// their blobs. The open post only becomes the saved one if this succeeds;
		// after a failure, Save conflicts again and offers this again.
		await publish(latest, { reupload: true });
	}

	/** Swaps in new versions of draft images, except ones that changed since `snapshot`. */
	function replaceImages(updated: Map<string, DraftImage>, snapshot: Map<string, DraftImage>) {
		setImages((prev) => {
			const next = new Map(prev);
			for (const [key, image] of updated) if (prev.get(key) === snapshot.get(key)) next.set(key, image);
			return next;
		});
	}

	function confirmDiscard() {
		return !dirty || window.confirm("Discard your unsaved changes?");
	}

	function startNew() {
		if (!confirmDiscard()) return;
		draft.current++;
		lastImage.current = 0;
		newKey.current = undefined;
		setFields(EMPTY);
		setImages(new Map());
		setPost(undefined);
		setDirty(false);
		setTab("write");
		setStatus({ kind: "idle" });
	}

	function edit(target: EditablePost) {
		if (!confirmDiscard()) return;
		const loaded = new Map<string, DraftImage>();
		let markdown: string;
		try {
			markdown = blocksToMarkdown(postBlocks(target.record) ?? [], (block) => {
				const key = `image:${loaded.size + 1}`;
				loaded.set(key, {
					src: mediaUrl(block.image.ref.$link),
					aspectRatio: block.aspectRatio,
					...(block.width ? { width: block.width } : {}),
					ref: block.image,
					// Drawings are PNGs; editDrawing reports it if this one isn't.
					drawing: block.image.mimeType === "image/png",
				});
				return key;
			});
		} catch (err) {
			return setStatus({ kind: "error", message: errorMessage(err) });
		}
		const { title, description = "", tags = [] } = target.record;
		draft.current++;
		lastImage.current = loaded.size;
		newKey.current = undefined;
		setFields({ title, description, tags: tags.join(", "), markdown });
		setImages(loaded);
		setPost(target);
		setDirty(false);
		setTab("write");
		setStatus({ kind: "idle" });
	}

	async function remove(target: EditablePost) {
		if (!agent || !window.confirm(`Delete “${target.record.title}”? This can't be undone.`)) return;
		// Busy disables the form, so no other post can be opened mid-delete.
		setStatus({ kind: "idle" });
		setBusy("Deleting…");
		// The draft stays, as an unpublished copy, if it's the post being deleted.
		const keepDraft = openPost.current?.rkey === target.rkey;
		try {
			// The PDS deletes blobs no record uses any more, so copy the draft's
			// images first, and delete nothing if that fails. Publishing the copy
			// uploads them again.
			const copy = keepDraft
				? await detach(images, { strict: true }).catch((err) => {
						throw new Error(`${errorMessage(err)} The post wasn't deleted.`);
					})
				: undefined;
			await deletePost(agent, target);
			if (copy) {
				replaceImages(copy.kept, images);
				setPost(undefined);
				changed();
			}
		} catch (err) {
			setStatus({ kind: "error", message: errorMessage(err) });
		} finally {
			setBusy(undefined);
		}
		await refreshPosts();
	}

	return (
		<>
			<header className="mb-10 flex flex-wrap items-center justify-between gap-4">
				<h1 className="text-4xl font-bold text-stone-50">Write</h1>
				<Account auth={auth} signIn={signIn} signOut={signOut} />
			</header>

			{/* Nothing changes mid-publish, so what's saved is what's on screen. */}
			<fieldset disabled={!!busy} className="min-w-0">
				{postsError && (
					<p role="alert" className="mb-6 text-sm text-red-300">
						{postsError}
					</p>
				)}
				{posts && posts.length > 0 && <PostList posts={posts} current={post} onEdit={edit} onDelete={remove} />}

				<div className="mb-6 flex items-center justify-between gap-4 text-sm text-stone-500">
					<p>
						{post ? (
							<>
								Editing a published post ·{" "}
								<Link href={postUrl(post)} className="text-indigo-300 hover:text-indigo-200" target="_blank">
									view
								</Link>
							</>
						) : (
							"Draft"
						)}
						{dirty && " · unsaved changes"}
					</p>
					<Button variant="quiet" onClick={startNew} disabled={!post && !dirty}>
						New post
					</Button>
				</div>

				<input
					aria-label="Title"
					placeholder="Title"
					value={fields.title}
					onChange={(e) => update("title", e.target.value)}
					className="w-full bg-transparent text-4xl font-bold leading-tight text-stone-50 outline-hidden placeholder:text-stone-700 md:text-5xl md:leading-none"
				/>
				<input
					aria-label="Description"
					placeholder="Description (optional)"
					value={fields.description}
					onChange={(e) => update("description", e.target.value)}
					className="mt-4 w-full bg-transparent text-xl text-stone-400 outline-hidden placeholder:text-stone-700"
				/>
				<input
					aria-label="Tags"
					placeholder="tags, comma separated"
					value={fields.tags}
					onChange={(e) => update("tags", e.target.value)}
					className="mt-4 w-full bg-transparent font-mono text-xs text-stone-400 outline-hidden placeholder:text-stone-700"
				/>

				<div className="mt-8 flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-stone-800 px-2 py-2">
					<div className="flex gap-1">
						<Button variant="quiet" aria-pressed={tab === "write"} onClick={() => setTab("write")} className="aria-pressed:text-stone-50">
							Write
						</Button>
						<Button variant="quiet" aria-pressed={tab === "preview"} onClick={showPreview} className="aria-pressed:text-stone-50">
							Preview
						</Button>
					</div>
					<div className="flex gap-2">
						<label className="cursor-pointer rounded-full border border-stone-700 px-4 py-1.5 text-sm font-medium text-stone-200 transition-colors hover:border-stone-500 hover:bg-stone-900 focus-within:outline-solid focus-within:outline-2 focus-within:outline-indigo-400">
							Add image
							<input
								type="file"
								accept="image/*"
								multiple
								className="sr-only"
								onChange={(e) => {
									void addFiles(imageFiles(e.target.files!));
									e.target.value = "";
								}}
							/>
						</label>
						<Button onClick={() => setDrawing({})}>Add drawing</Button>
					</div>
				</div>

				{tab === "write" ? (
					<textarea
						ref={textarea}
						aria-label="Post body (markdown)"
						placeholder={"Write in markdown.\n\nPaste or drop images here, or add a drawing."}
						value={fields.markdown}
						onChange={(e) => update("markdown", e.target.value)}
						onPaste={(e) => {
							const files = imageFiles(e.clipboardData.files);
							if (files.length === 0) return;
							e.preventDefault();
							void addFiles(files);
						}}
						onDragOver={(e) => e.preventDefault()}
						onDrop={(e) => {
							const files = imageFiles(e.dataTransfer.files);
							if (files.length === 0) return;
							e.preventDefault();
							void addFiles(files);
						}}
						className="block min-h-112 w-full resize-y rounded-b-lg border border-stone-800 bg-stone-900/60 p-4 font-mono text-sm leading-relaxed text-stone-200 outline-hidden placeholder:text-stone-600 focus:border-indigo-500/60"
					/>
				) : (
					<div className="min-h-112 rounded-b-lg border border-stone-800 px-6 py-8">
						<h2 className="text-balance text-4xl font-bold leading-tight text-stone-50">{fields.title || "Untitled"}</h2>
						{fields.description && <p className="mt-4 text-xl leading-relaxed text-stone-400">{fields.description}</p>}
						<div className="mt-10 text-lg leading-relaxed">{preview ?? <p className="text-stone-500">Rendering…</p>}</div>
					</div>
				)}

				{tab === "write" && images.size > 0 && <Attachments images={images} onEditDrawing={editDrawing} />}
			</fieldset>

			<div className="mt-8 flex flex-wrap items-center justify-end gap-4">
				<p aria-live="polite" className="mr-auto text-sm">
					{busy ? <span className="text-stone-400">{busy}</span> : <StatusText status={status} onOverwrite={overwrite} />}
				</p>
				<Button variant="primary" onClick={() => void publish()} disabled={!agent || !!busy} title={agent ? undefined : "Sign in to publish"}>
					{post ? "Save changes" : "Publish"}
				</Button>
			</div>

			{drawing && <DrawingDialog scene={drawing.scene} onSave={saveDrawing} onClose={() => setDrawing(undefined)} />}
		</>
	);
}

async function fetchImage(src: string): Promise<Blob> {
	const res = await fetch(src);
	if (!res.ok) throw new Error(`Couldn't copy the image at ${src} (HTTP ${res.status}).`);
	return res.blob();
}

/**
 * The draft's images with their bytes in hand and no blob refs, for when the
 * record holding the blobs is gone. `strict` throws if an image can't be
 * copied; otherwise that image stays as it was and its key is in `missing`.
 */
async function detach(images: Map<string, DraftImage>, { strict }: { strict: boolean }) {
	const kept = new Map<string, DraftImage>();
	const missing: string[] = [];
	for (const [key, image] of images) {
		if (image.file) {
			kept.set(key, { ...image, ref: undefined });
			continue;
		}
		try {
			const file = await fetchImage(image.src);
			kept.set(key, { ...image, file, src: URL.createObjectURL(file), ref: undefined });
		} catch (err) {
			if (strict) throw err;
			missing.push(key);
		}
	}
	return { kept, missing };
}

function Account({ auth, signIn, signOut }: { auth: Auth; signIn: () => void; signOut: () => void }) {
	switch (auth.status) {
		case "loading":
			return <p className="text-sm text-stone-500">Checking sign-in…</p>;
		case "signed-in":
			return (
				<p className="text-sm text-stone-400">
					Signed in
					{auth.handle && (
						<>
							{" "}
							as <span className="text-stone-200">@{auth.handle}</span>
						</>
					)}
					<Button variant="quiet" onClick={signOut} className="ml-1">
						Sign out
					</Button>
				</p>
			);
		case "not-authorized":
			return (
				<div className="flex flex-wrap items-center gap-3 text-sm">
					<p role="alert" className="text-red-300">
						Not authorized: <span className="font-mono">{auth.did}</span> can&apos;t publish to this blog.
					</p>
					<Button onClick={signIn}>Use another account</Button>
				</div>
			);
		case "signed-out":
			return (
				<div className="flex flex-wrap items-center gap-3 text-sm">
					{auth.error && (
						<p role="alert" className="text-red-300">
							{auth.error}
						</p>
					)}
					<Button variant="primary" onClick={signIn}>
						Sign in with Bluesky
					</Button>
				</div>
			);
	}
}

function PostList({
	posts,
	current,
	onEdit,
	onDelete,
}: {
	posts: EditablePost[];
	current?: EditablePost;
	onEdit: (post: EditablePost) => void;
	onDelete: (post: EditablePost) => void;
}) {
	return (
		<details className="mb-10 rounded-lg border border-stone-800 px-4 py-3 text-sm">
			<summary className="cursor-pointer text-stone-300">Posts written here ({posts.length})</summary>
			<ul className="mt-3 divide-y divide-stone-800/80">
				{posts.map((post) => (
					<li key={post.rkey} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
						<span className="font-mono text-xs tabular-nums text-stone-500">{formatDate(post.record.publishedAt)}</span>
						<span className={`mr-auto ${post.rkey === current?.rkey ? "text-indigo-200" : "text-stone-200"}`}>{post.record.title}</span>
						<Button variant="quiet" onClick={() => onEdit(post)}>
							Edit
						</Button>
						<Button variant="quiet" onClick={() => onDelete(post)} className="hover:text-red-300">
							Delete
						</Button>
					</li>
				))}
			</ul>
		</details>
	);
}

function Attachments({ images, onEditDrawing }: { images: Map<string, DraftImage>; onEditDrawing: (key: string) => void }) {
	return (
		<ul aria-label="Images" className="mt-4 flex flex-wrap gap-3">
			{[...images].map(([key, image]) => (
				<li key={key} className="w-36 overflow-hidden rounded-lg border border-stone-800 bg-stone-900/60 text-xs">
					{/* eslint-disable-next-line @next/next/no-img-element -- local object URLs and blog media */}
					<img src={image.src} alt="" className="h-24 w-full bg-stone-900 object-contain" />
					<div className="flex items-center justify-between gap-2 px-2 py-1.5">
						<code className="text-stone-400">{key}</code>
						{image.drawing && (
							<button type="button" onClick={() => onEditDrawing(key)} className="text-indigo-300 hover:text-indigo-200">
								Edit
							</button>
						)}
					</div>
				</li>
			))}
		</ul>
	);
}

function StatusText({ status, onOverwrite }: { status: Status; onOverwrite: (rkey: string) => void }) {
	switch (status.kind) {
		case "idle":
			return null;
		case "error":
			return <span className="text-red-300">{status.message}</span>;
		case "conflict":
			return (
				<span className="text-red-300">
					{status.message} Reopening the post from your posts loads the newer version in place of this draft, or{" "}
					<button
						type="button"
						onClick={() => onOverwrite(status.rkey)}
						className="text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 hover:text-indigo-200"
					>
						overwrite it with this draft
					</button>
					.
				</span>
			);
		case "published":
			return (
				<span className="text-stone-300">
					Published.{" "}
					<Link href={status.href} target="_blank" className="text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 hover:text-indigo-200">
						Open the post
					</Link>{" "}
					<span className="text-stone-500">(the blog can take a minute to catch up)</span>
				</span>
			);
	}
}
