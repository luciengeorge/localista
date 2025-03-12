import {
	type PropsWithChildren,
	createContext,
	useContext,
	useEffect,
	useState,
} from 'react'

const TouchContext = createContext<boolean>(false)

export const useTouch = () => {
	const context = useContext(TouchContext)

	return context === undefined ? false : context
}

export const TouchProvider = (props: PropsWithChildren) => {
	const [isTouch, setTouch] = useState<boolean>(false)

	useEffect(() => {
		setTouch(window.matchMedia('(pointer: coarse)').matches)
	}, [])

	return <TouchContext.Provider value={isTouch} {...props} />
}
