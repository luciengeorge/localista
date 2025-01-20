import {useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {type CustomFieldDataType} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useCallback, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {z} from 'zod'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as submitMiniGuestFormFieldAction} from '~/routes/api+/mini_guest_forms+/$id.submit_field'
import {getCustomFieldInputType} from '~/utils/custom_field/custom_field'
import {CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {ContactCustomFieldFieldset} from './contact_custom_field_fieldset'
import {ErrorList, Field} from './forms'
import {Spinner} from './spinner'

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

	return (
		<>
			{customFieldInfo && customField ? (
				<ContactCustomFieldFieldset
					config={customField}
					onChange={newValue => {
						setValue(newValue)
						setEditSubmitQueued(true)
						debouncedEditSubmit()
					}}
				/>
			) : (
				<Field
					ref={inputRef}
					inputProps={{
						name,
						value: value as string | undefined,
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
			<ErrorList errors={errors} className="mt-0" />
		</>
	)
}
