const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/hls-BWtQMve7.js","assets/hls-kR6l62fR.js","assets/live-shared-L8QdmJJz.js","assets/page-DOJnp0d4.js","assets/page-CsuFHke2.css","assets/text-formats-DaUK8sFe.js","assets/webvtt-CVUW_mSr.js","assets/caption-tracks-5w2VsHiB.js","assets/hls-C-6dWc-y.js","assets/aes-128-CfU36sl2.js","assets/hls-drm-C4jPURmJ.js","assets/hls-drm-BSh1UOlt.js","assets/drm-DFpA2OCk.js","assets/hls-ts-AbDXhjN2.js","assets/hls-ts-DyQP1kGN.js","assets/ts-Ce8tBcLV.js","assets/hls-ts-drm-DxwLj--l.js","assets/hls-ts-drm-B2VFoafK.js","assets/dash-CeeyEkxF.js","assets/dash-BnhFlA0q.js","assets/dash-B4C1eYaJ.js","assets/dash-live-BGb_FF3x.js","assets/dash-drm-CuWt3R-O.js","assets/dash-drm-DjOkcm-3.js","assets/dual-B7TqvMz0.js","assets/dual-MhDb81MZ.js","assets/dual-drm-tN1aLiON.js","assets/dual-drm-BPkXw35b.js","assets/dual-ts-CJ2yQR1U.js","assets/dual-ts-DVBYc7Df.js","assets/dual-ts-drm-CL15HJIG.js","assets/dual-ts-drm-Do6h3tKF.js","assets/hls-ll-6oOr_MH5.js","assets/hls-ll-BtGFI9zt.js","assets/hls-ll-vLqk6qkM.js","assets/low-latency-ik3cDSDB.js","assets/dash-ll-B47_D9em.js","assets/dash-ll-CZFdA4Ks.js","assets/dash-ll-C_0CL2PU.js","assets/dual-ll-DUmNikOn.js","assets/dual-ll-C9FpKB92.js","assets/full-0v_UW5N7.js","assets/full-T_MpeO0w.js","assets/text-cea708-k1LpApus.js","assets/rolldown-runtime-DRW34idl.js","assets/text-ttml-BLBbhcP0.js","assets/demux-B_LvtHbC.js","assets/auto-skin--vISxhmM.js","assets/container-Ix9vS_eb.js"])))=>i.map(i=>d[i]);
import{B as e,F as t,K as n,W as r,Y as i,a,c as o,i as s,l as c,n as l,o as u,r as d,s as f,t as p,u as m}from"./page-DOJnp0d4.js";function h(e,t){let n={};for(let r in e)t.includes(r)||(n[r]=e[r]);return n}var g=class extends Event{constructor(e,t,n,r){super(`context-request`,{bubbles:!0,composed:!0}),this.context=e,this.contextTarget=t,this.callback=n,this.subscribe=r??!1}};function _(e){return e}var v=_(Symbol.for(`@videojs/player`)),y=_(Symbol.for(`@videojs/media`)),b=_(Symbol.for(`@videojs/container`)),x={borderRadius:`--media-video-border-radius`,objectFit:`--media-object-fit`,objectPosition:`--media-object-position`,captionTrackDuration:`--media-caption-track-duration`,captionTrackDelay:`--media-caption-track-delay`,captionTrackY:`--media-caption-track-y`};function S(e){return`
    <style>
      :host {
        display: contents;
      }

      video {
        display: block;
        width: 100%;
        height: 100%;
        border-radius: var(${x.borderRadius});
        object-fit: var(${x.objectFit}, contain);
        object-position: var(${x.objectPosition}, center);
      }

      video::-webkit-media-text-track-container {
        transition: translate var(${x.captionTrackDuration}, 0) ease-out;
        transition-delay: var(${x.captionTrackDelay}, 0);
        translate: 0 var(${x.captionTrackY}, 0);
        scale: 0.98;
        z-index: 1;
        font-family: inherit;
      }
    </style>
    <slot name="media">
      <video${n(e)}></video>
    </slot>
    <slot></slot>
  `}function C(e){return t=>`
      <style>
        :host {
          display: inline-flex;
          line-height: 0;
          flex-direction: column;
          justify-content: end;
        }

        ${e} {
          width: 100%;
        }
      </style>
      <slot name="media">
        <${e}${n(t)}></${e}>
      </slot>
      <slot></slot>
    `}var w=[`attach`,`detach`,`destroy`];function T(t,n){let r=n[t];return r?r.attribute??t.toLowerCase():e(t)}function E(e,t,n){let{attribute:r}=t[e]??{};return!!r&&r in n}function D(e,t,n){return Object.entries(n).some(([n,{attribute:r}])=>n!==e&&r===t)}function O(e,t,n){return typeof t==`boolean`?e!==null:typeof t==`number`?Number(e):e??(n&&`empty`in n?n.empty:``)}function k(e,t){let n=e!==`iframe`,a=new Map,o=!1;class s extends (globalThis.HTMLElement??class{}){static getTemplateHTML=e.endsWith(`video`)?S:C(e);static shadowRootOptions={mode:`open`};static properties={autoPictureInPicture:{type:Boolean},autoplay:{type:Boolean},controls:{type:Boolean},controlsList:{type:String},crossOrigin:{type:String,empty:null},defaultMuted:{type:Boolean,attribute:`muted`},disablePictureInPicture:{type:Boolean},disableRemotePlayback:{type:Boolean},loading:{type:String},loop:{type:Boolean},playsInline:{type:Boolean},poster:{type:String,empty:``},preload:{type:String,empty:null},src:{type:String,empty:``},streamType:{type:String,attribute:`stream-type`,empty:`unknown`}};static get observedAttributes(){return s.#e(this),[...A(this.properties)]}static#e(e){if(o)return;o=!0;let n=e.properties;for(let r=t.prototype;r&&r!==Object.prototype;r=Object.getPrototypeOf(r))for(let i of Object.getOwnPropertyNames(r)){if(i in s.prototype||w.includes(i)||E(i,n,t.prototype))continue;let o=Object.getOwnPropertyDescriptor(r,i);if(!o)continue;let c={enumerable:!0,configurable:!0};if(typeof o.value==`function`)c.value=function(...e){return this.#t[i](...e)};else if(o.get&&(c.get=function(){return this.#t[i]},o.set)){let t=T(i,n);if(e.observedAttributes.includes(t)){a.set(t,i);let e=D(i,t,n);c.set=function(r){let a=this.getAttribute(t);if(r===!0||r===!1||r==null?this.toggleAttribute(t,!!r):this.setAttribute(t,String(r)),!e||this.getAttribute(t)!==a)return;let o=this.#t[i],s=O(a,o,n[i]);o!==s&&(this.#t[i]=s)}}else c.set=function(e){this.#t[i]=e}}Object.defineProperty(s.prototype,i,c)}for(let[e,{type:t,attribute:r}]of Object.entries(n)){if(e in s.prototype)continue;let n=r??e.toLowerCase();Object.defineProperty(s.prototype,e,{get:function(){return t===Boolean?this.hasAttribute(n):this.getAttribute(n)},set:function(e){t===Boolean?this.toggleAttribute(n,!!e):this.setAttribute(n,e)},enumerable:!0,configurable:!0})}}#t;#n=new Set;#r=new Map;#i;constructor(){if(super(),!this.shadowRoot){let t=this.constructor;this.attachShadow(t.shadowRootOptions);let o=A(t.properties),s=[...a.keys()],c=i(r(this.attributes),o),l=n?h(c,s):c;e&&!l.part&&(l.part=e),this.shadowRoot.innerHTML=t.getTemplateHTML(l)}this.#t=new t,this.#a(),this.#i=new MutationObserver(this.#c.bind(this)),this.shadowRoot.addEventListener(`slotchange`,()=>{this.#a(),this.#s()}),this.#s()}#a(){let e=this.target;e!==this.#t.target&&(this.#t.target&&this.#t.detach(),this.#t.attach(e))}get adapter(){return this.#t}get target(){return this.querySelector(`:scope > [slot=media]`)??this.querySelector(e)??this.shadowRoot?.querySelector(e)??null}removeTextTrack(e){for(let[t,n]of this.#r)if(n.track===e){this.#r.delete(t),n.remove(),t.remove();return}this.#t.removeTextTrack?.(e)}connectedCallback(){e===`iframe`&&(this.hasAttribute(`data-cross-origin-frame`)||this.setAttribute(`data-cross-origin-frame`,``))}disconnectedCallback(){this.hasAttribute(`keep-alive`)||queueMicrotask(()=>{this.isConnected||this.#t.destroy()})}addEventListener(e,t,n){super.addEventListener(e,t,n),this.#n.has(e)||(this.#n.add(e),this.#t.addEventListener(e,this.#o))}removeEventListener(e,t,n){super.removeEventListener(e,t,n)}#o=e=>{e.composed||this.dispatchEvent(new e.constructor(e.type,e))};attributeChangedCallback(e,t,r){let i=a.get(e);if(i){if(t!==r){let e=this.constructor.properties[i];this.#t[i]=O(r,this.#t[i],e)}}else(s.observedAttributes.includes(e)||!this.constructor.observedAttributes.includes(e))&&n&&(r===null?this.target?.removeAttribute(e):this.target?.getAttribute(e)!==r&&this.target?.setAttribute(e,r))}#s(){if(e===`iframe`)return;let t=this.shadowRoot?.querySelector(`slot:not([name])`),n=new Set(t?.assignedElements({flatten:!0}).filter(e=>e.localName===`track`||e.localName===`source`));for(let[e,t]of this.#r)n.has(e)||(t.remove(),this.#r.delete(e));for(let e of n){let t=this.#r.get(e);t||(t=e.cloneNode(),this.#r.set(e,t),this.#i?.observe(e,{attributes:!0})),this.target?.append(t),this.#l(t)}}#c(e){for(let t of e)if(t.type===`attributes`){let{target:e,attributeName:n}=t,r=this.#r.get(e);r&&n&&(r.setAttribute(n,e.getAttribute(n)??``),this.#l(r))}}#l(e){e&&e.localName===`track`&&e.default&&(e.kind===`chapters`||e.kind===`metadata`)&&e.track.mode===`disabled`&&(e.track.mode=`hidden`)}}return s}function A(e){return Object.keys(e).map(t=>T(t,e))}var j=function(e){return t=>{class n extends t{#e=null;#t=null;getMediaTarget(){return this}connectedCallback(){super.connectedCallback?.(),this.dispatchEvent(new g(e,this,(e,t)=>{t&&(this.#t=t),this.#e?.(),this.#e=null;let n=this.getMediaTarget();this.isConnected&&e&&n&&(this.#e=e.registerMedia(n))},!1))}disconnectedCallback(){this.#e?.(),this.#e=null,this.#t?.(),this.#t=null,super.disconnectedCallback?.()}}return n}}(y);function M(e){let{target:t}=e;for(let e of t?.querySelectorAll(`:scope > source`)??[])e.remove();let n=e.querySelectorAll(`:scope > source:not([slot])`);e.adapter.sourceChildren=[...n].map(({src:e,type:t})=>({src:e,type:t}))}function N(e){return class extends e{constructor(...e){super(...e);let t=()=>M(this);this.shadowRoot?.addEventListener(`slotchange`,t),new MutationObserver(t).observe(this,{subtree:!0,attributeFilter:[`src`,`type`]}),t()}}}function P(e,t){let n=globalThis.customElements,r=n?.get(e);if(r!==void 0)return r;let i=t();return n?.define(e,i),i}function F(e){return P(e.tag??`mattebox-video`,()=>N(j(k(`video`,m(e)))))}var I=`<auto-player>
  <video-skin>
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</auto-player>
`,L={hls:()=>t(()=>import(`./hls-BWtQMve7.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9])),"hls-drm":()=>t(()=>import(`./hls-drm-C4jPURmJ.js`),__vite__mapDeps([10,11,2,3,4,5,6,7,12,8,9])),"hls-ts":()=>t(()=>import(`./hls-ts-AbDXhjN2.js`),__vite__mapDeps([13,14,2,3,4,5,6,7,8,9,15])),"hls-ts-drm":()=>t(()=>import(`./hls-ts-drm-DxwLj--l.js`),__vite__mapDeps([16,17,2,3,4,5,6,7,12,8,9,15])),dash:()=>t(()=>import(`./dash-CeeyEkxF.js`),__vite__mapDeps([18,19,2,3,4,5,6,7,20,21])),"dash-drm":()=>t(()=>import(`./dash-drm-CuWt3R-O.js`),__vite__mapDeps([22,23,2,3,4,5,6,7,20,21,12])),dual:()=>t(()=>import(`./dual-B7TqvMz0.js`),__vite__mapDeps([24,25,2,3,4,5,6,7,20,21,8,9])),"dual-drm":()=>t(()=>import(`./dual-drm-tN1aLiON.js`),__vite__mapDeps([26,27,2,3,4,5,6,7,20,21,12,8,9])),"dual-ts":()=>t(()=>import(`./dual-ts-CJ2yQR1U.js`),__vite__mapDeps([28,29,2,3,4,5,6,7,20,21,8,9,15])),"dual-ts-drm":()=>t(()=>import(`./dual-ts-drm-CL15HJIG.js`),__vite__mapDeps([30,31,2,3,4,5,6,7,20,21,12,8,9,15])),"hls-ll":()=>t(()=>import(`./hls-ll-6oOr_MH5.js`),__vite__mapDeps([32,33,2,3,4,5,6,7,34,9,35])),"dash-ll":()=>t(()=>import(`./dash-ll-B47_D9em.js`),__vite__mapDeps([36,37,2,3,4,5,6,7,38,21,35])),"dual-ll":()=>t(()=>import(`./dual-ll-DUmNikOn.js`),__vite__mapDeps([39,40,2,3,4,5,6,7,38,21,34,9,35])),full:()=>t(()=>import(`./full-0v_UW5N7.js`),__vite__mapDeps([41,42,3,4,6,2,5,7,43,44,45,15,46,38,21,12,34,9,35]))},R=`import '@videojs/html/video/skin';
import '@videojs/html/live-video/skin';
import { createPlayer, liveFeature, videoFeatures } from '@videojs/html';

// One player with the features of both stock players of Video.js.
const { PlayerElement } = createPlayer({ features: [...videoFeatures, liveFeature] });
class AutoPlayer extends PlayerElement {
  constructor() {
    super();
    // The event does not bubble. Listen only inside this player.
    this.addEventListener('streamtypechange', swap, true);
  }
}
customElements.define('auto-player', AutoPlayer);

const SKINS = { 'on-demand': 'video-skin', live: 'live-video-skin' };

/** Puts the stock skin of the stream type around the media element. */
function swap({ target: media }) {
  const tag = SKINS[media.streamType];
  const old = media.closest('video-skin, live-video-skin');
  if (!tag || !old || old.localName === tag) return;
  const skin = document.createElement(tag);
  for (const { name, value } of old.attributes) skin.setAttribute(name, value);
  skin.append(...old.childNodes);
  old.replaceWith(skin);
}
`,z=(e,t,n,r)=>{let i=r===`auto`,p=r===`dvr`,m=n||p?`live-video`:`video`,h=i?`auto-player`:`${m}-player`,g=[...i?[`import './auto-skin.js';`]:[`import '@videojs/html/${m}/player';`,`import '@videojs/html/${m}/skin';`],...u(e,`html`),...p?[`import { mountDvr } from './dvr.js';`]:[],...f(e,`html`),...function(e){let t=l(e);return t===null?[]:[``,`const media = document.querySelector('mattebox-video');`,`media.source = ${c(t)};`]}(t).map(e=>e.replaceAll(`<`,`\\x3c`)),...p?[``,`mountDvr(document.querySelector('mattebox-video'), document.querySelector('#dvr'));`]:[]],_=`<${h}>
  <${m}-skin>
    <mattebox-video playsinline></mattebox-video>
  </${m}-skin>
</${h}>`;return{name:`player-html`,files:[o(`index.html`,`html`,[...function(e){return[`<script type="module">`,...e.flatMap(e=>e.split(`
`)).map(e=>e===``?``:`  ${e}`),`<\/script>`]}(g),``,function(e,t){let n=t===null||l(t)!==null?``:` src="${d(t.src??``)}"`;return e.trimEnd().replace(/<mattebox-video(?: src="[^"]*")?/,()=>`<mattebox-video${n}`)}(_,t),...p?[`<div id="dvr"></div>`]:[]],`Load the player before registering the media element.`),...i?[s(`examples/html/auto-skin.js`,`ts`,R,`Switch skins when the stream type changes.`)]:[],...p?[a]:[]]}};(async function(){let e=await p(`html`,z),{composition:n}=e;await t(()=>import(`./auto-skin--vISxhmM.js`),__vite__mapDeps([47,48,3,4])),n.added.length===0?await L[n.preset]():F({stages:n.stages});let r=document.createElement(`template`);r.innerHTML=I;let i=r.content.querySelector(`mattebox-video`);i.removeAttribute(`src`),i.toggleAttribute(`muted`,!0),e.stage.replaceChildren(r.content),e.attach(i),e.start({load(e){i.source=e}})})();export{g as a,_ as i,b as n,v as r,F as t};