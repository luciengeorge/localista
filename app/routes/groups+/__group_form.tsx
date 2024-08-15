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
import {json, unstable_defineAction, type SerializeFrom} from '@remix-run/node'
import {Form, useActionData} from '@remix-run/react'
import {useVirtualizer} from '@tanstack/react-virtual'
import {capitalCase} from 'change-case'
import {useCallback, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only'
import {z} from 'zod'
import {ContactFieldset} from '~/components/contact_fieldset'
import {ErrorList, Field} from '~/components/forms'
import {Label} from '~/components/label'
import {Button} from '~/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Input} from '~/components/ui/input'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {requireUser} from '~/utils/auth.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn} from '~/utils/misc'
import {redirectWithToast} from '~/utils/toast.server'

export const GroupMemberSchema = z.object({
	id: z.string(),
	firstName: z.string(),
	lastName: z.string(),
})

export const NewGroupFormSchema = z.object({
	id: z.string().optional(),
	name: z.string({message: 'Please enter a name for the group.'}),
	members: z.array(GroupMemberSchema),
})

export const action = serverOnly$(
	unstable_defineAction(async ({request}) => {
		const {user, client} = await requireUser(request)
		const formData = await validatePostRequest(request)

		const submission = parseWithZod(formData, {
			schema: NewGroupFormSchema.transform((data, _ctx) => {
				return {
					...data,
					id: data.id || '__new_group__',
					members: data.members || [],
				}
			}),
		})

		if (submission.status !== 'success') {
			return json(
				{
					status: 'error',
					result: submission.reply(),
				} as const,
				{status: submission.status === 'error' ? 400 : 200},
			)
		}

		const {id, name, members} = submission.value

		const group = await prisma.group.upsert({
			where: {id},
			create: {
				name,
				clientId: client.id,
				userId: user.id,
				members: {
					createMany: {
						data: members.map(member => ({
							contactId: member.id,
						})),
					},
				},
			},
			select: {
				name: true,
				id: true,
				_count: {
					select: {
						members: true,
					},
				},
			},
			update: {
				name,
				members: {
					deleteMany: {
						contactId: {
							notIn: members.map(member => member.id),
						},
					},
					createMany: {
						data: members.map(member => ({
							contactId: member.id,
						})),
					},
				},
			},
		})

		return await redirectWithToast(`/groups/${group.id}`, {
			status: 'success',
			title: `Group ${id === '__new_group__' ? 'created' : 'updated'}.`,
			description: `The group ${group.name} has been ${id === '__new_group__' ? 'created' : 'updated'} successfully with ${group._count.members === 0 ? 'no' : group._count.members} member${group._count.members === 1 ? '' : 's'}.`,
		})
	}),
)

export function GroupForm({
	group,
	contacts,
}: {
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
			id: group?.id ?? '__new_group__',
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

	const handleOnOpenChange = useCallback(
		(value: boolean) => {
			setPopoverOpen(value)
			setTimeout(() => {
				virtualizer.measure()
			}, 0)
		},
		[virtualizer],
	)

	return (
		<div className="w-full">
			<div className="sm:flex sm:items-start w-full">
				<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left w-full">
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
							<Popover open={popoverOpen} onOpenChange={handleOnOpenChange}>
								<PopoverTrigger asChild>
									<div
										id={fields.members.id}
										aria-expanded={popoverOpen}
										role="button"
										className={cn(
											'flex items-center justify-between min-h-9 w-full rounded-md border border-input bg-white/50 px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring disabled:cursor-not-allowed disabled:opacity-50',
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
								<PopoverContent className="bg-white z-[100000]]" align="start">
									<Command
										shouldFilter={false}
										onKeyDown={handleKeyDown}
										className="p-2 bg-white w-full"
									>
										<CommandInput
											onValueChange={handleSearch}
											asChild
											placeholder="Search for contact..."
											className="placeholder:text-slate-400"
										>
											<Input />
										</CommandInput>
										<CommandList>
											<CommandEmpty className="text-left text-sm text-slate-400 px-3">
												No contacts found.
											</CommandEmpty>
											<div
												ref={parentRef}
												style={{
													height: '300px',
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
																className={cn('!p-0 transform-gpu')}
															>
																<div
																	className={cn(
																		'w-full',
																		contactFieldListIds.includes(contact.id)
																			? '!bg-primary-200'
																			: undefined,
																		filteredOptions[
																			filteredOptions.length - 1
																		] === contact
																			? undefined
																			: '!mb-1',
																	)}
																>
																	<button
																		className="h-full w-full flex items-center justify-between text-left px-2 py-1.5 !ring-0 !outline-none"
																		{...(contactFieldListIds.includes(
																			contact.id,
																		)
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
																		{contactFieldListIds.includes(
																			contact.id,
																		) ? (
																			<CheckIcon
																				className={cn('ml-auto h-4 w-4')}
																			/>
																		) : null}
																	</button>
																</div>
															</CommandItem>
														)
													})}
												</div>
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
			</div>
		</div>
	)
}
