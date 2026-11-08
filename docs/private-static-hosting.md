# Private source, public static hosting

This is a migration preparation record, not evidence of a completed deployment.
The current public domain is `jesuschristsavestoken.com`. Keep that domain when
moving hosting so existing links, public NFT metadata, browser storage and
origin-dependent Xaman/backend behavior retain their existing identity.

## Static export

Run `node scripts/build-static.mjs` with Node.js. No dependency installation or
application build is required. Publish **only `dist/`**, never the repository
root. The script copies an explicit list of public HTML, CSS, JavaScript, images,
data, legal notices and identity files. It omits repository history, developer
documentation, test code, package metadata, validation reports and unreviewed
future files. New public assets must be added to the list deliberately.

The public `ai.json` and `.well-known/` files are existing website identity and
policy surfaces, not private checkpoint records. The required font attribution
and public license remain in the export. Browser-delivered HTML, CSS and
JavaScript remain accessible to website visitors even when their repository is
private.

## Render static-site configuration

- Connect the private repository through the owner's authorized Render GitHub
  integration; keep access limited to repositories actually needed by Render.
- Branch: `main` after this preparation commit is published there.
- Build command: `node scripts/build-static.mjs`.
- Publish directory: `dist`.
- Skip dependency installation; the exporter uses only Node.js built-ins.
- Preserve file paths and extensions. Do not add an SPA catch-all rewrite:
  absent files should return 404, not the homepage.
- Preserve existing HTML Content Security Policy directives.
- Serve `/.well-known/xrp-ledger.toml` as plain text with
  `Access-Control-Allow-Origin: *` for public XRPL metadata readers.
- Retain the existing production domain and configure its DNS/TLS at the new
  host. A temporary Render URL has a different origin and is not proof that
  wallet callbacks, backend CORS or existing local browser data work there.

The existing Render backend at `xrbitcoincash-github-io.onrender.com` is a separate
dependency used for public ledger/media queries and receipts. This static move
does not replace it, change its origin policy, or alter wallet/trading logic.

The source HTML remains unchanged. During export only, five pinned jsDelivr
GitHub logo references become `/jcs-logo.png`: three in `verify.html` and two in
`prayer.map.html`. The exporter requires those exact replacement counts and
lossless UTF-8 input; a mismatch fails before replacing an earlier export and
requires review. All other HTML bytes, line endings and inline scripts are
preserved. The served images therefore do not depend on a public GitHub fetch
or third-party CDN cache when the repository becomes private.

## Existing limitations retained

Source inspection found pre-existing references to absent
`jcs-account-readiness-protocol.json`, `jcs-prayer-map-protocol.json`,
`jcs-privacy-legal-process-v1.json`, and `jcs-logo-180.png`. Historical receipt
metadata also references `jcs-receipt-nft-v1.json`, which is not in this checkout.
Do not invent these files or treat their absence as a new hosting failure.
Restoring their original sources is a separate task.

This preparation does not assert that DNS, private-repository access, the public
deployment, wallet signing, or live financial operations have been verified.
