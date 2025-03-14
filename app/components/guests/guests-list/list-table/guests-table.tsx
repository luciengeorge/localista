import {useLoaderData} from '@remix-run/react'
import diff from 'arr-diff'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {
	TabsSchema,
	type loader as guestsLoader,
} from '~/routes/events+/$id+/guests'
import {computeNewIds} from '~/utils/misc/misc'
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from '../../../ui/table'
import {GuestRow} from './guest-row'

export function GuestsTable({
	selectedGuestIds,
	setSelectedGuestIds,
}: {
	selectedGuestIds: string[]
	setSelectedGuestIds: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const {event, guests} = useLoaderData<typeof guestsLoader>()
	const checkbox = useRef<HTMLInputElement>(null)
	const [checked, setChecked] = useState(false)
	const [indeterminate, setIndeterminate] = useState(false)
	const guestIds = guests.map(guest => guest.id)
	function toggleAll() {
		const newIds = computeNewIds({
			checked,
			indeterminate,
			selectedIds: selectedGuestIds,
			ids: guestIds,
		})
		setSelectedGuestIds(newIds)
		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}
	const [tab] = useQueryState('tab', {defaultValue: TabsSchema.Values.invited})

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedGuestIds.length > 0 && selectedGuestIds.length < guests.length
		setChecked(
			diff(guestIds, [...selectedGuestIds])?.length === 0 && guests.length > 0,
		)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [guestIds, guests.length, selectedGuestIds])

	useEffect(() => {
		const allSelectedInGuests = selectedGuestIds.every(id =>
			guests.some(guest => guest.id === id),
		)
		if (!allSelectedInGuests) {
			setSelectedGuestIds(prev => {
				return prev.filter(id => guests.some(guest => guest.id === id))
			})
		}
	}, [guests, selectedGuestIds, setSelectedGuestIds])
	return (
		<div className="flow-root">
			<div className="inline-block min-w-full align-middle table-wrapper h-full">
				<Table>
					<TableHeader>
						<TableRow>
							{event.campaignSentAt ? null : (
								<TableHead className="th" scope="col">
									<label htmlFor="bulk-select" className="sr-only">
										Select all
									</label>
									<input
										id="bulk-select"
										type="checkbox"
										className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
										ref={checkbox}
										checked={checked}
										onChange={toggleAll}
									/>
								</TableHead>
							)}
							<TableHead className="th" scope="col">
								<span className="sr-only">Avatar</span>
							</TableHead>
							{tab === TabsSchema.Values.rejected ? null : (
								<TableHead className="th" scope="col">
									RSVP
								</TableHead>
							)}
							<TableHead className="th" scope="col">
								Channel
							</TableHead>
							<TableHead className="th" scope="col">
								First Name
							</TableHead>
							<TableHead className="th" scope="col">
								Last Name
							</TableHead>
							<TableHead className="th" scope="col">
								Email
							</TableHead>
							<TableHead className="th" scope="col">
								Instagram
							</TableHead>
							<TableHead className="th" scope="col">
								Phone
							</TableHead>

							<TableHead className="th" scope="col">
								<span className="sr-only">actions</span>
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{guests.map(guest => (
							<GuestRow
								key={guest.id}
								guest={guest}
								selectedGuestIds={selectedGuestIds}
								setSelectedGuestIds={setSelectedGuestIds}
								waitlistEnabled={!!event.waitlistEnabledAt}
							/>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	)
}
