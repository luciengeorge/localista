import {cn} from '~/utils/misc/misc'

export function H1({
	className,
	...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h1 {...props} className={cn('font-[500] text-black mb-3', className)} />
	)
}

export function H2({
	className,
	...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h2 {...props} className={cn('font-[500] text-black mb-1', className)} />
	)
}
