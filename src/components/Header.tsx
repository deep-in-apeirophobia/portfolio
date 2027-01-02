import Menu from "./Menu"

/**
 * What is at the top of every page. The layout only knows this component, so
 * another header can take its place here. What the rest of the site counts on
 * is that it takes no room of its own: every page leaves 9rem free at its top
 * (11rem from 768px), and the home page's first screen starts under it.
 */
export default function Header() {
	return (
		<header>
			<Menu />
		</header>
	)
}
