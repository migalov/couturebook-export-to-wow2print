

    $(function () {
        if ($('.tag-item.active').length) {
            $('.reset-tags-filter').removeClass('hidden')
            $('.reset-tags-filter-block').removeClass('hidden')
        }
        
        $('.tags-for-group__item').each(function (index, item) {
            let item_ = $(item);
            if (item_.find('.tag-item').hasClass('active')) {
                let collapse = item_.parents('.collapse');
                if (!collapse.hasClass('active')) {
                    collapse.parent('div').find('button').click();
                }
            }
        })
    });

    $('body').on('click', '.tags-block .tag-item', function () {
        let tag = $(this);
        getProductsForCategory(tag);
    });

    $('.tag-item').change(function () {
        if ($('.tag-item.active').length) {
            $('.reset-tags-filter').removeClass('hidden')
            $('.reset-tags-filter-block').removeClass('hidden')
        } else {
            $('.reset-tags-filter').addClass('hidden')
            $('.reset-tags-filter-block').addClass('hidden')

        }
    });

    $('body').on('click', '.reset-tags-filter', function (e) {
        e.preventDefault();
        $('.tag-item.active').removeClass('active').prop('checked', false);
        getProductsForCategory();
        $(this).addClass('hidden');
        $('.reset-tags-filter-block').addClass('hidden');
    });

    $('body').on('click', '.show-tags-filter', function (e) {
        e.preventDefault();
        if (!$(this).hasClass('active')) {
            $(this).toggleClass('active');
            $(this).html('Скрыть');
            $(this).parents('.tags-for-group').find('.showedHide').removeClass('hidden');
        } else {
            $(this).toggleClass('active');
            let text = 'Показать все' + ' (' + $(this).parents('.tags-for-group').find('.tags-for-group__item').length + ')';
            $(this).parents('.tags-for-group').find('.showedHide').addClass('hidden');
            $(this).html(text);
        }
    });

    function getProductsForCategory(tag = null) {
        $('.widget-products-9525e1b5d108f92f7595d30821cc03ca .widget-products__items').css('opacity', '0.3');
        if (tag) {
            tag.toggleClass('active');
        }

        let activeTags = $('.tags-block .tag-item.active');
        let tags = '';
        activeTags.each(function (index, item) {
            tags = tags + $(item).attr('data-tag') + ';';
        });
        var url = new URL(location.href);
        if (tags != '') {
            url.searchParams.set('tags', tags);
        } else {
            url.searchParams.delete('tags');
        }
        window.history.pushState(null, null, url.href);
        $.ajax({
            data: {
                tags: tags,
            },
            success: function (data) {
                $('.widget-products-9525e1b5d108f92f7595d30821cc03ca').html(data);
            }
        });
    }
