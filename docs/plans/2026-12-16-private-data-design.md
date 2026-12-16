# Private analysis and public parcel prices

Keep the full input and its backup in ignored local storage. Load a local file when requested, use private data when available, and fall back to a four-column public extract in a new clone. Provide synthetic full-schema input for testing the private workflow.

Build the extract from a fixed selection of validated fields. Keep source prices and repeated observations, use only the acquisition year, and discard incomplete or malformed records. Sort by exported fields to avoid retaining the original row order. A cadastral code and parcel number jointly identify a parcel. This release is not anonymous.

## Implementation plan

1. Test the export against synthetic rows with extra columns, invalid fields, duplicate prices and missing dates. Run `python -m unittest discover -s tests` before and after implementing `export_prices.py`.
2. Test the loader in `explore_re_data.py` with public, private and explicit sample input. Exercise filtering and plotting in a fresh clone. Ignore private files and output. Document the modes in `README.md`.
3. Compare every exported row with the private source, check raw file hashes and inspect all reachable history for both original CSVs before updating the branch.
