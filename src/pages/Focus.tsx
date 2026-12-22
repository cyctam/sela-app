import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
export default function Focus(){
 const [duration,setDuration]=useState(60),[remaining,setRemaining]=useState(60),[running,setRunning]=useState(false);
 useEffect(()=>{if(!running)return;const id=window.setInterval(()=>setRemaining(n=>Math.max(0,n-1)),1000);return()=>window.clearInterval(id)},[running]);
 useEffect(()=>{if(remaining===0)setRunning(false)},[remaining]);
 const phase=(duration-remaining)%8<4?'Tarik napas':'Hembuskan napas';
 return <div className="workspace focus-space"><Link className="inline-link" to="/"><ArrowLeft size={16}/> Beranda</Link><section className="workspace-intro"><div><span className="kicker">RUANG JEDA</span><h1>Ambil <i>napas.</i></h1><p>Latihan napas sederhana dengan ritme nyaman. Berhenti kapan saja jika terasa tidak nyaman.</p></div></section><section className="checkin-panel focus-panel"><div className="kicker">PILIH DURASI</div><div className="focus-duration">{[60,180,300].map(n=><button key={n} disabled={running} aria-pressed={duration===n} onClick={()=>{setDuration(n);setRemaining(n)}}>{n/60} menit</button>)}</div><div className={'breath-circle'+(running?' breathing':'')}><span>{running?phase:remaining===0?'Selesai':'Siap'}</span></div><div className="focus-time" role="timer">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</div><div className="focus-controls"><button className="solid-btn" onClick={()=>{if(remaining===0)setRemaining(duration);setRunning(!running)}}>{running?<Pause size={16}/>:<Play size={16}/>} {running?'Jeda':'Mulai'}</button><button className="inline-link" onClick={()=>{setRunning(false);setRemaining(duration)}}><RotateCcw size={16}/> Ulangi</button></div></section></div>
}
