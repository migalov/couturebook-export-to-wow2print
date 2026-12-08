(() => {
					const bitrix = document.querySelector(".cb-collection-page .request-bitrix");
					const requestFields = {
						Имя: ["name", 10],
						Телефон: ["phone", 20],
						"E-mail": ["email", 30],
						"Ссылка на архив с фотографиями": ["archive", 50],
						"Предпочтительный способ связи": ["contact-method", 35],
						"Контакт для связи": ["contact", 40],
						"Идея фотокниги": ["idea", 60],
						Переплет: ["binding", 70],
						Переплет: ["binding", 70],
						"Коллекция или тип фотокниг": ["binding", 70],
						"Формат книги": ["format", 80],
						"Формат фотокниги": ["format", 80],
						"Количество страниц": ["pages", 96],
						Срочность: ["urgency", 95],
						"Что собираем": ["contents", 90],
						Комментарий: ["comment", 100],
					};
					const placeholders = {
						"Ссылка на архив с фотографиями": "Например, Яндекс Диск или Dropbox",
						"Количество страниц": "Например, 40",
						Комментарий: "Ваши пожелания по фотокниге и макету",
					};
		
					// Format display text separately from Bitrix's field keys and input values.
					function typography(text) {
						return text.split(/((?:https?:\/\/|mailto:|tel:)[^\s<>]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/g).map((part, index) => index % 2 ? part : part
							.replace(/переплет/gi, word => word.slice(0, -2) + 'е' + word.slice(-1))
							.replace(/\d(?:[\d \u00a0\u202f]*\d)?[ \t\u00a0\u202f]+₽/gu, price => price.replace(/[ \t\u00a0\u202f]+/g, '\u00a0'))
							.replace(/(?<![\p{L}\p{N}_])(а|и|но|да|или|либо|ни|не|что|чтобы|чтоб|как|если|то|хотя|пока|когда|поскольку|ибо|причем|зато|нежели|также|тоже|будто|словно|в|во|на|к|ко|с|со|у|о|об|обо|от|ото|до|по|из|изо|за|для|без|безо|над|надо|под|подо|перед|передо|пред|при|про|через|сквозь|между|меж|ради|около|возле|после|кроме|вместо|вокруг|вдоль|поперек|напротив|внутри|вне|среди|посреди|посредством|благодаря|согласно|вопреки|вследствие|ввиду|насчет)([ \t\r\n]+)(?=[\p{L}\p{N}«„“"'(+$])/giu, '$1\u00a0')
							.replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011')
							.replace(/[ \t\r\n]+(?=[—–])/g, '\u00a0')
							.replace(/(?<=[\p{L}\p{N}])[–—](?=[\p{L}\p{N}])/gu, '\u2060$&\u2060'))
							.join('');
					}
		
					function formatDisplayText() {
						bitrix.querySelectorAll('.b24-form-control-label, .b24-form-control-comment, .b24-form-control-alert-message, .b24-form-field-agreement, .b24-form-state-text, .b24-form-btn, .b24-form-sign, .b24-form-control-list-selector-item-title, .b24-form-dropdown-title').forEach(element => {
							const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
							while (walker.nextNode()) {
								const node = walker.currentNode;
								if (node.parentElement.closest('script, style, textarea')) continue;
								const formatted = typography(node.data);
								if (formatted !== node.data) node.data = formatted;
							}
						});
						bitrix.querySelectorAll('[placeholder], [title], [aria-label]').forEach(element => {
							for (const attr of ['placeholder', 'title', 'aria-label']) {
								const value = element.getAttribute(attr);
								if (value && typography(value) !== value) element.setAttribute(attr, typography(value));
							}
						});
					}
		
					// Bitrix renders and validates its own fields. Apply layout to this embed only.
					function styleBitrixFields() {
						const agreement = bitrix.querySelector(".b24-form-field-agreement");
						if (agreement && !bitrix.querySelector("[data-request-book-hint]")) {
							const hint = document.createElement("div");
							hint.className = "b24-form-control-comment";
							hint.dataset.requestBookHint = "";
							[
								"Фотокниги FlexBind с гибким шлицем раскрываются на 180° без потери изображения",
								"Фотокниги КШС — в классическом переплете, сшитом на нитку",
								"Фотокниги с фотохимией — на плотной фотобумаге и раскрытием на 180°",
							].forEach(text => {
								const line = document.createElement("div");
								line.textContent = text;
								hint.append(line);
							});
							agreement.before(hint);
						}
						bitrix.querySelectorAll(".b24-form-field").forEach((field) => {
							const control = field.querySelector("input.b24-form-control, textarea.b24-form-control");
							const label = field
								.querySelector(".b24-form-control-label")
								?.textContent.replace(/\s*\*\s*$/, "")
								.trim().replace(/\u00a0/g, ' ').replace(/\u2011/g, '-');
							if (!control) return;
		
							const layout = requestFields[label];
							if (layout) {
								const [fieldKey, order] = layout;
								field.dataset.requestField = fieldKey;
								field.style.setProperty("--request-field-order", order);
							}
		
							if (field.dataset.requestField === "contact") {
								control.removeAttribute("placeholder");
								return;
							}
							const inlineHint = placeholders[label];
							const placeholder =
								inlineHint || (control.type === "tel" ? "+7" : field.matches(".b24-form-control-list") ? "Выберите" : "");
							if (placeholder && !control.getAttribute("placeholder")) control.setAttribute("placeholder", placeholder);
							if (inlineHint && control.getAttribute("placeholder") === inlineHint) {
								field.querySelector(".b24-form-control-comment")?.setAttribute("data-request-inline-hint", "");
							}
						});
					}
		
					if (bitrix) {
						const observer = new MutationObserver(update);
						function update() {
							observer.disconnect();
							styleBitrixFields();
							const successText = bitrix.querySelector('.b24-form-success .b24-form-state-text');
							const successMarkup = '<p><em>Спасибо,</em><br>ваша заявка<br>отправлена</p>';
							if (successText && successText.innerHTML !== successMarkup) successText.innerHTML = successMarkup;
							formatDisplayText();
							observer.observe(bitrix, { childList: true, characterData: true, subtree: true });
						}
						update();
					}
		
				})();
