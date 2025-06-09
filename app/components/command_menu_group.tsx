import {useCallback} from 'react'
import {Link, useNavigate} from 'react-router'
import {type CommandMenuGroupType} from './command_menu'
import {CommandGroup, CommandItem} from './ui/command'
import {useSidebar} from './ui/sidebar'

export function CommandMenuGroup({
	group,
	setOpen,
}: {
	group: CommandMenuGroupType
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
					key={item.to}
					onClick={() => handleOnClick(item.to)}
					onSelect={() => handleOnClick(item.to)}
					className="w-full cursor-pointer !p-0"
				>
					<Link
						to={item.to}
						className="!c-text-inherit flex h-full w-full items-center gap-4 rounded-lg px-2 py-3 hover:bg-secondary-100"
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
