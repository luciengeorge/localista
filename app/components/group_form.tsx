import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {CheckIcon, XMarkIcon} from '@heroicons/react/24/outline'
import {type Contact} from '@prisma/client'
import {CaretSortIcon} from '@radix-ui/react-icons'
import {useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {useEffect, useMemo, useRef, useState} from 'react'
import {Fragment} from 'react/jsx-runtime'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	NewGroupFormSchema,
	type action,
	type loader,
} from '~/routes/groups+/new'
import {Button} from './button'
import {ErrorList, Field} from './forms'
import {GroupIcon} from './icons/group_icon'
import {Label} from './label'
import {Badge} from './ui/badge'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

export function GroupForm({
	open,
	setOpen,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const cancelButtonRef = useRef(null)
	const fetcher = useFetcher<typeof action>()
	const contactFetcher = useFetcher<typeof loader>()
	const [selectedContacts, setSelectedContacts] = useState<
		Array<Pick<Contact, 'id' | 'firstName' | 'lastName'>>
	>([])
	const [popoverOpen, setPopoverOpen] = useState(false)
	const [form, fields] = useForm({
		id: 'new-group',
		constraint: getZodConstraint(NewGroupFormSchema),
		lastResult: fetcher.data,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewGroupFormSchema})
		},
	})
	const contacts = useMemo(
		() => contactFetcher.data?.contacts ?? [],
		[contactFetcher.data?.contacts],
	) as Array<Pick<Contact, 'id' | 'firstName' | 'lastName'>>

	const handleUnselect = (item: string) => {
		setSelectedContacts(selectedContacts.filter(i => i.id !== item))
	}

	useEffect(() => {
		if (contactFetcher.state === 'idle' && !contactFetcher.data) {
			contactFetcher.load('/groups/new')
		}
	}, [contactFetcher])

	return (
		<Transition show={open} as={Fragment}>
			<Dialog
				className="relative z-50"
				initialFocus={cancelButtonRef}
				onClose={setOpen}
			>
				<TransitionChild
					as={Fragment}
					enter="ease-out duration-300"
					enterFrom="opacity-0"
					enterTo="opacity-100"
					leave="ease-in duration-200"
					leaveFrom="opacity-100"
					leaveTo="opacity-0"
				>
					<div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
				</TransitionChild>

				<div className="fixed inset-0 z-10 w-screen overflow-y-auto">
					<div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
						<TransitionChild
							as={Fragment}
							enter="ease-out duration-300"
							enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
							enterTo="opacity-100 translate-y-0 sm:scale-100"
							leave="ease-in duration-200"
							leaveFrom="opacity-100 translate-y-0 sm:scale-100"
							leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
						>
							<DialogPanel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
								<div className="sm:flex sm:items-start w-full">
									<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
										<GroupIcon
											className="h-6 w-6 text-primary-600"
											aria-hidden="true"
										/>
									</div>
									<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
										<DialogTitle
											as="h3"
											className="text-base font-semibold leading-6 text-gray-900"
										>
											Create a new group
										</DialogTitle>
										<div className="mt-2 w-full">
											<fetcher.Form
												{...getFormProps(form)}
												method="POST"
												className="w-full"
											>
												<AuthenticityTokenInput />
												<HoneypotInputs />

												<Field
													inputProps={{
														...getInputProps(fields.name, {type: 'text'}),
														placeholder: 'Enter a name',
													}}
													labelProps={{
														htmlFor: fields.name.id,
														children: 'Name',
													}}
													errors={fields.name.errors}
												/>
												<Label htmlFor={fields.contactIds.id}>Contacts</Label>
												<Popover
													open={popoverOpen}
													onOpenChange={setPopoverOpen}
												>
													<PopoverTrigger asChild>
														<Button
															variant="outline"
															role="combobox"
															className={clsx(
																'w-full justify-between items-center text-muted-foreground mt-2 !h-auto',
															)}
														>
															<div className="flex gap-1 items-center flex-wrap">
																{selectedContacts.length > 0
																	? selectedContacts.map(contact => (
																			<Badge
																				variant="outline"
																				key={contact.id}
																				className="mr-1"
																				onClick={() =>
																					handleUnselect(contact.id)
																				}
																			>
																				{capitalCase(
																					`${contact.firstName} ${contact.lastName}`,
																				)}
																				<button
																					type="button"
																					className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
																					onKeyDown={e => {
																						if (e.key === 'Enter') {
																							handleUnselect(contact.id)
																						}
																					}}
																					onMouseDown={e => {
																						e.preventDefault()
																						e.stopPropagation()
																					}}
																					onClick={() =>
																						handleUnselect(contact.id)
																					}
																				>
																					<span className="sr-only">
																						Remove contact
																					</span>
																					<XMarkIcon className="h-3 w-3 text-muted-foreground hover:text-foreground" />
																				</button>
																			</Badge>
																		))
																	: 'Select contacts'}
															</div>
															<CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
														</Button>
													</PopoverTrigger>
													<PopoverContent
														className="w-full bg-white"
														align="start"
													>
														<Command className="p-2 bg-white w-full">
															<CommandInput
																placeholder="Search contact..."
																className="aria-[invalid]:ring-input-invalid flex h-10 w-full rounded-md border border-input focus-visible:border-input focus-visible:ring-primary !bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid]:border-input-invalid"
															/>
															<CommandEmpty>No contacts found.</CommandEmpty>
															<CommandList>
																<CommandGroup>
																	{contacts.map(contact => (
																		<CommandItem
																			value={capitalCase(
																				`${contact.firstName} ${contact.lastName}`,
																			)}
																			key={contact.id}
																			onSelect={() => {
																				setSelectedContacts(
																					selectedContacts.includes(contact)
																						? selectedContacts.filter(
																								item => item.id !== contact.id,
																							)
																						: [...selectedContacts, contact],
																				)
																				setOpen(true)
																			}}
																			className={clsx(
																				'!bg-transparent cursor-pointer',
																				contacts[0] === contact
																					? undefined
																					: '!mt-1',
																				contacts[contacts.length - 1] ===
																					contact
																					? undefined
																					: 'mb-1',
																				selectedContacts.includes(contact)
																					? '!bg-primary-200'
																					: undefined,
																			)}
																		>
																			{capitalCase(
																				`${contact.firstName} ${contact.lastName}`,
																			)}
																			{selectedContacts.includes(contact) ? (
																				<CheckIcon
																					className={clsx('ml-auto h-4 w-4')}
																				/>
																			) : null}
																		</CommandItem>
																	))}
																</CommandGroup>
															</CommandList>
														</Command>
													</PopoverContent>
												</Popover>
												<div className="min-h-[32px] px-4 pb-3 pt-1">
													<ErrorList errors={fields.contactIds.errors} />
												</div>
											</fetcher.Form>
										</div>
									</div>
								</div>
								<div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse gap-3">
									<Button type="submit" form={form.id}>
										Save
									</Button>
									<button
										type="button"
										className="mt-3 inline-flex w-full justify-center items-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto focus:outline-gray-500"
										onClick={() => setOpen(false)}
										ref={cancelButtonRef}
									>
										Cancel
									</button>
								</div>
							</DialogPanel>
						</TransitionChild>
					</div>
				</div>
			</Dialog>
		</Transition>
	)
}
