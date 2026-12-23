function buyPicker(primary,brand){
  const box=document.createElement('div');
  box.className='buy-picker';
  box.innerHTML='<label>Department<select></select></label><label>Subcategory<select></select></label><label>Product type<select></select></label><datalist id="brands"></datalist>';
  const [dept,group,item]=box.querySelectorAll('select');
  const fill=(el,values)=>el.replaceChildren(new Option('Select…',''),...values.map(v=>new Option(v,v)));
  fill(dept,LH_CATEGORY_TREE.map(d=>d.name));
  fill(box.querySelector('datalist'),buyBrands);
  brand?.setAttribute('list','brands');
  function sync(){
    const entry=lhFlattenCategories().find(x=>x.label===primary.value);
    dept.value=entry?.dept||'';
    fill(group,buyChildren(dept.value));
    group.value=entry?.group||'';
    fill(item,buyChildren(group.value));
    item.value=primary.value;
  }
  dept.onchange=()=>{fill(group,buyChildren(dept.value));fill(item,[]);primary.value=dept.value};
  group.onchange=()=>{fill(item,buyChildren(group.value));primary.value=group.value||dept.value};
  item.onchange=()=>primary.value=item.value||group.value;
  primary.addEventListener('change',sync);
  sync();
  (primary.closest('label')||primary).before(box);
}
