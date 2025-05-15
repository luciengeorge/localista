import {type GuestIdSchema} from '@/utils/events/campaigns/templates/schemas'
import {
	getFieldsetProps,
	getInputProps,
	type FieldMetadata,
} from '@conform-to/react'
import {type z} from 'zod'

export function GuestIdInput({
	config,
}: {
	config: FieldMetadata<z.infer<typeof GuestIdSchema>>
}) {
	const fieldset = config.getFieldset()
	return (
		<fieldset {...getFieldsetProps(config)}>
			<input {...getInputProps(fieldset.id, {type: 'hidden'})} />
		</fieldset>
	)
}
