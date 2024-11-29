import {MultiplicationSignIcon, PlusSignIcon} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type action as addPossibleValueAction} from '~/routes/api+/custom_fields+/$id.add_possible_value'
import {Button} from './ui/button'
import {Input} from './ui/input'

export default function NewValueForm({customFieldId}: {customFieldId: string}) {
	const [open, setOpen] = useState(false)

	const csrfToken = useAuthenticityToken()
	const [newValue, setNewValue] = useState({value: ''})
	const newValueInputRef = useRef<HTMLInputElement | null>(null)
	const createPossibleValueFetcher = useFetcher<typeof addPossibleValueAction>()

	async function createPossibleValue() {
		if (
			createPossibleValueFetcher.state === 'idle' &&
			newValue.value.trim().length > 0
		) {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('value', newValue.value)
			createPossibleValueFetcher.submit(formData, {
				action: `/api/custom_fields/${customFieldId}/add_possible_value`,
				method: 'POST',
			})
		}
	}

	return (
		<>
			{open ? (
				<div className="flex items-center gap-x-2">
					<Input
						ref={newValueInputRef}
						type="text"
						value={newValue.value}
						onChange={e => setNewValue({value: e.target.value})}
						onKeyDown={e => {
							if (e.key === 'Enter') {
								createPossibleValue()
								setOpen(false)
							}

							if (e.key === 'Escape') {
								setOpen(false)
								setNewValue({value: ''})
							}
						}}
						className="grow border !border-muted !ring-transparent !outline-none !ring-0"
					/>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="text-muted hover:text-foreground"
						disabled={createPossibleValueFetcher.state === 'loading'}
						onClick={() => {
							setOpen(false)
							setNewValue({value: ''})
						}}
					>
						<MultiplicationSignIcon className="size-4" />
					</Button>
				</div>
			) : (
				<Button
					type="button"
					variant="ghost"
					onClick={() => {
						setOpen(true)
						newValueInputRef.current?.focus()
					}}
					className="text-muted hover:text-foreground gap-x-2 text-sm w-full"
					size="sm"
				>
					<PlusSignIcon className="size-4" />
					New Option
				</Button>
			)}
		</>
	)
}
