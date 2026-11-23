 const recomendedProductsWidgetWrapper = document.querySelectorAll(".container.container-widget:has( .widget-products > .widget-products__items)");
 const catalogProductsWidgetWrapper = document.querySelector(".container.container-widget:has( > .catalog_product)");
console.log({recomendedProductsWidgetWrapper, catalogProductsWidgetWrapper});
if (recomendedProductsWidgetWrapper) {
  recomendedProductsWidgetWrapper.forEach((widget) => {
      let newWidgetProducts = document.querySelector("#widget-catalog-tab-content").content.cloneNode(true);
      let h2 = document.createElement("h2");
      h2.innerHTML = widget.querySelector("h2") ? widget.querySelector("h2").innerHTML : "";
      h2.classList.add("cb-trends");
    
      widget.querySelectorAll(".widget-products .category-block").forEach((product) => {
        let newProductTemplate = document.querySelector("#product-card-new").content.cloneNode(true);
        let title = product.querySelector(".category-title").innerText.trim(),
          price = product?.querySelector(".price") ? product?.querySelector(".price").childNodes[0]?.nodeValue.trim() : ``,
          srcDefault = product.querySelectorAll("img")[0].src,
          srcHover = product.querySelectorAll("img")[1]?.src ? product.querySelectorAll("img")[1].src : srcDefault,
          href = product.querySelector("a").href,
          tag = product.querySelector(".product-tag")?.innerText ? product.querySelector(".product-tag").innerText : "",
          description = product?.querySelector(".additional-description") ? product.querySelector(".additional-description").innerText.trim() : "";
        newProductTemplate.querySelector(".cb-product-card__title").innerText = title;
        newProductTemplate.querySelectorAll("img")[0].src = srcDefault;
        newProductTemplate.querySelectorAll("img")[1].src = srcHover;
        price ? (newProductTemplate.querySelector(".cb-product-card__price").innerText = `${price.replace(".00", "")} ₽`) : "";
        newProductTemplate.querySelector("a").href = href;
        newProductTemplate.querySelector(".cb-product-card__tag").innerText = tag;
        newProductTemplate.querySelector(".cb-product-card__additional-description").innerText = description;
        newWidgetProducts.querySelector(".cb-widget-content-wrap").before(h2);
        newWidgetProducts.querySelector(".cb-widget-content-wrap").append(newProductTemplate);
      });

      widget.after(newWidgetProducts);
  })
  
  if (catalogProductsWidgetWrapper) {
  	catalogProductsWidgetWrapper.querySelectorAll(".catalog-product-top .catalog-link").forEach((tab, index) => {
      let newTabWidgetCatalog = document.querySelector("#widget-catalog-tab").content.cloneNode(true);
      let id = `cat-${tab.getAttribute("data-category")}`,
        name = tab.innerText;
      newTabWidgetCatalog.querySelector("label").setAttribute("for", id);
      newTabWidgetCatalog.querySelector("input").id = id;
      newTabWidgetCatalog.querySelector("span").innerText = name;
      document.querySelector(".cb-widget-catalog-tabs").append(newTabWidgetCatalog);
    });

  const catalogTabs = document.querySelector(".cb-widget-catalog-tabs"),
        archivLabel = document?.querySelector('label[for="cat-74"]'),
        childLabel = document?.querySelector('label[for="cat-73"]'),
        pregnatLabel = document?.querySelector('label[for="cat-69"]'),
        loveLabel = document?.querySelector('label[for="cat-68"]'),
        travelLabel = document?.querySelector('label[for="cat-67"]'),
        familyLabel = document?.querySelector('label[for="cat-71"]');

  if (document?.querySelector("a#all-collection")) {
  catalogTabs.appendChild(document.querySelector("a#all-collection"));
  }

  // Перемещаем элемент "Love" в начало списка
  if (archivLabel) {
      catalogTabs.insertBefore(archivLabel, catalogTabs.firstChild);
  }
  if (childLabel) {
      catalogTabs.insertBefore(childLabel, catalogTabs.firstChild);
  }
  if (pregnatLabel) {
      catalogTabs.insertBefore(pregnatLabel, catalogTabs.firstChild);
  }
  if (loveLabel) {
      catalogTabs.insertBefore(loveLabel, catalogTabs.firstChild);
  }
  if (travelLabel) {
      catalogTabs.insertBefore(travelLabel, catalogTabs.firstChild);
  }
  if (familyLabel) {
      catalogTabs.insertBefore(familyLabel, catalogTabs.firstChild);
      familyLabel.querySelector("input").checked = true;
  }

  catalogProductsWidgetWrapper.querySelectorAll(".catalog-rows").forEach((catalog) => {
    let newTabWidgetCatalogContent = document.querySelector("#widget-catalog-tab-content").content.cloneNode(true);
    let id = catalog.getAttribute("data-category"),
      	nameButton = catalog.querySelector(".catalog_product_show_all_products > a")?.innerText.replace("Посмотреть все - ", "Смотреть все идеи фотокниг «").trim(),
      	hrefCollection = catalog.querySelector(".catalog_product_show_all_products > a").href.trim(),
      	nameAllProducts = `${nameButton}»`;
    catalog.querySelectorAll(".category-block").forEach((product) => {

      let newTabWidgetCatalogProduct = document.querySelector("#product-card-new").content.cloneNode(true);
      let title = product.querySelector(".category-title").innerText.trim(),
          price = product?.querySelector(".price")?.childNodes[0].nodeValue.trim(),
          srcDefault = product.querySelectorAll("img")[0].src,
          srcHover = product?.querySelectorAll("img")[1] ? product.querySelectorAll("img")[1]?.src : srcDefault,

          dataSrcDefault = product.querySelectorAll("img")[0].getAttribute("data-src"),
          dataSrcHover = product.querySelectorAll("img")[1]?.getAttribute("data-src") ? product.querySelectorAll("img")[1].getAttribute("data-src") : dataSrcDefault,




          href = product.querySelector("a").href,
          tag = product.querySelector(".product-tag")?.innerText ? product.querySelector(".product-tag").innerText : "",
          desc = product?.querySelector(".additional-description") ? product?.querySelector(".additional-description").innerText.trim() : "";
          console.log({desc});
      	newTabWidgetCatalogProduct.querySelector(".cb-product-card__title").innerText = title;
        newTabWidgetCatalogProduct.querySelectorAll("img")[0].src = srcDefault ? srcDefault : dataSrcDefault;
        if (newTabWidgetCatalogProduct.querySelectorAll("img")[1]) {
                newTabWidgetCatalogProduct.querySelectorAll("img")[1].src = srcHover ? srcHover : dataSrcHover;
        }
        if (price) {
          newTabWidgetCatalogProduct.querySelector(".cb-product-card__price").innerText = `${price.replace(".00", "")} ₽`;
        }
          newTabWidgetCatalogProduct.querySelector("a").href = href;
        newTabWidgetCatalogProduct.querySelector(".cb-product-card__tag").innerText = tag;
        if (newTabWidgetCatalogProduct?.querySelector(".cb-product-card__additional-description") && desc) {
          newTabWidgetCatalogProduct.querySelector(".cb-product-card__additional-description").innerText = `${desc}`;
        }
        newTabWidgetCatalogContent.querySelector(".cb-widget-content-wrap").append(newTabWidgetCatalogProduct);


    });

    newTabWidgetCatalogContent.querySelector(".cb-widget-content-more").href = hrefCollection;
    newTabWidgetCatalogContent.querySelector(".cb-widget-content-more").innerText = nameAllProducts ? nameAllProducts : "";
    newTabWidgetCatalogContent.querySelector(".cb-widget-content").setAttribute("data-id", `cat-${id}`);
    document.querySelector(".cb-widget-catalog").append(newTabWidgetCatalogContent);
    document.querySelector(".cb-widget-catalog-tabs input").checked = true;
  });
  }
}