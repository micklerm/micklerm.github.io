const el = (id:string) => document.getElementById(id)!
const controls=el('controls'), visual=el('visual'), stats=el('stats')
const range=(n:number)=>Array.from({length:n},(_,i)=>i)
const sum=(a:number[])=>a.reduce((x,y)=>x+y,0)
const dot=(a:number[],b:number[])=>sum(a.map((x,i)=>x*b[i]))
const pct=(x:number)=>(100*x).toFixed(1)+'%'
const bar=(label:string,value:number,highlight=false)=>
  `<div class="bar"><span>${label}</span><div class="track"><i style="width:${Math.min(100,value*100)}%;${highlight?'background:#ffc487':''}"></i></div><span>${pct(value)}</span></div>`
const toggle=(i:number,set:Set<number>)=>set.has(i)?set.delete(i):set.add(i)
const select=(items:string[],label:string)=>`<select aria-label="${label}">${items.map(x=>'<option>'+x+'</option>').join('')}</select>`
const slider=(label:string,start:number,max:number)=>`<label>${label}<input type="range" min="0" max="${max}" value="${start}"><output></output></label>`
function patching(){
  const cities=['Paris','Rome','London'], landmarks=['Louvre','Forum','Shard']
  const patched=new Set<number>()
  let map=false
  controls.innerHTML=select(cities.map((c,i)=>c+' → '+cities[(i+1)%3]),'Clean and altered cities')+
    '<button id="map">Reveal map</button><button id="reset">Clear patches</button>'
  const pair=controls.querySelector('select')!
  const positions=range(5)
  function draw(){
    const clean=pair.selectedIndex, altered=(clean+1)%3
    // Each scalar represents the coefficient of a city basis vector.
    function forward(source:number,mask=new Set<number>(),reference:number[][][]=[]){
      const layers:number[][][]=[]
      for(let l=0;l<5;l++){
        const prev=layers[l-1]
        layers.push(positions.map(j=>{
          if(mask.has(l*5+j))return reference[l][j]
          return cities.map((_,k)=>{
            if(l===0)return +(j===1 && k===source)
            const a=[0,.18,.55,.72,.24][l]
            const upstream=j===0?0:sum(prev.slice(0,j).map(v=>v[k]))/j
            return prev[j][k]*(1-a)+upstream*a
          })
        }))
      }
      const scores=layers[4][4].map(v=>Math.exp(12*v))
      return {layers,p:scores.map(x=>x/sum(scores))}
    }
    const ref=forward(clean), base=forward(altered)
    const run=(mask:Set<number>)=>forward(altered,mask,ref.layers).p
    const p=run(patched)
    const recovered=(q:number[])=>(q[clean]-base.p[clean])/(ref.p[clean]-base.p[clean])
    let grid='<span></span>'+['The',landmarks[altered],'is','in','…'].map(t=>'<span>'+t+'</span>').join('')
    for(const i of range(25)){
      if(i%5===0)grid+='<span>'+(i?'L'+Math.floor(i/5):'In')+'</span>'
      const effect=recovered(run(new Set([i])))
      const on=patched.has(i)
      const glyph=on?'◆':map?Math.round(effect*100)+'%':'░'
      grid+=`<button data-cell="${i}" aria-label="Layer ${Math.floor(i/5)}, position ${i%5+1}" aria-pressed="${on}" style="background:${on?'#514491':map?'rgba(147,131,255,'+(.09+.78*effect)+')':'#252645'}">${glyph}</button>`
    }
    visual.innerHTML=`<div class="muted">CLEAN &nbsp; The ${landmarks[clean]} is in <b>${cities[clean]}</b></div>
    <div class="muted">ALTERED &nbsp; The ${landmarks[altered]} is in <b>${cities[altered]}</b></div>
    <div class="matrix">${grid}</div><div class="muted">${map?'SINGLE PATCH RECOVERY · ':''}◆ PATCHED &nbsp; / &nbsp; NEXT CITY</div>`+
      cities.map((c,i)=>bar(c,p[i],i===clean)).join('')
    stats.innerHTML=`<span>${patched.size} patched</span><span>P(${cities[clean]}) &nbsp; ${pct(base.p[clean])} → <b>${pct(p[clean])}</b></span><span>Recovered <b>${pct(recovered(p))}</b></span>`
    el('map').textContent=map?'Hide map':'Reveal map'
  }
  visual.onclick=e=>{
    const i=(e.target as HTMLElement).dataset.cell
    if(i===undefined)return
    toggle(+i,patched);draw()
    visual.querySelector<HTMLButtonElement>('[data-cell="'+i+'"]')?.focus({preventScroll:true})
  }
  el('map').onclick=()=>{map=!map;draw()}
  pair.onchange=el('reset').onclick=()=>{patched.clear();draw()}
  draw()
}

function sparse(){
  const narrow=matchMedia('(max-width: 640px)')
  const weights=[[1,1,1,1],[1,-1,1,-1],[1,1,-1,-1],[1,-1,-1,1],[1,0,0,0],[0,0,1,0]]
    .map(v=>v.map(x=>x/Math.hypot(...v)))
  const mixtures=[[0,1],[2,3],[4,5],[1,4]]
  const off=new Set<number>()
  controls.innerHTML=select(mixtures.map(([a,b])=>'F'+(a+1)+' + 0.6 × F'+(b+1)),'Input mixture')+
    slider('Threshold',18,100)+'<button id="restore">Restore features</button>'
  const threshold=controls.querySelector('input')!,choice=controls.querySelector('select')!
  visual.innerHTML='<div class="options">'+weights.map((_,i)=>`<button aria-label="Disable feature ${i+1}">F${i+1}</button>`).join('')+'</div><div id="diagram"></div>'
  const buttons=visual.querySelectorAll('button')
  function draw(){
    const [a,b]=mixtures[choice.selectedIndex],t=+threshold.value/100
    controls.querySelector('output')!.textContent=t.toFixed(2)
    const x=weights[a].map((v,i)=>v+.6*weights[b][i])
    const z=weights.map((w,i)=>off.has(i)?0:Math.max(0,dot(x,w)-t))
    const y=x.map((_,i)=>sum(weights.map((w,j)=>w[i]*z[j])))
    let lines='',nodes=''
    const pos=(i:number)=>narrow.matches?155+106*i:100+55*i
    for(const j of range(6)){
      const cy=narrow.matches?100+j*86:55+j*46
      buttons[j].setAttribute('aria-pressed',String(off.has(j)))
      buttons[j].textContent='F'+(j+1)+(off.has(j)?' ×':'')
      for(const i of range(4)){
        const w=weights[j][i]
        if(!w)continue
        lines+=`<path d="M92 ${pos(i)} Q195 ${pos(i)} 258 ${cy} M342 ${cy} Q405 ${pos(i)} 508 ${pos(i)}" stroke="${w<0?'#ffc487':'#ada2ff'}" opacity="${z[j]?.25+.55*z[j]:.07}" class="${z[j]?'flow':''}" stroke-width="2" fill="none"/>`
      }
      nodes+=`<g data-f="${j}" cursor="pointer"><rect x="${narrow.matches?210:258}" y="${cy-(narrow.matches?32:17)}" rx="7" width="${narrow.matches?180:84}" height="${narrow.matches?64:34}" fill="${off.has(j)?'#392337':z[j]?'#534ba6':'#292945'}"/><text x="300" y="${cy+(narrow.matches?9:5)}">F${j+1} ${off.has(j)?'off':z[j].toFixed(2)}</text></g>`
    }
    for(const [side,data] of [x,y].entries()){
      const cx=side?528:72
      data.forEach((v,i)=>nodes+=`<circle cx="${cx}" cy="${pos(i)}" r="${narrow.matches?53:21}" fill="#222344" stroke="${v<0?'#ffc487':'#ada2ff'}"/><text x="${cx}" y="${pos(i)+(narrow.matches?9:5)}">${v.toFixed(2)}</text>`)
    }
    el('diagram').innerHTML=`<svg viewBox="0 0 600 ${narrow.matches?600:320}" text-anchor="middle" aria-label="Encoder and decoder activations"><text x="72" y="${narrow.matches?36:21}">INPUT</text><text x="300" y="${narrow.matches?36:21}">FEATURES</text><text x="528" y="${narrow.matches?36:21}">OUTPUT</text>${lines+nodes}</svg><div class="muted">Violet · positive weight &nbsp; / &nbsp; Amber · negative weight</div>`
    stats.innerHTML=`<span>Active <b>${z.filter(v=>v>0).length} / 6</b></span><span>Disabled <b>${off.size}</b></span><span>Mean squared error <b>${(sum(x.map((v,i)=>(v-y[i])**2))/4).toFixed(4)}</b></span>`
  }
  function change(i:number){toggle(i,off);draw()}
  buttons.forEach((b,i)=>b.onclick=()=>change(i))
  el('diagram').onclick=e=>{
    const g=(e.target as Element).closest('[data-f]')
    if(g)change(Number(g.getAttribute('data-f')))
  }
  narrow.addEventListener('change',draw)
  threshold.oninput=draw
  choice.onchange=el('restore').onclick=()=>{off.clear();draw()}
  draw()
}

function superposition(){
  controls.innerHTML=slider('Sparsity',85,98)+select(range(7).map(i=>(i+2)+' features'),'Feature count')+
    '<button id="pause"></button><button id="restart">Restart</button>'
  const sliderInput=controls.querySelector('input')!, count=controls.querySelector('select')!
  count.selectedIndex=4
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let w:number[][]=[],bias:number[]=[],selected=0,steps=0,loss=0
  visual.innerHTML='<div class="split"><div id="plot"></div><div><div class="muted">SINGLE FEATURE INPUT</div><div class="options" id="pick"></div><br><div class="muted">RECONSTRUCTION · 100% = 1</div><div id="bars"></div></div></div>'
  function train(){
    const sparse=Number(sliderInput.value)/100
    const grad=w.map(()=>[0,0]),db=bias.map(()=>0)
    let error=0
    const batch=48
    for(let n=0;n<batch;n++){
      const x=w.map(()=>Math.random()<sparse?0:Math.random())
      const h=[0,0],dh=[0,0]
      for(let j=0;j<w.length;j++){
        h[0]+=w[j][0]*x[j];h[1]+=w[j][1]*x[j]
      }
      for(let j=0;j<w.length;j++){
        const pre=dot(w[j],h)+bias[j]
        const diff=Math.max(0,pre)-x[j]
        error+=diff*diff
        if(pre<=0)continue
        db[j]+=diff
        for(let k=0;k<2;k++){
          grad[j][k]+=diff*h[k]
          dh[k]+=diff*w[j][k]
        }
      }
      // The same weights contribute through both decoder and encoder.
      for(let j=0;j<w.length;j++)for(let k=0;k<2;k++)grad[j][k]+=x[j]*dh[k]
    }
    const rate=.16/batch
    w.forEach((v,j)=>{
      bias[j]-=rate*db[j]
      v[0]-=rate*grad[j][0];v[1]-=rate*grad[j][1]
    })
    const mse=error/(batch*w.length)
    loss=steps ? loss*.97+.03*mse : mse
    steps++
  }
  function draw(){
    const radius=136/Math.max(1,...w.map(v=>Math.hypot(...v)))
    const vectors=w.map(([x,y],j)=>{
      const r=Math.atan2(-y,x),color=selected===j?'#ffc487':'#ada2ff'
      return `<g data-vector="${j}" cursor="pointer"><path d="M0 0L${x*radius} ${-y*radius}" stroke="${color}" stroke-width="2.4"/><circle cx="${x*radius}" cy="${-y*radius}" r="5" fill="${color}"/><text x="${x*radius+17*Math.cos(r)}" y="${-y*radius+17*Math.sin(r)+5}">${j+1}</text></g>`
    }).join('')
    el('plot').innerHTML=`<svg viewBox="-170 -170 340 340" text-anchor="middle" aria-label="Learned feature directions">${[.25,.5,.75,1].map(r=>'<circle r="'+r*radius+'" stroke="#393959" fill="none"/>').join('')}<path d="M-155 0H155 M0 -155V155" stroke="#626283" stroke-dasharray="2 5"/>${vectors}<circle r="3" fill="white"/></svg>`
    el('bars').innerHTML=w.map((v,j)=>bar('F'+(j+1),Math.max(0,dot(v,w[selected])+bias[j]),j===selected)).join('')
    el('pick').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selected)))
    el('pause').textContent=playing?'Pause':'Train'
    stats.innerHTML=`<span>Dimensions <b>2</b></span><span>Steps <b>${steps}</b></span><span>Loss <b>${steps?loss.toFixed(5):'—'}</b></span>`
  }
  function reset(){
    w=range(count.selectedIndex+2).map(()=>[Math.random()-.5,Math.random()-.5])
    bias=w.map(()=>0)
    steps=loss=selected=0
    el('pick').innerHTML=w.map((_,j)=>'<button>'+(j+1)+'</button>').join('')
    el('pick').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{selected=j;draw()})
    draw()
  }
  el('plot').onpointerover=e=>{
    const v=(e.target as Element).closest('[data-vector]')
    if(v && selected!==Number(v.getAttribute('data-vector'))){selected=Number(v.getAttribute('data-vector'));draw()}
  }
  el('restart').onclick=count.onchange=reset
  el('pause').onclick=()=>{playing=!playing;draw()}
  sliderInput.oninput=()=>{controls.querySelector('output')!.textContent=sliderInput.value+'%'}
  sliderInput.dispatchEvent(new Event('input'))
  stats.setAttribute('aria-live','off')
  reset()
  setInterval(()=>{
    if(!playing||document.hidden)return
    for(let i=0;i<6;i++)train()
    draw()
  },66)
}

const lab=document.querySelector<HTMLElement>('.lab')!
;[patching,sparse,superposition][Number(lab.dataset.id)]()
