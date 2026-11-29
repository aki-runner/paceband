// parts (OFF text) -> 2-colour 3MF. Works in browser and node.
import { zipSync, strToU8 } from "../vendor/fflate.js";
function parseOff(txt){const L=txt.split("\n").map(s=>s.trim()).filter(s=>s&&!s.startsWith("#"));const [nv,nf]=L[0].replace(/^OFF\s*/,"").split(/\s+/).map(Number);
 const vs=[],ts=[];for(let i=0;i<nv;i++){const p=L[1+i].split(/\s+/);vs.push(`<vertex x="${+(+p[0]).toFixed(6)}" y="${+(+p[1]).toFixed(6)}" z="${+(+p[2]).toFixed(6)}"/>`);}
 for(let i=0;i<nf;i++){const p=L[1+nv+i].split(/\s+/).map(Number);for(let k=2;k<p[0];k++)ts.push(`<triangle v1="${p[1]}" v2="${p[k]}" v3="${p[k+1]}"/>`);}
 return `<mesh><vertices>${vs.join("")}</vertices><triangles>${ts.join("")}</triangles></mesh>`;}
const hex=c=>c.toUpperCase();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
export function build3mf({body,text,clip,bandColor,textColor,name="Pace band"}){
 const model=`<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Application">marathonpaceband.akirunner.com</metadata>
<resources>
<basematerials id="1"><base name="Band" displaycolor="${hex(bandColor)}"/><base name="Text" displaycolor="${hex(textColor)}"/></basematerials>
<object id="2" type="model" name="Band" pid="1" pindex="0">${parseOff(body)}</object>
<object id="3" type="model" name="Text" pid="1" pindex="1">${parseOff(text)}</object>
<object id="4" type="model" name="${esc(name)}"><components><component objectid="2"/><component objectid="3"/></components></object>
<object id="5" type="model" name="Clip" pid="1" pindex="0">${parseOff(clip)}</object>
</resources>
<build><item objectid="4"/><item objectid="5"/></build>
</model>`;
 const cfg=`<?xml version="1.0" encoding="UTF-8"?>
<config>
<object id="4"><metadata key="name" value="${esc(name)}"/><metadata key="extruder" value="1"/>
<part id="2" subtype="normal_part"><metadata key="name" value="Band"/><metadata key="extruder" value="1"/></part>
<part id="3" subtype="normal_part"><metadata key="name" value="Text"/><metadata key="extruder" value="2"/></part>
</object>
<object id="5"><metadata key="name" value="Clip"/><metadata key="extruder" value="1"/></object>
</config>`;
 const ct=`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>`;
 const rels=`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`;
 return zipSync({"[Content_Types].xml":strToU8(ct),"_rels/.rels":strToU8(rels),"3D/3dmodel.model":strToU8(model),"Metadata/model_settings.config":strToU8(cfg)},{level:6});
}
