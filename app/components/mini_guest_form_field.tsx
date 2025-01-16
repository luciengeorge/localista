import {CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {type ZodTypeAny} from 'zod'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as submitMiniGuestFormFieldAction} from '~/routes/api+/mini_guest_forms+/$id.submit_field'
import {ErrorList, Field, SwitchField} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Label} from './label'
import {Spinner} from './spinner'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

interface MiniGuestFormFieldProps {
	guestId: string
	miniGuestFormId: string
	constraint: ZodTypeAny
	name: string
	initialValue?: string
	customType?: CustomFieldDataType
	selectValues?: string[]
	reload: () => void
}

export function MiniGuestFormField({
	guestId,
	miniGuestFormId,
	name,
	constraint,
	initialValue,
	customType,
	selectValues = [],
	reload,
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
			setErrors([])

			if (editFetcher.state === 'idle') {
				await editFetcher.submit(
					{name, value, guestId, customType: customType ?? '', csrf: csrfToken},
					{
						action: `/api/mini_guest_forms/${miniGuestFormId}/submit_field`,
						method: 'POST',
					},
				)
				reload()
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
			reload,
		],
	)

	const debouncedEditSubmit = useDebouncedCallback(editSubmit, 1000)

	return (
		<>
			{customType === 'SELECT' ? (
				<>
					<input ref={inputRef} name={name} type="hidden" />

					<Label>{capitalCase(name)}</Label>
					<div className="mt-2">
						<Select
							onValueChange={newValue => {
								if (inputRef.current) inputRef.current.value = newValue
								setValue(newValue)
								setEditSubmitQueued(true)
								debouncedEditSubmit()
							}}
							value={value}
						>
							<SelectTrigger loading={editSubmitQueued}>
								<SelectValue placeholder={`Select the ${capitalCase(name)}`} />
							</SelectTrigger>
							<SelectContent>
								{selectValues.map(v => (
									<SelectItem key={`select-item-${v}`} value={v}>
										{v}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<InputErrorWrapper>
							<ErrorList id={''} errors={[]} />
						</InputErrorWrapper>
					</div>
				</>
			) : (
				<>
					{fieldType === 'checkbox' ? (
						<SwitchField
							ref={inputRef}
							value={value as 'on' | 'off'}
							onValueChange={newValue => {
								setValue(newValue)
								setEditSubmitQueued(true)
								debouncedEditSubmit()
							}}
							inputProps={{name}}
							labelProps={{children: capitalCase(name)}}
						/>
					) : (
						<Field
							ref={inputRef}
							inputProps={{
								name,
								value,
								type: fieldType,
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
				</>
			)}
			<ErrorList errors={errors} className="mt-0" />
		</>
	)
}
