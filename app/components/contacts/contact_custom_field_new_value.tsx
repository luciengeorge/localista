import PlusSignIcon from "@/components/icons/plus-sign-icon";
import XMarkIcon from "@/components/icons/x-mark-icon";
import {type action as addPossibleValueAction} from '@/routes/api+/customFields+/$id.addPossibleValue'
import {capitalCase} from 'change-case'
import {useEffect, useRef, useState} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {Button} from '../ui/button'
import {Input} from '../ui/input'

export default function NewValueForm({
	customFieldId,
	announceNewValue,
}: {
	customFieldId: string
	announceNewValue: (newValue: string) => void
}) {
	const [open, setOpen] = useState(false)

	const csrfToken = useAuthenticityToken()
	const [newValue, setNewValue] = useState('')
	const newValueInputRef = useRef<HTMLInputElement | null>(null)
	const createPossibleValueFetcher = useFetcher<typeof addPossibleValueAction>()
	const isPending = createPossibleValueFetcher.state !== 'idle'

	async function createPossibleValue() {
		if (createPossibleValueFetcher.state === 'idle' && newValue) {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('value', capitalCase(newValue.trim()))
			createPossibleValueFetcher.submit(formData, {
				action: `/api/customFields/${customFieldId}/addPossibleValue`,
				method: 'POST',
			})
		}
	}

	useEffect(() => {
		if (
			createPossibleValueFetcher.state === 'idle' &&
			createPossibleValueFetcher.data?.status === 'success' &&
			createPossibleValueFetcher.data.result &&
			newValue
		) {
			announceNewValue(newValue)
			setNewValue('')
		}
	}, [newValue, announceNewValue, createPossibleValueFetcher])

	return (
		<>
			{open ? (
				<div className="flex items-center gap-x-2">
					<Input
						ref={newValueInputRef}
						type="text"
						value={newValue}
						onChange={e => setNewValue(e.target.value)}
						onKeyDown={e => {
							if (e.key === 'Enter') {
								createPossibleValue()
								setOpen(false)
							}

							if (e.key === 'Escape') {
								setOpen(false)
								setNewValue('')
							}
						}}
						placeholder="New Option"
						className="m-2 mt-0 grow bg-secondary-100 rounded-none !border-0 focus:!border-muted !ring-transparent focus:!ring-transparent !outline-none !ring-0"
					/>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="text-muted hover:text-foreground"
						disabled={isPending}
						onClick={() => {
							setOpen(false)
							setNewValue('')
						}}
					>
						<XMarkIcon className="size-4" />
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
