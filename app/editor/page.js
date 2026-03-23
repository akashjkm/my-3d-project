'use client'

import { useSearchParams } from "next/navigation"
import Scene from "@/components/Scene"

export default function Editor(){

 const params = useSearchParams()
 const id = params.get("id")

 return (
  <div style={{height:"100vh"}}>
   <Scene modelId={id}/>
  </div>
 )

}
