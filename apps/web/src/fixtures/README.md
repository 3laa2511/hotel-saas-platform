# Fixtures (sample data)

Everything in this folder is invented demo content for the UI preview. Nothing here is real
property, guest or financial data.

- Only `src/services/*` may import from this folder. Screens and components read data through
  the service functions, so swapping fixtures for API calls is a change in `src/services` only.
- Every record carries `isSample: true` (or belongs to a snapshot that does) so the UI can label it.
- Keep amounts currency-free and locations generic: no jurisdiction or currency is assumed.