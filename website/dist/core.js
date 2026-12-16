'use strict';
window.Atlas = (() => {
  const WORLD = 2 ** 25, OX = 18300000, OY = 11630000;
  const LOG_MIN = Math.log10(25000), LOG_MAX = Math.log10(15000000);
  const LOG_SQM_MIN = Math.log10(80), LOG_SQM_MAX = Math.log10(12000);
  const PALETTE = [
    [0.00, [26, 152, 137]],
    [0.32, [68, 178, 130]],
    [0.56, [233, 168, 37]],
    [0.78, [226, 81, 50]],
    [1.00, [143, 21, 72]],
  ];

  function toLonLat(x, y) {
    const lon = ((x + OX) / WORLD - 0.5) * 360;
    const lat = Math.atan(Math.sinh((0.5 - (y + OY) / WORLD) * 2 * Math.PI)) * 180 / Math.PI;
    return [lon, lat];
  }

  function fromLonLat(lon, lat) {
    const rad = lat * Math.PI / 180;
    return [
      WORLD * (0.5 + lon / 360) - OX,
      WORLD * (0.5 - Math.asinh(Math.tan(rad)) / (2 * Math.PI)) - OY,
    ];
  }

  function polygonAreaM2(rings) {
    if (!rings || !rings.length) return 0;
    let signed2 = 0, sumY = 0, countY = 0;
    for (const r of rings) {
      const n = r.length;
      if (n < 6) continue;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        signed2 += r[i] * r[j + 1] - r[j] * r[i + 1];
        sumY += r[i + 1];
        countY++;
      }
    }
    if (!countY) return 0;
    const [, lat] = toLonLat(0, sumY / countY);
    const mPerPx = (40075016.68557849 * Math.cos(lat * Math.PI / 180)) / WORLD;
    return Math.round(Math.abs(signed2) * 0.5 * mPerPx * mPerPx);
  }

  function median(values) {
    const nums = values.filter(v => v > 0).sort((a, b) => a - b);
    if (!nums.length) return 0;
    const mid = nums.length >> 1;
    return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
  }

  function mean(values) {
    let sum = 0, n = 0;
    for (const v of values) {
      if (v > 0) { sum += v; n++; }
    }
    return n ? sum / n : 0;
  }

  function statValue(values, metric = 'median') {
    if (metric === 'mean') return mean(values);
    if (metric === 'max') {
      let m = 0;
      for (const v of values) if (v > m) m = v;
      return m;
    }
    return median(values);
  }

  function rampRgb(t) {
    const clamped = Math.max(0, Math.min(1, t));
    for (let i = 1; i < PALETTE.length; i++) {
      const [t1, c1] = PALETTE[i - 1], [t2, c2] = PALETTE[i];
      if (clamped <= t2) {
        const u = (clamped - t1) / (t2 - t1);
        return [
          Math.round(c1[0] + (c2[0] - c1[0]) * u),
          Math.round(c1[1] + (c2[1] - c1[1]) * u),
          Math.round(c1[2] + (c2[2] - c1[2]) * u),
        ];
      }
    }
    return PALETTE[PALETTE.length - 1][1];
  }

  function priceRatio(price) {
    if (!(price > 0)) return 0;
    const t = (Math.log10(price) - LOG_MIN) / (LOG_MAX - LOG_MIN);
    return Math.max(0, Math.min(1, t));
  }

  function priceRgb(price) {
    if (!(price > 0)) return [124, 141, 145];
    return rampRgb(priceRatio(price));
  }

  function priceColor(price, alpha = 1) {
    const [r, g, b] = priceRgb(price);
    return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
  }

  function sqmRatio(val) {
    if (!(val > 0)) return 0;
    const t = (Math.log10(val) - LOG_SQM_MIN) / (LOG_SQM_MAX - LOG_SQM_MIN);
    return Math.max(0, Math.min(1, t));
  }

  function sqmRgb(val) {
    if (!(val > 0)) return [124, 141, 145];
    return rampRgb(sqmRatio(val));
  }

  function sqmColor(val, alpha = 1) {
    const [r, g, b] = sqmRgb(val);
    return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
  }

  function growthRatio(pct) {
    if (pct === null || pct === undefined || Number.isNaN(pct)) return 0;
    if (pct <= 0) return 0.04;
    // Map 0%..1500% smoothly via log1p(pct/100)
    return Math.max(0.05, Math.min(1, Math.log1p(pct / 100) / Math.log1p(15)));
  }

  function growthRgb(pct) {
    if (pct === null || pct === undefined || Number.isNaN(pct)) return [142, 158, 162];
    if (pct < 0) return [56, 125, 173];
    return rampRgb(growthRatio(pct));
  }

  function growthColor(pct, alpha = 1) {
    const [r, g, b] = growthRgb(pct);
    return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
  }

  function matchesActor(row, actorGroup, actorRole = 'buyer') {
    if (!actorGroup) return true;
    const buyer = row[4] || 0, seller = row[5] || 0;
    if (actorRole === 'seller') return seller === actorGroup;
    if (actorRole === 'either') return buyer === actorGroup || seller === actorGroup;
    return buyer === actorGroup;
  }

  function filterRows(rows, actorGroup = 0, actorRole = 'buyer') {
    if (!actorGroup) return rows;
    return rows.filter(r => matchesActor(r, actorGroup, actorRole));
  }

  function yearRange(rows) {
    let min = Infinity, max = -Infinity;
    for (const row of rows) {
      if (row[2] < min) min = row[2];
      if (row[2] > max) max = row[2];
    }
    return [min, max];
  }

  function yearStats(rows, minYear, maxYear, kgFilter = 0) {
    const len = maxYear - minYear + 1;
    const buckets = Array.from({length: len}, (_, i) => ({year: minYear + i, count: 0, prices: [], sqmPrices: [], sum: 0, max: 0}));
    for (const row of rows) {
      if (kgFilter && row[0] !== kgFilter) continue;
      const year = row[2], price = row[3], sqm = row[6] || 0;
      const idx = year - minYear;
      if (idx < 0 || idx >= len) continue;
      const b = buckets[idx];
      b.count++;
      if (price > 0) {
        b.prices.push(price);
        b.sum += price;
        if (price > b.max) b.max = price;
        if (sqm > 0) b.sqmPrices.push(price / sqm);
      }
    }
    return buckets.map(b => ({
      year: b.year,
      count: b.count,
      median: median(b.prices),
      mean: b.prices.length ? b.sum / b.prices.length : 0,
      max: b.max,
      sqm: median(b.sqmPrices),
      sum: b.sum,
    }));
  }

  function areaStats(index) {
    const byKg = new Map();
    for (const entry of index.values()) {
      let s = byKg.get(entry.kg);
      if (!s) { s = {kg: entry.kg, parcels: 0, txCount: 0, prices: [], sqmPrices: [], max: 0, sum: 0}; byKg.set(entry.kg, s); }
      s.parcels++;
      for (const sale of entry.sales) {
        const p = sale[1], sqm = sale[4] || 0;
        s.txCount++;
        if (p > 0) {
          s.prices.push(p);
          s.sum += p;
          if (p > s.max) s.max = p;
          if (sqm > 0) s.sqmPrices.push(p / sqm);
        }
      }
    }
    const out = new Map();
    for (const [kg, s] of byKg) {
      out.set(kg, {
        kg,
        parcels: s.parcels,
        txCount: s.txCount,
        prices: s.prices,
        sqmPrices: s.sqmPrices,
        median: median(s.prices),
        mean: s.prices.length ? s.sum / s.prices.length : 0,
        max: s.max,
        sqm: median(s.sqmPrices),
        sum: s.sum,
      });
    }
    return out;
  }

  function growthWindows(from, to) {
    const effFrom = (from < 1987 && to >= 1995) ? 1987 : from;
    if (to - effFrom < 2) {
      // Single-year or 2-year window: compare 1987-1994 baseline vs [to-2..to]
      const baseFrom = 1987, baseTo = Math.min(1994, Math.max(1987, to - 1));
      const lateFrom = Math.max(baseTo + 1, to - 2);
      if (lateFrom > to || baseFrom > baseTo) return null;
      return {earlyFrom: baseFrom, earlyTo: baseTo, lateFrom, lateTo: to};
    }
    const mid = Math.floor((effFrom + to) / 2);
    return {earlyFrom: effFrom, earlyTo: mid, lateFrom: mid + 1, lateTo: to};
  }

  function areaGrowth(rows, from, to, minSamples = 3) {
    const win = growthWindows(from, to);
    const out = new Map();
    if (!win) return {windows: null, byKg: out, overall: null};
    const early = new Map(), late = new Map();
    const allEarly = [], allLate = [];
    for (const row of rows) {
      const kg = row[0], y = row[2], p = row[3];
      if (!(p > 0)) continue;
      if (y >= win.earlyFrom && y <= win.earlyTo) {
        if (!early.has(kg)) early.set(kg, []);
        early.get(kg).push(p);
        allEarly.push(p);
      } else if (y >= win.lateFrom && y <= win.lateTo) {
        if (!late.has(kg)) late.set(kg, []);
        late.get(kg).push(p);
        allLate.push(p);
      }
    }
    for (const [kg, lp] of late) {
      const ep = early.get(kg);
      if (!ep || ep.length < minSamples || lp.length < minSamples) continue;
      const eMed = median(ep), lMed = median(lp);
      if (eMed > 0 && lMed > 0) {
        out.set(kg, {
          earlyMedian: eMed,
          lateMedian: lMed,
          earlyCount: ep.length,
          lateCount: lp.length,
          earlyPrices: ep,
          latePrices: lp,
          growthPct: ((lMed - eMed) / eMed) * 100,
        });
      }
    }
    let overall = null;
    if (allEarly.length >= minSamples && allLate.length >= minSamples) {
      const eMed = median(allEarly), lMed = median(allLate);
      if (eMed > 0) overall = {earlyMedian: eMed, lateMedian: lMed, growthPct: ((lMed - eMed) / eMed) * 100};
    }
    return {windows: win, byKg: out, overall};
  }

  function index(rows, from, to, opts = null) {
    const repeatOnly = !!(opts && opts.repeatOnly);
    const result = new Map();
    for (const row of rows) {
      const kg = row[0], number = row[1], year = row[2], price = row[3];
      const buyer = row[4] || 0, seller = row[5] || 0, sqm = row[6] || 0;
      if (year < from || year > to) continue;
      const key = kg + ':' + number;
      if (!result.has(key)) result.set(key, {key, kg, number, sales: [], maxPrice: 0});
      const entry = result.get(key);
      entry.sales.push([year, price, buyer, seller, sqm]);
      if (price > entry.maxPrice) entry.maxPrice = price;
    }
    for (const [key, parcel] of result) {
      parcel.sales.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
      const pos = parcel.sales.filter(s => s[1] > 0);
      const years = new Set(pos.map(s => s[0]));
      parcel.distinctYears = years.size;
      parcel.growthPct = null;
      parcel.firstSale = pos.length ? pos[pos.length - 1] : null;
      parcel.lastSale = pos.length ? pos[0] : null;
      if (years.size >= 2 && parcel.firstSale && parcel.lastSale && parcel.firstSale[1] >= 5000) {
        parcel.growthPct = ((parcel.lastSale[1] - parcel.firstSale[1]) / parcel.firstSale[1]) * 100;
      }
      if (repeatOnly && parcel.sales.length < 2) {
        result.delete(key);
      }
    }
    return result;
  }

  function repeatSales(idx, sortBy = 'count') {
    const items = [];
    for (const entry of idx.values()) {
      if (sortBy === 'growth') {
        if (entry.growthPct !== null) items.push(entry);
      } else if (entry.sales.length >= 2) {
        items.push(entry);
      }
    }
    if (sortBy === 'growth') {
      items.sort((a, b) => b.growthPct - a.growthPct || b.maxPrice - a.maxPrice);
    } else {
      items.sort((a, b) => b.sales.length - a.sales.length || b.distinctYears - a.distinctYears || b.maxPrice - a.maxPrice);
    }
    return items;
  }

  function topDeals(idx, limit = 150) {
    const deals = [];
    for (const entry of idx.values()) {
      for (const s of entry.sales) {
        if (s[1] > 0) deals.push({kind: 'deal', key: entry.key, kg: entry.kg, number: entry.number, year: s[0], price: s[1], buyer: s[2] || 0, seller: s[3] || 0, sqm: s[4] || 0});
      }
    }
    deals.sort((a, b) => b.price - a.price || b.year - a.year);
    return deals.slice(0, limit);
  }

  function inside(rings, x, y) {
    let hit = false;
    for (const p of rings) {
      for (let i=0, j=p.length-2; i<p.length; j=i,i+=2) {
        if ((p[i+1]>y) !== (p[j+1]>y) &&
            x < p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])) hit = !hit;
      }
    }
    return hit;
  }

  // Read only the protobuf wire types and vector tile fields required by BEV.
  function reader(bytes) {
    let offset = 0;
    function uint() {
      let n=0;
      for(let m=1; m<2**70 && offset<bytes.length; m*=128) {
        const c=bytes[offset++];
        n+=(c&127)*m;
        if(c<128) return n;
      }
      throw Error('Ungültige Vektorkachel');
    }
    function fields(visit) {
      while(offset<bytes.length) {
        const tag=uint(), type=tag&7;
        if (type===0) visit(tag>>3,uint());
        else {
          const length = type===2 ? uint() : type===1 ? 8 : type===5 ? 4 : -1;
          if(length<0 || offset+length>bytes.length) throw Error('Unvollständige Kachel');
          if(type===2) visit(tag>>3,bytes.subarray(offset,offset+length));
          offset+=length;
        }
      }
    }
    return {uint,fields,more:()=>offset<bytes.length};
  }

  function polygon(bytes, left, top, scale) {
    const stream=reader(bytes), rings=[];
    let x=0, y=0, ring;
    function delta() {
      const n=stream.uint();
      return (n>>>1)^-(n&1);
    }
    while(stream.more()) {
      const word=stream.uint(), cmd=word&7;
      if(cmd===7) continue;
      if(cmd!==1 && cmd!==2) throw Error('Geometrie nicht lesbar');
      for(let count=word>>>3; count; count--) {
        if(cmd===1) { ring=[]; rings.push(ring); }
        x+=delta(); y+=delta();
        ring.push(left+x*scale,top+y*scale);
      }
    }
    return rings;
  }

  function decode(bytes, left, top, size) {
    const text = new TextDecoder(), parcels=[];
    let found=false;
    reader(bytes).fields((tag,layer)=>{
      if(tag!==3) return;
      let name, extent=4096;
      const features=[],keys=[],values=[];
      reader(layer).fields((field,value)=>{
        if(field===1) name=text.decode(value);
        if(field===2) features.push(value);
        if(field===3) keys.push(text.decode(value).toLowerCase());
        if(field===4) {
          let item;
          reader(value).fields((k,v)=>{ item=k===1 ? text.decode(v) : v; });
          values.push(item);
        }
        if(field===5) extent=value;
      });
      if(!keys.includes('gnr') || !keys.includes('kg') || !extent) return;
      for(const feature of features) {
        let type, tags, geometry;
        reader(feature).fields((id,v)=>{
          if(id===2) tags=v;
          if(id===3) type=v;
          if(id===4) geometry=v;
        });
        if(type!==3 || !tags || !geometry) continue;
        const pairs=reader(tags), props=Object.create(null);
        while(pairs.more()) props[keys[pairs.uint()]]=values[pairs.uint()];
        if(props.layer && props.layer!=='gst' && name!=='gst') continue;
        if(!props.kg || !props.gnr) continue;
        found=true;
        const key=Number(props.kg)+':'+String(props.gnr).trim();
        parcels.push({key,rings:polygon(geometry,left,top,size/extent)});
      }
    });
    if(!found && bytes.length) throw Error('Keine Grundstücksebene');
    return parcels;
  }

  return {
    index,inside,decode,
    toLonLat,fromLonLat,polygonAreaM2,
    median,mean,statValue,
    priceRatio,priceRgb,priceColor,
    sqmRatio,sqmRgb,sqmColor,
    growthRatio,growthRgb,growthColor,
    matchesActor,filterRows,
    yearRange,yearStats,areaStats,
    growthWindows,areaGrowth,
    repeatSales,topDeals
  };
})();
