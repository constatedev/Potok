import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {writeFile} from 'node:fs/promises'

export async function thumbnails(articles){
 const queue=articles.slice(), used=new Set()
 async function worker(){
  while(queue.length){
   const item=queue.shift(), url=item.img
   item.img=null
   if(!url)continue
   try{
    if(!["xakep.ru","api.kod.ru","i.playground.ru","images.goha.ru","media.ixbt.com","habrastorage.org","images.techinsider.ru","images.stopgame.ru","www.computerra.ru","minio.nplus1.ru","www.ferra.ru","selectel.ru","appleinsider.ru","scientificrussia.ru","hi-news.ru","naked-science.ru","motor.ru","androidinsider.ru","wylsa.com","cdn.iphones.ru","www.kinonews.ru","indicator.ru"].includes(new URL(url).hostname))continue
    const response=await fetch(url,{signal:AbortSignal.timeout(5500),redirect:'error'})
    if(!response.ok||!/^image\/(jpeg|png|webp|avif)/i.test(response.headers.get('content-type')))continue
    const chunks=[]
    let bytes=0
    for await(const part of response.body){
     bytes+=part.length
     if(bytes>8000000)throw Error('Large image')
     chunks.push(part)
    }
    const photo=sharp(Buffer.concat(chunks),{limitInputPixels:24000000})
    const meta=await photo.metadata()
    if(meta.width<240||meta.height<120)continue
    const small=await photo.rotate().resize(720,384).webp({quality:73}).toBuffer()
    const file=createHash('sha256').update(small).digest('hex').slice(0,20)+'.webp'
    if(used.has(file))continue
    used.add(file)
    await writeFile('dist/'+file,small)
    item.img='./'+file
   }catch(error){console.warn(new URL(url).hostname,error.message)}
  }
 }
 await Promise.all(Array.from({length:5},worker))
 console.log('Уникальных миниатюр',used.size)
}
