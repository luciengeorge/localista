import {type FieldMetadata} from '@conform-to/react'
import {useSortable} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {
	Cancel01Icon,
	MoreVerticalCircle01Icon,
	MoveIcon,
	PencilEdit01Icon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {FieldType, type Rsvp} from '@prisma/client'
import {
	useState,
	type HTMLAttributes,
	type InputHTMLAttributes,
	type LabelHTMLAttributes,
} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type z} from 'zod'
import {ContactCustomFieldFieldset} from '~/components/contact_custom_field_fieldset'
import {Field} from '~/components/forms'
import RsvpField from '~/components/rsvp_field'
import {Badge} from '~/components/ui/badge'
import {Button} from '~/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import {Label} from '~/components/ui/label'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {type action as deleteFieldAction} from '~/routes/api+/registration_forms+/$id.steps+/$stepId.fields.$fieldId'
import {shiftHexColor} from '~/utils/colors'
import {getCoreFieldDecoratorProps} from '~/utils/contacts/contacts'
import {getCustomFieldTypeDecoratorProps} from '~/utils/custom_field/custom_field'
import {type CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {cn} from '~/utils/misc'
import {type loader} from '../route'
type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type FormFieldType = NonNullable<
	LoaderReturnType['form']
>['steps'][number]['fields'][number]

type BaseProps = HTMLAttributes<HTMLDivElement> & {
	field: FormFieldType
	inputProps?: InputHTMLAttributes<HTMLInputElement>
	labelProps?: LabelHTMLAttributes<HTMLLabelElement>
	customFieldMetaData?: FieldMetadata<
		z.infer<typeof CustomFieldFormFieldSchema>
	>
	color?: string
	formBgColor?: string
	inputStyle?: React.CSSProperties
	buttonStyle?: React.CSSProperties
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
	customFieldMetaData,
	inputProps,
	labelProps,
	errors,
	mode,
	setEditField,
	color,
	inputStyle,
	buttonStyle,
	formBgColor,
	...props
}: RegistrationFormFieldProps) {
	const fieldType = field.type
	const isRSVP = fieldType === FieldType.RSVP
	const [rsvpValue, setRsvpValue] = useState<Rsvp | undefined>(undefined)
	const csrf = useAuthenticityToken()
	const deleteFieldFetcher = useAsyncFetcher<typeof deleteFieldAction>()

	const {attributes, listeners, setNodeRef, transform, transition, isDragging} =
		useSortable({id: props.id as string})

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	}

	const typeBadgeDecoratorProps = field.customFieldType
		? getCustomFieldTypeDecoratorProps(field.customFieldType)
		: getCoreFieldDecoratorProps(field.name)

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
			suppressHydrationWarning
		>
			{mode !== 'edit' ? (
				<>
					{isRSVP ? (
						<RsvpField
							inputProps={inputProps}
							value={rsvpValue}
							label={!field.labelHidden ? field.label : ''}
							labelProps={labelProps}
							onValueChange={setRsvpValue}
							required={field.required}
							buttonStyle={buttonStyle}
							errors={errors}
						/>
					) : customFieldMetaData ? (
						<div className="flex flex-col w-full">
							<Label
								{...labelProps}
								hidden={field.labelHidden}
								required={field.required}
							>
								{field.label}
							</Label>
							<ContactCustomFieldFieldset
								fieldMetaData={customFieldMetaData}
								style={inputStyle}
								errors={errors}
								placeholder={field.placeholder ?? undefined}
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
				</>
			) : (
				<>
					<div
						className={cn(
							'flex items-center justify-between h-9 w-full rounded-md px-3 py-1 text-sm shadow-sm border cursor-default bg-accent',
							isDragging ? 'border-transparent' : 'border-border',
						)}
						style={{
							backgroundColor:
								isDragging && formBgColor
									? shiftHexColor(formBgColor, 50)
									: undefined,
						}}
					>
						{!isDragging ? (
							<>
								<div className="flex items-center gap-x-2">
									<Tooltip>
										<TooltipTrigger>
											<UserMultipleIcon className="size-4 text-primary-400" />
										</TooltipTrigger>
										<TooltipContent>
											Saved to <strong>{field.name}</strong> field in your CRM
											(Contacts)
										</TooltipContent>
									</Tooltip>
									<p className="relative">
										{field.label.length > 40
											? field.label.slice(0, 40)
											: field.label}
										{field.label.length > 40 ? (
											<Tooltip>
												<TooltipTrigger>
													<span className="text-primary"> ...</span>
												</TooltipTrigger>
												<TooltipContent>"{field.label}"</TooltipContent>
											</Tooltip>
										) : null}
										{field.required ? (
											<abbr
												title="required"
												className="absolute top-0 right-0 translate-x-2 -translate-y-2 no-underline ml-1 text-primary text-lg"
											>
												*
											</abbr>
										) : null}
									</p>
								</div>
								<Tooltip>
									<TooltipTrigger>
										<div className="flex justify-end min-w-[60px]">
											<Badge
												size="sm"
												className={cn(
													'ml-2 py-0',
													typeBadgeDecoratorProps.className,
												)}
											>
												{typeBadgeDecoratorProps.label}
											</Badge>
										</div>
									</TooltipTrigger>
									<TooltipContent>Field type</TooltipContent>
								</Tooltip>
							</>
						) : null}
					</div>
					<div
						className={cn('flex items-center gap-x-2', {
							'opacity-0': isDragging,
						})}
					>
						<DropdownMenu>
							<Tooltip>
								<TooltipTrigger asChild>
									<DropdownMenuTrigger asChild>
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
											suppressHydrationWarning
										>
											<span className="sr-only">View options</span>
											<MoreVerticalCircle01Icon className="size-4" />
										</Button>
									</DropdownMenuTrigger>
								</TooltipTrigger>
								<TooltipContent>View options</TooltipContent>
							</Tooltip>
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
						<Tooltip>
							<TooltipTrigger asChild>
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
				</>
			)}
		</div>
	)
}
