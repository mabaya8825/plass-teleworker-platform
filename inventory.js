'use strict';
(()=>{
const $=id=>document.getElementById(id);
if(!$('invRows'))return;
const key=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const fields=['Category','Item','Quantity','Unit','Size','Color','Condition','Location','Date','Restock at','Notes'];
const sample=[
['Clothes','Plain cotton T-shirt',6,'pieces','M','White','Good','Bedroom closet · Shelf A','','','Folded'],
['Clothes','Jeans',3,'pairs','30','Blue','Good','Bedroom closet · Drawer 2','','',''],
['Clothes','Rain jacket',1,'piece','M','Green','Good','Hall closet · Rail','','',''],
['Shoes','Walking shoes',1,'pair','8','Gray','Good','Shoe rack · Shelf 1','','',''],
['Shoes','Black flats',2,'pairs','8','Black','Good','Shoe rack · Shelf 2','','',''],
['Dry pantry','Rolled oats',1,'bag','','','','Pantry · Shelf A','2027-06-01',2,'Example printed date'],
['Dry pantry','Rice',3,'bags','','','','Pantry · Shelf B','2027-09-01',1,'Example printed date'],
['Dry pantry','Canned beans',2,'cans','','','','Pantry · Shelf C','2027-08-01',3,'Example printed date'],
['Household supplies','Dish soap',2,'bottles','','','','Utility cabinet','','1',''],
['Tools','Screwdriver set',1,'set','','','Good','Tool drawer','','',''],
['Appliances & records','Blender',1,'unit','','','Working','Kitchen counter','','','Manual: appliance folder']
].map(row=>record(row));
let rows=sample.map(x=>({...x})),category='All',sequence=0;
const aliases={category:['category','type','group'],item:['item','name','itemname','product','description'],quantity:['quantity','qty','count'],unit:['unit','units'],size:['size'],color:['color','colour'],condition:['condition','status'],location:['location','storage','storagelocation','shelf'],date:['date','expiration','expirationdate','bestbefore','bestbeforedate','expiry','expirydate','useby','usebydate'],restockat:['restockat','restockthreshold','minimum','minstock','reorderlevel'],notes:['notes','remarks','recordreference']};
function record(row){return Object.fromEntries(fields.map((field,i)=>[key(field),String(row[i]??'').trim().slice(0,1000)]))}
function number(s){if(String(s).trim()==='')return null;const n=Number(s);return Number.isFinite(n)&&n>=0?n:null}
function low(r){const q=number(r.quantity),m=number(r.restockat);return q!==null&&m!==null&&q<=m}
function catNames(){return ['All',...new Set(rows.map(r=>r.category||'Uncategorized').filter(c=>c!=='All'))]}
function renderTabs(){const wrap=$('invTabs');wrap.replaceChildren();if(!catNames().includes(category))category='All';for(const c of catNames()){const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=c;b.setAttribute('aria-pressed',String(c===category));b.onclick=()=>{category=c;renderTabs();render()};wrap.append(b)}}
function cell(tr,main,sub='',style=''){const td=document.createElement('td'),p=document.createElement('div');p.textContent=main||'—';if(style)p.className=style;td.append(p);if(sub){const s=document.createElement('small');s.textContent=sub;td.append(s)}tr.append(td)}
function render(){const q=$('invSearch').value.trim().toLowerCase();const filtered=rows.filter(r=>(category==='All'||(r.category||'Uncategorized')===category)&&(!$('invRestock').checked||low(r))&&(!q||Object.values(r).join(' ').toLowerCase().includes(q)));$('invCount').textContent=rows.length.toLocaleString();$('invUnits').textContent=rows.reduce((sum,r)=>sum+(number(r.quantity)||0),0).toLocaleString(undefined,{maximumFractionDigits:2});$('invLow').textContent=rows.filter(low).length.toLocaleString();$('invResult').textContent=filtered.length+' of '+rows.length+' records'+(filtered.length>500?' · displaying first 500; narrow the search':'');const body=$('invRows');body.replaceChildren();for(const r of filtered.slice(0,500)){const tr=document.createElement('tr');cell(tr,r.item,r.category);cell(tr,[r.quantity,r.unit].filter(Boolean).join(' '));cell(tr,[r.size,r.color,r.condition].filter(Boolean).join(' · '),r.notes);cell(tr,r.location);cell(tr,r.date||'—',r.restockat!==''?(low(r)?'Restock: ':'Threshold: ')+r.restockat:'',low(r)?'inv-low':'');body.append(tr)}if(!filtered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.textContent='No matching records.';tr.append(td);body.append(tr)}}
function setRows(data,message){rows=data;category='All';$('invSearch').value='';$('invRestock').checked=false;$('invStatus').textContent=message;renderTabs();render()}
function fromGrid(grid,sheetName='',excel=false,date1904=false){
 if(!grid.length)return [];
 const head=grid[0].map(key),map=fields.map(f=>head.findIndex(k=>aliases[key(f)]?.includes(k)));
 if(map[1]<0)return [];
 const data=[];
 for(const row of grid.slice(1)){
  const out=map.map(i=>i<0?'':String(row[i]??'').trim());
  if(!out[1])continue;
  if(!out[0])out[0]=sheetName||'Uncategorized';
  if(out[2]&&number(out[2])===null)out[2]='';
  if(out[9]&&number(out[9])===null)out[9]='';
  if(excel&&out[8]&&/^\d{1,6}(?:\.\d+)?$/.test(out[8])){const serial=Number(out[8]);if(serial>=1&&serial<100000){const base=date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,30);const d=new Date(base+Math.floor(serial)*86400000);out[8]=d.toISOString().slice(0,10)}}
  data.push(record(out));
  if(data.length>5000)throw Error('Limit 5,000 item records per import.');
 }
 return data;
}
function parseCSV(s){
 s=s.replace(/^\uFEFF/,'');let grid=[],row=[],v='',quoted=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else quoted=false}else v+=c}else if(c==='"'&&v==='')quoted=true;else if(c===','){row.push(v);v=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(v);grid.push(row);row=[];v='';if(grid.length>6000)throw Error('Too many CSV rows.')}else v+=c}
 if(quoted)throw Error('CSV contains an unfinished quoted field.');
 if(v!==''||row.length){row.push(v);grid.push(row)}return grid;
}
const decoder=new TextDecoder('utf-8');
function xml(s){const d=new DOMParser().parseFromString(s,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('Invalid workbook XML.');return d}
const elements=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
function zipEntries(bytes){
 const dv=new DataView(bytes),size=dv.byteLength;let end=-1;
 for(let p=size-22;p>=Math.max(0,size-65557);p--)if(dv.getUint32(p,true)===0x06054b50&&p+22+dv.getUint16(p+20,true)===size){end=p;break}
 if(end<0)throw Error('Not a supported Excel .xlsx ZIP.');
 const count=dv.getUint16(end+10,true);if(count>2000)throw Error('Workbook contains too many files.');
 let pos=dv.getUint32(end+16,true),entries=new Map();
 for(let i=0;i<count;i++){if(pos+46>size||dv.getUint32(pos,true)!==0x02014b50)throw Error('Invalid workbook ZIP directory.');
 const flags=dv.getUint16(pos+8,true),method=dv.getUint16(pos+10,true),compressed=dv.getUint32(pos+20,true),uncompressed=dv.getUint32(pos+24,true),n=dv.getUint16(pos+28,true),x=dv.getUint16(pos+30,true),c=dv.getUint16(pos+32,true),offset=dv.getUint32(pos+42,true);
 if(pos+46+n+x+c>size)throw Error('Invalid workbook ZIP entry.');
 const name=decoder.decode(new Uint8Array(bytes,pos+46,n));entries.set(name,{flags,method,compressed,uncompressed,offset});pos+=46+n+x+c;
 }
 return {dv,size,entries};
}
async function readXlsx(bytes){
 const {dv,size,entries}=zipEntries(bytes);let total=0;
 async function read(name,required=true){const e=entries.get(name);if(!e){if(required)throw Error('Required workbook part missing.');return ''}if(e.flags&1)throw Error('Encrypted Excel workbooks are not supported.');if(e.uncompressed>12*1024*1024||total+e.uncompressed>28*1024*1024)throw Error('Workbook is too large to read safely.');total+=e.uncompressed;
 const p=e.offset;if(p+30>size||dv.getUint32(p,true)!==0x04034b50)throw Error('Invalid workbook ZIP data.');const start=p+30+dv.getUint16(p+26,true)+dv.getUint16(p+28,true);if(start+e.compressed>size)throw Error('Invalid workbook ZIP bounds.');
 let data=new Uint8Array(bytes,start,e.compressed);if(e.method===8){if(typeof DecompressionStream==='undefined')throw Error('This browser cannot read XLSX. Save as CSV in Excel and import instead.');let stream;try{stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('XLSX decompression is unavailable in this browser. Try CSV.')}const reader=stream.getReader(),chunks=[];let length=0;while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>e.uncompressed||length>12*1024*1024){await reader.cancel();throw Error('Workbook decompressed size exceeds limit.')}chunks.push(part.value)}if(length!==e.uncompressed)throw Error('Workbook ZIP size mismatch.');data=new Uint8Array(length);let offset=0;for(const c of chunks){data.set(c,offset);offset+=c.length}}
 else if(e.method!==0)throw Error('Unsupported workbook compression.');if(data.length!==e.uncompressed)throw Error('Workbook ZIP size mismatch.');return decoder.decode(data);}
 const workbook=xml(await read('xl/workbook.xml')),rels=xml(await read('xl/_rels/workbook.xml.rels')),sharedXml=await read('xl/sharedStrings.xml',false);
 const shared=sharedXml?elements(xml(sharedXml),'si').map(si=>elements(si,'t').map(t=>t.textContent).join('')):[];
 const relmap=new Map(elements(rels,'Relationship').filter(e=>!e.getAttribute('TargetMode')||e.getAttribute('TargetMode')!=='External').map(e=>[e.getAttribute('Id'),e.getAttribute('Target')]));
 const date1904=['1','true'].includes(elements(workbook,'workbookPr')[0]?.getAttribute('date1904'));
 let result=[],sheets=0;
 for(const sh of elements(workbook,'sheet')){
  if(++sheets>30)throw Error('Limit 30 worksheets per workbook.');let target=relmap.get(sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'));if(!target)continue;target=target.startsWith('/')?target.slice(1):'xl/'+target;if(!/^xl\/worksheets\/[^/]+\.xml$/.test(target))continue;
  const doc=xml(await read(target)),grid=[];
  for(const row of elements(doc,'row')){
   if(grid.length>6000)throw Error('Too many worksheet rows.');const vals=[];
   for(const cell of elements(row,'c')){const addr=cell.getAttribute('r')||'',m=addr.match(/^([A-Z]+)/i);let col=vals.length;if(m){col=0;for(const ch of m[1].toUpperCase())col=col*26+ch.charCodeAt(0)-64;col--}if(col<0||col>127)continue;
    const type=cell.getAttribute('t'),v=elements(cell,'v')[0]?.textContent||'';vals[col]=type==='s'?(shared[Number(v)]||''):type==='inlineStr'?elements(cell,'t').map(t=>t.textContent).join(''):type==='e'?'':v;
   }grid.push(vals.map(v=>v??''));
  }
  result.push(...fromGrid(grid,sh.getAttribute('name')||'',true,date1904));if(result.length>5000)throw Error('Limit 5,000 item records per import.');
 }
 return result;
}
$('invFile').addEventListener('change',async()=>{const f=$('invFile').files?.[0];if(!f)return;const token=++sequence;$('invStatus').textContent='Reading '+f.name+' on this device…';try{if(f.size>10*1024*1024)throw Error('File exceeds 10 MB limit.');let imported;if(/\.csv$/i.test(f.name))imported=fromGrid(parseCSV(await f.text()));else if(/\.xlsx$/i.test(f.name))imported=await readXlsx(await f.arrayBuffer());else throw Error('Choose a .xlsx or .csv file.');if(!imported.length)throw Error('No inventory records found. Put an Item column on the first row.');if(token!==sequence)return;setRows(imported,'Imported '+imported.length+' records locally from '+f.name+'. Original file unchanged.');}catch(e){if(token===sequence)$('invStatus').textContent='Import not completed: '+(e?.message||'Unsupported workbook.')+' The previous inventory has been retained.';}finally{if(token===sequence)$('invFile').value=''}});
$('invSearch').addEventListener('input',render);$('invRestock').addEventListener('change',render);
$('invSample').onclick=()=>{sequence++;$('invFile').value='';setRows(sample.map(r=>({...r})),'Example data restored. No personal inventory is included.');};
$('invExport').onclick=()=>{const protect=s=>{let v=String(s??'');if(/^[\s]*[=+\-@]/.test(v)||/^[\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};const csv='\uFEFF'+[fields,...rows.map(r=>fields.map(f=>r[key(f)]))].map(row=>row.map(protect).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='PLASS Household Inventory.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$('invStatus').textContent='CSV export requested. Open the file in Excel or save as .xlsx.'};
setRows(rows,'Example data only. Import your own workbook to replace these records.');
})();