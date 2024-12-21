import {useSortable} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {
	LockedIcon,
	MinusSignIcon,
	MoreVerticalCircle01Icon,
	MoveIcon,
	PencilEdit01Icon,
} from '@hugeicons/react'
import {FieldType, type Rsvp} from '@prisma/client'
import {
	useState,
	type HTMLAttributes,
	type InputHTMLAttributes,
	type LabelHTMLAttributes,
} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {Field} from '~/components/forms'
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
	...props
}: RegistrationFormFieldProps) {
	const fieldType = field.type
	const isRSVP = fieldType === FieldType.RSVP
	const [rsvpValue, setRsvpValue] = useState<Rsvp | undefined>(undefined)
	const csrf = useAuthenticityToken()
	const deleteFieldFetcher = useAsyncFetcher<typeof deleteFieldAction>()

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
			) : (
				<Field
					className="flex-grow"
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
											'p-0 hover:bg-accent group focus:outline-none text-xs',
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
											className="w-full flex items-center justify-center gap-x-2"
											onClick={() => setEditField(field.id)}
										>
											<span>Edit Field</span>
											<PencilEdit01Icon className="size-4" />
										</Button>
									</DropdownMenuItem>
									<DropdownMenuItem asChild>
										<Tooltip>
											<TooltipTrigger asChild>
												<Button
													type="button"
													variant="link-destructive"
													disabled={field.base}
													onClick={deleteField}
													className="w-full p-0 hover:bg-secondary-100 flex items-center justify-center text-destructive group focus:outline-none text-xs"
												>
													<span>Remove Field</span>
													{field.base ? (
														<LockedIcon className="size-4" />
													) : (
														<MinusSignIcon className="size-4" />
													)}
												</Button>
											</TooltipTrigger>
											<TooltipContent className={cn({hidden: !field.base})}>
												{field.base
													? "Can't remove this field"
													: 'Remove field'}
											</TooltipContent>
										</Tooltip>
									</DropdownMenuItem>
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
								className={cn('hover:bg-secondary-100 hover:cursor-grab', {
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
