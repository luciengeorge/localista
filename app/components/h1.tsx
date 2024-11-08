import {cn} from '~/utils/misc'

export function H1({
	className,
	...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h1 {...props} className={cn('font-[500] text-black mb-3', className)} />
	)
}
