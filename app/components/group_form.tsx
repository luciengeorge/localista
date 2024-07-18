import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {CheckIcon} from '@heroicons/react/24/solid'
import {
	type Contact,
	type ContactImage,
	type ContactImageVariant,
	type Group,
} from '@prisma/client'
import {CaretSortIcon} from '@radix-ui/react-icons'
import {type SerializeFrom} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import {useVirtualizer} from '@tanstack/react-virtual'
import {capitalCase} from 'change-case'
import {useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {NewGroupFormSchema} from '~/routes/groups+/__group_form'
import {type action} from '~/routes/groups+/new'
import {cn} from '~/utils/misc'
import {ContactFieldset} from './contact_fieldset'
import {ErrorList, Field} from './forms'
import {GroupIcon} from './icons/group_icon'
import {Label} from './label'
import {Button} from './ui/button'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {Dialog, DialogContent, DialogHeader} from './ui/dialog'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

export function GroupForm({
	open,
	setOpen,
	group,
	contacts,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	group?: SerializeFrom<
		Pick<Group, 'id' | 'name'> & {
			_count: {members: number}
			members: Array<{
				contact: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email'> & {
					image:
						| (Pick<ContactImage, 'id'> & {
								variants: Array<Pick<ContactImageVariant, 'url'>>
						  })
						| null
				}
			}>
		}
	>
	contacts: Array<Pick<Contact, 'id' | 'firstName' | 'lastName'>>
}) {
	const cancelButtonRef = useRef(null)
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

	const contactFieldList = fields.members.getFieldList()
	const contactFieldListIds = contactFieldList.map(
		config => config.getFieldset().id.initialValue,
	)
	const parentRef = useRef(null)
	const [filteredOptions, setFilteredOptions] =
		useState<Pick<Contact, 'id' | 'firstName' | 'lastName'>[]>(contacts)
	const virtualizer = useVirtualizer({
		count: filteredOptions.length,
		getScrollElement: () => parentRef.current,
		estimateSize: () => 35,
		overscan: 5,
	})
	const virtualOptions = virtualizer.getVirtualItems()

	const handleSearch = (search: string) => {
		setFilteredOptions(
			contacts.filter(contact =>
				`${contact.firstName} ${contact.lastName}`
					.toLowerCase()
					.includes(search.toLowerCase() ?? []),
			),
		)
	}

	const handleKeyDown = (event: React.KeyboardEvent) => {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault()
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<div className="sm:flex sm:items-start w-full">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
						<GroupIcon
							className="h-6 w-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
						<DialogHeader>Create a new group</DialogHeader>
						<div className="mt-2 w-full">
							<Form
								{...getFormProps(form)}
								method="POST"
								action={group ? `/groups/${group.id}/edit` : '/groups/new'}
								className="w-full"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								{group?.id ? (
									<input {...getInputProps(fields.id, {type: 'hidden'})} />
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
								<Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
									<PopoverTrigger asChild>
										<div
											id={fields.members.id}
											aria-expanded={popoverOpen}
											role="button"
											className={cn(
												'flex items-center justify-between h-9 w-full rounded-md border border-input bg-white/50 px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring disabled:cursor-not-allowed disabled:opacity-50',
												{
													'outline-none ring-1 ring-ring': popoverOpen,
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
													<span className="text-gray-400">Select contacts</span>
												)}
											</div>
											<CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
										</div>
									</PopoverTrigger>
									<PopoverContent
										className="bg-white max-h-[400px]"
										align="start"
									>
										<Command
											shouldFilter={false}
											onKeyDown={handleKeyDown}
											className="p-2 bg-white w-full max-h-[400px]"
										>
											<CommandInput
												onValueChange={handleSearch}
												placeholder="Search contact..."
												className="flex h-9 w-full rounded-md border border-input bg-white/50 px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
											/>
											<CommandEmpty>No contacts found.</CommandEmpty>
											<CommandList
												ref={parentRef}
												style={{
													height: '400px',
													width: '100%',
													overflow: 'auto',
												}}
											>
												<div
													style={{
														height: `${virtualizer.getTotalSize()}px`,
														width: '100%',
														position: 'relative',
													}}
												>
													{virtualOptions.map(virtualOption => {
														const contact = filteredOptions[virtualOption.index]
														return (
															<CommandItem
																style={{
																	position: 'absolute',
																	top: 0,
																	left: 0,
																	width: '100%',
																	height: `${virtualOption.size}px`,
																	transform: `translateY(${virtualOption.start}px)`,
																}}
																key={virtualOption.index}
																value={contact.id}
																className={cn(
																	'!p-0 transform-gpu',
																	filteredOptions[0] === contact
																		? undefined
																		: '!mt-1',
																	filteredOptions[
																		filteredOptions.length - 1
																	] === contact
																		? undefined
																		: 'mb-1',
																	contactFieldListIds.includes(contact.id)
																		? '!bg-primary-200'
																		: undefined,
																)}
															>
																<button
																	className="h-full w-full flex items-center justify-between text-left px-2 py-1.5 !ring-0 !outline-none"
																	{...(contactFieldListIds.includes(contact.id)
																		? form.remove.getButtonProps({
																				name: fields.members.name,
																				index: contactFieldListIds.indexOf(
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
																	{contactFieldListIds.includes(contact.id) ? (
																		<CheckIcon
																			className={cn('ml-auto h-4 w-4')}
																		/>
																	) : null}
																</button>
															</CommandItem>
														)
													})}
												</div>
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
			</DialogContent>
		</Dialog>
	)
}
