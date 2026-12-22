import {usePlan} from '../Planner';
import { useDirectory } from '../DirectoryContext.jsx';
import { useAppLocation } from '../LocationContext.jsx';

export default function DataBanner() {
  const { location } = useAppLocation(); const d=useDirectory();
  const {offline}=usePlan(); if(offline)return <p className="databar">Low data mode · Saved and local listings only. Samples are marked Demo.</p>;
  const waiting=d.osmStatus==='loading' || d.foodStatus==='loading';
  const error=d.osmStatus==='error'||d.foodStatus==='error';
  return <div className={'databar'+(d.status==='error'?' err':'')} role="status">
    {d.foodStatus==='ok' && <span>Food listings from <a href="https://indiarestros.com/sources" target="_blank" rel="noopener noreferrer">IndiaRestros</a> ({d.foodCount} source records{d.foodCapped?', limited results':''}). </span>}
    {d.osmStatus==='ok' && <span>Other map data from OpenStreetMap contributors. </span>}
    {waiting && <span>Loading additional places in {location.name}… </span>}
    {d.osmStatus==='error' && <span>OpenStreetMap data unavailable. </span>}
    {d.foodStatus==='error' && <span>Restaurant data unavailable. </span>}
    {d.usingDemo && <span>Sample places are marked Demo. </span>}
    <span>Manual listings remain visible. Details may be out of date.</span>
    {error && <button className="chip" onClick={d.retry}>Retry</button>}
  </div>;
}
