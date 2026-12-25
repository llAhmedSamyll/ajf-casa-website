import { faIcons, type FaName } from './faIcons.ts'

/** The same Font Awesome icon as an HTML string, for the pages built without React (member file, official form). */
export const faSvg = (name: FaName, size = 14) => {
  const [w, h, path] = faIcons[name]
  return `<svg class="fa" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" style="vertical-align:-.12em"><path d="${path}"/></svg>`
}
