/**
 * The bookkeeping for fading between pictures stacked in one box, kept free
 * of the DOM so it can be tested.
 *
 * The layers are listed bottom first. The bottom one is always fully opaque,
 * so the box is never empty, and each layer above it is on its way in or out.
 * Choosing a picture never changes what is on screen at that instant; it only
 * changes where each layer is heading. That holds when the visitor changes
 * their mind half-way through a fade, however many times.
 */
export type Layer = { item: number, opacity: number, target: 0 | 1 }

/** The stack after `item` is chosen. */
export function choose(stack: Layer[], item: number): Layer[] {
	const at = stack.findIndex(layer => layer.item === item)
	if (at < 0) {
		// A picture that is not on screen goes underneath, already opaque, and
		// everything above fades away to uncover it.
		return [{ item, opacity: 1, target: 1 }, ...stack.map(layer => ({ ...layer, target: 0 as const }))]
	}
	// A picture that is still on screen fades back in from where it is. What is
	// above it fades out; what is below stays until it is covered.
	return stack.map((layer, i) => i < at ? layer : { ...layer, target: i === at ? 1 : 0 })
}

/** The stack after every layer has moved `amount` (0 to 1) towards where it is heading. */
export function advance(stack: Layer[], amount: number): Layer[] {
	const moved = stack
		.map(layer => ({
			...layer,
			opacity: layer.target === 1 ? Math.min(1, layer.opacity + amount) : Math.max(0, layer.opacity - amount),
		}))
		.filter(layer => layer.opacity > 0 || layer.target === 1)
	// Anything under a layer that has finished fading in can no longer be seen.
	const cover = moved.findLastIndex(layer => layer.opacity === 1 && layer.target === 1)
	return cover > 0 ? moved.slice(cover) : moved
}

/** Whether every layer has arrived. */
export function settled(stack: Layer[]): boolean {
	return stack.every(layer => layer.opacity === layer.target)
}
