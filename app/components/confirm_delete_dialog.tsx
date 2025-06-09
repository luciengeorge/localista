import {Form} from '@/components/forms'
import {useCssSafeId} from '@/hooks/use-css-safe-id'
import {useIsPending} from '@/hooks/use-is-pending'
import {cn} from '@/utils/misc/misc'
import {Alert01Icon} from '@hugeicons/react'
import {capitalCase, sentenceCase} from 'change-case'
import {AnimatePresence, motion, useAnimation} from 'motion/react'
import {useRef, useState} from 'react'
import {CircularProgress} from './circular_progress'
import {Button} from './ui/button'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogDescription,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
} from './ui/responsive-dialog'
import {ResponsiveSheetFooter} from './ui/responsive-sheet'

export function ConfirmDeleteDialog({
	id,
	open,
	setOpen,
	resource,
	action = 'delete',
	path,
	longPress,
	title = `${capitalCase(action)} this ${sentenceCase(resource)}?`,
	description = `Are you sure you want to ${action} this ${sentenceCase(resource)}? This action is permanent and cannot be undone.`,
	cancelText = 'Cancel',
	reloadDocument = false,
}: {
	id: string
	open: boolean
	setOpen: (open: boolean) => void
	resource:
		| 'contact'
		| 'event'
		| 'group'
		| 'member'
		| 'customField'
		| 'task'
		| 'guest'
		| 'user'
		| 'verification'
		| 'template'
		| 'client'
		| 'guestView'
		| 'connection'
	action?: string
	cancelText?: string
	path?: string
	longPress?: boolean
	title?: string
	description?: string
	reloadDocument?: boolean
}) {
	const [isPressing, setIsPressing] = useState(false)
	const [count, setCount] = useState(3)
	const pressTimer = useRef<NodeJS.Timeout | null>(null)
	const controls = useAnimation()
	const formRef = useRef<HTMLFormElement>(null)
	const formId = useCssSafeId()
	const isPending = useIsPending()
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
					formRef.current?.submit()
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
			<ResponsiveDialogContent>
				<div className="sm:flex sm:items-start">
					<div className="mt-3 space-y-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<ResponsiveDialogHeader className="sm:flex sm:items-center">
							<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-destructive/10 sm:mx-0">
								<Alert01Icon
									className="size-6 text-destructive"
									aria-hidden="true"
									type="standard"
								/>
							</div>
							<ResponsiveDialogTitle className="text-center">
								{title}
							</ResponsiveDialogTitle>
						</ResponsiveDialogHeader>
						<ResponsiveDialogDescription>
							{description}
						</ResponsiveDialogDescription>
					</div>
				</div>
				<ResponsiveSheetFooter className="mt-5 flex !flex-row-reverse !justify-start gap-3 sm:mt-4">
					<Form
						method="POST"
						action={path || `/${resource}s/${id}`}
						id={formId}
						ref={formRef}
						className="grow sm:grow-0"
						reloadDocument={reloadDocument}
					>
						<Button
							type={longPress ? 'button' : 'submit'}
							variant="destructive"
							name="intent"
							value="delete"
							onClick={() => {
								if (longPress) return
							}}
							className={cn('relative flex w-full items-center', {
								'[&>span]:!gap-0': longPress,
							})}
							{...(longPress
								? {
										onPointerDown: handlePressStart,
										onPointerUp: handlePressEnd,
										onPointerLeave: handlePressEnd,
									}
								: {})}
							disabled={isPending}
						>
							{capitalCase(action)}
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
											<span className="absolute text-sm font-semibold tabular-nums">
												{count}
											</span>
										</div>
									</motion.div>
								) : null}
							</AnimatePresence>
						</Button>
					</Form>
					<Button
						type="button"
						variant="default"
						onClick={() => setOpen(false)}
						className="grow sm:grow-0"
					>
						{cancelText}
					</Button>
				</ResponsiveSheetFooter>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	)
}
