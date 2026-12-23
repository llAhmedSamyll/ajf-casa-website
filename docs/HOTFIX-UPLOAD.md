# Hotfix: media upload (SignatureDoesNotMatch)

## Cause
Vercel log: `POST /api/media-upload 500 · S3 SignatureDoesNotMatch 403`. Supabase recomputes every request
signature from its own host, path and region. It does not match when:
- `S3_REGION` is neither the project's exact region nor `us-east-1`/`auto` (Supabase then signs with its own region),
- `S3_ENDPOINT` uses the other Supabase hostname (`<ref>.storage.supabase.co` vs `<ref>.supabase.co`) or has a trailing `/`,
- a key was pasted with a space, line break or quotes,
- or the secret does not belong to the access key.
Reproduced locally with Supabase's own signature-verification code.

## Fix (code)
- All `S3_*` values are cleaned (spaces, line breaks, quotes, trailing `/`).
- For Supabase the server finds, once per instance, the hostname + region Supabase accepts (configured values first,
  then `us-east-1`, then the other hostname) and uses it for every storage call; the Vercel log names it.
- Upload errors are readable in the admin (error code + what to check) instead of "Something went wrong.";
  bulk upload now shows the error too (Payload's bulk uploader used to report failed files as saved).
- Stored image names are plain Latin + short id (Supabase refuses many characters, e.g. Arabic file names).
- `/api/storage-check` writes a real WebP like an upload and says exactly which `S3_ENDPOINT`/`S3_REGION` to set,
  or that the secret key must be re-created.

## Also included
`public/` (logo mark, share image) and `src/app/icon.png`, `src/app/apple-icon.png` were missing from the repo
after Phase 3 (binary files): commit them with `git add public src/app/*.png`.

## After deploy
1. Admin > open `https://<site>/api/storage-check`: every step `ok: true`. If the signature step says
   "Set S3_ENDPOINT=… and S3_REGION=…", put those values in Vercel (uploads already work meanwhile).
   If it says the secret key is wrong: Supabase > Storage > Settings > S3 access keys > new key, paste both again.
2. Upload a photo (single and bulk): saved, visible in the media library and on the site.
