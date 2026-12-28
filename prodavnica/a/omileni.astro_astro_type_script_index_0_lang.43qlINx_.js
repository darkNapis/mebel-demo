import{n,r,t}from"./omileni.N0sftQLF.js";import{r as e,t as i}from"./shop.CL7LrLhf.js";var a=n=>document.getElementById(n),o=()=>{let o=r();a(`prazno`).hidden=!!o.length,a(`lista`).hidden=!o.length,document.querySelectorAll(`.card`).forEach(n=>{n.hidden=!o.includes(n.dataset.id)}),a(`prativ`).href=n(`Ова ми се допаѓа од Намести:
${o.map(n=>{let r=e(n);return`${r.ime}${r.cena===null?``:`, ${i(r.cena)}`}
${t(`/proizvod/${n}/`)}`}).join(`
`)}`)};addEventListener(`omileni`,o),addEventListener(`storage`,o),addEventListener(`pageshow`,o),o();