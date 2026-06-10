import { useEffect, useRef } from "react"
import { useGreenhouseStore } from "@/store/greenhouse"

export function useSchedule() {
  const applyMatchingSchedules = useGreenhouseStore((s) => s.applyMatchingSchedules)
  const autoScheduleEnabled = useGreenhouseStore((s) => s.autoScheduleEnabled)
  const scheduleRules = useGreenhouseStore((s) => s.scheduleRules)
  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    applyMatchingSchedules()

    if (!autoScheduleEnabled || scheduleRules.length === 0) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    intervalRef.current = window.setInterval(() => {
      applyMatchingSchedules()
    }, 30000)

    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [autoScheduleEnabled, scheduleRules.length, applyMatchingSchedules])
}
