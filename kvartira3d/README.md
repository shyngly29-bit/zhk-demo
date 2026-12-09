# Kvartira3D — генератор 3D-планировки квартиры

Онлайн: https://shyngly29-bit.github.io/zhk-demo/kvartira3d/

Конструктор: выбираешь количество комнат (студия–4), площадь, отделку (Скандинавия / Тёплый минимализм / Графит), балкон, окна, режим «Вечер». Модель с мебелью строится сразу. Её можно скачать в **GLB** (для Blender, сайта, AR) или сохранить картинкой PNG.

## Скрипт `kvartira3d.js` (для любого сайта на Three.js 0.170)

```js
import {buildApartment, FINISHES} from './kvartira3d.js';
const flat = buildApartment({rooms:3, area:82.8, finish:0, balcony:true});
scene.add(flat);               // THREE.Group, 1 единица = 1 м
flat.userData.rooms            // комнаты: название, текст, площадь, границы
flat.userData.floors           // полы комнат — для клика (raycast)
```

Опции: `rooms` 1–4 · `area` м² · `finish` 0–2 или свой объект цветов · `balcony` · `windows` · `width`/`depth` (м) · `lights` · `shadows` · `seed`.
Окна смотрят в −Z, вход со стороны +Z.

Используется в демо ЖК Aspan (тур по квартире внутри дома).
