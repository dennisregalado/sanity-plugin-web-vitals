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
  /**
   * Web Vitals are not connected yet: the endpoint is missing (404), has no credentials (500) or
   * could not be reached.
   */
  | {status: 'unavailable'; data: null}
  /** The endpoint is set up but the analytics provider refused or failed the request (502). */
  | {status: 'error'; data: null}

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
  const [result, setResult] = useState<
    | {key: string; status: 'live'; data: WebVitals}
    | {key: string; status: 'unavailable' | 'error'; data: null}
    | null
  >(null)

  useEffect(() => {
    const controller = new AbortController()

    fetch(endpointUrl(endpoint, range), {...requestInit, signal: controller.signal})
      .then(async (res) => {
        if (res.ok) {
          setResult({key, status: 'live', data: (await res.json()) as WebVitals})
        } else {
          setResult({key, status: res.status === 502 ? 'error' : 'unavailable', data: null})
        }
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setResult({key, status: 'unavailable', data: null})
      })

    return () => controller.abort()
  }, [key, endpoint, range, requestInit])

  if (!result || result.key !== key) return {status: 'loading', data: null}
  return result.status === 'live'
    ? {status: 'live', data: result.data}
    : {status: result.status, data: null}
}
