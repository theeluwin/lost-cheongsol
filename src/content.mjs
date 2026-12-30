// Node entry for tests. The web build replaces this module with plain data.
import {loadContent} from '../scripts/content.mjs'
export const {stages,story,items,signals}=loadContent()
