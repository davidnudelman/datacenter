// Run from the repository root with Node and esbuild installed.
const fs = require('node:fs');
const { transformSync } = require('esbuild');
const read = (f) => fs.readFileSync(f, 'utf8');
const asset = (f, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(f).toString('base64');
const fonts = (html) =>
  html.replace(/(?:\.\.\/)?fonts\/(plex|manrope)\.woff2/g, (_, font) =>
    asset('fonts/' + font + '.woff2', 'font/woff2'),
  );
const logos = (html) => html.replaceAll('icon.svg', () => asset('icon.svg', 'image/svg+xml'));
const book = (f) =>
  logos(fonts(read(f)))
    .replace('href="Handbuch-Klassik.html"', 'href="https://niklasxi.github.io/datacenter/Handbuch-Klassik.html"')
    .replace(/<p><a href="(PLAYERGUIDE|SPIELERHANDBUCH)\.html">[^<]*<\/a><\/p>\n?/, '');
const books = { de: book('SPIELERHANDBUCH.html'), en: book('PLAYERGUIDE.html') };
const embedded = `function openBook(){const books=${JSON.stringify(books)};const url=URL.createObjectURL(new Blob([books[lang]||books.de],{type:"text/html;charset=utf-8"}));window.open(url,"_blank","noopener");setTimeout(()=>URL.revokeObjectURL(url),60000)}`;
const doc = read('index.html');
const data = Array.from(doc.matchAll(/<script src="([^"]+)"><\/script>/g), (m) => read(m[1]))
  .join('\n;\n')
  .replace(
    '<a target="_blank" rel="noopener" href="${lang === \'en\' ? \'PLAYERGUIDE.html\' : \'SPIELERHANDBUCH.html\'}">Spielerhandbuch ↗</a>',
    '<button onclick="openBook()">Spielerhandbuch ↗</button>',
  );
const code = logos(data) + '\n' + embedded;
const credits = ['manrope', 'plex']
  .map((f) => read('fonts/' + f + '-LICENSE.txt'))
  .join('\n')
  .replaceAll('--', '—');
const template = logos(doc)
  .replace(/<script src="[^"]+"><\/script>/g, '')
  .replace(
    '<link rel="stylesheet" href="src/style.css">',
    () => '<style>' + fonts(read('src/style.css')) + '</style>\n<!--\n' + credits + '\n-->',
  );
for (const min of [false, true]) {
  const body = min
    ? transformSync(code, { minifyWhitespace: true, charset: 'utf8', target: 'es2020' }).code
    : code;
  const html = template.replace(
    '</body>',
    () => '<script>\n' + body.replace(/<\/script/gi, '<\\/script') + '\n</script></body>',
  );
  fs.writeFileSync(min ? 'datacenter.min.html' : 'datacenter.html', html);
}
