import {
	getInputProps as getConformInputProps,
	getFormProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel, CustomFieldDataType} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Link, data, useFetcher} from '@remix-run/react'
import {camelCase, capitalCase} from 'change-case'
import parsecurrency from 'parsecurrency'

import {
	Cancel01Icon,
	CloudDownloadIcon,
	CloudUploadIcon,
	File01Icon,
} from '@hugeicons/react'
import {useCallback, useMemo, useRef, useState} from 'react'
import {useDropzone} from 'react-dropzone-esm'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {safeRedirect} from 'remix-utils/safe-redirect'
import stringSimilarity from 'string-similarity'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {
	ContactImportForm,
	ImportContactSchema,
} from '~/components/contact_import_form'
import {ErrorList} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {PROD_DOMAIN} from '~/root'
import {
	UPLOAD_FILE_INTENT,
	UploadFileSchema,
	type action as parseAction,
} from '~/routes/api+/contacts+/parse'
import {
	batchUploadCloudflareImagesTask,
	type ImageToUploadSchema,
} from '~/tasks/batch_upload_cloudflare_images_task'
import {setAppsignalError} from '~/utils/appsignal.server'
import {getDuplicates, toSentence} from '~/utils/array'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {getCode} from '~/utils/currencies'
import {getSelectCustomFieldValues} from '~/utils/custom_field.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {cn, isEmpty, isNotEmpty} from '~/utils/misc'
import {type PossibleValueSchema} from '../customFields+'

export const MatchesSchema = z.record(z.string(), z.string().optional())
export const RowSchema = z.record(z.string(), z.any().optional())
export const RowsSchema = z.array(RowSchema)
export const ContactSchema = z
	.object({
		channel: z.nativeEnum(Channel).optional(),
		firstName: z.string(),
		lastName: z.string(),
		email: z.string().email(),
		phone: z.string().optional().nullable(),
		birthdate: z.string().optional().nullable(),
		photoUrl: z.string().url().optional().nullable(),
		instagramHandle: z.string().optional().nullable(),
		description: z.string().optional().nullable(),
		tags: z.string().optional().nullable(),
	})
	.passthrough()
const CustomFieldSchema = z.record(
	z.string(),
	z.object({datatype: z.nativeEnum(CustomFieldDataType), value: z.any()}),
)

export const ContactsSchema = z.array(ContactSchema)
const convertRowKeys = serverOnly$(
	(
		rows: z.infer<typeof RowsSchema>,
		matches: z.infer<typeof MatchesSchema>,
		ignoredColumns: string[],
	) => {
		return rows.map(row => {
			const newRow: {[key: string]: any} = {}
			for (const [header, value] of Object.entries(row)) {
				if (ignoredColumns.includes(header)) {
					continue
				}
				const field = matches[header]
				if (field && field in ContactSchema.shape) {
					newRow[field] = value
				} else if (field && value) {
					newRow[header] = {datatype: field, value}
				}
			}
			return newRow
		})
	},
)

export function matchFields(
	fields: string[],
	columns: string[],
): {[key: string]: string | undefined} {
	const matches: {[key: string]: string | undefined} = {}
	let columnsLeft = [...columns]
	fields.forEach(field => {
		const bestMatch =
			columnsLeft.length > 0
				? stringSimilarity.findBestMatch(field, columnsLeft).bestMatch
				: {rating: 0, target: undefined}
		if (bestMatch.rating < 0.25) {
			matches[field] = undefined
		} else {
			matches[field] = bestMatch.target
			columnsLeft = columnsLeft.filter(column => column !== bestMatch.target)
		}
	})
	return matches
}

export const handle = {
	breadcrumb: 'import',
}

export const meta: MetaFunction<typeof loader> = ({matches}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: 'Import Contacts | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Import Contacts | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${PROD_DOMAIN}/contacts/import`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return {}
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: ImportContactSchema.transform(async (data, ctx) => {
			const matches = JSON.parse(data.matches || '{}')
			const rows = JSON.parse(data.rows || '[]')
			const parsedMatches = MatchesSchema.safeParse(matches)
			const parsedRows = RowsSchema.safeParse(rows)
			if (data.eventId) {
				const event = await prisma.event.findUnique({
					where: {
						id: data.eventId,
						clientId: client.id,
					},
					select: {id: true},
				})
				if (!event?.id) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: 'You are not allowed to perform this action',
						path: [''],
					})
					return z.NEVER
				}
			}
			if (!parsedMatches.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invalid match between rows and fields',
					path: ['matches'],
				})
				return z.NEVER
			}
			if (!parsedRows.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Invalid rows',
					path: ['rows'],
				})
				return z.NEVER
			}

			if (parsedRows.data.length === 0) {
				throw await redirectWithToast('/contacts/import', {
					status: 'error',
					description: 'Nothing to import',
				})
			}
			const contactsSchemaKeys = Object.keys(ContactSchema.shape)
			const parsedMatchesValues = Object.values(parsedMatches.data).filter(
				value => value && contactsSchemaKeys.includes(value),
			) as string[]

			const duplicates = getDuplicates(parsedMatchesValues)
			if (duplicates.length > 0) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: `You have duplicate columns: ${toSentence(duplicates)}`,
				})
				return z.NEVER
			}
			const parsedMatchesKeys = Object.keys(parsedMatches.data)
			const parsedRowsKeys = Object.keys(parsedRows.data[0]).filter(
				key => !data.ignoredColumns.includes(key),
			)
			const diff = parsedRowsKeys.filter(
				key => !parsedMatchesKeys.includes(key),
			)
			if (diff.length > 0) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: `Please match all columns: ${toSentence(diff)} ${diff.length === 1 ? 'was' : 'were'} not selected`,
				})
				return z.NEVER
			}

			const contacts = convertRowKeys!(rows, matches, data.ignoredColumns)
			const parsedContacts = ContactsSchema.safeParse(contacts)
			if (!parsedContacts.success) {
				const errors = parsedContacts.error.errors.map(error => {
					const row =
						typeof error.path[0] === 'string'
							? parseInt(error.path[0], 10) + 1
							: error.path[0] + 1
					return `${error.path[1]} ${error.message} at row ${row}`
				})
				const message =
					errors.length > 3
						? `${errors.slice(0, 3).join(', ')} (4 of ${errors.length} errors)`
						: errors.join(', ')
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: message,
					path: ['rows'],
				})
				return z.NEVER
			}
			return {
				contacts: parsedContacts.data,
				redirectTo: data.redirectTo,
				eventId: data.eventId,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
			},
		)
	}

	const {contacts, redirectTo, eventId} = submission.value
	const imagesToUpload = new Array<z.infer<typeof ImageToUploadSchema>>()
	try {
		const selectCustomFieldValues = getSelectCustomFieldValues(contacts)
		await Promise.all(
			contacts.map(async contact => {
				const {
					channel,
					firstName,
					lastName,
					email,
					phone,
					description,
					instagramHandle,
					birthdate,
					photoUrl,
					...customFields
				} = contact
				const data = {
					preferredCommunicationChannel: channel,
					firstName,
					lastName,
					email,
					phone,
					description,
					instagramHandle,
					birthdate,
					clientId: client.id,
				}

				const dbContact = await prisma.contact.upsert({
					where: {
						clientId_email: {
							clientId: client.id,
							email,
						},
					},
					create: data,
					update: data,
					select: {id: true, preferredCommunicationChannel: true},
				})

				if (dbContact.id) {
					imagesToUpload.push({
						contactId: dbContact.id,
						photoUrl: photoUrl || undefined,
					})
				}

				if (dbContact.id && eventId) {
					await prisma.guest.upsert({
						where: {
							eventId_contactId: {
								eventId,
								contactId: dbContact.id,
							},
						},
						create: {
							eventId,
							contactId: dbContact.id,
							channel: Channel.EMAIL,
						},
						update: {
							eventId,
							contactId: dbContact.id,
							channel: Channel.EMAIL,
						},
					})
				}

				const parsedCustomFields = CustomFieldSchema.parse(customFields)
				await Promise.all(
					Object.entries(parsedCustomFields).map(
						async ([customFieldName, properties]) => {
							const name = camelCase(customFieldName)
							const label = capitalCase(customFieldName)
							const dbCustomField = await prisma.customField.findUnique({
								where: {
									clientId_name: {
										name,
										clientId: client.id,
									},
								},
								select: {
									defaultData: true,
								},
							})
							const currentPossibleValues = ((dbCustomField?.defaultData as any)
								?.possibleValues || []) as z.infer<typeof PossibleValueSchema>[]

							const mergedValues = [
								...new Set([
									...currentPossibleValues.map(pv => pv.value),
									...(selectCustomFieldValues.get(customFieldName) ?? []),
								]),
							].map(value => ({value}))
							const customField = await prisma.customField.upsert({
								where: {
									clientId_name: {
										name,
										clientId: client.id,
									},
								},
								create: {
									name,
									label,
									clientId: client.id,
									datatype: properties.datatype,
									...(properties.datatype === CustomFieldDataType.SELECT
										? {
												defaultData: {
													possibleValues: mergedValues,
												},
											}
										: {}),
								},
								update: {
									name,
									label,
									clientId: client.id,
									datatype: properties.datatype,
									...(properties.datatype === CustomFieldDataType.SELECT
										? {
												defaultData: {
													possibleValues: mergedValues,
												},
											}
										: {}),
								},
								select: {id: true, datatype: true},
							})
							if (customField) {
								const money =
									customField.datatype === CustomFieldDataType.MONEY
										? parsecurrency(properties.value?.toString())
										: undefined

								const currency =
									money && Boolean(money.symbol)
										? getCode(money.symbol)
										: money && Boolean(money.currency)
											? money.currency
											: 'USD'
								const select =
									customField.datatype === CustomFieldDataType.SELECT
								const data = money
									? {
											value: money.value,
											currency: currency,
										}
									: select
										? {
												value: properties.value,
												possibleValues: mergedValues,
											}
										: customField.datatype === CustomFieldDataType.NUMBER
											? {
													value: isNaN(Number(properties.value))
														? 0
														: Number(properties.value),
												}
											: {value: String(properties.value)}
								await prisma.contactCustomField.upsert({
									where: {
										customFieldId_contactId: {
											contactId: dbContact.id,
											customFieldId: customField.id,
										},
									},
									create: {
										contactId: dbContact.id,
										customFieldId: customField.id,
										data,
									},
									update: {data},
								})
							}
						},
					),
				)
			}),
		)
	} catch (e) {
		setAppsignalError(e)
		console.error(e)
		throw await redirectWithToast('.', {
			status: 'error',
			title: 'Failed to import contacts',
			description: 'An error occurred while importing your contacts',
		})
	}

	void batchUploadCloudflareImagesTask.trigger({
		imagesToUpload: imagesToUpload,
	})

	if (eventId) {
		return await redirectWithToast(`/events/${eventId}/guests`, {
			status: 'success',
			title: 'Your guests were successfully imported',
			description: 'You can now invite them to your event',
		})
	}

	const safeRedirectTo = safeRedirect(redirectTo, '/contacts')
	return await redirectWithToast(safeRedirectTo, {
		status: 'success',
		title: 'Your contacts are being imported',
		description: "We're importing your contacts. This may take a few minutes.",
	})
}

export default function ContactImport() {
	const [files, setFiles] = useState<Array<File>>([])
	const fetcher = useFetcher<typeof parseAction>()
	const ref = useRef<HTMLFormElement>(null)
	const [ignoredColumns, setIgnoredColumns] = useState<string[]>([])
	const [form, fields] = useForm({
		id: 'upload-csv-file',
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		constraint: getZodConstraint(UploadFileSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: UploadFileSchema})
		},

		defaultValue: {
			intent: UPLOAD_FILE_INTENT,
		},
	})
	const columns = useMemo(() => {
		if (fetcher.data?.status === 'error') {
			return []
		}

		if (fetcher.data?.result.info.columns instanceof Array) {
			return fetcher.data.result.info.columns
				.map(column => ('name' in column ? column.name : undefined))
				.filter(Boolean) as string[]
		}
		return []
	}, [fetcher.data?.result, fetcher.data?.status])
	const columnFields = useMemo(
		() => Object.keys(ContactSchema.shape).filter(field => field !== 'tags'),
		[],
	)
	const matches = useMemo(() => {
		if (fetcher.data?.status === 'success') {
			return matchFields(columns, columnFields)
		}
		return {}
	}, [columnFields, columns, fetcher.data?.status])

	const showRows = fetcher.data?.status === 'success' && files.length > 0
	const rows =
		fetcher.data?.status === 'success' ? fetcher.data?.result.records : []

	const fileInputRef = useRef<HTMLInputElement>(null)

	function handleDrop(acceptedFiles: Array<File>) {
		setFiles(acceptedFiles)

		const contactFile = acceptedFiles[0]
		if (contactFile && ref.current && fileInputRef.current) {
			const dataTransfer = new DataTransfer()
			dataTransfer.items.add(contactFile)
			fileInputRef.current.files = dataTransfer.files
			form.validate({name: 'file'})
			if (fields.file.errors?.length) return

			fetcher.submit(ref.current, {
				method: 'POST',
				encType: 'multipart/form-data',
				action: '/api/contacts/parse',
			})
		}
	}
	const resetState = useCallback(() => {
		setFiles([])
		setIgnoredColumns([])
		form?.reset()
		fetcher.data = undefined
	}, [fetcher, form])

	const {
		getRootProps,
		getInputProps,
		isDragActive,
		isFocused,
		isDragAccept,
		isDragReject,
	} = useDropzone({
		accept: {
			'text/csv': ['.csv'],
			'application/vnd.ms-excel': ['.xls'],
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
				'.xlsx',
			],
		},
		maxFiles: 1,
		multiple: false,
		onDrop: (acceptedFiles: Array<File>) => {
			resetState()
			handleDrop(acceptedFiles)
		},
	})

	const clearFileUpload = useCallback(
		(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			e.stopPropagation()
			resetState()
		},
		[resetState],
	)

	return (
		<div className="mt-3 sm:mt-0 text-left w-full gap-10">
			<div className="flex w-full items-center justify-center">
				<h3 className="text-center font-semibold leading-6 text-gray-900 flex items-center gap-3 mb-5 shrink-0">
					Import Your Contacts
				</h3>
			</div>
			<div className="flex flex-col gap-1">
				<fetcher.Form
					method="POST"
					encType="multipart/form-data"
					ref={ref}
					action="/api/contacts/parse"
					{...getFormProps(form)}
				>
					<AuthenticityTokenInput />
					<HoneypotInputs />
					<input
						{...getConformInputProps(fields.intent, {type: 'hidden'})}
						key={getConformInputProps(fields.intent, {type: 'hidden'}).key}
					/>
					<div
						{...getRootProps()}
						className={cn(
							'border-2 border-dashed border-secondary rounded-lg p-5 outline-none cursor-pointer w-3/4 mx-auto flex flex-col relative items-center justify-center h-52 has-[input[aria-invalid="true"]]:!border-destructive group',
							{
								'!border-primary': isFocused || isDragAccept,
								'!border-destructive': isDragReject,
							},
						)}
					>
						<input
							{...getInputProps()}
							{...getConformInputProps(fields.file, {type: 'file'})}
							key={getConformInputProps(fields.file, {type: 'file'}).key}
							ref={fileInputRef}
						/>
						{isNotEmpty(files) ? (
							<>
								<Button
									variant="link"
									type="reset"
									className='absolute top-3 right-3 hover:text-primary-700 hover:no-underline items-center group-has-[input[aria-invalid="true"]]:!text-destructive'
									onClick={clearFileUpload}
								>
									Clear <Cancel01Icon className="size-4" />
								</Button>
								{files.map(file => (
									<div
										className="flex flex-col justify-center items-center gap-3 text-secondary-900"
										key={file.name}
									>
										<File01Icon className='size-16 group-has-[input[aria-invalid="true"]]:!text-destructive' />
										<p className='group-has-[input[aria-invalid="true"]]:!text-destructive'>
											{file.name}
										</p>
									</div>
								))}
							</>
						) : (
							<>
								<CloudUploadIcon className="size-20" />
								<p className="text-3xl text-center">
									{isDragActive
										? 'Drop File Here'
										: 'Drag & Drop or Select File'}
								</p>
								<p className="text-center">
									Drop file here or click to browse thorough your machine
								</p>
							</>
						)}
					</div>
					<div className="w-3/4 mx-auto">
						<ErrorList errors={fields.file.errors} />
					</div>
					<div className="w-3/4 mx-auto">
						<ErrorList errors={form.errors} id={form.errorId} />
					</div>
					{isEmpty(files) ? (
						<div className="flex items-center justify-center gap-10 flex-col mt-3">
							<p className="text-primary text-center">
								All .CSV, .XLSX, .XLS file types are supported
							</p>
							<Link
								to="/csv/download.csv"
								reloadDocument
								className={cn(
									buttonVariants({variant: 'primary'}),
									'flex gap-3 items-center',
								)}
							>
								<span>Download our template</span> <CloudDownloadIcon />
							</Link>
						</div>
					) : null}
				</fetcher.Form>
			</div>

			{isNotEmpty(files) &&
			(fetcher.state === 'loading' || fetcher.state === 'submitting') ? (
				<div className="flex items-center justify-center w-full mt-8">
					<Spinner active className="!size-16 !text-primary" />
				</div>
			) : showRows ? (
				<>
					<div>
						<div className="italic mt-8 mb-4 rounded-lg">
							<p>
								You can now match your columns by clicking on each dropdown.
								Leave blank if it's an additional column you'd like to add
							</p>
						</div>
						<ContactImportForm
							records={rows}
							matches={matches}
							columns={columns}
							ignoredColumns={ignoredColumns}
							setIgnoredColumns={setIgnoredColumns}
						/>
					</div>
				</>
			) : null}
		</div>
	)
}
