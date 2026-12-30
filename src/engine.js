const ENGINE_MANIFEST = "/engine/engine-manifest.json";

export class StockfishEngine {
  constructor(onStatus=()=>{}) { this.onStatus=onStatus;this.worker=null;this.ready=false;this.pending=null;this.initPromise=null;this.initResolve=null;this.readyResolve=null; }
  async init(){if(this.ready)return;if(this.initPromise)return this.initPromise;this.initPromise=this._init();try{await this.initPromise;}finally{this.initPromise=null;}}
  async _init(){
    this.onStatus("جارٍ تحميل Stockfish 19…");
    const response=await fetch(ENGINE_MANIFEST,{cache:"no-store"});if(!response.ok)throw new Error("ملفات المحرك غير موجودة. نفّذ npm install وتأكد من نجاح postinstall.");
    const manifest=await response.json();if(!manifest.js||!manifest.wasm)throw new Error("ملف تعريف المحرك غير مكتمل.");
    this.worker=new Worker(`/engine/${manifest.js}`);this.worker.onmessage=({data})=>this._handle(String(data));
    this.worker.onerror=e=>{const err=new Error("فشل تحميل Stockfish WebAssembly");this.pending?.reject(err);this.initReject?.(err);this.readyReject?.(err);this.pending=null;this.onStatus("خطأ في المحرك");};
    await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error("انتهت مهلة بدء المحرك")),45000);this.initResolve=()=>{clearTimeout(t);resolve();};this.initReject=e=>{clearTimeout(t);reject(e);};this.worker.postMessage("uci");});
    await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(new Error("Stockfish لم يستجب لأمر isready")),45000);this.readyResolve=()=>{clearTimeout(t);resolve();};this.readyReject=e=>{clearTimeout(t);reject(e);};this.worker.postMessage("isready");});
    this.ready=true;this.onStatus("Stockfish 19 جاهز");
  }
  _handle(line){if(line==="uciok")this.initResolve?.();if(line==="readyok")this.readyResolve?.();if(this.pending){this.pending.lines.push(line);if(line.startsWith("bestmove ")){const p=this.pending;this.pending=null;p.resolve(parseOutput(p.lines));}}}
  async analyse(fen,{depth=12,multipv=3}={}){
    if(!this.ready)await this.init();if(this.pending)throw new Error("المحرك مشغول بتحليل آخر");
    return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{this.pending=null;this.worker?.terminate();this.worker=null;this.ready=false;reject(new Error("انتهت مهلة تحليل الوضعية؛ أُعيد ضبط المحرك"));},120000);
      this.pending={lines:[],resolve:v=>{clearTimeout(timeout);resolve(v);},reject:e=>{clearTimeout(timeout);reject(e);}};
      this.worker.postMessage(`setoption name MultiPV value ${Math.max(1,Math.min(5,multipv))}`);
      this.worker.postMessage(`position fen ${fen}`);this.worker.postMessage(`go depth ${Math.max(8,Math.min(22,depth))}`);
    });
  }
  terminate(){
    const stopped=new Error("تم إيقاف التحليل");
    this.initReject?.(stopped);this.readyReject?.(stopped);
    if(this.worker){try{this.worker.postMessage("stop");this.worker.postMessage("quit");}catch{}this.worker.terminate();}
    this.pending?.reject(stopped);this.worker=null;this.ready=false;this.pending=null;
  }
}
function parseOutput(lines){
  const infos=new Map();let bestmove=null;
  for(const line of lines){if(line.startsWith("info ")){const pv=line.match(/\bpv (.+)$/);if(!pv)continue;const multipv=Number(line.match(/\bmultipv (\d+)/)?.[1]||1);const depth=Number(line.match(/\bdepth (\d+)/)?.[1]||0);const cp=line.match(/\bscore cp (-?\d+)/);const mate=line.match(/\bscore mate (-?\d+)/);const old=infos.get(multipv);if(!old||depth>=old.depth)infos.set(multipv,{multipv,depth,scoreCp:cp?Number(cp[1]):null,mate:mate?Number(mate[1]):null,pv:pv[1].trim().split(/\s+/)});}
    if(line.startsWith("bestmove "))bestmove=line.split(/\s+/)[1];}
  return {lines:[...infos.values()].sort((a,b)=>a.multipv-b.multipv),bestmove};
}
