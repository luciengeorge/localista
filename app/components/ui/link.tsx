import {cn} from '@/utils/misc/misc'
import {forwardRef, type ComponentProps} from 'react'
import {Link as RemixLink} from 'react-router'
import {buttonVariants, type Button} from './button'

type ButtonProps = Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'shape'
>

export const Link = forwardRef<
	HTMLAnchorElement,
	React.ComponentPropsWithoutRef<typeof RemixLink> &
		ButtonProps & {disabled?: boolean}
>(({disabled, ...props}, ref) => {
	return (
		<RemixLink
			ref={ref}
			{...props}
			to={disabled ? '' : props.to}
			className={cn(
				props.className,
				buttonVariants({
					variant: props.variant ?? 'link',
					size: props.size ?? 'default',
					shape: props.shape ?? 'rounded',
				}),
				{'pointer-events-none touch-none opacity-50': disabled},
			)}
		>
			{props.children}
		</RemixLink>
	)
})
Link.displayName = 'Link'
