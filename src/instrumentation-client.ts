// Next.js runs this file in the browser before the app hydrates.
import { reportNavigation, watchForEarlyErrors } from "@/lib/reportError";

watchForEarlyErrors();

export const onRouterTransitionStart = reportNavigation;
