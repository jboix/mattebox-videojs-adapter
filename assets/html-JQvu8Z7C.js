const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/hls-BYNnYmrM.js","assets/hls-CcONyynR.js","assets/live-shared-Dpuuiiym.js","assets/page-JQ1iX49F.js","assets/page-CsuFHke2.css","assets/text-formats-d95B5eQL.js","assets/webvtt-DLaSwZe_.js","assets/caption-tracks-Bl6UC8iZ.js","assets/hls-7_2feMQ_.js","assets/aes-128-B8D-ZWe6.js","assets/hls-drm-DND55yCA.js","assets/hls-drm-B0Fyw2fx.js","assets/drm-DNf2QuhF.js","assets/hls-ts-Co0_gboO.js","assets/hls-ts--xXZXf8z.js","assets/ts-L4sqpJod.js","assets/hls-ts-drm-VJhPbVCg.js","assets/hls-ts-drm-Cyo5xOas.js","assets/dash-BwfZkt8d.js","assets/dash-BSPq4IVv.js","assets/dash-xboqfXaY.js","assets/dash-live-CcHrysTV.js","assets/dash-drm-hQ-GdHhY.js","assets/dash-drm-Br5m7l1f.js","assets/dual-CEuUcY-J.js","assets/dual-BFbUevME.js","assets/dual-drm-z1CBrUac.js","assets/dual-drm-B_0gcwwL.js","assets/dual-ts-C_YZu2Qe.js","assets/dual-ts-CX_X5sQN.js","assets/dual-ts-drm-Dsa__Y3r.js","assets/dual-ts-drm-lMbVDoYT.js","assets/hls-ll-BD4TCw6m.js","assets/hls-ll-pqtua8VB.js","assets/hls-ll-CHToaR3A.js","assets/low-latency-ik3cDSDB.js","assets/dash-ll-CPr3dPor.js","assets/dash-ll-DiO3dwHu.js","assets/dash-ll-DSKV4sSZ.js","assets/dual-ll-DNMfzk-3.js","assets/dual-ll-DJ8G3iXg.js","assets/full-CqK7QTQu.js","assets/full-DLExCFT3.js","assets/text-cea708-BdGth1Zk.js","assets/rolldown-runtime-DRW34idl.js","assets/text-ttml-BmB66LoF.js","assets/demux-C3UEZHbZ.js","assets/auto-skin-B0629rvg.js","assets/container-CMZlu5BP.js"])))=>i.map(i=>d[i]);
import{F as e,G as t,V as n,X as r,a as i,c as a,i as o,l as s,n as c,o as l,q as u,r as d,s as f,t as p,u as m}from"./page-JQ1iX49F.js";function h(e,t){let n={};for(let r in e)t.includes(r)||(n[r]=e[r]);return n}var g=class extends Event{constructor(e,t,n,r){super(`context-request`,{bubbles:!0,composed:!0}),this.context=e,this.contextTarget=t,this.callback=n,this.subscribe=r??!1}};function _(e){return e}var v=_(Symbol.for(`@videojs/player`)),y=_(Symbol.for(`@videojs/media`)),b=_(Symbol.for(`@videojs/container`)),x=_(Symbol.for(`@videojs/extension`)),S={borderRadius:`--media-video-border-radius`,objectFit:`--media-object-fit`,objectPosition:`--media-object-position`,captionTrackDuration:`--media-caption-track-duration`,captionTrackDelay:`--media-caption-track-delay`,captionTrackY:`--media-caption-track-y`};function C(e){return`
    <style>
      :host {
        display: contents;
      }

      video {
        display: block;
        width: 100%;
        height: 100%;
        border-radius: var(${S.borderRadius});
        object-fit: var(${S.objectFit}, contain);
        object-position: var(${S.objectPosition}, center);
      }

      video::-webkit-media-text-track-container {
        transition: translate var(${S.captionTrackDuration}, 0) ease-out;
        transition-delay: var(${S.captionTrackDelay}, 0);
        translate: 0 var(${S.captionTrackY}, 0);
        scale: 0.98;
        z-index: 1;
        font-family: inherit;
      }
    </style>
    <slot name="media">
      <video${u(e)}></video>
    </slot>
    <slot></slot>
  `}function w(e){return t=>`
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
        <${e}${u(t)}></${e}>
      </slot>
      <slot></slot>
    `}var T=[`attach`,`detach`,`destroy`];function E(e,t){let r=t[e];return r?r.attribute??e.toLowerCase():n(e)}function D(e,t,n){let{attribute:r}=t[e]??{};return!!r&&r in n}function O(e,t,n){return Object.entries(n).some(([n,{attribute:r}])=>n!==e&&r===t)}function k(e,t,n){return typeof t==`boolean`?e!==null:typeof t==`number`?Number(e):e??(n&&`empty`in n?n.empty:``)}function A(e,n){let i=e!==`iframe`,a=new Map,o=!1;class s extends (globalThis.HTMLElement??class{}){static getTemplateHTML=e.endsWith(`video`)?C:w(e);static shadowRootOptions={mode:`open`};static properties={autoPictureInPicture:{type:Boolean},autoplay:{type:Boolean},controls:{type:Boolean},controlsList:{type:String},crossOrigin:{type:String,empty:null},defaultMuted:{type:Boolean,attribute:`muted`},disablePictureInPicture:{type:Boolean},disableRemotePlayback:{type:Boolean},loading:{type:String},loop:{type:Boolean},playsInline:{type:Boolean},poster:{type:String,empty:``},preload:{type:String,empty:null},src:{type:String,empty:``},streamType:{type:String,attribute:`stream-type`,empty:`unknown`}};static get observedAttributes(){return s.#e(this),[...j(this.properties)]}static#e(e){if(o)return;o=!0;let t=e.properties;for(let r=n.prototype;r&&r!==Object.prototype;r=Object.getPrototypeOf(r))for(let i of Object.getOwnPropertyNames(r)){if(i in s.prototype||T.includes(i)||D(i,t,n.prototype))continue;let o=Object.getOwnPropertyDescriptor(r,i);if(!o)continue;let c={enumerable:!0,configurable:!0};if(typeof o.value==`function`)c.value=function(...e){return this.#t[i](...e)};else if(o.get&&(c.get=function(){return this.#t[i]},o.set)){let n=E(i,t);if(e.observedAttributes.includes(n)){a.set(n,i);let e=O(i,n,t);c.set=function(r){let a=this.getAttribute(n);if(r===!0||r===!1||r==null?this.toggleAttribute(n,!!r):this.setAttribute(n,String(r)),!e||this.getAttribute(n)!==a)return;let o=this.#t[i],s=k(a,o,t[i]);o!==s&&(this.#t[i]=s)}}else c.set=function(e){this.#t[i]=e}}Object.defineProperty(s.prototype,i,c)}for(let[e,{type:n,attribute:r}]of Object.entries(t)){if(e in s.prototype)continue;let t=r??e.toLowerCase();Object.defineProperty(s.prototype,e,{get:function(){return n===Boolean?this.hasAttribute(t):this.getAttribute(t)},set:function(e){n===Boolean?this.toggleAttribute(t,!!e):this.setAttribute(t,e)},enumerable:!0,configurable:!0})}}#t;#n=new Set;#r=new Map;#i;constructor(){if(super(),!this.shadowRoot){let n=this.constructor;this.attachShadow(n.shadowRootOptions);let o=j(n.properties),s=[...a.keys()],c=r(t(this.attributes),o),l=i?h(c,s):c;e&&!l.part&&(l.part=e),this.shadowRoot.innerHTML=n.getTemplateHTML(l)}this.#t=new n,this.#a(),this.#i=new MutationObserver(this.#c.bind(this)),this.shadowRoot.addEventListener(`slotchange`,()=>{this.#a(),this.#s()}),this.#s()}#a(){let e=this.target;e!==this.#t.target&&(this.#t.target&&this.#t.detach(),this.#t.attach(e))}get adapter(){return this.#t}get target(){return this.querySelector(`:scope > [slot=media]`)??this.querySelector(e)??this.shadowRoot?.querySelector(e)??null}removeTextTrack(e){for(let[t,n]of this.#r)if(n.track===e){this.#r.delete(t),n.remove(),t.remove();return}this.#t.removeTextTrack?.(e)}connectedCallback(){e===`iframe`&&(this.hasAttribute(`data-cross-origin-frame`)||this.setAttribute(`data-cross-origin-frame`,``))}disconnectedCallback(){this.hasAttribute(`keep-alive`)||queueMicrotask(()=>{this.isConnected||this.#t.destroy()})}addEventListener(e,t,n){super.addEventListener(e,t,n),this.#n.has(e)||(this.#n.add(e),this.#t.addEventListener(e,this.#o))}removeEventListener(e,t,n){super.removeEventListener(e,t,n)}#o=e=>{e.composed||this.dispatchEvent(new e.constructor(e.type,e))};attributeChangedCallback(e,t,n){let r=a.get(e);if(r){if(t!==n){let e=this.constructor.properties[r];this.#t[r]=k(n,this.#t[r],e)}}else(s.observedAttributes.includes(e)||!this.constructor.observedAttributes.includes(e))&&i&&(n===null?this.target?.removeAttribute(e):this.target?.getAttribute(e)!==n&&this.target?.setAttribute(e,n))}#s(){if(e===`iframe`)return;let t=this.shadowRoot?.querySelector(`slot:not([name])`),n=new Set(t?.assignedElements({flatten:!0}).filter(e=>e.localName===`track`||e.localName===`source`));for(let[e,t]of this.#r)n.has(e)||(t.remove(),this.#r.delete(e));for(let e of n){let t=this.#r.get(e);t||(t=e.cloneNode(),this.#r.set(e,t),this.#i?.observe(e,{attributes:!0})),this.target?.append(t),this.#l(t)}}#c(e){for(let t of e)if(t.type===`attributes`){let{target:e,attributeName:n}=t,r=this.#r.get(e);r&&n&&(r.setAttribute(n,e.getAttribute(n)??``),this.#l(r))}}#l(e){e&&e.localName===`track`&&e.default&&(e.kind===`chapters`||e.kind===`metadata`)&&e.track.mode===`disabled`&&(e.track.mode=`hidden`)}}return s}function j(e){return Object.keys(e).map(t=>E(t,e))}var M=function(e){return t=>{class n extends t{#e=null;#t=null;getMediaTarget(){return this}connectedCallback(){super.connectedCallback?.(),this.dispatchEvent(new g(e,this,(e,t)=>{t&&(this.#t=t),this.#e?.(),this.#e=null;let n=this.getMediaTarget();this.isConnected&&e&&n&&(this.#e=e.registerMedia(n))},!1))}disconnectedCallback(){this.#e?.(),this.#e=null,this.#t?.(),this.#t=null,super.disconnectedCallback?.()}}return n}}(y);function N(e){let{target:t}=e;for(let e of t?.querySelectorAll(`:scope > source`)??[])e.remove();let n=e.querySelectorAll(`:scope > source:not([slot])`);e.adapter.sourceChildren=[...n].map(({src:e,type:t})=>({src:e,type:t}))}function P(e){return class extends e{constructor(...e){super(...e);let t=()=>N(this);this.shadowRoot?.addEventListener(`slotchange`,t),new MutationObserver(t).observe(this,{subtree:!0,attributeFilter:[`src`,`type`]}),t()}}}function F(e,t){let n=globalThis.customElements,r=n?.get(e);if(r!==void 0)return r;let i=t();return n?.define(e,i),i}function I(e){return F(e.tag??`mattebox-video`,()=>P(M(A(`video`,m(e)))))}var L=`<auto-player>
  <video-skin>
    <mattebox-video src="https://example.com/stream/master.m3u8" playsinline></mattebox-video>
  </video-skin>
</auto-player>
`,R={hls:()=>e(()=>import(`./hls-BYNnYmrM.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9])),"hls-drm":()=>e(()=>import(`./hls-drm-DND55yCA.js`),__vite__mapDeps([10,11,2,3,4,5,6,7,12,8,9])),"hls-ts":()=>e(()=>import(`./hls-ts-Co0_gboO.js`),__vite__mapDeps([13,14,2,3,4,5,6,7,8,9,15])),"hls-ts-drm":()=>e(()=>import(`./hls-ts-drm-VJhPbVCg.js`),__vite__mapDeps([16,17,2,3,4,5,6,7,12,8,9,15])),dash:()=>e(()=>import(`./dash-BwfZkt8d.js`),__vite__mapDeps([18,19,2,3,4,5,6,7,20,21])),"dash-drm":()=>e(()=>import(`./dash-drm-hQ-GdHhY.js`),__vite__mapDeps([22,23,2,3,4,5,6,7,20,21,12])),dual:()=>e(()=>import(`./dual-CEuUcY-J.js`),__vite__mapDeps([24,25,2,3,4,5,6,7,20,21,8,9])),"dual-drm":()=>e(()=>import(`./dual-drm-z1CBrUac.js`),__vite__mapDeps([26,27,2,3,4,5,6,7,20,21,12,8,9])),"dual-ts":()=>e(()=>import(`./dual-ts-C_YZu2Qe.js`),__vite__mapDeps([28,29,2,3,4,5,6,7,20,21,8,9,15])),"dual-ts-drm":()=>e(()=>import(`./dual-ts-drm-Dsa__Y3r.js`),__vite__mapDeps([30,31,2,3,4,5,6,7,20,21,12,8,9,15])),"hls-ll":()=>e(()=>import(`./hls-ll-BD4TCw6m.js`),__vite__mapDeps([32,33,2,3,4,5,6,7,34,9,35])),"dash-ll":()=>e(()=>import(`./dash-ll-CPr3dPor.js`),__vite__mapDeps([36,37,2,3,4,5,6,7,38,21,35])),"dual-ll":()=>e(()=>import(`./dual-ll-DNMfzk-3.js`),__vite__mapDeps([39,40,2,3,4,5,6,7,38,21,34,9,35])),full:()=>e(()=>import(`./full-CqK7QTQu.js`),__vite__mapDeps([41,42,3,4,6,2,5,7,43,44,45,15,46,38,21,12,34,9,35]))},z=`import '@videojs/html/video/skin';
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
`,B=(e,t,n,r)=>{let u=r===`auto`,p=r===`dvr`,m=n||p?`live-video`:`video`,h=u?`auto-player`:`${m}-player`,g=[...u?[`import './auto-skin.js';`]:[`import '@videojs/html/${m}/player';`,`import '@videojs/html/${m}/skin';`],...l(e,`html`),...p?[`import { mountDvr } from './dvr.js';`]:[],...f(e,`html`),...function(e){let t=c(e);return t===null?[]:[``,`const media = document.querySelector('mattebox-video');`,`media.source = ${s(t)};`]}(t).map(e=>e.replaceAll(`<`,`\\x3c`)),...p?[``,`mountDvr(document.querySelector('mattebox-video'), document.querySelector('#dvr'));`]:[]],_=`<${h}>
  <${m}-skin>
    <mattebox-video playsinline></mattebox-video>
  </${m}-skin>
</${h}>`;return{name:`player-html`,files:[a(`index.html`,`html`,[...function(e){return[`<script type="module">`,...e.flatMap(e=>e.split(`
`)).map(e=>e===``?``:`  ${e}`),`<\/script>`]}(g),``,function(e,t){let n=t===null||c(t)!==null?``:` src="${d(t.src??``)}"`;return e.trimEnd().replace(/<mattebox-video(?: src="[^"]*")?/,()=>`<mattebox-video${n}`)}(_,t),...p?[`<div id="dvr"></div>`]:[]],`Load the player before registering the media element.`),...u?[o(`examples/html/auto-skin.js`,`ts`,z,`Switch skins when the stream type changes.`)]:[],...p?[i]:[]]}};(async function(){let t=await p(`html`,B),{composition:n}=t;await e(()=>import(`./auto-skin-B0629rvg.js`),__vite__mapDeps([47,48,3,4])),n.added.length===0?await R[n.preset]():I({stages:n.stages});let r=document.createElement(`template`);r.innerHTML=L;let i=r.content.querySelector(`mattebox-video`);i.removeAttribute(`src`),i.toggleAttribute(`muted`,!0),t.stage.replaceChildren(r.content),t.attach(i),t.start({load(e){i.source=e}})})();export{v as a,y as i,b as n,_ as o,x as r,g as s,I as t};