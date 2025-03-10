import {ChevronRightIcon, DotsHorizontalIcon} from '@radix-ui/react-icons'
import {Link} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import * as React from 'react'

import {useIsMobile} from '~/hooks/use-mobile'
import {cn} from '~/utils/misc.ts'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from './hybrid-tooltip'
import {Tooltip, TooltipContent, TooltipTrigger} from './tooltip'

const Breadcrumb = React.forwardRef<
	HTMLElement,
	React.ComponentPropsWithoutRef<'nav'> & {
		separator?: React.ReactNode
	}
>(({...props}, ref) => <nav ref={ref} aria-label="breadcrumb" {...props} />)
Breadcrumb.displayName = 'Breadcrumb'

const BreadcrumbList = React.forwardRef<
	HTMLOListElement,
	React.ComponentPropsWithoutRef<'ol'>
>(({className, ...props}, ref) => (
	<ol
		ref={ref}
		className={cn(
			'flex flex-wrap items-center gap-1.5 break-words text-sm text-muted-foreground sm:gap-2.5',
			className,
		)}
		{...props}
	/>
))
BreadcrumbList.displayName = 'BreadcrumbList'

const BreadcrumbItem = React.forwardRef<
	HTMLLIElement,
	React.ComponentPropsWithoutRef<'li'>
>(({className, ...props}, ref) => (
	<li
		ref={ref}
		className={cn('inline-flex items-center gap-1.5', className)}
		{...props}
	/>
))
BreadcrumbItem.displayName = 'BreadcrumbItem'

const BreadcrumbLink = React.forwardRef<
	HTMLAnchorElement,
	RemixLinkProps & {
		asChild?: boolean
		label: string
	}
>(({asChild, label, className, ...props}, ref) => {
	const isMobile = useIsMobile()
	const maxLength = isMobile ? 10 : 20
	return (
		<Link
			ref={ref}
			className={cn('transition-colors hover:text-foreground', className)}
			{...props}
		>
			{label.length > maxLength ? (
				<HybridTooltip>
					<HybridTooltipTrigger>
						{label.length > maxLength
							? label.slice(0, maxLength) + '...'
							: label}
					</HybridTooltipTrigger>
					<HybridTooltipContent
						data-state={label.length > maxLength ? 'instant-open' : 'closed'}
					>
						{label}
					</HybridTooltipContent>
				</HybridTooltip>
			) : label.length > maxLength ? (
				label.slice(0, maxLength) + '...'
			) : (
				label
			)}
		</Link>
	)
})
BreadcrumbLink.displayName = 'BreadcrumbLink'

const BreadcrumbPage = React.forwardRef<
	HTMLSpanElement,
	React.ComponentPropsWithoutRef<'span'> & {
		label: string
	}
>(({className, label, ...props}, ref) => {
	const isMobile = useIsMobile()
	const maxLength = isMobile ? 10 : 20
	return (
		<span
			ref={ref}
			role="link"
			aria-disabled="true"
			aria-current="page"
			className={cn('font-normal text-foreground', className)}
			{...props}
		>
			{label.length > maxLength ? (
				<Tooltip>
					<TooltipTrigger>
						{label.length > maxLength
							? label.slice(0, maxLength) + '...'
							: label}
					</TooltipTrigger>
					<TooltipContent
						data-state={label.length > maxLength ? 'instant-open' : 'closed'}
					>
						{label}
					</TooltipContent>
				</Tooltip>
			) : label.length > maxLength ? (
				label.slice(0, maxLength) + '...'
			) : (
				label
			)}
		</span>
	)
})
BreadcrumbPage.displayName = 'BreadcrumbPage'

const BreadcrumbSeparator = ({
	children,
	className,
	...props
}: React.ComponentProps<'li'>) => (
	<li
		role="presentation"
		aria-hidden="true"
		className={cn('[&>svg]:size-3.5', className)}
		{...props}
	>
		{children ?? <ChevronRightIcon />}
	</li>
)
BreadcrumbSeparator.displayName = 'BreadcrumbSeparator'

const BreadcrumbEllipsis = ({
	className,
	...props
}: React.ComponentProps<'span'>) => (
	<span
		role="presentation"
		aria-hidden="true"
		className={cn('flex h-9 w-9 items-center justify-center', className)}
		{...props}
	>
		<DotsHorizontalIcon className="h-4 w-4" />
		<span className="sr-only">More</span>
	</span>
)
BreadcrumbEllipsis.displayName = 'BreadcrumbElipssis'

export {
	Breadcrumb,
	BreadcrumbEllipsis,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
}
