import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type CustomField} from '@prisma/client'
import {Form, useActionData, useSearchParams} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {useIsPending} from '~/hooks/use-is-pending'
import {type action} from '~/routes/import'
import {MatchesSchema, RowsSchema} from '~/utils/contacts/schemas'
import {type CsvParserResult} from '~/utils/csv/schemas'
import {CheckboxField, ErrorList, Field} from '../forms'
import {ImportContactTable} from '../import_contact_table'
import {InputErrorWrapper} from '../input_error_wrapper'
import {Spinner} from '../spinner'
import {Button} from '../ui/button'

export const ImportContactSchema = z.object({
	rows: z.string().refine(value => {
		try {
			const rows = JSON.parse(value)
			const parsedRows = RowsSchema.safeParse(rows)
			return parsedRows.success
		} catch {
			return false
		}
	}, 'Invalid rows'),
	matches: z.string().refine(value => {
		try {
			const matches = JSON.parse(value)
			const parsedMatches = MatchesSchema.safeParse(matches)
			return parsedMatches.success
		} catch {
			return false
		}
	}, 'Invalid match between rows and fields'),
	redirectTo: z.string().optional().nullable(),
	eventId: z.string().optional(),
	ignoredColumns: z.array(z.string()),
	rsvpAuto: z.boolean().optional().default(false),
})

export type MatchesControl = {
	value: string | undefined
	change: React.Dispatch<React.SetStateAction<string | undefined>>
	focus: () => void
	blur: () => void
}

export function ContactImportForm({
	records,
	matches,
	columns,
	ignoredColumns,
	setIgnoredColumns,
	customFields,
}: {
	records: CsvParserResult['records']
	matches: z.infer<typeof MatchesSchema>
	columns: string[]
	ignoredColumns: string[]
	setIgnoredColumns: React.Dispatch<React.SetStateAction<string[]>>
	customFields: Pick<CustomField, 'id' | 'name'>[]
}) {
	const actionData = useActionData<typeof action>()
	const [searchParams] = useSearchParams()
	const eventId = searchParams.get('eventId')
	const redirectTo = searchParams.get('redirectTo')
	const [form, fields] = useForm({
		id: 'import-contacts',
		constraint: getZodConstraint(ImportContactSchema),
		lastResult: actionData?.result,
		defaultValue: {
			redirectTo,
			eventId,
			rows: JSON.stringify(records),
			matches: JSON.stringify(matches),
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ImportContactSchema})
		},
	})
	const matchesControl = useInputControl(fields.matches)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<ImportContactTable
				rows={records}
				matches={matchesControl}
				columns={columns}
				ignoredColumns={ignoredColumns}
				setIgnoredColumns={setIgnoredColumns}
				customFields={customFields}
			/>
			<Form {...getFormProps(form)} method="POST">
				<input {...getInputProps(fields.redirectTo, {type: 'hidden'})} />
				<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
				<AuthenticityTokenInput />
				<HoneypotInputs />
				{ignoredColumns.map((column, index) => (
					<input
						type="hidden"
						value={column}
						key={column}
						name={`ignoredColumns[${index}]`}
					/>
				))}
				<Field
					inputProps={{...getInputProps(fields.rows, {type: 'hidden'})}}
					labelProps={{htmlFor: fields.rows.id}}
					errors={fields.rows.errors}
					errorWrapperClassName="min-h-0 !p-0"
					showClearButton={false}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.matches, {type: 'hidden'}),
						defaultValue: matchesControl.value,
					}}
					labelProps={{htmlFor: fields.matches.id}}
					errors={fields.matches.errors}
					errorWrapperClassName="min-h-0 !p-0"
					showClearButton={false}
				/>
				{eventId ? (
					<CheckboxField
						buttonProps={{
							...getInputProps(fields.rsvpAuto, {type: 'checkbox'}),
						}}
						labelProps={{
							htmlFor: fields.rsvpAuto.id,
							children:
								'Would like to automatically mark these guests as going?',
						}}
						errors={fields.rsvpAuto.errors}
					/>
				) : null}
				<InputErrorWrapper>
					<ErrorList errors={form.errors} />
				</InputErrorWrapper>
				<div className="flex justify-end w-full">
					<Button type="submit" disabled={isPending}>
						Import <Spinner active={isLoading} />
					</Button>
				</div>
			</Form>
		</>
	)
}
