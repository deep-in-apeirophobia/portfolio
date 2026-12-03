"use client";

import { Excalidraw, exportToBlob } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import { useState } from "react";
import { MAX_IMAGE_BYTES, formatBytes } from "./images";
import { Button } from "./ui";

export type Drawing = { png: Blob; scale: number };

/**
 * Excalidraw in a full-screen dialog. Saving exports a PNG with the scene
 * embedded in it, so the drawing can be opened and edited again later.
 */
export default function DrawingDialog({
	scene,
	onSave,
	onClose,
}: {
	scene?: ExcalidrawInitialDataState;
	onSave: (drawing: Drawing) => void;
	onClose: () => void;
}) {
	const [api, setApi] = useState<ExcalidrawImperativeAPI>();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string>();
	// Excalidraw only reads initialData on mount. Embedded scenes don't keep
	// the theme, so always start dark to match the blog (and the export).
	const [initialData] = useState<ExcalidrawInitialDataState>(() => ({
		...scene,
		appState: { ...scene?.appState, theme: "dark" },
		scrollToContent: true,
	}));

	async function save() {
		if (!api) return;
		const elements = api.getSceneElements();
		if (elements.length === 0) return setError("Draw something first.");

		setSaving(true);
		setError(undefined);
		try {
			const appState = api.getAppState();
			let size = 0;
			// A 2× export stays sharp on high-density screens; fall back to 1× to fit the blob limit.
			for (const scale of [2, 1]) {
				const png = await exportToBlob({
					elements,
					files: api.getFiles(),
					mimeType: "image/png",
					appState: { ...appState, exportEmbedScene: true, exportBackground: true, exportWithDarkMode: appState.theme === "dark" },
					getDimensions: (width: number, height: number) => ({ width: width * scale, height: height * scale, scale }),
				});
				if (png.size <= MAX_IMAGE_BYTES) return onSave({ png, scale });
				size = png.size;
			}
			setError(`This drawing exports to ${formatBytes(size)}, over the 1 MB limit. Images pasted into it take the most space.`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Couldn't export the drawing.");
		}
		setSaving(false);
	}

	return (
		<div role="dialog" aria-modal="true" aria-label="Drawing" className="fixed inset-0 z-[100] flex flex-col bg-stone-950 [font-family:var(--font-space-grotesk)]">
			<div className="flex flex-wrap items-center gap-3 border-b border-stone-800 px-4 py-2">
				<h2 className="mr-auto text-sm font-medium text-stone-200">{scene ? "Edit drawing" : "New drawing"}</h2>
				{error && (
					<p role="alert" className="text-sm text-red-300">
						{error}
					</p>
				)}
				{/* A finished export still saves, so Cancel waits for it. */}
				<Button variant="quiet" onClick={onClose} disabled={saving}>
					Cancel
				</Button>
				<Button variant="primary" onClick={save} disabled={!api || saving}>
					{saving ? "Exporting…" : scene ? "Save drawing" : "Insert drawing"}
				</Button>
			</div>
			<div className="min-h-0 flex-1">
				<Excalidraw
					initialData={initialData}
					excalidrawAPI={setApi}
					UIOptions={{ canvasActions: { export: false, loadScene: false, saveAsImage: false, saveToActiveFile: false } }}
				/>
			</div>
		</div>
	);
}
