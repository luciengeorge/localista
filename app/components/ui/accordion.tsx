import * as AccordionPrimitive from '@radix-ui/react-accordion'
import {ChevronDownIcon} from '@radix-ui/react-icons'
import {Link} from '@remix-run/react'
import * as React from 'react'
import {cn} from '~/utils/misc/misc'

const Accordion = AccordionPrimitive.Root

const AccordionItem = React.forwardRef<
	React.ElementRef<typeof AccordionPrimitive.Item>,
	React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({className, ...props}, ref) => (
	<AccordionPrimitive.Item
		ref={ref}
		className={cn('border-b pb-2', className)}
		{...props}
	/>
))
AccordionItem.displayName = 'AccordionItem'

const AccordionTrigger = React.forwardRef<
	React.ElementRef<typeof AccordionPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger> & {
		hideIcon?: boolean
		to?: string
		target?: string
	}
>(({className, to, target, hideIcon = false, children, ...props}, ref) => (
	<AccordionPrimitive.Header className="flex">
		<AccordionPrimitive.Trigger
			ref={ref}
			className={cn(
				'relative group flex flex-1 items-center justify-between py-4 text-sm font-medium transition-all hover:underline [&[data-state=open]>svg]:rotate-180',
				className,
			)}
			{...props}
		>
			{to ? (
				<Link
					to={to}
					preventScrollReset={true}
					prefetch="intent"
					className="absolute w-full h-full left-0 top-0"
				>
					<span className="sr-only">Tab navigation link</span>
				</Link>
			) : null}
			{children}
			{hideIcon ? null : (
				<ChevronDownIcon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary transition-transform duration-200" />
			)}
		</AccordionPrimitive.Trigger>
	</AccordionPrimitive.Header>
))
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName

const AccordionContent = React.forwardRef<
	React.ElementRef<typeof AccordionPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({className, children, ...props}, ref) => (
	<AccordionPrimitive.Content
		ref={ref}
		className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
		{...props}
	>
		<div className={cn('pb-4 pt-0', className)}>{children}</div>
	</AccordionPrimitive.Content>
))
AccordionContent.displayName = AccordionPrimitive.Content.displayName

export {Accordion, AccordionContent, AccordionItem, AccordionTrigger}
