import {news} from '../feeds.js'
export default async function handler(req,res){
 const response=await news()
 response.headers.forEach((value,key)=>res.setHeader(key,value))
 res.status(response.status).send(await response.text())
}
