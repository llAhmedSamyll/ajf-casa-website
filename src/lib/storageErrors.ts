/**
 * Turns a storage provider error into a message an administrator can act on.
 * Shows the provider's error code and HTTP status only: never keys, endpoints or bucket contents.
 */
export function describeStorageError(err: unknown) {
  const e = err as { name?: string; Code?: string; message?: string; $metadata?: { httpStatusCode?: number } }
  const code = e.Code || e.name || 'Error'
  const status = e.$metadata?.httpStatusCode
  const raw = `${code}${status ? ` (HTTP ${status})` : ''}`
  const text = `${code} ${e.message ?? ''}`.toLowerCase()

  let hint: string
  if (/signaturedoesnotmatch|invalidaccesskeyid|invalidsignature|accessdenied|forbidden|unauthorized|403|401/.test(text) || status === 403 || status === 401)
    hint = 'تحقق من S3_ACCESS_KEY_ID و S3_SECRET_ACCESS_KEY و S3_REGION و S3_ENDPOINT في Vercel. / Vérifiez les clés S3, la région et l’endpoint.'
  else if (/nosuchbucket|bucket not found/.test(text) || status === 404)
    hint = 'اسم الحاوية غير صحيح: تحقق من S3_PUBLIC_BUCKET. / Nom du bucket incorrect (S3_PUBLIC_BUCKET).'
  else if (/mime|content.?type|invalidrequest|415/.test(text))
    hint = 'الحاوية ترفض نوع الصورة: في Supabase اسمح بـ image/webp أو احذف قيد الأنواع. / Le bucket refuse image/webp : autorisez-le dans Supabase.'
  else if (/entitytoolarge|too large|payload too large|413/.test(text))
    hint = 'الحاوية تحدد حجمًا أقصى أصغر من الصورة: ارفع الحد في Supabase. / Limite de taille du bucket trop basse.'
  else if (/invalidkey|invalid key/.test(text))
    hint = 'اسم الملف مرفوض من التخزين. / Nom de fichier refusé par le stockage.'
  else if (/enotfound|econnrefused|etimedout|fetch failed|getaddrinfo/.test(text))
    hint = 'تعذّر الوصول إلى خدمة التخزين: تحقق من S3_ENDPOINT. / Stockage injoignable : vérifiez S3_ENDPOINT.'
  else hint = 'افتح /api/storage-check لمعرفة الخطوة الفاشلة. / Ouvrez /api/storage-check pour le détail.'

  return `فشل الحفظ في التخزين / Échec de l’enregistrement : ${raw}. ${hint}`
}
