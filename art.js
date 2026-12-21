export function cover(item){
 let h=5381
 for(const c of item.url)h=(Math.imul(h,33)^c.charCodeAt(0))>>>0
 const tint=h%360
 const shapes=[]
 const mode=h%4
 const rnd=()=>((h=Math.imul(1664525,h)+1013904223>>>0)/4294967296)
 for(let i=0;i<60;i++){
  const x=rnd()*720,y=rnd()*384
  shapes.push(`<circle cx="${x|0}" cy="${y|0}" r="${1+rnd()*3}" fill="white" opacity=".35"/>`)
 }
 const tilt=rnd()*90-45
 for(let i=0;i<32;i++){
  const x=i*22, y=192+Math.sin(i*.39)*108
  shapes.push([
   `<ellipse cx="360" cy="192" rx="${140+i*4}" ry="75" transform="rotate(${i*5} 360 192)"/>`,
   `<path d="M${x} ${y}V${384-y}"/><circle cx="${x}" cy="${y}" r="6" fill="white"/>`,
   `<path d="M-50 ${i*10} Q250 ${600-i*18} 390 190 T800 ${i*12}"/>`,
   `<circle cx="${260+i*7}" cy="${145+i*3}" r="${40+i*5}"/>`
  ][mode])
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="384"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${tint},75%,18%)"/><stop offset="1" stop-color="hsl(${(tint+62)%360},75%,54%)"/></linearGradient></defs><rect width="720" height="384" fill="url(#g)"/><g transform="rotate(${tilt} 360 192)" fill="none" stroke="white" stroke-opacity=".58" stroke-width="2">${shapes.join('')}</g></svg>`
 return 'data:image/svg+xml,'+encodeURIComponent(svg)
}
