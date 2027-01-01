import { expect, test as base } from "@playwright/test";

/** A page that stays off the network and fails the test if anything on it breaks. */
const test = base.extend({
	page: async ({ page, baseURL }, run) => {
		const problems: string[] = [];
		page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.stack ?? error}`));
		page.on("response", (response) => {
			if (response.status() >= 400 && !response.url().endsWith("/no-such-page")) problems.push(`${response.url()} answered ${response.status()}`);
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
		// Scripts bring up the light on the threads, so this also says that they ran.
		await expect(page.locator("[data-lit]")).toHaveCount(1);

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
	await page.getByRole("banner").getByRole("link", { name: "About", exact: true }).click();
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

test("a post opens from the list", async ({ page }) => {
	await page.goto("/blog");
	await page.getByRole("link", { name: "Smoke test post" }).click();
	await expect(page).toHaveURL(/\/blog\/smoke-test-post-/);
	await expect(page.getByRole("heading", { level: 1, name: "Smoke test post" })).toBeVisible();
	await expect(page.getByText("A post that only exists in the smoke test.")).toBeVisible();
});

test("a wrong address says so and leads on", async ({ page }) => {
	const response = await page.goto("/no-such-page");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
	await expect(page.getByRole("main").getByRole("link", { name: "Home" })).toBeVisible();
});

test("a reload in the pinned projects stays on the same one", async ({ page }) => {
	await page.goto("/");
	const row = page.getByRole("navigation", { name: "Projects" }).getByRole("link").nth(3);
	await row.click();
	await expect(row).toHaveAttribute("aria-current", "true");
	const { hash } = new URL(page.url());
	// The place is noted a moment after scrolling stops.
	let y = -1;
	await expect.poll(async () => {
		const noted = await page.evaluate(() => JSON.parse(sessionStorage.getItem("projects-place") ?? "{}"));
		const resting = noted.project === 3 && noted.y === y;
		y = noted.y;
		return resting;
	}, { intervals: [300] }).toBe(true);
	await page.reload();
	await expect(row).toHaveAttribute("aria-current", "true");
	await expect(page.locator('article[data-project="3"]')).toBeVisible();
	expect(new URL(page.url()).hash).toBe(hash);
});

test("a turned phone keeps the project and its address", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/#project-nightsky");
	const project = page.locator("#project-nightsky");
	await expect(project).toBeInViewport();
	await expect(page.locator("[data-lit]")).toHaveCount(1); // The scripts are running.
	for (const [width, height] of [[844, 390], [390, 844]]) {
		await page.setViewportSize({ width, height });
		await page.waitForTimeout(600); // The address settles after the layout has.
		await expect(project).toBeInViewport();
		expect(new URL(page.url()).hash).toBe("#project-nightsky");
	}
});

test("a menu link starts the visitor at the top of its page", async ({ page }) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Menu" }).click();
	await page.getByRole("banner").getByRole("link", { name: "About", exact: true }).focus();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL("/about");
	await expect(page.locator("#content")).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("main").getByRole("link").first()).toBeFocused();
});

test("See my work goes to the projects, and again after scrolling away", async ({ page }) => {
	await page.goto("/");
	const link = page.getByRole("link", { name: "See my work" });
	const heading = page.getByRole("heading", { name: "Projects", exact: true });
	for (const time of ["first", "second"]) {
		await link.press("Enter");
		await expect(heading, `after the ${time} press`).toBeInViewport();
		await expect(heading).toBeFocused();
		await page.evaluate(() => window.scrollTo(0, 0));
		await expect(heading).not.toBeInViewport();
	}
});

test("every page ends with a way to write", async ({ page }) => {
	for (const path of ["/", "/about", "/contact-me", "/sidequests", "/blog", "/no-such-page"]) {
		await page.goto(path);
		const end = page.getByRole("contentinfo");
		await expect(end.getByRole("link", { name: "Email me" })).toBeVisible();
		await expect(end.getByRole("link", { name: "Bluesky" })).toHaveAttribute("href", "https://bsky.app/profile/atrin.dev");
	}
});

test("the names above the projects follow on a phone, and lead to them", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/");
	const names = page.getByRole("navigation", { name: "Projects" });
	const nightsky = names.getByRole("link", { name: "Nightsky" });
	await page.locator("#project-nightsky").evaluate((el) => el.scrollIntoView());
	await expect(nightsky).toHaveAttribute("aria-current", "true");
	await expect(names).toBeInViewport();
	await expect(nightsky).toBeInViewport({ ratio: 0.95 });

	await names.getByRole("link", { name: "Du Protect Solutions" }).click();
	await expect(page.locator("#project-du-protect-solutions-title")).toBeInViewport();
	await expect(page).toHaveURL(/#project-du-protect-solutions$/);
	await expect(nightsky).not.toHaveAttribute("aria-current");
});
