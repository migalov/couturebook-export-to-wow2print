window.addEventListener("DOMContentLoaded", () => {
    if (location.pathname.replace(/\/+$/, '') === '/fotoknigi') return;

    var catalogProductsPageWrapper = null;
    if (document.querySelectorAll(".col-sm-9:has( > .widget-products), .col-sm-12:has( > .widget-products)")) {
        catalogProductsPageWrapper = document.querySelectorAll(".col-sm-9:has( > .widget-products), .col-sm-12:has( > .widget-products)")
    }
    if (document.querySelectorAll(".widget-products.py-4:has( > .widget-products__items)")) {
        catalogProductsPageWrapper = document.querySelectorAll(".widget-products.py-4:has( > .widget-products__items)")
    }
    const oldFilterComponents = document.querySelector(".tags-block")?.querySelectorAll(".tag-block");
    /* Генерация продуктов из нового HTML-шаблона */
    const generateNewHTMLProducts = (products, oldSelector, newSelector) => {
            products.forEach( product => {
            let newProductCard = document.querySelector('#product-card').content.cloneNode(true);
            newProductCard.querySelector(".cb-product-card__title").innerText = product.title;
            newProductCard.querySelector(".cb-product-card a").href = product.href;
            newProductCard.querySelectorAll("img")[0].src = product.imgDefault;
            newProductCard.querySelectorAll("img")[1].src = product.imgHover ? product.imgHover : product.imgDefault;
            newProductCard.querySelector(".cb-product-card__price-value").innerText = `${product.price}`;
            newProductCard.querySelector(".cb-product-card__tag").innerText = product.tag ? product.tag : "";
            newProductCard.querySelector(".cb-product-card__additional-description").innerHTML = product.description;
            newSelector.append(newProductCard);
            
        });
    }

    /* Сохраняем информацию продукции и передаем для генерации */
    const getDataProducts = (oldSelector, newSelector) => {
        oldSelector.forEach(widget => {
            let products = []
            widget.querySelectorAll(".category-block").forEach( product => {
                products.push({
                    title: product.querySelector('.category-title').innerText.trim(),
                    price: `${product?.querySelector('.price') ? product.querySelector('.price').childNodes[0].data.trim().replace(".00", "") : ""}`,
                    tag: product?.querySelector('.product-tag')?.innerText,
                    description: product?.querySelector(".additional-description") ? product?.querySelector(".additional-description")?.innerHTML.trim() : "",
                    imgDefault: product?.querySelectorAll(".card-image img")[0]?.src,
                    imgHover: product?.querySelectorAll(".card-image img")[1] ? product?.querySelectorAll(".card-image img")[1]?.src : product?.querySelectorAll(".card-image img")[0]?.src,
                    href: product?.querySelector(".category-block a")?.href.replace("https://couturebook.ru", "")
                })
            });
            console.log(products);
            generateNewHTMLProducts(products, oldSelector, newSelector);
        });
    }

    /* Генерация нового HTML фильра каталога */
    const generateHTMLFilters = () => {

        if (oldFilterComponents) {

            oldFilterComponents.forEach((component, index) => {
    
            let partFilter = document.querySelector('#part-filter')?.content.cloneNode(true);

            let title = document.createElement("h3");
            partFilter.querySelector("h3").innerText = component.querySelector(".block-title")?.innerText;

            document.querySelector(".cb-aside-filter")?.appendChild(partFilter);
            partFilter.appendChild(title);

            component.querySelectorAll(".tags-for-group__item").forEach( _checkbox => {
                let checkbox = document.querySelector("#filter-checkbox").content.cloneNode(true);
                let label = _checkbox.querySelector(".custom-label")?.textContent;
                let tag = _checkbox.querySelector("input").getAttribute("data-tag");
                checkbox.querySelector("span").innerText = label?.trim();
                checkbox.querySelector("input").setAttribute("value", tag);
                document.querySelectorAll(".cb-part-filter ul")[index]?.appendChild(checkbox);
            });
        
        });
        const observerOptions = {
            childList: true,
            subtree: true,
        };
        let observerCatalog = new MutationObserver((mutationsList) => {
            document.querySelector(".cb-catalog-content").innerHTML = "";
            getDataProducts(catalogProductsPageWrapper, document.querySelector(".cb-catalog-content"))
        });
        observerCatalog.observe(document.querySelector(".widget-products"), observerOptions);
        }

    }



    
    if (catalogProductsPageWrapper) {
        
        let catalogPageContent = document.querySelector('#catalog-page').content.cloneNode(true);
        if (document?.querySelector(".bg-content-site .container")) {
            document.querySelector(".bg-content-site .container").appendChild(catalogPageContent);

        }
        


        generateHTMLFilters();
        getDataProducts(catalogProductsPageWrapper, document.querySelector(".cb-catalog-content"));

        
        document.querySelectorAll(".cb-catalog-page .cb-aside-filter .cb-filter-checkbox input").forEach( checkbox => {
            checkbox.addEventListener("click", (e) => {
                document.querySelectorAll(`.tags-block [data-tag="${checkbox.value}"]`)[0].click();
            })
        });

        document.querySelectorAll(".tags-for-group__item").forEach( item => {
            if (item.querySelector("input").checked) {
                let value = item.querySelector("input").getAttribute("data-tag");
                document.querySelector(`.cb-filter-checkbox input[value=${value}]`).checked = true;
            }
        });

        if (document?.querySelector(".heading-line")) {
            
            const getHeightTitleCategory = () => {
                document.documentElement.style.setProperty('--title-category-height', `${document?.querySelector(".heading-line").clientHeight}px`);
                document.querySelector(".cb-catalog-page").insertBefore(document.querySelector(".heading-line"),document.querySelector(".cb-aside-filter"));  
                return document.querySelector(".heading-line").clientHeight;
                    
            }
            getHeightTitleCategory();
            window.addEventListener("DOMContentLoaded", getHeightTitleCategory);
            window.addEventListener("scroll", getHeightTitleCategory);
            window.addEventListener("resize", getHeightTitleCategory);
        }

        catalogProductsPageWrapper.forEach(catalog => catalog.style.display = "none")
        
    }

})

