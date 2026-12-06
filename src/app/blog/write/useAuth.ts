import { Agent } from "@atproto/api";
import type { OAuthSession } from "@atproto/oauth-client-browser";
import { useCallback, useEffect, useState } from "react";
import { BLOG_DID } from "@/lib/blog/data";
import { currentSession, oauthClient, setCurrentSession } from "./oauth";

export type Auth =
	| { status: "loading" }
	| { status: "signed-out"; error?: string }
	| { status: "not-authorized"; did: string }
	// The handle arrives after sign-in, and stays unset if the PDS can't vouch for it.
	| { status: "signed-in"; agent: Agent; session: OAuthSession; handle?: string };

export function errorMessage(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

/** Bluesky sign-in for the editor. Only the blog's own account may publish. */
export function useAuth() {
	const [auth, setAuth] = useState<Auth>({ status: "loading" });

	const accept = useCallback(async (session: OAuthSession | undefined) => {
		if (!session || session.did !== BLOG_DID) setCurrentSession(undefined);
		if (!session) return setAuth({ status: "signed-out" });
		if (session.did !== BLOG_DID) {
			// Don't keep tokens for an account that can't publish here.
			await session.signOut().catch(() => {});
			return setAuth({ status: "not-authorized", did: session.did });
		}
		setCurrentSession(session);
		const agent = new Agent(session);
		setAuth({ status: "signed-in", agent, session });
		agent.com.atproto.repo.describeRepo({ repo: session.did }).then(
			({ data }) => {
				if (!data.handleIsCorrect) return;
				// Ignore a reply that lands after sign-out or a switch to another session.
				setAuth((prev) => (prev.status === "signed-in" && prev.session === session ? { ...prev, handle: data.handle } : prev));
			},
			() => {},
		);
	}, []);

	useEffect(() => {
		let active = true;
		// Restoring refreshes expired tokens; a session that can't refresh fails here.
		currentSession().then(
			(session) => {
				if (active) return accept(session);
			},
			(err) => {
				// In the sign-in popup, the opener takes over and the popup closes itself.
				if (active && (err as { code?: string }).code !== "LOGIN_CONTINUED_IN_PARENT_WINDOW") {
					setAuth({ status: "signed-out", error: errorMessage(err) });
				}
			},
		);
		return () => {
			active = false;
		};
	}, [accept]);

	// A popup keeps the unsaved draft in this window, which a redirect would lose.
	const signIn = useCallback(async () => {
		try {
			const client = await oauthClient();
			await accept(await client.signInPopup(BLOG_DID));
		} catch (err) {
			setAuth({ status: "signed-out", error: errorMessage(err) });
		}
	}, [accept]);

	const signOut = useCallback(async () => {
		if (auth.status !== "signed-in") return;
		setCurrentSession(undefined);
		setAuth({ status: "signed-out" });
		await auth.session.signOut();
	}, [auth]);

	return { auth, signIn, signOut };
}
