# Админка виджетов Couture Book

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Локальный Node.js, подтвержден пользователем. Существующий сайт использует HTML, CSS, JS и сборщик `build.mjs`.

## Product Purpose

Редактирование HTML, CSS и JS виджетов. При каждом сохранении создаются новые CSS и JS с новыми хешами.

## Operating Context

Работа на компьютере пользователя внутри существующего проекта Couture Book. Виджеты хранятся в `widgets/`, страницы подключают их через `data-hash`.

## Capabilities and Constraints

Требования к тексту, типографике и сборке определены в корневом `AGENTS.md`. Размещение серверной админки на хостинге не входит в текущую задачу.
