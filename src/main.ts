import {createScene} from './scene'
const view = createScene(document.querySelector('canvas')!)
view.marker('#F59335')(0,0)
view.marker('#315DB5')(0,3)
const perf = document.querySelector('#perf')!
let last = performance.now()
let frames = 0
function frame(now:number) {
  view.draw(now/100)
  if (import.meta.env.DEV && ++frames >= 30) {
    perf.textContent = ((now-last)/frames).toFixed(1)+' ms'
    frames=0
    last=now
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
