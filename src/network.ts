
const $ = (id:string)=>document.getElementById(id)!
const canvas=document.querySelector<HTMLCanvasElement>('#network')!
const preview=canvas.hasAttribute('data-preview')
const ctx=canvas.getContext('2d')!
const layers=preview?[6,9,7,7].map(n=>Array<HTMLElement>(n).fill(canvas)):[...document.querySelectorAll('.layer')].map(l=>[...l.querySelectorAll<HTMLElement>('.node')])
const bits=[1,0,1,1,0,1]
const pairs=[0,1,2].flatMap(a=>[3,4,5].map(b=>[a,b]))
const weights=[
  pairs.map(pair=>bits.map((_,i)=>pair.includes(i)?1:0)),
  layers[2].map(()=>pairs.map(()=>1/3)),
  layers[3].map((_,i)=>layers[2].map((_,j)=>[1,-2,1][j-i]??0))
]
function forward(input:number[]){
  const values=[input]
  weights.forEach((matrix,l)=>{
    values.push(matrix.map((row,i)=>{
      const sum=row.reduce((total,w,j)=>total+w*values[l][j],0)
      const bias=l===1?1-i:0
      return Math.max(0,Math.round(sum+bias))
    }))
  })
  return values
}

let values=forward(bits)
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches
let phase=running?(preview?1.25:0):3
let last=performance.now(), frame=0, shown=-1
let width=0,height=0
function labels(level:number){
  shown=level
  if(preview){
    $('play').textContent=running?'Pause':'Play'
    return
  }
  layers.forEach((layer,l)=>layer.forEach((node,i)=>{
    const glyph=node.firstElementChild!
    const on=values[l][i]>0 && level>=l
    node.classList.toggle('on',on)
    if(l===0)glyph.setAttribute('aria-pressed',String(on))
  }))
  $('phase').textContent=['Input','Pair sums','ReLU','Complete'][level]
  const result=document.querySelector('output b')!
  const count=level===3?String(values[3].indexOf(1)):'…'
  if(result.textContent!==count)result.textContent=count
  $('play').textContent=running?'Pause':'Play'
}

// Cache static character trails. Only the signal and its afterglow move.
const background=document.createElement('canvas')
const base=background.getContext('2d')!
const tau=2*Math.PI
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const xAt=(l:number)=>width*(.09+l*.82/3)
const yAt=(l:number,i:number)=>height*(.5+(i-(layers[l].length-1)/2)*.108)
const radius=()=>Math.min(width*.039,height*.037,21)
function connections(showPulse:boolean){
  const c=showPulse?ctx:base
  const size=Math.max(8,Math.min(13,width/72))
  c.font=size+'px Menlo,monospace'
  c.textAlign='center'
  c.textBaseline='middle'
  weights.forEach((matrix,l)=>matrix.forEach((row,i)=>row.forEach((w,j)=>{
    if(!w || (showPulse && !values[l][j]))return
    const a=xAt(l), b=yAt(l,j), dx=width*.82/3, dy=yAt(l+1,i)-b
    const delay=((i*3+j*5)%11)*.016
    const t=(phase-l-delay)/(1-delay)
    const color=w<0?'#ff9b60':'#56ebd4'
    const steps=Math.ceil(Math.hypot(dx,dy)/size)
    const glyph=(u:number,char:string)=>{
      const v=u*u*(3-2*u)
      c.fillText(char,a+u*dx,b+dy*v)
    }
    if(!showPulse){
      c.fillStyle=w<0?'#604237':'#2e4658'
      for(let k=1;k<steps;k++)glyph(k/steps,'.')
    }else if(t>0 && t<1.46){
      c.fillStyle=color
      for(let k=1;k<=12;k++){
        const u=t-k*.019
        if(u<=0 || u>=1)continue
        c.globalAlpha=.95*(1-k/13)
        glyph(u,k<4?(w<0?'-':'+'):'.')
      }
      if(t<1){
        c.globalAlpha=1
        c.shadowBlur=9
        c.shadowColor=color
        c.fillStyle='#edfff8'
        glyph(t,'*')
        c.shadowBlur=0
      }
    }
  })))
  c.globalAlpha=1
}
function draw(){
  if(!width || !height)return
  const level=Math.min(3,Math.floor(phase))
  if(level!==shown)labels(level)
  ctx.clearRect(0,0,width,height)
  ctx.drawImage(background,0,0,width,height)
  connections(true)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const r=radius()
  layers.forEach((layer,l)=>layer.forEach((_,i)=>{
    const x=xAt(l),y=yAt(l,i)
    const age=phase-l
    const on=values[l][i]>0
    const distance=l===0?Math.min(age,4-age):age
    const pulse=on?Math.exp(-distance*distance*15):0
    const strength=on?(l===0?1:clamp((age+.14)*7)*clamp((4-phase)*2)):0
    const tone=l===3?'#ffc278':l===1?'#83c6ff':'#60edce'
    const halo=ctx.createRadialGradient(x,y,0,x,y,2*r)
    halo.addColorStop(0,tone+'99')
    halo.addColorStop(1,tone+'00')
    ctx.globalAlpha=.42*strength+.55*pulse
    ctx.fillStyle=halo
    ctx.fillRect(x-2*r,y-2*r,4*r,4*r)
    ctx.globalAlpha=1
    ctx.fillStyle='#0c1520'
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
    // Each ring is a necklace of rotating ASCII glyphs.
    const count=r<13?12:18
    ctx.font=Math.max(8,r*.53)+'px Menlo,monospace'
    for(let k=0;k<count;k++){
      const angle=tau*(k+Math.sin(phase*Math.PI/2)*.7)/count
      const ring=r*(1+pulse*.13)
      ctx.fillStyle=strength>.1?tone:l===0?'#9db5c8':'#53758e'
      ctx.fillText(k%3===0?'+':':',x+ring*Math.cos(angle),y+ring*Math.sin(angle))
    }
    if(pulse>.2 && age>0){
      ctx.globalAlpha=pulse
      ctx.fillStyle=tone
      for(let k=0;k<16;k++){
        const angle=tau*k/16,ring=r*(1.15+1.6*age)
        ctx.fillText('.',x+ring*Math.cos(angle),y+ring*Math.sin(angle))
      }
    }
    ctx.globalAlpha=1
    ctx.fillStyle=pulse>.6?'#ffffff':strength>.1?tone:'#61829b'
    ctx.font='bold '+r*1.12+'px Menlo,monospace'
    ctx.fillText(strength>.1?(l===3?'@':values[l][i]>1?'#':'*'):'.',x,y)
  }))
}
function tick(now:number){
  phase=(phase+Math.min(80,now-last)/1350)%4
  last=now
  draw()
  frame=requestAnimationFrame(tick)
}
function refresh(){
  cancelAnimationFrame(frame)
  last=performance.now()
  shown=-1
  draw()
  if(running)frame=requestAnimationFrame(tick)
}
function recalculate(){
  values=forward(bits)
  phase=running?0:3
  refresh()
}
if(!preview){
layers[0].forEach((node,i)=>node.querySelector('button')!.onclick=()=>{
  bits[i]=1-bits[i]
  recalculate()
})
$('mix').onclick=()=>{
  const current=parseInt(bits.join(''),2)
  const next=(current+1+Math.floor(Math.random()*63))%64
  bits.forEach((_,i)=>bits[i]=(next>>(5-i))&1)
  recalculate()
}

$('step').onclick=()=>{
  running=false
  phase=(Math.floor(Math.min(3,phase))+1)%4
  refresh()
}
}
$('play').onclick=()=>{
  running=!running
  if(running && phase===3)phase=0
  refresh()
}
new ResizeObserver(()=>{
  width=canvas.clientWidth
  height=canvas.clientHeight
  const dpr=Math.min(2,devicePixelRatio)
  canvas.width=width*dpr
  canvas.height=height*dpr
  ctx.setTransform(dpr,0,0,dpr,0,0)
  background.width=canvas.width
  background.height=canvas.height
  base.setTransform(dpr,0,0,dpr,0,0)
  connections(false)
  draw()
}).observe(canvas)
refresh()
