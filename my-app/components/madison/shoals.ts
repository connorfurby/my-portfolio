import type { Bit } from "./engine"
import type { Fish } from "./angling"

// The rest of the fish. A row is: name, body, colors (back, belly, marks), marks,
// extras, pounds, how common, where and when, what it eats, where it's from and
// something to say. Everything from l, r, g and c really does swim in Wisconsin;
// x does not swim anywhere, officially.
const { max, min, sin, cos } = Math
// Where: s by the shore, m middling, d deep, a anywhere. When: n after dark, w in
// the snow. Eats: w worm, m minnow, s spinner, p plug, d dough, f fly, c curds.
const rows = `
Green sunfish|sun|4a7 dc5 2aa|b||.2-1|5|s|wf|l|A big mouth on a small fish, in every sense.
Orangespotted sunfish|sun|7ac fdb f83|s||.1-.4|3|s|wf|r|Freckles, but orange, and all over.
Longear sunfish|sun|3aa f84 07b|se||.2-.6|1.2|s|wf|r|The ears are for show. It still didn’t listen.
Warmouth|sun|753 ca6 422|bd||.3-1.4|2|s|wm|r|Red eyes and lines on its face like it’s been thinking.
Redear sunfish|sun|796 ee9 e42|e||.4-2|1.4|m|wd|r|Eats snails whole. Goes by shellcracker with friends.
White crappie|crap|9aa fff 566|b||.4-2.4|4|m|m|l|The one next to the black crappie in every photo.
Yellow bass|temp|cb4 ffc 332|l||.4-2|4|m|sm|l|The stripes break just above the belly. Printing error.
White perch|temp|89a eef|n||.4-1.8|1.6|m|m|g|Neither white nor a perch. It knows.
Sauger|wall|864 eec 432|d||.8-4|2|m|m|r|A walleye that dressed for the woods.
Saugeye|wall|874 eec 432|ds||1-7|.9|m|m|r|One of each parent. It got the eyes.
Logperch|dart|ba6 ffd 542|z||.05-.2|3|s|wf|r|Flips stones over with its nose to see who’s home.
Johnny darter|dart|ca8 fed 643|k||.02-.05|4|s|f|l|Has little w’s down both sides. This is the right town for it.
Iowa darter|dart|686 fc8 c43|b||.02-.05|2|s|f|l|From Wisconsin. The name is a sore subject.
Fantail darter|dart|875 ec9 431|z||.02-.05|2|s|f|c|Has gold knobs on its fin that pass for eggs. It’s a whole thing.
Rainbow darter|dart|3a8 f63 24c|b||.02-.05|1|s|f|c|Two inches long and dressed for a parade.
Banded darter|dart|5a5 dfa 363|b||.02-.04|1.6|s|f|r|Bright green bands, hides in bright green weeds. Nearly got away with it.
Blackside darter|dart|a95 fed 221|l||.02-.06|2|s|f|r|A row of blots that nearly make a stripe.
Least darter|dart|986 edb 543|s||.01-.02|1|s|f|c|About the smallest fish in the state. You had to check the hook twice.
Gilt darter|dart|496 fa3 243|d||.02-.05|.5|m|f|r|Gold belly, green saddles, threatened, magnificent.
Slenderhead darter|dart|b96 fed 653|s|l|.02-.06|1|m|f|r|All nose.
River darter|dart|a97 fed 443|b||.02-.06|1|m|f|r|Prefers a big river. Has opinions about this lake.
Western sand darter|dart|eda fff 997|l||.01-.04|.6|m|f|r|Buries itself in the sand with only the eyes out. Relatable.
Crystal darter|dart|dcb fff 764|d|l|.03-.1|.3|d|f|r|You can nearly see through it. Very few people have.
Mud darter|dart|764 da8 432|b||.02-.04|1|s|f|r|Named by somebody having a bad day.
Ruffe|perc|a96 eed 543|s||.1-.4|1|m|wm|g|Came to Superior in a ship’s ballast tank and never paid.
Grass pickerel|pike|695 eec 342|b||.2-.8|2|s|ms|l|A pike that stopped at one foot long and called it done.
Tiger muskie|pike|7a6 ffd 243|b||8-30|.2|d|p|l|Half pike, half muskie, entirely stripes.
Silver pike|pike|abc fff|n||3-16|.25|m|sp|l|An ordinary pike with none of the spots. Rare enough to argue about.
Brook trout|trou|475 f73 fd6|s||.3-4|2|m|fw|c|The state fish. Stand up straight.
Brown trout|trou|a74 fd8 822|s||.6-12|2.2|m|fs|c|Red spots with little blue halos. Overdressed.
Rainbow trout|trou|687 fef e58|l||.8-12|2|m|fs|g|Pink stripe, silver everything, on your line for four seconds at a time.
Steelhead|trou|79b fff e79|l|j|4-18|.5|d|sp|g|A rainbow trout that went away to sea and came back with money.
Lake trout|trou|675 eed cc9|s||4-32|.5|d|mp|g|From two hundred feet down, and annoyed at the brightness.
Siscowet|trou|786 dda aa7|s|f|6-28|.2|d|m|g|The fattest trout in Lake Superior. Goes to six hundred feet to be alone.
Splake|trou|586 fb8 ec9|s||1-9|.7|m|ms|g|Speckled trout plus lake trout. Somebody really named it that.
Tiger trout|trou|985 ec8 543|k||.8-6|.3|m|fs|c|Brook plus brown makes a maze.
Coho salmon|trou|58a fff 234|s||3-12|.7|d|sp|g|Put into Lake Michigan to eat the alewives. Took the job seriously.
Chinook salmon|trou|467 dee 223|s|j|8-34|.35|d|p|g|The king. Your arms will hurt tomorrow.
Pink salmon|trou|8a9 fce 465|s|u|1-5|.4|d|s|g|The boys grow a hump. Nobody mentions it.
Lake whitefish|ciso|9b9 fff|n||1-7|1.6|d|fw|g|Tomorrow it would’ve been a fish boil in Door County.
Round whitefish|ciso|ba7 fff|n||.5-2|.7|d|fw|g|Rounder.
Bloater|ciso|abd fff|n||.2-.8|.8|d|f|g|Comes up from the deep a bit puffy, same as anybody.
Kiyi|ciso|bbd fef 446|t||.2-.6|.4|d|f|g|Huge eyes, thin skin, lives in the dark. Computer science major.
Pygmy whitefish|ciso|a96 ffe|d||.05-.2|.4|d|f|g|A whitefish, at one-tenth scale.
Rainbow smelt|slim|9ac fff c8f|l||.05-.2|3|m|mf|g|Smells exactly like a cucumber. Go on.
Alewife|herr|8ab fff 345|e||.1-.4|2.2|m|f|g|Came in by canal and brought a few billion friends.
Gizzard shad|herr|89b fff 446|e||.3-3|3|m|d|l|Has an actual gizzard, like a chicken.
Skipjack herring|herr|58b fff|n||.5-3|.5|m|s|r|Skips along the top of the water. Jack is unaccounted for.
Mooneye|herr|9bc fff|n|o|.4-2|1|m|f|r|Eyes like two moons. Good name, no notes.
Goldeye|herr|8ab ffe da2|n|o|.4-2|.8|m|f|r|Same fish, richer eyes.
Flathead catfish|cat|864 dc9 542|d||8-60|.3|d|mw|r|A front porch with fins.
Black bullhead|cat|344 cc8|n||.3-3|4|s|wd|l|Lives in water nobody else would touch and is thrilled.
Brown bullhead|cat|753 dc9 431|d||.4-3|4|s|wd|l|Dad guards the babies in a big ball. Good dad.
Stonecat|cat|a96 eda|n||.1-.6|1.4|s|w|r|Mind the spines. It’ll sting, and it’ll be smug.
Tadpole madtom|cat|754 cb8 432|l||.02-.1|2|s|w|l|Two inches of catfish with venom. Mad is right.
Slender madtom|cat|875 dc9|n|l|.02-.1|.3|s|w|c|Endangered here, so it goes back like it’s made of glass.
White sucker|suck|997 fff|n||.6-5|5|m|wd|l|The whole lake runs on these and never says thanks.
Longnose sucker|suck|665 fff c44|l||.8-5|1|d|w|g|It’s all in the nose.
Spotted sucker|suck|996 ffe 443|z||.6-4|1.2|m|w|r|Spots in rows, like it was done with a ruler.
Northern hog sucker|suck|964 eed 432|d||.4-3|1.6|m|w|c|Has a head like a brick and moves rocks with it.
Lake chubsucker|suck|786 ffd 453|l|h|.2-1|1|s|w|l|Its full name is Chubsucker. It’s had a hard life.
Quillback|quil|bba fff|n|q|1-8|1.4|m|d|r|That one long quill on the back is for writing complaints.
River carpsucker|quil|ba8 ffe|n||1-8|1.2|m|d|r|Two insults in one name, and still sweet about it.
Highfin carpsucker|quil|ccb fff|n|Q|.6-3|.7|m|d|r|The fin goes up past its own back. Show-off.
Smallmouth buffalo|quil|788 dde|n|h|4-32|.6|d|d|r|A hump like the real thing, and nearly the size.
Black buffalo|quil|455 bbb|n|h|4-34|.4|d|d|r|Like the other buffalo, at night.
Blue sucker|suck|458 bcd|n|l|2-10|.3|d|w|r|Looks like a submarine. Behaves like one.
Golden redhorse|suck|cb5 ffd e73|t||.8-5|1.4|m|w|r|The horse part has never been explained.
Shorthead redhorse|suck|b95 ffe e42|t||.8-5|1.8|m|w|r|Bright red tail. You’ll see it leaving.
Silver redhorse|suck|abb fff d86|t||1-9|1.2|m|w|r|The big quiet one.
River redhorse|suck|b85 ffd e42|t|f|2-12|.4|d|w|r|Has molars in its throat for crunching clams.
Greater redhorse|suck|c94 ffe e31|t|f|2-13|.4|m|w|r|Greater than what? It won’t say.
Black redhorse|suck|776 eee a64|n||.8-3|.3|m|w|r|Barely anybody’s seen one here. You’re barely anybody.
Central stoneroller|minn|875 ffd f84|d||.03-.2|2|s|d|c|Rolls stones. No moss reported.
Largescale stoneroller|minn|986 ffe e93|s||.03-.2|1|s|d|c|The same, in a bigger font.
Goldfish|carp|f83 fc8|n|v|.1-3|2|s|d|l|Somebody “set it free.” It’s doing great. It shouldn’t be here.
Koi|carp|fff fff f52|c||2-18|.4|s|d|l|Escaped from somewhere with a waterfall and a gift shop.
Mirror carp|carp|a85 fd9 fea|s||4-26|.6|m|d|l|Only a few scales, each the size of a window.
Grass carp|carp|997 ffe|z|l|5-40|.3|m|d|r|A lawn mower with a face.
Redside dace|minn|475 fff e33|l||.02-.05|.7|s|f|c|Jumps clean out of the water to eat bugs.
Spotfin shiner|minn|9bc fff 345|t||.02-.06|3|s|f|l|One dark spot on the fin. That’s the whole idea and it works.
Common shiner|minn|79a fee|n||.03-.2|4|s|fm|l|Common, and shiny. Everybody can go home.
Golden shiner|herr|cb5 ffd|n||.05-.5|4|s|dw|l|Usually on the other end of a hook from this.
Emerald shiner|slim|5b9 fff|l||.01-.05|4|m|f|l|Green light going by, times five thousand.
Spottail shiner|minn|abb fff 223|t||.02-.06|4|s|f|l|It’s got a spot. On the tail.
Blacknose shiner|minn|aa8 fff 222|l||.01-.04|1.4|s|f|l|One mustache, extended all the way back.
Blackchin shiner|minn|a97 fff 222|l||.01-.04|1.2|s|f|l|The mustache’s cousin, the beard.
Pugnose shiner|minn|b96 fff 222|l|w|.01-.03|.4|s|f|l|Tiny, picky, threatened, and pouting about it.
Pugnose minnow|minn|ccb fff 555|l|w|.01-.04|.4|s|f|r|A different fish. They have the same complaint.
Rosyface shiner|minn|8ac fff f67|e||.02-.06|1.6|s|f|c|Blushes from the nose back. Every spring.
Red shiner|minn|58b fbb e43|t||.02-.06|1|s|f|r|Blue body, red fins, no volume control.
Striped shiner|minn|698 ffe 354|z||.04-.3|.3|s|f|c|The stripes meet in v’s along its back.
Weed shiner|minn|ba6 ffe 222|l||.01-.04|.8|s|f|r|It likes weeds. It’s a plant thing.
Mimic shiner|minn|cca fff|n||.01-.04|3|m|f|l|Looks like all the others. On purpose, apparently.
River shiner|minn|bba fff|l||.02-.06|1.4|m|f|r|A bit lost.
Bigmouth shiner|minn|bb9 fff|n||.02-.05|2|s|f|r|Told the whole school about your cast.
Sand shiner|minn|cb9 fff 776|s||.02-.05|2|s|f|r|The color of sand. You stepped over six of them.
Ozark minnow|minn|a74 fb5 332|l||.02-.05|.5|s|f|c|Got left behind up here after the ice and made the best of it.
Suckermouth minnow|minn|a96 fff 332|t||.02-.08|.6|s|w|c|Its lips are on the bottom. So is it.
Northern redbelly dace|minn|764 f43 221|l||.01-.04|1.4|s|f|c|Two stripes and a red belly. Small, sharp, overdressed.
Southern redbelly dace|minn|875 f52 221|l||.01-.04|1|s|f|c|Same suit, warmer accent.
Finescale dace|minn|654 fc3 222|l|f|.02-.06|.9|s|f|c|Scales so small it looks painted.
Pearl dace|minn|778 eef d44|l||.02-.1|.9|s|f|c|Little flecks of pearl. Not for sale.
Bluntnose minnow|minn|997 ffe 222|t|w|.01-.05|4|s|df|l|Ran into something once.
Fathead minnow|minn|776 ddb 443|l|f|.01-.05|5|s|df|l|It’s only the boys, and only in spring.
Bullhead minnow|minn|a97 ffe 333|t||.01-.05|1|s|d|r|Not a bullhead. Barely a minnow.
Longnose dace|minn|764 edb 432|s|l|.02-.08|1.4|s|f|c|Lives in the fastest water it can find, face first.
Blacknose dace|minn|875 ffe 221|l||.01-.05|3|s|f|c|In every creek in the county, being brave.
Hornyhead chub|minn|897 fda e53|e||.05-.4|2|s|wf|c|Grows bumps on its head and piles up stones all spring.
Creek chub|minn|788 fee 222|t||.05-.6|3.4|s|wf|c|The first fish somebody’s kid catches, forever.
Lake chub|minn|567 eee|l||.05-.4|.8|d|w|g|Superior’s creek chub.
Brassy minnow|minn|ba4 ffd|l||.01-.05|1.4|s|d|c|Exactly the color of a doorknob.
Silvery minnow|minn|bcd fff|n||.02-.08|.7|m|d|r|From the Mississippi, and brighter than you’d think.
Silver chub|minn|abc fff ec9|n||.05-.4|.6|d|w|r|It’s got a tiny barbel. Look closer. Closer.
Gravel chub|minn|a98 fff 443|x||.02-.06|.3|m|w|r|Endangered here. Little black x’s, like kisses.
Speckled chub|minn|cb9 fff 333|s|l|.01-.04|.4|m|w|r|Clear, with pepper.
Shovelnose sturgeon|stur|a85 ffe 754|r||1-8|.5|d|w|r|A sturgeon that comes with its own trowel.
Paddlefish|padd|678 dde|n||12-70|.1|d|d|r|A third of it is spoon. It’s been doing this since the dinosaurs.
Shortnose gar|gar|995 eec 553|t||1-6|1.4|m|ms|r|The shorter-nosed one. Still mostly nose.
American eel|eel|674 dd9|n||.5-5|.4|d|w|r|Born in the Atlantic. Swam here. Didn’t mention it.
Sea lamprey|eel|765 dcb 443|x|m|.2-.8|.4|d|mn|g|A bathtub drain with a tail. Nobody asked it to come.
Chestnut lamprey|eel|a63 eca|n|m|.05-.2|.6|m|m|r|Native, and only a bit of a vampire.
Silver lamprey|eel|99a dde|n|m|.05-.2|.6|m|m|l|Was here before the lake got its name.
Brook lamprey|eel|864 dc9|l|m|.01-.05|.6|s|w|c|Never bites anybody. Judged for its family.
Banded killifish|minn|785 ffd cd9|z|w|.01-.04|2|s|f|l|Pinstripes, turned the wrong way.
Blackstripe topminnow|minn|987 ffe 224|l|w|.01-.04|2|s|f|l|One stripe, a silver dot on top, always at the surface.
Starhead topminnow|minn|785 fec a32|z|w|.01-.03|.3|s|f|r|A gold star right on the head. Well done, everyone.
Mudminnow|minn|653 dc8 432|z|v|.01-.08|3|s|w|l|Breathes air, lives in mud, wants nothing.
Brook stickleback|stik|575 dd8 353|s|5|.01-.03|3|s|f|c|Five spines and a nest it built itself.
Ninespine stickleback|stik|787 eed 443|b|9|.01-.03|.8|d|f|g|Nine spines. It won the argument.
Threespine stickleback|stik|8ab fed e43|b|3|.01-.03|.5|m|f|g|Three will do.
Trout-perch|slim|cb8 fff 665|s||.02-.1|1.2|m|fn|g|Neither. Comes in after dark to think about it.
Pirate perch|perc|546 cbb|e||.02-.1|.3|s|wn|r|Genuinely called that. No ship, sadly.
Brook silverside|slim|ade fff ccf|l||.01-.03|4|s|f|l|A splinter of glass that jumps at moonlight.
Mottled sculpin|scul|764 cb8 431|d||.02-.1|3|s|wm|c|All head, big fins, sits on the bottom looking let down.
Slimy sculpin|scul|675 bb9 343|s||.02-.08|1.2|m|w|c|It is, a bit.
Deepwater sculpin|scul|887 ccb 554|d||.02-.1|.3|d|w|g|Came up from a thousand feet with some questions.
Spoonhead sculpin|scul|986 dcb 543|s|l|.02-.06|.3|d|w|g|Flat as cutlery.
Round goby|scul|887 ddc 222|e||.05-.2|2|m|wm|g|Arrived uninvited in 1990 and has eaten everybody’s eggs since.
Tubenose goby|scul|a97 ddc 543|z||.02-.06|.6|s|w|g|Two tiny tubes on its nose. That’s all it’s got.
Friday fish fry|pan|c83 fc6 a62|x|lemon|.5-1.5|.4|a|c|x|Already battered. Comes with rye bread and a wait of ninety minutes.
Cheddarfin|sun|fa2 fc5 e81|s||.5-3|.4|a|c|x|Aged nine months in the lake. Sharp.
Curdfish|pan|fec fff fda|x||.2-1|.6|a|c|x|It squeaked. That’s how you know it’s fresh.
Brat trout|trou|b63 d95 fd3|k|bun|1-4|.35|a|c|x|Tastes of a tailgate. Somebody put it in a bun already.
Old-fashioned angelfish|crap|c72 fa4 e23|b|cherry|.8-3|.3|a|cn|x|Brandy, not whiskey. It’ll check your license.
Bucky bass|bass|eee fff d12|z|cap|3-12|.25|a|cp|x|Wears the sweater. Did push-ups in the net.
Terrace sunburst|crap|fc3 f93 4a4|z|rays|1-4|.3|s|c|x|Yellow, orange and green. You can’t save it for a friend.
Holstein pike|pike|fff fcc 222|c||6-22|.2|a|c|x|Half cow. You could hear it mooing on the way in.
Neon marquee tetra|sun|e23 fd4 5ff|zg|lamp|.3-1|.3|a|cn|x|Lights up one letter at a time.
Crosswalk zebrafish|slim|222 eee fff|z||.2-1|.35|s|c|x|It waited for you to stop.
Traffic conefish|dart|f62 fa6 fff|z|cone|1-4|.4|s|c|x|There’s one in every lake near a campus.
Mopedfish|pan|d23 eee 333|n|wheel|2-7|.25|s|c|x|Parked itself across the whole pier.
Babcock floater|sun|fce fff a64|s|cone|.6-2|.3|a|c|x|Two scoops with fins. Eat fast. Or don’t.
Ghost walleye|wall|cde fff|ng||4-14|.2|d|cn|x|You can see the lake through it.
Moonfish|crap|dde ffe aab|sg||2-9|.25|d|cn|x|Only up when the moon is. It’s got craters.
Aurora char|trou|2b8 a5f 5fc|lg||2-10|.2|d|cn|x|Goes green, then purple, then away.
Lanternfish|cat|335 779 fe7|sg|lamp|1-5|.4|d|cn|x|Brought its own light. Very considerate.
Block of ice with a fish in it|bass|7bd aef|n|cube|4-9|.5|a|cw|x|It’ll thaw in April. It’ll be furious.
Snowfish|sun|fff eef 9cf|s|scarf|1-4|.6|a|cw|x|Two lumps of coal and a carrot. Somebody’s kid made this.
Icicle gar|gar|9df dff|zg||2-8|.4|m|cw|x|Snaps off if you’re rough.
Scarf eel|eel|c23 e55 fff|z||1-4|.5|a|cw|x|Somebody’s grandmother knitted this. It’s nine feet long.
Eight-bit bass|bass|3c4 8f8 162|x||1-8|.3|a|c|x|It’s all corners. Wait.
Segfish|pike|a3e fae 222|h||2-9|.2|a|cn|x|The back half isn’t there. You reached past the end of it.
Null pointer|gar|444 777|n||0.1-0.2|.25|a|cn|x|It pointed at nothing, and you caught it anyway.
Off-by-one perch|perc|eb3 ffc 353|b|eye|.5-2|.3|a|c|x|It’s got one stripe too many. Or one too few.
Recursive carp|carp|b84 fd9 fd6|s|again|5-20|.2|d|c|x|There’s a smaller one inside. You know the rest.
Merge conflict|crap|2b6 e44 fff|h|two|2-6|.2|a|c|x|Two heads. Neither will give way.
Rubber duckfish|sun|fd3 fe7 f82|n|bill|.3-1|.4|s|c|x|Explain your problem to it. It’s heard worse.
Capitol dome fish|sun|eed fff cb8|z|dome|4-14|.2|a|c|x|A little gold statue on top, facing southeast-ish.
Carillon bellfish|pan|b83 fc6|n|bell|3-9|.25|a|c|x|Rings when you shake it. Please don’t.
Telescope fish|carp|557 aac fe9|n|scope|2-6|.25|d|cn|x|It saw you coming for about eleven light-minutes.
Eighty bus fish|buff|fff eef d23|l|wheel|15-45|.12|d|c|x|There were none for ages, then three at once.
Tenured bigmouth|quil|654 ba9|n|specs|12-40|.2|d|cd|x|Been here since 1974. Won’t be taking questions.
All-nighter|scul|543 a87 fff|n|mug|.5-2|.4|a|cn|x|Hasn’t blinked since Tuesday.
Finals carp|carp|997 ddc e43|x|mug|5-18|.3|a|cn|x|Holding a blue book. Shaking a little.
Freshman fifteen|sun|9c5 dfa|n|cap|15-15.1|.3|a|c|x|Weighs exactly that. It’s the dining hall.
Marching bandfish|temp|c12 fff fd3|z|plume|1-4|.3|a|c|x|Plays the fifth quarter whether or not you’re listening.
Lawn flamingofish|crap|f7a fbd 222|n|stilt|1-3|.4|s|c|x|One of 1,008. It’s not sorry about the hill.
Duct tape fish|bass|99a bbc 778|z||1-6|.35|a|c|x|Somebody fixed this. It’s holding.
Submarine fish|padd|fd3 fe8 333|s|scope|14-50|.15|d|c|x|Everybody in it waved.
Umbrella skate|crap|38c 6be fff|z|brolly|1-5|.3|a|c|x|Turned inside out at the corner by Van Hise, same as yours.
Candy cornfish|dart|fff fd3 f82|z||.2-1|.4|a|cn|x|Nobody admits to liking it. Somebody keeps catching it.
Gingerbread sucker|suck|a63 c84 fff|k|bow|1-5|.4|a|cw|x|Snap goes the tail. It was like that when you got here.
Two-headed perch|perc|db3 ffc 353|b|two|.6-2|.25|a|c|x|One head wanted the worm. The other tried to talk it down.
Upside-down cat|cat|ba8 446|n||2-12|.3|m|c|x|You’re holding it right. It isn’t.
Dinofish|stur|574 bc8 253|d|9|20-80|.08|d|c|x|You’ve set science back, or forward, by a hundred million years.
Bogfish junior|eel|486 9c7 264|d|horn|10-60|.1|d|cn|x|Family resemblance to something bigger. Put it back quickly.
Tie-dye tetra|sun|f5a 5df fd4|x|shade|.3-1|.35|a|c|x|Been on State Street since 1969, man.
Disco sucker|suck|b5f 5ff ff6|xg|shade|1-6|.2|a|cn|x|Turns slowly under a light. Everybody stops to look.
Pretzelfish|eel|a62 d94 fff|s|knot|1-3|.4|a|c|x|Salted. In a knot. Won’t say who did it.
Homecoming queen|trou|fcd fff e5a|s|crown|2-8|.2|a|c|x|Waved the whole way in.
Construction crappie|crap|fa2 fc5 222|z|hat|1-4|.5|s|c|x|Will be finished by spring. Ask which spring.
Parking ticket|pan|fff eee 444|z||.1-.2|.5|s|c|x|It bit you. Forty-five minutes over.
Robo-gar|gar|79a bcd f33|sg|scope|5-20|.15|m|c|x|Built for a class. Got an A. Got away.
Last fish of summer|sun|f86 fc8 e46|g||.5-2|.15|a|cn|x|You don’t catch it so much as let it go.`
// ------------------------------------------------------------------- bodies
type Body = {
  // How tall, how wide, and how tall it is at each eighth from nose to tail.
  h: number
  w: number
  at: number[]
  tail: "fork" | "fan" | "sail" | "long" | "none"
  // Fins on the back: from, to, how high.
  back: [number, number, number][]
  under?: number
  long?: number
}
const B: Record<string, Body> = {
  sun: {
    h: 0.62,
    w: 0.17,
    at: [0.4, 0.78, 0.97, 1, 0.95, 0.8, 0.52, 0.3],
    tail: "fan",
    back: [[0.28, -0.32, 0.17]],
    under: 0.2,
  },
  crap: {
    h: 0.6,
    w: 0.14,
    at: [0.32, 0.6, 0.86, 1, 1, 0.86, 0.52, 0.28],
    tail: "fork",
    back: [[0.06, -0.4, 0.24]],
    under: 0.26,
  },
  pan: {
    h: 0.5,
    w: 0.24,
    at: [0.6, 0.9, 1, 1, 1, 0.92, 0.66, 0.36],
    tail: "fan",
    back: [[0.2, -0.24, 0.1]],
  },
  perc: {
    h: 0.4,
    w: 0.16,
    at: [0.42, 0.72, 0.98, 1, 0.9, 0.72, 0.5, 0.34],
    tail: "fork",
    back: [
      [0.3, -0.04, 0.2],
      [-0.12, -0.38, 0.14],
    ],
  },
  bass: {
    h: 0.46,
    w: 0.2,
    at: [0.6, 0.84, 1, 1, 0.92, 0.78, 0.52, 0.36],
    tail: "fork",
    back: [
      [0.26, 0, 0.12],
      [-0.04, -0.34, 0.2],
    ],
    under: 0.12,
  },
  temp: {
    h: 0.48,
    w: 0.16,
    at: [0.36, 0.68, 0.95, 1, 0.92, 0.72, 0.46, 0.28],
    tail: "fork",
    back: [
      [0.24, -0.06, 0.18],
      [-0.12, -0.36, 0.16],
    ],
    under: 0.12,
  },
  wall: {
    h: 0.34,
    w: 0.18,
    at: [0.55, 0.8, 0.96, 1, 0.92, 0.78, 0.54, 0.38],
    tail: "fork",
    back: [
      [0.28, -0.06, 0.2],
      [-0.14, -0.42, 0.15],
    ],
    long: 1.15,
  },
  dart: {
    h: 0.26,
    w: 0.15,
    at: [0.55, 0.86, 1, 0.94, 0.84, 0.7, 0.54, 0.44],
    tail: "fan",
    back: [
      [0.3, -0.02, 0.18],
      [-0.08, -0.4, 0.22],
    ],
    under: 0.1,
  },
  pike: {
    h: 0.28,
    w: 0.17,
    at: [0.42, 0.66, 0.9, 1, 1, 0.96, 0.82, 0.44],
    tail: "fork",
    back: [[-0.26, -0.46, 0.18]],
    under: 0.16,
    long: 1.4,
  },
  trou: {
    h: 0.36,
    w: 0.18,
    at: [0.5, 0.78, 0.96, 1, 0.94, 0.78, 0.54, 0.36],
    tail: "sail",
    back: [
      [0.1, -0.12, 0.17],
      [-0.4, -0.48, 0.08],
    ],
    under: 0.1,
    long: 1.12,
  },
  ciso: {
    h: 0.34,
    w: 0.15,
    at: [0.34, 0.66, 0.92, 1, 0.94, 0.76, 0.48, 0.28],
    tail: "fork",
    back: [
      [0.08, -0.1, 0.18],
      [-0.4, -0.47, 0.07],
    ],
    long: 1.1,
  },
  slim: {
    h: 0.2,
    w: 0.11,
    at: [0.5, 0.8, 1, 1, 0.92, 0.78, 0.58, 0.42],
    tail: "fork",
    back: [[-0.02, -0.18, 0.12]],
    under: 0.08,
  },
  herr: {
    h: 0.44,
    w: 0.12,
    at: [0.36, 0.7, 0.96, 1, 0.92, 0.7, 0.42, 0.24],
    tail: "fork",
    back: [[0.04, -0.14, 0.14]],
    under: 0.1,
  },
  cat: {
    h: 0.34,
    w: 0.3,
    at: [0.72, 0.96, 1, 0.94, 0.84, 0.72, 0.56, 0.4],
    tail: "fork",
    back: [
      [0.2, 0.06, 0.24],
      [-0.36, -0.46, 0.1],
    ],
    under: 0.14,
    long: 1.1,
  },
  suck: {
    h: 0.32,
    w: 0.19,
    at: [0.56, 0.82, 0.98, 1, 0.92, 0.78, 0.58, 0.4],
    tail: "fork",
    back: [[0.1, -0.12, 0.18]],
    under: 0.08,
    long: 1.1,
  },
  quil: {
    h: 0.54,
    w: 0.19,
    at: [0.42, 0.72, 0.96, 1, 0.92, 0.76, 0.5, 0.32],
    tail: "fork",
    back: [[0.2, -0.38, 0.12]],
  },
  carp: {
    h: 0.48,
    w: 0.22,
    at: [0.46, 0.76, 0.96, 1, 0.94, 0.78, 0.54, 0.36],
    tail: "fork",
    back: [[0.18, -0.36, 0.16]],
    under: 0.08,
  },
  buff: {
    h: 0.5,
    w: 0.3,
    at: [0.96, 1, 1, 1, 1, 1, 0.98, 0.9],
    tail: "fan",
    back: [],
    long: 1.4,
  },
  minn: {
    h: 0.25,
    w: 0.13,
    at: [0.52, 0.84, 1, 0.98, 0.88, 0.72, 0.52, 0.36],
    tail: "fork",
    back: [[0.02, -0.14, 0.14]],
    under: 0.08,
  },
  stik: {
    h: 0.26,
    w: 0.11,
    at: [0.46, 0.8, 1, 0.96, 0.8, 0.54, 0.3, 0.16],
    tail: "fan",
    back: [[-0.14, -0.36, 0.12]],
    under: 0.1,
  },
  scul: {
    h: 0.3,
    w: 0.34,
    at: [0.7, 1, 0.96, 0.8, 0.62, 0.48, 0.36, 0.28],
    tail: "fan",
    back: [
      [0.2, 0, 0.12],
      [-0.06, -0.42, 0.18],
    ],
    under: 0.1,
  },
  stur: {
    h: 0.28,
    w: 0.22,
    at: [0.28, 0.58, 0.9, 1, 0.94, 0.8, 0.58, 0.34],
    tail: "sail",
    back: [[-0.3, -0.44, 0.14]],
    under: 0.1,
    long: 1.5,
  },
  padd: {
    h: 0.36,
    w: 0.24,
    at: [0.7, 0.98, 1, 0.96, 0.86, 0.7, 0.5, 0.34],
    tail: "sail",
    back: [[-0.18, -0.36, 0.18]],
    under: 0.14,
    long: 1.3,
  },
  gar: {
    h: 0.24,
    w: 0.18,
    at: [0.3, 0.72, 0.98, 1, 1, 0.98, 0.86, 0.56],
    tail: "fan",
    back: [[-0.3, -0.46, 0.17]],
    under: 0.15,
    long: 1.45,
  },
  eel: {
    h: 0.17,
    w: 0.15,
    at: [0.8, 1, 1, 0.98, 0.92, 0.84, 0.7, 0.5],
    tail: "long",
    back: [[0, -0.5, 0.08]],
    long: 1.7,
  },
}
const wide = (h: string) =>
  parseInt(
    h
      .split("")
      .map((c) => c + c)
      .join(""),
    16,
  )
const N = 8,
  HEAD = 0.72,
  ROOT = -0.5,
  STEP = (HEAD - ROOT) / N
export const shapes = Object.keys(B)
export const finned = (
  shape: string,
  ink: number,
  belly: number,
  mark: number,
  how: string,
  extra: string[],
): Bit[] => {
  const b = B[shape],
    long = (b.long ?? 1) * (extra.includes("l") ? 1.15 : 1),
    out: Bit[] = [],
    has = (s: string) => how.includes(s),
    glow = has("g") ? 0.9 : 0,
    fat = extra.includes("f") ? 1.3 : 1
  // Bits are placed along a fish of length one and stretched at the end.
  const put = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    g = 0,
    yaw = 0,
  ) => out.push([x, y, z * long, w, h, d * long, c, g || glow * 0.35, yaw])
  const tall = (i: number) =>
    b.h * b.at[max(0, min(N - 1, i))] * (i > 0 && i < 5 ? fat : 1)
  const half = has("h") ? 5 : N
  for (let i = 0; i < half; i++) {
    const z = HEAD - STEP * (i + 0.5),
      h = tall(i),
      w = b.w * (0.55 + 0.45 * b.at[i]) * fat,
      sway = shape === "eel" ? sin(i * 1.5) * 0.07 : 0,
      hump =
        (extra.includes("h") || extra.includes("u")) && (i === 2 || i === 3)
          ? b.h * 0.2
          : 0,
      c =
        (has("b") && i % 2 === 1 && i < 7) ||
        (has("z") && i % 2 === 0 && i > 0 && shape !== "stur")
          ? mark
          : ink
    put(sway, -h * 0.5 + h * 0.34, z, w, h * 0.66 + hump, STEP * 1.04, c)
    put(sway, -h * 0.5, z, w * 0.9, h * 0.36, STEP * 1.04, belly)
    if (has("l") && i > 0)
      put(sway, h * 0.02, z, w * 1.07, max(0.03, b.h * 0.12), STEP * 1.04, mark)
    if (has("s") && i > 0 && i < 7)
      put(
        sway,
        h * (i % 2 ? 0.2 : 0.02),
        z + STEP * 0.18,
        w * 1.08,
        b.h * 0.13,
        STEP * 0.42,
        mark,
      )
    if (has("d") && i > 0 && i % 2 === 0)
      put(sway, h * 0.16, z, w * 1.07, h * 0.35, STEP * 0.8, mark)
    if (has("k") && i > 0)
      put(
        sway,
        h * (i % 2 ? 0.18 : -0.02),
        z,
        w * 1.07,
        b.h * 0.1,
        STEP * 0.9,
        mark,
      )
    if (has("x") && i > 0)
      for (let q = 0; q < 2; q++)
        put(
          sway,
          -h * 0.12 + h * 0.34 * q,
          z + (q ? -1 : 1) * STEP * 0.25,
          w * 1.08,
          h * 0.17,
          STEP * 0.5,
          mark,
        )
    if (has("c") && (i === 1 || i === 3 || i === 4 || i === 6))
      put(
        sway,
        i === 3 ? -h * 0.3 : h * 0.06,
        z,
        w * 1.08,
        h * 0.46,
        STEP * 1.05,
        mark,
      )
    if (has("r")) put(sway, h * 0.5 - 0.01, z, w * 0.4, 0.05, STEP * 0.5, mark)
  }
  const fin = mark !== ink && (has("t") || has("e")) ? ink : belly
  if (has("e"))
    put(0, tall(2) * 0.02, HEAD - STEP * 2.2, b.w * 1.1, 0.11, 0.1, mark)
  if (half === N) {
    if (has("t")) put(0, -0.05, ROOT + 0.04, b.w * 0.66, 0.12, 0.1, mark)
    // The tail.
    const t = b.h * 0.9 + 0.08
    if (b.tail === "fork") {
      put(0, -t * 0.16, ROOT - 0.05, 0.05, t * 0.32, 0.12, ink)
      put(0, t * 0.08, ROOT - 0.17, 0.045, t * 0.42, 0.16, fin)
      put(0, -t * 0.5, ROOT - 0.17, 0.045, t * 0.42, 0.16, fin)
    } else if (b.tail === "fan") {
      put(0, -t * 0.28, ROOT - 0.07, 0.05, t * 0.56, 0.14, ink)
      put(0, -t * 0.36, ROOT - 0.2, 0.045, t * 0.72, 0.13, fin)
    } else if (b.tail === "sail") {
      put(0, -t * 0.2, ROOT - 0.06, 0.05, t * 0.5, 0.14, ink)
      put(0, -t * 0.02, ROOT - 0.2, 0.045, t * 0.74, 0.16, fin)
      put(0, -t * 0.42, ROOT - 0.17, 0.045, t * 0.36, 0.1, fin)
    } else if (b.tail === "long") {
      put(0.06, -0.06, ROOT - 0.12, 0.08, 0.13, 0.26, ink)
      put(0, -0.05, ROOT - 0.32, 0.05, 0.1, 0.2, fin)
    }
    b.back.forEach(([from, to, high]) => {
      const i = Math.floor((HEAD - (from + to) / 2) / STEP),
        y = tall(i) * 0.46
      put(0, y, (from + to) / 2, 0.045, high, from - to, fin)
      if (from - to > 0.2)
        put(0, y + high, from - 0.06, 0.04, high * 0.35, 0.09, fin)
    })
    if (b.under)
      put(0, -tall(5) * 0.5 - b.under * 0.8, -0.28, 0.04, b.under, 0.2, fin)
  }
  // Side fins, big ones on the bottom-sitters.
  const side = /scul|dart/.test(shape)
    ? 0.3
    : /cat|stur|padd/.test(shape)
      ? 0.2
      : 0.12
  if (shape !== "eel")
    [-1, 1].forEach((q) =>
      put(
        q * (b.w * 0.5 + side * 0.4),
        -tall(2) * 0.3,
        HEAD - STEP * 2.9,
        side,
        0.035,
        0.15,
        fin,
        0,
        q * 0.5,
      ),
    )
  // The face.
  const big = extra.includes("o") || shape === "wall",
    s = big ? 0.12 : shape === "scul" ? 0.1 : 0.075,
    ey = tall(1) * (shape === "scul" ? 0.34 : 0.1),
    ez = HEAD - STEP * 1.1
  ;[-1, 1].forEach((q) => {
    const ex = q * b.w * (0.55 + 0.45 * b.at[1]) * fat * 0.5
    put(
      ex,
      ey,
      ez,
      0.045,
      s,
      s,
      extra.includes("o") ? mark || 0xffffff : 0xfff6e0,
    )
    put(ex * 1.12, ey + s * 0.2, ez + 0.005, 0.04, s * 0.6, s * 0.6, 0x1a1433)
  })
  if (shape === "cat" || extra.includes("w"))
    [-1, 1].forEach((q) => {
      if (shape !== "cat") return
      put(q * 0.16, -0.1, HEAD - 0.02, 0.2, 0.025, 0.03, ink, 0, q * 0.7)
      put(q * 0.08, -0.17, HEAD - 0.02, 0.03, 0.1, 0.03, ink)
    })
  if (shape === "pike") {
    put(0, -0.075, HEAD + 0.1, b.w * 0.72, 0.07, 0.22, ink)
    put(0, -0.105, HEAD + 0.08, b.w * 0.62, 0.035, 0.2, belly)
  }
  if (shape === "gar") {
    put(0, -0.04, HEAD + 0.22, 0.07, 0.05, 0.46, ink)
    put(0, -0.07, HEAD + 0.2, 0.06, 0.03, 0.42, belly)
  }
  if (shape === "padd") {
    put(0, 0.02, HEAD + 0.22, 0.13, 0.045, 0.44, ink)
    put(0, 0.015, HEAD + 0.42, 0.2, 0.045, 0.16, ink)
    put(0, -0.15, HEAD - 0.06, 0.2, 0.04, 0.2, 0x4a4050)
  }
  if (shape === "stur") {
    put(0, -0.04, HEAD + 0.08, 0.12, 0.05, 0.2, ink)
    put(0, -0.12, HEAD - 0.02, 0.1, 0.07, 0.02, belly)
  }
  if (shape === "suck" || shape === "carp" || shape === "quil")
    put(0, -tall(0) * 0.62, HEAD - 0.03, b.w * 0.4, 0.07, 0.1, belly)
  const top = (i: number) => tall(i) * 0.5,
    crown_ = top(1),
    z1 = HEAD - STEP * 1.5
  extra.forEach((e) => {
    if (e === "j") put(0, -tall(0) * 0.62, HEAD + 0.05, 0.08, 0.12, 0.1, ink)
    if (e === "u" || e === "h") return
    if (e === "q") put(0, top(2), 0.12, 0.035, 0.4, 0.05, 0xfff0d0)
    if (e === "Q") put(0, top(2), 0.14, 0.035, 0.56, 0.06, 0xfff0d0)
    if (e === "v") put(0, -0.1, ROOT - 0.34, 0.04, 0.3, 0.2, belly)
    if (e === "m") {
      put(0, -0.1, HEAD + 0.02, 0.17, 0.17, 0.05, 0x7a3040)
      put(0, -0.05, HEAD + 0.05, 0.07, 0.07, 0.03, 0x2a1020)
      for (let i = 0; i < 5; i++)
        put(b.w * 0.5, 0, HEAD - 0.2 - i * 0.06, 0.02, 0.03, 0.025, 0x2a2030)
    }
    if (/^[359]$/.test(e))
      for (let i = 0; i < +e; i++)
        put(0, top(3) * 0.9, 0.3 - i * (0.44 / +e), 0.025, 0.12, 0.03, 0xfff0d0)
    // And what the odd ones have on.
    if (e === "lemon") {
      put(0.16, 0.12, 0.05, 0.05, 0.26, 0.26, 0xffe04a)
      put(0.19, 0.17, 0.05, 0.03, 0.16, 0.16, 0xfff8b0)
    }
    if (e === "bun") {
      put(0, -0.3, 0.05, 0.42, 0.18, 1.05, 0xe0a860)
      put(0.2, -0.16, 0.05, 0.1, 0.16, 1.05, 0xf0c080)
      put(-0.2, -0.16, 0.05, 0.1, 0.16, 1.05, 0xf0c080)
    }
    if (e === "cherry") {
      put(0, top(3) + 0.2, 0.1, 0.13, 0.13, 0.13, 0xe02a3a)
      put(0, top(3) + 0.33, 0.1, 0.02, 0.14, 0.02, 0x4a8a3a)
      put(0.12, 0.1, 0.24, 0.05, 0.24, 0.24, 0xffa02a)
    }
    if (e === "cap") {
      put(0, crown_, z1, 0.26, 0.12, 0.26, 0xc5050c)
      put(0, crown_, z1 + 0.18, 0.24, 0.04, 0.14, 0xffffff)
    }
    if (e === "hat") {
      put(0, crown_, z1, 0.26, 0.13, 0.28, 0xffd02a)
      put(0, crown_, z1, 0.36, 0.035, 0.38, 0xffd02a)
    }
    if (e === "crown")
      [-0.09, 0, 0.09].forEach((q) => {
        put(0, crown_, z1 + q, 0.2, 0.08, 0.09, 0xffd04a, 0.4)
        put(0, crown_ + 0.08, z1 + q, 0.05, 0.08, 0.04, 0xffe88a, 0.6)
      })
    if (e === "plume") {
      put(0, crown_, z1, 0.22, 0.2, 0.22, 0xfff6ec)
      put(0, crown_ + 0.2, z1, 0.07, 0.24, 0.07, 0xe02a3a)
    }
    if (e === "rays")
      for (let i = 0; i < 7; i++) {
        const a = 0.35 + i * 0.41
        put(
          0,
          sin(a) * 0.34,
          -cos(a) * 0.34 + 0.02,
          0.04,
          0.2,
          0.05,
          i % 2 ? 0xff8a2a : 0x4aa04a,
        )
      }
    if (e === "lamp") {
      put(0, crown_, z1 + 0.05, 0.025, 0.22, 0.025, ink)
      put(0, crown_ + 0.2, z1 + 0.18, 0.025, 0.025, 0.26, ink)
      put(0, crown_ + 0.08, z1 + 0.3, 0.12, 0.13, 0.12, 0xfff07a, 1.6)
    }
    if (e === "cone")
      [0.24, 0.17, 0.1].forEach((w, i) =>
        put(
          0,
          top(3) + i * 0.12,
          0.05,
          w,
          0.12,
          w,
          i === 1 ? 0xffffff : shape === "sun" ? 0xe0a050 : 0xff6a1a,
        ),
      )
    if (e === "wheel")
      [0.34, -0.3].forEach((z) => {
        put(0, -top(3) - 0.2, z, b.w * 1.3, 0.24, 0.16, 0x1c1a26)
        put(0, -top(3) - 0.16, z, b.w * 1.32, 0.16, 0.24, 0x1c1a26)
        put(0, -top(3) - 0.13, z, b.w * 1.36, 0.1, 0.1, 0xc8ccd8)
      })
    if (e === "cube") {
      ;[-1, 1].forEach((q) =>
        [-0.42, 0.42].forEach((y) =>
          put(q * 0.3, y - 0.03, 0, 0.06, 0.06, 1.7, 0xc8f0ff, 0.3),
        ),
      )
      ;[-1, 1].forEach((q) =>
        [-0.83, 0.83].forEach((z) => {
          put(q * 0.3, -0.45, z, 0.06, 0.9, 0.06, 0xc8f0ff, 0.3)
          put(0, q * 0.42 - 0.03, z, 0.6, 0.06, 0.06, 0xc8f0ff, 0.3)
        }),
      )
    }
    if (e === "scarf") {
      put(
        0,
        -top(2) * 0.96,
        HEAD - STEP * 2.3,
        b.w * 1.25,
        tall(2) * 0.96,
        0.1,
        0xd02a3a,
      )
      put(
        b.w * 0.66,
        -top(2) * 0.9,
        HEAD - STEP * 2.9,
        0.04,
        0.3,
        0.12,
        0xd02a3a,
      )
      put(0, 0, HEAD + 0.1, 0.07, 0.07, 0.24, 0xff8a2a)
    }
    if (e === "eye") put(0, crown_ + 0.02, z1 + 0.06, 0.1, 0.1, 0.1, 0xfff6e0)
    if (e === "again") {
      put(b.w * 0.62, -0.06, -0.02, 0.05, 0.2, 0.42, 0xfff0c0)
      put(b.w * 0.7, -0.02, 0, 0.05, 0.12, 0.26, ink)
      put(b.w * 0.7, -0.03, -0.17, 0.05, 0.16, 0.07, ink)
      put(b.w * 0.78, 0, 0.01, 0.04, 0.06, 0.12, mark)
    }
    if (e === "two") {
      put(0.18, 0.02, HEAD - 0.12, b.w * 0.9, b.h * 0.5, 0.34, ink, 0, 0.5)
      put(0.25, 0.1, HEAD - 0.02, b.w * 0.95, 0.08, 0.08, 0x1a1433, 0, 0.5)
      put(0.2, -0.14, HEAD - 0.12, b.w * 0.8, b.h * 0.3, 0.32, belly, 0, 0.5)
    }
    if (e === "bill") {
      put(0, -0.06, HEAD + 0.08, 0.2, 0.05, 0.2, 0xff8a2a)
      put(0, -0.1, HEAD + 0.06, 0.18, 0.035, 0.16, 0xe0701a)
    }
    if (e === "dome") {
      put(0, top(3), 0.04, 0.3, 0.1, 0.3, 0xe8e0c8)
      put(0, top(3) + 0.1, 0.04, 0.24, 0.14, 0.24, 0xf6f0dc)
      put(0, top(3) + 0.24, 0.04, 0.12, 0.08, 0.12, 0xe8e0c8)
      put(0, top(3) + 0.32, 0.04, 0.04, 0.14, 0.04, 0xffd04a, 0.6)
    }
    if (e === "bell") {
      put(0, -top(3) - 0.34, 0.05, 0.34, 0.12, 0.34, 0xe0a83a)
      put(0, -top(3) - 0.22, 0.05, 0.24, 0.2, 0.24, 0xf0c05a)
      put(0, -top(3) - 0.42, 0.05, 0.09, 0.1, 0.09, 0x6a4a2a)
    }
    if (e === "scope") {
      put(0, top(2), 0.2, 0.06, 0.26, 0.06, 0x8a94a8)
      put(0, top(2) + 0.24, 0.28, 0.1, 0.1, 0.26, 0xaab4c8)
      put(0, top(2) + 0.25, 0.42, 0.08, 0.08, 0.03, 0x7fe0ff, 0.9)
    }
    if (e === "specs") {
      put(0, ey - 0.03, ez + 0.02, b.w * 1.12, 0.14, 0.03, 0x1a1433)
      put(0, ey, ez + 0.03, b.w * 1.14, 0.08, 0.02, 0xd8f0ff, 0.3)
      put(0, -tall(0) * 0.9, HEAD - 0.08, 0.12, 0.16, 0.08, 0xe8e4e0)
    }
    if (e === "shade") {
      put(0, ey - 0.02, ez, b.w * 1.14, 0.1, 0.15, 0x14101e)
      put(0, ey + 0.05, ez - 0.02, b.w * 1.16, 0.025, 0.2, 0xff5aa0)
    }
    if (e === "mug") {
      put(0.2, -0.1, HEAD - 0.1, 0.16, 0.2, 0.16, 0xf4f0ec)
      put(0.2, 0.07, HEAD - 0.1, 0.12, 0.035, 0.12, 0x5a3420)
      put(0.31, -0.05, HEAD - 0.1, 0.05, 0.1, 0.04, 0xf4f0ec)
    }
    if (e === "stilt") {
      put(0.05, -top(3) - 0.5, 0.02, 0.03, 0.52, 0.03, 0x8a94a8)
      put(-0.05, -top(3) - 0.5, -0.06, 0.03, 0.52, 0.03, 0x8a94a8)
      put(0, top(1) * 0.6, HEAD - 0.06, 0.09, 0.4, 0.09, ink)
      put(0, top(1) * 0.6 + 0.36, HEAD + 0.02, 0.1, 0.12, 0.16, ink)
      put(0, top(1) * 0.6 + 0.34, HEAD + 0.13, 0.06, 0.08, 0.1, 0x2a2030)
    }
    if (e === "brolly") {
      put(0, top(3), 0, 0.03, 0.42, 0.03, 0x8a94a8)
      put(0, top(3) + 0.36, 0, 0.7, 0.05, 0.7, 0xe0404a)
      put(0, top(3) + 0.41, 0, 0.44, 0.07, 0.44, 0xfff6ec)
      put(0, top(3) + 0.48, 0, 0.18, 0.06, 0.18, 0xe0404a)
    }
    if (e === "bow") {
      put(0, top(3), 0.06, 0.09, 0.1, 0.09, 0xe02a4a)
      put(0, top(3), 0.17, 0.08, 0.16, 0.12, 0xff5a6a)
      put(0, top(3), -0.05, 0.08, 0.16, 0.12, 0xff5a6a)
    }
    if (e === "horn")
      [-0.07, 0.07].forEach((x) =>
        put(x, crown_, z1, 0.05, 0.16, 0.05, 0xf4e8c8),
      )
    if (e === "knot") {
      put(0.12, -0.22, 0.05, 0.12, 0.5, 0.14, ink)
      put(-0.1, -0.24, -0.12, 0.12, 0.5, 0.14, ink)
      put(0, -0.3, -0.04, 0.3, 0.13, 0.42, ink)
    }
  })
  return shape === "cat" && ink === 0xbbaa88
    ? out.map((c) => [c[0], -c[1] - c[4], ...c.slice(2)] as Bit)
    : out
}
const FAR: Record<string, [number, number]> = {
  s: [3, 20],
  m: [10, 42],
  d: [28, 72],
  a: [4, 60],
}
export const from: Record<string, string> = {
  l: "Madison’s lakes",
  r: "Wisconsin’s rivers",
  g: "the Great Lakes",
  c: "a cold creek",
  x: "nobody knows where",
}
const quick = /pike|trou|temp|gar|herr/,
  slow = /suck|quil|carp|cat|scul|stur|padd|eel|buff/
export const more: Fish[] = rows
  .trim()
  .split("\n")
  .map((row): Fish => {
    const [name, shape, inks, how, extra, lb, often, at, eats, home, said] =
        row.split("|"),
      [ink, belly, mark = ink] = inks.split(" ").map(wide),
      [low, high] = lb.split("-").map(Number)
    return {
      id: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      name,
      low,
      high,
      often: Number(often) * (home === "l" ? 1 : home === "x" ? 0.8 : 0.45),
      fight: min(1.1, 0.26 + high ** 0.5 * 0.13),
      wild: quick.test(shape) ? 1.35 : slow.test(shape) ? 0.6 : 1.1,
      far: FAR[at[0]],
      chase: /[sp]/.test(eats) ? 0.9 : 0.3,
      ink,
      belly,
      mark,
      shape,
      how,
      extra: extra ? extra.split(" ") : [],
      eats,
      when: (at + eats).includes("n")
        ? "n"
        : (at + eats).includes("w") && home === "x"
          ? "w"
          : "",
      home,
      said,
    }
  })
