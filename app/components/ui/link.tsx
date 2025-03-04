import {Link as RemixLink} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import {forwardRef, type ComponentProps} from 'react'
import {cn} from '~/utils/misc'
import {buttonVariants, type Button} from './button'
import {Tooltip, TooltipContent, TooltipTrigger} from './tooltip'

type ButtonProps = Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'shape'
>

export const Link = forwardRef<
	HTMLAnchorElement,
	RemixLinkProps & ButtonProps & {disabled?: boolean; tooltipText?: string}
>(({disabled, tooltipText, ...props}, ref) => {
	return tooltipText ? (
		<Tooltip>
			<TooltipTrigger asChild>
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
				/>
			</TooltipTrigger>
			<TooltipContent>{tooltipText}</TooltipContent>
		</Tooltip>
	) : (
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
