import {
	getFieldsetProps,
	getInputProps,
	useInputControl,
	type FieldMetadata,
} from '@conform-to/react'
import {useEffect} from 'react'
import {type z} from 'zod'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {type enrichTask} from '~/tasks/enrich-task'
import {type ContactFormSchema} from '~/utils/contacts/schemas'
import {isFieldHidden} from '~/utils/misc/misc'
import {Field} from '../forms'

export function ContactCompanyFieldset({
	config,
	guestListFieldInfos = [],
	enrichmentResult,
}: {
	config: FieldMetadata<z.infer<typeof ContactFormSchema>['company']>
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
	enrichmentResult?: Awaited<ReturnType<(typeof enrichTask)['triggerAndWait']>>
}) {
	const companyFieldset = config.getFieldset()
	const companyNameField = useInputControl(companyFieldset.name)

	useEffect(() => {
		if (
			!companyNameField.value &&
			enrichmentResult?.ok &&
			enrichmentResult.output.status === 'success' &&
			enrichmentResult.output.result.companyName
		) {
			companyNameField.change(enrichmentResult.output.result.companyName)
		}
	}, [companyNameField, enrichmentResult])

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
