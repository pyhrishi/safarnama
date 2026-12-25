/* Which service draws the maps. OpenStreetMap by default on light pages. On dark pages a map drawn dark, from CARTO, unless you choose
   otherwise in Settings. Whoever draws a map can see which area you look at, so the choice is yours. */
(function(){
'use strict';
const OSM=['https://tile.openstreetmap.org/{z}/{x}/{y}.png','© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>','osm'],DARK=['https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png','© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>','carto'];
const which=()=>PREFS.get('map')==='osm'||PREFS.get('sun')?OSM:DARK;
function base(map){const L=window.L,add=k=>L.tileLayer(k[0],{maxZoom:18,attribution:k[1],className:k[2]}).addTo(map);let k=which(),t=add(k),bad=0;
  /* if the dark map does not answer, fall back to the other one */
  t.on('tileerror',()=>{if(++bad===4&&k===DARK&&navigator.onLine){t.remove();k=OSM;add(k)}});return t}
window.MAPS={base,which:()=>which()[2]};
})();
