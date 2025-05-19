import {type LoaderReturnType as LoaderReturnTypeGuest} from '@/routes/events+/$id+/guests+/$guestId+'
import {type EnrichTaskResult} from '@/tasks/enrich-task'
import {type ContactFormSchema} from '@/utils/contacts/schemas'
import {isFieldHidden} from '@/utils/misc/misc'
import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {useEffect} from 'react'
import {type z} from 'zod'
import {Field} from '../forms'

export function ContactCompanyFieldset({
	config,
	guestListFieldInfos = [],
	enrichmentResult,
}: {
	config: FieldMetadata<z.infer<typeof ContactFormSchema>['company']>
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
	enrichmentResult?: EnrichTaskResult
}) {
	const companyFieldset = config.getFieldset()
	const companyIdField = useInputControl(companyFieldset.id)
	const companyNameField = useInputControl(companyFieldset.name)

	useEffect(() => {
		if (!companyNameField.value && enrichmentResult?.contact?.company?.name) {
			companyNameField.change(enrichmentResult.contact.company.name)
		}
	}, [companyNameField, enrichmentResult])

	useEffect(() => {
		if (!companyIdField.value && enrichmentResult?.contact?.company?.id) {
			companyIdField.change(enrichmentResult.contact.company.id)
		}
	}, [companyIdField, enrichmentResult])

	return (
		<fieldset {...getFieldsetProps(config)}>
			<input {...getInputProps(companyFieldset.id, {type: 'hidden'})} />
			{isFieldHidden(guestListFieldInfos, companyFieldset.name.name) ? (
				<input {...getInputProps(companyFieldset.name, {type: 'hidden'})} />
			) : (
				<Field
					inputProps={{
						...getInputProps(companyFieldset.name, {type: 'text'}),
						placeholder: 'Enter the company name',
					}}
					labelProps={{
						htmlFor: companyFieldset.name.id,
						children: 'Company',
					}}
					errors={companyFieldset.name.errors}
				/>
			)}
		</fieldset>
	)
}
