const fs = require('fs');
let fragment = fs.readFileSync('soberem-za-vas-fragment.html','utf8');
fragment = fragment.replace(/<div class="form-card" id="form-card">[\s\S]*?<p class="form-feedback"[^>]*><\/p>\s*<\/div>/, `<div class="form-card" id="form-card">
 <div id="cb-b24-host">
  <p class="cb-b24-status" role="status">Загрузка формы…</p>
  <fieldset class="cb-b24-ways"><legend>Где удобнее общаться</legend><div class="ways"><button type="button" class="way" data-cb-way="171" aria-pressed="true">Telegram</button><button type="button" class="way" data-cb-way="247" aria-pressed="false">E-mail</button></div></fieldset>
  <p class="photo-tip">Фото на телефоне? Оставьте поле пустым — после заявки пришлем короткую инструкцию, как передать снимки через Яндекс Диск, Google Диск или Telegram.</p>
  <script>${fs.readFileSync('soberem-za-vas-assets/bitrix-form.js','utf8')}</script>
  <script data-b24-form="inline/51/cb60ko" data-skip-moving="true">
   (function(w,d,u){var s=d.createElement('script');s.async=true;s.src=u+'?'+(Date.now()/180000|0);d.head.appendChild(s);})(window,document,'https://cdn-ru.bitrix24.ru/b35515002/crm/form/loader_51.js');
  </script>
 </div>
 <select id="f-plan" hidden aria-hidden="true" tabindex="-1"><option value="">Помогите выбрать</option><option value="gift">Подарочный сертификат</option></select>
</div>`);
fragment = fragment.replace('</style>',fs.readFileSync('soberem-za-vas-assets/bitrix-form.css','utf8')+'\n</style>');
fragment = fragment.replace('Расскажите о книге — <em>остальное</em> сделаем мы','Поделитесь пожеланиями — остальное сделаем мы')
 .replace('Специалист по сборке свяжется с вами в рабочее время','Специалист по сборке макета книги свяжется с вами в рабочее время')
 .replace('Специалист по сборке соберет макет — вы его утвердите','Специалист оформит книгу — вы одобрите проект для печати')
 .replace('<b>+7 495 215-04-18</b> · <b>support@couturebook.ru</b>','<a href="tel:+74952150418">+7 495 215-04-18</a> · <a href="mailto:support@couturebook.ru">support@couturebook.ru</a>');
fragment = fragment.replace('plan.value = C[cur].id + ":" + opt;', 'plan.value = C[cur].id + ":" + opt;\n root.dispatchEvent(new CustomEvent("cb:plan", {detail:plan.value}));');
fragment = fragment.replace('$("f-name").focus({ preventScroll: true });','var input = root.querySelector("#cb-b24-host input[name=name]");\n if (input) input.focus({ preventScroll: true });');
fragment = fragment.replace(/\s*\/\/ способ связи:[\s\S]*?(?=\s*\/\/ нижняя панель)/, `
 $("gift-go").addEventListener("click", function () {
  plan.value = "gift";
  root.dispatchEvent(new CustomEvent("cb:plan", {detail:"gift"}));
 });
`);
fs.writeFileSync('soberem-za-vas-fragment.html',fragment);
const template = fs.readFileSync('empty.html','utf8');
const page = template.replace('<title>empty</title>','<title>Соберем за вас — Couture Book</title>\n  <meta name="description" content="Соберем фотокнигу из ваших фотографий: выберите коллекцию, рассчитайте стоимость сборки макета и оставьте заявку.">')
 .replace('aria-current="page">empty','aria-current="page">Соберем за вас').replace('<h1>empty</h1>','<h1>Соберем за вас</h1>').replace('<!-- Вставляйте HTML страницы сюда. -->',fragment);
fs.writeFileSync('soberem-za-vas.html',page);
for(const match of fragment.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new Function(match[1]);
console.log('Integrated form 51; scripts parsed.');
