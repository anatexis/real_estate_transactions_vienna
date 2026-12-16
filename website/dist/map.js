'use strict';
// Coordinates are Web Mercator pixels at zoom 17, translated to Vienna.
function createMap(state, actions) {
  const get=id=>document.getElementById(id);
  const el=get('map'), ctx=el.getContext('2d'), tip=get('tip');
  const OX=18300000, OY=11630000, parcelZoom=14.55;
  const tiles=new Map(), locations=new Map(), queue=[];
  let active=0, w=0,h=0,ratio=1, cx=3050,cy=4950,zoom=12, scale=1;
  let markers=[], visible=[], visibleTowers=[], boxes=[], focus=null, hover='', frame=0, wait=0, looking=0;
  let wanted=[], moved=false;
  const roadLabels=Object.entries(streets).sort((a,b)=>b[1][5]-a[1][5] || b[1][0]-a[1][0]);
  const fit=()=>Math.max(11.25,Math.min(13.5,17+Math.log2(Math.max(w/23800,h/19900))));
  const sx=x=>(x-cx)*scale+w/2, sy=y=>(y-cy)*scale+h/2;
  const world=(x,y)=>[cx+(x-w/2)/scale,cy+(y-h/2)/scale];
  const safeHtml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const shade=(rgb,f)=>'rgb('+rgb.map(c=>Math.max(0,Math.min(255,Math.round(c*f)))).join(',')+')';
  const tint=(rgb,t)=>'rgb('+rgb.map(c=>Math.round(c+(255-c)*t)).join(',')+')';

  function bounds(lines) {
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
    for(const line of lines) for(let j=0;j<line.length;j+=2){
      a=Math.min(a,line[j]); b=Math.min(b,line[j+1]);
      c=Math.max(c,line[j]); d=Math.max(d,line[j+1]);
    }
    return [a,b,c,d];
  }
  for(const key of Object.keys(layers)){
    layers[key]=layers[key].map(item=>{
      const lines=+key>=8 ? item : [item];
      return {lines,box:bounds(lines)};
    });
  }
  function intersects(box) {
    return sx(box[0])<w+10 && sx(box[2])>-10 && sy(box[1])<h+10 && sy(box[3])>-10;
  }
  function path(lines) {
    for(const ring of lines) {
      ctx.moveTo(sx(ring[0]),sy(ring[1]));
      for(let j=2;j<ring.length;j+=2) ctx.lineTo(sx(ring[j]),sy(ring[j+1]));
    }
  }
  function paint(layer, color, width=0) {
    ctx.beginPath();
    for(const f of layers[layer]) {
      if(!intersects(f.box)) continue;
      if(!width) ctx.beginPath();
      path(f.lines);
      if(!width){ctx.fillStyle=color;ctx.fill('evenodd');}
    }
    if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
  }
  function reserve(x,y,width,height) {
    if(x<0 || y<0 || x>w || y>h || boxes.some(b=>Math.abs(x-b[0])<(width+b[2])/2 && Math.abs(y-b[1])<(height+b[3])/2)) return false;
    boxes.push([x,y,width,height]); return true;
  }
  function label(text,x,y,font,color,angle=0) {
    ctx.font=font+' Lato, sans-serif';
    const width=ctx.measureText(text).width+8;
    if(!reserve(x,y,width,17+Math.abs(Math.sin(angle)*width))) return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=3.5;ctx.strokeText(text,0,0);
    ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.restore();
  }

  function drawTower(x, y, bw, bh, rgb, highlight) {
    const hw=bw/2, dx=Math.max(3,Math.round(bw*0.36)), dy=Math.max(2,Math.round(bw*0.24));
    const topY=y-bh;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x+dx*0.7, y+1.5, hw+dx*0.8, Math.max(3,dy+1.2), 0, 0, Math.PI*2);
    ctx.fillStyle='rgba(19,47,54,0.22)';
    ctx.fill();
    const grad=ctx.createLinearGradient(0,topY,0,y);
    grad.addColorStop(0,tint(rgb,0.1));
    grad.addColorStop(1,shade(rgb,0.88));
    ctx.fillStyle=highlight?'#123b40':grad;
    ctx.fillRect(x-hw,topY,bw,bh);
    ctx.beginPath();
    ctx.moveTo(x+hw,topY);
    ctx.lineTo(x+hw+dx,topY-dy);
    ctx.lineTo(x+hw+dx,y-dy);
    ctx.lineTo(x+hw,y);
    ctx.closePath();
    ctx.fillStyle=highlight?'#0a2529':shade(rgb,0.68);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x-hw,topY);
    ctx.lineTo(x-hw+dx,topY-dy);
    ctx.lineTo(x+hw+dx,topY-dy);
    ctx.lineTo(x+hw,topY);
    ctx.closePath();
    ctx.fillStyle=highlight?'#266c73':tint(rgb,0.34);
    ctx.fill();
    if(highlight){
      ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.restore();
    return {x1:x-hw-3,y1:topY-dy-4,x2:x+hw+dx+3,y2:y+4,topY:topY-dy};
  }

  function drawBase() {
    ctx.fillStyle='#e9e9e5';ctx.fillRect(0,0,w,h);
    ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
    paint(8,'#d0e6c6');paint(9,'#b5d8b5');paint(10,'#93cbe1');
    paint(6,'#93cbe1',Math.max(1.7,30*scale));
    if(zoom>=12) paint(7,'#c7c7c2',Math.max(.5,scale));
    const k=Math.pow(2,(zoom-12)*.62);
    for(let n=1;n<=5;n++){
      const width=[0,.85,1.3,1.8,2.4,2.9][n]*k;
      if(n>=3)paint(n,n===5?'#e7d2ab':'#d7d7d0',width+1.35);
      paint(n,n===5?'#ffe9b6':'#fff',width);
    }
    for(const [kg,area] of Object.entries(areas)){
      ctx.beginPath();path(area[2]);
      if(+kg===state.kg){ctx.fillStyle='#00797014';ctx.fill('evenodd');}
      ctx.strokeStyle=+kg===state.kg?'#00756d':zoom<parcelZoom?'#57767160':'#57767135';
      ctx.lineWidth=+kg===state.kg?2:1;
      ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);
    }
  }

  function drawOverview() {
    const groups=[];
    const isGrowth=state.priceMetric==='growth';
    const clusterDist=state.viewMode==='bars'?54:66;
    for(const [kg,items] of state.byArea){
      const [x,y]=areas[kg][1], px=sx(x),py=sy(y);
      if(px<-20||py<-20||px>w+20||py>h+20) continue;
      let group=groups.find(g=>Math.hypot(g.x-px,g.y-py)<clusterDist);
      if(!group) {
        group={x:px,y:py,count:0,txCount:0,ids:[],prices:[],sum:0,max:0,earlyPrices:[],latePrices:[]};
        groups.push(group);
      }
      group.ids.push(kg);
      group.count+=items.length;
      const st=state.areaStats.get(kg);
      if(st){
        group.txCount+=st.txCount;
        group.sum+=st.sum;
        if(st.max>group.max)group.max=st.max;
        for(let i=0;i<st.prices.length;i++)group.prices.push(st.prices[i]);
      }
      if(isGrowth){
        const gd=state.growthData.byKg.get(kg);
        if(gd){
          for(let i=0;i<gd.earlyPrices.length;i++)group.earlyPrices.push(gd.earlyPrices[i]);
          for(let i=0;i<gd.latePrices.length;i++)group.latePrices.push(gd.latePrices[i]);
        }
      }
    }
    for(const g of groups){
      g.median=Atlas.median(g.prices);
      g.mean=g.prices.length?g.sum/g.prices.length:0;
      if(isGrowth && g.earlyPrices.length>=3 && g.latePrices.length>=3){
        g.earlyMed=Atlas.median(g.earlyPrices);
        g.lateMed=Atlas.median(g.latePrices);
        g.growthPct=g.earlyMed>0?((g.lateMed-g.earlyMed)/g.earlyMed)*100:null;
      }else{
        g.growthPct=null;
      }
      g.value=isGrowth?g.growthPct:g[state.priceMetric];
    }
    markers=groups;

    if(state.viewMode==='bars'){
      const ordered=groups.slice().sort((a,b)=>a.y-b.y);
      markers=ordered;
      for(const m of ordered){
        const selected=m.ids.includes(state.kg), hot=hover===m;
        const ratioVal=isGrowth?Atlas.growthRatio(m.growthPct):Atlas.priceRatio(m.value);
        const bh=Math.round(14+ratioVal*78)+(hot?6:0);
        const bw=Math.round(12+Math.min(10,Math.sqrt(m.count)/5));
        const rgb=isGrowth?Atlas.growthRgb(m.growthPct):Atlas.priceRgb(m.value);
        m.hitBox=drawTower(m.x,m.y,bw,bh,rgb,hot||selected);
        m.r=bw;
        boxes.push([m.x,m.y-bh/2,bw+8,bh+8]);
        const lbl=isGrowth?(m.growthPct!==null?actions.formatPct(m.growthPct):''):(m.value>0?actions.shortPrice(m.value):'');
        if(lbl)label(lbl,m.x+3,m.hitBox.topY-9,'bold 11.5px',hot||selected?'#003e39':'#132f36');
      }
      for(const m of groups.slice().sort((a,b)=>b.count-a.count)){
        if(m.ids.length===1)label(areas[m.ids[0]][0],m.x,m.y+13,'bold 12px','#354745');
      }
    }else{
      for(const m of groups) {
        const selected=m.ids.includes(state.kg), hot=hover===m;
        const r=24+Math.min(13,Math.sqrt(m.count)/3.4)+(hot?3.5:0);
        m.r=r;m.hitBox=null;
        boxes.push([m.x,m.y,2*r+6,2*r+6]);
        const col=isGrowth?Atlas.growthColor(m.growthPct):Atlas.priceColor(m.value);
        ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);
        ctx.shadowBlur=9;ctx.shadowOffsetY=3;ctx.shadowColor='#172d3955';
        ctx.fillStyle=hot||selected?'#123b40':col;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
        ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='white';
        const mainTxt=isGrowth
          ?(m.growthPct!==null?actions.formatPct(m.growthPct).replace(' %','%'):'–')
          :actions.circlePrice(m.value);
        const subTxt=actions.count(m.count)+'×';
        ctx.font='bold '+(mainTxt.length>=7?9.5:mainTxt.length>=6?10.5:mainTxt.length>=5?11.5:13)+'px Lato, sans-serif';
        ctx.fillText(mainTxt,m.x,m.y-5);
        ctx.fillStyle='rgba(255,255,255,0.88)';
        ctx.font='600 9.5px Lato, sans-serif';
        ctx.fillText(subTxt,m.x,m.y+8.5);
        ctx.restore();
      }
      for(const m of groups.slice().sort((a,b)=>b.count-a.count)){
        if(m.ids.length===1)label(areas[m.ids[0]][0],m.x,m.y+m.r+13,'bold 13px','#354745');
      }
    }
  }

  function parcelValue(item){
    if(!item || !item.sales.length)return 0;
    if(state.priceMetric==='growth')return item.growthPct;
    if(item.sales.length===1)return item.sales[0][1];
    return Atlas.statValue(item.sales.map(s=>s[1]),state.priceMetric);
  }

  function drawTiles() {
    let selected=[];
    const seenKeys=new Set();
    const isGrowth=state.priceMetric==='growth';
    for(const id of wanted){
      const tile=tiles.get(id);
      if(!tile || !tile.shapes || !intersects(tile.box)) continue;
      ctx.save();ctx.beginPath();ctx.rect(sx(tile.x),sy(tile.y),scale*tile.size,scale*tile.size);ctx.clip();
      for(const f of tile.shapes) {
        if(!intersects(f.box))continue;
        const item=state.index.get(f.key);
        const matched=!!item;
        if(matched)visible.push(f);
        const highlight=f.key===state.key || f.key===hover;
        if(!matched && zoom<15.9)continue;
        ctx.beginPath();path(f.rings);
        if(matched) {
          const val=parcelValue(item);
          const hasGrowth=isGrowth && val!==null;
          const fillCol=highlight
            ?'#006a60dc'
            :isGrowth
              ?(hasGrowth?Atlas.growthColor(val,state.viewMode==='bars'?0.64:0.82):'rgba(124,141,145,0.28)')
              :Atlas.priceColor(val,state.viewMode==='bars'?0.56:0.78);
          ctx.fillStyle=fillCol;
          ctx.fill('evenodd');
          if(highlight)selected.push(f);
          if(!seenKeys.has(f.key) && (!isGrowth || hasGrowth || highlight)){
            seenKeys.add(f.key);
            const px=sx((f.box[0]+f.box[2])/2), py=sy((f.box[1]+f.box[3])/2);
            if(px>=-10 && py>=-10 && px<=w+10 && py<=h+90){
              visibleTowers.push({key:f.key,x:px,y:py,val,highlight});
            }
          }
          const isTiny=(f.box[2]-f.box[0])*scale<12 && (f.box[3]-f.box[1])*scale<12;
          ctx.lineWidth=highlight?3.8:isTiny?3.2:hasGrowth?2.5:2.2;
          ctx.strokeStyle=highlight?'#003e39':isGrowth?(hasGrowth?Atlas.growthColor(val,0.98):'#6d7c7e80'):Atlas.priceColor(val,0.98);
        }else{
          ctx.lineWidth=.7;
          ctx.strokeStyle='#5c696857';
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    if(state.viewMode==='bars' && visibleTowers.length){
      let list=visibleTowers;
      if(list.length>280){
        const pinned=list.filter(t=>t.highlight);
        const rest=list.filter(t=>!t.highlight).sort((a,b)=>(b.val||0)-(a.val||0)).slice(0,280);
        list=[...rest,...pinned];
      }
      list.sort((a,b)=>a.y-b.y);
      const bw=Math.max(5,Math.min(11,Math.round((zoom-13.9)*2.4)));
      const drawn=[];
      for(const t of list){
        const rVal=isGrowth?Atlas.growthRatio(t.val):Atlas.priceRatio(t.val);
        const bh=Math.round(8+rVal*66)+(t.highlight?7:0);
        const rgb=isGrowth?Atlas.growthRgb(t.val):Atlas.priceRgb(t.val);
        t.hitBox=drawTower(t.x,t.y,bw,bh,rgb,t.highlight);
        drawn.push(t);
        if(t.highlight){
          const lbl=isGrowth?(t.val!==null?actions.formatPct(t.val):''):(t.val>0?actions.shortPrice(t.val):'');
          if(lbl)label(lbl,t.x+2,t.hitBox.topY-10,'bold 12px','#003e39');
        }
      }
      visibleTowers=drawn;
    }else{
      visibleTowers=[];
    }

    const L=actions.t();
    for(const f of selected){
      const [a,b,c,d]=f.box;
      const item=state.index.get(f.key);
      if(item)label(L.parcelNo+' '+item.number,sx((a+c)/2),sy((b+d)/2)+(state.viewMode==='bars'?14:0),'bold 13.5px','#003e39');
    }
    if(focus){
      const [x,y,name]=focus;
      label(name,sx(x),sy(y)-18,'bold 14.5px','#005d55');
      ctx.beginPath();ctx.arc(sx(x),sy(y),6.5,0,Math.PI*2);ctx.fillStyle='#005d55';ctx.fill();
      ctx.strokeStyle='white';ctx.lineWidth=2.2;ctx.stroke();
    }
  }

  function draw() {
    frame=0;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    markers=[];visible=[];visibleTowers=[];boxes=[];
    drawBase();
    const detail=zoom>=parcelZoom;
    if(detail) drawTiles(); else drawOverview();
    if(zoom>12.95) for(const [name,[length,x,y,u,v,level]] of roadLabels){
      const px=sx((x+u)/2),py=sy((y+v)/2);
      if(px<0||py<0||px>w||py>h||length*scale<name.length*4 || (level<3 && zoom<14.8))continue;
      label(name,px,py,level>2?'bold 13px':'12px','#5a6668',Math.atan((v-y)/(u-x)));
    }
    if(zoom<13.8) {
      label(state.lang==='en'?'D A N U B E':'D O N A U',sx(4410),sy(2050),'bold 13px','#297393',.83);
      label('WIENERWALD',sx(-12500),sy(1500),'bold 14px','#486d52');
    }
    const L=actions.t(), mLbl=L.metricFull[state.priceMetric], bars=state.viewMode==='bars';
    get('legendText').textContent=detail
      ?(bars?L.legendDetailBars(mLbl):L.legendDetailFlat(mLbl))
      :(bars?L.legendOverviewBars(mLbl):L.legendOverviewFlat(mLbl));
    const sym=get('symbol');
    sym.classList.toggle('plot',detail && !bars);
    sym.classList.toggle('circle',!detail && !bars);
    const meters=.796/scale;
    const distance=[5000,2000,1000,500,200,100,50,20,10].find(d=>d/meters<115)||10;
    get('scale').textContent=distance<1000?distance+' m':(distance/1000)+' km';
    get('scale').style.width=distance/meters+'px';
  }
  function refresh(){if(!frame)frame=requestAnimationFrame(draw);}
  function message(text, showRetry=false) {
    get('status').hidden=!text;
    get('statusText').textContent=text;
    get('statusRetry').hidden=!showRetry;
  }
  function retryTiles() {
    for(const [id,t] of tiles)if(t.error)tiles.delete(id);
    if(zoom>=parcelZoom){for(const id of wanted)request(id);report();}
  }
  get('statusRetry').onclick=retryTiles;
  function tileIds(box,z) {
    const size=2**(25-z), ids=[];
    for(let i=Math.floor((box[0]+OX)/size);i<=Math.floor((box[2]+OX)/size);i++)
      for(let j=Math.floor((box[1]+OY)/size);j<=Math.floor((box[3]+OY)/size);j++)
        ids.push([z,i,j].join('/'));
    return ids;
  }
  async function getTile(tile) {
    const base='https://kataster.bev.gv.at/';
    const urls=[base+'tiles/kataster/',base+'at.gv.bev.kataster/tiles/kataster/'];
    if(location.hostname==='localhost'||location.hostname==='127.0.0.1')urls.unshift('/kataster/');
    for(let attempt=0;attempt<2;attempt++){
      if(attempt>0)await new Promise(r=>setTimeout(r,700));
      for(const url of urls) {
        const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),14000);
        try {
          const response=await fetch(url+tile.id+'.pbf',{signal:ctl.signal,credentials:'omit'});
          if(!response.ok)continue;
          let bytes=new Uint8Array(await response.arrayBuffer());
          if(bytes[0]===31 && bytes[1]===139){
            const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
            bytes=new Uint8Array(await new Response(stream).arrayBuffer());
          }
          const data=Atlas.decode(bytes,tile.x,tile.y,tile.size);
          for(const f of data){
            f.box=bounds(f.rings);
            if(state.all.has(f.key))locations.set(f.key,[(f.box[0]+f.box[2])/2,(f.box[1]+f.box[3])/2]);
          }
          return data;
        } catch(e) { /* Try next endpoint or retry once on transient BEV drops. */ }
        finally {clearTimeout(timer);}
      }
    }
    throw Error('Cadastre unavailable');
  }
  function pump() {
    while(queue.length && active<4){
      const tile=queue.shift();
      active++;
      getTile(tile).then(data=>{tile.shapes=data;},()=>{tile.error=Date.now();})
      .finally(()=>{tile.done(); active--;pump();refresh();report();});
    }
  }
  function request(id) {
    const cached=tiles.get(id);
    if(cached && !(cached.error && Date.now()-cached.error>15000))return cached.ready;
    const [z,i,j]=id.split('/').map(Number),size=2**(25-z),x=i*size-OX,y=j*size-OY;
    const tile={id,size,x,y,box:[x,y,x+size,y+size]};
    tile.ready=new Promise(done=>{tile.done=done;});
    if(tiles.size>65)for(const [key,t] of tiles){
      if(!wanted.includes(key)&&(t.shapes||t.error)){tiles.delete(key);break;}
    }
    tiles.set(id,tile);queue.push(tile);pump();return tile.ready;
  }
  function report() {
    if(zoom<parcelZoom || looking)return;
    const L=actions.t();
    const failed=wanted.filter(id=>tiles.get(id)?.error).length;
    const loaded=wanted.filter(id=>tiles.get(id)?.shapes).length;
    if(failed)message(L.statusCadastreFail(loaded>0),true);
    else if(loaded<wanted.length)message(L.statusLoading,false);
    else if(state.key && !locations.has(state.key))message(L.statusNotFound,false);
    else message('',false);
  }
  function view(x,y,z) {
    cx=Math.max(-14000,Math.min(22400,x));cy=Math.max(-10000,Math.min(18300,y));
    zoom=Math.max(11.15,Math.min(19.5,z));scale=2**(zoom-17);
    tip.hidden=true;hover='';refresh();clearTimeout(wait);
    if(zoom<parcelZoom){wanted=[];message('');return;}
    wanted=tileIds([...world(0,0),...world(w,h)],Math.min(16,Math.floor(zoom-1.5)));
    wait=setTimeout(()=>{for(const id of wanted)request(id);report();},150);
  }
  function resize(initial=false) {
    w=el.clientWidth;h=el.clientHeight;ratio=Math.min(window.devicePixelRatio||1,2);
    el.width=w*ratio;el.height=h*ratio;
    view(cx,cy,initial?fit():zoom);
  }
  function home(){looking=0;focus=null;view(3050,4950,fit());}
  function zoomBy(step,x=w/2,y=h/2){
    const p=world(x,y),z=Math.max(11.15,Math.min(19.5,zoom+step)),s=2**(z-17);
    view(p[0]-(x-w/2)/s,p[1]-(y-h/2)/s,z);
  }
  function goArea(kg){looking=0;focus=null;view(...areas[kg][1],15.7);}
  function goStreet(name){const [,x,y,u,v]=streets[name];looking=0;focus=[(x+u)/2,(y+v)/2,name];view(focus[0],focus[1],16.5);}
  async function goPoint(wx,wy,base,plz){
    looking='addr:'+base;
    focus=[wx,wy,base];
    view(wx,wy,17.4);
    const id=tileIds([wx,wy,wx,wy],15)[0];
    await request(id);
    if(looking!=='addr:'+base)return;
    looking=0;
    const tile=tiles.get(id);
    if(tile && tile.shapes){
      for(const f of tile.shapes){
        const r=f.box;
        if(wx>=r[0] && wx<=r[2] && wy>=r[1] && wy<=r[3] && Atlas.inside(f.rings,wx,wy)){
          if(state.index.has(f.key)){
            state.addressByKey.set(f.key,{kind:'exact',base,plz,dist:0});
            actions.parcel(f.key,true);
            return;
          }
        }
      }
    }
    message(actions.t().statusAddrNoData);
    refresh();
  }
  async function locate(item) {
    focus=null;
    const key=item.key;
    if(!locations.has(key)){
      const area=areas[item.kg];
      view(...area[1],15);
      looking=key;message(actions.t().statusSearching);
      const ids=tileIds(bounds(area[2]),13);
      for(const id of ids){
        await request(id);
        if(looking!==key || state.key!==key)return;
        if(locations.has(key)||tiles.get(id)?.error)break;
      }
    }
    looking=0;
    if(locations.has(key)){
      const loc=locations.get(key);
      actions.resolveAddress(key,loc[0],loc[1]);
      view(loc[0],loc[1],17.4);
    }else report();
  }
  function hit(x,y) {
    const [a,b]=world(x,y);
    if(zoom<parcelZoom){
      for(let i=markers.length-1;i>=0;i--){
        const m=markers[i];
        if(m.hitBox){
          if(x>=m.hitBox.x1 && x<=m.hitBox.x2 && y>=m.hitBox.y1 && y<=m.hitBox.y2)return m;
        }else if(Math.hypot(x-m.x,y-m.y)<=m.r+4){
          return m;
        }
      }
      for(const kg of state.byArea.keys())if(Atlas.inside(areas[kg][2],a,b))return +kg;
    } else {
      for(let i=visibleTowers.length-1;i>=0;i--){
        const t=visibleTowers[i];
        if(t.hitBox && x>=t.hitBox.x1 && x<=t.hitBox.x2 && y>=t.hitBox.y1 && y<=t.hitBox.y2)return t.key;
      }
      for(const f of visible){
        const r=f.box;
        if(a>=r[0] && a<=r[2] && b>=r[1] && b<=r[3] && Atlas.inside(f.rings,a,b))return f.key;
      }
    }
    return null;
  }
  function choose(x,y){
    const target=hit(x,y);
    if(!target)return;
    if(typeof target==='string')actions.parcel(target,true);
    else if(typeof target==='number')actions.area(target);
    else if(target.ids.length===1)actions.area(target.ids[0]);
    else {const [a,b]=world(x,y);view(a,b,zoom+1.25);}
  }
  const pointers=new Map();
  let start,drag,pinch;
  function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  el.onpointerdown=e=>{
    if(e.button!==0)return;
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.offsetX,e.offsetY]);start=[e.offsetX,e.offsetY];drag=[cx,cy];
    moved=pointers.size>1;el.style.cursor='grabbing';tip.hidden=true;
    if(moved)pinch=[distance(),zoom];
  };
  el.onpointermove=e=>{
    const x=e.offsetX,y=e.offsetY;
    if(pointers.has(e.pointerId)){
      pointers.set(e.pointerId,[x,y]);
      if(pointers.size>1){view(cx,cy,pinch[1]+Math.log2(Math.max(1,distance())/Math.max(1,pinch[0])));return;}
      if(Math.hypot(x-start[0],y-start[1])>4)moved=true;
      if(moved)view(drag[0]-(x-start[0])/scale,drag[1]-(y-start[1])/scale,zoom);
      return;
    }
    const target=hit(x,y);
    el.style.cursor=target?'pointer':'grab';
    tip.hidden=!target;
    if(hover!==target){hover=target;refresh();}
    if(!target)return;
    const L=actions.t(), isGrowth=state.priceMetric==='growth';
    const item=typeof target==='string'?state.index.get(target):null;
    if(item){
      const cached=state.addressByKey.get(item.key);
      const sub=(cached && (cached.kind==='exact'||cached.kind==='near'))?actions.formatAddress(cached).label:L.clickForDetails;
      const growthLine=item.growthPct!==null && item.firstSale && item.lastSale
        ?'<small>'+safeHtml(item.firstSale[0]+' → '+item.lastSale[0]+': '+actions.shortPrice(item.firstSale[1])+' → '+actions.shortPrice(item.lastSale[1])+' ('+actions.formatPct(item.growthPct)+')')+'</small>'
        :'';
      tip.innerHTML='<strong>'+safeHtml(areas[item.kg][0]+' · '+L.parcelNo+' '+item.number)+'</strong>'+
        '<small>'+safeHtml(item.sales[0][0]+' · '+actions.price(item.sales[0][1])+(item.sales.length>1?' ('+item.sales.length+'×)':''))+'</small>'+
        growthLine+'<small>'+safeHtml(sub)+'</small>';
    }else if(typeof target==='number'){
      const st=state.areaStats.get(target), gd=state.growthData.byKg.get(target);
      const gLine=isGrowth && gd && state.growthData.windows
        ?'<small>'+safeHtml(state.growthData.windows.earlyFrom+'–'+state.growthData.windows.earlyTo+': '+actions.shortPrice(gd.earlyMedian)+' → '+state.growthData.windows.lateFrom+'–'+state.growthData.windows.lateTo+': '+actions.shortPrice(gd.lateMedian)+' ('+actions.formatPct(gd.growthPct)+')')+'</small>'
        :'';
      tip.innerHTML='<strong>'+safeHtml(areas[target][0])+'</strong>'+gLine+
        (st?'<small>'+safeHtml(actions.count(st.parcels)+' '+L.parcels+
          (st.median?' · '+L.metric.median+' '+actions.shortPrice(st.median):'')+
          (st.mean?' · '+L.metric.mean+' '+actions.shortPrice(st.mean):'')+
          (st.max?' · '+L.metric.max+' '+actions.shortPrice(st.max):''))+'</small>':'');
    }else{
      const titleText=target.ids.map(k=>areas[k][0]).slice(0,3).join(' · ')+(target.ids.length>3?' +'+(target.ids.length-3):'');
      const gLine=isGrowth && target.growthPct!==null && state.growthData.windows
        ?'<small>'+safeHtml(state.growthData.windows.earlyFrom+'–'+state.growthData.windows.earlyTo+': '+actions.shortPrice(target.earlyMed)+' → '+state.growthData.windows.lateFrom+'–'+state.growthData.windows.lateTo+': '+actions.shortPrice(target.lateMed)+' ('+actions.formatPct(target.growthPct)+')')+'</small>'
        :'';
      tip.innerHTML='<strong>'+safeHtml(titleText)+'</strong>'+gLine+
        '<small>'+safeHtml(actions.count(target.count)+' '+L.parcels+' ('+actions.count(target.txCount)+' '+L.records+')')+'</small>'+
        '<small>'+safeHtml(
          (target.median?L.metric.median+' '+actions.shortPrice(target.median):'')+
          (target.mean?' · '+L.metric.mean+' '+actions.shortPrice(target.mean):'')+
          (target.max?' · '+L.metric.max+' '+actions.shortPrice(target.max):''))+'</small>';
    }
    tip.style.left=Math.max(8,Math.min(w-tip.offsetWidth-8,x+15))+'px';
    tip.style.top=Math.max(8,Math.min(h-tip.offsetHeight-8,y+18))+'px';
  };
  el.onpointerup=el.onpointercancel=e=>{
    pointers.delete(e.pointerId);el.style.cursor='grab';
    if(!moved && e.type==='pointerup')choose(e.offsetX,e.offsetY);
    if(pointers.size){start=[...pointers.values()][0];drag=[cx,cy];}
  };
  el.onpointerleave=()=>{hover='';tip.hidden=true;refresh();};
  el.addEventListener('wheel',e=>{e.preventDefault();zoomBy(-Math.sign(e.deltaY)*.45,e.offsetX,e.offsetY);},{passive:false});
  el.onkeydown=e=>{
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(d)view(cx+d[0]*110/scale,cy+d[1]*110/scale,zoom);
    else if(e.key==='+'||e.key==='-')zoomBy(e.key==='+'?1:-1);else return;
    e.preventDefault();
  };
  get('plus').onclick=()=>zoomBy(1);
  get('minus').onclick=()=>zoomBy(-1);
  get('home').onclick=actions.home;
  window.addEventListener('resize',()=>resize());
  window.addEventListener('online',()=>{for(const [id,t] of tiles)if(t.error)tiles.delete(id);view(cx,cy,zoom);});
  resize(true);
  return {home,goArea,goStreet,goPoint,locate,getLocation:k=>locations.get(k)||null,refresh,cancel:()=>{looking=0;report();}};
}
