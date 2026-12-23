import {useCallback,useEffect,useRef,useState} from 'react';

export default function useMapLocation(onLocated){
  const request=useRef(0);
  const [geo,setGeo]=useState({loading:false,message:''});
  useEffect(()=>()=>{++request.current},[]);
  const locate=useCallback((afterLocated)=>{
    const id=++request.current;
    if(!navigator.geolocation){
      setGeo({loading:false,message:'Location is not supported on this device.'});return;
    }
    setGeo({loading:true,message:'Finding your location…'});
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if(id!==request.current)return;
      const {latitude:lat,longitude:lng}=coords;
      if(!Number.isFinite(lat)||!Number.isFinite(lng)){
        setGeo({loading:false,message:'Could not determine your location.'});return;
      }
      onLocated({lat,lng});
      setGeo({loading:false,message:'Centered on your location.'});
      if(typeof afterLocated==='function')afterLocated({lat,lng});
    },error=>{
      if(id!==request.current)return;
      setGeo({loading:false,message:error.code===1?'Location permission denied. You can still explore the map.':'Could not find your location. Please try again.'});
    },{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
  },[onLocated]);
  const clear=useCallback(()=>{++request.current;setGeo({loading:false,message:''})},[]);
  return {...geo,locate,clear};
}
