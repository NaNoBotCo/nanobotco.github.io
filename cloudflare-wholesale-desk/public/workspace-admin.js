// Presentation preferences only. No changes to catalog, documents or permissions.
(function(global){
'use strict';
function normalizeWorkspaceDisplay(raw={}){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid workspace display settings");
 const clean=(v,fallback,max)=>{if(v==null)return fallback;if(typeof v!=="string"||v.trim().length>max)throw Error("Display text exceeds allowed length");return v.trim()||fallback};
 const title=clean(raw.title,"Wholesale Desk",64),subtitle=clean(raw.subtitle,"Pricing · Orders · Traceability",100);
 const density=raw.density??"comfortable",landing=raw.landing??"dashboard";
 if(!["comfortable","compact"].includes(density))throw Error("Invalid display density");
 if(!["dashboard","customers","settings"].includes(landing))throw Error("Invalid start page");
 return {title,subtitle,density,landing};
}
global.WorkspaceAdmin=Object.freeze({normalizeWorkspaceDisplay});
})(globalThis);
