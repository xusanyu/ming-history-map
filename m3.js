/* M3 历史疆域与行政区划图层引擎
 * 只渲染带有来源、时间范围及审核状态的 GeoJSON 要素。
 * 未核验几何不会被绘制，也不以现代边界替代明代边界。
 */
(async function(){
  const yearInput=document.getElementById("year");
  if(!yearInput || typeof map==="undefined") return;
  const layerConfig={
    territory_control:{label:"政权实际控制范围",color:"#c99a50",fill:"#c99a50"},
    administrative:{label:"行政区划边界",color:"#78a79a",fill:"#78a79a"},
    military_control:{label:"军事控制 / 占领区",color:"#bd765d",fill:"#bd765d"},
    disputed:{label:"争议 / 影响范围",color:"#b58ab8",fill:"#b58ab8"}
  };
  const groups={};
  Object.keys(layerConfig).forEach(k=>groups[k]=L.geoJSON(null,{
    style:f=>({color:layerConfig[k].color,weight:2,fillColor:layerConfig[k].fill,fillOpacity:.16,dashArray:k==="disputed"?"5 5":null}),
    pointToLayer:(f,latlng)=>L.circleMarker(latlng,{radius:5,color:layerConfig[k].color,fillColor:layerConfig[k].fill,fillOpacity:.9}),
    onEachFeature:(f,l)=>{
      const p=f.properties||{};
      const box=document.createElement("div");
      const title=document.createElement("strong");title.textContent=p.name||"未命名历史地理要素";
      const desc=document.createElement("div");desc.textContent=p.boundary_note||"暂无边界说明";
      const meta=document.createElement("small");meta.textContent="有效期："+p.valid_from+"—"+p.valid_to+"；可信度："+(p.confidence||"未评定")+"；审核："+(p.review_status||"未标注")+"；来源："+(p.source_title||"未提供");
      box.append(title,document.createElement("br"),desc,document.createElement("br"),meta);
      l.bindPopup(box);
    }
  }));
  let geoData={features:[]},adminData={units:[]};
  try{
    const [g,a]=await Promise.all([
      fetch("./data/ming-historical-layers.geojson",{cache:"no-store"}),
      fetch("./data/ming-admin-units.json",{cache:"no-store"})
    ]);
    if(!g.ok||!a.ok) throw new Error("M3 数据文件未完整部署");
    geoData=await g.json();adminData=await a.json();
  }catch(err){console.error("M3 数据加载失败",err);}
  function inTime(p,y){return Number.isFinite(+p.valid_from)&&Number.isFinite(+p.valid_to)&&y>=+p.valid_from&&y<=+p.valid_to;}
  function refresh(){
    const y=+yearInput.value;
    Object.keys(groups).forEach(k=>{
      groups[k].clearLayers();
      const features=(geoData.features||[]).filter(f=>{
        const p=f.properties||{};
        return p.layer_type===k&&p.review_status==="verified"&&inTime(p,y);
      });
      groups[k].addData({type:"FeatureCollection",features});
      const control=document.getElementById("m3-"+k);
      if(control&&control.checked&&!map.hasLayer(groups[k])) groups[k].addTo(map);
      if(control&&!control.checked&&map.hasLayer(groups[k])) map.removeLayer(groups[k]);
    });
    const count=Object.values(groups).reduce((n,g)=>n+g.getLayers().length,0);
    const status=document.getElementById("m3-status");
    if(status) status.textContent=count
      ? "当前年份 "+y+"：显示 "+count+" 个已审核历史地理要素。"
      : "当前年份 "+y+"：暂无已审核边界几何。目录与图层已就绪，边界数据待来源核验后导入。";
    const list=document.getElementById("m3-admin-list");
    if(list){
      list.innerHTML="";
      (adminData.units||[]).forEach(u=>{
        const item=document.createElement("div");item.className="result";
        const name=document.createElement("strong");name.textContent=u.name;
        const detail=document.createElement("div");detail.className="hint";
        detail.textContent=u.level+" · "+u.geometry_status+" · "+u.notes;
        item.append(name,detail);list.appendChild(item);
      });
    }
  }
  function mountPanel(){
    const sidebar=document.querySelector(".sidebar");
    if(!sidebar)return;
    const old=document.getElementById("m3-controls");if(old)old.remove();
    const section=document.createElement("div");section.id="m3-controls";section.className="group";
    const heading=document.createElement("div");heading.className="section";heading.textContent="M3 历史时空图层";
    section.appendChild(heading);
    Object.entries(layerConfig).forEach(([k,v])=>{
      const label=document.createElement("label");label.className="check";
      const input=document.createElement("input");input.type="checkbox";input.id="m3-"+k;input.checked=true;
      input.addEventListener("change",refresh);
      label.append(input,document.createTextNode(v.label));section.appendChild(label);
    });
    const status=document.createElement("div");status.id="m3-status";status.className="hint";status.style.marginTop="8px";section.appendChild(status);
    const adminHeading=document.createElement("div");adminHeading.className="section";adminHeading.textContent="省级行政区目录（非边界）";
    const adminList=document.createElement("div");adminList.id="m3-admin-list";
    sidebar.insertBefore(section,sidebar.children[1]||null);
    sidebar.insertBefore(adminHeading,sidebar.children[2]||null);
    sidebar.insertBefore(adminList,sidebar.children[3]||null);
  }
  // 移除 M1 的概念示意多边形：M3 不再把它作为疆域显示。
  try{if(typeof window!=="undefined"&&window.__m1Territory)map.removeLayer(window.__m1Territory);}catch(_){}
  mountPanel();
  yearInput.addEventListener("input",refresh);
  yearInput.addEventListener("change",refresh);
  refresh();
})();