import {useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {useSortable} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {
	Cancel01Icon,
	MoreVerticalCircle01Icon,
	MoveIcon,
	PencilEdit01Icon,
} from '@hugeicons/react'
import {
	CustomFieldDataType,
	FieldType,
	type CustomField,
	type Rsvp,
} from '@prisma/client'
import {
	useState,
	type HTMLAttributes,
	type InputHTMLAttributes,
	type LabelHTMLAttributes,
} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {z} from 'zod'
import {ContactCustomFieldFieldset} from '~/components/contact_custom_field_fieldset'
import {Field} from '~/components/forms'
import {Label} from '~/components/label'
import RsvpField from '~/components/rsvp_field'
import {Button} from '~/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {type action as deleteFieldAction} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.fields.$fieldId'
import {CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {cn} from '~/utils/misc'
import {type loader} from '../route'
type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]

type BaseProps = HTMLAttributes<HTMLDivElement> & {
	field: FormFieldType
	title?: string
	description?: string
	labelProps?: LabelHTMLAttributes<HTMLLabelElement>
	inputProps?: InputHTMLAttributes<HTMLInputElement>
	color?: string
	customFields?: CustomField[]
	style?: React.CSSProperties
}

type DefaultModeProps = BaseProps & {
	mode: 'default'
	errors?: string[]
	setEditField?: never
	formId?: never
	stepId?: never
}

type EditModeProps = BaseProps & {
	mode: 'edit'
	errors?: never
	setEditField: (fieldId: string) => void
	formId: string
	stepId: string
}

type RegistrationFormFieldProps = DefaultModeProps | EditModeProps

export default function RegistrationFormField({
	formId,
	stepId,
	field,
	errors,
	mode,
	setEditField,
	inputProps,
	labelProps,
	color,
	customFields,
	style: inputStyle,
	...props
}: RegistrationFormFieldProps) {
	const fieldType = field.type
	const isRSVP = fieldType === FieldType.RSVP
	const [rsvpValue, setRsvpValue] = useState<Rsvp | undefined>(undefined)
	const csrf = useAuthenticityToken()
	const deleteFieldFetcher = useAsyncFetcher<typeof deleteFieldAction>()

	const matchedCustomField = customFields?.find(
		cf => cf.id === field.customFieldId,
	)
	const matchedCustomFieldInfo = matchedCustomField
		? {
				id: matchedCustomField.id,
				name: matchedCustomField.name,
				customFieldId: matchedCustomField.id,

				contactCustomFieldId: undefined,
				customFieldData:
					matchedCustomField.datatype === CustomFieldDataType.MONEY
						? {
								datatype: matchedCustomField.datatype,
								currency:
									typeof matchedCustomField.defaultData === 'object' &&
									matchedCustomField.defaultData &&
									'currency' in matchedCustomField.defaultData
										? (matchedCustomField.defaultData.currency as
												| string
												| undefined)
										: undefined,
								value: undefined as number | undefined,
							}
						: matchedCustomField.datatype === CustomFieldDataType.SELECT
							? {
									datatype: matchedCustomField.datatype,
									possibleValues:
										typeof matchedCustomField.defaultData === 'object' &&
										matchedCustomField.defaultData &&
										'possibleValues' in matchedCustomField.defaultData
											? (matchedCustomField.defaultData.possibleValues as {
													value: string
												}[])
											: [],
									value: undefined as string | undefined,
								}
							: matchedCustomField.datatype === CustomFieldDataType.NUMBER
								? {
										datatype: matchedCustomField.datatype,
										value: undefined as number | undefined,
									}
								: matchedCustomField.datatype === CustomFieldDataType.BOOLEAN
									? {
											datatype: matchedCustomField.datatype,
											value: undefined as boolean | undefined,
										}
									: [
												CustomFieldDataType.DATETIME,
												CustomFieldDataType.EMAIL,
												CustomFieldDataType.URL,
												CustomFieldDataType.TEXT,
												CustomFieldDataType.PHONE,
										  ].includes(matchedCustomField.datatype)
										? {
												datatype: matchedCustomField.datatype,
												value: undefined as string | undefined,
											}
										: {
												datatype: matchedCustomField.datatype,
												value: undefined,
											},
			}
		: undefined

	const FormSchema = z.object({
		customFields: z.array(CustomFieldFormFieldSchema),
	})
	const [, fields] = useForm({
		constraint: getZodConstraint(FormSchema),
		defaultValue: {
			customFields: matchedCustomFieldInfo ? [matchedCustomFieldInfo] : [],
		},
	})

	const customFieldList = fields.customFields.getFieldList()
	const customField = customFieldList[0]

	const {attributes, listeners, setNodeRef, transform, transition} =
		useSortable({id: props.id as string})

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	}

	async function deleteField() {
		if (deleteFieldFetcher.state === 'idle' && !field.base) {
			await deleteFieldFetcher.submit(
				{csrf},
				{
					action: `/api/registration_forms/${formId}/steps/${stepId}/fields/${field.id}`,
					method: 'POST',
				},
			)
		}
	}

	return (
		<div
			key={`field-${field.id}`}
			className="w-full flex items-center gap-x-3"
			ref={mode === 'default' ? undefined : setNodeRef}
			style={mode === 'default' ? {} : style}
			{...(mode === 'default' ? {} : attributes)}
		>
			{isRSVP ? (
				<RsvpField
					{...inputProps}
					value={rsvpValue}
					label={!field.labelHidden ? field.label : ''}
					labelProps={labelProps}
					onValueChange={setRsvpValue}
					required={field.required}
					errors={errors}
					noHidden
				/>
			) : customField ? (
				<div className="flex flex-col w-full">
					<Label
						{...labelProps}
						hidden={field.labelHidden}
						required={field.required}
					>
						{field.label}
					</Label>
					<ContactCustomFieldFieldset
						fieldMetaData={customField}
						style={inputStyle}
						hideLabel
					/>
				</div>
			) : (
				<Field
					className="grow"
					labelProps={{
						hidden: field.labelHidden,
						children: field.label,
						...labelProps,
					}}
					inputProps={{
						name: field.name,
						placeholder: field.placeholder ?? undefined,
						required: field.required,
						...inputProps,
						style: inputStyle,
					}}
					errors={errors}
				/>
			)}
			{mode === 'edit' ? (
				<div className="flex items-center gap-x-2">
					<Tooltip>
						<TooltipTrigger>
							<DropdownMenu>
								<DropdownMenuTrigger>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className={cn(
											'p-0 hover:bg-accent group focus:outline-hidden text-xs',
											{
												'hover:bg-transparent hover:opacity-75': color,
											},
										)}
										style={{color: color ?? ''}}
									>
										<span className="sr-only">View options</span>
										<MoreVerticalCircle01Icon className="size-4" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuItem asChild>
										<Button
											variant={'link'}
											className="w-full flex items-center justify-start gap-x-3 h-auto"
											onClick={() => setEditField(field.id)}
										>
											<PencilEdit01Icon className="size-4" />
											<span>Edit question</span>
										</Button>
									</DropdownMenuItem>
									{field.base ? null : (
										<DropdownMenuItem
											className="gap-3 text-destructive"
											onClick={deleteField}
										>
											<Cancel01Icon className="size-4" />
											<span>Remove question</span>
										</DropdownMenuItem>
									)}
								</DropdownMenuContent>
							</DropdownMenu>
						</TooltipTrigger>
						<TooltipContent>View options</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger>
							<Button
								type="button"
								variant="ghost"
								className={cn('hover:cursor-grab', {
									'hover:bg-transparent hover:opacity-75': color,
								})}
								style={{color: color ?? ''}}
								size="icon"
								{...listeners}
							>
								<span className="sr-only">Reposition question</span>
								<MoveIcon className="size-4" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>Reposition question</TooltipContent>
					</Tooltip>
				</div>
			) : null}
		</div>
	)
}
