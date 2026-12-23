import { notFound } from 'next/navigation'

/** Any unknown address under /ar or /fr shows the site's own bilingual "not found" page (with header and footer). */
export default function CatchAll() {
  notFound()
}
