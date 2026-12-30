import { expect, test as base } from "@playwright/test";

/** A page that stays off the network and fails the test if anything on it breaks. */
const test = base.extend({
	page: async ({ page, baseURL }, run) => {
		const problems: string[] = [];
		page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.stack ?? error}`));
		page.on("response", (response) => {
			if (response.status() >= 400) problems.push(`${response.url()} answered ${response.status()}`);
		});
		// /monitoring and /ingest are this site's proxies to Sentry and PostHog.
		await page.context().route(
			(url) => url.origin !== baseURL || /^\/(monitoring|ingest)(\/|$)/.test(url.pathname),
			(route) => route.fulfill({ contentType: "text/html", body: "" }),
		);
		await run(page);
		expect(problems).toEqual([]);
	},
});

for (const path of ["/", "/about", "/contact-me", "/sidequests", "/blog"]) {
	test(`${path} loads`, async ({ page }) => {
		const response = await page.goto(path);
		expect(response?.status()).toBe(200);
		await expect(page.getByRole("main")).toBeVisible();
		// Scripts end the loading screen, so this also says that they ran.
		await expect(page.locator('.page-loader[data-state="loading"]')).toHaveCount(0);

		// The names are from offline.mjs.
		if (path === "/sidequests") await expect(page.getByRole("link", { name: "Smoke test sidequest" })).toBeVisible();
		if (path === "/blog") await expect(page.getByRole("link", { name: "Smoke test post" })).toBeVisible();
	});
}

test("the menu opens and goes to a page", async ({ page }) => {
	await page.goto("/");
	const button = page.getByRole("button", { name: "Menu" });
	await button.click();
	await expect(button).toHaveAttribute("aria-expanded", "true");
	await page.getByRole("link", { name: "About", exact: true }).click();
	await expect(page).toHaveURL("/about");
	await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("choosing a project shows it instead of the one before", async ({ page }) => {
	await page.goto("/");
	const rows = page.getByRole("navigation", { name: "Projects" }).getByRole("link");
	const panel = (i: number) => page.locator(`article[data-project="${i}"]`);
	await expect(rows.nth(0)).toHaveAttribute("aria-current", "true");
	await expect(panel(0)).toBeVisible();
	await expect(panel(2)).toBeHidden();

	// One click only: the list slides into place after it, and a second click would miss.
	await rows.nth(2).click();
	await expect(rows.nth(2)).toHaveAttribute("aria-current", "true");
	await expect(panel(2)).toBeVisible();
	await expect(panel(0)).toBeHidden();
});
