import {useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {type CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as submitMiniGuestFormFieldAction} from '~/routes/api+/mini_guest_forms+/$id.submit_field'
import {getCustomFieldInputType} from '~/utils/custom_field/custom_field'
import {CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {ContactCustomFieldFieldset} from './contact_custom_field_fieldset'
import {CalendarField, ErrorList, Field} from './forms'
import {Label} from './label'
import {PhoneInput} from './phone_input'
import RatingInput from './rating_input'

interface MiniGuestFormFieldProps {
	guestId: string
	miniGuestFormId: string
	name: string
	initialValue?: string
	customFieldInfo?: z.infer<typeof CustomFieldFormFieldSchema>
	reload: () => void
}

export function MiniGuestFormField({
	guestId,
	miniGuestFormId,
	name,
	initialValue,
	customFieldInfo,
	reload,
}: MiniGuestFormFieldProps) {
	const [isFirstRender, setIsFirstRender] = useState(true)

	function getFieldType(
		name: string,
		customType?: CustomFieldDataType,
	): HTMLInputElement['type'] {
		if (customType) {
			return getCustomFieldInputType(customType)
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

	const FormSchema = z.object({
		customFields: z.array(CustomFieldFormFieldSchema),
	})
	const [, fields] = useForm({
		constraint: getZodConstraint(FormSchema),
		defaultValue: {
			customFields: customFieldInfo ? [customFieldInfo] : [],
		},
	})

	const customFieldList = fields.customFields.getFieldList()
	const customField = customFieldList[0]

	const [value, setValue] = useState(
		customFieldInfo ? customFieldInfo.customFieldData.value : initialValue,
	)
	const [errors, setErrors] = useState<string[]>([])

	const customType = customFieldInfo?.customFieldData.datatype
	const fieldType = getFieldType(name, customType)

	const inputRef = useRef<HTMLInputElement | null>(null)
	const editFetcher = useAsyncFetcher<typeof submitMiniGuestFormFieldAction>()
	const csrfToken = useAuthenticityToken()
	const [editSubmitQueued, setEditSubmitQueued] = useState(false)
	const editSubmit = useCallback(
		async function () {
			if (editFetcher.state === 'idle') {
				const data = await editFetcher.submit(
					{
						name,
						value: String(value),
						guestId,
						customType: customType ?? '',
						csrf: csrfToken,
					},
					{
						action: `/api/mini_guest_forms/${miniGuestFormId}/submit_field`,
						method: 'POST',
					},
				)
				if (data?.result?.error) {
					setErrors(
						Object.entries(data.result.error)
							.flatMap(e => e[1])
							.filter(e => e !== null),
					)
				} else {
					setErrors([])
					reload()
				}
			}
			setEditSubmitQueued(false)
		},
		[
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

	function queueDebouncedSubmit() {
		setEditSubmitQueued(true)
		debouncedEditSubmit()
	}

	useEffect(() => {
		if (!isFirstRender) {
			queueDebouncedSubmit()
		} else {
			setIsFirstRender(false)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [value])

	return (
		<>
			{customFieldInfo && customField ? (
				<ContactCustomFieldFieldset
					fieldMetaData={customField}
					onChange={setValue}
					loading={editSubmitQueued}
				/>
			) : (
				<>
					{fieldType === 'tel' ? (
						<div className="mb-6">
							<div className="min-h-7">
								<Label htmlFor={name}>{capitalCase(name)}</Label>
							</div>
							<PhoneInput
								name={name}
								value={value as string | undefined}
								onChange={setValue}
								placeholder="+1 (702) 123-4567"
								loading={editSubmitQueued}
							/>
						</div>
					) : fieldType === 'date' ? (
						<CalendarField
							inputProps={{
								name,
								value: value as string | undefined,
								type: 'hidden',
							}}
							calendarProps={{
								mode: 'single',
								selected: value ? new Date(value as string) : undefined,
								onSelect: date => {
									setValue(date ? date.toISOString() : undefined)
								},
								dateField: {
									value: value as string | undefined,
									change: setValue as React.Dispatch<
										React.SetStateAction<string | undefined>
									>,
									blur: () => {},
									focus: () => {},
								},
								className: 'border',
							}}
							labelProps={{
								htmlFor: name,
								children: capitalCase(name),
							}}
							highContrast
							showClearButton
						/>
					) : name === 'rating' ? (
						<RatingInput
							value={(value ?? '0').toString()}
							onValueChange={v => setValue(v)}
						/>
					) : (
						<Field
							ref={inputRef}
							inputProps={{
								name,
								value: value as string | undefined,
								type: fieldType,
								onChange: e => setValue(e.target.value),
							}}
							labelProps={{children: capitalCase(name)}}
							loading={editSubmitQueued}
						/>
					)}
				</>
			)}
			<ErrorList errors={errors} className="mt-0" />
		</>
	)
}
