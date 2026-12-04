# LifeAid — концепт 3 (у стилі OTTO, 3D-банки)

Сайт потрібно відкривати через сервер (через модульний JS), наприклад:
`python3 -m http.server` у цій папці → http://localhost:8000. На GitHub Pages працює одразу.

- `index.html`, `css/style.css`, `js/main.js` — сторінка та анімації інтерфейсу
- `js/jars.min.js` — 3D-банки (Three.js r187, зібрано esbuild)
- `src/jars.js` — вихідний код 3D: моделі банок, етикетки, сцени.
  Перезібрати: `npm i three esbuild && npx esbuild src/jars.js --bundle --minify --format=esm --outfile=js/jars.min.js`

Сцени 3D: hero (дві версії: шість банок за замовчуванням, одна банка — `een-fles.html` (або `?jars=1`, або `data-mode="single"` на canvas);  + інтерактивна «вода» на WebGL, яка реагує на мишку; великий H1 зменшується в шапку при прокрутці) · 3 кроки під час прокрутки (Zes formules → Eigen onderzoek → Eén filosofie) ·
«Jouw set» (клік по товару — банка падає на сцену, клік по банці — прибрати).

Підключити на реальному сайті: кошик, форму розсилки, посилання `#…`.
