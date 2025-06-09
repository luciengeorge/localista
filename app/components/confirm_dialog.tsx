import {cn} from '@/utils/misc/misc'
import {Alert01Icon, HelpSquareIcon} from '@hugeicons/react'
import {AnimatePresence, motion, useAnimation} from 'motion/react'
import {type ReactNode, useRef, useState} from 'react'
import {CircularProgress} from './circular_progress'
import {Button} from './ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogClose,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
	ResponsiveDialogTrigger,
} from './ui/responsive-dialog'

type BaseProps = {
	title?: string
	description?: string
	longPress?: boolean
	variant: 'primary' | 'warning' | 'destructive'
	onConfirm: () => void
}

type ControlledProps = BaseProps & {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	children?: never
}

type UncontrolledProps = BaseProps & {
	open?: never
	setOpen?: never
	children: ReactNode
}

type Props = ControlledProps | UncontrolledProps

export function ConfirmDialog({
	open: controlledOpen,
	setOpen: setControlledOpen,
	title = 'Are you sure?',
	description,
	onConfirm,
	longPress,
	variant = 'primary',
	children,
}: Props) {
	const isControlled =
		controlledOpen !== undefined && setControlledOpen !== undefined && !children
	const [localOpen, setLocalOpen] = useState(false)
	const open = isControlled ? controlledOpen : localOpen
	const setOpen = isControlled ? setControlledOpen : setLocalOpen

	const [isPressing, setIsPressing] = useState(false)
	const [count, setCount] = useState(3)
	const pressTimer = useRef<NodeJS.Timeout | null>(null)
	const controls = useAnimation()
	const handlePressStart = () => {
		setIsPressing(true)
		setCount(3)

		controls.start({
			width: '100%',
			transition: {duration: 3, ease: 'linear'},
		})

		pressTimer.current = setInterval(() => {
			setCount(prev => {
				if (prev <= 1) {
					if (pressTimer.current) {
						clearInterval(pressTimer.current)
					}
					onConfirm()
					setOpen(false)
					return 0
				}
				return prev - 1
			})
		}, 1000)
	}

	const handlePressEnd = () => {
		setIsPressing(false)
		setCount(3)
		if (pressTimer.current) {
			clearInterval(pressTimer.current)
		}
		controls.start({
			width: '0%',
			transition: {duration: 0.1},
		})
	}

	return (
		<ResponsiveDialog open={open} onOpenChange={setOpen}>
			{!isControlled ? (
				<ResponsiveDialogTrigger asChild>{children}</ResponsiveDialogTrigger>
			) : null}
			<ResponsiveDialogContent>
				<div className="mt-3 sm:flex sm:items-start">
					<div
						className={cn(
							'mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full sm:mx-0',
							{
								'bg-destructive/10': variant === 'destructive',
								'bg-orange-100': variant === 'warning',
								'bg-gray-100': variant === 'primary',
							},
						)}
					>
						{variant === 'primary' ? (
							<HelpSquareIcon
								className="size-6 text-gray-600"
								aria-hidden="true"
							/>
						) : (
							<Alert01Icon
								className={cn('size-6', {
									'text-destructive': variant === 'destructive',
									'text-warning': variant === 'warning',
								})}
								aria-hidden="true"
							/>
						)}
					</div>
					<div className="space-y-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader>
							<ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
						{description ? (
							<ResponsiveDialogDescription>
								{description}{' '}
								{longPress ? (
									<span>A long press will confirm after 3 seconds.</span>
								) : null}
							</ResponsiveDialogDescription>
						) : null}
					</div>
				</div>
				<div className="mt-5 flex flex-col gap-x-3 gap-y-2 sm:mt-4 sm:flex-row-reverse">
					<Button
						type="button"
						variant={
							variant === 'destructive'
								? 'destructive'
								: variant === 'warning'
									? 'warning'
									: 'primary'
						}
						onClick={() => {
							if (longPress) return
							onConfirm()
							setOpen(false)
						}}
						className="relative w-full gap-0 sm:w-fit"
						{...(longPress
							? {
									onPointerDown: handlePressStart,
									onPointerUp: handlePressEnd,
									onPointerLeave: handlePressEnd,
								}
							: {})}
					>
						Confirm
						<AnimatePresence>
							{longPress ? (
								<motion.div
									className="inline-flex items-center"
									initial={{width: 0, opacity: 0, marginLeft: 0}}
									animate={{
										width: isPressing ? 'auto' : 0,
										opacity: isPressing ? 1 : 0,
										marginLeft: isPressing ? '0.75rem' : 0,
									}}
									transition={{duration: 0.2, ease: 'easeOut'}}
								>
									<div className="relative flex size-8 items-center justify-center">
										{isPressing ? <CircularProgress /> : null}
										<span className="absolute font-mono text-sm font-semibold">
											{count}
										</span>
									</div>
								</motion.div>
							) : null}
						</AnimatePresence>
					</Button>
					{isControlled ? (
						<Button
							type="button"
							variant="default"
							onClick={() => setOpen!(false)}
						>
							Cancel
						</Button>
					) : (
						<ResponsiveDialogClose asChild>
							<Button
								type="button"
								variant="default"
								className="w-full sm:w-fit"
							>
								Cancel
							</Button>
						</ResponsiveDialogClose>
					)}
				</div>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
