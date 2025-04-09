import {
	getInputProps as getConformInputProps,
	getFormProps,
	useForm,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	Channel,
	ReviewStatus,
	Rsvp,
	type CustomField,
	type CustomFieldDataType,
} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {data, Link, useFetcher} from '@remix-run/react'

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
} from '~/components/contacts/contact_import_form'
import {ErrorList} from '~/components/forms'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	UPLOAD_FILE_INTENT,
	UploadFileSchema,
	type action as parseAction,
} from '~/routes/api+/contacts+/parse'
import {
	batchUploadCloudflareImagesTask,
	type ImageToUploadSchema,
} from '~/tasks/batch_upload_cloudflare_images_task'
import {
	upsertContactTagsTask,
	type UpsertContactTagsTaskProps,
} from '~/tasks/upsert_contact_tags_task'
import {upsertCustomFieldsTask} from '~/tasks/upsert_custom_fields_task'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {EmailSchema, NameSchema} from '~/utils/auth/auth-schemas'
import {requireUser} from '~/utils/auth/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {getSelectCustomFieldValues} from '~/utils/custom-field/custom_field'
import {type UpsertCustomFieldArgs} from '~/utils/custom-field/custom_field.server'
import {CustomFieldDataSchema} from '~/utils/custom-field/schema'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {getDuplicates, toSentence} from '~/utils/misc/array'
import {cn, isEmpty, isNotEmpty} from '~/utils/misc/misc'

export const MatchesSchema = z.record(z.string(), z.string().optional())
export const RowSchema = z.record(z.string(), z.any().optional())
export const RowsSchema = z.array(RowSchema)
export const ContactSchema = z
	.object({
		channel: z.nativeEnum(Channel).optional(),
		firstName: NameSchema,
		lastName: NameSchema,
		email: EmailSchema.optional().nullable(),
		owner: z.string().optional().nullable(),
		company: z.string().optional().nullable(),
		companyPosition: z.string().optional().nullable(),
		linkedinProfileUrl: z.string().optional().nullable(),
		phone: z.string().optional().nullable(),
		birthdate: z.string().optional().nullable(),
		photoUrl: z.string().url().optional().nullable(),
		instagramHandle: z.string().optional().nullable(),
		description: z.string().optional().nullable(),
		tags: z.string().optional().nullable(),
	})
	.passthrough()

export const ContactsSchema = z.array(ContactSchema)
const convertRowKeys = serverOnly$(
	(
		rows: z.infer<typeof RowsSchema>,
		matches: z.infer<typeof MatchesSchema>,
		ignoredColumns: string[],
		customFields: Pick<CustomField, 'id' | 'name' | 'datatype'>[],
	) => {
		const customFieldNames = new Set(customFields.map(cf => cf.name))
		const customFieldDatatypes = new Map(
			customFields.map(cf => [cf.name, cf.datatype]),
		)
		return rows.map(row => {
			const newRow: {[key: string]: any} = {}
			for (const [header, value] of Object.entries(row)) {
				if (ignoredColumns.includes(header)) {
					continue
				}
				const field = matches[header]
				if (field && field in ContactSchema.shape) {
					newRow[field] = value
				} else if (!!field && customFieldNames.has(field)) {
					newRow[field] = {
						datatype: customFieldDatatypes.get(field),
						value,
					}
				} else if (field && value) {
					newRow[header] = {datatype: field, value}
				}
			}
			return newRow
		})
	},
)

export function matchFields(fields: string[]): {
	[key: string]: string | undefined
} {
	const columns = Object.keys(ContactSchema.shape).filter(
		field => field !== 'tags',
	)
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
			content: `https://app.localista.ai/import`,
		},
	]
}

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)

	return {}
}

export async function action({request}: ActionFunctionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const searchParams = new URL(request.url).searchParams
	const submission = await parseWithZod(formData, {
		schema: ImportContactSchema.transform(async (data, ctx) => {
			const matches = JSON.parse(data.matches || '{}')
			const rows = JSON.parse(data.rows || '[]')
			const parsedMatches = MatchesSchema.safeParse(matches)
			const parsedRows = RowsSchema.safeParse(rows)

			const event = data.eventId
				? await prisma.event.findUnique({
						where: {
							id: data.eventId,
							clientId: client.id,
						},
						select: {id: true},
					})
				: null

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
				throw await redirectWithToast('/import', {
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

			const clientCustomFields = await prisma.customField.findMany({
				where: {
					clientId: client.id,
				},
				select: {
					id: true,
					name: true,
					datatype: true,
				},
			})

			const contacts = convertRowKeys!(
				rows,
				matches,
				data.ignoredColumns,
				clientCustomFields,
			)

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
				eventId: !event ? undefined : data.eventId,
				rsvpAuto: data.rsvpAuto,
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

	const {contacts, redirectTo, rsvpAuto, eventId} = submission.value
	const imagesToUpload = new Array<z.infer<typeof ImageToUploadSchema>>()
	const upsertCustomFieldsArgs = new Array<UpsertCustomFieldArgs>()
	const tagsToUpsert = new Array<UpsertContactTagsTaskProps>()
	try {
		const selectCustomFieldValues = getSelectCustomFieldValues(contacts)
		const BATCH_SIZE = 50

		for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
			const batch = contacts.slice(i, i + BATCH_SIZE)

			for (const contact of batch) {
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
					tags,
					company: companyName,
					companyPosition,
					linkedinProfileUrl,
					owner,
					...customFields
				} = contact
				await prisma.$transaction(async tx => {
					const mappedCustomFields = Object.entries(
						customFields as Record<
							string,
							{datatype: CustomFieldDataType; value: any}
						>,
					).map(([name, properties]) => ({name, ...properties}))

					const data = {
						preferredCommunicationChannel: channel,
						firstName,
						lastName,
						email,
						phone,
						description,
						instagramHandle,
						birthdate,
						companyPosition,
						linkedinProfileUrl,
					}
					const company = companyName
						? await tx.company.upsert({
								where: {name: companyName.toLowerCase().trim()},
								create: {name: companyName.toLowerCase().trim()},
								update: {},
								select: {id: true},
							})
						: null

					const dbContact = email
						? await tx.contact.upsert({
								where: {
									clientId_email: {
										clientId: client.id,
										email,
									},
								},
								create: {
									...data,
									client: {connect: {id: client.id}},
									...(company
										? {
												company: {
													connect: {id: company.id},
												},
											}
										: {}),
									owner: {connect: {id: user.id}},
								},
								update: {
									...data,
									...(company
										? {
												company: {
													connect: {id: company.id},
												},
											}
										: {}),
								},
								select: {id: true, preferredCommunicationChannel: true},
							})
						: await tx.contact.create({
								data: {
									...data,
									client: {connect: {id: client.id}},
									...(company
										? {
												company: {
													connect: {id: company.id},
												},
											}
										: {}),
									owner: {connect: {id: user.id}},
								},
								select: {id: true, preferredCommunicationChannel: true},
							})

					imagesToUpload.push({
						contactId: dbContact.id,
						photoUrl: photoUrl || undefined,
					})
					if (tags) {
						tagsToUpsert.push({
							clientId: client.id,
							contactId: dbContact.id,
							tags: tags.split(',').map(tag => tag.trim().toLowerCase()),
						})
					}

					if (eventId) {
						await tx.guest.upsert({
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
								...(rsvpAuto ? {rsvp: Rsvp.YES} : {}),
								reviewStatus: ReviewStatus.APPROVED,
								reviewedAt: new Date(),
								reviewedById: user.id,
							},
							update: {},
						})
					}

					const parsedCustomFields = mappedCustomFields.map(cf =>
						CustomFieldDataSchema.parse(cf),
					)
					upsertCustomFieldsArgs.push({
						customFields: parsedCustomFields || [],
						clientId: client.id,
						selectCustomFieldValues,
						dbContactId: dbContact.id,
					})
				})
			}
		}
	} catch (e) {
		setAppsignalError(e)
		throw await redirectWithToast(`./?${searchParams.toString()}`, {
			status: 'error',
			title: 'Failed to import contacts',
			description: 'An error occurred while importing your contacts',
		})
	}

	void batchUploadCloudflareImagesTask.trigger({
		imagesToUpload: imagesToUpload,
	})
	void upsertCustomFieldsTask.trigger(upsertCustomFieldsArgs)
	void upsertContactTagsTask.trigger(tagsToUpsert)

	if (eventId) {
		return await redirectWithToast(`/events/${eventId}/guests`, {
			status: 'success',
			title: 'Your guests were successfully imported',
			description:
				"We're still ironing out the last details but you can already invite them to your event",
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

		return fetcher.data?.result.columns ?? []
	}, [fetcher.data?.result, fetcher.data?.status])
	const matches = useMemo(() => {
		if (fetcher.data?.status === 'success') {
			return fetcher.data.result.matches
		}
		return {}
	}, [fetcher.data?.result, fetcher.data?.status])
	const customFields = useMemo(() => {
		if (fetcher.data?.status === 'success') {
			return fetcher.data.result.customFields
		}
		return []
	}, [fetcher.data?.result, fetcher.data?.status])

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
							customFields={customFields}
						/>
					</div>
				</>
			) : null}
		</div>
	)
}
