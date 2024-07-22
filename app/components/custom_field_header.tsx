import {XMarkIcon} from '@heroicons/react/24/solid'
import {type CustomField} from '@prisma/client'
import {useState} from 'react'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {Button} from './ui/button'
import {TableHead} from './ui/table'

export function CustomFieldHeader({
	customField,
}: {
	customField: Pick<CustomField, 'id' | 'label'>
}) {
	const [open, setOpen] = useState(false)

	return (
		<TableHead key={customField.id} scope="col" className="th">
			<div className="flex items-center group">
				<span>{customField.label}</span>
				<Button
					type="submit"
					variant="link"
					onClick={() => setOpen(true)}
					className="opacity-0 group-hover:opacity-100"
				>
					<XMarkIcon className="size-5" />
				</Button>
				<ConfirmDeleteDialog
					open={open}
					setOpen={setOpen}
					resource="customField"
					id={customField.id}
				/>
			</div>
		</TableHead>
	)
}
