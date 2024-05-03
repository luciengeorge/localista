import clsx from 'clsx'

export function DoubleArrowsRight({className}: {className?: string}) {
	return (
		<svg
			width="21"
			height="20"
			viewBox="0 0 21 20"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={clsx('group', className)}
		>
			<path
				d="M1.5 18.0252L8.5 9.13605L1.5 2"
				className="stroke-secondary-300 group-hover:stroke-primary-600"
				stroke-width="2.91367"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<path
				d="M12.5 18.0252L19.5 9.13605L12.5 2"
				className="stroke-secondary-300 group-hover:stroke-primary-600"
				stroke-width="2.91367"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>
	)
}
