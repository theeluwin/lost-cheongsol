const layers={
 library:['post.webp'],
 festival:['sign-up.svg'],
 home:['home-yard.webp','home-bed.webp','home-nest.webp','home-porch.webp','home-reeds.webp']
}

export function stageImages({id,tools}){
 return [id+'.webp','preview/'+id+'.webp',...tools.map(k=>k+'.svg'),...(layers[id]??[])]
}

export async function decode(image){
 try{await image.decode()}
 catch(error){if(!image.complete||!image.naturalWidth)throw error}
}

// Start every image request before waiting. Keep the decoded nodes for the
// lifetime of the game, including the smaller images used by the picker.
export async function loadAssets(scenes,createImage=()=>new Image()){
 const images=new Map()
 for(const src of new Set(scenes.flatMap(stageImages))){
  const image=createImage()
  image.alt='';image.draggable=false;image.decoding='sync';image.src=src
  images.set(src,image)
 }
 await Promise.all([...images.values()].map(decode))
 return images
}
