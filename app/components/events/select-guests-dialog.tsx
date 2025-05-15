import {
	type LoaderReturnType,
	type loader as guestsLoader,
} from '@/routes/api+/events+/$id+/guests+/index'
import {
	type GuestIdsSchema,
	type TemplateFormSchema,
} from '@/utils/events/campaigns/templates/schemas'
import {type FieldMetadata, type FormMetadata} from '@conform-to/react'
import {type ColumnDef, type RowSelectionState} from '@tanstack/react-table'
import {useEffect, useMemo, useState} from 'react'
import {useFetcher} from 'react-router'
import {useDebouncedCallback} from 'use-debounce'
import {type z} from 'zod'
import {Rsvp} from '~/prisma/client'
import {DataTable} from '../data_table'
import {AnimatedTooltip} from '../ui/animated-tooltip'
import {Badge} from '../ui/badge'
import {Button} from '../ui/button'
import {Checkbox} from '../ui/checkbox'
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '../ui/dialog'
import {Input} from '../ui/input'
import {GuestIdInput} from './guest-id-input'

type ColumnType = Extract<
	LoaderReturnType['data'],
	{status: 'success'}
>['guests'][number]

export function SelectGuestsDialog({
	guestIdsField,
	eventId,
	form,
	fields,
	locked,
}: {
	guestIdsField: FieldMetadata<z.infer<typeof GuestIdsSchema>>
	eventId: string
	form: FormMetadata<z.infer<typeof TemplateFormSchema>>
	fields: ReturnType<
		FieldMetadata<z.infer<typeof TemplateFormSchema>>['getFieldset']
	>
	locked: boolean | undefined
}) {
	const guestIds = guestIdsField.getFieldList()
	const guestsFetcher = useFetcher<typeof guestsLoader>()
	const isPending = guestsFetcher.state !== 'idle'
	const data = useMemo(
		() =>
			guestsFetcher?.data?.status === 'success'
				? guestsFetcher.data.guests
				: [],
		[guestsFetcher.data],
	)
	const selectedGuestIds = useMemo(
		() =>
			fields.guestIds
				.getFieldList()
				.map(config => config.getFieldset().id.initialValue)
				.filter(Boolean),
		[fields.guestIds],
	)
	const selectedGuests = data
		.filter(guest => selectedGuestIds.includes(guest.id))
		.map(guest => ({
			id: guest.id,
			firstName: guest.contact.firstName,
			lastName: guest.contact.lastName,
		}))
	const [rowSelection, setRowSelection] = useState<RowSelectionState>(
		selectedGuestIds.reduce((acc, value) => {
			if (value) {
				acc[value] = true
			}
			return acc
		}, {} as RowSelectionState),
	)
	const [searchQuery, setSearchQuery] = useState('')
	const deferredSearch = useDebouncedCallback(value => {
		guestsFetcher.load(`/api/events/${eventId}/guests?search=${value}`)
	}, 1000)

	const columns = useMemo<ColumnDef<ColumnType>[]>(
		() => [
			{
				id: 'select',
				header: ({table}) => (
					<Checkbox
						checked={
							table.getIsAllPageRowsSelected() ||
							(table.getIsSomePageRowsSelected() && 'indeterminate')
						}
						onCheckedChange={value => {
							const isTruthy = !!value
							if (isTruthy) {
								data.forEach(guest => {
									form.insert({
										name: fields.guestIds.name,
										defaultValue: {id: guest.id},
									})
								})
							} else {
								selectedGuestIds.forEach(guestId => {
									form.remove({
										name: fields.guestIds.name,
										index: selectedGuestIds.indexOf(guestId),
									})
								})
							}
							return table.toggleAllPageRowsSelected(!!value)
						}}
					/>
				),
				cell: ({row}) => {
					return (
						<Checkbox
							checked={row.getIsSelected()}
							disabled={!row.getCanSelect()}
							onCheckedChange={value => {
								const isTruthy = !!value
								if (isTruthy) {
									form.insert({
										name: fields.guestIds.name,
										defaultValue: {id: row.original.id},
									})
								} else {
									const index = fields.guestIds
										.getFieldList()
										.findIndex(
											config =>
												config.getFieldset().id.initialValue ===
												row.original.id,
										)
									if (index !== -1) {
										form.remove({
											name: fields.guestIds.name,
											index,
										})
									}
								}
								return row.toggleSelected(isTruthy)
							}}
						/>
					)
				},
				enableHiding: false,
				enableSorting: false,
				meta: {
					isDraggable: false,
					align: 'left',
				},
			},
			{
				header: 'RSVP',
				accessorKey: 'rsvp',
				cell: ({row}) => (
					<Badge
						variant={
							row.original.rsvp === Rsvp.PENDING
								? 'default'
								: row.original.rsvp === Rsvp.YES
									? 'success'
									: row.original.rsvp === Rsvp.NO
										? 'destructive'
										: 'warning'
						}
					>
						{row.original.rsvp ? 'Yes' : 'No'}
					</Badge>
				),
				enableHiding: false,
				enableSorting: false,
				meta: {
					isDraggable: false,
				},
			},
			{
				header: 'Name',
				accessorKey: 'name',
				cell: ({row}) =>
					`${row.original.contact.firstName} ${row.original.contact.lastName}`,
				enableHiding: false,
				enableSorting: false,
				meta: {
					isDraggable: false,
				},
			},
			{
				header: 'Email',
				accessorKey: 'contact.email',
				cell: ({row}) => row.original.contact.email,
				enableHiding: false,
				enableSorting: false,
				meta: {
					isDraggable: false,
				},
			},
		],
		[data, fields.guestIds, form, selectedGuestIds],
	)

	useEffect(() => {
		if (guestsFetcher.state === 'idle' && !guestsFetcher?.data) {
			guestsFetcher.load(`/api/events/${eventId}/guests`)
		}
	}, [guestsFetcher, eventId])

	return (
		<div className="mb-2">
			<div className="flex items-end gap-4">
				<AnimatedTooltip items={selectedGuests.slice(0, 10)} />
				{selectedGuests.length > 10 ? (
					<span className="text-muted-foreground text-xs">
						+ {selectedGuests.length - 10} more
					</span>
				) : null}
			</div>
			{guestIds.map(config => (
				<GuestIdInput key={config.key} config={config} />
			))}
			{locked ? null : (
				<Dialog>
					<DialogTrigger asChild>
						<Button type="button" variant="default" className="mt-2">
							Select guests
						</Button>
					</DialogTrigger>
					<DialogContent className="data-[state=open]:max-w-6xl overflow-hidden">
						<DialogHeader>
							<DialogClose />
							<DialogTitle>Select guests</DialogTitle>
							<DialogDescription>
								Select guests to send the email to
							</DialogDescription>
						</DialogHeader>
						<Input
							type="search"
							placeholder="Search"
							value={searchQuery}
							onChange={e => {
								setSearchQuery(e.target.value)
								deferredSearch(e.target.value)
							}}
						/>
						<div className="overflow-y-auto max-h-[80dvh]">
							<DataTable
								isFetching={isPending}
								columns={columns}
								data={data}
								meta={{rowHeight: 'auto'}}
								headerSize={40}
								getRowId={row => row.id}
								onRowSelectionChange={setRowSelection}
								state={{
									rowSelection,
								}}
								enableRowSelection
							/>
						</div>
						<DialogFooter>
							<DialogTrigger asChild>
								<Button type="button">Select guests</Button>
							</DialogTrigger>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			)}
		</div>
	)
}
