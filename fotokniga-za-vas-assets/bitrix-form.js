(function () {
  var root = document.querySelector('.cb-szv');
  if (!root) return;
  var host = root.querySelector('#cb-b24-host'), crm, pendingPlan;
  var WAY = 'DEAL_UF_CRM_DEAL_1768818563730', PLAN = 'DEAL_UF_CRM_6AFD91C762DF1';
  var planValues = { 'light:0': '461', 'light:1': '463', 'light:2': '465', 'premium:0': '467', 'heritage:0': '469', 'pages:0': '471', 'pages:1': '473', 'pages:2': '475', 'pages:3': '477', gift: '459' };
  function setPlan(value) {
    pendingPlan = value;
    if (crm) { var values = {}; values[PLAN] = planValues[value] || '457'; crm.setValues(values); }
  }
  root.addEventListener('cb:plan', function (e) { setPlan(e.detail); });
  window.addEventListener('b24:form:init', function (event) {
    var form = event.detail && event.detail.object;
    if (!form || String(form.identification && form.identification.id) !== '51') return;
    // Only the inline instance mounted inside this page's application block.
    if (form.node && !host.contains(form.node)) return;
    crm = form;
    var fields = form.getFields(), byId = {};
    fields.forEach(function (field) { byId[field.id] = field; });
    var fieldOrder = ['CONTACT_NAME','CONTACT_PHONE',WAY,'DEAL_UF_CRM_1761749056','CONTACT_EMAIL',PLAN,'DEAL_UF_CRM_6AFD91C77EA4E','DEAL_COMMENTS'];
    fields.sort(function (a,b) { return fieldOrder.indexOf(a.id) - fieldOrder.indexOf(b.id); });
    form.buttonCaption = 'Отправить заявку';
    byId.CONTACT_NAME.placeholder = 'Как к вам обращаться';
    byId.CONTACT_PHONE.placeholder = '+7 900 000-00-00';
    byId.CONTACT_EMAIL.placeholder = 'name@mail.ru';
    byId[WAY].label = 'Где удобнее общаться';
    byId.DEAL_UF_CRM_1761749056.label = 'Ник в Telegram';
    byId.DEAL_UF_CRM_1761749056.placeholder = '@username';
    byId.DEAL_UF_CRM_1761749056.hint = '';
    byId.DEAL_UF_CRM_6AFD91C77EA4E.label = 'Ссылка на фото — можно позже';
    byId.DEAL_UF_CRM_6AFD91C77EA4E.placeholder = 'https://disk.yandex.ru/…';
    byId.DEAL_COMMENTS.placeholder = 'Тема книги, ключевые кадры, подписи, настроение';
    byId.DEAL_COMMENTS.hint = '';
    var buttons = host.querySelectorAll('[data-cb-way]');
    function chooseWay(value) {
      var values = {}; values[WAY] = value; form.setValues(values);
      byId.CONTACT_EMAIL.visible = value === '247';
      byId.DEAL_UF_CRM_1761749056.visible = value === '171';
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cbWay === value ? 'true' : 'false'); });
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { chooseWay(b.dataset.cbWay); }); });
    chooseWay('171'); setPlan(pendingPlan || '');
    // Keep these two messages visible below the fields, including while focused.
    var checked = false;
    function validateContacts() {
      var firstInvalid;
      ['name', 'phone'].forEach(function (name) {
        var input = host.querySelector('input[name="' + name + '"]');
        if (!input) return;
        var field = input.closest('.b24-form-field');
        var message = field.querySelector('.cb-field-error');
        if (!message) {
          message = document.createElement('div');
          message.className = 'cb-field-error';
          message.id = 'cb-error-' + name;
          message.setAttribute('role', 'alert');
          field.appendChild(message);
        }
        var digits = input.value.replace(/\D/g, '');
        var invalid = name === 'name' ? !input.value.trim() : !/^(?:[78])?\d{10}$/.test(digits);
        var text = name === 'name' ? 'Напишите, как к вам обращаться' : 'Проверьте номер: нужно 10 цифр после +7';
        if (message.textContent !== (invalid ? text : '')) message.textContent = invalid ? text : '';
        message.hidden = !invalid;
        field.classList.add('cb-contact-field');
        field.classList.toggle('cb-b24-invalid', invalid);
        input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
        var described = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (id) { return id && id !== message.id; });
        if (invalid) described.push(message.id);
        if (described.length) input.setAttribute('aria-describedby', described.join(' '));
        else input.removeAttribute('aria-describedby');
        if (invalid && !firstInvalid) firstInvalid = input;
      });
      return firstInvalid;
    }
    host.addEventListener('submit', function (event) {
      checked = true;
      var invalid = validateContacts();
      if (invalid) {
        event.preventDefault();
        event.stopImmediatePropagation();
        invalid.focus({preventScroll:true});
        invalid.closest('.b24-form-field').scrollIntoView({block:'nearest'});
      }
    }, true);
    host.addEventListener('input', function (event) {
      if (checked && /^(name|phone)$/.test(event.target.name)) validateContacts();
    });
    var labels = ['Имя', 'Телефон', 'Где удобнее общаться', 'Ник в Telegram', 'E-mail', 'Что собираем', 'Ссылка на фото — можно позже', 'Пожелания'];
    function decorate() {
      var nativeFields = host.querySelectorAll('.b24-form-field');
      if (!nativeFields.length) return;
      host.querySelector('.cb-b24-status').hidden = true;
      nativeFields.forEach(function (el) {
        var label = el.querySelector('.b24-form-control-label');
        if (!label) return;
        var text = label.textContent.replace(/\*/g, '').replace(/\u00a0/g, ' ').replace(/\u2011/g, '-').replace(/\u2060/g, '').trim(), index = labels.indexOf(text);
        if (index < 0) return;
        // Keep lookup keys canonical; bind only the displayed label text.
        var typographyWalker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT), typographyNode;
        while ((typographyNode = typographyWalker.nextNode())) {
          var typographyText = typographyNode.nodeValue.replace(/(?<![\p{L}\p{N}_])(в|во|на|к|ко|с|со|у|о|об|от|до|по|из|за|для|без|не|ни|и|а|но|или|как|что|чтобы)[ \t\r\n]+/giu, '$1\u00a0')
                  .replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011')
                  .replace(/[ \t\r\n]+(?=[—–])/g, '\u00a0')
                  .replace(/[ \t\r\n]+-(?=[ \t\r\n])/g, '\u00a0\u2011')
                  .replace(/(?<=[\p{L}\p{N}])[–—](?=[\p{L}\p{N}])/gu, '\u2060$&\u2060');
          if (typographyText !== typographyNode.nodeValue) typographyNode.nodeValue = typographyText;
        }
        el.style.order = index + 1;
        var placeholders = {'Имя':'Как к вам обращаться','Телефон':'+7 900 000-00-00','Ник в Telegram':'@username','E-mail':'name@mail.ru','Ссылка на фото — можно позже':'https://disk.yandex.ru/…','Пожелания':'Тема книги, ключевые кадры, подписи, настроение'};
        var control = el.querySelector('input,textarea');
        if (control && placeholders[text]) control.setAttribute('placeholder', placeholders[text]);
        el.parentElement.classList.add('cb-b24-fields');
        if (text === 'Где удобнее общаться') {
          el.classList.add('cb-b24-native-way');
          var ways = host.querySelector('.cb-b24-ways');
          if (ways.parentElement !== el.parentElement) el.parentElement.insertBefore(ways, el);
        }
        if (text === 'Ссылка на фото — можно позже') {
          var tip = host.querySelector('.photo-tip');
          if (tip.parentElement !== el.parentElement) el.parentElement.insertBefore(tip, el.nextSibling);
        }
      });
    }
    // Bitrix mounts asynchronously and can rebuild fields on reset or validation.
    var queued = false;
    new MutationObserver(function (changes) {
      if (queued || !changes.some(function (c) { return c.addedNodes.length; })) return;
      queued = true; requestAnimationFrame(function () { queued = false; decorate(); });
    }).observe(host, {childList:true, subtree:true});
    requestAnimationFrame(decorate);
  });
  setTimeout(function () {
    var status = host.querySelector('.cb-b24-status');
    if (!status.hidden) status.innerHTML = 'Форма не загрузилась. Позвоните <a href="tel:+74952150418">+7 495 215‑04‑18</a> или напишите <a href="mailto:support@couturebook.ru">support@couturebook.ru</a>.';
  }, 15000);
})();
