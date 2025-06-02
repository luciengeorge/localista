import {cn} from '~/app/utils/misc/misc'

export default function PlusSignIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M22.528 11.3777C22.528 11.3777 28.3396 10.5279 28.6954 11.3777C29.0513 12.2275 28.6954 39.4223 28.6954 39.4223C28.6954 39.4223 23.5426 40.2722 22.528 39.4223C21.5135 38.5723 22.528 11.3777 22.528 11.3777Z"
				fill="currentColor"
			/>
			<path
				d="M11.3777 28.2722C11.3777 28.2722 10.5279 22.4607 11.3777 22.1048C12.2275 21.749 39.4223 22.1048 39.4223 22.1048C39.4223 22.1048 40.2722 27.2577 39.4223 28.2722C38.5723 29.2868 11.3777 28.2722 11.3777 28.2722Z"
				fill="currentColor"
			/>
		</svg>
	)
}
