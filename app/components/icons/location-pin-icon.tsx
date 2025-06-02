import {cn} from '~/app/utils/misc/misc'

export default function LocationPinIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M24.5361 45.5729C33.1165 45.5729 40.0723 43.6682 40.0723 41.3187C40.0723 38.9691 33.1165 37.0645 24.5361 37.0645C15.9557 37.0645 9 38.9691 9 41.3187C9 43.6682 15.9557 45.5729 24.5361 45.5729Z"
				fill="currentColor"
				stroke="currentColor"
				strokeWidth="1.29577"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M12.2746 13.198C9.26264 25.3844 19.5553 36.3861 24.5758 40.8827C24.5758 40.8827 36.084 27.0895 36.1236 15.3285C36.1649 2.98102 15.2883 1.01322 12.2746 13.1997V13.198ZM23.9267 21.5149C20.9255 21.5149 18.4944 19.2132 18.4944 16.3725C18.4944 13.5319 20.9273 11.2302 23.9267 11.2302C26.926 11.2302 29.3589 13.5319 29.3589 16.3725C29.3589 19.2132 26.926 21.5149 23.9267 21.5149Z"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.75592"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<ellipse
				cx="24.0688"
				cy="16.8151"
				rx="5.84812"
				ry="5.51233"
				fill="currentColor"
			/>
		</svg>
	)
}
