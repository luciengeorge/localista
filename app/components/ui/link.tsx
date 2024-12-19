import {Link as RemixLink} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import {type ComponentProps} from 'react'
import {cn} from '~/utils/misc'
import {type Button, buttonVariants} from './button'

type ButtonProps = Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'shape'
>

export default function Link({
	disabled,
	...props
}: RemixLinkProps & ButtonProps & {disabled?: boolean}) {
	return (
		<RemixLink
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
}
