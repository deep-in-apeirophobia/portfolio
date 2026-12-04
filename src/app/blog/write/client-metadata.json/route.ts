import { clientMetadata } from "../oauth";

// The OAuth client_id is this URL; authorization servers fetch it to learn
// the editor's name, redirect URI and scope.
export function GET() {
	return Response.json(clientMetadata);
}
