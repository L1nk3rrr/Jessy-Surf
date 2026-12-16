import * as T from "three"
import { altitude, isWall, laneWidth, treats } from "./course"
import type { Run } from "./game"

// One shared atlas for the coin replacements, including the gold rim.
function token(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')!
 c.fillStyle='#ffdf76';c.strokeStyle='#ffac26';c.lineWidth=7
 c.beginPath();c.arc(96,96,88,0,Math.PI*2);c.fill();c.stroke()
 c.font='126px system-ui';c.textAlign='center';c.textBaseline='middle'
 c.fillText('💩',96,101)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.SpriteMaterial({map,alphaTest:.1})
}

export function bonus(scene:T.Scene){
 const icon=token()
 const pool=Array.from({length:12},()=>{
  const sprite=new T.Sprite(icon)
  sprite.scale.setScalar(1.05);scene.add(sprite);return sprite
 })
 const aura=new T.Group()
 const arc=new T.TorusGeometry(1,.044,6,40)
 const rings=Array.from({length:7},(_,i)=>{
   const m=new T.MeshBasicMaterial({transparent:true,opacity:.83,depthWrite:false})
   const ring=new T.Mesh(arc,m)
   ring.position.z=i*.22
   ring.scale.setScalar(.94-.06*i)
   aura.add(ring)
   return ring
 })
 const glow=new T.PointLight(0xffcc00,0,4)
 glow.position.y=1
 aura.add(glow)
 scene.add(aura)
 return (run:Run)=>{
   let used=0
   for(const row of run.rows){
     if(row.skipped)continue
     const trail=treats(row)
     for(let i=0;i<trail.length;i++){
       const z=run.distance-row.at-trail[i].offset
       if(z< -52||z>4||row.eaten&(1<<i))continue
       const sprite=pool[used++]
       sprite.visible=true
       sprite.position.set(trail[i].lane*laneWidth,(isWall(row)?altitude:0)+.85+.11*Math.sin(run.distance+i),z)
     }
   }
   for(let i=used;i<pool.length;i++)pool[i].visible=false
   aura.visible=run.rainbow>0
   if(!aura.visible)return
   aura.position.set(run.x*laneWidth,run.y+.78+(run.carry?1.09:0),0)
   glow.intensity=4
   for(const [i,ring] of rings.entries()){
     ring.material.color.setHSL((run.distance*.042+i/7)%1,1,.6)
     ring.rotation.x=-.48+.09*Math.sin(run.distance*.55+i)
   }
   glow.color.copy(rings[0].material.color)
 }
}
