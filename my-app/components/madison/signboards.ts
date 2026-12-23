// A picture for every shop to hang over the sidewalk, nine pixels across.
const inks: Record<string, number> = {
  W: 0xfff6e6,
  R: 0xd8303f,
  O: 0xf08a3c,
  Y: 0xffcf4a,
  G: 0x6cc05a,
  D: 0x2f7a4a,
  B: 0x3f7fc8,
  L: 0xa8dcf0,
  N: 0x241c3a,
  K: 0x7a4a2c,
  T: 0xe0b078,
  P: 0xff9ac0,
  V: 0x8a5ac8,
  S: 0x9a96aa,
}
const art: Record<string, string> = {
  pizza:
    "TTTTTTTTT KTTTTTTTK .YYRYYYY. .YYYYYRY. ..YRYYY.. ..YYYYY.. ...YRY... ...YYY... ....Y....",
  cone: "...PPP... ..PPPPP.. ..PPWPP.. .TPPPPPT. ..TKTKT.. ..KTKTK.. ...TKT... ...KTK... ....T....",
  cheese:
    "......... .......YY ....YYYYY .YYYYYYYY OOOOOOOOO YYOYYYYYY YYYYYOOYY YYYYYOOYY YYOYYYYYY",
  shirt:
    ".RR...RR. RRRR.RRRR RRRRRRRRR RRWWWWWRR ..WRWRW.. ..RWWWR.. ..RRRRR.. ..RRRRR.. ..RRRRR..",
  curry:
    "...S.S... ..S.S.S.. ...S.S... ......... TOOOGOOOT TTOOOOOTT .TTTTTTT. ..TTTTT.. ...KKK...",
  pasty:
    "......... ...TTTT.. ..TTTTTT. .TTKTKTTT TTTTTTTTT TKTKTKTKT .KKKKKKK. ......... .........",
  pine: "....D.... ...DGD... ..DDGDD.. ...DGD... ..DGGDD.. .DDDGGDD. DDDGGDDDD ....K.... ....K....",
  masks:
    ".YYYYY... Y.YYY.Y.. YYYYYYY.. Y.YYY.Y.. YY...YY.. .YYYYVVVV ....VNVNV ....VVVVV ....VN.NV",
  ring: "..LLWLL.. ..LWLWL.. ...LLL... ....L.... ..YYYYY.. .YY...YY. .Y.....Y. .YY...YY. ..YYYYY..",
  pearls:
    "......... W.......W .W.....W. ..W...W.. ...WWW... ....L.... ...LWL... ...LLL... ....L....",
  flower:
    "...P.P... ..PPPPP.. ..PPYPP.. ..PPPPP.. ...PDP... ....D.G.. .G..DGG.. .GG.D.... ..GGD....",
  apple:
    "....K.... ....K.... ..RRRRR.. .RRRRRRR. .KKKKKKK. .KKTKKTK. .KKKKKKK. ..KKKKK.. ...KKK...",
  gift: "...R.R... ..R.R.R.. ...RRR... VVVVRVVVV VVVVRVVVV ......... VVVVRVVVV VVVVRVVVV VVVVRVVVV",
  noodles:
    "......KK. .....KK.. ....KK... YYYYKYYYY WYWYWYWYW BBBBBBBBB BWBWBWBWB .BBBBBBB. ..BBBBB..",
  pint: "..WWWWW.. .WWWWWWW. .YYYYYYSS .YYWYYY.S .YYYYYY.S .YYYWYYSS .YYYYYY.. .YYYYYY.. ..YYYY...",
  triangle:
    "....P.... ...PPP... ...P.P... ..PP.PP.. ..P...P.. .PP...PP. .P.....P. PPPPPPPPP PPPPPPPPP",
  crown:
    "......... Y...Y...Y YY.YYY.YY YYYYYYYYY YRYYBYYRY YYYYYYYYY YYYYYYYYY ......... .........",
  temple:
    "....W.... ..WWWWW.. WWWWWWWWW .W.W.W.W. .W.W.W.W. .W.W.W.W. .W.W.W.W. WWWWWWWWW BBBBBBBBB",
  pan: "......... ......... ..WWWW... .WWYYWW.. .WYYYYWSS .WWYYWW.. ..WWWW... ......... .........",
  wine: "..WWWWW.. ..RRRRR.. ..RRRRR.. ..RRRRR.. ...RRR... ....W.... ....W.... ....W.... ..WWWWW..",
  basket:
    "...G..... .RR.GO... RRRRGOOY. RRRRGOYYY KTKTKTKTK TKTKTKTKT KTKTKTKTK .KTKTKTK. .........",
  sub: "......... .TTTTTTT. TTWTTWTTT GGGGGGGGG RRYRRYRRR WWWWWWWWW TTTTTTTTT .TTTTTTT. .........",
  sax: "......YY. .....Y... .....YY.. .....YY.. YY...YY.. .YY..YY.. .YYYYYY.. ..YYYY... .........",
  clover:
    "...GGG... ...GGG... .GGGGGGG. GGGGDGGGG GGGDDDGGG .GG.D.GG. ....D.... ...D..... .........",
  bubbles:
    "..LLL.... .LW..L... .L...L.LL .L...LL.L ..LLL.LLL .L....... L.L...LL. .L...L..L ......LL.",
  hanger:
    "....S.... ...S.S... .....S... ....S.... ...SSS... ..S...S.. .S.....S. S.......S SSSSSSSSS",
  olive:
    ".....DDD. ....DD... ..GGGG... .GGGGGG.. .GGGGGG.. .GGGRRG.. .GGGRRG.. ..GGGG... .........",
  bottle:
    "....K.... ....D.... ....D.... ...DDD... ...DDD... ...WWW... ...WRW... ...WWW... ...DDD...",
  shoe: "......... ..WW..... ..WWW.... ..RWWWW.. ..RRWRWW. ..RRRRRRR WWWWWWWWW .WWWWWWW. .........",
  globe:
    "..BBBBB.. .BGGBBBB. BGGGGBGBB BBGGBGGGB BBGBBGGGB BBBGBBGBB BBBGGBBBB .BBGBBBB. ..BBBBB..",
  burger:
    "......... ..TTTTT.. .TWTTWTT. .TTTTTTT. .GGGGGGG. .KKKKKKK. .YYYYYYY. .TTTTTTT. .........",
  moon: "...VV.... ..VV..... .VV...TT. .VV..TKTT .VV..TTKT .VVV..TT. ..VVVVVV. ...VVVV.. .........",
  cupcake:
    "....R.... ...PPP... ..PPPPP.. .PPWPPPP. PPPPPWPPP BWBWBWBWB .BWBWBWB. .BWBWBWB. ..WBWBW..",
  bar: ".KKKKKKK. .KTKTKTK. .KKKKKKK. .KTKTKTK. .RRRRRRR. .RYYYYYR. .RRRRRRR. .RRRRRRR. .........",
  salad:
    "...GG.... .GGGGRG.. GGDGGRRG. GDGGGGGOG WWWWWWWWW .WWWWWWW. .WWWWWWW. ..WWWWW.. .........",
  mimosa:
    ".....OO.. ..W.W.O.. ..OOOOO.. ..OYOOO.. ...OOO... ....W.... ....W.... ....W.... ..WWWWW..",
  cup: "..S..S... ...S..S.. ..S..S... ......... WWWWWWW.. WKKKKKWWW WWWWWWW.W WWWWWWWWW .WWWWW...",
  pencil:
    ".......RR ......YRR .....YYY. ....YYY.. ...YYY... ..YYY.... .TYY..... .TT...... N........",
  sushi:
    "......... ..NNNNN.. .NWWWWWN. .NWOOGWN. .NWOOGWN. .NWWWWWN. .NNNNNNN. .NNNNNNN. ..NNNNN..",
  bird: "......... W......W. WW....WW. WWW..WWW. .WWWWWWYY ..WWWWW.. ...WWW... ..W.W.... .........",
  glasses:
    "......... ......... NNNN.NNNN NLLNNNLLN NLWN.NLWN NLLN.NLLN NNNN.NNNN ......... .........",
  tea: ".....R... ....R.... .WWWWWWW. ..TTTTT.. ..TTTTT.. ..TPTTT.. ..TNTNT.. ..NTNTN.. ...NNN...",
  tree: "...GGG... ..GGGGG.. .GGDGGGG. .GGGGDGG. ..GGGGG.. ....K.... ....K.... ..TTTTT.. ...TTT...",
  barn: "....R.... ..RRRRR.. .RRRWRRR. RRRRRRRRR .RWWWWWR. .RWRRRWR. .RWRRRWR. .RWRRRWR. .........",
  gecko:
    "..GG..... .GGGG.G.. .GGGG.G.. ..GGGGG.. G..GG.... GGGGG.... ..GGG.G.. ...GGGG.. ......G..",
  record:
    "..NNNNN.. .NNNNNNN. NNSNNNSNN NNNRRRNNN NNNRWRNNN NNNRRRNNN NNSNNNSNN .NNNNNNN. ..NNNNN..",
  ink: "...PP.... ..PPPP... .PPNNPP.. .PNNNNPP. ..PNNPPP. ...PPPP.. ..RRPP... ..RR..... .R.......",
  carrot:
    "...G.G.G. ....GGG.. ....OG... ...OOO... ..OOOO... ..OOO.... .OOO..... .OO...... O........",
  sofa: "......... .VVVVVVV. .VPPVPPV. VVPPVPPVV VVVVVVVVV VVVVVVVVV VVVVVVVVV .K.....K. .........",
  taco: "......... ...GGG... ..GRGRG.. .YYYYYYR. .YYYYYYY. YYYYTYYYY YYTYYYYYY YYYYYYTYY .........",
  tumbler:
    "......... .WWWWWWW. .W.....W. .WOOOOOW. .WOLLOOW. .WOLLOOW. .WOOOOOW. .WWWWWWW. .........",
  bag: "...K.K... ..K...K.. .TTTTTTT. .TTRRRTT. .TRTTTRT. .TRTTTRT. .TTRRRTT. .TTTTTTT. .TTTTTTT.",
  pepper:
    "......DD. .....DD.. ....RRR.. ....RRR.. ...RRR... ...RRR... ..RRR.... .RRR..... RR.......",
  toast:
    "......... .TTT.TTT. TTTTTTTTT TWWWWWWWT .WWYYWWT. .TWYYWWT. .TWWWWWT. .TTTTTTT. .........",
  sun: "....Y.... .Y.YYY.Y. ..YYYYY.. .YYOOOYY. YYYOOOYYY .YYOOOYY. ..YYYYY.. .Y.YYY.Y. ....Y....",
  pita: "......... ..GGRGG.. .GRGGGRG. TTTTTTTTT TTTTKTTTT .TKTTTTT. ..TTTTT.. ......... .........",
  pot: "...S.S... ....S.S.. ...S.S... KKKKKKKKK .RRRRRRR. KRRYRYRRK .RRRRRRR. ..RRRRR.. .........",
  drum: ".......WW .....TTWW ...TTTT.. ..TTKTT.. .TTTTTT.. .TKTTTT.. .TTTTT... ..TTT.... .........",
  target:
    "..RRRRR.. .RWWWWWR. RWWRRRWWR RWRWWWRWR RWRWRWRWR RWRWWWRWR RWWRRRWWR .RWWWWWR. ..RRRRR..",
  juice:
    ".....R... ....R.... .GGGGGGG. ..GGGGG.. ..GWGGG.. ..GWGGG.. ..GGGGG.. ...GGG... .........",
  mochi:
    "......... ......... ...PPPP.. .PPPWPPP. GPPPPPPPW GGGPPPWWW .GGGGWWW. ......... .........",
  gem: "......... ..LLLLL.. .LLWLLLL. LLLLLLLLL .BLLLLLB. ..BLLLB.. ...BLB... ....B.... .........",
  ray: "....Y.... ....Y.... ..Y.N.Y.. ...NNN... YYNNNNNYY ...NNN... ..Y.N.Y.. ....Y.... ....Y....",
  pill: "......... .RR...... RRRR..... RRRRR.... .RRRWW... ..RWWWW.. ...WWWWW. ....WWWW. .....WW..",
  brat: "......... .......TT ...TTTRRT .TTRRRRYT TTRRYYRRT TRYYRRTT. TRRRTT... .TTT..... .........",
  fish: "......... ....OO..O ..OOOOOOO .ONOOOOO. OOOOOWOOO .OOOOO..O ...O..... ......... .........",
  city: "....Y.... ....W.... ..WWWWW.. .W..W..W. BB.WWW.BB BYBWYWBYB BBBWWWBBB BYBWYWBYB BBBWWWBBB",
  tusks:
    "..WWW.... .WWWWWW.. .WNWWWWW. .WWWWWWW. YWWWWW.W. Y.WW..... YY.W..W.. .YYW.YW.. ...YYY...",
  star: "....Y.... ....Y.... ...YYY... YYYYYYYYY .YYYYYYY. ..YYYYY.. ..YYYYY.. .YYY.YYY. .Y.....Y.",
  fern: "....G.... ..G.G.G.. ..GGGGG.. .G..G..G. .GGGGGGG. G...G...G GGGGGGGGG ....D.... ....D....",
  volley:
    "..WWWWW.. .WWBWWWW. WWBWWYYWW WBWWYWWYW WBWWYWWBW WBWYWWWBW WWYWWWBWW .WYWWBWW. ..WWWWW..",
  slush:
    "..R...... ..R...... .WWWWWW.. RRRRRRRR. .OWOOWO.. .GWGGWG.. .RWRRWR.. ..WWWW... .........",
}
const which: Record<string, string> = {
  "IANS PIZZA": "pizza",
  CIELO: "gem",
  SINGLESTITCH: "hanger",
  ASHIRWAD: "curry",
  TEDDYWEDGERS: "pasty",
  PINEBOX: "pine",
  "HIGH CROWD": "bird",
  "CHEESE MART": "cheese",
  "CASTLE DOYLE": "clover",
  COMEDY: "masks",
  PAULS: "pint",
  BOTANIST: "flower",
  KILWINS: "apple",
  GOODMANS: "ring",
  ZODICA: "pearls",
  ANTHOLOGY: "pencil",
  NOODLES: "noodles",
  TRIANGLE: "triangle",
  PRINCESS: "crown",
  PARTHENON: "temple",
  KITCHEN: "pan",
  BISTRO: "wine",
  "FRESH MARKET": "basket",
  DELI: "sub",
  JAZZMAN: "sax",
  "LITTLE SWEET": "cone",
  MACKESEYS: "clover",
  "SOAP OPERA": "bubbles",
  RAGSTOCK: "hanger",
  "DOUBLE TAP": "pint",
  OLIVE: "olive",
  "BADGER LIQUOR": "bottle",
  AUGUST: "shoe",
  "FAIR TRADE": "globe",
  "APEX GRILL": "burger",
  INSOMNIA: "moon",
  CUPCAKES: "cupcake",
  CHOCOLATE: "bar",
  SALADS: "salad",
  MIMOSA: "mimosa",
  COFFEE: "cup",
  "DESIGN TEAM": "pencil",
  KUROYAMA: "sushi",
  HAWKS: "bird",
  AZARA: "olive",
  SEE: "glasses",
  TEAMOJI: "tea",
  TJIKKO: "tree",
  "RED SHED": "barn",
  "ART GECKO": "gecko",
  BSIDE: "record",
  KNUCKLE: "ink",
  "JIMMY JOHNS": "sub",
  "JUST VEGGIEZ": "carrot",
  LOUNGE: "sofa",
  QDOBA: "taco",
  "WHISKEY JACKS": "tumbler",
  POTBELLY: "pot",
  "STOP AND SHOP": "bag",
  NOODLE: "noodles",
  DANK: "burger",
  SICHUAN: "pepper",
  "WAKE N BAKE": "toast",
  MONDAYS: "tumbler",
  "NAF NAF": "pita",
  "SO GONG DONG": "pot",
  MOOYAH: "burger",
  "RAISING CANES": "drum",
  COLECTIVO: "cup",
  URBAN: "shirt",
  TARGET: "target",
  "PURE GREEN": "juice",
  MOCHI: "mochi",
  "THE GUILD": "gift",
  RAYGUN: "ray",
  WALGREENS: "pill",
  "STATE BRATS": "brat",
  "POKE PLUS": "fish",
  SUNSHINE: "sun",
  "MED CAFE": "pita",
  "CITY BAR": "city",
  "7 ELEVEN": "slush",
  CAFE: "cup",
}
// Rows of one color, from the top: where they start, how long, and the color.
export type Run = [row: number, from: number, long: number, rgb: number]
const read = (pic: string) =>
  pic.split(" ").flatMap((row, j): Run[] => {
    const out: Run[] = []
    for (let i = 0; i < 9; i++) {
      const ch = row[i]
      if (!ch || ch === ".") continue
      let n = 1
      while (row[i + n] === ch) n++
      out.push([j, i, n, inks[ch]])
      i += n - 1
    }
    return out
  })
export const emblem = (shop: string) => read(art[which[shop] ?? "bag"])
export const drawn = (name: string) => read(art[name])
// How a pale or a dark picture stays readable on its board.
export const boardOf = (shop: string) => {
  const runs = emblem(shop),
    bright = runs.reduce(
      (n, [, , l, c]) => n + (c === inks.N ? -2 * l : c === inks.W ? l * 2 : l),
      0,
    )
  return bright < 12 ? 0xf6e6c8 : 0x2a2040
}
