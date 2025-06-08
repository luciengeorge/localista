import {useHydrated} from '@/hooks/use-hydrated'
import {type LoaderReturnType} from '@/routes/events+/$id+/guests+/enrichments.$enrichmentId'
import {type EnrichTaskResult} from '@/tasks/enrich-task'
import {type EnrichmentFormSchema} from '@/utils/enrichment/schemas'
import {cn, getParsedPhoneNumber} from '@/utils/misc/misc'
import {
	type FieldMetadata,
	getInputProps,
	useInputControl,
} from '@conform-to/react'
import IntlTelInput from 'intl-tel-input/react'
import {useCallback} from 'react'
import {type z} from 'zod'
import {ErrorList, Field} from '../forms'
import {InputErrorWrapper} from '../input_error_wrapper'
import {INPUT_CLASSNAMES} from '../ui/input'
import {Label} from '../ui/label'

export function EnrichmentForm({
	enrichment,
	enrichmentResult,
	fields,
}: {
	enrichment: LoaderReturnType['enrichment']
	enrichmentResult: EnrichTaskResult | undefined
	fields: ReturnType<
		FieldMetadata<z.infer<typeof EnrichmentFormSchema>>['getFieldset']
	>
}) {
	const isHydrated = useHydrated()
	const phone = getParsedPhoneNumber(enrichment.phone)
	const firstNameField = useInputControl(fields.firstName)
	const lastNameField = useInputControl(fields.lastName)
	const emailField = useInputControl(fields.email)
	const phoneField = useInputControl(fields.phoneNumber)
	const companyField = useInputControl(fields.companyPosition)
	const companyNameField = useInputControl(fields.companyName)
	const linkedinProfileUrlField = useInputControl(fields.linkedinProfileUrl)

	const updateFieldsWithEnrichmentResult = useCallback(() => {
		if (enrichmentResult) {
			if (enrichmentResult.firstName && !firstNameField.value) {
				firstNameField.change(enrichmentResult.firstName)
			}
			if (enrichmentResult.lastName && !lastNameField.value) {
				lastNameField.change(enrichmentResult.lastName)
			}
			if (enrichmentResult.contact?.email && !emailField.value) {
				emailField.change(enrichmentResult.contact.email)
			}
			if (enrichmentResult.contact?.companyPosition && !companyField.value) {
				companyField.change(enrichmentResult.contact.companyPosition)
			}
			if (enrichmentResult.contact?.phone && !phoneField.value && isHydrated) {
				phoneField.change(enrichmentResult.contact.phone)
			}
			if (enrichmentResult.contact?.company?.name && !companyNameField.value) {
				companyNameField.change(enrichmentResult.contact.company.name)
			}
			if (
				enrichmentResult?.contact?.linkedinProfileUrl &&
				!linkedinProfileUrlField.value
			) {
				linkedinProfileUrlField.change(
					enrichmentResult.contact.linkedinProfileUrl,
				)
			}
		}
	}, [
		companyField,
		companyNameField,
		emailField,
		enrichmentResult,
		firstNameField,
		isHydrated,
		lastNameField,
		linkedinProfileUrlField,
		phoneField,
	])

	return (
		<div ref={updateFieldsWithEnrichmentResult}>
			<div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
				<Field
					inputProps={{
						...getInputProps(fields.firstName, {
							type: 'text',
						}),
						placeholder: 'Enter the first name',
					}}
					labelProps={{
						htmlFor: fields.firstName.id,
						children: 'First name',
					}}
					errors={fields.firstName.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.lastName, {type: 'text'}),
						placeholder: 'Enter the last name',
					}}
					labelProps={{
						htmlFor: fields.lastName.id,
						children: 'Last name',
					}}
					errors={fields.lastName.errors}
				/>
			</div>
			<div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
				<Field
					inputProps={{
						...getInputProps(fields.email, {type: 'text'}),
						placeholder: 'Enter the email',
					}}
					labelProps={{
						htmlFor: fields.email.id,
						children: 'Email',
					}}
					errors={fields.email.errors}
				/>
				<div>
					<div className="min-h-6">
						<Label htmlFor={fields.phoneNumber.id}>Phone</Label>
					</div>
					<div className="mt-2 [&>.iti]:w-full">
						{isHydrated ? (
							<IntlTelInput
								initialValue={phone?.number}
								inputProps={{
									...getInputProps(fields.phoneNumber, {type: 'text'}),
									className: cn(INPUT_CLASSNAMES, 'w-full'),
								}}
								initOptions={{
									nationalMode: true,
									initialCountry: phone?.country || 'auto',
									formatOnDisplay: true,
									formatAsYouType: true,
									hiddenInput: _telInputName => ({
										phone: 'phone_full',
									}),
									useFullscreenPopup: false,
									loadUtils: () =>
										// @ts-expect-error dynamic import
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
							<input
								{...getInputProps(fields.phoneNumber, {type: 'text'})}
								className={cn(INPUT_CLASSNAMES, 'w-full')}
								disabled
							/>
						)}
					</div>
					<InputErrorWrapper>
						<ErrorList errors={fields.phoneNumber.errors} />
					</InputErrorWrapper>
				</div>
			</div>
			<div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
				<Field
					inputProps={{
						...getInputProps(fields.companyName, {type: 'text'}),
						placeholder: 'Enter the company name',
					}}
					labelProps={{
						htmlFor: fields.companyName.id,
						children: 'Company name',
					}}
					errors={fields.companyName.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.companyPosition, {type: 'text'}),
						placeholder: 'Enter the company position',
					}}
					labelProps={{
						htmlFor: fields.companyPosition.id,
						children: 'Company position',
					}}
					errors={fields.companyPosition.errors}
				/>
			</div>
			<Field
				inputProps={{
					...getInputProps(fields.linkedinProfileUrl, {type: 'text'}),
					placeholder: 'Enter the LinkedIn profile URL',
				}}
				labelProps={{
					htmlFor: fields.linkedinProfileUrl.id,
					children: 'LinkedIn profile URL',
				}}
				errors={fields.linkedinProfileUrl.errors}
			/>
		</div>
	)
}
