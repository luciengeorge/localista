import {cn} from '~/utils/misc'

export function InputErrorWrapper({
	children,
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div className={cn('min-h-[24px] px-4 pb-3 pt-1', className)} {...props}>
			{children}
		</div>
	)
}
