/**
 * Where each answer goes on the blank membership form (public/forms/ajf-casa-adhesion.pdf), in PDF points from
 * the bottom-left corner: [x, y, width, height]. Measured in Chrome on the same page the blank PDF was printed
 * from (renderOfficialForm({}) in lib/officialForm.html.ts, A4, print styles), then adjusted on the PDF itself.
 *
 * If that form changes: print the blank PDF again, measure again, and update the two fingerprints below.
 * lib/membershipPdf.test.ts fails until all of them agree, so answers can never land in the wrong box.
 */
export type Box = readonly [number, number, number, number]

export const BLANK_PDF_SHA256 = '024c21f291bb143b7c97f7a9395008dd8187051bfed3bc2770307bb104262b08'
export const BLANK_HTML_SHA256 = '882b5b793e3fe3f329907fc5fa4b75f3e6c3d6e9cd0697823df7e63b874771cd'

export const VALUE_BOXES = {
  familyName: [307.3, 634.21, 185.72, 15.38],
  firstName: [42.5, 634.21, 177.22, 15.38],
  educationLevel: [307.3, 612.39, 169.24, 15.38],
  specialization: [42.5, 612.39, 167.36, 15.38],
  profession: [307.3, 590.82, 210.42, 15.38],
  nationalId: [42.5, 590.82, 161.09, 15.38],
  address: [42.5, 569, 472.52, 15.38],
  email: [42.5, 547.18, 437.63, 15.38],
  prior: [42.5, 467.65, 369.41, 15.38],
  otherSkills: [42.5, 314.06, 451.17, 15.38],
  place: [307.3, 124.15, 226.65, 15.38],
  date: [42.5, 124.15, 212.63, 15.38],
} as const satisfies Record<string, Box>

/** Check boxes in the order of the form: family status, earlier membership, languages, skills, commissions, documents, consent. */
export const TICK_BOXES: readonly Box[] = [
  [464.52, 503.7, 11.89, 11.89], [405.34, 503.7, 11.89, 11.89], [343, 503.7, 11.89, 11.89], [280.52, 503.7, 11.89, 11.89],
  [386.55, 485.81, 11.89, 11.89], [342.43, 485.81, 11.89, 11.89], [539.6, 426.28, 11.89, 11.89], [435.96, 426.28, 11.89, 11.89],
  [332.56, 426.28, 11.89, 11.89], [229.67, 426.28, 11.89, 11.89], [126.27, 426.28, 11.89, 11.89], [539.6, 386.8, 11.89, 11.89],
  [410.55, 386.8, 11.89, 11.89], [281.24, 386.8, 11.89, 11.89], [151.93, 386.8, 11.89, 11.89], [539.6, 369.49, 11.89, 11.89],
  [410.55, 369.49, 11.89, 11.89], [281.24, 369.49, 11.89, 11.89], [151.93, 369.49, 11.89, 11.89], [539.6, 352.19, 11.89, 11.89],
  [410.55, 352.19, 11.89, 11.89], [281.24, 352.19, 11.89, 11.89], [151.93, 352.19, 11.89, 11.89], [539.6, 335.13, 11.89, 11.89],
  [539.6, 272.69, 11.89, 11.89], [367.11, 272.69, 11.89, 11.89], [195.36, 272.69, 11.89, 11.89], [539.6, 255.63, 11.89, 11.89],
  [367.11, 255.63, 11.89, 11.89], [195.36, 255.63, 11.89, 11.89], [539.6, 238.32, 11.89, 11.89], [367.11, 238.32, 11.89, 11.89],
  [195.36, 238.32, 11.89, 11.89], [539.6, 221.01, 11.89, 11.89], [539.6, 182.03, 11.89, 11.89], [387.12, 182.03, 11.89, 11.89],
  [256.14, 182.03, 11.89, 11.89], [531.36, 154.97, 11.89, 11.89],
]

/** File number, and the date the form was sent (the dots printed there are covered). */
export const REF_BOXES: readonly [Box, Box] = [[484, 675, 31, 13.5], [42.6, 675, 31, 13.5]]
export const PHOTO_BOX: Box = [42.5, 703.05, 85.03, 104.87]
/** Free space: after the annual-fee label (year paid), and after the consent sentence (date of the online consent). */
export const FEE_YEAR_BOX: Box = [70, 180.4, 50, 14.5]
export const CONSENT_DATE_BOX: Box = [52, 153, 135, 14.25]
