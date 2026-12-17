// Isolate each card, rather than moving rectangular strips of the source photo.
const sharp = require('sharp');
const rows = [
  [ [[75,580],[194,537],[278,621],[150,680]], [[215,531],[334,485],[423,563],[298,620]], [[365,470],[493,432],[583,512],[451,568]], [[506,419],[639,378],[729,450],[599,505]], [[652,370],[752,339],[752,424],[736,445]] ],
  [ [[0,620],[43,598],[130,680],[39,724],[0,704]], [[112,714],[247,663],[342,750],[198,810]], [[260,659],[387,609],[489,694],[343,757]], [[418,602],[551,548],[652,632],[506,694]], [[573,542],[699,488],[752,520],[752,595],[664,635]] ],
  [ [[0,759],[79,731],[181,825],[46,886],[0,865]], [[0,935],[119,886],[211,968],[70,1027],[0,1044]], [[144,856],[270,809],[366,928],[220,985]], [[298,799],[429,750],[527,848],[378,918]], [[443,745],[566,700],[663,797],[517,860]], [[593,696],[713,654],[752,680],[752,770],[669,803]] ]
];
(async () => {
  for (let i = 0; i < rows.length; i++) {
    const polygons = rows[i].map(points => `<polygon points="${points.map(p => p.join(',')).join(' ')}" fill="white"/>`).join('');
    const mask = Buffer.from(`<svg width="752" height="1355" xmlns="http://www.w3.org/2000/svg"><defs><filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter></defs><g filter="url(#soft)">${polygons}</g></svg>`);
    await sharp('public/images/store-motion-background.jpg').ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toFile(`public/images/store-row-${i + 1}.png`);
  }
})();
