'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ModelsPage(){

 const [models,setModels] = useState([]);
 const router = useRouter();

 useEffect(()=>{

  fetch("/api/files")
   .then(res=>res.json())
   .then(data=>setModels(data))

 },[])

 return(

<div style={{
 display:"grid",
 gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",
 gap:"20px",
 padding:"40px"
}}>

{models.map((model)=>(
<div key={model.id} style={{
 border:"1px solid #ddd",
 borderRadius:"10px",
 overflow:"hidden",
 background:"#fff",
 boxShadow:"0 4px 10px rgba(0,0,0,0.1)"
}}>

<img
 src={`/uploads/${model.thumbnail || model.name}`}
 style={{width:"100%",height:"200px",objectFit:"cover"}}
/>

<div style={{padding:"15px"}}>

<h3 style={{marginBottom:"10px"}}>{model.name}</h3>

<button
 onClick={()=>router.push(`/editor?id=${model.id}`)}
 style={{
 padding:"10px 15px",
 background:"#2563eb",
 color:"#fff",
 border:"none",
 borderRadius:"6px",
 cursor:"pointer"
 }}
>
Customize
</button>

</div>

</div>
))}

</div>

 )
}