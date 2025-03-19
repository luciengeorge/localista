import {Link as RemixLink, useSearchParams} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import {forwardRef, type ComponentProps} from 'react'
import {cn} from '~/utils/misc/misc'
import {mergeSearchParams} from '~/utils/web-http/web'
import {buttonVariants, type Button} from './button'

type ButtonProps = Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'shape'
>

export const Link = forwardRef<
	HTMLAnchorElement,
	RemixLinkProps &
		ButtonProps & {
			disabled?: boolean
			preserveParams?: boolean
			params?: Record<string, string | null>
		}
>(({disabled, preserveParams, params, to, ...props}, ref) => {
	const searchParamsInUse = Boolean(preserveParams || params)
	const toAsString = typeof to === 'string'

	const [existingSearchParams] = useSearchParams()

	let searchParams = searchParamsInUse
		? preserveParams
			? existingSearchParams
			: new URLSearchParams()
		: null

	if (searchParams && params)
		searchParams = mergeSearchParams(searchParams, params)

	return (
		<RemixLink
			ref={ref}
			{...props}
			to={
				disabled
					? ''
					: searchParams
						? toAsString
							? to.split('?')[0] + `?${searchParams.toString()}`
							: {...to, search: searchParams.toString()}
						: to
			}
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
			{disabled ? <span className="sr-only">(Disabled)</span> : null}
			{props.children}
		</RemixLink>
	)
})
Link.displayName = 'Link'
