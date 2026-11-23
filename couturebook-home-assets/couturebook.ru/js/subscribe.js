const form = document.querySelector(`form[name='form-subscribe']`);
  const email = form.querySelector(`.form-subscribe-email__field`);
  const pendingStatus = document.querySelector(`.form-subscribe__status--pending`);
  const errorStatus = document.querySelector(`.form-subscribe__status--error`);
  const successStatus = document.querySelector(`.form-subscribe__status--success`);
  const emailWrap = form.querySelector(`.form-subscribe-email`);
  const showStatus = (status) => {
    if (status == "pending") {
      pendingStatus.setAttribute("data-visible", "true");
      successStatus.setAttribute("data-visible", "false");
      errorStatus.setAttribute("data-visible", "false");
      emailWrap.style.display = "none";
    }
    if (status == "success") {
      pendingStatus.setAttribute("data-visible", "false");
      successStatus.setAttribute("data-visible", "true");
      errorStatus.setAttribute("data-visible", "false");
      emailWrap.style.display = "none";
    }
    if (status == "error") {
      pendingStatus.setAttribute("data-visible", "false");
      successStatus.setAttribute("data-visible", "false");
      errorStatus.setAttribute("data-visible", "true");
      emailWrap.style.display = "flex";
    }
  }
  email.addEventListener("input", (e) => {
    e.target.value !== "" && e.target.classList.add("not-empty-value");
    e.target.value === "" && e.target.classList.remove("not-empty-value");
  })
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let formData = new FormData(form);
    showStatus("pending");
    fetch(e.target.action, {
      method: form.method,
      body: formData
    }).then(response => {
      if (response.ok) {
        showStatus("success");
      }
    }).catch(error => {
      showStatus("pending");
      errorStatus.querySelector('span').innerHTML == `Ошибка ${error.status}: ${error.statusText}.
		<br />Попробуйте повторить попытку.`
    })
  })