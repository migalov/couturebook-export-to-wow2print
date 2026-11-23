const fs=require('fs');const p='pages/soberem-za-vas.html';let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');s=s.replace(`      .cb-szv .card-body { min-height:480px; }
      @media(max-width:360px) {
        .cb-szv .card-body { min-height:560px; }
      }
      @media(min-width:641px) and (max-width:899.99px) {
        .cb-szv .card-body { min-height:460px; }
      }`,`      .cb-szv .card-body {
        grid-template-rows:var(--card-head,auto) var(--card-options,auto)
          var(--card-includes,auto) minmax(var(--card-fits,0px),1fr)
          var(--card-price,auto) 48px;
        align-content:start;
      }
      .cb-szv .card-body>.c-head { align-self:start; }
      .cb-szv .card-body>.inc { align-content:start; }
      .cb-szv .card-body>.fits { margin:0; align-self:start; }
      .cb-szv .card-body>.fits[hidden] { display:block; visibility:hidden; }
      .cb-szv .card-body>.price { align-self:start; }
      @media(max-width:640px) {
        .cb-szv .card-body {
          grid-template-rows:var(--card-head,auto) var(--card-options,auto)
            var(--card-includes,auto) minmax(var(--card-fits,0px),1fr) 48px;
        }
      }`);
const marker='            draw();\n            tabs.addEventListener';
const layout=`            draw();
            // Measure each tariff at the current width without changing the live
            // controls, selection or Bitrix event handlers. Share row sizes so
            // text, page buttons, price and CTA stay aligned between tariffs.
            var cardBody = root.querySelector('.card-body');
            function alignCardRows() {
              var width = cardBody.getBoundingClientRect().width;
              if (!width) return;
              var probe = cardBody.cloneNode(true);
              probe.setAttribute('aria-hidden', 'true');
              probe.inert = true;
              probe.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;width:' + width + 'px;min-height:0;height:auto;grid-template-rows:none;align-content:start';
              var find = function (id) { return probe.querySelector('#' + id); };
              var rows = ['.c-head', '#c-pages', '#c-inc', '#c-fits', '#c-price'];
              var heights = [0, 0, 0, 0, 0];
              cardBody.parentNode.appendChild(probe);
              C.forEach(function (c) {
                c.opts.forEach(function (o) {
                  find('c-name').textContent = c.name;
                  find('c-sub').textContent = c.sub;
                  find('c-pl').textContent = c.label;
                  find('c-mprice').firstChild.nodeValue = fmt(o[1]);
                  var pages = find('c-pages');
                  pages.className = 'pages n' + c.opts.length;
                  pages.replaceChildren();
                  c.opts.forEach(function (x) {
                    var b = document.createElement('button');
                    b.className = 'pg';
                    b.textContent = c.id === 'pages' ? x[0] + ' стр.' : x[0];
                    pages.appendChild(b);
                  });
                  find('c-inc').innerHTML = (c.id === 'pages' ? [o[2]].concat(c.inc) : c.inc)
                    .map(function (t) { return '<li><span>' + t + '</span></li>'; }).join('');
                  find('c-fits').hidden = !o[3];
                  find('c-fits').textContent = o[3] ? 'Подходит для: ' + o[3] : '';
                  find('c-price').textContent = fmt(o[1]);
                  rows.forEach(function (selector, i) {
                    var el = probe.querySelector(selector);
                    // Options include their label; the price includes its rule.
                    if (i === 1 || i === 4) el = el.parentNode;
                    heights[i] = Math.max(heights[i], Math.ceil(el.getBoundingClientRect().height));
                  });
                });
              });
              probe.remove();
              ['head', 'options', 'includes', 'fits', 'price'].forEach(function (name, i) {
                cardBody.style.setProperty('--card-' + name, heights[i] + 'px');
              });
            }
            alignCardRows();
            if (document.fonts) document.fonts.ready.then(alignCardRows);
            var cardWidth = cardBody.clientWidth;
            if ('ResizeObserver' in window) new ResizeObserver(function () {
              if (cardWidth !== cardBody.clientWidth) {
                cardWidth = cardBody.clientWidth;
                alignCardRows();
              }
            }).observe(cardBody);
            tabs.addEventListener`;
if(!s.includes(marker))throw Error('marker missing');s=s.replace(marker,layout);fs.writeFileSync(p,s);
const before=fs.readFileSync('output/soberem-za-vas/aligned-cards/before.html','utf8').replace(/\r\n/g,'\n');const form=t=>t.match(/<div class="form-card" id="form-card">[\s\S]*?<select id="f-plan"[\s\S]*?<\/select>/)[0];if(form(before)!==form(s))throw Error('Bitrix changed');const handlers=t=>t.slice(t.indexOf('            $("c-go").onclick'),t.indexOf('// нижняя панель'));if(handlers(before)!==handlers(s))throw Error('Handlers changed');console.log('Aligned grid added; Bitrix markup, adapter and CTA handlers unchanged.');

