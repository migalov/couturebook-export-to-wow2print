'use strict';
var multiItemSlider = (function () {
    return function (selector, config) {
        var
            _mainElement = document.querySelector(selector), // РѕСЃРЅРѕРІРЅС‹Р№ СЌР»РµРјРµРЅС‚ Р±Р»РѕРєР°
            _sliderWrapper = _mainElement.querySelector('.slider__wrapper'), // РѕР±РµСЂС‚РєР° РґР»СЏ .slider-item
            _sliderItems = _mainElement.querySelectorAll('.slider__item'), // СЌР»РµРјРµРЅС‚С‹ (.slider-item)
            _sliderControls = _mainElement.querySelectorAll('.slider__control'), // СЌР»РµРјРµРЅС‚С‹ СѓРїСЂР°РІР»РµРЅРеСЏ
            _sliderControlLeft = _mainElement.querySelector('.slider__control_left'), // РєРЅРѕРїРєР° "LEFT"
            _sliderControlRight = _mainElement.querySelector('.slider__control_right'), // РєРЅРѕРїРєР° "RIGHT"
            _wrapperWidth = parseFloat(getComputedStyle(_sliderWrapper).width), // С€РеСЂРеРЅР° РѕР±С‘СЂС‚РєРе
            _itemWidth = parseFloat(getComputedStyle(_sliderItems[0]).width), // С€РеСЂРеРЅР° РѕРґРЅРѕРіРѕ СЌР»РµРјРµРЅС‚Р°
            _positionLeftItem = 0, // РїРѕР·РеС†РеСЏ Р»РµРІРѕРіРѕ Р°РєС‚РеРІРЅРѕРіРѕ СЌР»РµРјРµРЅС‚Р°
            _transform = 0, // Р·РЅР°С‡РµРЅРеРµ С‚СЂР°РЅС„СЃРѕС„СЂРјР°С†РеРе .slider_wrapper
            _step = _itemWidth / _wrapperWidth * 100, // РІРµР»РеС‡РеРЅР° С€Р°РіР° (РґР»СЏ С‚СЂР°РЅСЃС„РѕСЂРјР°С†РеРе)
            _widthWrapperWithAllItem = _itemWidth * _sliderItems.length,
            _items = []; // РјР°СЃСЃРеРІ СЌР»РµРјРµРЅС‚РѕРІ

        // РЅР°РїРѕР»РЅРµРЅРеРµ РјР°СЃСЃРеРІР° _items
        _sliderItems.forEach(function (item, index) {
            _items.push({ item: item, position: index, transform: 0 });
        });
        if (_widthWrapperWithAllItem > _wrapperWidth) {
            if (!_sliderControlRight.classList.contains('slider__control_show')) {
                _sliderControlRight.classList.add('slider__control_show');
            }
        }

        var position = {
            getMin: 0,
            getMax: _items.length - 1,
        }

        var _transformItem = function (direction) {
            if (direction === 'right') {
                if ((_positionLeftItem + _wrapperWidth / _itemWidth - 1) >= position.getMax) {
                    return;
                }
                if (!_sliderControlLeft.classList.contains('slider__control_show')) {
                    _sliderControlLeft.classList.add('slider__control_show');
                }
                if (_sliderControlRight.classList.contains('slider__control_show') && (_positionLeftItem + _wrapperWidth / _itemWidth) >= position.getMax) {
                    _sliderControlRight.classList.remove('slider__control_show');
                }
                _positionLeftItem++;
                _transform -= _step;
            }
            if (direction === 'left') {
                if (_positionLeftItem <= position.getMin) {
                    return;
                }
                if (!_sliderControlRight.classList.contains('slider__control_show')) {
                    _sliderControlRight.classList.add('slider__control_show');
                }
                if (_sliderControlLeft.classList.contains('slider__control_show') && _positionLeftItem - 1 <= position.getMin) {
                    _sliderControlLeft.classList.remove('slider__control_show');
                }
                _positionLeftItem--;
                _transform += _step;
            }
            _sliderWrapper.style.transform = 'translateX(' + _transform + '%)';
        }

        // РѕР±СЂР°Р±РѕС‚С‡РеРє СЃРѕР±С‹С‚РеСЏ click РґР»СЏ РєРЅРѕРїРѕРє "РЅР°Р·Р°Рґ" Ре "РІРїРµСЂРµРґ"
        var _controlClick = function (e) {
            if (e.target.classList.contains('slider__control')) {
                e.preventDefault();
                var direction = e.target.classList.contains('slider__control_right') ? 'right' : 'left';
                _transformItem(direction);
            }
        };

        var _setUpListeners = function () {
            // РґРѕР±Р°РІР»РµРЅРеРµ Рє РєРЅРѕРїРєР°Рј "РЅР°Р·Р°Рґ" Ре "РІРїРµСЂРµРґ" РѕР±СЂР±РѕС‚С‡РеРєР° _controlClick РґР»СЏ СЃРѕР±С‹С‚СЏ click
            _sliderControls.forEach(function (item) {
                item.addEventListener('click', _controlClick);
            });
        }

        // РеРЅРеС†РеР°Р»РеР·Р°С†РеСЏ
        _setUpListeners();

        return {
            right: function () { // РјРµС‚РѕРґ right
                _transformItem('right');
            },
            left: function () { // РјРµС‚РѕРґ left
                _transformItem('left');
            }
        }

    }
}());

if ($('.mpp-slider-one').length != 0) {
    multiItemSlider('.mpp-slider-one');
}
if ($('.mpp-slider-two').length != 0) {
    multiItemSlider('.mpp-slider-two');
}
if ($('.mpp-slider-three').length != 0) {
    multiItemSlider('.mpp-slider-three');
}