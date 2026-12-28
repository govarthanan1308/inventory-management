const KEY='employeeInventoryRequests.demo.v1';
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
  $('#rows').innerHTML=b.map(x=>`<tr><td><b>${esc(x.id)}</b></td><td>${esc(x.product)}</td><td>${esc(x.qty)}</td><td>${esc(x.priority)}</td><td>${fmt(x.created)}</td><td><span class="status status-${esc(x.status.toLowerCase())}">${esc(x.status)}</span></td></tr>`).join('');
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
$('#form').onsubmit=e=>{
  e.preventDefault();
  const f=new FormData(e.target),a=read();
  const item={
    id:f.get('requestId')||newRequestId(),requestDate:f.get('requestDate'),by:f.get('by'),
    department:f.get('department'),product:f.get('product'),qty:Number(f.get('qty')),
    location:f.get('location'),priority:f.get('priority'),status:f.get('status'),
    manager:f.get('manager'),approvalTimestamp:f.get('approvalTimestamp'),
    cancellationReason:$('#cancellationReason').innerHTML,created:new Date().toISOString()
  };
  a.push(item);localStorage.setItem(KEY,JSON.stringify(a));close();draw();
};
draw();
// DEMO ONLY: submissions are saved in this browser's localStorage. No Kissflow process is created until a secure backend/API is connected.
