import * as TabsPrimitive from '@radix-ui/react-tabs'
import {type LinkProps} from '@remix-run/react'
import * as React from 'react'
import {Link} from 'react-router-dom'
import {cn} from '~/utils/misc/misc'
import {ScrollArea} from './scroll-area'

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
	React.ElementRef<typeof TabsPrimitive.List>,
	React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({className, ...props}, ref) => (
	<ScrollArea dir="ltr" className="w-full">
		<TabsPrimitive.List
			ref={ref}
			className={cn(
				'inline-flex h-fit items-center justify-center gap-x-4 rounded-lg bg-background p-1 text-foreground',
				className,
			)}
			{...props}
		/>
	</ScrollArea>
))
TabsList.displayName = TabsPrimitive.List.displayName

export const TabsTriggerBaseClassName =
	'justify-center whitespace-nowrap border-b-2 pb-4 text-sm ring-offset-background transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 !bg-transparent pb-3 border-transparent data-[state=active]:shadow-none data-[state=active]:border-primary-500 data-[state=active]:font-medium rounded-none outline-none font-thin gap-x-2 group inline-flex items-center  shrink-0 z-10 gap-3 border-transparent text-muted-foreground hover:text-primary data-[state=active]:border-primary data-[state=active]:text-primary'

const TabsTrigger = React.forwardRef<
	React.ElementRef<typeof TabsPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({className, ...props}, ref) => (
	<TabsPrimitive.Trigger
		ref={ref}
		className={cn(TabsTriggerBaseClassName, className)}
		{...props}
	/>
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsLink = React.forwardRef<
	HTMLAnchorElement,
	LinkProps & {active?: boolean}
>(({className, children, active, ...props}, ref) => (
	<Link
		ref={ref}
		data-state={active ? 'active' : 'inactive'}
		className={cn(TabsTriggerBaseClassName, className)}
		{...props}
	>
		{children}
	</Link>
))
TabsLink.displayName = 'TabsLink'

const TabsContent = React.forwardRef<
	React.ElementRef<typeof TabsPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({className, ...props}, ref) => (
	<TabsPrimitive.Content
		ref={ref}
		className={cn(
			'mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
			className,
		)}
		{...props}
	/>
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export {Tabs, TabsContent, TabsLink, TabsList, TabsTrigger}
