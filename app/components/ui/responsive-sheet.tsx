import {useIsMobile} from '@/hooks/use-mobile'
import {type Drawer as DrawerPrimitive} from 'vaul'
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
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetOverlay,
	SheetPortal,
	SheetTitle,
	SheetTrigger,
} from './sheet'

export function ResponsiveSheet(
	props: React.ComponentProps<typeof DrawerPrimitive.Root>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <Drawer {...props} repositionInputs={false} />
	}

	return <Sheet {...props} />
}

export function ResponsiveSheetPortal(
	props: React.ComponentProps<typeof DrawerPrimitive.Portal>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerPortal {...props} />
	}

	return <SheetPortal {...props} />
}

export function ResponsiveSheetHeader(
	props: React.HTMLAttributes<HTMLDivElement>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerHeader {...props} />
	}

	return <SheetHeader {...props} />
}

export function ResponsiveSheetFooter(
	props: React.HTMLAttributes<HTMLDivElement>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerFooter {...props} />
	}

	return <SheetFooter {...props} />
}

export function ResponsiveSheetTitle(
	props: React.ComponentProps<typeof DrawerPrimitive.Title>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerTitle {...props} />
	}

	return <SheetTitle {...props} />
}

export function ResponsiveSheetDescription(
	props: React.ComponentProps<typeof DrawerPrimitive.Description>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerDescription {...props} />
	}

	return <SheetDescription {...props} />
}

export function ResponsiveSheetTrigger(
	props: React.ComponentProps<typeof DrawerPrimitive.Trigger>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerTrigger {...props} />
	}

	return <SheetTrigger {...props} />
}

export function ResponsiveSheetContent(
	props: React.ComponentProps<typeof DrawerPrimitive.Content>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerContent {...props} />
	}

	return <SheetContent {...props} />
}

export function ResponsiveSheetClose(
	props: React.ComponentProps<typeof DrawerPrimitive.Close>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerClose {...props} />
	}

	return <SheetClose {...props} />
}

export function ResponsiveSheetOverlay(
	props: React.ComponentProps<typeof DrawerPrimitive.Overlay>,
) {
	const isMobile = useIsMobile()

	if (isMobile) {
		return <DrawerOverlay {...props} />
	}

	return <SheetOverlay {...props} />
}
