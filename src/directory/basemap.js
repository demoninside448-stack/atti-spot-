// Loaded only on the map page; no API key, paid map service or Netlify proxy.
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';

export const attribution = '<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a>';

export function attachStreetMap(map, dark) {
  // MapLibre requires WebGL2; preserve the pin/road fallback on older devices.
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2');
  if(!gl)throw new Error('WebGL2 unavailable');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const layer=maplibreGL({
    style: 'https://tiles.openfreemap.org/styles/'+(dark?'dark':'liberty'),
    pane: 'streetPane', interactive: false, padding: .1,
    attributionControl:{customAttribution:attribution}
  });
  // Guard the Leaflet adapter's teardown if the browser rejects GL initialization.
  const remove=layer.onRemove;
  layer.onRemove=function(m){
    if(this._glMap){remove.call(this,m);return;}
    this.getContainer()?.remove();
  };
  try{
    layer.addTo(map);
    // Improve the stock monochrome dark style for the site's warm dark theme.
    if(dark){
      const glMap=layer.getMaplibreMap();
      glMap.once('style.load',()=>{
        const apply=(id,key,value)=>{if(glMap.getLayer(id))glMap.setPaintProperty(id,key,value);};
        apply('background','background-color','#34312e');
        apply('water','fill-color','#395a75');apply('waterway','line-color','#699bb9');
        apply('landuse_residential','fill-color','#403a34');
        apply('landcover_wood','fill-pattern',null);apply('landcover_wood','fill-color','#454641');
        apply('landuse_park','fill-color','#454641');
        apply('building','fill-color','#45413c');apply('building','fill-outline-color','#56504a');
        for(const id of ['highway_minor','highway_path','highway_major_subtle','highway_motorway_subtle'])apply(id,'line-color','#8e867d');
        for(const id of ['highway_major_casing','highway_motorway_casing'])apply(id,'line-color','#62574c');
        for(const id of ['highway_major_inner','highway_motorway_inner'])apply(id,'line-color','#d0ae81');
        for(const id of ['railway','railway_minor','railway_transit'])apply(id,'line-color','#96918c');
        for(const l of glMap.getStyle().layers){
          if(l.type==='symbol'&&['place','transportation_name','water_name'].includes(l['source-layer'])){
            apply(l.id,'text-color','#dfd3c5');apply(l.id,'text-halo-color','#34312e');apply(l.id,'text-halo-width',1);
          }
        }
      });
    }
    return layer;
  }
  catch(error){if(map.hasLayer(layer))map.removeLayer(layer);throw error;}
}
