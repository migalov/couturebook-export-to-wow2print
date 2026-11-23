
const pricesArray = document.querySelectorAll(".widget-products__item .price");
if (pricesArray.length  > 0) {
pricesArray .forEach(productPrice => {
    productPrice.childNodes[0].textContent = productPrice.childNodes[0].textContent.replace(".00", "");
});
}
