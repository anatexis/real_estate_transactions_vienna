'use strict';
// Coordinates are Web Mercator pixels at zoom 17, translated to Vienna.
function createMap(state, actions) {
  const get=id=>document.getElementById(id);
  const el=get('map'), ctx=el.getContext('2d'), tip=get('tip');
  const OX=18300000, OY=11630000, parcelZoom=14.55;
  const tiles=new Map(), locations=new Map(), cadastrePieces=new Map(), queue=[];
  let active=0, w=0,h=0,ratio=1, cx=3050,cy=4950,zoom=12, scale=1;
  let markers=[], visible=[], visibleTowers=[], overlayHits=[], boxes=[], focus=null, hover='', frame=0, wait=0, looking=0;
  let wanted=[], moved=false;
  const UBAHN_COL={1:'#e20a16',2:'#a862a4',3:'#ee7d00',4:'#009640',5:'#00a6a0',6:'#9d6930'};
  let tr=null, cxData=null, ubahnStopCache={cutoff:-1,list:[]};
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
  function ingestTransit(){
    if(!window.transit || tr)return;
    const raw=window.transit;
    tr={
      ubahnLines:(raw.ubahnLines||[]).map(([line,year,pts])=>({line,year,pts,box:bounds([pts])})),
      ubahnStops:raw.ubahnStops||[],
      ubahnPlan:(raw.ubahnPlan||[]).map(([line,name,phase,pts])=>({line,name,phase,pts,box:bounds([pts])})),
      sbahnLines:(raw.sbahnLines||[]).map(pts=>({pts,box:bounds([pts])})),
      sbahnStops:raw.sbahnStops||[],
      tramLines:(raw.tramLines||[]).map(([kind,pts])=>({kind,pts,box:bounds([pts])})),
      tramStops:raw.tramStops||[],
      busLines:(raw.busLines||[]).map(pts=>({pts,box:bounds([pts])})),
      busStops:raw.busStops||[]
    };
  }
  function ingestContext(){
    if(!window.contextLayers || cxData)return;
    const raw=window.contextLayers;
    cxData={
      districts:(raw.districts||[]).map(([nr,name,lx,ly,rings])=>({nr,name,lx,ly,rings,box:bounds(rings)})),
      protected:(raw.protected||[]).map(([name,rings])=>({name,rings,box:bounds(rings)})),
      municipal:(raw.municipal||[]).map(([name,year,units,rings])=>({name,year,units,rings,box:bounds(rings)})),
      bike:(raw.bike||[]).map(([kind,pts])=>({kind,pts,box:bounds([pts])})),
      pois:raw.pois||{school:[],uni:[],hospital:[],market:[]}
    };
  }
  ingestTransit();
  ingestContext();
  function activeUbahnStations(cutoff){
    if(!tr)return [];
    if(ubahnStopCache.cutoff===cutoff)return ubahnStopCache.list;
    const byName=new Map();
    for(const [x,y,line,year,name] of tr.ubahnStops){
      if(year>cutoff)continue;
      let list=byName.get(name);
      if(!list){list=[];byName.set(name,list);}
      let st=list.find(g=>Math.hypot(g.sx/g.n-x,g.sy/g.n-y)<260);
      if(!st){st={name,sx:0,sy:0,n:0,lines:[],years:{},minYear:year};list.push(st);}
      st.sx+=x;st.sy+=y;st.n++;
      if(!st.lines.includes(line))st.lines.push(line);
      st.years[line]=Math.min(st.years[line]||9999,year);
      if(year<st.minYear)st.minYear=year;
    }
    const merged=[];
    for(const list of byName.values()){
      for(const st of list){
        st.lines.sort((a,b)=>a-b);
        merged.push({x:st.sx/st.n,y:st.sy/st.n,name:st.name,lines:st.lines,years:st.years,minYear:st.minYear});
      }
    }
    // Sort interchanges first so label collision gives them priority
    merged.sort((a,b)=>b.lines.length-a.lines.length || a.minYear-b.minYear);
    ubahnStopCache={cutoff,list:merged};
    return merged;
  }
  function strokePolyline(pts){
    ctx.moveTo(sx(pts[0]),sy(pts[1]));
    for(let j=2;j<pts.length;j+=2)ctx.lineTo(sx(pts[j]),sy(pts[j+1]));
  }
  function drawOverlaysUnder(){
    const ly=state.layers||{};
    if(cxData){
      if(ly.protected){
        ctx.save();
        ctx.fillStyle='rgba(142,68,173,0.14)';
        ctx.strokeStyle='rgba(125,60,152,0.72)';
        ctx.lineWidth=zoom>=14?1.6:1.1;
        ctx.setLineDash([3,3]);
        for(const f of cxData.protected){
          if(!intersects(f.box))continue;
          ctx.beginPath();path(f.rings);ctx.fill('evenodd');ctx.stroke();
        }
        ctx.restore();
      }
      if(ly.municipal){
        ctx.save();
        ctx.fillStyle='rgba(211,84,65,0.22)';
        ctx.strokeStyle='rgba(184,66,50,0.82)';
        ctx.lineWidth=zoom>=14.5?1.5:1;
        for(const f of cxData.municipal){
          if(!intersects(f.box))continue;
          ctx.beginPath();path(f.rings);ctx.fill('evenodd');ctx.stroke();
        }
        ctx.restore();
      }
      if(ly.districts){
        ctx.save();
        ctx.strokeStyle='rgba(59,66,112,0.82)';
        ctx.lineWidth=zoom>=14?2.6:2;
        ctx.setLineDash([7,5]);
        for(const d of cxData.districts){
          if(!intersects(d.box))continue;
          ctx.beginPath();path(d.rings);ctx.stroke();
        }
        ctx.restore();
      }
      if(ly.bike){
        ctx.save();
        if(zoom>=12.8){
          ctx.beginPath();
          for(const b of cxData.bike)if(b.kind===0 && intersects(b.box))strokePolyline(b.pts);
          ctx.strokeStyle='rgba(38,166,154,0.65)';ctx.lineWidth=zoom>=14.5?1.7:1.1;ctx.stroke();
        }
        ctx.beginPath();
        for(const b of cxData.bike)if(b.kind===1 && intersects(b.box))strokePolyline(b.pts);
        ctx.strokeStyle='rgba(0,137,123,0.86)';ctx.lineWidth=zoom>=14.5?2.5:1.6;ctx.stroke();
        ctx.restore();
      }
    }
    if(!tr)return;
    if(ly.bus){
      ctx.save();ctx.beginPath();
      for(const s of tr.busLines)if(intersects(s.box))strokePolyline(s.pts);
      ctx.strokeStyle=zoom>=13.5?'rgba(59,109,140,0.68)':'rgba(59,109,140,0.45)';
      ctx.lineWidth=zoom>=14.5?2.1:zoom>=13?1.5:1.05;
      ctx.stroke();ctx.restore();
    }
    if(ly.tram){
      ctx.save();
      ctx.beginPath();
      for(const s of tr.tramLines)if(s.kind===1 && intersects(s.box))strokePolyline(s.pts);
      ctx.strokeStyle='rgba(200,16,46,0.76)';ctx.lineWidth=zoom>=14.5?2.5:zoom>=13?1.9:1.35;ctx.stroke();
      ctx.beginPath();
      for(const s of tr.tramLines)if(s.kind===6 && intersects(s.box))strokePolyline(s.pts);
      ctx.strokeStyle='rgba(0,82,155,0.85)';ctx.lineWidth=zoom>=14.5?2.8:2;ctx.stroke();
      ctx.restore();
    }
    if(ly.sbahn){
      ctx.save();ctx.beginPath();
      for(const s of tr.sbahnLines)if(intersects(s.box))strokePolyline(s.pts);
      const sw=zoom>=14.5?3.3:zoom>=13?2.6:2;
      ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=sw+2.2;ctx.stroke();
      ctx.strokeStyle='#0065b3';ctx.lineWidth=sw;ctx.stroke();
      ctx.restore();
    }
    if(ly.ubahn){
      const cutoff=ly.ubahnTimeSync?state.to:9999;
      const uw=zoom>=14.5?4.4:zoom>=13?3.6:2.8;
      ctx.save();
      for(const lineNum of [1,2,3,4,6]){
        ctx.beginPath();
        let any=false;
        for(const s of tr.ubahnLines){
          if(s.line!==lineNum || s.year>cutoff || !intersects(s.box))continue;
          strokePolyline(s.pts);any=true;
        }
        if(!any)continue;
        ctx.strokeStyle='rgba(255,255,255,0.92)';ctx.lineWidth=uw+2.6;ctx.stroke();
        ctx.strokeStyle=UBAHN_COL[lineNum];ctx.lineWidth=uw;ctx.stroke();
      }
      ctx.restore();
    }
    if(ly.ubahn && ly.ubahnPlan){
      const uw=zoom>=14.5?3.8:2.8;
      ctx.save();
      for(const s of tr.ubahnPlan){
        if(!intersects(s.box))continue;
        ctx.beginPath();strokePolyline(s.pts);
        ctx.setLineDash([]);ctx.strokeStyle='rgba(255,255,255,0.82)';ctx.lineWidth=uw+2.2;ctx.stroke();
        ctx.setLineDash([7,6]);ctx.strokeStyle=UBAHN_COL[s.line]||'#00a6a0';ctx.lineWidth=uw;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawOverlaysOver(){
    const ly=state.layers||{};
    if(tr){
      if(ly.bus && zoom>=14.6){
        const r=zoom>=16?4:3.1;
        ctx.save();
        for(const [x,y,name,lines] of tr.busStops){
          const px=sx(x),py=sy(y);
          if(px<-10||py<-10||px>w+10||py>h+10)continue;
          ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);
          ctx.fillStyle='#3b6d8c';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.stroke();
          overlayHits.push({x:px,y:py,r:r+3,kind:'bus',name,lines});
          if(zoom>=16.3)label(name,px,py-r-7,'10.5px','#36586e');
        }
        ctx.restore();
      }
      if(ly.tram && zoom>=13.8){
        const r=zoom>=15.5?4.5:3.4;
        ctx.save();
        for(const [x,y,name,lines] of tr.tramStops){
          const px=sx(x),py=sy(y);
          if(px<-10||py<-10||px>w+10||py>h+10)continue;
          ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);
          ctx.fillStyle='#c8102e';ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle='#fff';ctx.stroke();
          overlayHits.push({x:px,y:py,r:r+3,kind:'tram',name,lines});
          if(zoom>=15.6)label(name,px,py-r-7,'11px','#8f182a');
        }
        ctx.restore();
      }
      if(ly.sbahn && zoom>=11.6){
        const r=zoom>=14?6.8:5.2;
        const vis=[];
        ctx.save();
        for(const [x,y,name,lines] of tr.sbahnStops){
          const px=sx(x),py=sy(y);
          if(px<-12||py<-12||px>w+12||py>h+12)continue;
          ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);
          ctx.fillStyle='#0065b3';ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#fff';ctx.stroke();
          if(r>=5.2){
            ctx.fillStyle='#fff';ctx.font='bold '+(r>=6.5?9:7.5)+'px Lato, sans-serif';
            ctx.fillText('S',px,py+0.5);
          }
          overlayHits.push({x:px,y:py,r:r+3,kind:'sbahn',name,lines});
          vis.push([name,px,py]);
        }
        ctx.restore();
        if(zoom>=12.5)for(const [name,px,py] of vis)label(name,px,py-r-8,'bold 11px','#004982');
      }
      if(ly.ubahn){
        const cutoff=ly.ubahnTimeSync?state.to:9999;
        const stops=activeUbahnStations(cutoff);
        const vis=[];
        ctx.save();
        for(const st of stops){
          const px=sx(st.x),py=sy(st.y);
          if(px<-12||py<-12||px>w+12||py>h+12)continue;
          const multi=st.lines.length>1;
          const r=multi?(zoom>=14?7.2:5.5):(zoom>=14?5.6:4.1);
          if(multi){
            ctx.beginPath();ctx.arc(px,py,r+1.5,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
            const step=(Math.PI*2)/st.lines.length;
            for(let i=0;i<st.lines.length;i++){
              ctx.beginPath();ctx.moveTo(px,py);
              ctx.arc(px,py,r,-Math.PI/2+i*step,-Math.PI/2+(i+1)*step);
              ctx.closePath();ctx.fillStyle=UBAHN_COL[st.lines[i]]||'#132f36';ctx.fill();
            }
            ctx.beginPath();ctx.arc(px,py,r*0.38,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
            ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.lineWidth=1.4;ctx.strokeStyle='#132f36';ctx.stroke();
          }else{
            ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);
            ctx.fillStyle=UBAHN_COL[st.lines[0]]||'#132f36';ctx.fill();
            ctx.lineWidth=1.8;ctx.strokeStyle='#fff';ctx.stroke();
          }
          overlayHits.push({x:px,y:py,r:r+4,kind:'ubahn',name:st.name,lines:st.lines,years:st.years,minYear:st.minYear});
          vis.push([st.name,px,py,r,multi]);
        }
        ctx.restore();
        for(const [name,px,py,r,multi] of vis){
          if(zoom>=(multi?12.2:13.0))label(name,px,py-r-8,(multi?'bold 11.5px':'bold 10.5px'),'#132f36');
        }
      }
    }
    if(cxData){
      const poiSpecs=[
        ['poiMarket','market','#d97706',0,12.5],
        ['poiHospital','hospital','#dc2626',0,12.5],
        ['poiUni','uni','#4f46e5',11.8,13.5],
        ['poiSchool','school','#0284c7',13.4,15.2]
      ];
      for(const [flag,pkey,col,minZ,lblZ] of poiSpecs){
        if(!ly[flag] || zoom<minZ)continue;
        const pts=cxData.pois[pkey]||[];
        const r=pkey==='hospital'||pkey==='market'?(zoom>=14?6.8:5.4):(zoom>=14.5?5.2:4);
        ctx.save();
        for(const [x,y,name,sub] of pts){
          const px=sx(x),py=sy(y);
          if(px<-12||py<-12||px>w+12||py>h+12)continue;
          ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);
          ctx.fillStyle=col;ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#fff';ctx.stroke();
          if(pkey==='hospital'){
            const s=r*0.52;
            ctx.beginPath();ctx.moveTo(px-s,py);ctx.lineTo(px+s,py);ctx.moveTo(px,py-s);ctx.lineTo(px,py+s);
            ctx.strokeStyle='#fff';ctx.lineWidth=1.7;ctx.stroke();
          }
          overlayHits.push({x:px,y:py,r:r+3.5,kind:pkey,name,sub});
          if(zoom>=lblZ)label(name,px,py-r-8,'bold 10.5px',col);
        }
        ctx.restore();
      }
      if(ly.districts && zoom<15.6){
        for(const d of cxData.districts){
          if(!intersects(d.box))continue;
          const px=sx(d.lx),py=sy(d.ly);
          label(d.nr+'. '+d.name,px,py,'bold 12.5px','#2f3660');
        }
      }
    }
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
    const isSqm=state.priceMetric==='sqm';
    const clusterDist=state.viewMode==='bars'?54:66;
    for(const [kg,items] of state.byArea){
      const [x,y]=areas[kg][1], px=sx(x),py=sy(y);
      if(px<-20||py<-20||px>w+20||py>h+20) continue;
      let group=groups.find(g=>Math.hypot(g.x-px,g.y-py)<clusterDist);
      if(!group) {
        group={x:px,y:py,count:0,txCount:0,ids:[],prices:[],sqmPrices:[],sum:0,max:0,earlyPrices:[],latePrices:[]};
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
        if(st.sqmPrices)for(let i=0;i<st.sqmPrices.length;i++)group.sqmPrices.push(st.sqmPrices[i]);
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
      g.sqm=Atlas.median(g.sqmPrices);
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
        const ratioVal=isGrowth?Atlas.growthRatio(m.growthPct):isSqm?Atlas.sqmRatio(m.value):Atlas.priceRatio(m.value);
        const bh=Math.round(14+ratioVal*78)+(hot?6:0);
        const bw=Math.round(12+Math.min(10,Math.sqrt(m.count)/5));
        const rgb=isGrowth?Atlas.growthRgb(m.growthPct):isSqm?Atlas.sqmRgb(m.value):Atlas.priceRgb(m.value);
        m.hitBox=drawTower(m.x,m.y,bw,bh,rgb,hot||selected);
        m.r=bw;
        boxes.push([m.x,m.y-bh/2,bw+8,bh+8]);
        const lbl=isGrowth
          ?(m.growthPct!==null?actions.formatPct(m.growthPct):'')
          :isSqm
            ?(m.value>0?actions.shortSqm(m.value):'')
            :(m.value>0?actions.shortPrice(m.value):'');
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
        const col=isGrowth?Atlas.growthColor(m.growthPct):isSqm?Atlas.sqmColor(m.value):Atlas.priceColor(m.value);
        ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,r,0,Math.PI*2);
        ctx.shadowBlur=9;ctx.shadowOffsetY=3;ctx.shadowColor='#172d3955';
        ctx.fillStyle=hot||selected?'#123b40':col;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
        ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='white';
        const mainTxt=isGrowth
          ?(m.growthPct!==null?actions.formatPct(m.growthPct).replace(' %','%'):'–')
          :isSqm
            ?actions.circleSqm(m.value)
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
    if(state.priceMetric==='sqm'){
      const vals=item.sales.filter(s=>s[1]>0 && s[4]>0).map(s=>s[1]/s[4]);
      return vals.length?Atlas.median(vals):0;
    }
    if(item.sales.length===1)return item.sales[0][1];
    return Atlas.statValue(item.sales.map(s=>s[1]),state.priceMetric);
  }

  function drawTiles() {
    let selected=[];
    const seenKeys=new Set();
    const isGrowth=state.priceMetric==='growth';
    const isSqm=state.priceMetric==='sqm';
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
              :isSqm
                ?Atlas.sqmColor(val,state.viewMode==='bars'?0.56:0.78)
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
          ctx.strokeStyle=highlight?'#003e39':isGrowth?(hasGrowth?Atlas.growthColor(val,0.98):'#6d7c7e80'):isSqm?Atlas.sqmColor(val,0.98):Atlas.priceColor(val,0.98);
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
        const rVal=isGrowth?Atlas.growthRatio(t.val):isSqm?Atlas.sqmRatio(t.val):Atlas.priceRatio(t.val);
        const bh=Math.round(8+rVal*66)+(t.highlight?7:0);
        const rgb=isGrowth?Atlas.growthRgb(t.val):isSqm?Atlas.sqmRgb(t.val):Atlas.priceRgb(t.val);
        t.hitBox=drawTower(t.x,t.y,bw,bh,rgb,t.highlight);
        drawn.push(t);
        if(t.highlight){
          const lbl=isGrowth
            ?(t.val!==null?actions.formatPct(t.val):'')
            :isSqm
              ?(t.val>0?actions.shortSqm(t.val):'')
              :(t.val>0?actions.shortPrice(t.val):'');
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
    markers=[];visible=[];visibleTowers=[];overlayHits=[];boxes=[];
    drawBase();
    drawOverlaysUnder();
    const detail=zoom>=parcelZoom;
    if(detail) drawTiles(); else drawOverview();
    drawOverlaysOver();
    if(zoom>12.95) for(const [name,[length,x,y,u,v,level]] of roadLabels){
      const px=sx((x+u)/2),py=sy((y+v)/2);
      if(px<0||py<0||px>w||py>h||length*scale<name.length*(zoom>=15.2?2.6:4) || (level<3 && zoom<14.4))continue;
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
          const tileZ=Number(tile.id.split('/')[0])||0;
          const tileSum=new Map();
          for(const f of data){
            f.box=bounds(f.rings);
            if(state.all.has(f.key)){
              locations.set(f.key,[(f.box[0]+f.box[2])/2,(f.box[1]+f.box[3])/2]);
              tileSum.set(f.key,(tileSum.get(f.key)||0)+Atlas.polygonAreaM2(f.rings));
            }
          }
          let touchedSelected=false;
          for(const [k,areaM2] of tileSum){
            if(!(areaM2>0))continue;
            let mapByTile=cadastrePieces.get(k);
            if(!mapByTile){mapByTile=new Map();cadastrePieces.set(k,mapByTile);}
            mapByTile.set(tile.id,{z:tileZ,area:areaM2});
            if(k===state.key)touchedSelected=true;
          }
          if(touchedSelected && actions.onCadastreReady)actions.onCadastreReady();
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
      .finally(()=>{tile.done(); active--;pump();refresh();report();if(state.key && actions.onCadastreReady && wanted.length && wanted.every(id=>tiles.get(id)?.shapes))actions.onCadastreReady();});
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
    // BEV serves gst parcel polygons only at tile zoom 14..16 (z=13 only has borders)
    wanted=tileIds([...world(0,0),...world(w,h)],Math.max(14,Math.min(16,Math.floor(zoom-1.5))));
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
  async function locate(item, hintLoc=null) {
    focus=null;
    const key=item.key;
    if(!locations.has(key) && hintLoc && Number.isFinite(hintLoc[0]) && Number.isFinite(hintLoc[1])){
      looking=key;message(actions.t().statusSearching);
      view(hintLoc[0],hintLoc[1],17.4);
      actions.resolveAddress(key,hintLoc[0],hintLoc[1]);
      const nearIds=tileIds([hintLoc[0]-120,hintLoc[1]-120,hintLoc[0]+120,hintLoc[1]+120],15);
      await Promise.all(nearIds.map(id=>request(id)));
      if(looking!==key || state.key!==key)return;
    }
    if(!locations.has(key)){
      const area=areas[item.kg];
      view(...area[1],15.2);
      looking=key;message(actions.t().statusSearching);
      const ids=tileIds(bounds(area[2]),14);
      const sz=2**(25-14), ax=area[1][0], ay=area[1][1];
      ids.sort((a,b)=>{
        const [,ai,aj]=a.split('/').map(Number), [,bi,bj]=b.split('/').map(Number);
        const da=Math.hypot((ai+0.5)*sz-OX-ax,(aj+0.5)*sz-OY-ay);
        const db=Math.hypot((bi+0.5)*sz-OX-ax,(bj+0.5)*sz-OY-ay);
        return da-db;
      });
      for(let i=0;i<ids.length;i+=4){
        const batch=ids.slice(i,i+4);
        await Promise.all(batch.map(id=>request(id)));
        if(looking!==key || state.key!==key)return;
        if(locations.has(key))break;
      }
    }
    looking=0;
    if(locations.has(key)){
      const loc=locations.get(key);
      actions.resolveAddress(key,loc[0],loc[1]);
      if(actions.onLocated)actions.onLocated(key,loc);
      view(loc[0],loc[1],17.4);
    }else report();
  }
  function hitForeground(x,y) {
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
  function hitOverlay(x,y) {
    for(let i=overlayHits.length-1;i>=0;i--){
      const h=overlayHits[i];
      if(Math.hypot(x-h.x,y-h.y)<=h.r)return {overlay:h.kind,data:h};
    }
    if(cxData && zoom>=13.2){
      const [a,b]=world(x,y);
      const ly=state.layers||{};
      if(ly.municipal){
        for(const f of cxData.municipal){
          const r=f.box;
          if(a>=r[0] && a<=r[2] && b>=r[1] && b<=r[3] && Atlas.inside(f.rings,a,b))return {overlay:'municipal',data:f};
        }
      }
      if(ly.protected){
        for(const f of cxData.protected){
          const r=f.box;
          if(a>=r[0] && a<=r[2] && b>=r[1] && b<=r[3] && Atlas.inside(f.rings,a,b))return {overlay:'protected',data:f};
        }
      }
    }
    return null;
  }
  function hit(x,y) {
    const fg=hitForeground(x,y);
    if(fg)return fg;
    if(zoom<parcelZoom){
      const [a,b]=world(x,y);
      for(const kg of state.byArea.keys())if(Atlas.inside(areas[kg][2],a,b))return +kg;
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
    const fg=hitForeground(x,y);
    const ov=fg?null:hitOverlay(x,y);
    const target=fg||(ov?null:hit(x,y));
    const activeTarget=fg||ov||target;
    el.style.cursor=fg||target?'pointer':ov?'help':'grab';
    tip.hidden=!activeTarget;
    const hoverKey=ov?'':(fg||target||'');
    if(hover!==hoverKey){hover=hoverKey;refresh();}
    if(!activeTarget)return;
    const L=actions.t(), isGrowth=state.priceMetric==='growth';
    if(ov){
      const d=ov.data;
      if(ov.overlay==='ubahn'){
        const parts=d.lines.map(n=>'U'+n+(d.years[n]?' ('+d.years[n]+')':'')).join(' · ');
        tip.innerHTML='<strong>'+safeHtml(d.lines.map(n=>'U'+n).join(' / ')+' · '+d.name)+'</strong>'+
          '<small>'+safeHtml(L.tipOpened+': '+parts)+'</small>';
      }else if(ov.overlay==='sbahn'){
        tip.innerHTML='<strong>'+safeHtml(L.tipSbahn+' · '+d.name)+'</strong>'+
          (d.lines?'<small>'+safeHtml(d.lines)+'</small>':'');
      }else if(ov.overlay==='tram'){
        tip.innerHTML='<strong>'+safeHtml(L.tipTram+' · '+d.name)+'</strong>'+
          (d.lines?'<small>'+safeHtml(d.lines)+'</small>':'');
      }else if(ov.overlay==='bus'){
        tip.innerHTML='<strong>'+safeHtml(L.tipBus+' · '+d.name)+'</strong>'+
          (d.lines?'<small>'+safeHtml(d.lines)+'</small>':'');
      }else if(ov.overlay==='municipal'){
        const meta=[d.year?L.tipBuilt+' '+d.year:'',d.units?actions.count(d.units)+' '+L.tipUnits:''].filter(Boolean).join(' · ');
        tip.innerHTML='<strong>'+safeHtml(L.tipMunicipal+' · '+d.name)+'</strong>'+
          (meta?'<small>'+safeHtml(meta)+'</small>':'');
      }else if(ov.overlay==='protected'){
        tip.innerHTML='<strong>'+safeHtml(L.tipProtected)+'</strong>'+
          (d.name?'<small>'+safeHtml(d.name)+'</small>':'');
      }else{
        const kindLbl={market:L.tipMarket,hospital:L.tipHospital,uni:L.tipUni,school:L.tipSchool}[ov.overlay]||'';
        tip.innerHTML='<strong>'+safeHtml(d.name)+'</strong>'+
          '<small>'+safeHtml([kindLbl,d.sub].filter(Boolean).join(' · '))+'</small>';
      }
      tip.style.left=Math.max(8,Math.min(w-tip.offsetWidth-8,x+15))+'px';
      tip.style.top=Math.max(8,Math.min(h-tip.offsetHeight-8,y+18))+'px';
      return;
    }
    const item=typeof target==='string'?state.index.get(target):null;
    if(item){
      const cached=state.addressByKey.get(item.key);
      const sub=(cached && (cached.kind==='exact'||cached.kind==='near'))?actions.formatAddress(cached).label:L.clickForDetails;
      const topSale=item.sales[0];
      const sqm=topSale[4]||0;
      const sqmPart=sqm>0?(' · '+actions.formatSqm(sqm)+(topSale[1]>0?' ('+actions.formatPerSqm(topSale[1]/sqm)+')':'')):'';
      const growthLine=item.growthPct!==null && item.firstSale && item.lastSale
        ?'<small>'+safeHtml(item.firstSale[0]+' → '+item.lastSale[0]+': '+actions.shortPrice(item.firstSale[1])+' → '+actions.shortPrice(item.lastSale[1])+' ('+actions.formatPct(item.growthPct)+')')+'</small>'
        :'';
      tip.innerHTML='<strong>'+safeHtml(areas[item.kg][0]+' · '+L.parcelNo+' '+item.number)+'</strong>'+
        '<small>'+safeHtml(topSale[0]+' · '+actions.price(topSale[1])+sqmPart+(item.sales.length>1?' ('+item.sales.length+'×)':''))+'</small>'+
        growthLine+'<small>'+safeHtml(sub)+'</small>';
    }else if(typeof target==='number'){
      const st=state.areaStats.get(target), gd=state.growthData.byKg.get(target);
      const gLine=isGrowth && gd && state.growthData.windows
        ?'<small>'+safeHtml(state.growthData.windows.earlyFrom+'–'+state.growthData.windows.earlyTo+': '+actions.shortPrice(gd.earlyMedian)+' → '+state.growthData.windows.lateFrom+'–'+state.growthData.windows.lateTo+': '+actions.shortPrice(gd.lateMedian)+' ('+actions.formatPct(gd.growthPct)+')')+'</small>'
        :'';
      tip.innerHTML='<strong>'+safeHtml(areas[target][0])+'</strong>'+gLine+
        (st?'<small>'+safeHtml(actions.count(st.parcels)+' '+L.parcels+
          (st.median?' · '+L.metric.median+' '+actions.shortPrice(st.median):'')+
          (st.sqm?' · '+actions.shortSqm(st.sqm):'')+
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
          (target.sqm?' · '+actions.shortSqm(target.sqm):'')+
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
  function getCadastreArea(key){
    const mapByTile=cadastrePieces.get(key);
    if(!mapByTile || !mapByTile.size)return 0;
    let maxZ=-1;
    for(const entry of mapByTile.values())if(entry.z>maxZ)maxZ=entry.z;
    let total=0;
    for(const entry of mapByTile.values())if(entry.z===maxZ)total+=entry.area;
    return Math.round(total);
  }
  function isCadastreSettled(key){
    if(!(getCadastreArea(key)>0))return false;
    return wanted.length>0 && wanted.every(id=>tiles.get(id)?.shapes);
  }
  resize(true);
  return {home,goArea,goStreet,goPoint,locate,getLocation:k=>locations.get(k)||null,getCadastreArea,isCadastreSettled,refresh,ingestContext,cancel:()=>{looking=0;report();}};
}
