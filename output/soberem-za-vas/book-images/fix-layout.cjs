const fs=require('fs');const p='pages/soberem-za-vas.html';let s=fs.readFileSync(p,'utf8');const before='      .cb-szv .sl img { object-fit:contain; background:var(--gray); }';const after=`      /* Keep the gallery filled and the tariff panel stable between tabs. */
      .cb-szv .card-pic { aspect-ratio:4/3; }
      .cb-szv .sl { position:absolute; inset:0; height:100%; }
      .cb-szv .sl img {
        min-width:0; width:100%; height:100%; aspect-ratio:auto;
        object-fit:cover; background:var(--gray);
      }
      .cb-szv .card-body { min-height:480px; }
      @media(max-width:360px) {
        .cb-szv .card-body { min-height:560px; }
      }
      @media(min-width:641px) and (max-width:899.99px) {
        .cb-szv .card-body { min-height:460px; }
      }
      @media(min-width:900px) {
        .cb-szv .card-pic { aspect-ratio:auto; }
      }`;
if(s.split(before).length!==2)throw Error('Missing rule');fs.writeFileSync(p,s.replace(before,after));
