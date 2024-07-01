import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {CheckIcon} from '@heroicons/react/24/outline'
import {
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type Group,
} from '@prisma/client'
import {CaretSortIcon} from '@radix-ui/react-icons'
import {type SerializeFrom} from '@remix-run/node'
import {Form, useActionData, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {useEffect, useMemo, useRef, useState} from 'react'
import {Fragment} from 'react/jsx-runtime'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type loader} from '~/routes/api+/contacts+/index'
import {NewGroupFormSchema} from '~/routes/groups+/__group_form'
import {type action} from '~/routes/groups+/new'
import {Button} from './button'
import {ContactFieldset} from './contact_fieldset'
import {ErrorList, Field} from './forms'
import {GroupIcon} from './icons/group_icon'
import {Label} from './label'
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
	group,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	group?: SerializeFrom<
		Pick<Group, 'id' | 'name'> & {
			_count: {members: number}
			members: Array<{
				contact: Omit<
					Contact,
					'createdAt' | 'updatedAt' | 'clientId' | 'accountId'
				> & {
					image:
						| (Pick<ContactImage, 'id'> & {
								variants: Array<Pick<ContactImageVariant, 'url'>>
						  })
						| null
				}
			}>
		}
	>
}) {
	const cancelButtonRef = useRef(null)
	const fetcher = useFetcher<typeof loader>()
	const [popoverOpen, setPopoverOpen] = useState(false)
	const actionData = useActionData<typeof action>()
	const [form, fields] = useForm({
		id: 'new-group',
		constraint: getZodConstraint(NewGroupFormSchema),
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: NewGroupFormSchema})
		},
		defaultValue: {
			name: group?.name ?? '',
			members:
				group?.members.map(member => ({
					id: member.contact.id,
					firstName: member.contact.firstName ?? '',
					lastName: member.contact.lastName ?? '',
				})) || [],
		},
	})
	const contacts = useMemo(
		() => fetcher.data?.contacts ?? [],
		[fetcher.data?.contacts],
	) as Array<Pick<Contact, 'id' | 'firstName' | 'lastName'>>
	const contactFieldList = fields.members.getFieldList()
	const contactFieldListIds = contactFieldList.map(
		config => config.getFieldset().id.initialValue,
	)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load('/api/contacts')
		}
	}, [fetcher])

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
											<Form
												{...getFormProps(form)}
												method="POST"
												action={
													group ? `/groups/${group.id}/edit` : '/groups/new'
												}
												className="w-full"
											>
												<AuthenticityTokenInput />
												<HoneypotInputs />
												{group?.id ? (
													<input
														{...getInputProps(fields.id, {type: 'hidden'})}
													/>
												) : null}
												<button type="submit" className="sr-only">
													submit
												</button>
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
												<Label htmlFor={fields.members.id}>Contacts</Label>
												<Popover
													open={popoverOpen}
													onOpenChange={setPopoverOpen}
												>
													<PopoverTrigger asChild>
														<div
															id={fields.members.id}
															aria-expanded={popoverOpen}
															role="button"
															className={clsx(
																'w-full inline-flex justify-between items-center text-muted-foreground mt-2 !min-h-[42px] !h-auto border border-input focus-visible:border-input rounded-md px-4 py-2 cursor-pointer',
																{
																	'ring-2 ring-primary ring-offset-2':
																		popoverOpen,
																},
															)}
														>
															<div className="flex gap-1 items-center flex-wrap">
																{contactFieldList.length > 0 ? (
																	contactFieldList.map((config, index) => (
																		<ContactFieldset
																			key={config.key}
																			config={config}
																			form={form}
																			fields={fields}
																			index={index}
																		/>
																	))
																) : (
																	<span className="text-gray-400">
																		Select contacts
																	</span>
																)}
															</div>
															<CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
														</div>
													</PopoverTrigger>
													<PopoverContent className="bg-white" align="start">
														<Command className="p-2 bg-white w-full">
															<CommandInput
																placeholder="Search contact..."
																className="aria-[invalid]:ring-input-invalid flex h-10.5 w-full rounded-md border border-input focus-visible:border-input focus-visible:ring-primary !bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid]:border-input-invalid"
															/>
															<CommandEmpty>No contacts found.</CommandEmpty>
															<CommandList>
																<CommandGroup>
																	{contacts.map(contact => (
																		<CommandItem
																			key={contact.id}
																			className={clsx(
																				'!p-0',
																				contacts[0] === contact
																					? undefined
																					: '!mt-1',
																				contacts[contacts.length - 1] ===
																					contact
																					? undefined
																					: 'mb-1',
																				contactFieldListIds.includes(contact.id)
																					? '!bg-primary-200'
																					: undefined,
																			)}
																		>
																			<button
																				className="h-full w-full flex items-center justify-between text-left px-2 py-1.5 !ring-0 !outline-none"
																				{...(contactFieldListIds.includes(
																					contact.id,
																				)
																					? form.remove.getButtonProps({
																							name: fields.members.name,
																							index:
																								contactFieldListIds.indexOf(
																									contact.id,
																								),
																						})
																					: form.insert.getButtonProps({
																							name: fields.members.name,
																							defaultValue: {
																								id: contact.id,
																								firstName: contact.firstName,
																								lastName: contact.lastName,
																							},
																						}))}
																			>
																				{capitalCase(
																					`${contact.firstName} ${contact.lastName}`,
																				)}
																				{contactFieldListIds.includes(
																					contact.id,
																				) ? (
																					<CheckIcon
																						className={clsx('ml-auto h-4 w-4')}
																					/>
																				) : null}
																			</button>
																		</CommandItem>
																	))}
																</CommandGroup>
															</CommandList>
														</Command>
													</PopoverContent>
												</Popover>
												<div className="min-h-[32px] px-4 pb-3 pt-1">
													<ErrorList errors={fields.members.errors} />
												</div>
											</Form>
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
