const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = {window:{},TextDecoder};
for (const name of ['areas','prices','core']) vm.runInNewContext(fs.readFileSync('dist/'+name+'.js','utf8'),context);
const {sales,areas,Atlas} = context.window;
test('public input joins every KG, retaining exact identifiers and repeated observations',()=>{
  const all=Atlas.index(sales,1973,2024);
  assert.equal(all.size,44243);
  assert.equal(new Set([...all.values()].map(item=>item.kg)).size,88);
  for(const entry of all.values()) assert.ok(areas[entry.kg]);
  assert.equal([...all.values()].reduce((s,r)=>s+r.sales.length,0),59842);
  const a=Atlas.index([[1002,'.1',2000,0],[1002,'1',2000,500],[1002,'1',2000,500],[1002,'1',2001,10]],2000,2000);
  assert.equal(a.get('1002:.1').sales[0][1],0);
  assert.equal(a.get('1002:1').sales.length,2);
});
test('polygon hit test recognises holes',()=>{
  const shape=[[0,0,10,0,10,10,0,10],[3,3,7,3,7,7,3,7]];
  assert.ok(Atlas.inside(shape,2,2));
  assert.ok(!Atlas.inside(shape,5,5));
});
test('MVT polygon with five-digit KG and dotted parcel number',()=>{
  function num(v){return v<128?[v]:[(v&127)|128,...num(v>>>7)]}
  const str=s=>Array.from(Buffer.from(s));
  const blob=(k,data)=>[8*k+2,...num(data.length),...data];
  const feature=[...blob(2,[0,0,1,1]),24,3,...blob(4,[9,0,0,26,20,0,0,20,19,0,15])];
  const layer=[120,2,...blob(1,str('gst')),...blob(2,feature),...blob(3,str('kg')),...blob(3,str('gnr')),...blob(4,blob(1,str('01002'))),...blob(4,blob(1,str('.1/2'))),40,64];
  const features=Atlas.decode(new Uint8Array(blob(3,layer)),100,200,128);
  assert.equal(features[0].key,'1002:.1/2');
  assert.ok(Atlas.inside(features[0].rings,110,210));
  assert.ok(!Atlas.inside(features[0].rings,125,225));
  assert.throws(()=>Atlas.decode(new Uint8Array([26,170]),0,0,10));
});
test('coordinate projection round-trips Vienna coordinates accurately',()=>{
  const lon=16.372655, lat=48.208713;
  const [x,y]=Atlas.fromLonLat(lon,lat);
  assert.ok(x>3000 && x<3600);
  const [lon2,lat2]=Atlas.toLonLat(x,y);
  assert.ok(Math.abs(lon2-lon)<1e-6);
  assert.ok(Math.abs(lat2-lat)<1e-6);
});
test('year stats, area stats, median, mean, max and price palette work on full dataset',()=>{
  assert.equal(Atlas.median([0,100,300,200]),200);
  assert.equal(Atlas.median([0,100,200]),150);
  assert.equal(Atlas.median([0,0]),0);
  assert.equal(Atlas.mean([0,100,200,300]),200);
  assert.equal(Atlas.mean([0,0]),0);
  assert.equal(Atlas.statValue([0,100,200,900],'median'),200);
  assert.equal(Atlas.statValue([0,100,200,900],'mean'),400);
  assert.equal(Atlas.statValue([0,100,200,900],'max'),900);
  assert.ok(Atlas.priceRatio(50000)<Atlas.priceRatio(500000));
  assert.ok(Atlas.priceRatio(500000)<Atlas.priceRatio(5000000));
  assert.equal(Atlas.priceRatio(0),0);
  assert.match(Atlas.priceColor(500000),/^rgb\(\d+,\d+,\d+\)$/);
  assert.match(Atlas.priceColor(500000,0.5),/^rgba\(\d+,\d+,\d+,0\.5\)$/);
  const [minY,maxY]=Atlas.yearRange(sales);
  assert.equal(minY,1973);
  assert.equal(maxY,2024);
  const ys=Atlas.yearStats(sales,minY,maxY);
  assert.equal(ys.length,52);
  assert.equal(ys.reduce((s,r)=>s+r.count,0),59842);
  const y2022=ys.find(r=>r.year===2022);
  assert.ok(y2022.median>0 && y2022.mean>=y2022.median && y2022.max>=y2022.mean);
  const as=Atlas.areaStats(Atlas.index(sales,minY,maxY));
  assert.equal(as.size,88);
  const inner=as.get(1004);
  assert.ok(inner.median>0 && inner.mean>0 && inner.max>=inner.mean && inner.prices.length>0);
});
test('actor filtering, land area m², repeat sales, top deals, and district growth work cleanly',()=>{
  // Every sales row only carries coarse non-personal category codes 0..4 and non-negative area m²
  for(const row of sales){
    assert.equal(row.length,7);
    assert.ok(Number.isInteger(row[4]) && row[4]>=0 && row[4]<=4);
    assert.ok(Number.isInteger(row[5]) && row[5]>=0 && row[5]<=4);
    assert.ok(Number.isInteger(row[6]) && row[6]>=0);
  }
  const speising=Atlas.index(sales,2013,2013).get('1213:457/1');
  assert.ok(speising && speising.sales.length===2);
  assert.equal(speising.sales[0][4],11388);
  assert.ok(Atlas.sqmRatio(200)<Atlas.sqmRatio(2000));
  assert.match(Atlas.sqmColor(1000),/^rgb\(\d+,\d+,\d+\)$/);
  // Geodesic BEV polygon area check (~100m x 100m square at Vienna latitude ≈ 10,000 m²)
  const [x0,y0]=Atlas.fromLonLat(16.37,48.21);
  const sidePx=100/0.796;
  const sq=[[x0,y0,x0+sidePx,y0,x0+sidePx,y0+sidePx,x0,y0+sidePx]];
  const m2=Atlas.polygonAreaM2(sq);
  assert.ok(m2>9800 && m2<10200, 'Expected ~10,000 m², got '+m2);
  // With a 50m x 50m courtyard hole (opposite winding) ≈ 7,500 m²
  const sqHole=[sq[0],[x0+sidePx*0.25,y0+sidePx*0.25,x0+sidePx*0.25,y0+sidePx*0.75,x0+sidePx*0.75,y0+sidePx*0.75,x0+sidePx*0.75,y0+sidePx*0.25]];
  const m2Hole=Atlas.polygonAreaM2(sqHole);
  assert.ok(m2Hole>7300 && m2Hole<7700, 'Expected ~7,500 m², got '+m2Hole);
  const corpBuyers=Atlas.filterRows(sales,2,'buyer');
  assert.ok(corpBuyers.length>20000 && corpBuyers.length<sales.length);
  assert.ok(corpBuyers.every(r=>r[4]===2));
  const privSellers=Atlas.filterRows(sales,1,'seller');
  assert.ok(privSellers.every(r=>r[5]===1));
  const eitherPublic=Atlas.filterRows(sales,4,'either');
  assert.ok(eitherPublic.every(r=>r[4]===4||r[5]===4));

  const allIdx=Atlas.index(sales,1973,2024);
  const repeats=Atlas.repeatSales(allIdx,'count');
  assert.equal(repeats.length,11205);
  assert.ok(repeats[0].sales.length>=repeats[1].sales.length);
  const growthSorted=Atlas.repeatSales(allIdx,'growth');
  assert.ok(growthSorted.length>5000);
  assert.ok(growthSorted[0].growthPct>=growthSorted[1].growthPct);

  const onlyRepIdx=Atlas.index(sales,1973,2024,{repeatOnly:true});
  assert.equal(onlyRepIdx.size,11205);

  const deals=Atlas.topDeals(allIdx,25);
  assert.equal(deals.length,25);
  assert.ok(deals[0].price>=deals[1].price && deals[0].price>=100000000);

  const gFull=Atlas.areaGrowth(sales,1973,2024);
  assert.ok(gFull.windows && gFull.overall && gFull.overall.growthPct>100);
  assert.ok(gFull.byKg.size>=70);
  const gSingle=Atlas.areaGrowth(sales,2022,2022);
  assert.ok(gSingle.windows && gSingle.overall && gSingle.overall.growthPct>200);
  assert.ok(Atlas.growthRatio(50)<Atlas.growthRatio(500));
  assert.match(Atlas.growthColor(300),/^rgb\(\d+,\d+,\d+\)$/);
});
