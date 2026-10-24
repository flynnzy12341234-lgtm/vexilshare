// Builds the page that runs a snippet inside a locked-down frame.
// Web code (HTML/CSS/JS) can run in the browser; other languages cannot.
export type RunKind = "html" | "js" | "css" | "unsupported";

// Source signatures take precedence over a mistaken language label.
export function detectUnsupportedLanguage(code: string): string | null {
  if (/^\s*import\s+java(?:x)?\./m.test(code) || /^\s*public\s+(?:final\s+|abstract\s+)?class\s+\w+/m.test(code)) {
    return "Java";
  }
  return null;
}

export function detectRunKind(language: string, code: string): RunKind {
  const lang = language.trim().toLowerCase();
  if (detectUnsupportedLanguage(code)) return "unsupported";
  if (["html", "htm", "web", "website"].includes(lang)) return "html";
  if (["javascript", "js", "jsx", "node", "typescript", "ts"].includes(lang)) {
    return /<\s*(html|body|div|canvas|script|!doctype)/i.test(code) ? "html" : "js";
  }
  if (lang === "css") return "css";
  if (/<\s*(!doctype|html|body|div|canvas|script)/i.test(code)) return "html";
  if (!lang) return "js";
  return "unsupported";
}

const consoleBridge = `<style>#__out{font:12px ui-monospace,monospace;white-space:pre-wrap;margin:0;padding:8px;border-top:1px solid #8884}</style>
<script>(function(){function w(t,a){var o=document.getElementById('__out');if(!o){o=document.createElement('pre');o.id='__out';(document.body||document.documentElement).appendChild(o);}var l=document.createElement('div');l.textContent=(t==='error'?'⚠ ':'')+Array.from(a).map(function(x){try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ');if(t==='error')l.style.color='#e5484d';o.appendChild(l);}['log','info','warn','error'].forEach(function(k){var f=console[k];console[k]=function(){w(k,arguments);f.apply(console,arguments);};});window.addEventListener('error',function(e){w('error',[e.message]);});})();<\/script>`;

export function buildRunDocument(kind: RunKind, code: string): string {
  const safe = code.replace(/<\/script/gi, "<\\/script");
  if (kind === "html") return consoleBridge + code;
  if (kind === "css")
    return `<style>${code}</style><h1>Heading</h1><p>Paragraph text with a <a href="#">link</a>.</p><button>Button</button>`;
  return `<!doctype html><html><body>${consoleBridge}<script>${safe}<\/script></body></html>`;
}
