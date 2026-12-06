import * as THREE from 'three';
import { jsPDF } from 'jspdf';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<header class="topbar"><div class="brand"><div class="brandmark">L</div><div><b>Lens</b><small>STRUCTURAL INTELLIGENCE</small></div></div><span class="status">工程推演工作台</span></header>
<main>
<section class="hero"><div><p class="eyebrow">STRUCTURAL ANALYSIS · AR WORKBENCH</p><h1>让结构受力<br><em>清晰可见</em></h1><p class="intro">建立模型、施加载荷、查看分析结果，并生成可追溯的工程报告。</p></div><div class="hero-orbit">⌁</div></section>
<nav class="tabs"><button class="tab active" data-tab="model">模型分析</button><button class="tab" data-tab="site">现场采集</button><button class="tab" data-tab="project">工程拆解</button><button class="tab" data-tab="cases">案例库</button></nav>
<section id="panel-model" class="panel active">
<div class="section-head"><div><p class="eyebrow">01 / MODEL SETUP</p><h2>结构模型</h2></div><select id="preset"><option value="beam">简支梁示例</option><option value="cantilever">悬臂梁示例</option><option value="truss">三角桁架示意</option></select></div>
<div class="workspace"><div class="viewport"><div id="three-view"></div><div class="view-label">3D STRUCTURE VIEW</div><div class="legend"><span><i class="blue"></i>构件</span><span><i class="orange"></i>荷载</span><span><i class="green"></i>支座</span></div></div>
<div class="controls"><h3>参数输入</h3><label>跨度 / 长度（m）<input id="span" type="number" min="0.1" step="0.1" value="8"></label><label>均布荷载（kN/m）<input id="load" type="number" min="0" step="0.1" value="5"></label><label>弹性模量 E（GPa）<input id="modulus" type="number" min="0.1" step="1" value="200"></label><label>截面惯性矩 I（m⁴）<input id="inertia" type="number" min="0.000001" step="0.0001" value="0.0008"></label><button id="analyze" class="primary">运行示例计算 ↗</button><p class="hint">当前版本提供梁模型教学级计算示例。复杂空间结构、壳体及真实工程验算尚未开放。</p></div></div>
<div class="results"><div class="section-head"><div><p class="eyebrow">02 / RESULTS</p><h2>分析结果</h2></div><span id="calc-state" class="pill">等待计算</span></div><div class="metric-grid"><article><small>最大弯矩</small><strong id="moment">—</strong><small>kN·m</small></article><article><small>最大剪力</small><strong id="shear">—</strong><small>kN</small></article><article><small>最大挠度</small><strong id="deflection">—</strong><small>mm（弹性简支梁估算）</small></article><article><small>单端支座反力</small><strong id="reaction">—</strong><small>kN</small></article></div><div class="chart-card"><h3>弯矩示意图</h3><canvas id="chart" height="180"></canvas><p class="hint">图表按当前简化梁模型计算；未考虑组合荷载、二阶效应、材料非线性、连接刚度及规范组合。</p></div><button id="pdf" class="secondary">导出 PDF 分析摘要</button></div>
</section>
<section id="panel-site" class="panel"><p class="eyebrow">03 / FIELD INPUT</p><h2>现场多模态采集</h2><p class="muted">上传现场资料，作为建模与人工复核的输入。媒体识别和自动反演建模将在后续版本接入。</p><div class="upload-grid"><label class="upload">▧<b>现场图片</b><input type="file" accept="image/*" multiple id="photos"></label><label class="upload">▣<b>巡检视频</b><input type="file" accept="video/*" id="videos"></label><label class="upload">◖<b>语音简述</b><input type="file" accept="audio/*" id="audio"></label></div><div id="file-list" class="file-list">尚未选择文件</div><div class="camera-box"><video id="camera" autoplay playsinline muted></video><button id="camera-start" class="secondary">开启摄像头预览</button><button id="camera-stop" class="ghost">关闭</button></div><p class="hint">摄像头功能需设备授权及 HTTPS/原生 WebView 支持。此预览不执行自动测量。</p></section>
<section id="panel-project" class="panel"><p class="eyebrow">04 / PROJECT BREAKDOWN</p><h2>建筑与工程主结构拆解</h2><label>建筑或工程名称<input id="project-name" placeholder="例如：某跨河钢桁架桥"></label><label>已知资料 / 结构描述<textarea id="project-desc" rows="4" placeholder="输入结构形式、跨度、材料、施工阶段等已知信息"></textarea></label><button id="breakdown" class="primary">生成结构拆解提纲</button><div id="breakdown-result" class="breakdown muted">输入工程名称后生成结构体系检查提纲。当前不连接外部 AI 或工程数据库。</div></section>
<section id="panel-cases" class="panel"><p class="eyebrow">05 / REFERENCE CASES</p><h2>相似结构应用案例</h2><div class="case-grid"><article class="case"><div class="case-art truss-art">△╱△╲△</div><b>钢桁架桥</b><p>上弦、下弦、腹杆、横联与桥面系；重点关注轴力、节点与整体稳定。</p></article><article class="case"><div class="case-art frame-art">▥ ▥ ▥</div><b>多层框架</b><p>梁柱体系、楼板与支撑；重点关注层间侧移、梁柱内力与节点传力。</p></article><article class="case"><div class="case-art arch-art">⌒⌒⌒</div><b>拱结构</b><p>拱肋、吊杆、横撑与基础；重点关注推力、稳定与支承条件。</p></article></div><p class="hint">案例为结构知识示意，不代表已完成对应工程的数值分析。</p></section>
<footer>Lens · 结构分析辅助工具 <span>计算结果需由具备资质的工程师复核</span></footer>
</main>`;

let scene, camera, renderer, structure;
function init3D(){
 const host=document.querySelector('#three-view'); scene=new THREE.Scene(); scene.background=new THREE.Color('#101b2c');
 camera=new THREE.PerspectiveCamera(42,1,.1,100); camera.position.set(8,6,11); camera.lookAt(0,0,0);
 renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); host.appendChild(renderer.domElement);
 scene.add(new THREE.AmbientLight(0xffffff,1.8)); const light=new THREE.DirectionalLight(0xffffff,2); light.position.set(5,8,6); scene.add(light);
 const grid=new THREE.GridHelper(12,24,'#36516b','#203247'); scene.add(grid); drawStructure('beam');
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)};new ResizeObserver(resize).observe(host);resize();
 let dragging=false,px=0;renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;px=e.clientX});window.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointermove',e=>{if(dragging){camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),(e.clientX-px)*.008);px=e.clientX;camera.lookAt(0,0,0)}});
 function loop(){requestAnimationFrame(loop);renderer.render(scene,camera)}loop();
}
function drawStructure(type){
 if(!scene)return;if(structure)scene.remove(structure);structure=new THREE.Group();
 const mat=new THREE.MeshStandardMaterial({color:'#62a8e8',metalness:.45,roughness:.35});
 const supportMat=new THREE.MeshStandardMaterial({color:'#4ac49a'});const loadMat=new THREE.MeshStandardMaterial({color:'#ff9d55'});
 function bar(a,b,r=.055,m=mat){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());structure.add(mesh)}
 const L=4;
 if(type==='cantilever'){bar([0,0,0],[L,0,0]);for(let i=0;i<5;i++)bar([L*i/5,0,0],[L*i/5,-.35,0],.035,supportMat)}
 else if(type==='truss'){const pts=[[0,0,0],[1,1.2,0],[2,0,0],[3,1.2,0],[4,0,0]];for(let i=0;i<4;i++)bar(pts[i],pts[i+1]);for(let i=0;i<4;i++)bar(pts[i],pts[i+1+(i%2===0?0:0)]);for(let i=0;i<4;i++)if(i%2===0)bar(pts[i],[i+1,0,0]);}
 else bar([-L/2,0,0],[L/2,0,0]);
 for(const x of [-L/2,L/2]){const s=new THREE.Mesh(new THREE.ConeGeometry(.22,.35,3),supportMat);s.position.set(x,-.25,0);s.rotation.z=Math.PI;structure.add(s)}
 for(let i=0;i<5;i++){const x=-1.6+i*.8;bar([x,1.0,0],[x,.15,0],.025,loadMat)}
 scene.add(structure);
}
function calculate(){
 const L=Math.max(.1,Number(document.querySelector('#span').value)||8),w=Math.max(0,Number(document.querySelector('#load').value)||0),E=Math.max(.1,Number(document.querySelector('#modulus').value)||200)*1e9,I=Math.max(1e-12,Number(document.querySelector('#inertia').value)||.0008);
 const M=w*L*L/8,V=w*L/2,delta=5*(w*1000)*Math.pow(L,4)/(384*E*I)*1000,R=w*L/2;
 document.querySelector('#moment').textContent=M.toFixed(2);document.querySelector('#shear').textContent=V.toFixed(2);document.querySelector('#deflection').textContent=delta.toFixed(3);document.querySelector('#reaction').textContent=R.toFixed(2);document.querySelector('#calc-state').textContent='示例计算完成';drawChart(M,L);return {L,w,E:E/1e9,I,M,V,delta,R};
}
function drawChart(M,L){const c=document.querySelector('#chart'),ctx=c.getContext('2d'),dpr=devicePixelRatio||1,w=c.clientWidth;c.width=w*dpr;c.height=180*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,180);ctx.strokeStyle='#6baee9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,25);for(let i=0;i<=100;i++){const x=20+(w-40)*i/100,y=25+Math.sin(Math.PI*i/100)*105;ctx.lineTo(x,y)}ctx.stroke();ctx.fillStyle='#9fb4ca';ctx.font='12px sans-serif';ctx.fillText('简支梁弯矩分布示意 · Mmax = '+M.toFixed(2)+' kN·m',20,165)}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.panel').forEach(x=>x.classList.toggle('active',x.id==='panel-'+b.dataset.tab))});
document.querySelector('#preset').onchange=e=>{const p=e.target.value;drawStructure(p);document.querySelector('#span').value=p==='beam'?8:p==='cantilever'?4:12;document.querySelector('#load').value=p==='truss'?2:5;};
document.querySelector('#analyze').onclick=calculate;
document.querySelector('#pdf').onclick=()=>{const r=calculate(),pdf=new jsPDF();pdf.setFont('helvetica');pdf.setFontSize(18);pdf.text('Lens Structural Analysis Summary',14,18);pdf.setFontSize(11);pdf.text('Simplified simply-supported beam example',14,28);const lines=['Span: '+r.L+' m','Uniform load: '+r.w+' kN/m','Elastic modulus: '+r.E+' GPa','Second moment of area: '+r.I+' m^4','Maximum bending moment: '+r.M.toFixed(3)+' kN.m','Maximum shear: '+r.V.toFixed(3)+' kN','Estimated maximum deflection: '+r.delta.toFixed(4)+' mm','Support reaction (each): '+r.R.toFixed(3)+' kN','','Model assumptions: linear elastic, prismatic simply supported beam, uniform load.','Not a certified engineering design or safety assessment.'];let y=42;lines.forEach(t=>{pdf.text(t,14,y);y+=9});pdf.save('Lens-analysis-summary.pdf')};
const inputs=['photos','videos','audio'];inputs.forEach(id=>document.querySelector('#'+id).onchange=e=>{document.querySelector('#file-list').textContent=inputs.flatMap(k=>[...document.querySelector('#'+k).files].map(f=>f.name)).join(' · ')||'尚未选择文件'});
let stream;document.querySelector('#camera-start').onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});document.querySelector('#camera').srcObject=stream}catch(e){alert('无法开启摄像头：请检查权限，并在 HTTPS 或原生应用中运行。')}};
document.querySelector('#camera-stop').onclick=()=>{stream?.getTracks().forEach(t=>t.stop());document.querySelector('#camera').srcObject=null};
document.querySelector('#breakdown').onclick=()=>{const name=document.querySelector('#project-name').value.trim(),desc=document.querySelector('#project-desc').value.trim();document.querySelector('#breakdown-result').innerHTML=name?'<b>'+escapeHtml(name)+'</b><ol><li>识别体系：梁、柱、桁架、拱、索、壳或组合结构</li><li>划分子系统：主体承重、楼盖/桥面、支撑、连接与基础</li><li>梳理传力路径：面荷载 → 次构件 → 主构件 → 支座/基础</li><li>核对材料、几何尺寸、边界条件与施工阶段</li><li>建立计算模型并检查强度、刚度、稳定与整体性</li></ol><p>已知资料：'+escapeHtml(desc||'未提供')+'</p><p class="hint">此为结构拆解检查提纲，不是对该工程真实结构的自动识别或鉴定。</p>':'请先输入工程名称'};
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
init3D();calculate();