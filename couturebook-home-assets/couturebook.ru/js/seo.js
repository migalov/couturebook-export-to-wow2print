let seoBlock = document.querySelector(".cb-seo");
if (seoBlock) {
    let seoButton = document.querySelector(".cb-seo-buttton-spoiler");
    seoButton.addEventListener("click", (e) => {
      seoBlock.classList.toggle("cb-seo---show");
    });
}
