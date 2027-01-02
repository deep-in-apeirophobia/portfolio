type ArrowButtonProps = { label: string, direction: 1 | -1, disabled: boolean, onClick: () => void }

/** Moves a row sideways. aria-disabled rather than disabled, so reaching the end doesn't drop keyboard focus. */
export default function ArrowButton({ label, direction, disabled, onClick }: ArrowButtonProps) {
	return (
		<button
			type="button"
			aria-label={label}
			aria-disabled={disabled}
			onClick={disabled ? undefined : onClick}
			className="grid size-11 place-items-center rounded-full border border-stone-700 text-stone-200 transition-colors hover:border-indigo-300 focus-visible:outline-offset-2 aria-disabled:cursor-default aria-disabled:border-stone-800 aria-disabled:text-stone-600"
		>
			<svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
				<path d={direction === 1 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
			</svg>
		</button>
	)
}
