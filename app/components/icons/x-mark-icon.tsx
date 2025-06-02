import {cn} from '~/app/utils/misc/misc'

export default function XMarkIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			width="50"
			height="50"
			viewBox="0 0 50 50"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			{...props}
			className={cn('size-full', props.className)}
		>
			<path
				d="M35.9735 15.6992C35.3143 14.9168 32.9015 10.6055 30.6969 13.0182C28.4922 15.4308 16.2983 31.0203 14.81 33.5463C13.3216 36.0724 17.403 38.9369 18.9101 37.1028C20.4172 35.2687 36.6327 16.4817 35.9735 15.6992Z"
				fill="currentColor"
				stroke="currentColor"
				strokeWidth="1.31915"
			/>
			<path
				d="M30.8287 37.4792C32.9805 39.4242 38.2539 35.924 34.9576 32.8964C31.6614 29.8687 19.7348 14.8173 19.462 12.9253C19.1893 11.0333 13.5053 14.8692 14.9 15.8657C16.2947 16.8622 28.6769 35.5341 30.8287 37.4792Z"
				fill="currentColor"
				stroke="currentColor"
				strokeWidth="1.31915"
			/>
		</svg>
	)
}
