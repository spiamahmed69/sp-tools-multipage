/* SP Tools — all tools run 100% in the visitor's browser. No uploads, no server. */
(function(){
"use strict";

/* ---------- pure functions (also exported for Node tests) ---------- */
function countWords(text){
  var t=(text||"");
  var words=t.trim()===""?[]:t.trim().split(/\s+/);
  var sentences=t.trim()===""?[]:t.split(/[।.!?]+/).filter(function(s){return s.trim().length>0;});
  var paras=t.trim()===""?[]:t.split(/\n\s*\n/).filter(function(s){return s.trim().length>0;});
  return {words:words.length, chars:t.length, charsNoSpace:t.replace(/\s/g,"").length,
    sentences:sentences.length, paragraphs:paras.length,
    readingMinutes:Math.max(1,Math.ceil(words.length/200))};
}
function convertCase(text,mode){
  if(mode==="upper")return text.toUpperCase();
  if(mode==="lower")return text.toLowerCase();
  if(mode==="title")return text.toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase();});
  if(mode==="sentence")return text.toLowerCase().replace(/(^\s*[a-z\u0980-\u09FF]|[.!?]\s+[a-z\u0980-\u09FF])/g,function(c){return c.toUpperCase();});
  return text;
}
function reverseText(t){return (t||"").split("").reverse().join("");}
function removeExtraSpaces(t){return (t||"").replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim();}
function charFrequency(t){
  var m={},i,ch; t=t||"";
  for(i=0;i<t.length;i++){ch=t[i]; if(ch.trim()==="")continue; m[ch]=(m[ch]||0)+1;}
  return Object.keys(m).map(function(k){return {ch:k,count:m[k]};}).sort(function(a,b){return b.count-a.count;});
}
var LOREM_EN=["Lorem ipsum dolor sit amet, consectetur adipiscing elit.","Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.","Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.","Duis aute irure dolor in reprehenderit in voluptate velit esse cillum.","Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia."];
var LOREM_BN=["এটি একটি নমুনা লেখা, যা নকশা দেখার জন্য ব্যবহার করা হয়।","বাংলা ভাষায় লেখা এই অনুচ্ছেদটি শুধু উদাহরণ হিসেবে দেওয়া হয়েছে।","নকশা ও বিন্যাস যাচাই করার জন্য এই লেখাটি ব্যবহার করুন।","এই অনুচ্ছেদের কোনো বিশেষ অর্থ নেই, এটি শুধু স্থান পূরণের জন্য।"];
function lorem(paras,lang){
  var src=lang==="bn"?LOREM_BN:LOREM_EN,out=[],i;
  for(i=0;i<paras;i++){out.push(src[i%src.length]+" "+src[(i+1)%src.length]);}
  return out.join("\n\n");
}
var UNITS={
  length:{m:1,km:1000,cm:0.01,mm:0.001,mi:1609.344,ft:0.3048,in:0.0254,yd:0.9144},
  weight:{kg:1,g:0.001,mg:0.000001,lb:0.45359237,oz:0.0283495231,mon:37.3242,ser:0.9331},
  area:{sqm:1,sqft:0.092903,sqkm:1000000,acre:4046.8564224,hectare:10000,decimal:40.4686,shatangsho:40.4686,katha:66.89,bigha:1337.8},
  temperature:{c:"c",f:"f",k:"k"}
};
function convertUnit(value,from,to,group){
  if(group==="temperature"){
    var c=from==="c"?value:from==="f"?(value-32)*5/9:value-273.15;
    return to==="c"?c:to==="f"?c*9/5+32:c+273.15;
  }
  var table=UNITS[group]; if(!table||!(from in table)||!(to in table))return NaN;
  return value*table[from]/table[to];
}
function convertCurrency(amount,rate){return amount*rate;}
var EN_ONES=["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
var EN_TENS=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
function numToWordsEN(n){
  n=Math.floor(Math.abs(n));
  if(n===0)return "zero";
  function under1000(x){
    var s="";
    if(x>=100){s+=EN_ONES[Math.floor(x/100)]+" hundred"; x%=100; if(x)s+=" ";}
    if(x>=20){s+=EN_TENS[Math.floor(x/10)]; if(x%10)s+="-"+EN_ONES[x%10];}
    else if(x>0){s+=EN_ONES[x];}
    return s;
  }
  var parts=[];
  var crore=Math.floor(n/10000000); n%=10000000;
  var lakh=Math.floor(n/100000); n%=100000;
  var thousand=Math.floor(n/1000); n%=1000;
  if(crore)parts.push(under1000(crore)+" crore");
  if(lakh)parts.push(under1000(lakh)+" lakh");
  if(thousand)parts.push(under1000(thousand)+" thousand");
  if(n)parts.push(under1000(n));
  return parts.join(" ");
}
/* Bengali numbers 0-99 are irregular (e.g. 25 = পঁচিশ, not বিশ পাঁচ) — full table. */
var BN_0_99=["শূন্য","এক","দুই","তিন","চার","পাঁচ","ছয়","সাত","আট","নয়","দশ",
"এগারো","বারো","তেরো","চৌদ্দ","পনেরো","ষোলো","সতেরো","আঠারো","ঊনিশ","বিশ",
"একুশ","বাইশ","তেইশ","চব্বিশ","পঁচিশ","ছাব্বিশ","সাতাশ","আটাশ","ঊনত্রিশ","ত্রিশ",
"একত্রিশ","বত্রিশ","তেত্রিশ","চৌত্রিশ","পঁয়ত্রিশ","ছত্রিশ","সাঁইত্রিশ","আটত্রিশ","ঊনচল্লিশ","চল্লিশ",
"একচল্লিশ","বিয়াল্লিশ","তেতাল্লিশ","চুয়াল্লিশ","পঁয়তাল্লিশ","ছেচল্লিশ","সাতচল্লিশ","আটচল্লিশ","ঊনপঞ্চাশ","পঞ্চাশ",
"একান্ন","বায়ান্ন","তিপ্পান্ন","চুয়ান্ন","পঞ্চান্ন","ছাপ্পান্ন","সাতান্ন","আটান্ন","ঊনষাট","ষাট",
"একষট্টি","বাষট্টি","তেষট্টি","চৌষট্টি","পঁয়ষট্টি","ছেষট্টি","সাতষট্টি","আটষট্টি","ঊনসত্তর","সত্তর",
"একাত্তর","বাহাত্তর","তিয়াত্তর","চুয়াত্তর","পঁচাত্তর","ছিয়াত্তর","সাতাত্তর","আটাত্তর","ঊনআশি","আশি",
"একাশি","বিরাশি","তিরাশি","চুরাশি","পঁচাশি","ছিয়াশি","সাতাশি","আটাশি","ঊননব্বই","নব্বই",
"একানব্বই","বিরানব্বই","তিরানব্বই","চুরানব্বই","পঁচানব্বই","ছিয়ানব্বই","সাতানব্বই","আটানব্বই","নিরানব্বই"];
function numToWordsBN(n){
  n=Math.floor(Math.abs(n));
  if(n===0)return "শূন্য";
  function under100(x){return BN_0_99[x];}
  function under1000(x){
    var s="";
    if(x>=100){s+=BN_0_99[Math.floor(x/100)]+"শ"; x%=100; if(x)s+=" ";}
    if(x)s+=under100(x);
    return s;
  }
  var parts=[];
  var crore=Math.floor(n/10000000); n%=10000000;
  var lakh=Math.floor(n/100000); n%=100000;
  var thousand=Math.floor(n/1000); n%=1000;
  if(crore)parts.push(under1000(crore)+" কোটি");
  if(lakh)parts.push(under1000(lakh)+" লাখ");
  if(thousand)parts.push(under1000(thousand)+" হাজার");
  if(n)parts.push(under1000(n));
  return parts.join(" ");
}
function baseConvert(value,fromBase,toBase){
  var n=parseInt(value,fromBase);
  if(isNaN(n))return null;
  return n.toString(toBase).toUpperCase();
}
function percentageCalc(mode,a,b){
  if(mode==="pct")return a*b/100;                 /* a% of b */
  if(mode==="what")return b===0?NaN:a/b*100;      /* a is what % of b */
  if(mode==="change")return a===0?NaN:(b-a)/a*100;/* change from a to b */
  return NaN;
}
function ageCalc(dob,ref){
  var d=new Date(dob),r=ref?new Date(ref):new Date();
  if(isNaN(d)||r<d)return null;
  var y=r.getFullYear()-d.getFullYear(),m=r.getMonth()-d.getMonth(),da=r.getDate()-d.getDate();
  if(da<0){m--;da+=new Date(r.getFullYear(),r.getMonth(),0).getDate();}
  if(m<0){y--;m+=12;}
  var days=Math.floor((r-d)/86400000);
  return {years:y,months:m,days:da,totalDays:days};
}
function bmiCalc(kg,cm){
  var m=cm/100; if(!m||m<=0)return null;
  var bmi=kg/(m*m);
  var cat=bmi<18.5?"ওজন কম (Underweight)":bmi<25?"স্বাভাবিক (Normal)":bmi<30?"অতিরিক্ত ওজন (Overweight)":"স্থূলতা (Obese)";
  return {bmi:bmi,category:cat};
}
function emiCalc(p,annualRate,months){
  var r=annualRate/12/100;
  if(r===0)return p/months;
  var f=Math.pow(1+r,months);
  return p*r*f/(f-1);
}
function discountCalc(price,disc){var d=price*disc/100;return {discount:d,final:price-d};}
function dateDiff(a,b){
  var d1=new Date(a),d2=new Date(b);
  if(isNaN(d1)||isNaN(d2))return null;
  var ms=Math.abs(d2-d1);
  return {days:Math.floor(ms/86400000),hours:Math.floor(ms/3600000),minutes:Math.floor(ms/60000)};
}
function slugify(t){
  return (t||"").toLowerCase().trim().replace(/[^a-z0-9\u0980-\u09FF]+/g,"-").replace(/^-+|-+$/g,"");
}
function passwordStrength(pw){
  var s=0;
  if(pw.length>=8)s++; if(pw.length>=12)s++;
  if(/[a-z]/.test(pw)&&/[A-Z]/.test(pw))s++;
  if(/\d/.test(pw))s++;
  if(/[^A-Za-z0-9]/.test(pw))s++;
  return s; /* 0..5 */
}
function genPassword(len,useLower,useUpper,useDigits,useSymbols,rnd){
  rnd=rnd||Math.random;
  var pool="";
  if(useLower)pool+="abcdefghijklmnopqrstuvwxyz";
  if(useUpper)pool+="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if(useDigits)pool+="0123456789";
  if(useSymbols)pool+="!@#$%^&*()-_=+";
  if(!pool)return "";
  var out="",i;
  for(i=0;i<len;i++)out+=pool[Math.floor(rnd()*pool.length)];
  return out;
}
function randomInt(min,max,rnd){rnd=rnd||Math.random;return Math.floor(rnd()*(max-min+1))+min;}
function b64encode(t){return btoa(unescape(encodeURIComponent(t)));}
function b64decode(t){try{return decodeURIComponent(escape(atob(t)));}catch(e){return null;}}
function urlEncode(t){return encodeURIComponent(t);}
function urlDecode(t){try{return decodeURIComponent(t);}catch(e){return null;}}
function htmlEncode(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function htmlDecode(t){var el=document.createElement("textarea");el.innerHTML=t;return el.value;}
function jsonFormat(t){
  try{return {ok:true,out:JSON.stringify(JSON.parse(t),null,2)};}
  catch(e){return {ok:false,error:String(e.message||e)};}
}
function regexTest(pattern,flags,text){
  try{var re=new RegExp(pattern,flags);var m=text.match(re);return {ok:true,matches:m||[],test:re.test(text)};}
  catch(e){return {ok:false,error:String(e.message||e)};}
}
function genUUID(){
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){
    var r=Math.random()*16|0,v=c==="x"?r:(r&0x3|0x8);return v.toString(16);
  });
}
function hexToRgb(hex){
  hex=hex.replace("#","");
  if(hex.length===3)hex=hex.split("").map(function(c){return c+c;}).join("");
  var n=parseInt(hex,16);
  if(isNaN(n)||hex.length!==6)return null;
  return {r:(n>>16)&255,g:(n>>8)&255,b:n&255};
}
function rgbToHex(r,g,b){
  function h(x){x=Math.max(0,Math.min(255,Math.round(x)));var s=x.toString(16);return s.length===1?"0"+s:s;}
  return "#"+h(r)+h(g)+h(b);
}
function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;
  if(max!==min){var d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===r)h=(g-b)/d+(g<b?6:0);else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;}
  return {h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(((h/60)%2)-1)),m=l-c/2,r=0,g=0,b=0;
  if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
  return rgbToHex((r+m)*255,(g+m)*255,(b+m)*255);
}
function fmtNum(x,dec){
  if(isNaN(x)||!isFinite(x))return "—";
  return Number(x).toFixed(dec===undefined?2:dec);
}
function bnNum(x){return String(x).replace(/\d/g,function(d){return "০১২৩৪৫৬৭৮৯"[+d];});}

/* ---------- DOM helpers ---------- */
function $(id){return document.getElementById(id);}
function out(id,html){var el=$(id);if(el)el.innerHTML=html;}
function showResult(id,html){var el=$(id);if(el){el.classList.remove("hidden");el.innerHTML=html;}}
function copyText(text,btn){
  function done(){if(btn){var o=btn.textContent;btn.textContent="কপি হয়েছে ✓";setTimeout(function(){btn.textContent=o;},1500);}}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done,function(){fallback();});}
  else fallback();
  function fallback(){var ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);done();}
}
function downloadText(filename,text){
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));
  a.download=filename;document.body.appendChild(a);a.click();a.remove();
}
function bindCopyButtons(){
  document.querySelectorAll("[data-copy-target]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var t=$(btn.getAttribute("data-copy-target"));
      if(t)copyText(t.value!==undefined?t.value:t.textContent,btn);
    });
  });
}

/* ---------- tool wiring ---------- */
function initTool(){
  var tool=document.body.getAttribute("data-tool");
  if(!tool)return;
  var H={
  "word-counter":function(){
    $("wc-input").addEventListener("input",function(){
      var c=countWords(this.value);
      out("wc-result","<div class='kv'><div>শব্দ<b>"+bnNum(c.words)+"</b></div><div>অক্ষর<b>"+bnNum(c.chars)+"</b></div><div>অক্ষর (স্পেস ছাড়া)<b>"+bnNum(c.charsNoSpace)+"</b></div><div>বাক্য<b>"+bnNum(c.sentences)+"</b></div><div>অনুচ্ছেদ<b>"+bnNum(c.paragraphs)+"</b></div><div>পড়ার সময় (আনুমানিক)<b>"+bnNum(c.readingMinutes)+" মিনিট</b></div></div>");
    });
  },
  "case-converter":function(){
    document.querySelectorAll("[data-case]").forEach(function(b){
      b.addEventListener("click",function(){
        var t=$("cc-input").value;
        $("cc-output").value=convertCase(t,b.getAttribute("data-case"));
      });
    });
  },
  "text-reverser":function(){
    $("tr-btn").addEventListener("click",function(){$("tr-output").value=reverseText($("tr-input").value);});
  },
  "remove-extra-spaces":function(){
    $("rs-btn").addEventListener("click",function(){$("rs-output").value=removeExtraSpaces($("rs-input").value);});
  },
  "lorem-ipsum":function(){
    $("li-btn").addEventListener("click",function(){
      $("li-output").value=lorem(parseInt($("li-count").value||"3",10),$("li-lang").value);
    });
  },
  "character-frequency":function(){
    $("cf-btn").addEventListener("click",function(){
      var rows=charFrequency($("cf-input").value).slice(0,30);
      if(!rows.length){showResult("cf-result","<p class='muted'>প্রথমে কিছু লেখা লিখুন।</p>");return;}
      var html="<table><tr><th>অক্ষর</th><th>বার</th></tr>"+rows.map(function(r){
        return "<tr><td>"+r.ch.replace(/</g,"&lt;")+"</td><td>"+r.count+"</td></tr>";}).join("")+"</table>";
      showResult("cf-result",html);
    });
  },
  "unit-converter":function(){
    var groups={length:["m","km","cm","mm","mi","ft","in","yd"],weight:["kg","g","mg","lb","oz","mon","ser"],area:["sqm","sqft","sqkm","acre","hectare","decimal","shatangsho","katha","bigha"],temperature:["c","f","k"]};
    var labels={m:"মিটার",km:"কিলোমিটার",cm:"সেন্টিমিটার",mm:"মিলিমিটার",mi:"মাইল",ft:"ফুট",in:"ইঞ্চি",yd:"গজ",kg:"কিলোগ্রাম",g:"গ্রাম",mg:"মিলিগ্রাম",lb:"পাউন্ড",oz:"আউন্স",mon:"মণ",ser:"সের",sqm:"বর্গমিটার",sqft:"বর্গফুট",sqkm:"বর্গকিলোমিটার",acre:"একর",hectare:"হেক্টর",decimal:"ডেসিমেল",shatangsho:"শতাংশ",katha:"কাঠা",bigha:"বিঘা",c:"সেলসিয়াস (°C)",f:"ফারেনহাইট (°F)",k:"কেলভিন (K)"};
    function fill(){
      var g=$("uc-group").value;
      ["uc-from","uc-to"].forEach(function(id){
        var sel=$(id);sel.innerHTML="";
        groups[g].forEach(function(u){var o=document.createElement("option");o.value=u;o.textContent=labels[u];sel.appendChild(o);});
      });
      $("uc-to").selectedIndex=Math.min(1,groups[g].length-1);
    }
    function calc(){
      var v=parseFloat($("uc-value").value);
      if(isNaN(v)){out("uc-result","<p class='error'>সঠিক সংখ্যা লিখুন।</p>");return;}
      var r=convertUnit(v,$("uc-from").value,$("uc-to").value,$("uc-group").value);
      out("uc-result","<p class='big'>"+fmtNum(v,4)+" "+labels[$("uc-from").value]+" = <b>"+fmtNum(r,4)+" "+labels[$("uc-to").value]+"</b></p>");
    }
    $("uc-group").addEventListener("change",function(){fill();calc();});
    ["uc-value","uc-from","uc-to"].forEach(function(id){$(id).addEventListener("input",calc);});
    fill();calc();
  },
  "currency-converter":function(){
    function calc(){
      var a=parseFloat($("cur-amount").value),r=parseFloat($("cur-rate").value);
      if(isNaN(a)||isNaN(r)||r<=0){out("cur-result","<p class='error'>সঠিক পরিমাণ ও রেট লিখুন।</p>");return;}
      var from=$("cur-from").value,to=$("cur-to").value;
      var res=(from==="BDT")?a/r:a*r;
      out("cur-result","<p class='big'>"+fmtNum(a,2)+" "+from+" = <b>"+fmtNum(res,2)+" "+to+"</b></p><p class='small muted'>রেট: 1 "+(from==="BDT"?"USD":"BDT")+" = "+fmtNum(r,2)+" "+(from==="BDT"?"BDT":"USD")+" (আপনার দেওয়া রেট)</p>");
    }
    ["cur-amount","cur-rate","cur-from","cur-to"].forEach(function(id){$(id).addEventListener("input",calc);});
    calc();
  },
  "number-to-words":function(){
    $("nw-btn").addEventListener("click",function(){
      var n=parseInt($("nw-input").value,10);
      if(isNaN(n)||Math.abs(n)>999999999){showResult("nw-result","<p class='error'>০ থেকে ৯৯,৯৯,৯৯,৯৯৯ এর মধ্যে সংখ্যা লিখুন।</p>");return;}
      showResult("nw-result","<p><b>বাংলায়:</b> "+numToWordsBN(n)+"</p><p><b>English:</b> "+numToWordsEN(n)+"</p>");
    });
  },
  "binary-hex-decimal":function(){
    $("bh-btn").addEventListener("click",function(){
      var v=$("bh-input").value.trim(),from=parseInt($("bh-from").value,10);
      var dec=parseInt(v,from);
      if(isNaN(dec)){showResult("bh-result","<p class='error'>এই বেসে সংখ্যাটি সঠিক নয়।</p>");return;}
      showResult("bh-result","<table><tr><th>পদ্ধতি</th><th>মান</th></tr><tr><td>দশমিক (Decimal)</td><td>"+dec+"</td></tr><tr><td>বাইনারি (Binary)</td><td>"+dec.toString(2)+"</td></tr><tr><td>অক্টাল (Octal)</td><td>"+dec.toString(8)+"</td></tr><tr><td>হেক্সাডেসিমেল (Hex)</td><td>"+dec.toString(16).toUpperCase()+"</td></tr></table>");
    });
  },
  "percentage-calculator":function(){
    function calc(){
      var a=parseFloat($("pc-a").value),b=parseFloat($("pc-b").value);
      var mode=$("pc-mode").value,r=percentageCalc(mode,a,b);
      var label=mode==="pct"?a+"% এর "+b+" = ":mode==="what"?a+" হলো "+b+" এর ":a+" থেকে "+b+" এ পরিবর্তন = ";
      out("pc-result",isNaN(r)?"<p class='error'>সঠিক সংখ্যা লিখুন।</p>":"<p class='big'>"+label+"<b>"+fmtNum(r,2)+(mode==="what"||mode==="change"?"%":"")+"</b></p>");
    }
    ["pc-a","pc-b","pc-mode"].forEach(function(id){$(id).addEventListener("input",calc);});
    calc();
  },
  "age-calculator":function(){
    $("age-btn").addEventListener("click",function(){
      var a=ageCalc($("age-dob").value);
      if(!a){showResult("age-result","<p class='error'>সঠিক জন্মতারিখ দিন।</p>");return;}
      showResult("age-result","<div class='kv'><div>বছর<b>"+bnNum(a.years)+"</b></div><div>মাস<b>"+bnNum(a.months)+"</b></div><div>দিন<b>"+bnNum(a.days)+"</b></div><div>মোট দিন<b>"+bnNum(a.totalDays)+"</b></div></div><p class='small muted'>হিসাবটি আপনার ডিভাইসের তারিখ অনুযায়ী।</p>");
    });
  },
  "bmi-calculator":function(){
    function calc(){
      var kg=parseFloat($("bmi-kg").value),cm=parseFloat($("bmi-cm").value);
      if(!kg||!cm){out("bmi-result","");return;}
      var r=bmiCalc(kg,cm);
      out("bmi-result","<p class='big'>BMI: <b>"+fmtNum(r.bmi,1)+"</b></p><p>"+r.category+"</p><p class='small muted'>এটি শিক্ষামূলক হিসাব মাত্র — চিকিৎসা পরামর্শ নয়।</p>");
    }
    ["bmi-kg","bmi-cm"].forEach(function(id){$(id).addEventListener("input",calc);});
  },
  "emi-calculator":function(){
    function calc(){
      var p=parseFloat($("emi-p").value),rate=parseFloat($("emi-rate").value),m=parseInt($("emi-m").value,10);
      if(!p||!m||isNaN(rate)){out("emi-result","");return;}
      var e=emiCalc(p,rate,m),total=e*m;
      out("emi-result","<p class='big'>মাসিক কিস্তি (EMI): <b>৳"+fmtNum(e,2)+"</b></p><p>মোট পরিশোধ: ৳"+fmtNum(total,2)+" &nbsp;|&nbsp; মোট সুদ: ৳"+fmtNum(total-p,2)+"</p>");
    }
    ["emi-p","emi-rate","emi-m"].forEach(function(id){$(id).addEventListener("input",calc);});
    calc();
  },
  "discount-calculator":function(){
    function calc(){
      var p=parseFloat($("dc-price").value),d=parseFloat($("dc-disc").value);
      if(isNaN(p)||isNaN(d)){out("dc-result","");return;}
      var r=discountCalc(p,d);
      out("dc-result","<p class='big'>ছাড়ের পর দাম: <b>৳"+fmtNum(r.final,2)+"</b></p><p>আপনি বাঁচাচ্ছেন: ৳"+fmtNum(r.discount,2)+"</p>");
    }
    ["dc-price","dc-disc"].forEach(function(id){$(id).addEventListener("input",calc);});
    calc();
  },
  "date-difference":function(){
    $("dd-btn").addEventListener("click",function(){
      var r=dateDiff($("dd-a").value,$("dd-b").value);
      if(!r){showResult("dd-result","<p class='error'>দুটি সঠিক তারিখ দিন।</p>");return;}
      showResult("dd-result","<div class='kv'><div>দিন<b>"+bnNum(r.days)+"</b></div><div>ঘণ্টা<b>"+bnNum(r.hours)+"</b></div><div>মিনিট<b>"+bnNum(r.minutes)+"</b></div></div>");
    });
  },
  "password-generator":function(){
    function gen(){
      var len=parseInt($("pw-len").value,10)||12;
      var pw=genPassword(len,$("pw-lower").checked,$("pw-upper").checked,$("pw-digit").checked,$("pw-symbol").checked);
      $("pw-output").value=pw;
      var s=passwordStrength(pw);
      var pct=s/5*100;
      $("pw-meter").innerHTML="<div class='meter'><i style='width:"+pct+"%'></i></div><p>শক্তি: "+["খুব দুর্বল","দুর্বল","মাঝারি","ভালো","শক্তিশালী","খুব শক্তিশালী"][s]+" ("+s+"/৫)</p>";
    }
    $("pw-btn").addEventListener("click",gen);
    ["pw-len","pw-lower","pw-upper","pw-digit","pw-symbol"].forEach(function(id){$(id).addEventListener("input",gen);});
    gen();
  },
  "random-number":function(){
    $("rn-btn").addEventListener("click",function(){
      var min=parseInt($("rn-min").value,10),max=parseInt($("rn-max").value,10);
      if(isNaN(min)||isNaN(max)||max<min){showResult("rn-result","<p class='error'>সঠিক সীমা লিখুন (সর্বোচ্চ ≥ সর্বনিম্ন)।</p>");return;}
      showResult("rn-result","<p class='big'>এলোমেলো সংখ্যা: <b>"+randomInt(min,max)+"</b></p>");
    });
  },
  "color-palette":function(){
    $("cp-btn").addEventListener("click",function(){
      var base=$("cp-base").value, rgb=hexToRgb(base);
      if(!rgb){showResult("cp-result","<p class='error'>সঠিক রং দিন।</p>");return;}
      var hsl=rgbToHsl(rgb.r,rgb.g,rgb.b),cols=[];
      for(var i=0;i<5;i++){cols.push(hslToHex(hsl.h+i*24,hsl.s,hsl.l));}
      showResult("cp-result","<div class='swatches'>"+cols.map(function(c){return "<div class='swatch' style='background:"+c+"' data-hex='"+c+"' title='কপি করতে ক্লিক করুন'>"+c+"</div>";}).join("")+"</div><p class='small muted'>যেকোনো রঙে ক্লিক করলে হেক্স কোড কপি হবে।</p>");
      document.querySelectorAll("#cp-result .swatch").forEach(function(s){s.addEventListener("click",function(){copyText(s.getAttribute("data-hex"),null);});});
    });
  },
  "slug-generator":function(){
    $("sg-btn").addEventListener("click",function(){$("sg-output").value=slugify($("sg-input").value);});
  },
  "json-formatter":function(){
    $("jf-btn").addEventListener("click",function(){
      var r=jsonFormat($("jf-input").value);
      if(r.ok){$("jf-output").value=r.out;out("jf-msg","<p class='ok'>সঠিক JSON ✓</p>");}
      else{$("jf-output").value="";out("jf-msg","<p class='error'>ভুল JSON: "+r.error.replace(/</g,"&lt;")+"</p>");}
    });
  },
  "base64":function(){
    $("b64-enc").addEventListener("click",function(){$("b64-output").value=b64encode($("b64-input").value);});
    $("b64-dec").addEventListener("click",function(){
      var r=b64decode($("b64-input").value.trim());
      $("b64-output").value=r===null?"":r;
      if(r===null)out("b64-msg","<p class='error'>সঠিক Base64 লেখা দিন।</p>");else out("b64-msg","");
    });
  },
  "url-encode":function(){
    $("ue-enc").addEventListener("click",function(){$("ue-output").value=urlEncode($("ue-input").value);});
    $("ue-dec").addEventListener("click",function(){
      var r=urlDecode($("ue-input").value);
      $("ue-output").value=r===null?"":r;
      if(r===null)out("ue-msg","<p class='error'>সঠিক URL-encoded লেখা দিন।</p>");else out("ue-msg","");
    });
  },
  "html-entity":function(){
    $("he-enc").addEventListener("click",function(){$("he-output").value=htmlEncode($("he-input").value);});
    $("he-dec").addEventListener("click",function(){$("he-output").value=htmlDecode($("he-input").value);});
  },
  "regex-tester":function(){
    $("rx-btn").addEventListener("click",function(){
      var r=regexTest($("rx-pattern").value,$("rx-flags").value,$("rx-text").value);
      if(!r.ok){showResult("rx-result","<p class='error'>ভুল Regex: "+r.error.replace(/</g,"&lt;")+"</p>");return;}
      var html="<p>মিলেছে: <b>"+(r.test?"হ্যাঁ ✓":"না")+"</b></p>";
      if(r.matches.length)html+="<p>মিলগুলো:</p><pre>"+r.matches.slice(0,20).join("\n").replace(/</g,"&lt;")+"</pre>";
      showResult("rx-result",html);
    });
  },
  "uuid-generator":function(){
    function gen(){var n=parseInt($("uuid-count").value,10)||1;var arr=[];for(var i=0;i<Math.min(n,20);i++)arr.push(genUUID());$("uuid-output").value=arr.join("\n");}
    $("uuid-btn").addEventListener("click",gen);gen();
  },
  "color-converter":function(){
    function fromHex(){
      var rgb=hexToRgb($("cc-hex").value);
      if(!rgb){out("cc-result","<p class='error'>সঠিক হেক্স কোড দিন (যেমন #4338CA)।</p>");return;}
      var hsl=rgbToHsl(rgb.r,rgb.g,rgb.b);
      out("cc-result","<div class='swatches'><div class='swatch' style='background:"+$("cc-hex").value+"'>প্রিভিউ</div></div><p>RGB: <b>rgb("+rgb.r+", "+rgb.g+", "+rgb.b+")</b></p><p>HSL: <b>hsl("+hsl.h+", "+hsl.s+"%, "+hsl.l+"%)</b></p>");
    }
    $("cc-hex").addEventListener("input",fromHex);
    $("cc-picker").addEventListener("input",function(){$("cc-hex").value=this.value;fromHex();});
    fromHex();
  },
  "gradient-generator":function(){
    function gen(){
      var g="linear-gradient("+$("gg-angle").value+"deg, "+$("gg-c1").value+", "+$("gg-c2").value+")";
      $("gg-preview").style.background=g;
      $("gg-output").value="background: "+g+";";
    }
    ["gg-c1","gg-c2","gg-angle"].forEach(function(id){$(id).addEventListener("input",gen);});
    gen();
  },
  "image-resizer":function(){
    $("ir-file").addEventListener("change",function(){
      var f=this.files[0];if(!f)return;
      var img=new Image();
      img.onload=function(){
        var scale=Math.min(1,parseInt($("ir-width").value,10)/img.width);
        var w=Math.round(img.width*scale),h=Math.round(img.height*scale);
        var cv=document.createElement("canvas");cv.width=w;cv.height=h;
        cv.getContext("2d").drawImage(img,0,0,w,h);
        $("ir-preview").src=cv.toDataURL("image/png");
        $("ir-preview").classList.remove("hidden");
        var a=$("ir-download");a.href=cv.toDataURL("image/png");a.classList.remove("hidden");
        out("ir-info","<p>আসল: "+img.width+"×"+img.height+" → নতুন: "+w+"×"+h+"</p>");
      };
      img.src=URL.createObjectURL(f);
    });
  },
  "world-clock":function(){
    var zones=[["ঢাকা","Asia/Dhaka"],["লন্ডন","Europe/London"],["নিউইয়র্ক","America/New_York"],["দুবাই","Asia/Dubai"],["টোকিও","Asia/Tokyo"],["সিডনি","Australia/Sydney"]];
    function tick(){
      var html=zones.map(function(z){
        var t=new Date().toLocaleString("bn-BD",{timeZone:z[1],hour:"2-digit",minute:"2-digit",second:"2-digit",weekday:"long",day:"numeric",month:"long"});
        return "<div class='clock-card'><b>"+z[0]+"</b><span>"+t+"</span></div>";
      }).join("");
      out("wc-clocks",html);
    }
    tick();setInterval(tick,1000);
  },
  "countdown-timer":function(){
    var iv=null;
    function render(target){
      var diff=target-Date.now();
      if(diff<=0){out("cd-display","<p class='big'>সময় শেষ!</p>");clearInterval(iv);return;}
      var d=Math.floor(diff/86400000),h=Math.floor(diff/3600000)%24,m=Math.floor(diff/60000)%60,s=Math.floor(diff/1000)%60;
      out("cd-display","<p class='big'>"+d+" দিন "+h+" ঘণ্টা "+m+" মিনিট "+s+" সেকেন্ড</p>");
    }
    $("cd-btn").addEventListener("click",function(){
      var t=new Date($("cd-target").value).getTime();
      if(isNaN(t)){out("cd-display","<p class='error'>সঠিক তারিখ ও সময় দিন।</p>");return;}
      clearInterval(iv);render(t);iv=setInterval(function(){render(t);},1000);
    });
  },
  "stopwatch":function(){
    var start=0,elapsed=0,iv=null;
    function fmt(ms){var s=Math.floor(ms/1000);return Math.floor(s/3600)+" : "+String(Math.floor(s/60)%60).padStart(2,"0")+" : "+String(s%60).padStart(2,"0")+"."+String(Math.floor(ms%1000/100)).padStart(1,"0");}
    $("sw-start").addEventListener("click",function(){
      if(iv)return;start=Date.now()-elapsed;iv=setInterval(function(){elapsed=Date.now()-start;$("sw-display").textContent=fmt(elapsed);},100);
    });
    $("sw-stop").addEventListener("click",function(){clearInterval(iv);iv=null;});
    $("sw-reset").addEventListener("click",function(){clearInterval(iv);iv=null;elapsed=0;$("sw-display").textContent="0 : 00 : 00.0";});
  }
  };
  if(H[tool])H[tool]();
}

/* ---------- search filter (home + /tools/) ---------- */
function initSearch(){
  var box=$("tool-search");
  if(!box)return;
  box.addEventListener("input",function(){
    var q=box.value.trim().toLowerCase();
    document.querySelectorAll("[data-tool-card]").forEach(function(card){
      var hay=(card.getAttribute("data-search")||"").toLowerCase();
      card.style.display=(!q||hay.indexOf(q)>-1)?"":"none";
    });
    var empty=$("search-empty");
    if(empty){
      var visible=document.querySelectorAll("[data-tool-card]:not([style*='none'])").length;
      empty.classList.toggle("hidden",visible>0||!q);
    }
  });
  document.querySelectorAll("[data-filter-cat]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var cat=btn.getAttribute("data-filter-cat");
      document.querySelectorAll("[data-filter-cat]").forEach(function(b){b.classList.remove("primary");});
      btn.classList.add("primary");
      document.querySelectorAll("[data-tool-card]").forEach(function(card){
        card.style.display=(cat==="all"||card.getAttribute("data-cat")===cat)?"":"none";
      });
    });
  });
}

/* ---------- dark mode ---------- */
function initTheme(){
  var btn=$("theme-toggle");
  try{if(localStorage.getItem("sp-tools-theme")==="dark")document.body.classList.add("dark");}catch(e){}
  if(btn)btn.addEventListener("click",function(){
    document.body.classList.toggle("dark");
    try{localStorage.setItem("sp-tools-theme",document.body.classList.contains("dark")?"dark":"light");}catch(e){}
    btn.textContent=document.body.classList.contains("dark")?"☀️ হালকা মোড":"🌙 ডার্ক মোড";
  });
  if(btn&&document.body.classList.contains("dark"))btn.textContent="☀️ হালকা মোড";
}

/* ---------- boot ---------- */
if(typeof document!=="undefined"){
  document.addEventListener("DOMContentLoaded",function(){
    initTheme();initSearch();initTool();bindCopyButtons();
  });
}

var API={countWords:countWords,convertCase:convertCase,reverseText:reverseText,removeExtraSpaces:removeExtraSpaces,charFrequency:charFrequency,lorem:lorem,convertUnit:convertUnit,convertCurrency:convertCurrency,numToWordsEN:numToWordsEN,numToWordsBN:numToWordsBN,baseConvert:baseConvert,percentageCalc:percentageCalc,ageCalc:ageCalc,bmiCalc:bmiCalc,emiCalc:emiCalc,discountCalc:discountCalc,dateDiff:dateDiff,slugify:slugify,passwordStrength:passwordStrength,genPassword:genPassword,randomInt:randomInt,b64encode:b64encode,b64decode:b64decode,urlEncode:urlEncode,urlDecode:urlDecode,htmlEncode:htmlEncode,jsonFormat:jsonFormat,regexTest:regexTest,genUUID:genUUID,hexToRgb:hexToRgb,rgbToHex:rgbToHex,rgbToHsl:rgbToHsl,hslToHex:hslToHex,fmtNum:fmtNum};
if(typeof module!=="undefined"&&module.exports)module.exports=API;
if(typeof window!=="undefined")window.SPTools=API;
})();
