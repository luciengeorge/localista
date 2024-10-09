import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {UserMinus01Icon} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useCallback, useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	BulkDeleteGuestsSchema,
	type action as guestsAction,
} from '~/routes/guests+/index'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from './ui/menubar'

export function GuestsBulkActions({
	selectedGuestIds,
	eventId,
}: {
	selectedGuestIds: Set<string>
	eventId: string
}) {
	const guestIds = Array.from(selectedGuestIds)
	const [form, fields] = useForm({
		constraint: getZodConstraint(BulkDeleteGuestsSchema),
		defaultValue: {
			selectedGuestIds: '[]',
			eventId,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: BulkDeleteGuestsSchema})
		},
	})
	const fetcher = useFetcher<typeof guestsAction>()
	const selectedGuestIdsFields = useInputControl(fields.selectedGuestIds)
	const ref = useRef<HTMLFormElement>(null)
	const handleOnClick = useCallback(() => {
		if (ref.current) {
			fetcher.submit(ref.current)
		}
	}, [fetcher])

	useEffect(() => {
		selectedGuestIdsFields.change(JSON.stringify(guestIds))
	}, [guestIds, selectedGuestIdsFields])

	if (selectedGuestIds.size === 0) {
		return null
	}

	return (
		<div className="flex items-center justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						Bulk Actions
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem className="pointer-cursor" onClick={handleOnClick}>
							<fetcher.Form
								{...getFormProps(form)}
								action="/guests"
								method="POST"
								ref={ref}
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
								<input
									{...getInputProps(fields.selectedGuestIds, {type: 'hidden'})}
									defaultValue={selectedGuestIdsFields.value}
								/>
								<button type="submit" className="flex items-center gap-2">
									<UserMinus01Icon className="size-4" />{' '}
									<span>Remove guests</span>
								</button>
							</fetcher.Form>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
