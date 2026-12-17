# Changelog

## Unreleased

### Breaking changes

- No more sample numbers. When the endpoint fails, the metrics strip shows still skeletons in place of the values, with no notice under it. It takes the caution tone when Web Vitals are not connected yet (no route, missing credentials, unreachable), and the critical tone when the analytics provider refused the request (502). The `sampleData` option, the `sampleNotice` and `errorNotice` labels and the `SAMPLE_WEB_VITALS` export are removed.
- `useWebVitals` returns `{status: 'loading' | 'live' | 'unavailable' | 'error', data}`, where `data` is `null` unless `status` is `live`. It no longer takes `sampleData`.

## 0.3.0

### Breaking changes

- Requires Sanity Studio v7. Peer dependencies are now `sanity` `^7.0.0`, `react` `^19.3.1` and `react-dom` `^19.3.1` (newly listed). Studio v5 and v6 are no longer supported: stay on `0.2.x` for those.
- Requires Node.js 22.21 or later (`engines.node`), matching Studio v7.

### Changes

- The metrics strip and the site preview card use the Studio's standard corner radius (`radius={2}`, 3px) instead of `radius={3}` (6px).

The plugin's public API (`webVitals()`, its options, `WebVitalsPane`, `useWebVitals` and the `/server` exports) is unchanged.

## 0.2.0

- The site preview is sized by the pane's width.

## 0.1.0

- Initial release.
