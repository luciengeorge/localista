import {cn} from '@/utils/misc/misc'

interface SpinnerProps extends React.SVGProps<SVGSVGElement> {
	active?: boolean
}

export function Spinner({active, className, ...props}: SpinnerProps) {
	if (!active) return null

	return (
		<>
			<svg
				width="80"
				height="80"
				viewBox="-20 -20 42 42"
				xmlns="http://www.w3.org/2000/svg"
				stroke="currentColor"
				className={cn('size-5 text-white', className)}
				data-testid="oval-svg"
				{...props}
			>
				<g fill="none" fillRule="evenodd">
					<g
						transform="translate(1 1)"
						strokeWidth="2"
						data-testid="oval-secondary-group"
					>
						<circle
							strokeOpacity=".5"
							cx="0"
							cy="0"
							r="20"
							stroke="currentColor"
							strokeWidth="2"
						></circle>
						<path d="M20 0c0-9.94-8.06-20-20-20" className="opacity-75">
							<animateTransform
								attributeName="transform"
								type="rotate"
								from="0 0 0"
								to="360 0 0"
								dur="1s"
								repeatCount="indefinite"
							></animateTransform>
						</path>
					</g>
				</g>
			</svg>
			<span className="sr-only">Loading...</span>
		</>
	)
}
