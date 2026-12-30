import {stages,items,story} from './content.mjs'
import {plan} from './stage.mjs'
import {dayPlaces} from './day-routes.mjs'
import {eveningPlaces} from './evening-routes.mjs'
import {nightPlaces} from './night-route.mjs'

export const labels=Object.fromEntries(Object.entries(items).map(([key,item])=>[key,item.label]))
export const places=[
 {...stages.campus,run(board){
  const route=plan(board)
  return {...route,summary:story.campus.results[route.result]}
 }},
 ...dayPlaces,...eveningPlaces,...nightPlaces
]
