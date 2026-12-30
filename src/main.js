import { Chess } from "chess.js";
import { StockfishEngine } from "./engine.js";
import "./style.css";

const $ = (s) => document.querySelector(s);
const app = $("#app");
let moves = [], cursor = 0, orientation = "w", initialFen = new Chess().fen();
let headers = {}, analyses = [], engine = null, analyzing = false, variation = null;
let retry = null, retrySolved = false, selectedFrom = null;

const labels = {
  brilliant: ["Brilliant", "!!"], great: ["Great", "!"], best: ["Best", "★"],
  excellent: ["Excellent", "✓"], good: ["Good", "●"], tricky: ["Tricky", "!?"],
  book: ["Book", "▤"], inaccuracy: ["Inaccuracy", "?!"], miss: ["Miss", "△"],
  mistake: ["Mistake", "?"], blunder: ["Blunder", "??"]
};
const ar = { brilliant:"عبقرية", great:"رائعة", best:"الأفضل", excellent:"ممتازة", good:"جيدة", tricky:"مُحيّرة", book:"نظرية افتتاحية", inaccuracy:"عدم دقة", miss:"فرصة ضائعة", mistake:"خطأ", blunder:"غلطة فادحة" };
const glyph = { wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙", bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟" };

app.innerHTML = `
<header class="topbar"><div class="brand"><span class="brand-icon">♞</span><div><b>CHESS REVIEW</b><small>STUDIO</small></div></div><div class="top-actions"><span class="pill">مجاني • خاص • بلا حساب</span><button id="flipBtn" class="ghost">⟳ تدوير الرقعة</button></div></header>
<main>
 <section class="intro"><div><p class="eyebrow">GAME REVIEW • ANALYSIS LAB</p><h1>حلّل مباراتك.<br><em>وافهم كل نقلة.</em></h1><p class="sub">تحليل محلي داخل متصفحك بمحرك Stockfish 19. مبارياتك لا تُرفع إلى خادم.</p></div><div class="import-card"><label class="file-label" for="pgnFile">＋ رفع ملف PGN</label><input id="pgnFile" type="file" accept=".pgn,.txt" hidden><span class="or">أو</span><button id="pasteBtn" class="outline">لصق PGN</button><button id="sampleBtn" class="outline">تجربة مثال</button></div></section>
 <section class="workspace">
  <div class="board-column"><div class="player-row"><span class="avatar">♚</span><div><b id="blackName">الأسود</b><small id="blackMeta">—</small></div><strong id="blackEval">—</strong></div>
   <div class="board-wrap"><div id="board" class="board"></div><div class="board-overlay" id="boardOverlay">ارفع ملف PGN لعرض المباراة</div><div class="evalbar" id="evalBar"><div id="evalBarWhite"></div><span id="evalBarText">0.0</span></div></div>
   <div class="player-row"><span class="avatar white">♔</span><div><b id="whiteName">الأبيض</b><small id="whiteMeta">—</small></div><strong id="whiteEval">—</strong></div>
   <div class="nav"><button id="startBtn" title="البداية">|◀</button><button id="prevBtn" title="السابق">◀</button><span id="moveCounter">0 / 0</span><button id="nextBtn" title="التالي">▶</button><button id="endBtn" title="النهاية">▶|</button></div>
  </div>
  <aside class="review-panel"><div class="panel-head"><div><p class="eyebrow">YOUR GAME</p><h2>مراجعة المباراة</h2></div><span class="status" id="engineStatus">المحرك لم يبدأ</span></div>
   <div class="accuracy-grid"><div><small title="تقدير محلي تقريبي وليس CAPS2">دقة الأبيض · تقديرية</small><b id="whiteAccuracy">—</b></div><div><small title="تقدير محلي تقريبي وليس CAPS2">دقة الأسود · تقديرية</small><b id="blackAccuracy">—</b></div></div>
   <div class="analysis-controls"><label for="depthSelect">قوة التحليل</label><select id="depthSelect"><option value="10">سريع</option><option value="12" selected>متوازن</option><option value="15">عميق</option><option value="18">أعمق (أبطأ)</option></select></div>
   <div class="action-row"><button id="analyzeBtn" class="primary" disabled>▶ ابدأ تحليل المباراة</button><button id="stopBtn" class="stop-btn" disabled>إيقاف</button></div>
   <div class="progress-wrap" id="progressWrap"><div id="progressBar"></div></div><div class="progress-label" id="progressLabel"></div>
   <div class="moves-head"><b>النقلات</b><span id="moveCountLabel">0 نقلة</span></div><div id="moveList" class="move-list"><div class="empty">بانتظار ملف PGN…</div></div>
   <div id="moveDetail" class="move-detail"><b>تفاصيل النقلة</b><p>بعد التحليل، اختر أي نقلة لعرض تقييمها وأفضل بديل.</p></div>
   <button id="exportBtn" class="outline export-btn" disabled>↓ تنزيل PGN مع تعليقات التحليل</button>
   <div class="coach-box"><span>✦</span><div><b>تدرّب على إيجاد أفضل نقلة</b><p>استخدم Retry لتحاول إيجاد النقلة بنفسك، ثم اطلب تلميحاً أو شاهد الحل.</p></div></div>
  </aside>
 </section>
 <section class="bottom-grid"><div class="info-card"><p class="eyebrow">EVALUATION</p><h3>منحنى أفضلية المباراة</h3><div id="graph" class="graph-empty">سيظهر الرسم البياني بعد تشغيل التحليل.</div></div><div class="info-card"><p class="eyebrow">GAME SUMMARY</p><h3>ملخص المباراة</h3><div id="summary" class="summary-grid"><div class="empty">حلّل المباراة لإظهار الملخص.</div></div></div></section>
 <section class="classification-card"><div class="moves-head"><b>دليل التصنيفات</b><span>تصنيفات تقريبية مستقلة</span></div><div class="legend" id="legend"></div></section>
 <footer>Chess Review Studio <span>مشروع مستقل غير تابع لـ Chess.com — نتائج التصنيف والدقة تقديرية.</span></footer>
</main>
<div class="modal" id="pgnModal"><div class="modal-card"><button id="closeModal" class="close">×</button><h2>ألصق مباراة PGN</h2><textarea id="pgnText" placeholder='[Event "Casual Game"]&#10;1. e4 e5 2. Nf3 Nc6 ...'></textarea><button id="loadPgnBtn" class="primary">تحميل المباراة</button></div></div>
<div class="modal" id="retryModal"><div class="modal-card retry-card"><button id="closeRetry" class="close">×</button><p class="eyebrow">YOUR TURN</p><h2>اعثر على أفضل نقلة</h2><p id="retryPrompt">ما النقلة التي كنت ستلعبها؟</p><div id="retryChoices" class="retry-choices"></div><div class="retry-tools"><button id="hintBtn" class="outline">تلميح</button><button id="showAnswerBtn" class="outline">إظهار الأفضل</button></div><div id="retryFeedback" class="retry-feedback"></div></div></div>`;

const boardEl = $("#board");
const samplePgn = `[Event "Italian Game Training"]\n[Site "Chess Review Studio"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3 Nxe4 8. O-O Bxc3 9. d5 Bf6 10. Re1 Ne7 *`;

function basePosition(ply) { const g = new Chess(initialFen); for (let i=0;i<ply;i++) g.move(moves[i]); return g; }
function displayPosition() {
  if (!variation) return basePosition(cursor);
  const g = basePosition(variation.ply);
  for (let i=0;i<variation.index;i++) { const u=variation.line[i]; try { g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}); } catch { break; } }
  return g;
}
function renderBoard() {
  const g=displayPosition(), board=g.board(); boardEl.innerHTML="";
  const rows=orientation==="w"?[0,1,2,3,4,5,6,7]:[7,6,5,4,3,2,1,0];
  const cols=orientation==="w"?[0,1,2,3,4,5,6,7]:[7,6,5,4,3,2,1,0];
  rows.forEach((r,ri)=>cols.forEach((c,ci)=>{
    const square=document.createElement("div"); square.className=`square ${(r+c)%2?"dark":"light"}`;
    const p=board[r][c]; if(p){square.textContent=glyph[p.color+p.type];square.classList.add(p.color==="w"?"piece-white":"piece-black");}
    if(ci===0){const n=document.createElement("span");n.className="rank";n.textContent=orientation==="w"?8-r:r+1;square.append(n);}
    if(ri===7){const n=document.createElement("span");n.className="file";n.textContent=String.fromCharCode(orientation==="w"?97+c:104-c);square.append(n);}
    boardEl.append(square);
  }));
  $("#moveCounter").textContent=variation?`خط بديل ${variation.index}/${variation.line.length}`:`${cursor} / ${moves.length}`;
  $("#boardOverlay").style.display=moves.length?"none":"grid";
  const current=variation?null:(cursor>0?analyses[cursor-1]:null);
  const cp=current?.evalWhiteAfter??0;
  const whitePct=Math.max(2,Math.min(98,50+(cp/1200)*100));
  $("#evalBarWhite").style.height=`${whitePct}%`;
  $("#evalBarText").textContent=current?(Math.abs(cp)>=9900?(cp>0?"M+":"M-"):(cp/100).toFixed(1)) : "0.0";
  $("#whiteEval").textContent=current?(cp/100).toFixed(1):"—";
  $("#blackEval").textContent=current?(-cp/100).toFixed(1):"—";
}
function renderMoves() {
  const list=$("#moveList"); if(!moves.length){list.innerHTML='<div class="empty">بانتظار ملف PGN…</div>';return;}
  list.innerHTML="";
  for(let i=0;i<moves.length;i+=2){
    const row=document.createElement("div");row.className="move-row";
    const number=document.createElement("span");number.className="move-num";number.textContent=`${Math.floor(i/2)+1}.`;row.append(number);
    [i,i+1].forEach(idx=>{if(!moves[idx])return;const a=analyses[idx];const btn=document.createElement("button");btn.className=`move-btn ${cursor===idx+1&&!variation?"active":""}`;
      btn.innerHTML=`${moves[idx].san}${a?` <small class="move-grade ${a.classification}">${labels[a.classification][1]}</small>`:""}`;
      btn.title=a?`${ar[a.classification]} — ${a.note}`:moves[idx].san;
      btn.onclick=()=>{variation=null;cursor=idx+1;renderBoard();renderMoves();};row.append(btn);});list.append(row);
  }
  $("#moveCountLabel").textContent=`${moves.length} نقلة`;
  const idx=cursor-1;if(idx>=0)renderMoveDetail(idx);else $("#moveDetail").innerHTML="<b>تفاصيل النقلة</b><p>اختر نقلة من القائمة لعرض تقييمها.</p>";
}
function renderMoveDetail(idx) {
  const a=analyses[idx], box=$("#moveDetail");
  if(!a){box.innerHTML="<b>تفاصيل النقلة</b><p>شغّل التحليل أولاً لعرض أفضل بديل.</p>";return;}
  const bestSan=a.bestMove?uciToSan(new Chess(a.fen),a.bestMove):"—";
  const pv=uciLineToSan(a.fen,a.bestLine).slice(0,9).join(" · ");
  box.innerHTML=`<div class="detail-top"><b>${moves[idx].san} — ${ar[a.classification]}</b><span class="tag ${a.classification}">${labels[a.classification][1]}</span></div><p>${a.note}</p><div class="best-line"><small>أفضل نقلة للمحرك</small><strong dir="ltr">${bestSan}</strong></div><div class="pv-line"><small>الخط الرئيسي</small><span dir="ltr">${pv||"—"}</span></div><div class="detail-actions"><button id="bestBtn" class="outline">Best</button><button id="showLineBtn" class="outline">Show</button><button id="retryThisMove" class="primary">Retry</button></div><div class="variation-controls" id="variationControls" ${variation?"":"hidden"}><button id="variationPrev" class="outline">السابق</button><span id="variationCount"></span><button id="variationNext" class="outline">التالي</button><button id="hideVariation" class="outline">إخفاء</button></div>`;
  $("#bestBtn").onclick=()=>startVariation(idx,false);
  $("#showLineBtn").onclick=()=>startVariation(idx,true);
  $("#retryThisMove").onclick=()=>showRetry(idx);
  if(variation){
    $("#variationControls").hidden=false;updateVariationControls();
    $("#variationPrev").onclick=()=>{variation.index=Math.max(0,variation.index-1);renderBoard();updateVariationControls();};
    $("#variationNext").onclick=()=>{variation.index=Math.min(variation.line.length,variation.index+1);renderBoard();updateVariationControls();};
    $("#hideVariation").onclick=()=>{variation=null;renderBoard();renderMoveDetail(idx);};
  }
}
function startVariation(idx, showAll) { const a=analyses[idx];if(!a?.bestLine?.length)return;const line=showAll?a.bestLine:[a.bestMove||a.bestLine[0]].filter(Boolean);variation={ply:idx,line,index:Math.min(1,line.length)};renderBoard();renderMoveDetail(idx); }
function updateVariationControls(){if(!variation)return;const el=$("#variationCount");if(el)el.textContent=`${variation.index} / ${variation.line.length}`;}
function loadPgn(pgn) {
  if(analyzing)stopAnalysis();
  try {
    const g=new Chess();g.loadPgn(pgn);headers=g.getHeaders();
    initialFen=headers.FEN&&headers.SetUp==="1"?headers.FEN:new Chess().fen();
    moves=g.history({verbose:true});cursor=0;analyses=[];variation=null;
    $("#whiteName").textContent=headers.White||"الأبيض";$("#blackName").textContent=headers.Black||"الأسود";
    $("#whiteMeta").textContent=headers.WhiteElo?`ELO ${headers.WhiteElo}`:"";$("#blackMeta").textContent=headers.BlackElo?`ELO ${headers.BlackElo}`:"";
    $("#analyzeBtn").disabled=!moves.length;$("#exportBtn").disabled=true;$("#stopBtn").disabled=true;
    $("#progressBar").style.width="0%";$("#progressLabel").textContent="";$("#whiteAccuracy").textContent="—";$("#blackAccuracy").textContent="—";
    $("#graph").className="graph-empty";$("#graph").textContent="سيظهر الرسم البياني بعد تشغيل التحليل.";
    $("#summary").innerHTML='<div class="empty">حلّل المباراة لإظهار الملخص.</div>';
    $("#pgnModal").classList.remove("show");renderBoard();renderMoves();
  } catch(e) { alert(`تعذّر قراءة PGN: ${e.message||"تحقق من صحة النص."}`); }
}

// UCI scores are from the side-to-move perspective. Normalize to the mover's perspective.
function scoreForColor(result, rootTurn, color) {
  const line=result.lines?.[0];if(!line)return 0;
  let cp=line.scoreCp;
  if(cp===null||cp===undefined) cp=line.mate===null||line.mate===undefined?0:(line.mate>0?10000:-10000);
  const whiteCp=rootTurn==="w"?cp:-cp;
  return color==="w"?whiteCp:-whiteCp;
}
function expectedPoints(cp) { return 0.5 + 0.5*Math.tanh(cp/420); }
function uciToSan(g,uci) { if(!uci||uci==="(none)")return "—";try{return new Chess(g.fen()).move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}).san;}catch{return uci;} }
function uciLineToSan(fen,line) { const g=new Chess(fen),out=[];for(const u of line||[]){try{out.push(g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]}).san);}catch{break;}}return out; }

const BOOK = [
 ["e4 e5 Nf3 Nc6 Bb5", "Ruy Lopez"], ["e4 e5 Nf3 Nc6 Bc4", "Italian Game"], ["e4 e5 Nf3 Nf6", "Petrov Defense"],
 ["e4 c5 Nf3 d6 d4 cxd4", "Sicilian Defense"], ["e4 c5 Nf3 Nc6 d4", "Sicilian Open"], ["e4 e6 d4 d5 Nc3", "French Defense"],
 ["d4 d5 c4 e6 Nc3 Nf6", "Queen's Gambit Declined"], ["d4 Nf6 c4 g6 Nc3 Bg7", "King's Indian Defense"],
 ["d4 Nf6 c4 e6 Nf3 b6", "Queen's Indian Defense"], ["e4 c6 d4 d5 Nc3 dxe4", "Caro-Kann Defense"],
 ["e4 e5 Nc3 Nf6", "Vienna Game"], ["e4 e5 f4 exf4 Nf3", "King's Gambit"],
 ["d4 d5 c4", "Queen's Gambit"], ["e4 c5", "Sicilian Defense"], ["e4 e5", "Open Game"], ["e4 c6", "Caro-Kann Defense"]
];
function openingName(sanMoves) { const prefix=sanMoves.join(" ");let found=null;for(const [line,name] of BOOK){if(prefix.startsWith(line)&&(!found||line.length>found.line.length))found={line,name};}return found?.name||"افتتاحية غير محددة"; }
function isBookMove(sanMoves) { const prefix=sanMoves.join(" ");return BOOK.some(([line])=>prefix===line||line.startsWith(prefix))&&sanMoves.length<=10; }
function pieceValue(piece){return ({p:1,n:3,b:3,r:5,q:9,k:0})[piece]||0;}
function classifyMove({move,best,after,before,afterPosition,lossCp,lossEp,bestCp,playedCp,sanMoves,index,priorAnalysis}) {
  const uci=move.from+move.to+(move.promotion||"");const isBest=best.bestmove===uci;
  const second=best.lines?.[1];const secondCp=second?.scoreCp??best.lines?.[0]?.scoreCp??0;
  const bestGap=Math.abs(expectedPoints(best.lines?.[0]?.scoreCp??0)-expectedPoints(secondCp));
  if(isBookMove(sanMoves))return "book";
  // Miss: opponent previously erred, and this move gives away a clear tactical/decisive chance.
  if(priorAnalysis&&["blunder","mistake"].includes(priorAnalysis.classification)&&expectedPoints(bestCp)>=0.78&&lossEp>=0.10)return "miss";
  // Brilliant: a near-best sound sacrifice that can be accepted without refuting the sacrifice.
  const reply=after.lines?.[0]?.pv?.[0];
  if(pieceValue(move.piece)>=3&&lossCp<=35&&bestCp<450&&playedCp>-50&&reply&&reply.slice(2,4)===move.to){
    try{const response=new Chess(move.afterFen||before.fen());const capture=response.move({from:reply.slice(0,2),to:reply.slice(2,4),promotion:reply[4]});if(capture?.captured)return "brilliant";}catch{}
  }
  // Great: best move is uniquely important in expected-points terms.
  if(isBest&&bestGap>=0.085&&index>5)return "great";
  // Tricky: sound check / forcing move that is not engine first choice but makes the reply difficult.
  const givesCheck=/[+#]/.test(move.san);
  let createsMajorThreat=false;
  if(afterPosition){
    const enemy=move.color==="w"?"b":"w";
    for(let r=0;r<8&&!createsMajorThreat;r++)for(let c=0;c<8&&!createsMajorThreat;c++){
      const piece=afterPosition.board()[r][c];
      if(!piece||piece.color!==enemy||pieceValue(piece.type)<4)continue;
      const square=String.fromCharCode(97+c)+(8-r);
      try{if(!before.isAttacked(square,move.color)&&afterPosition.isAttacked(square,move.color))createsMajorThreat=true;}catch{}
    }
  }
  if(lossEp<=0.10&&!isBest&&(givesCheck||createsMajorThreat))return "tricky";
  if(lossEp<=0.0025)return "best";
  if(lossEp<=0.02)return "excellent";
  if(lossEp<=0.05)return "good";
  if(lossEp<=0.10)return "inaccuracy";
  if(lossEp<=0.20)return "mistake";
  return "blunder";
}
function noteFor(type,lossCp,lossEp,bestSan,opening) {
  if(type==="book")return `نقلة ضمن خط افتتاحي معروف: ${opening}.`;
  if(type==="brilliant")return "تضحية قوية قريبة من أفضل اختيار، ويبدو أن قبولها لا ينجح تكتيكياً.";
  if(type==="great")return "نقلة حاسمة؛ البدائل المتاحة تخسر قدراً أكبر من فرص النتيجة.";
  if(type==="tricky")return "نقلة عملية مزعجة للخصم، وتتضمن تهديداً مباشراً أو كشاً يصعّب الرد.";
  if(type==="miss")return "كانت هناك فرصة واضحة للاستفادة من خطأ الخصم، لكن النقلة لم تحافظ على تلك الفرصة.";
  return `خسارة متوقعة تقريبية ${Math.round(lossEp*100)} نقطة مئوية (نحو ${Math.round(lossCp)} سنتيبيدق). أفضل بديل: ${bestSan||"غير متاح"}.`;
}
async function analyzeGame() {
  if(analyzing||!moves.length)return;
  analyzing=true;analyses=[];variation=null;$("#analyzeBtn").disabled=true;$("#stopBtn").disabled=false;$("#analyzeBtn").textContent="جارٍ التحليل…";
  $("#progressWrap").classList.add("visible");$("#engineStatus").textContent="جارٍ تشغيل Stockfish 19";
  engine=new StockfishEngine(s=>$("#engineStatus").textContent=s);
  const start=new Chess(initialFen), fenBefore=[];
  for(const m of moves){fenBefore.push(start.fen());start.move(m);}
  try {
    await engine.init();const depth=Number($("#depthSelect").value);
    for(let i=0;i<moves.length;i++) {
      if(!analyzing)break;
      const before=new Chess(fenBefore[i]), mover=before.turn();
      const best=await engine.analyse(before.fen(),{depth,multipv:4});
      const playedMove=before.move(moves[i]);
      const afterFen=before.fen();
      const afterTurn=before.turn();
      const after=await engine.analyse(afterFen,{depth:Math.max(9,depth-1),multipv:2});
      const bestCp=scoreForColor(best,mover,mover);
      const playedCp=scoreForColor(after,afterTurn,mover);
      const lossCp=Math.max(0,bestCp-playedCp);
      const lossEp=Math.max(0,expectedPoints(bestCp)-expectedPoints(playedCp));
      const sanMoves=moves.slice(0,i+1).map(m=>m.san);
      const bestUci=best.bestmove||best.lines?.[0]?.pv?.[0];
      const bestSan=bestUci?uciToSan(before,bestUci):"—";
      const topMoves=best.lines.map(x=>x.pv?.[0]).filter(Boolean);
      const afterPosition=new Chess(afterFen);
      const type=classifyMove({move:moves[i],best,after,before,afterPosition,lossCp,lossEp,bestCp,playedCp,sanMoves,index:i,priorAnalysis:analyses[i-1],afterFen});
      const bestLine=best.lines.find(x=>x.multipv===1)?.pv||best.lines[0]?.pv||[bestUci].filter(Boolean);
      analyses.push({classification:type,lossCp,lossEp,bestMove:bestUci,bestLine,topMoves,bestCp,playedCp,fen:fenBefore[i],note:noteFor(type,lossCp,lossEp,bestSan,openingName(sanMoves)),color:mover,depth,fenAfter:afterFen,evalWhiteAfter:mover==="w"?playedCp:-playedCp});
      const pct=Math.round((i+1)/moves.length*100);$("#progressBar").style.width=pct+"%";$("#progressLabel").textContent=`تحليل النقلة ${i+1} من ${moves.length} (${pct}%)`;
      renderMoves();
    }
    if(analyses.length===moves.length){renderMoves();renderAccuracy();renderGraph();renderSummary();$("#engineStatus").textContent="اكتمل التحليل";$("#exportBtn").disabled=false;$("#analyzeBtn").textContent="✓ إعادة التحليل";}
    else {$("#engineStatus").textContent="أُوقف التحليل";$("#analyzeBtn").textContent="متابعة التحليل";}
  } catch(e) { console.error(e);if(!analyzing){$("#engineStatus").textContent="أُوقف التحليل";}else{$("#engineStatus").textContent="تعذّر التحليل";alert(`حدث خطأ أثناء التحليل: ${e.message}`);$("#analyzeBtn").textContent="إعادة المحاولة";} }
  finally {analyzing=false;engine?.terminate();engine=null;$("#analyzeBtn").disabled=!moves.length;$("#stopBtn").disabled=true;}
}
function stopAnalysis(){if(!analyzing)return;analyzing=false;engine?.terminate();engine=null;$("#engineStatus").textContent="أُوقف التحليل";$("#analyzeBtn").textContent="إعادة التحليل";}
function renderAccuracy(){
  for(const color of ["w","b"]){const list=analyses.filter(x=>x.color===color);if(!list.length)continue;
    // A transparent local proxy based on expected-points loss; this is NOT Chess.com's CAPS2.
    const avg=list.reduce((s,x)=>s+x.lossEp,0)/list.length;
    const proxy=Math.max(0,Math.min(100,100*Math.exp(-8*avg)));
    $(`#${color==="w"?"white":"black"}Accuracy`).textContent=`≈ ${Math.round(proxy)}%`;
  }
}
function renderGraph(){
  const graph=$("#graph"),vals=analyses.map((a,i)=>({x:i,y:a.evalWhiteAfter}));if(!vals.length)return;
  const w=700,h=160,p=14,limit=800;
  const pts=vals.map((v,i)=>`${p+i/Math.max(1,vals.length-1)*(w-2*p)},${h/2-Math.max(-limit,Math.min(limit,v.y))/(2*limit)*h}`).join(" ");
  graph.className="graph";graph.innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line x1="0" y1="${h/2}" x2="${w}" y2="${h/2}" class="zero"/><polyline points="${pts}"/></svg><div class="graph-labels"><span>أفضلية الأسود</span><span>أفضلية الأبيض</span></div>`;
}
function renderSummary(){
  const opening=openingName(moves.slice(0,10).map(m=>m.san));
  const sides=[{key:"w",name:"الأبيض"},{key:"b",name:"الأسود"}];
  const phaseFor=i=>i<20?"الافتتاح":i<60?"وسط اللعب":"النهاية";
  const phaseStats={"الافتتاح":[],"وسط اللعب":[],"النهاية":[]};
  analyses.forEach((a,i)=>phaseStats[phaseFor(i)].push(a));
  const phaseHtml=Object.entries(phaseStats).map(([name,arr])=>{
    if(!arr.length)return `<div class="phase-stat"><small>${name}</small><b>—</b></div>`;
    const loss=arr.reduce((s,a)=>s+a.lossEp,0)/arr.length;
    const score=Math.round(100*Math.exp(-8*loss));
    return `<div class="phase-stat"><small>${name}</small><b>≈ ${score}%</b></div>`;
  }).join("");
  const sideHtml=sides.map(side=>{
    const list=analyses.filter(a=>a.color===side.key);
    const avg=list.length?list.reduce((s,a)=>s+a.lossEp,0)/list.length:0;
    const proxy=Math.round(100*Math.exp(-8*avg));
    const counts=Object.fromEntries(Object.keys(labels).map(k=>[k,list.filter(a=>a.classification===k).length]));
    const badges=Object.entries(counts).filter(([,n])=>n).map(([k,n])=>`<span><i class="tag ${k}">${labels[k][1]}</i>${n} ${ar[k]}</span>`).join("");
    const elo=headers[side.key==="w"?"WhiteElo":"BlackElo"];
    const performance=elo?`<small>تصنيف اللاعب: ${elo}</small><small class="performance-rating">تقييم أداء تجريبي ≈ ${Math.max(100,Math.round(Number(elo)+(proxy-75)*12))}</small>`:`<small class="performance-rating">تقييم الأداء: أضف Elo في PGN لتقدير تجريبي</small>`;
    return `<div class="summary-side"><b>${side.name} · دقة تقريبية ${proxy}%</b>${performance}${badges||"—"}</div>`;
  }).join("");
  const keyMoves=analyses.map((a,i)=>({...a,index:i})).filter(a=>a.lossEp>=0.08).sort((a,b)=>b.lossEp-a.lossEp).slice(0,5);
  const keyHtml=keyMoves.length?keyMoves.map(a=>`<button class="key-move" data-ply="${a.index+1}"><b>${Math.floor(a.index/2)+1}${a.color==="w"?".":"..."} ${moves[a.index].san}</b><span>${ar[a.classification]}</span></button>`).join(""):'<span class="muted">لم تُكتشف لحظات حرجة واضحة وفق العتبة الحالية.</span>';
  $("#summary").innerHTML=`<div class="summary-opening"><small>الافتتاحية المكتشفة</small><b>${opening}</b></div><div class="phase-row">${phaseHtml}</div>${sideHtml}<div class="key-moments"><b>لحظات تستحق المراجعة</b>${keyHtml}</div><p class="summary-note">مؤشرات الدقة ومراحل اللعب تقديرية محلية وليست CAPS2 أو Game Rating الرسمي.</p>`;
  $("#summary").querySelectorAll(".key-move").forEach(btn=>btn.onclick=()=>{variation=null;cursor=Number(btn.dataset.ply);renderBoard();renderMoves();});
}
function exportAnnotatedPgn(){
  if(!analyses.length)return;const g=new Chess(initialFen),out=[];
  for(let i=0;i<moves.length;i++){const a=analyses[i],bestSan=a?.bestMove?uciToSan(g,a.bestMove):"";const comment=a?`${ar[a.classification]}; loss≈${(a.lossEp*100).toFixed(1)}pp; best=${bestSan}; depth=${a.depth}`:"";const played=g.move(moves[i]);out.push(`${i%2===0?`${Math.floor(i/2)+1}. `:""}${played.san}${comment?` {${comment}}`:""}`);}
  const result=headers.Result||"*";const head={...headers,Event:"Chess Review Studio Analysis",Result:result};const headerText=Object.entries(head).map(([k,v])=>`[${k} "${String(v).replaceAll('"','\\"')}"]`).join("\n");
  const blob=new Blob([headerText+"\n\n"+out.join(" ")+` ${result}\n`],{type:"application/x-chess-pgn"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="chess-review-analysis.pgn";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function showRetry(idx){
  const a=analyses[idx];if(!a)return;retry={idx,fen:a.fen,correct:a.bestMove,top:a.topMoves};retrySolved=false;
  $("#retryPrompt").textContent=`الدور على ${a.color==="w"?"الأبيض":"الأسود"}. اختر أفضل نقلة في هذا الموقف.`;
  const legal=new Chess(a.fen).moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||""));
  let candidates=[...new Set([...(a.topMoves||[]),...legal])].slice(0,4);
  if(!candidates.includes(a.bestMove))candidates=[a.bestMove,...candidates].slice(0,4);
  candidates.sort(()=>Math.random()-.5);$("#retryChoices").innerHTML="";$("#retryFeedback").textContent="";
  candidates.forEach(uci=>{const btn=document.createElement("button");btn.className="outline";btn.textContent=uciToSan(new Chess(a.fen),uci);btn.onclick=()=>checkRetry(uci);$("#retryChoices").append(btn);});
  $("#hintBtn").onclick=()=>{$("#retryFeedback").textContent="تلميح: فكّر في الكشات، والقطع المعلّقة، والتهديدات المباشرة.";$("#retryFeedback").className="retry-feedback";};
  $("#showAnswerBtn").onclick=()=>{checkRetry(a.bestMove,true);$("#retryFeedback").textContent=`أفضل نقلة: ${uciToSan(new Chess(a.fen),a.bestMove)}. يمكنك مشاهدة الخط الرئيسي بعد إغلاق هذه النافذة.`;};
  $("#retryModal").classList.add("show");
}
function checkRetry(uci,reveal=false){if(retrySolved&&!reveal)return;if(uci===retry.correct){retrySolved=true;$("#retryFeedback").textContent="أحسنت! وجدت أفضل نقلة بحسب Stockfish عند عمق التحليل الحالي.";$("#retryFeedback").className="retry-feedback success";}else{$("#retryFeedback").textContent="ليست أفضل اختيار للمحرك. راجع الكشات والتهديدات وحاول مجدداً.";$("#retryFeedback").className="retry-feedback";}}

$("#pgnFile").addEventListener("change",async e=>{const f=e.target.files?.[0];if(f)loadPgn(await f.text());e.target.value="";});
$("#pasteBtn").onclick=()=>$("#pgnModal").classList.add("show");$("#closeModal").onclick=()=>$("#pgnModal").classList.remove("show");
$("#loadPgnBtn").onclick=()=>loadPgn($("#pgnText").value);$("#sampleBtn").onclick=()=>loadPgn(samplePgn);
$("#flipBtn").onclick=()=>{orientation=orientation==="w"?"b":"w";renderBoard();};
$("#startBtn").onclick=()=>{variation=null;cursor=0;renderBoard();renderMoves();};$("#prevBtn").onclick=()=>{if(variation){variation.index=Math.max(0,variation.index-1);renderBoard();updateVariationControls();}else{cursor=Math.max(0,cursor-1);renderBoard();renderMoves();}};
$("#nextBtn").onclick=()=>{if(variation){variation.index=Math.min(variation.line.length,variation.index+1);renderBoard();updateVariationControls();}else{cursor=Math.min(moves.length,cursor+1);renderBoard();renderMoves();}};$("#endBtn").onclick=()=>{variation=null;cursor=moves.length;renderBoard();renderMoves();};
$("#analyzeBtn").onclick=analyzeGame;$("#stopBtn").onclick=stopAnalysis;$("#exportBtn").onclick=exportAnnotatedPgn;
$("#closeRetry").onclick=()=>$("#retryModal").classList.remove("show");
$("#legend").innerHTML=Object.entries(labels).map(([k,v])=>`<div><span class="tag ${k}">${v[1]}</span>${ar[k]}</div>`).join("");
window.addEventListener("keydown",e=>{if(["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName))return;if(e.key==="ArrowLeft")$("#prevBtn").click();if(e.key==="ArrowRight")$("#nextBtn").click();if(e.key==="Escape"){$("#pgnModal").classList.remove("show");$("#retryModal").classList.remove("show");}});
renderBoard();renderMoves();
