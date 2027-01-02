/** The id, and so the link, of a project on the home page. */
export const projectId = (name: string) => `project-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
