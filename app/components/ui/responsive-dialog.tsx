import {useIsMobile} from '@/hooks/use-mobile'
import {type Drawer as DrawerPrimitive} from 'vaul'
import {cn} from '~/app/utils/misc/misc'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogOverlay,
	DialogPortal,
	DialogTitle,
	DialogTrigger,
} from './dialog'
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerOverlay,
	DrawerPortal,
	DrawerTitle,
	DrawerTrigger,
} from './drawer'

export function ResponsiveDialog(
	props: React.ComponentProps<typeof DrawerPrimitive.Root>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <Drawer {...props} repositionInputs={false} />
	}

	return <Dialog {...props} />
}

export function ResponsiveDialogPortal(
	props: React.ComponentProps<typeof DrawerPrimitive.Portal>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerPortal {...props} />
	}

	return <DialogPortal {...props} />
}

export function ResponsiveDialogHeader(
	props: React.HTMLAttributes<HTMLDivElement>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerHeader {...props} />
	}

	return <DialogHeader {...props} />
}

export function ResponsiveDialogFooter(
	props: React.HTMLAttributes<HTMLDivElement>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerFooter {...props} />
	}

	return <DialogFooter {...props} />
}

export function ResponsiveDialogTitle(
	props: React.ComponentProps<typeof DrawerPrimitive.Title>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerTitle {...props} />
	}

	return <DialogTitle {...props} />
}

export function ResponsiveDialogDescription(
	props: React.ComponentProps<typeof DrawerPrimitive.Description>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerDescription {...props} />
	}

	return <DialogDescription {...props} />
}

export function ResponsiveDialogTrigger(
	props: React.ComponentProps<typeof DrawerPrimitive.Trigger>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerTrigger {...props} />
	}

	return <DialogTrigger {...props} />
}

export function ResponsiveDialogContent(
	props: React.ComponentProps<typeof DrawerPrimitive.Content>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return (
			<DrawerContent
				{...props}
				className={cn(props.className, 'flex max-h-md flex-col md:max-h-lg')}
			/>
		)
	}

	return (
		<DialogContent
			{...props}
			className={cn(props.className, 'flex max-h-md flex-col md:max-h-lg')}
		/>
	)
}

export function ResponsiveDialogClose(
	props: React.ComponentProps<typeof DrawerPrimitive.Close>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerClose {...props} />
	}

	return <DialogClose {...props} />
}

export function ResponsiveDialogOverlay(
	props: React.ComponentProps<typeof DrawerPrimitive.Overlay>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerOverlay {...props} />
	}

	return <DialogOverlay {...props} />
}
