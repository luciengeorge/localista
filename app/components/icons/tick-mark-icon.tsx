import {cn} from '~/app/utils/misc/misc'

export default function TickMarkIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M16.1237 37.5562C14.9364 37.556 9 30.7642 9 29.0664C9 27.3687 11.3746 26.2367 12.5618 26.2365C13.7491 26.2363 15.5301 31.8966 17.311 31.8964C19.0919 31.8961 36.7527 13.6334 37.94 13.0674C39.1273 12.5014 40.9082 15.6465 40.9082 16.7785C40.9082 17.9104 17.311 37.5565 16.1237 37.5562Z"
				fill="currentColor"
				stroke="currentColor"
				strokeWidth="1.4841"
			/>
		</svg>
	)
}
