/* global RequestInit -- a DOM type, which ESLint does not know */
import {useEffect, useState} from 'react'

import type {Range, WebVitals} from './types'

/** The range menu: label, button text and the comparison shown under the strip. */
export const RANGE_OPTIONS = [
  {
    value: 'today',
    label: 'Today',
    button: 'Today',
    comparison: 'Compared to yesterday up to current hour',
  },
  {
    value: '7d',
    label: 'Last 7 days',
    button: '7 days',
    comparison: 'Compared to the previous 7 days',
  },
  {
    value: '30d',
    label: 'Last 30 days',
    button: '30 days',
    comparison: 'Compared to the previous 30 days',
  },
] as const satisfies ReadonlyArray<{
  value: Range
  label: string
  button: string
  comparison: string
}>

export type WebVitalsState =
  | {status: 'loading'; data: null}
  | {status: 'live'; data: WebVitals}
  /** The endpoint failed, e.g. Web Vitals are not connected yet (credentials not set). */
  | {status: 'unavailable'; data: null}

/** `endpoint` with `?range=`, resolved against the Studio's origin when relative. */
function endpointUrl(endpoint: string, range: Range) {
  const url = new URL(endpoint, window.location.origin)
  url.searchParams.set('range', range)
  return url.toString()
}

export function useWebVitals(
  range: Range,
  {endpoint, requestInit}: {endpoint: string; requestInit?: RequestInit},
): WebVitalsState {
  // The last finished request. Loading is derived: the result is for another request than the
  // current one.
  const key = `${endpoint}|${range}`
  const [result, setResult] = useState<{key: string; data: WebVitals | null} | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetch(endpointUrl(endpoint, range), {...requestInit, signal: controller.signal})
      .then((res) => (res.ok ? (res.json() as Promise<WebVitals>) : Promise.reject(res.status)))
      .then((data) => setResult({key, data}))
      .catch(() => {
        if (controller.signal.aborted) return
        setResult({key, data: null})
      })

    return () => controller.abort()
  }, [key, endpoint, range, requestInit])

  if (!result || result.key !== key) return {status: 'loading', data: null}
  return result.data ? {status: 'live', data: result.data} : {status: 'unavailable', data: null}
}
