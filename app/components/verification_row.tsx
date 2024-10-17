import {type Verification} from '@prisma/client'
import {useState} from 'react'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {Button} from './ui/button'
import {TableCell, TableRow} from './ui/table'

export function VerificationRow({
	verification,
}: {
	verification: Pick<Verification, 'id' | 'target'>
}) {
	const [open, setOpen] = useState(false)

	return (
		<TableRow>
			<TableCell className="td" data-label="Email">
				{verification.target}
			</TableCell>
			<TableCell className="td !text-end" data-label="Actions">
				<>
					<Button variant="link" onClick={() => setOpen(true)} type="button">
						delete
						<span className="sr-only">{verification.target}</span>
					</Button>
					<ConfirmDeleteDialog
						resource="verification"
						id={verification.id}
						path={`/api/verifications/${verification.id}`}
						open={open}
						setOpen={setOpen}
					/>
				</>
			</TableCell>
		</TableRow>
	)
}
