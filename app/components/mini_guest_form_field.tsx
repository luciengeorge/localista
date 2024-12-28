import {CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {type ZodTypeAny} from 'zod'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as submitMiniGuestFormFieldAction} from '~/routes/api+/mini_guest_forms+/$id.submit_field'
import {ErrorList, Field, SwitchField} from './forms'
import {Spinner} from './spinner'

interface MiniGuestFormFieldProps {
	guestId: string
	miniGuestFormId: string
	constraint: ZodTypeAny
	name: string
	initialValue?: string
	customType?: CustomFieldDataType
}

export function MiniGuestFormField({
	guestId,
	miniGuestFormId,
	name,
	constraint,
	initialValue,
	customType,
}: MiniGuestFormFieldProps) {
	function getFieldType(
		name: string,
		customType?: CustomFieldDataType,
	): HTMLInputElement['type'] {
		if (customType) {
			switch (customType) {
				case CustomFieldDataType.BOOLEAN:
					return 'checkbox'
				case CustomFieldDataType.DATETIME:
					return 'datetime-local'
				case CustomFieldDataType.EMAIL:
					return 'email'
				case CustomFieldDataType.MONEY:
				case CustomFieldDataType.NUMBER:
					return 'number'
				case CustomFieldDataType.PHONE:
					return 'tel'
				case CustomFieldDataType.URL:
					return 'url'
				default:
					return 'text'
			}
		} else {
			switch (name) {
				case 'email':
					return 'email'
				case 'birthdate':
					return 'date'
				case 'phone':
					return 'tel'
				default:
					return 'text'
			}
		}
	}

	const [value, setValue] = useState(initialValue ?? '')
	const [errors, setErrors] = useState<string[]>([])

	const fieldType = getFieldType(name, customType)

	const inputRef = useRef<HTMLInputElement | null>(null)
	const editFetcher = useAsyncFetcher<typeof submitMiniGuestFormFieldAction>()
	const csrfToken = useAuthenticityToken()
	const [editSubmitQueued, setEditSubmitQueued] = useState(false)
	const editSubmit = useCallback(
		async function () {
			const latestValue = inputRef.current?.value ?? ''
			const submission = constraint.safeParse(latestValue)

			if (!submission.success) {
				setErrors(submission.error.errors.map(e => e.message))
				setEditSubmitQueued(false)
				return
			}

			if (editFetcher.state === 'idle') {
				const data = await editFetcher.submit(
					{name, value, guestId, custom: Boolean(customType), csrf: csrfToken},
					{
						action: `/api/mini_guest_forms/${miniGuestFormId}/submit_field`,
						method: 'POST',
					},
				)
				console.log(data)
				if (data?.status === 'success') {
					console.log('succesful edit')
				}
			}
			setEditSubmitQueued(false)
		},
		[
			constraint,
			editFetcher,
			name,
			value,
			guestId,
			customType,
			csrfToken,
			miniGuestFormId,
		],
	)

	const debouncedEditSubmit = useDebouncedCallback(editSubmit, 1000)

	return (
		<>
			{fieldType === 'checkbox' ? (
				<SwitchField
					ref={inputRef}
					value={value as 'on' | 'off'}
					onValueChange={setValue}
					inputProps={{name}}
					labelProps={{children: capitalCase(name)}}
				/>
			) : (
				<Field
					ref={inputRef}
					inputProps={{
						name,
						value,
						onChange: e => {
							setValue(e.target.value)
							setEditSubmitQueued(true)
							debouncedEditSubmit()
						},
					}}
					labelProps={{children: capitalCase(name)}}
					suffix={
						<Spinner
							active={editSubmitQueued}
							className="size-4 text-primary"
						/>
					}
				/>
			)}
			<ErrorList errors={errors} className="mt-0" />
		</>
	)
}
