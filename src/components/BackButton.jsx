import {useNavigate} from 'react-router-dom';

// In an installed app there may be no browser Back control. Direct links
// fall back to the relevant parent instead of leaving the Atti Spot app.
export default function BackButton({to='/',children='← Back',className=''}) {
  const navigate=useNavigate();
  return <button type="button" className={'atti-action atti-back '+className} onClick={()=>{
    if(Number(window.history.state?.idx)>0) navigate(-1);
    else navigate(to);
  }}>{children}</button>;
}
