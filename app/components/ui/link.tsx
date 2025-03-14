import {Link as RemixLink} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import {forwardRef, type ComponentProps} from 'react'
import {cn} from '~/utils/misc/misc'
import {buttonVariants, type Button} from './button'

type ButtonProps = Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'shape'
>

export const Link = forwardRef<
	HTMLAnchorElement,
	RemixLinkProps & ButtonProps & {disabled?: boolean}
>(({disabled, ...props}, ref) => {
	return (
		<RemixLink
			ref={ref}
			{...props}
			to={disabled ? '' : props.to}
			className={cn(
				props.className,
				buttonVariants({
					variant: props.variant ?? 'unset',
					size: props.size ?? 'unset',
					shape: props.shape ?? 'unset',
				}),
				{'opacity-50 pointer-events-none touch-none': disabled},
			)}
		>
			{props.children}
		</RemixLink>
	)
})
Link.displayName = 'Link'
