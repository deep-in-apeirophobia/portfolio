/** Resolves after the page's load event, at the browser's next quiet moment (or 4 seconds later at most). */
export function whenIdle(): Promise<void> {
	return new Promise((resolve) => {
		// Safari has no requestIdleCallback.
		const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(() => resolve(), { timeout: 4000 }) : setTimeout(resolve, 1500));
		if (document.readyState === "complete") idle();
		else window.addEventListener("load", idle, { once: true });
	});
}
