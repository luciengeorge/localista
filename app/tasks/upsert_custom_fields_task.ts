import {
	upsertCustomField,
	type UpsertCustomFieldArgs,
} from '@/utils/custom-field/custom_field.server'
import {task} from '@trigger.dev/sdk/v3'

export const upsertCustomFieldsTask = task({
	id: 'upsert-custom-fields',
	run: async (fieldArgs: UpsertCustomFieldArgs[]) => {
		for (const args of fieldArgs) {
			await upsertCustomField(args)
		}
	},
})
