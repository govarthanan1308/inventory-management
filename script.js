const KEY='employeeInventoryRequests.demo.v2';
const API_URL='/api/inventory-request';
const $=s=>document.querySelector(s);
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=d=>{if(!d)return '';const x=new Date(d);return Number.isNaN(x.getTime())?String(d):x.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});};
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
$('#today').textContent=fmt(new Date());
function newRequestId(){return 'REQ-'+Date.now().toString().slice(-8);}
function open(){const f=$('#form');f.reset();$('#requestId').value=newRequestId();$('#date').value=todayISO();$('#cancellationReason').innerHTML='';$('#modal').classList.add('open');$('#modal').setAttribute('aria-hidden','false');}
function close(){$('#modal').classList.remove('open');$('#modal').setAttribute('aria-hidden','true');}
function draw(){
  const a=read(),f=$('#filter').value,q=$('#search').value.toLowerCase();
  $('#total').textContent=a.length;
  $('#pending').textContent=a.filter(x=>x.status==='Pending').length;
  $('#approved').textContent=a.filter(x=>x.status==='Approved').length;
  $('#rejected').textContent=a.filter(x=>x.status==='Rejected').length;
  const b=a.slice().reverse().filter(x=>(f==='All'||x.status===f)&&[x.id,x.product,x.sku,x.department].join(' ').toLowerCase().includes(q));
  $('#rows').innerHTML=b.map(x=>`<tr><td><b>${esc(x.id)}</b></td><td>${esc(x.product)}</td><td>${esc(x.qty)}</td><td>${esc(x.priority)}</td><td>${fmt(x.created)}</td><td><span class="status status-${esc(String(x.status).toLowerCase())}">${esc(x.status)}</span></td></tr>`).join('');
  $('#empty').style.display=b.length?'none':'block';
  $('#summary').textContent=`Showing ${b.length} of ${a.length} requests`;
}
$('#new').onclick=open;$('#close').onclick=close;$('#cancel').onclick=close;
$('#modal').onclick=e=>{if(e.target===$('#modal'))close();};
$('#search').oninput=draw;$('#filter').onchange=draw;
document.querySelectorAll('.editor-toolbar button').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const cmd=btn.dataset.command;
    if(cmd==='createLink'){const url=prompt('Enter link URL');if(url)document.execCommand('createLink',false,url);}
    else document.execCommand(cmd,false,null);
    $('#cancellationReason').focus();
  });
});
$('#form').onsubmit=async e=>{
  e.preventDefault();
  const submitButton=e.submitter || e.target.querySelector('button[type="submit"]');
  const originalText=submitButton.textContent;
  submitButton.disabled=true;submitButton.textContent='Submitting...';
  try{
    const f=new FormData(e.target);
    const item={
      requestId:f.get('requestId')||newRequestId(),
      requestDate:f.get('requestDate'),
      requestedBy:f.get('by'),
      department:f.get('department'),
      productName:f.get('product'),
      requestedQuantity:Number(f.get('qty')),
      fulfillmentLocation:f.get('location'),
      requestPriority:f.get('priority'),
      requestStatus: f.get('status'),
      inventoryManager:f.get('manager')||'',
      approvalTimestamp:f.get('approvalTimestamp')||'',
      cancellationReason:$('#cancellationReason').innerHTML,
      submittedAt:new Date().toISOString()
    };
    const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)});
    const result=await response.json().catch(()=>({success:false,message:'The server returned an invalid response.'}));
    if(!response.ok||result.success!==true)throw new Error(result.message||'Inventory request could not be submitted.');
    const saved={id:item.requestId,product:item.productName,qty:item.requestedQuantity,priority:item.requestPriority,status:'Pending',department:item.department,created:item.submittedAt};
    const a=read();a.push(saved);localStorage.setItem(KEY,JSON.stringify(a));
    close();draw();alert('Inventory request submitted to the internal workflow successfully.');
  }catch(err){
    console.error('Inventory request submission failed:',err);
    alert(`Submission failed: ${err.message}`);
  }finally{submitButton.disabled=false;submitButton.textContent=originalText;}
};
draw();
