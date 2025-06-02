import PenIcon from "@/components/icons/pen-icon";
import XMarkIcon from '@/components/icons/x-mark-icon'
import {createPageLink} from '@/utils/web-http/web'
import {
	ArrowDown01Icon,
	ArrowUp01Icon,
	UnfoldMoreIcon,
	ViewOffIcon,
} from '@hugeicons/react'
import {type CustomField} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {Link, useSearchParams} from 'react-router'
import {ConfirmDeleteDialog} from '../confirm_delete_dialog'
import {RenameCustomFieldDialog} from '../rename-custom-field-dialog'
import {Button} from '../ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {VisibilityForm} from '../visibility-form'

export function ContactHeader({
	column,
	customField,
	sortingEnabled = true,
	hidingEnabled = true,
}: {
	column: string
	customField?: Pick<CustomField, 'id' | 'name'>
	sortingEnabled?: boolean
	hidingEnabled?: boolean
}) {
	const [searchParams] = useSearchParams()
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const [openDelete, setOpenDelete] = useState(false)
	const [openRename, setOpenRename] = useState(false)

	const sorting =
		column === 'channel' ? 'preferredCommunicationChannel' : column

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger className="flex items-center gap-3 !outline-0 !ring-0">
					{column === 'preferredCommunicationChannel'
						? 'Channel'
						: capitalCase(column)}
					{sortBy === sorting && direction === 'asc' ? (
						<ArrowUp01Icon className="size-4" />
					) : sortBy === sorting && direction === 'desc' ? (
						<ArrowDown01Icon className="size-4" />
					) : (
						<UnfoldMoreIcon className="size-4" />
					)}
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					{sortingEnabled ? (
						<>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: sorting, direction: 'asc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowUp01Icon className="size-4" /> Asc
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: sorting, direction: 'desc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowDown01Icon className="size-4" /> Desc
								</Link>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
						</>
					) : null}
					{hidingEnabled ? (
						<DropdownMenuItem className="gap-3 font-heading" asChild>
							<VisibilityForm column={column}>
								<ViewOffIcon className="size-4" /> Hide
							</VisibilityForm>
						</DropdownMenuItem>
					) : null}
					{customField?.id ? (
						<>
							<DropdownMenuItem className="gap-3" asChild>
								<Button
									type="submit"
									variant="ghost"
									onClick={() => setOpenRename(true)}
									className="!outline-0 !ring-0 w-full justify-start !border-0"
								>
									<PenIcon className="size-4" />
									<span>Rename</span>
								</Button>
							</DropdownMenuItem>
							<DropdownMenuItem className="gap-3" asChild>
								<Button
									type="submit"
									variant="ghost"
									onClick={() => setOpenDelete(true)}
									className="!outline-0 text-destructive hover:!text-destructive/90 !ring-0 w-full justify-start !border-0"
								>
									<XMarkIcon className="size-4" />
									<span>Delete</span>
								</Button>
							</DropdownMenuItem>
						</>
					) : null}
				</DropdownMenuContent>
			</DropdownMenu>
			{customField?.id ? (
				<>
					<RenameCustomFieldDialog
						open={openRename}
						setOpen={setOpenRename}
						customField={customField}
					/>
					<ConfirmDeleteDialog
						open={openDelete}
						setOpen={setOpenDelete}
						resource="customField"
						id={customField.id}
					/>
				</>
			) : null}
		</>
	)
}
