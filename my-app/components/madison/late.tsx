import { useEffect, useState, type ComponentType } from "react"

// A screen that is fetched ahead of time and then simply there. next/dynamic
// waits a third of a second before showing something for the first time even when
// it already has it, and that is most of what a slow menu feels like.
export function late<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
) {
  let Screen: ComponentType<P> | null = null
  const fetch_ = () =>
    load().then((m) => {
      Screen = m.default
    })
  function Late(props: P) {
    const [, again] = useState(0)
    useEffect(() => {
      let here = true
      if (!Screen) fetch_().then(() => here && again(1))
      return () => {
        here = false
      }
    }, [])
    return Screen ? <Screen {...props} /> : null
  }
  return Object.assign(Late, { ahead: fetch_ })
}
