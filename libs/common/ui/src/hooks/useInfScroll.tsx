import { useEffect, useState } from 'react'
import { useOnScreen } from './useOnScreen'
import { usePrev } from './usePrev'

/**
 * A utility function to help implementation of an infinite scroll.
 * @param increment the increment to increase every time the scroll element is triggered
 * @param max the maximum number of elements
 * @returns {Object}
 */
export function useInfScroll(increment: number, max: number) {
  const [numShow, setNumShow] = useState(increment)
  // Start over when the list or layout changes drastically. Adding or deleting
  // a single item should not throw the player back to the top.
  const maxChanged = Math.abs((usePrev(max) ?? max) - max) > 1
  const incrementChanged = usePrev(increment) !== increment
  if (maxChanged || incrementChanged) setNumShow(increment)
  const [triggerElement, setTriggerElement] = useState<
    HTMLElement | undefined
  >()
  const trigger = useOnScreen(triggerElement)

  useEffect(() => {
    const shouldIncrease = trigger && numShow < max
    if (shouldIncrease) setNumShow((num) => num + increment)
  }, [increment, numShow, trigger, max])

  return { numShow, setTriggerElement }
}
