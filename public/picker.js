function buyPicker(primary,brand){
  const box=document.createElement('div');
  box.className='buy-picker';
  box.innerHTML='<label>Department<select></select></label><label>Subcategory<select></select></label><label>Product type<select></select></label><datalist id="brands"></datalist>';
  const [dept,group,item]=box.querySelectorAll('select');
  const fill=(el,values)=>el.replaceChildren(new Option('Select…',''),...values.map(v=>new Option(v,v)));
  fill(dept,[]);
  for(const [section,names] of Object.entries(buySections)){
    const choices=document.createElement('optgroup');
    choices.label=section;
    choices.append(...names.map(name=>new Option(name,name)));
    dept.append(choices);
  }
  fill(box.querySelector('datalist'),buyBrands);
  brand?.setAttribute('list','brands');
  function sync(){
    const entry=lhFlattenCategories().filter(x=>x.label===primary.value).sort((a,b)=>a.depth-b.depth)[0];
    dept.value=entry?.dept||'';
    fill(group,buyChildren(dept.value));
    group.value=entry?.group||'';
    fill(item,buyChildren(group.value));
    item.value=primary.value;
  }
  dept.onchange=()=>{fill(group,buyChildren(dept.value));fill(item,[]);primary.value=dept.value};
  group.onchange=()=>{fill(item,buyChildren(group.value));primary.value=group.value||dept.value};
  item.onchange=()=>primary.value=item.value||group.value;
  primary.addEventListener('change',e=>{if(!e.detail)sync()});
  box.addEventListener('change',()=>{
    if(!primary.value){sync();return}
    primary.dispatchEvent(new CustomEvent('change',{detail:1}));
  });
  sync();
  const parent=primary.closest('label')||primary;
  (parent.closest('.seller-form-two')||parent).before(box);
}

function defaultFields(category){
  const rules=[
    [/echo|alexa|speaker|headphone|earbud|headset|earphone|neckband|audio devices/i,'Model|Connectivity|Speaker size|Voice assistant|Power source|Warranty'],
    [/accessor|charger|cable|stand|cover|power bank/i,'Compatible devices|Connector|Output power|Colour|Warranty'],
    [/mobile|smartphone|laptop|tablet|computer|kindle|phone/i,'Model|RAM|Storage|Display size|Processor|Battery|Operating system|Colour|Warranty'],
    [/television|tv|monitor|projector/i,'Model|Screen size|Resolution|Connectivity|Warranty'],
    [/watch/i,'Movement|Strap material|Dial colour|Water resistance|Warranty'],
    [/perfume|attar|fragrance/i,'Volume|Fragrance notes|Concentration|Country of origin'],
    [/clothing|fashion|shoes|shirt|dress|jeans|saree|kurta|footwear/i,'Size|Colour|Material|Fit|Care instructions'],
    [/book|fiction|comic|audible/i,'Author|Publisher|Language|Format|ISBN'],
    [/food|grocery|rice|snack|beverage|dairy|nutrition/i,'Net weight|Ingredients|Allergens|Shelf life'],
    [/appliance|refrigerator|machine|oven|fan|cooler/i,'Capacity|Power|Energy rating|Dimensions|Warranty'],
    [/furniture|table|desk|chair|sofa|bed/i,'Material|Width|Height|Depth|Finish|Assembly'],
    [/music|podcast|video|movie/i,'Language|Format|Genre|Duration']
  ];
  return (rules.find(([re])=>re.test(category))?.[1]||'Model|Colour|Material|Dimensions|Country of origin').split('|');
}
async function fieldDefinitions(){
  const res=await fetch('/api/category-fields',{cache:'no-store'});
  if(!res.ok)throw Error('Unable to load category fields. Check database migrations.');
  const data=await res.json();
  categoryChoices=data.choices||{};
  return data.definitions;
}
function codePreview(primary,element,code){
  function display(){
    element.textContent=code||'BT-'+primary.value.replaceAll(' ','').slice(0,4).toUpperCase()+'-###### · Assigned on save';
  }
  primary.addEventListener('change',display);display();
}
function fieldEditor(host,primary,values={}){
  const rows=host.querySelector('.values');
  const add=(key='',value='')=>{
    const row=document.createElement('div');
    row.className='field-pair';
    row.innerHTML='<input placeholder="Parameter" aria-label="Parameter" maxlength="60"><input placeholder="Value" aria-label="Value"><button type="button" class="mini">Remove</button>';
    row.children[0].value=key;row.children[1].value=value;
    row.lastChild.onclick=()=>row.remove();rows.append(row);suggestValues(row.children[1],primary.value,key);
  };
  host.querySelector('.add-field').onclick=()=>add();
  function read(){
    return Object.fromEntries([...rows.children].map(row=>[row.children[0].value.trim(),row.children[1].value.trim()]).filter(([k,v])=>k&&v));
  }
  const refresh=defs=>{
    const current=read();
    rows.replaceChildren();
    for(const key of new Set([...(defs[primary.value]??defaultFields(primary.value)),...Object.keys(current)]))add(key,current[key]);
  };
  for(const [k,v] of Object.entries(values))if(k!=='Brand')add(k,v);
  fieldDefinitions().then(defs=>{
    refresh(defs);primary.addEventListener('change',()=>refresh(defs));
  }).catch(e=>host.querySelector('small').textContent=e.message);
  return read;
}
function extraCategories(host,primary,existing){
  const choices=new Set(existing.filter(v=>v!==primary.value));
  const select=host.querySelector('select'),list=host.querySelector('div');
  select.append(new Option('Add another category…',''),...buyCategories.map(c=>new Option(c,c)));
  function draw(){
    choices.delete(primary.value);list.replaceChildren();
    for(const c of choices){
      const btn=document.createElement('button');btn.type='button';btn.className='mini';btn.textContent=c+' ×';
      btn.onclick=()=>{choices.delete(c);draw()};list.append(btn);
    }
  }
  select.onchange=()=>{if(select.value)choices.add(select.value);select.value='';draw()};
  primary.addEventListener('change',draw);draw();
  return ()=>[primary.value,...choices];
}

let categoryChoices={};
const commonOptions={
  RAM:'2 GB,4 GB,6 GB,8 GB,12 GB,16 GB,32 GB',
  Storage:'32 GB,64 GB,128 GB,256 GB,512 GB,1 TB',
  Colour:'Black,White,Blue,Green,Red,Gold,Silver,Grey,Pink',
  Warranty:'6 months,1 year,2 years,3 years',
  Size:'XS,S,M,L,XL,XXL',
  Connectivity:'Bluetooth,Wi-Fi,Wired,USB,5G,4G',
  'Operating system':'Android,iOS,Windows,macOS,Linux',
  Material:'Cotton,Leather,Metal,Plastic,Wood,Glass,Silicone',
  Volume:'10 ml,30 ml,50 ml,100 ml,200 ml'
};
function choicesFor(category,key){
  return categoryChoices[category]?.[key]||commonOptions[key]||'';
}
function suggestValues(input,category,key){
  const choices=choicesFor(category,key);
  if(!choices)return;
  const group=document.createElement('details');
  group.className='value-options';
  group.innerHTML='<summary>Select values</summary>';
  const selected=()=>input.value.split(',').map(x=>x.trim()).filter(Boolean);
  for(const option of new Set(choices.split(',').map(x=>x.trim()).filter(Boolean))){
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=option;
    const sync=()=>btn.setAttribute('aria-pressed',selected().includes(option));
    input.addEventListener('input',sync);sync();
    btn.onclick=()=>{
      const set=new Set(selected());
      if(!set.delete(option))set.add(option);
      input.value=[...set].join(', ');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    group.append(btn);
  }
  input.parentNode.append(group);
}

function brandPicker(input,products,category){
  if(!input||input.dataset.picker)return;
  input.dataset.picker='1';input.removeAttribute('list');input.autocomplete='off';
  input.placeholder='Search or type a new brand';
  const box=document.createElement('div');box.className='brand-search';
  const list=document.createElement('div');list.className='brand-results';list.hidden=true;
  input.before(box);box.append(input,list);
  input.setAttribute('role','combobox');input.setAttribute('aria-expanded','false');
  list.id='brand-options';list.setAttribute('role','listbox');input.setAttribute('aria-controls',list.id);
  let index=-1;
  function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')}
  function show(term=''){
    const matches=products.filter(p=>p.category===category.value);
    const get=p=>{const s=p.specifications||{};return s.Brand||s.brand||s.parameters?.Brand};
    const values=[...matches.map(get),...products.map(get),...buyBrands,...'Casio|Titan|Fastrack|Sonata|Timex|Fossil|Seiko|Puma|Adidas|Nike|Levi’s|Wildcraft|H&M|Bata|Ajmal|Skinn|Fogg|Dior|Chanel|Lakmé|Maybelline|Himalaya|Philips|Bajaj|Bosch|Prestige|LG|Whirlpool|Godrej|Havells|Milton|IKEA|Generic'.split('|')];
    if(/watch/i.test(category.value))values.unshift('Titan','Casio','Fastrack','Fossil','Timex');
    const unique=new Map();
    for(const name of values)if(typeof name==='string'&&name.trim()&&name.toLowerCase().includes(term.toLowerCase()))unique.set(name.toLowerCase(),name);
    list.replaceChildren();index=-1;
    for(const name of unique.values()){
      const option=document.createElement('div');option.textContent=name;option.setAttribute('role','option');option.id='brand-'+list.childElementCount;
      option.onmousedown=e=>e.preventDefault();
      option.onclick=()=>{input.value=name;input.dispatchEvent(new Event('change',{bubbles:true}));close()};list.append(option);
    }
    if(!unique.size)list.textContent='New brand · '+term;
    list.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.onfocus=input.onclick=()=>show();
  input.oninput=()=>show(input.value.trim());input.onblur=close;
  input.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();close();return}
    if(e.key==='Enter'&&!list.hidden){e.preventDefault();list.children[index]?.click();close();return}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();if(list.hidden)show();
    const n=list.childElementCount;if(!n)return;
    index=(index+(e.key==='ArrowDown'?1:-1)+n)%n;
    [...list.children].forEach((o,i)=>o.setAttribute('aria-selected',String(i===index)));
    input.setAttribute('aria-activedescendant',list.children[index].id);
    list.children[index].scrollIntoView({block:'nearest'});
  };
}
