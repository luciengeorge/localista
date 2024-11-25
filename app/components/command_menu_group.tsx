import {Link, useNavigate} from '@remix-run/react'
import {useCallback} from 'react'
import {type CommandMenuGroupType} from './command_menu'
import {CommandGroup, CommandItem} from './ui/command'
import {useSidebar} from './ui/sidebar'

export function CommandMenuGroup({
	group,
	open,
	setOpen,
}: {
	group: CommandMenuGroupType
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const navigate = useNavigate()
	const {isMobile, setOpenMobile} = useSidebar()

	const handleOnClick = useCallback(
		(to: string) => {
			if (isMobile) {
				setOpenMobile(false)
			}
			setOpen(false)
			navigate(to)
		},
		[isMobile, navigate, setOpen, setOpenMobile],
	)

	return (
		<CommandGroup key={group.name} heading={group.name}>
			{group.items.map(item => (
				<CommandItem
					key={item.name}
					onClick={() => handleOnClick(item.to)}
					onSelect={() => handleOnClick(item.to)}
					className="w-full cursor-pointer !p-0"
				>
					<Link
						to={item.to}
						className="w-full h-full px-2 py-3 !text-inherit flex items-center gap-4 hover:bg-secondary-100 rounded-lg"
						prefetch="intent"
					>
						<item.Icon className="size-4" />
						<span>{item.name}</span>
					</Link>
				</CommandItem>
			))}
		</CommandGroup>
	)
}
