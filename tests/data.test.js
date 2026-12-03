const K = require("../js/kanji.js");
const official = "悪安暗医委意育員院飲運泳駅央横屋温化荷界開階寒感漢館岸起期客究急級宮球去橋業曲局銀区苦具君係軽血決研県庫湖向幸港号根祭皿仕死使始指歯詩次事持式実写者主守取酒受州拾終習集住重宿所暑助昭消商章勝乗植申身神真深進世整昔全相送想息速族他打対待代第題炭短談着注柱丁帳調追定庭笛鉄転都度投豆島湯登等動童農波配倍箱畑発反坂板皮悲美鼻筆氷表秒病品負部服福物平返勉放味命面問役薬由油有遊予羊洋葉陽様落流旅両緑礼列練路和";
const have = K.map(x => x.kanji).join("");
let bad = 0;
if (official.length !== 200) { console.log("official len", official.length); bad++; }
if (have !== official) {
  const a = new Set(have), b = new Set(official);
  console.log("missing:", [...b].filter(c => !a.has(c)).join(""), "extra/dup order:", [...a].filter(c => !b.has(c)).join(""));
  bad++;
}
for (const x of K) {
  if (!x.word.includes(x.kanji)) { console.log("word lacks kanji", x); bad++; }
  if (!/^[ぁ-ゟー]+$/.test(x.reading)) { console.log("bad reading", x); bad++; }
}
console.log(bad ? "FAIL" : "OK " + K.length);
process.exit(bad ? 1 : 0);
