import {ContactCustomFieldFieldset} from '@/components/contacts/contact_custom_field_fieldset'
import {CalendarField, ErrorList, Field} from '@/components/forms'
import {INPUT_CLASSNAMES} from '@/components/ui/input'
import {Label} from '@/components/ui/label'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {useHydrated} from '@/hooks/use-hydrated'
import {type action as submitMiniGuestFormFieldAction} from '@/routes/api+/mini_guest_forms+/$id.submit_field'
import {getCustomFieldInputType} from '@/utils/custom-field/custom_field'
import {CustomFieldFormFieldSchema} from '@/utils/custom-field/schema'
import {cn} from '@/utils/misc/misc'
import {useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {capitalCase} from 'change-case'
import IntlTelInput from 'intl-tel-input/react'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {useDebouncedCallback} from 'use-debounce'
import {z} from 'zod'
import {type CustomFieldDataType} from '~/prisma/client'

interface MiniGuestFormFieldProps {
	guestId: string
	miniGuestFormId: string
	name: string
	initialValue?: string
	customFieldInfo?: z.input<typeof CustomFieldFormFieldSchema>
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
	const isHydrated = useHydrated()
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
							.filter((e): e is string => e !== null),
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
		<div className="px-1">
			{customFieldInfo && customField ? (
				<ContactCustomFieldFieldset
					fieldMetaData={customField}
					onChange={setValue}
					loading={editSubmitQueued}
					publicMode={false}
				/>
			) : (
				<>
					{fieldType === 'tel' ? (
						<div className="mb-6">
							<div className="min-h-7">
								<Label htmlFor={name}>{capitalCase(name)}</Label>
							</div>
							<div className="mt-2 [&>.iti]:w-full">
								{isHydrated ? (
									<IntlTelInput
										initialValue={value as string}
										inputProps={{
											name,
											className: cn(INPUT_CLASSNAMES, 'w-full'),
											// onChange: e => setValue(e.target.value),
										}}
										onChangeNumber={setValue}
										initOptions={{
											nationalMode: true,
											initialCountry: 'auto',
											formatOnDisplay: true,
											formatAsYouType: true,
											hiddenInput: _telInputName => ({
												phone: `${name}_full`,
											}),
											loadUtils: () =>
												// @ts-expect-error - this is a dynamic import
												import('intl-tel-input/build/js/utils.js'),
											geoIpLookup: (success, failure) => {
												fetch('https://ipapi.co/json')
													.then(resp => resp.json())
													.then(json => {
														success(json.country_code)
													})
													.catch(failure)
											},
										}}
									/>
								) : (
									<>
										<input
											id={name}
											title={capitalCase(name)}
											name={name}
											className={cn(INPUT_CLASSNAMES, 'w-full')}
											disabled
										/>
									</>
								)}
							</div>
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
		</div>
	)
}
