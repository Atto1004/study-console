/* ============================================================
   SSAEM-API LAYER — 김주영 스앵님을 API 크레딧으로 (2026-12-07)
   - atom 밖(GitHub Pages·아티팩트·다른 기기)에서도 스앵님에게 질문할 수 있게, Claude API 크레딧으로 도는
     스앵님 서버(ssaem-api/ 폴더, Vercel 배포)에 연결한다.
   - ① 화면 오른쪽 아래 「스앵님」 버튼 → ssaem.html(전체 대화·자료 정리·PDF/판서 사진 업로드)
     ② 덱/노트 뷰어의 기존 「질문」 패널(V45) → 연결 설정이 있으면 API 서버로 보낸다(덱 문맥 그대로 붙음).
   - atom 안(/study/)에서는 기존 atom 대화를 그대로 쓴다. 연결 설정의 「atom 안에서도 API 사용」을 켜면 API로 보낸다.
   - 설정 키: localStorage "mc-ssaem-api" = {url, pw, preferApi}. ssaem.html 과 공유한다.
   - 대화 기록(Claude에게 다시 보내는 블록)은 받은 그대로 저장하고 수정하지 않는다(중간을 고치면 맥락이 깨짐).
   ============================================================ */
(function(){
  if(window.SSAEM_API) return;
  var KEY="mc-ssaem-api", KEY_MSGS="mc-ssaem-panel-msgs";
  var S=window.SSAEM_API={};
  var ls={
    get:function(k,d){ try{ var v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} },
    del:function(k){ try{ localStorage.removeItem(k); }catch(e){} }
  };
  var hosted=function(){ return !!window.ATOM_HOSTED; };
  S.cfg=function(){ var c=ls.get(KEY,null); return (c&&c.url&&c.pw)?c:null; };
  S.active=function(){ var c=S.cfg(); return !!c&&(!hosted()||c.preferApi===true); };
  S.url=function(p){ return String(S.cfg().url).replace(/\/+$/,"")+p; };

  /* ---------- ① 떠 있는 스앵님 버튼 ---------- */
  var css=document.createElement("style"); css.id="ssaemApiCss";
  css.textContent=[
    "#ssaemFab{position:fixed;right:16px;bottom:calc(24px + env(safe-area-inset-bottom));z-index:60;display:flex;align-items:center;gap:8px;",
    "padding:6px 14px 6px 6px;border-radius:999px;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--line,#ddd);",
    "box-shadow:0 6px 20px rgba(0,0,0,.18);font:600 14px/1 inherit;text-decoration:none}",
    "#ssaemFab img{width:36px;height:36px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:var(--accent,#2f6b4f)}",
    "@media(max-width:860px){#ssaemFab{bottom:calc(84px + env(safe-area-inset-bottom));padding:4px;}#ssaemFab span{display:none}#ssaemFab img{width:44px;height:44px}}",
    "body.ntv-on #ssaemFab{display:none}",
    ".v45-api-bar{display:flex;gap:6px;align-items:center;padding:6px 12px;border-bottom:1px solid var(--line);font-size:12px;color:var(--ink-3);flex:0 0 auto}",
    ".v45-api-bar a,.v45-api-bar button{font-size:12px}"
  ].join("");
  document.head.appendChild(css);
  var fab=document.createElement("a");
  fab.id="ssaemFab"; fab.href="ssaem.html"; fab.title="김주영 스앵님에게 질문 · 자료 정리";
  fab.setAttribute("aria-label","김주영 스앵님에게 질문");
  fab.innerHTML='<img src="notes/classroom/assets/tutor/neutral.png" alt="" onerror="this.style.visibility=\'hidden\'"><span>스앵님에게 질문</span>';
  document.body.appendChild(fab);

  /* ---------- ② 기존 질문 패널(V45)을 API 서버로 ---------- */
  var V45=window.V45; if(!V45) return;
  var orig={toggle:V45.toggle,submit:V45.submit,send:V45.send,loadHistory:V45.loadHistory,renderInput:V45.renderInput,ensure:V45.ensure};
  S.history=ls.get(KEY_MSGS,[]);   /* Claude에게 보내는 원본 블록 */
  S.nextId=1;

  /* 저장된 원본 블록 → 패널 말풍선 */
  S.toView=function(){
    var text=function(c){ return typeof c==="string"?c:(c||[]).filter(function(b){return b.type==="text";}).map(function(b){return b.text;}).join("\n\n"); };
    S.nextId=1;
    V45.msgs=S.history.map(function(m){ return {id:S.nextId++,role:m.role==="user"?"user":"assistant",text:text(m.content)}; }).slice(-60);
  };

  S.bar=function(){
    var p=document.getElementById("v45Panel"); if(!p) return;
    var bar=document.getElementById("v45ApiBar");
    if(!S.active()){ if(bar) bar.remove(); return; }
    if(!bar){
      bar=document.createElement("div"); bar.id="v45ApiBar"; bar.className="v45-api-bar";
      bar.innerHTML='<span style="flex:1">API 크레딧으로 답합니다</span><button class="btn xs" id="v45ApiNew">새 대화</button><a class="btn xs" href="ssaem.html">크게 보기</a>';
      var head=p.querySelector(".v45-h"); head.parentNode.insertBefore(bar,head.nextSibling);
      document.getElementById("v45ApiNew").onclick=function(){
        if(V45.req) return;
        if(S.history.length&&!confirm("패널 대화를 지우고 새로 시작할까요?")) return;
        S.history=[]; ls.del(KEY_MSGS); V45.msgs=[]; V45.live=[]; V45.renderMsgs(); V45.setState("idle");
      };
    }
  };

  V45.ensure=function(){ orig.ensure(); S.bar(); };

  /* 스앵님 답의 수식($...$, $$...$$)을 KaTeX로 그린다. KaTeX는 패널을 처음 쓸 때만 불러온다 */
  S.katex=null;
  S.loadKatex=function(){
    if(S.katex) return S.katex;
    S.katex=new Promise(function(ok){
      var l=document.createElement("link"); l.rel="stylesheet"; l.href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"; document.head.appendChild(l);
      var sc=document.createElement("script"); sc.src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"; sc.onload=function(){ ok(true); }; sc.onerror=function(){ ok(false); }; document.head.appendChild(sc);
    });
    return S.katex;
  };
  var unesc=function(t){ var d=document.createElement("textarea"); d.innerHTML=t; return d.value; };
  S.math=function(){
    if(!window.katex) return;
    var bs=document.querySelectorAll("#v45Msgs .v45-m.assistant .v45-b");
    for(var i=0;i<bs.length;i++){
      var el=bs[i]; if(el.dataset.math===el.innerHTML.length+"") continue;
      var h=el.innerHTML.replace(/<br>/g,"\n");
      var r=function(tex,disp){ try{ return katex.renderToString(unesc(tex.replace(/\n/g," ")),{displayMode:disp,throwOnError:false}); }catch(e){ return tex; } };
      h=h.replace(/\n*\$\$([\s\S]+?)\$\$\n*/g,function(_,t){ return r(t,true); })
         .replace(/(^|[^\\$])\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g,function(_,p,t){ return p+r(t,false); });
      el.innerHTML=h.replace(/\n/g,"<br>"); el.dataset.math=el.innerHTML.length+"";
    }
  };
  var _render=V45.renderMsgs;
  V45.renderMsgs=function(soft){ _render(soft); if(S.active()&&!soft){ S.loadKatex().then(S.math); } };

  V45.renderInput=function(){
    if(!S.active()) return orig.renderInput();
    var ta=document.getElementById("v45In"), b=document.getElementById("v45Send"); if(!ta) return;
    var lock=!!V45.req; ta.disabled=lock; b.disabled=lock;
    if(V45.draftKeep){ ta.value=V45.draftKeep; V45.draftKeep=""; }
  };

  V45.loadHistory=function(){ if(!S.active()) return orig.loadHistory(); return Promise.resolve(true); };

  V45.toggle=function(){
    if(!S.active()){
      if(!hosted()&&!S.cfg()){ toast("스앵님 연결이 필요해요 — 서버 주소와 비밀번호를 넣어 주세요"); location.href="ssaem.html"; return; }
      return orig.toggle();
    }
    V45.ensure();
    var v=document.getElementById("ntv"); V45.open=!v.classList.contains("v45-open"); v.classList.toggle("v45-open",V45.open);
    try{ localStorage.setItem("mc-qa-open",V45.open?"1":"0"); }catch(e){}
    if(V45.open){
      V45.mode="study"; V45.renderHead();
      var n=document.querySelector("#v45Panel .v45-ht .v45-mut"); if(n) n.textContent="학습앱 전용 AI · API 크레딧";
      V45.askCtx(); V45.renderChip(); S.toView(); V45.live=[]; V45.renderMsgs(); V45.setState(V45.req?V45.state:"idle");
    }
  };

  V45.submit=function(){
    if(!S.active()) return orig.submit();
    var ta=document.getElementById("v45In"); if(!ta) return; var t=ta.value.trim(); if(!t||V45.req) return;
    var use=document.getElementById("v45Use")&&document.getElementById("v45Use").checked; var saveCtx=V45.ctx; if(!use) V45.ctx=null;
    V45.mode="study"; var prompt=V45.prompt(t); V45.ctx=saveCtx; V45.draft=""; ta.value="";
    return S.send(t,prompt);
  };

  S.send=function(shown,prompt){
    var req={start:Date.now(),cur:null}; V45.req=req;
    S.history.push({role:"user",content:[{type:"text",text:prompt}]});
    V45.live=[{role:"user",text:prompt,provisional:true}]; V45.renderMsgs();
    V45.setState("sending");
    var fail=function(msg){
      S.history.pop();   /* 실패한 질문은 맨 끝에서만 뺀다 */
      V45.live=[]; V45.req=null; V45.draftKeep=shown; V45.renderMsgs(); V45.setState("error",msg);
    };
    return fetch(S.url("/api/chat"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:S.cfg().pw,messages:S.history})})
      .then(function(r){
        if(r.status===401) throw new Error("비밀번호가 틀렸어요 — 「크게 보기」의 연결에서 고쳐 주세요");
        if(!r.ok||!r.body) throw new Error("서버 "+r.status);
        var reader=r.body.getReader(), dec=new TextDecoder("utf-8"), buf="", done=null;
        req.cur={role:"assistant",text:"",provisional:true}; V45.live.push(req.cur); V45.setState("running","생각하는 중");
        var pump=function(){ return reader.read().then(function(x){
          if(x.done) return;
          buf+=dec.decode(x.value,{stream:true}); var i;
          while((i=buf.indexOf("\n"))>=0){
            var line=buf.slice(0,i); buf=buf.slice(i+1); if(!line.trim()) continue;
            var ev=JSON.parse(line);
            if(ev.type==="text"){ req.cur.text+=ev.text; V45.stateExtra="답하는 중"; V45.renderMsgs(true); }
            else if(ev.type==="done") done=ev;
            else if(ev.type==="error") throw new Error(ev.error);
          }
          return pump();
        }); };
        return pump().then(function(){
          if(!done) throw new Error("답변이 중간에 끊겼어요");
          if(done.stop_reason==="refusal") throw new Error("이 질문에는 답할 수 없다고 해요. 표현을 바꿔 주세요");
          S.history.push({role:"assistant",content:done.content}); ls.set(KEY_MSGS,S.history);
          V45.req=null; V45.live=[]; S.toView(); V45.renderMsgs();
          V45.setState(done.stop_reason==="max_tokens"?"error":"idle",done.stop_reason==="max_tokens"?"답이 길어 멈췄어요 — 「이어서」라고 보내 주세요":"");
        });
      })
      .catch(function(e){ fail((e&&e.message)||"연결이 끊겼어요"); });
  };

  /* openNote 가 atom 밖에서 질문 버튼을 흐리게(off) 만드는 것을 API 연결 시 되돌린다 */
  if(typeof openNote==="function"){
    var _open=openNote;
    openNote=function(file,title){ _open(file,title); var b=document.getElementById("v45Btn"); if(b&&S.active()) b.classList.remove("off"); S.bar(); };
  }
})();
